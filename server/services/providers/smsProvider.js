const sendSMS = async ({ recipient, message }) => {
  throw new Error(
    "SMS provider is not configured yet. Cannot send SMS."
  );
};

module.exports = sendSMS;