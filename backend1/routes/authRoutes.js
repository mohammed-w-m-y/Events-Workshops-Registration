
const express = require("express");

const router = express.Router();

// Import authentication controller
const {
    register,
    login
} = require("../controllers/authController");

// Register new user
router.post("/register", register);

// Login existing user
router.post("/login", login);

// Export router
module.exports = router;
