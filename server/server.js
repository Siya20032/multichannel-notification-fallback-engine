
require("dotenv").config();

const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");

const startNotificationScheduler = require("./scheduler/notificationScheduler");

const PORT = process.env.PORT || 5002;

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  },
});

// Make Socket.IO accessible to controllers and services.
app.set("io", io);

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

let schedulerTask = null;

const startServer = async () => {
  try {
    await connectDB();

    schedulerTask = startNotificationScheduler();

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Socket.IO server initialized");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down server...`);

  try {
    if (schedulerTask) {
      schedulerTask.stop();
    }

    io.close();

    httpServer.close(async () => {
      try {
        await mongoose.connection.close();

        console.log("Server and MongoDB connection closed.");
        process.exit(0);
      } catch (error) {
        console.error("MongoDB shutdown error:", error.message);
        process.exit(1);
      }
    });
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
