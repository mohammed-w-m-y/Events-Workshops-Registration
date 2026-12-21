const express = require("express");
const router = express.Router();

const controller = require("../controllers/eventsController");
const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = verifyToken.verifyAdmin;

// Public event browsing
router.get("/", controller.getAllEvents);

router.get("/:id", controller.getEventById);

// Admin event management
router.post("/", verifyToken, verifyAdmin, controller.createEvent);

router.put("/:id", verifyToken, verifyAdmin, controller.updateEvent);

router.delete("/:id", verifyToken, verifyAdmin, controller.deleteEvent);

// Admin attendee list for an event
router.get("/:id/attendees", verifyToken, verifyAdmin, controller.getEventAttendees);

module.exports = router;