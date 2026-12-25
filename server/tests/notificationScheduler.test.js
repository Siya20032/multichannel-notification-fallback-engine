
const cron = require("node-cron");
const Notification = require("../models/Notification");
const processNotification = require("../services/notificationService");

const startNotificationScheduler = require("../scheduler/notificationScheduler");

jest.mock("node-cron", () => ({
  schedule: jest.fn(),
}));

jest.mock("../models/Notification", () => ({
  findOneAndUpdate: jest.fn(),
  updateOne: jest.fn(),
}));

jest.mock("../services/notificationService", () => jest.fn());

describe("Notification Scheduler", () => {
  let scheduledCallback;
  let consoleLogSpy;
  let consoleErrorSpy;

  beforeEach(() => {
    jest.clearAllMocks();

    scheduledCallback = null;

    cron.schedule.mockImplementation((expression, callback) => {
      scheduledCallback = callback;
    });

    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  test("should register the scheduler to run every minute", () => {
    startNotificationScheduler();

    expect(cron.schedule).toHaveBeenCalledWith(
      "* * * * *",
      expect.any(Function)
    );

    expect(scheduledCallback).toBeDefined();
  });

  test("should process a due notification", async () => {
    const notification = {
      _id: "notification123",
    };

    startNotificationScheduler();

    Notification.findOneAndUpdate
      .mockResolvedValueOnce(notification)
      .mockResolvedValueOnce(null);

    processNotification.mockResolvedValue(notification);

    await scheduledCallback();

    expect(Notification.findOneAndUpdate).toHaveBeenCalledWith(
      {
        status: "scheduled",
        scheduledAt: {
          $lte: expect.any(Date),
        },
      },
      {
        $set: {
          status: "processing",
        },
      },
      {
        returnDocument: "after",
        sort: {
          scheduledAt: 1,
        },
      }
    );

    expect(processNotification).toHaveBeenCalledWith(notification);
    expect(Notification.findOneAndUpdate).toHaveBeenCalledTimes(2);
  });

  test("should stop when no due notifications are found", async () => {
    startNotificationScheduler();

    Notification.findOneAndUpdate.mockResolvedValue(null);

    await scheduledCallback();

    expect(Notification.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(processNotification).not.toHaveBeenCalled();
  });

  test("should process multiple due notifications", async () => {
    const firstNotification = { _id: "notification1" };
    const secondNotification = { _id: "notification2" };

    startNotificationScheduler();

    Notification.findOneAndUpdate
      .mockResolvedValueOnce(firstNotification)
      .mockResolvedValueOnce(secondNotification)
      .mockResolvedValueOnce(null);

    processNotification.mockResolvedValue({});

    await scheduledCallback();

    expect(processNotification).toHaveBeenCalledTimes(2);
    expect(processNotification).toHaveBeenNthCalledWith(
      1,
      firstNotification
    );
    expect(processNotification).toHaveBeenNthCalledWith(
      2,
      secondNotification
    );
  });

  test("should mark notification as failed when processing throws an error", async () => {
    const notification = {
      _id: "notification123",
    };

    startNotificationScheduler();

    Notification.findOneAndUpdate
      .mockResolvedValueOnce(notification)
      .mockResolvedValueOnce(null);

    processNotification.mockRejectedValue(
      new Error("Unexpected processing error")
    );

    Notification.updateOne.mockResolvedValue({
      modifiedCount: 1,
    });

    await scheduledCallback();

    expect(Notification.updateOne).toHaveBeenCalledWith(
      {
        _id: notification._id,
        status: "processing",
      },
      {
        $set: {
          status: "failed",
        },
      }
    );

    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  test("should handle database errors without crashing the scheduler callback", async () => {
    startNotificationScheduler();

    Notification.findOneAndUpdate.mockRejectedValue(
      new Error("Database connection failed")
    );

    await expect(scheduledCallback()).resolves.toBeUndefined();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Scheduler error:",
      "Database connection failed"
    );

    expect(processNotification).not.toHaveBeenCalled();
  });
});
