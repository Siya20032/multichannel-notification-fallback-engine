
const Notification = require("../models/Notification");
const DeliveryLog = require("../models/DeliveryLog");
const app = require("../app");

const sendEmail = require("./providers/emailProvider");
const sendSMS = require("./providers/smsProvider");
const sendWhatsApp = require("./providers/whatsappProvider");

const providers = {
  email: sendEmail,
  sms: sendSMS,
  whatsapp: sendWhatsApp
};

// Get the Socket.IO instance initialized in server.js.
const emitLiveUpdate = (event) => {
  const io = app.get("io");

  if (io) {
    // Send only a refresh signal, not private notification data.
    io.emit(event);
  }
};

const processNotification = async (notification) => {
  const channels = notification.channels;

  for (
    let index = notification.currentChannelIndex;
    index < channels.length && index < notification.maxAttempts;
    index++
  ) {
    const channel = channels[index];

    notification.attempts += 1;
    notification.currentChannelIndex = index;
    await notification.save();

    try {
      const result = await providers[channel]({
        recipient: notification.recipient,
        message: notification.message
      });

      await DeliveryLog.create({
        notification: notification._id,
        channel,
        status: "success",
        providerResponse: JSON.stringify(result)
      });

      notification.status = "delivered";
      await notification.save();

      // Instantly notify connected Live Monitoring clients.
      emitLiveUpdate("delivery-log:new");
      emitLiveUpdate("notification:updated");

      return notification;

    } catch (error) {
      await DeliveryLog.create({
        notification: notification._id,
        channel,
        status: "failed",
        errorMessage: error.message
      });

      notification.currentChannelIndex = index + 1;
      await notification.save();

      // Refresh monitoring after each failed channel attempt.
      emitLiveUpdate("delivery-log:new");
      emitLiveUpdate("notification:updated");
    }
  }

  notification.status = "failed";
  await notification.save();

  emitLiveUpdate("notification:updated");

  return notification;
};

module.exports = processNotification;
