
const processNotification = require("../services/notificationService");

const Notification = require("../models/Notification");
const DeliveryLog = require("../models/DeliveryLog");
const app = require("../app");

const sendEmail = require("../services/providers/emailProvider");
const sendSMS = require("../services/providers/smsProvider");
const sendWhatsApp = require("../services/providers/whatsappProvider");

jest.mock("../models/Notification");
jest.mock("../models/DeliveryLog");

jest.mock("../services/providers/emailProvider", () => jest.fn());
jest.mock("../services/providers/smsProvider", () => jest.fn());
jest.mock("../services/providers/whatsappProvider", () => jest.fn());

describe("Notification Fallback Service", () => {
  let mockIo;

  const createNotification = (overrides = {}) => ({
    _id: "notification123",
    recipient: "siya@example.com",
    message: "Your order has been shipped.",
    channels: ["email", "sms", "whatsapp"],
    currentChannelIndex: 0,
    attempts: 0,
    maxAttempts: 3,
    status: "processing",
    save: jest.fn().mockResolvedValue(true),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockIo = {
      emit: jest.fn(),
    };

    app.set("io", mockIo);

    DeliveryLog.create.mockResolvedValue({});
  });

  afterEach(() => {
    app.set("io", undefined);
  });

  test("should deliver notification successfully through the primary channel", async () => {
    const notification = createNotification();

    sendEmail.mockResolvedValue({
      success: true,
      messageId: "email123",
    });

    const result = await processNotification(notification);

    expect(sendEmail).toHaveBeenCalledWith({
      recipient: notification.recipient,
      message: notification.message,
    });

    expect(sendSMS).not.toHaveBeenCalled();
    expect(sendWhatsApp).not.toHaveBeenCalled();

    expect(DeliveryLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        notification: notification._id,
        channel: "email",
        status: "success",
        providerResponse: expect.any(String),
      })
    );

    expect(notification.status).toBe("delivered");
    expect(notification.attempts).toBe(1);
    expect(result).toBe(notification);

    expect(mockIo.emit).toHaveBeenCalledWith("delivery-log:new");
    expect(mockIo.emit).toHaveBeenCalledWith("notification:updated");
  });

  test("should use the next channel when the primary channel fails", async () => {
    const notification = createNotification();

    sendEmail.mockRejectedValue(new Error("Email delivery failed"));

    sendSMS.mockResolvedValue({
      success: true,
      messageId: "sms123",
    });

    const result = await processNotification(notification);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendSMS).toHaveBeenCalledTimes(1);
    expect(sendWhatsApp).not.toHaveBeenCalled();

    expect(DeliveryLog.create).toHaveBeenCalledTimes(2);

    expect(DeliveryLog.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        channel: "email",
        status: "failed",
        errorMessage: "Email delivery failed",
      })
    );

    expect(DeliveryLog.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        channel: "sms",
        status: "success",
      })
    );

    expect(notification.status).toBe("delivered");
    expect(notification.attempts).toBe(2);
    expect(notification.currentChannelIndex).toBe(1);
    expect(result).toBe(notification);
  });

  test("should continue to the third channel when the first two channels fail", async () => {
    const notification = createNotification();

    sendEmail.mockRejectedValue(new Error("Email failed"));
    sendSMS.mockRejectedValue(new Error("SMS failed"));

    sendWhatsApp.mockResolvedValue({
      success: true,
      messageId: "whatsapp123",
    });

    const result = await processNotification(notification);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendSMS).toHaveBeenCalledTimes(1);
    expect(sendWhatsApp).toHaveBeenCalledTimes(1);

    expect(DeliveryLog.create).toHaveBeenCalledTimes(3);

    expect(notification.status).toBe("delivered");
    expect(notification.attempts).toBe(3);
    expect(notification.currentChannelIndex).toBe(2);
    expect(result).toBe(notification);
  });

  test("should mark notification as failed when all channels fail", async () => {
    const notification = createNotification();

    sendEmail.mockRejectedValue(new Error("Email failed"));
    sendSMS.mockRejectedValue(new Error("SMS failed"));
    sendWhatsApp.mockRejectedValue(new Error("WhatsApp failed"));

    const result = await processNotification(notification);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendSMS).toHaveBeenCalledTimes(1);
    expect(sendWhatsApp).toHaveBeenCalledTimes(1);

    expect(DeliveryLog.create).toHaveBeenCalledTimes(3);

    expect(notification.status).toBe("failed");
    expect(notification.attempts).toBe(3);
    expect(notification.currentChannelIndex).toBe(3);
    expect(result).toBe(notification);

    expect(mockIo.emit).toHaveBeenCalledWith("notification:updated");
  });

  test("should respect the maximum attempt limit", async () => {
    const notification = createNotification({
      maxAttempts: 2,
    });

    sendEmail.mockRejectedValue(new Error("Email failed"));
    sendSMS.mockRejectedValue(new Error("SMS failed"));

    const result = await processNotification(notification);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendSMS).toHaveBeenCalledTimes(1);
    expect(sendWhatsApp).not.toHaveBeenCalled();

    expect(notification.attempts).toBe(2);
    expect(notification.status).toBe("failed");
    expect(result).toBe(notification);
  });

  test("should resume from the current channel index", async () => {
    const notification = createNotification({
      currentChannelIndex: 1,
      attempts: 1,
    });

    sendSMS.mockRejectedValue(new Error("SMS failed"));

    sendWhatsApp.mockResolvedValue({
      success: true,
      messageId: "whatsapp123",
    });

    const result = await processNotification(notification);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(sendSMS).toHaveBeenCalledTimes(1);
    expect(sendWhatsApp).toHaveBeenCalledTimes(1);

    expect(notification.status).toBe("delivered");
    expect(notification.attempts).toBe(3);
    expect(result).toBe(notification);
  });

  test("should save notification state before and after delivery attempts", async () => {
    const notification = createNotification();

    sendEmail.mockResolvedValue({
      success: true,
      messageId: "email123",
    });

    await processNotification(notification);

    expect(notification.save).toHaveBeenCalledTimes(2);
    expect(notification.attempts).toBe(1);
    expect(notification.status).toBe("delivered");
  });
});
