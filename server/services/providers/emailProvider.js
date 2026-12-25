
const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASS
  ) {
    throw new Error("Email SMTP configuration is missing");
  }

  const port = Number(process.env.SMTP_PORT || 587);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid SMTP port configuration");
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

const sendEmail = async ({ recipient, message }) => {
  if (
    !recipient ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)
  ) {
    throw new Error("A valid email recipient is required");
  }

  if (process.env.DEMO_MODE === "true") {
    console.log("================================");
    console.log("DEMO EMAIL PROVIDER");
    console.log("Recipient:", recipient);
    console.log("Message:", message);
    console.log("Status: SIMULATED SUCCESS");
    console.log("================================");

    return {
      success: true,
      mode: "demo",
      message: "Simulated email provider success",
      messageId: `demo-${Date.now()}`,
    };
  }

  const emailTransporter = getTransporter();

  const result = await emailTransporter.sendMail({
    from: process.env.SMTP_USER,
    to: recipient,
    subject: "Notification Reminder",
    text: message,
  });

  return {
    success: true,
    mode: "production",
    messageId: result.messageId,
  };
};

module.exports = sendEmail;
