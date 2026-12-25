
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    application: {
      type: String,
      enum: [
        "Online Shopping",
        "Banking",
        "Food Delivery",
        "Healthcare",
        "Travel",
        "Other",
      ],
      default: "Other",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    recipient: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    channels: {
      type: [
        {
          type: String,
          enum: ["email", "sms", "whatsapp"],
        },
      ],
      required: true,
      validate: {
        validator: (channels) =>
          Array.isArray(channels) &&
          channels.length > 0 &&
          new Set(channels).size === channels.length,
        message: "At least one unique notification channel is required.",
      },
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "scheduled",
        "processing",
        "delivered",
        "failed",
        "cancelled",
      ],
      default: "scheduled",
      index: true,
    },

    currentChannelIndex: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Current channel index must be an integer.",
      },
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Attempts must be an integer.",
      },
    },

    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Maximum attempts must be a positive integer.",
      },
    },

    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
  },
  { timestamps: true }
);

// Improve user notification history queries.
notificationSchema.index({ user: 1, createdAt: -1 });

// Improve scheduler queries for due notifications.
notificationSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
