const express = require("express");
const router = express.Router();

const controller = require("../controllers/registrationsController");
const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = verifyToken.verifyAdmin;

// Public user lookup: GET /api/registrations?search=email
router.get("/", (req, res, next) => {
    if (req.query.search) {
        return controller.getPublicBySearch(req, res);
    }

    // Without search, this is the Admin registrations list
    return verifyToken(req, res, (err) => {
        if (err) return next(err);

        return verifyAdmin(req, res, next);
    });
}, (req, res, next) => {
    // This handler is reached for Admin requests after authentication
    return controller.getAll(req, res);
});

// Admin only
router.get("/:id", verifyToken, verifyAdmin, controller.getOne);

router.patch("/:id/status", (req, res, next) => {
    if (req.body.status === "cancelled" && req.body.email) {
        return controller.cancelPublic(req, res);
    }

    return verifyToken(req, res, (err) => {
        if (err) return next(err);

        return verifyAdmin(req, res, next);
    });
}, controller.updateStatus);

router.delete("/:id", verifyToken, verifyAdmin, controller.remove);

// Public registration form
router.post("/", controller.create);

module.exports = router;