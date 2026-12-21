const db = require("../config/db");

const baseSelect = `
    SELECT
        r.id,
        r.event_id,
        r.attendee_id,
        r.registered_at,
        r.status,
        a.name,
        a.email,
        a.university_id,
        e.title AS event_title,
        e.date AS event_date,
        e.capacity
    FROM registrations r
    LEFT JOIN attendees a ON a.id = r.attendee_id
    JOIN events e ON e.id = r.event_id
`;

// Admin: get all registrations with optional search and status filter
const getAll = async (req, res) => {
    try {
        let sql = baseSelect;
        const params = [];
        const where = [];

        if (req.query.search) {
            where.push(
                "(a.email LIKE ? OR a.name LIKE ? OR a.university_id LIKE ?)"
            );

            const search = `%${req.query.search}%`;

            params.push(search, search, search);
        }

        if (req.query.status) {
            const allowedStatuses = [
                "registered",
                "attended",
                "cancelled",
                "confirmed",
                "pending"
            ];

            if (!allowedStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter"
                });
            }

            where.push("r.status = ?");
            params.push(req.query.status);
        }

        if (where.length) {
            sql += " WHERE " + where.join(" AND ");
        }

        sql += " ORDER BY r.registered_at DESC";

        const [rows] = await db.query(sql, params);

        res.json({
            success: true,
            data: rows
        });

    } catch (error) {
        console.error("Get registrations error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load registrations. Check database migration."
        });
    }
};


// Public: user searches registrations using their email
const getPublicBySearch = async (req, res) => {
    const search = String(req.query.search || "").trim();

    if (!search) {
        return res.status(400).json({
            success: false,
            message: "Please enter the email used for registration."
        });
    }

    try {
        const [rows] = await db.query(
            `
            SELECT
                r.id,
                r.event_id,
                r.registered_at,
                r.status,
                e.title AS event_title,
                e.date AS event_date,
                e.location
            FROM registrations r
            JOIN attendees a ON a.id = r.attendee_id
            JOIN events e ON e.id = r.event_id
            WHERE LOWER(a.email) = LOWER(?)
            ORDER BY r.registered_at DESC
            `,
            [search]
        );

        res.json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Public registration lookup error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not search registrations."
        });
    }
};


// Admin: get one registration
const getOne = async (req, res) => {
    try {
        const [rows] = await db.query(
            `${baseSelect} WHERE r.id = ?`,
            [req.params.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "Registration not found"
            });
        }

        res.json({
            success: true,
            registration: rows[0]
        });

    } catch (error) {
        console.error("Get registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load registration"
        });
    }
};


// Public: create registration
const create = async (req, res) => {
    const {
        name,
        email,
        university_id,
        event_id
    } = req.body;

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanId = String(university_id || "").trim();

    if (
        !cleanName ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
        !/^\d+$/.test(cleanId) ||
        !event_id
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a name, valid email, digits-only university ID and event."
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Lock event row to avoid race conditions when capacity is nearly full
        const [events] = await connection.query(
            "SELECT id, date, capacity FROM events WHERE id = ? FOR UPDATE",
            [event_id]
        );

        if (!events.length) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        const event = events[0];

        // Compare event date with today's date
        const eventDate = new Date(
            String(event.date).slice(0, 10) + "T23:59:59"
        );

        if (eventDate < new Date()) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Registration is closed because this event has passed."
            });
        }

        // Find attendee by email or university ID
        const [attendees] = await connection.query(
            `
            SELECT id, name, email, university_id
            FROM attendees
            WHERE email = ? OR university_id = ?
            LIMIT 1
            `,
            [cleanEmail, cleanId]
        );

        let attendeeId;

        if (attendees.length) {
            const existing = attendees[0];

            // Avoid mixing two different attendees' details
            if (
                existing.email.toLowerCase() !== cleanEmail ||
                String(existing.university_id) !== cleanId
            ) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Email and University ID belong to different attendees. Please check your details."
                });
            }

            attendeeId = existing.id;

            await connection.query(
                "UPDATE attendees SET name = ? WHERE id = ?",
                [cleanName, attendeeId]
            );

        } else {
            const [created] = await connection.query(
                `
                INSERT INTO attendees (name, email, university_id)
                VALUES (?, ?, ?)
                `,
                [cleanName, cleanEmail, cleanId]
            );

            attendeeId = created.insertId;
        }

        // Check if attendee already has a registration for this event
        const [oldRegistrations] = await connection.query(
            `
            SELECT id, status
            FROM registrations
            WHERE attendee_id = ? AND event_id = ?
            LIMIT 1
            `,
            [attendeeId, event_id]
        );

        if (
            oldRegistrations.length &&
            oldRegistrations[0].status !== "cancelled"
        ) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "You are already registered for this event."
            });
        }

        // Count active registrations
        const [countRows] = await connection.query(
            `
            SELECT COUNT(*) AS total
            FROM registrations
            WHERE event_id = ?
            AND status IN ('registered', 'confirmed', 'pending', 'attended')
            `,
            [event_id]
        );

        if (Number(countRows[0].total) >= Number(event.capacity)) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "This event is full."
            });
        }

        let registrationId;

        // Reuse a cancelled registration if it already exists
        if (oldRegistrations.length) {
            await connection.query(
                `
                UPDATE registrations
                SET status = 'registered', registered_at = NOW()
                WHERE id = ?
                `,
                [oldRegistrations[0].id]
            );

            registrationId = oldRegistrations[0].id;

        } else {
            const [result] = await connection.query(
                `
                INSERT INTO registrations
                    (attendee_id, event_id, registered_at, status)
                VALUES (?, ?, NOW(), 'registered')
                `,
                [attendeeId, event_id]
            );

            registrationId = result.insertId;
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Registration successful",
            registration_id: registrationId,
            registration: {
                id: registrationId
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Create registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Registration could not be saved. Check that the database migration and registrations table match the project."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// Admin: change registration status
const updateStatus = async (req, res) => {
    const allowedStatuses = [
        "registered",
        "attended",
        "cancelled",
        "confirmed",
        "pending"
    ];

    if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid registration status"
        });
    }

    try {
        const [result] = await db.query(
            "UPDATE registrations SET status = ? WHERE id = ?",
            [req.body.status, req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Registration not found"
            });
        }

        res.json({
            success: true,
            message: "Registration status updated"
        });

    } catch (error) {
        console.error("Update registration status error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not update registration status"
        });
    }
};


// Admin: delete registration
const remove = async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM registrations WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Registration not found"
            });
        }

        res.json({
            success: true,
            message: "Registration deleted"
        });

    } catch (error) {
        console.error("Delete registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not delete registration"
        });
    }
};


const cancelPublic = async (req, res) => {
    const registrationId = req.params.id;
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required to cancel registration."
        });
    }

    try {
        const [result] = await db.query(
            `
            UPDATE registrations r
            JOIN attendees a ON a.id = r.attendee_id
            SET r.status = 'cancelled'
            WHERE r.id = ?
            AND LOWER(a.email) = ?
            AND r.status NOT IN ('cancelled', 'attended')
            `,
            [registrationId, email]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Registration not found, email does not match, or cancellation is not allowed."
            });
        }

        res.json({
            success: true,
            message: "Registration cancelled successfully."
        });

    } catch (error) {
        console.error("Public cancellation error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not cancel registration."
        });
    }
};

module.exports = {
    getAll,
    getPublicBySearch,
    getOne,
    create,
    updateStatus,
    remove,
    cancelPublic
};