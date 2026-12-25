
const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Notification = require("../models/Notification");
const DeliveryLog = require("../models/DeliveryLog");

jest.mock("../models/User");
jest.mock("../models/Notification");
jest.mock("../models/DeliveryLog");

const notificationId = "507f1f77bcf86cd799439011";
const unknownNotificationId = "507f1f77bcf86cd799439012";

const mockUser = {
  _id: "user123",
  name: "Siya",
  email: "siya@example.com",
};

const createToken = () =>
  jwt.sign({ id: mockUser._id }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });

const authenticateUser = () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(mockUser),
  });

  return createToken();
};

const sampleNotification = {
  _id: notificationId,
  user: mockUser._id,
  application: "Online Shopping",
  title: "Order Update",
  recipient: "siya@example.com",
  message: "Your order has been shipped.",
  priority: "high",
  channels: ["email", "sms"],
  scheduledAt: new Date(Date.now() + 86400000),
  status: "scheduled",
  save: jest.fn().mockResolvedValue(true),
};

describe("NotifyFlow API", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "test-secret-key";
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/health", () => {
    test("should return API health status", async () => {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe(
        "Notification Fallback Engine API is running"
      );
    });
  });

  describe("POST /api/auth/register", () => {
    test("should reject registration when required fields are missing", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({ name: "Siya" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(User.findOne).not.toHaveBeenCalled();
    });

    test("should reject an already registered email", async () => {
      User.findOne.mockResolvedValue({
        email: "siya@example.com",
      });

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Siya",
          email: "siya@example.com",
          password: "password123",
        });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe("Email already registered");
      expect(User.create).not.toHaveBeenCalled();
    });

    test("should register a new user successfully", async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUser);

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Siya",
          email: "siya@example.com",
          password: "password123",
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe("siya@example.com");

      expect(User.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Siya",
          email: "siya@example.com",
          password: expect.any(String),
        })
      );

      expect(response.body.user.password).toBeUndefined();
    });
  });

  describe("POST /api/auth/login", () => {
    test("should reject login when required fields are missing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "siya@example.com" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(User.findOne).not.toHaveBeenCalled();
    });

    test("should reject login when user does not exist", async () => {
      User.findOne.mockResolvedValue(null);

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: "password123",
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid email or password");
    });

    test("should reject login with an incorrect password", async () => {
      User.findOne.mockResolvedValue({
        _id: "user123",
        name: "Siya",
        email: "siya@example.com",
        password: await bcrypt.hash("correctPassword", 10),
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "siya@example.com",
          password: "wrongPassword",
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid email or password");
    });

    test("should login successfully with valid credentials", async () => {
      const hashedPassword = await bcrypt.hash("password123", 10);

      User.findOne.mockResolvedValue({
        _id: "user123",
        name: "Siya",
        email: "siya@example.com",
        password: hashedPassword,
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "siya@example.com",
          password: "password123",
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();

      const decodedToken = jwt.verify(
        response.body.token,
        process.env.JWT_SECRET
      );

      expect(decodedToken.id).toBe("user123");
      expect(response.body.user.email).toBe("siya@example.com");
      expect(response.body.user.password).toBeUndefined();
    });
  });

  describe("Notification authentication", () => {
    test("should reject requests without a token", async () => {
      const response = await request(app).get("/api/notifications");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe(
        "Not authorized, token missing"
      );
    });

    test("should reject requests with an invalid token", async () => {
      const response = await request(app)
        .get("/api/notifications")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe(
        "Not authorized, invalid token"
      );
    });

    test("should reject requests when the user no longer exists", async () => {
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });

      const response = await request(app)
        .get("/api/notifications")
        .set("Authorization", `Bearer ${createToken()}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("User no longer exists");
    });
  });

  describe("POST /api/notifications", () => {
    test("should create a notification successfully", async () => {
      const token = authenticateUser();

      Notification.create.mockResolvedValue(sampleNotification);

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({
          application: "Online Shopping",
          title: "Order Update",
          recipient: "siya@example.com",
          message: "Your order has been shipped.",
          priority: "high",
          channels: ["email", "sms"],
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe(
        "Notification scheduled successfully."
      );

      expect(Notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: mockUser._id,
          title: "Order Update",
          recipient: "siya@example.com",
          priority: "high",
          channels: ["email", "sms"],
        })
      );
    });

    test("should reject notification with missing required fields", async () => {
      const token = authenticateUser();

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "Order Update" });

      expect(response.status).toBe(400);
      expect(Notification.create).not.toHaveBeenCalled();
    });

    test("should reject invalid application type", async () => {
      const token = authenticateUser();

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({
          application: "Invalid App",
          title: "Order Update",
          recipient: "siya@example.com",
          message: "Test message",
          channels: ["email"],
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Invalid application type.");
    });

    test("should reject invalid priority", async () => {
      const token = authenticateUser();

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Order Update",
          recipient: "siya@example.com",
          message: "Test message",
          priority: "urgent",
          channels: ["email"],
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Invalid priority.");
    });

    test("should reject invalid or duplicate channels", async () => {
      const token = authenticateUser();

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Order Update",
          recipient: "siya@example.com",
          message: "Test message",
          channels: ["email", "email"],
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Please select valid notification channels."
      );
    });

    test("should reject a past scheduled date", async () => {
      const token = authenticateUser();

      const response = await request(app)
        .post("/api/notifications")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Order Update",
          recipient: "siya@example.com",
          message: "Test message",
          channels: ["email"],
          scheduledAt: new Date(Date.now() - 86400000).toISOString(),
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Please select a valid future schedule date."
      );
    });
  });

  describe("GET /api/notifications", () => {
    test("should retrieve notifications for the logged-in user", async () => {
      const token = authenticateUser();

      Notification.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([sampleNotification]),
      });

      const response = await request(app)
        .get("/api/notifications")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(1);
      expect(response.body.notifications).toHaveLength(1);

      expect(Notification.find).toHaveBeenCalledWith({
        user: mockUser._id,
      });
    });
  });

  describe("GET /api/notifications/:id", () => {
    test("should retrieve a notification by ID", async () => {
      const token = authenticateUser();

      Notification.findOne.mockResolvedValue(sampleNotification);

      const response = await request(app)
        .get(`/api/notifications/${notificationId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.notification._id).toBe(notificationId);
    });

    test("should return 404 when notification does not exist", async () => {
      const token = authenticateUser();

      Notification.findOne.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/notifications/${unknownNotificationId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Notification not found.");
    });
  });

  describe("PATCH /api/notifications/:id/cancel", () => {
    test("should cancel a scheduled notification", async () => {
      const token = authenticateUser();

      const notification = {
        ...sampleNotification,
        status: "cancelled",
      };

      Notification.findOneAndUpdate.mockResolvedValue(notification);

      const response = await request(app)
        .patch(`/api/notifications/${notificationId}/cancel`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.notification.status).toBe("cancelled");

      expect(Notification.findOneAndUpdate).toHaveBeenCalledWith(
        {
          _id: notificationId,
          user: mockUser._id,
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
    });

    test("should reject cancellation when notification is no longer scheduled", async () => {
      const token = authenticateUser();

      Notification.findOneAndUpdate.mockResolvedValue(null);

      const response = await request(app)
        .patch(`/api/notifications/${notificationId}/cancel`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe(
        "Notification not found or is no longer scheduled."
      );
    });

    test("should return 404 when notification does not belong to the user or does not exist", async () => {
      const token = authenticateUser();

      Notification.findOneAndUpdate.mockResolvedValue(null);

      const response = await request(app)
        .patch(`/api/notifications/${unknownNotificationId}/cancel`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe(
        "Notification not found or is no longer scheduled."
      );
    });
  });

  describe("GET /api/notifications/:id/logs", () => {
    test("should retrieve delivery logs for a notification", async () => {
      const token = authenticateUser();

      Notification.findOne.mockResolvedValue(sampleNotification);

      DeliveryLog.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([]),
      });

      const response = await request(app)
        .get(`/api/notifications/${notificationId}/logs`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(0);
    });

    test("should return 404 when notification is not found", async () => {
      const token = authenticateUser();

      Notification.findOne.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/notifications/${unknownNotificationId}/logs`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Notification not found.");
    });
  });

  describe("GET /api/notifications/logs/all", () => {
    test("should retrieve delivery logs for the logged-in user", async () => {
      const token = authenticateUser();

      Notification.find.mockReturnValue({
        select: jest.fn().mockResolvedValue([
          { _id: notificationId },
        ]),
      });

      DeliveryLog.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([]),
          }),
        }),
      });

      const response = await request(app)
        .get("/api/notifications/logs/all")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(0);

      expect(DeliveryLog.find).toHaveBeenCalledWith({
        notification: {
          $in: [notificationId],
        },
      });
    });
  });
});
