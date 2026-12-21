
const db = require("../config/db");

// Get all messages
const getAll = async (req, res) => {
    try {
        const [r] = await db.query(
            "SELECT * FROM messages ORDER BY created_at DESC"
        );

        res.json({
            success: true,
            data: r
        });

    } catch (e) {
        console.error("Get Messages DB Error:", e);

        res.status(500).json({
            success: false,
            message: "Messages table is missing. Run the database migration."
        });
    }
};

// Create a new contact message
const create = async (req, res) => {
    const { name, email, message } = req.body;

    if (
        !name?.trim() ||
        !email ||
        String(message || "").trim().length < 5
    ) {
        return res.status(400).json({
            success: false,
            message: "Name, valid email and message (at least 5 characters) are required"
        });
    }

    try {
        const [r] = await db.query(
            `INSERT INTO messages
            (name, email, message, is_read, created_at)
            VALUES (?, ?, ?, 0, NOW())`,
            [
                name.trim(),
                email.trim(),
                message.trim()
            ]
        );

        res.status(201).json({
            success: true,
            message: "Message sent",
            id: r.insertId
        });

    } catch (e) {
        console.error("Message Create DB Error:", e);

        res.status(500).json({
            success: false,
            message: "Could not save message. Run the database migration."
        });
    }
};

// Update message read status
const update = async (req, res) => {
    try {
        const [r] = await db.query(
            "UPDATE messages SET is_read = ? WHERE id = ?",
            [
                req.body.is_read ? 1 : 0,
                req.params.id
            ]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        res.json({
            success: true,
            message: "Message updated"
        });

    } catch (e) {
        console.error("Update Message DB Error:", e);

        res.status(500).json({
            success: false,
            message: "Could not update message"
        });
    }
};

// Delete message
const remove = async (req, res) => {
    try {
        const [r] = await db.query(
            "DELETE FROM messages WHERE id = ?",
            [req.params.id]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        res.json({
            success: true,
            message: "Message deleted"
        });

    } catch (e) {
        console.error("Delete Message DB Error:", e);

        res.status(500).json({
            success: false,
            message: "Could not delete message"
        });
    }
};

module.exports = {
    getAll,
    create,
    update,
    remove
};
