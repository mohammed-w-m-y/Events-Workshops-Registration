const express = require("express");
const router = express.Router();

const controller = require("../controllers/messagesController");
const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = verifyToken.verifyAdmin;

// Admin message management
router.get("/", verifyToken, verifyAdmin, controller.getAll);

router.patch("/:id", verifyToken, verifyAdmin, controller.update);

router.delete("/:id", verifyToken, verifyAdmin, controller.remove);

// Public contact form
router.post("/", controller.create);

module.exports = router;