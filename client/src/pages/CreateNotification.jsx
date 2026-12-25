
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  MessageSquare,
  MessageCircle,
  Send,
  Clock,
  ArrowUp,
  ArrowDown,
  Check,
  ShieldCheck,
} from "lucide-react";

import API from "../services/api";

const availableChannels = [
  { id: "email", label: "Email", icon: Mail },
  { id: "sms", label: "SMS", icon: MessageSquare },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
];

const applications = [
  "Online Shopping",
  "Banking",
  "Food Delivery",
  "Healthcare",
  "Travel",
  "Other",
];

function CreateNotification() {
  const navigate = useNavigate();

  const [application, setApplication] = useState("Online Shopping");
  const [title, setTitle] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("medium");

  const [channels, setChannels] = useState([
    "sms",
    "whatsapp",
    "email",
  ]);

  const [scheduledAt, setScheduledAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Calculate minimum date and time once when component mounts
  const [minimumDateTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

    return now.toISOString().slice(0, 16);
  });

  const toggleChannel = (channel) => {
    setChannels((current) =>
      current.includes(channel)
        ? current.filter((item) => item !== channel)
        : [...current, channel]
    );
  };

  const moveChannel = (index, direction) => {
    const next = [...channels];
    const target = index + direction;

    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [
      next[target],
      next[index],
    ];

    setChannels(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (
      !application ||
      !title.trim() ||
      !recipient.trim() ||
      !message.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (channels.length === 0) {
      setError("Select at least one notification channel.");
      return;
    }

    if (!scheduledAt || new Date(scheduledAt) <= new Date()) {
      setError("Please select a future schedule date and time.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/notifications", {
        application,
        title: title.trim(),
        recipient: recipient.trim(),
        message: message.trim(),
        priority,
        channels,
        scheduledAt: new Date(scheduledAt).toISOString(),
      });

      console.log("Notification created:", response.data);

      navigate("/history");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to schedule notification."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-page">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">NOTIFICATION MANAGEMENT</p>
          <h1>Create Notification</h1>
          <p className="page-description">
            Schedule a message with intelligent multichannel fallback.
          </p>
        </div>
      </div>

      <form className="notification-form" onSubmit={handleSubmit}>
        {/* APPLICATION DETAILS */}
        <div className="form-section">
          <div className="form-section-title">
            <span className="section-number">01</span>
            <div>
              <h3>Application Details</h3>
              <p>Choose the application sending this notification.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field-group application-dropdown">
              Select Application

              <select
                value={application}
                onChange={(e) => setApplication(e.target.value)}
                required
              >
                <option value="">Select an application</option>
                {applications.map((item) => (
                  <option value={item} key={item}>
                    {item}
                  </option>
                ))}
              </select>

              <span className="field-hint">
                Select the source of this notification.
              </span>
            </label>
          </div>
        </div>

        {/* MESSAGE DETAILS */}
        <div className="form-section">
          <div className="form-section-title">
            <span className="section-number">02</span>
            <div>
              <h3>Message Details</h3>
              <p>Enter the recipient and notification content.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field-group full-width">
              Notification Title

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Order confirmation"
                required
              />
            </label>

            <label className="field-group full-width">
              Recipient

              <input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Email address or phone number"
                required
              />

              <span className="field-hint">
                Enter the recipient's email address or mobile number.
              </span>
            </label>

            <label className="field-group priority-field">
              Priority

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>

            <label className="field-group full-width message-field">
              <span>Message</span>

              <textarea
                rows="5"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your notification message..."
                required
              />

              <span className="message-counter">
                <span>
                  {message.length === 0
                    ? "Your message content"
                    : "Message length"}
                </span>
                <strong>{message.length} characters</strong>
              </span>
            </label>
          </div>
        </div>

        {/* FALLBACK CHANNEL PRIORITY */}
        <div className="form-section fallback-section">
          <div className="form-section-title">
            <span className="section-number">03</span>
            <div>
              <h3>Fallback Channel Priority</h3>
              <p>
                Select channels and arrange the order in which they
                will be attempted.
              </p>
            </div>
          </div>

          <div className="fallback-selection-heading">
            <div>
              <h4>Available Channels</h4>
              <p>Choose the channels for this notification.</p>
            </div>
            <span className="fallback-selected-count">
              {channels.length} of 3 selected
            </span>
          </div>

          <div className="channel-selection">
            {availableChannels.map((channel) => {
              const Icon = channel.icon;
              const selected = channels.includes(channel.id);

              return (
                <button
                  type="button"
                  key={channel.id}
                  className={`channel-option ${
                    selected ? "selected" : ""
                  }`}
                  onClick={() => toggleChannel(channel.id)}
                  aria-pressed={selected}
                >
                  <span className="channel-option-icon">
                    <Icon size={20} />
                  </span>

                  <span className="channel-option-name">
                    {channel.label}
                  </span>

                  <span className="channel-check">
                    {selected ? <Check size={15} /> : "Add"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="priority-list">
            <div className="priority-list-heading">
              <div>
                <h4>Delivery Execution Order</h4>
                <p>
                  Use the arrows to change the channel priority.
                </p>
              </div>
              <ShieldCheck size={19} />
            </div>

            {channels.length === 0 ? (
              <div className="fallback-empty">
                <MessageSquare size={22} />
                <strong>No channels selected</strong>
                <span>Select at least one channel above to continue.</span>
              </div>
            ) : (
              <div className="priority-items">
                {channels.map((channel, index) => {
                  const channelDetails = availableChannels.find(
                    (item) => item.id === channel
                  );

                  const Icon = channelDetails?.icon;

                  return (
                    <div className="priority-item" key={channel}>
                      <span className="priority-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="priority-channel-icon">
                        {Icon && <Icon size={19} />}
                      </span>

                      <div className="priority-channel-info">
                        <strong>{channelDetails?.label}</strong>
                        <span>
                          {index === 0
                            ? "First delivery attempt"
                            : `Fallback attempt ${index}`}
                        </span>
                      </div>

                      <span
                        className={`priority-role ${
                          index === 0 ? "primary" : "fallback"
                        }`}
                      >
                        {index === 0
                          ? "Primary"
                          : `Fallback ${index}`}
                      </span>

                      <div className="priority-actions">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveChannel(index, -1)}
                          aria-label={`Move ${channelDetails?.label} up`}
                        >
                          <ArrowUp size={16} />
                        </button>

                        <button
                          type="button"
                          disabled={index === channels.length - 1}
                          onClick={() => moveChannel(index, 1)}
                          aria-label={`Move ${channelDetails?.label} down`}
                        >
                          <ArrowDown size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* SCHEDULE DELIVERY */}
        <div className="form-section schedule-section">
          <div className="form-section-title">
            <span className="section-number">04</span>
            <div>
              <h3>Schedule Delivery</h3>
              <p>Choose when the notification should be processed.</p>
            </div>
          </div>

          <div className="schedule-content">
            <label className="field-group schedule-field">
              <span>
                <Clock size={16} />
                Schedule Date and Time
              </span>

              <input
                type="datetime-local"
                value={scheduledAt}
                min={minimumDateTime}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />

              <span className="field-hint">
                Select a future date and time for processing.
              </span>
            </label>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* FORM ACTIONS */}
        <div className="form-footer">
          <button
            type="button"
            className="cancel-button"
            onClick={() => navigate("/dashboard")}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="submit-button"
            disabled={loading}
          >
            <Send size={17} />
            {loading ? "Scheduling..." : "Schedule Notification"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateNotification;
