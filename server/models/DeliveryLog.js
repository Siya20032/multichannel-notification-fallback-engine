
const mongoose = require("mongoose");

const deliveryLogSchema = new mongoose.Schema(
  {
    notification: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notification",
      required: true,
      index: true,
    },

    channel: {
      type: String,
      enum: ["email", "sms", "whatsapp"],
      required: true,
    },

    status: {
      type: String,
      enum: ["success", "failed"],
      required: true,
    },

    providerResponse: {
      type: String,
      default: "",
      maxlength: 5000,
    },

    errorMessage: {
      type: String,
      default: "",
      maxlength: 2000,
    },

    attemptedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Improve notification history and chronological log queries.
deliveryLogSchema.index({ notification: 1, attemptedAt: -1 });

module.exports = mongoose.model("DeliveryLog", deliveryLogSchema);
