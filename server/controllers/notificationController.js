
const mongoose = require("mongoose");

const Notification = require("../models/Notification");
const DeliveryLog = require("../models/DeliveryLog");

// Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// CREATE NOTIFICATION
const createNotification = async (req, res) => {
  try {
    const {
      application,
      title,
      recipient,
      message,
      priority,
      channels,
      scheduledAt,
    } = req.body;

    // Required field validation
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof recipient !== "string" ||
      !recipient.trim() ||
      typeof message !== "string" ||
      !message.trim() ||
      !scheduledAt
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    const validApplications = [
      "Online Shopping",
      "Banking",
      "Food Delivery",
      "Healthcare",
      "Travel",
      "Other",
    ];

    const validPriorities = ["low", "medium", "high"];
    const validChannels = ["email", "sms", "whatsapp"];

    if (
      application !== undefined &&
      !validApplications.includes(application)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid application type.",
      });
    }

    if (
      priority !== undefined &&
      !validPriorities.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority.",
      });
    }

    // Channel validation
    if (
      !Array.isArray(channels) ||
      channels.length === 0 ||
      new Set(channels).size !== channels.length ||
      !channels.every((channel) => validChannels.includes(channel))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select valid notification channels.",
      });
    }

    // Schedule validation
    const scheduleDate = new Date(scheduledAt);

    if (
      !Number.isFinite(scheduleDate.getTime()) ||
      scheduleDate <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid future schedule date.",
      });
    }

    const notification = await Notification.create({
      user: req.user._id,
      application: application || "Other",
      title: title.trim(),
      recipient: recipient.trim(),
      message: message.trim(),
      priority: priority || "medium",
      channels,
      scheduledAt: scheduleDate,
    });

    return res.status(201).json({
      success: true,
      message: "Notification scheduled successfully.",
      notification,
    });
  } catch (error) {
    console.error("Create notification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create notification.",
    });
  }
};

// GET ALL NOTIFICATIONS
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

// GET NOTIFICATION BY ID
const getNotificationById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    console.error("Get notification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notification.",
    });
  }
};

// CANCEL NOTIFICATION
const cancelNotification = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    // Atomically cancel only if the notification is still scheduled.
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        status: "scheduled",
      },
      {
        $set: {
          status: "cancelled",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message:
          "Notification not found or is no longer scheduled.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification cancelled successfully.",
      notification,
    });
  } catch (error) {
    console.error("Cancel notification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel notification.",
    });
  }
};

// GET DELIVERY LOGS FOR ONE NOTIFICATION
const getDeliveryLogs = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    const logs = await DeliveryLog.find({
      notification: notification._id,
    }).sort({ attemptedAt: -1 });

    return res.status(200).json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (error) {
    console.error("Delivery logs error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve delivery logs.",
    });
  }
};

// GET ALL DELIVERY LOGS FOR LOGGED-IN USER
const getAllDeliveryLogs = async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user._id,
    }).select("_id");

    const notificationIds = notifications.map(
      (notification) => notification._id
    );

    const logs = await DeliveryLog.find({
      notification: { $in: notificationIds },
    })
      .populate(
        "notification",
        "title recipient application priority status"
      )
      .sort({ attemptedAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (error) {
    console.error("All delivery logs error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve delivery activity.",
    });
  }
};

// EXPORT CONTROLLERS
module.exports = {
  createNotification,
  getNotifications,
  getNotificationById,
  cancelNotification,
  getDeliveryLogs,
  getAllDeliveryLogs,
};
