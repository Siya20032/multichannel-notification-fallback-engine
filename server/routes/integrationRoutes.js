
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
  createNotification,
} = require("../controllers/notificationController");

// Receive notification requests from external applications
router.post("/notifications", protect, createNotification);

module.exports = router;
