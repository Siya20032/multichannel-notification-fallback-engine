
import { useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  CalendarClock,
  Mail,
  MessageSquare,
  Smartphone,
  XCircle,
  Clock,
  Layers,
} from "lucide-react";

import API from "../services/api";

function NotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  // Fetch notifications from backend
  const fetchNotifications = async (manual = false) => {
    try {
      if (manual) {
        setRefreshing(true);
      }

      setError("");

      const response = await API.get("/notifications");

      setNotifications(response.data.notifications || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notification history"
      );
    } finally {
      setLoading(false);

      if (manual) {
        setRefreshing(false);
      }
    }
  };

  // Initial data loading
  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      try {
        const response = await API.get("/notifications");

        if (isMounted) {
          setNotifications(response.data.notifications || []);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load notification history"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadNotifications();

    return () => {
      isMounted = false;
    };
  }, []);

  // Cancel scheduled notification
  const cancelNotification = async (id) => {
    try {
      setCancellingId(id);
      setError("");

      await API.patch(`/notifications/${id}/cancel`);

      await fetchNotifications();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to cancel notification"
      );
    } finally {
      setCancellingId(null);
    }
  };

  const getChannelIcon = (channel) => {
    const icons = {
      email: Mail,
      sms: Smartphone,
      whatsapp: MessageSquare,
    };

    return icons[channel.toLowerCase()] || Layers;
  };

  const getStatusClass = (status) => {
    return `status-badge status-${status?.toLowerCase()}`;
  };

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unknown date";
    }

    return parsedDate.toLocaleString("en-IN");
  };

  if (loading) {
    return (
      <div className="history-loading">
        <RefreshCw size={25} className="loading-spinner" />
        <p>Loading notification history...</p>
      </div>
    );
  }

  return (
    <div className="history-page">
      <div className="page-header history-header">
        <div>
          <p className="eyebrow">NOTIFICATION MANAGEMENT</p>
          <h1>Notification History</h1>
          <p className="page-description">
            Track, review and manage your scheduled notifications.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={() => fetchNotifications(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "refresh-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="history-summary">
        <div className="history-summary-card">
          <div className="history-summary-icon">
            <History size={21} />
          </div>
          <div>
            <span>Total Notifications</span>
            <strong>{notifications.length}</strong>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon scheduled-icon">
            <Clock size={21} />
          </div>
          <div>
            <span>Scheduled</span>
            <strong>
              {notifications.filter((n) => n.status === "scheduled").length}
            </strong>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon delivered-icon">
            <Layers size={21} />
          </div>
          <div>
            <span>Delivered</span>
            <strong>
              {notifications.filter((n) => n.status === "delivered").length}
            </strong>
          </div>
        </div>
      </div>

      <div className="history-section">
        <div className="history-section-heading">
          <div>
            <h2>All Notifications</h2>
            <p>Your notification activity and delivery status</p>
          </div>

          <span className="history-count">
            {notifications.length} records
          </span>
        </div>

        {notifications.length === 0 ? (
          <div className="history-empty">
            <div className="history-empty-icon">
              <History size={30} />
            </div>
            <h3>No notifications yet</h3>
            <p>
              Notifications you create will appear here.
            </p>
          </div>
        ) : (
          <div className="notification-list">
            {notifications.map((item) => (
              <div className="notification-card" key={item._id}>
                <div className="notification-card-main">
                  <div className="notification-card-top">
                    <div className="notification-title-group">
                      <h3>{item.title || item.recipient}</h3>
                      <span className={getStatusClass(item.status)}>
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <p className="notification-recipient">
                    To: {item.recipient}
                  </p>

                  <p className="notification-message">
                    {item.message}
                  </p>

                  <div className="notification-meta">
                    {item.application && (
                      <span>
                        <Layers size={15} />
                        {item.application}
                      </span>
                    )}

                    {item.priority && (
                      <span className={`history-priority ${item.priority}`}>
                        {item.priority} priority
                      </span>
                    )}

                    <span>
                      <CalendarClock size={15} />
                      {formatDate(item.scheduledAt)}
                    </span>
                  </div>

                  <div className="notification-channels">
                    <span className="channel-heading">
                      Fallback order:
                    </span>

                    {(item.channels || []).map((channel, index) => {
                      const ChannelIcon = getChannelIcon(channel);

                      return (
                        <span
                          className="history-channel"
                          key={`${channel}-${index}`}
                        >
                          <ChannelIcon size={14} />
                          {channel}

                          {index < item.channels.length - 1 && (
                            <span className="channel-arrow">→</span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {item.status === "scheduled" && (
                  <div className="notification-card-actions">
                    <button
                      className="cancel-button"
                      onClick={() => cancelNotification(item._id)}
                      disabled={cancellingId === item._id}
                    >
                      <XCircle size={16} />

                      {cancellingId === item._id
                        ? "Cancelling..."
                        : "Cancel"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default NotificationHistory;
