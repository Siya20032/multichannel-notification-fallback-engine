const sendWhatsApp = async ({ recipient, message }) => {
  throw new Error(
    "WhatsApp provider is not configured yet. Cannot send WhatsApp message."
  );
};

module.exports = sendWhatsApp;