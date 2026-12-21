const express = require("express");
const router = express.Router();

const controller = require("../controllers/attendeesController");
const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = verifyToken.verifyAdmin;

// All attendee management routes require Admin access
router.get("/", verifyToken, verifyAdmin, controller.getAll);

router.post("/", verifyToken, verifyAdmin, controller.create);

router.put("/:id", verifyToken, verifyAdmin, controller.update);

router.delete("/:id", verifyToken, verifyAdmin, controller.remove);

module.exports = router;