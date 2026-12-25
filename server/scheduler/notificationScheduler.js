
const cron = require("node-cron");
const Notification = require("../models/Notification");
const processNotification = require("../services/notificationService");

const startNotificationScheduler = () => {
  const task = cron.schedule("* * * * *", async () => {
    console.log("Checking for scheduled notifications...");

    try {
      while (true) {
        // Atomically claim one due notification.
        const notification = await Notification.findOneAndUpdate(
          {
            status: "scheduled",
            scheduledAt: { $lte: new Date() },
          },
          {
            $set: { status: "processing" },
          },
          {
            returnDocument: "after",
            sort: { scheduledAt: 1 },
          }
        );

        if (!notification) break;

        try {
          await processNotification(notification);
        } catch (error) {
          console.error(
            "Notification processing error:",
            error.message
          );

          await Notification.updateOne(
            { _id: notification._id, status: "processing" },
            { $set: { status: "failed" } }
          );
        }
      }
    } catch (error) {
      console.error("Scheduler error:", error.message);
    }
  });

  console.log("Notification scheduler started.");

  return task;
};

module.exports = startNotificationScheduler;
