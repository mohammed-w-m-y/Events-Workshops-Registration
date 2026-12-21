const db = require("../config/db");

// Split date and time if the frontend sends a combined date-time value
const dateParts = (value, time) => {
    if (typeof value === "string" && value.includes("T")) {
        const [date, clock] = value.split("T");

        return [
            date,
            time || clock || null
        ];
    }

    return [
        value,
        time || null
    ];
};


// Common event query with registration count
const eventSelect = `
    SELECT
        e.*,
        e.image_url,
        e.type,
        (
            SELECT COUNT(*)
            FROM registrations r
            WHERE r.event_id = e.id
            AND r.status IN ('registered', 'confirmed', 'pending', 'attended')
        ) AS registration_count
    FROM events e
`;


// Get all events
const getAllEvents = async (req, res) => {
    try {
        const [events] = await db.query(
            `${eventSelect} ORDER BY e.date ASC`
        );

        res.json({
            success: true,
            count: events.length,
            data: events
        });

    } catch (error) {
        console.error("Get Events Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while fetching events"
        });
    }
};


// Get one event by ID
const getEventById = async (req, res) => {
    try {
        const [rows] = await db.query(
            `${eventSelect} WHERE e.id = ?`,
            [req.params.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        res.json({
            success: true,
            event: rows[0]
        });

    } catch (error) {
        console.error("Get Event Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while fetching event"
        });
    }
};


// Create event
const createEvent = async (req, res) => {
    try {
        const {
            title,
            type,
            date,
            time,
            location,
            image_url,
            description,
            capacity,
            price
        } = req.body;

        if (
            !title?.trim() ||
            !type ||
            !date ||
            !location?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Title, type, date and location are required"
            });
        }

        const [eventDate, eventTime] = dateParts(date, time);

        const [result] = await db.query(
            `
            INSERT INTO events
                (
                    title,
                    type,
                    description,
                    date,
                    time,
                    location,
                    image_url,
                    image,
                    category_id,
                    capacity,
                    price
                )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                title.trim(),
                type,
                description || null,
                eventDate,
                eventTime,
                location.trim(),
                image_url || null,
                image_url || null,
                null,
                Number(capacity) || 50,
                Number(price) || 0
            ]
        );

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            eventId: result.insertId
        });

    } catch (error) {
        console.error("Create Event Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while creating event"
        });
    }
};


// Update event
const updateEvent = async (req, res) => {
    try {
        const {
            title,
            type,
            date,
            time,
            location,
            image_url,
            description,
            capacity,
            price
        } = req.body;

        if (
            !title?.trim() ||
            !type ||
            !date ||
            !location?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Title, type, date and location are required"
            });
        }

        const [eventDate, eventTime] = dateParts(date, time);

        const [result] = await db.query(
            `
            UPDATE events
            SET
                title = ?,
                type = ?,
                description = ?,
                date = ?,
                time = ?,
                location = ?,
                image_url = ?,
                image = ?,
                capacity = ?,
                price = ?
            WHERE id = ?
            `,
            [
                title.trim(),
                type,
                description || null,
                eventDate,
                eventTime,
                location.trim(),
                image_url || null,
                image_url || null,
                Number(capacity) || 50,
                Number(price) || 0,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        res.json({
            success: true,
            message: "Event updated successfully"
        });

    } catch (error) {
        console.error("Update Event Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while updating event"
        });
    }
};


// Delete event and its registrations
const deleteEvent = async (req, res) => {
    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [events] = await connection.query(
            "SELECT id FROM events WHERE id = ? FOR UPDATE",
            [req.params.id]
        );

        if (!events.length) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        // Delete registrations linked to this event first
        await connection.query(
            "DELETE FROM registrations WHERE event_id = ?",
            [req.params.id]
        );

        // Then delete the event itself
        await connection.query(
            "DELETE FROM events WHERE id = ?",
            [req.params.id]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "Event and its registrations deleted successfully"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Delete Event Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not delete event and its registrations"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// Admin: get attendees registered for one event
const getEventAttendees = async (req, res) => {
    try {
        const [attendees] = await db.query(
            `
            SELECT
                a.*,
                r.id AS registration_id,
                r.status,
                r.registered_at
            FROM attendees a
            JOIN registrations r ON r.attendee_id = a.id
            WHERE r.event_id = ?
            ORDER BY r.registered_at DESC
            `,
            [req.params.id]
        );

        res.json({
            success: true,
            data: attendees
        });

    } catch (error) {
        console.error("Get Event Attendees Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load event attendees. Run the database migration first."
        });
    }
};


module.exports = {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getEventAttendees
};