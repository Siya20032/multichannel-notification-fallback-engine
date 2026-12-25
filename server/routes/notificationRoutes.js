
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  createNotification,
  getNotifications,
  getNotificationById,
  cancelNotification,
  getDeliveryLogs,
  getAllDeliveryLogs,
} = require("../controllers/notificationController");

// Create notification
router.post("/", protect, createNotification);

// Get all notifications
router.get("/", protect, getNotifications);

// Get all delivery logs (Live Monitoring)
router.get("/logs/all", protect, getAllDeliveryLogs);

// Get notification by ID
router.get("/:id", protect, getNotificationById);

// Cancel notification
router.patch("/:id/cancel", protect, cancelNotification);

// Get delivery logs for one notification
router.get("/:id/logs", protect, getDeliveryLogs);

module.exports = router;
