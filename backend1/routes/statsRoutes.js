const express = require("express");
const router = express.Router();

const { getStats } = require("../controllers/statsController");
const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = verifyToken.verifyAdmin;

// Dashboard statistics require Admin access
router.get("/", verifyToken, verifyAdmin, getStats);

module.exports = router;