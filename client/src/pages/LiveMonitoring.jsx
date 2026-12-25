
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Mail,
  MessageSquare,
  MessageCircle,
  Clock,
  AlertTriangle,
  Radio,
  TrendingUp,
} from "lucide-react";

import API from "../services/api";
import socket from "../services/socket";

function LiveMonitoring() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  // Fetch delivery logs from backend
  const fetchLogs = useCallback(async (manual = false) => {
    try {
      if (manual) {
        setRefreshing(true);
      }

      const response = await API.get("/notifications/logs/all");

      setLogs(response.data.logs || []);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve live monitoring data."
      );
    } finally {
      setLoading(false);

      if (manual) {
        setRefreshing(false);
      }
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    let isMounted = true;

    const loadLogs = async () => {
      try {
        const response = await API.get("/notifications/logs/all");

        if (isMounted) {
          setLogs(response.data.logs || []);
          setError("");
          setLastUpdated(new Date());
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              "Unable to retrieve live monitoring data."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadLogs();

    return () => {
      isMounted = false;
    };
  }, []);

  // Socket.IO connection and event listeners
  useEffect(() => {
    const handleConnect = () => {
      console.log("Socket.IO connected:", socket.id);
      setSocketConnected(true);

      // Fetch latest data after reconnecting
      fetchLogs();
    };

    const handleDisconnect = () => {
      console.log("Socket.IO disconnected");
      setSocketConnected(false);
    };

    const handleLiveUpdate = () => {
      console.log("New notification activity received");
      fetchLogs();
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("delivery-log:new", handleLiveUpdate);
    socket.on("notification:updated", handleLiveUpdate);

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("delivery-log:new", handleLiveUpdate);
      socket.off("notification:updated", handleLiveUpdate);

      socket.disconnect();
    };
  }, [fetchLogs]);

  // Summary statistics
  const totalAttempts = logs.length;

  const successfulAttempts = logs.filter(
    (log) => log.status === "success"
  ).length;

  const failedAttempts = logs.filter(
    (log) => log.status === "failed"
  ).length;

  const successRate =
    totalAttempts > 0
      ? Math.round((successfulAttempts / totalAttempts) * 100)
      : 0;

  // Channel statistics
  const channels = [
    {
      name: "Email",
      key: "email",
      icon: Mail,
      color: "blue",
    },
    {
      name: "SMS",
      key: "sms",
      icon: MessageSquare,
      color: "purple",
    },
    {
      name: "WhatsApp",
      key: "whatsapp",
      icon: MessageCircle,
      color: "green",
    },
  ];

  const getChannelCount = (channel) =>
    logs.filter((log) => log.channel === channel).length;

  const getChannelSuccess = (channel) =>
    logs.filter(
      (log) => log.channel === channel && log.status === "success"
    ).length;

  const getChannelFailure = (channel) =>
    logs.filter(
      (log) => log.channel === channel && log.status === "failed"
    ).length;

  const getChannelIcon = (channel) => {
    if (channel === "email") return Mail;
    if (channel === "sms") return MessageSquare;
    return MessageCircle;
  };

  const formatDate = (date) => {
    if (!date) return "Unknown time";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Unknown time";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="live-loading">
        <div className="loading-spinner"></div>
        <p>Loading live monitoring data...</p>
      </div>
    );
  }

  return (
    <div className="live-page">
      {/* PAGE HEADER */}
      <div className="live-header">
        <div>
          <div className="live-heading">
            <h1>Live Monitoring</h1>

            <span className="live-indicator">
              <span className="live-dot"></span>
              LIVE
            </span>
          </div>

          <p>
            Monitor notification attempts, provider responses,
            and channel performance in real time.
          </p>
        </div>

        <button
          className="live-refresh-button"
          onClick={() => fetchLogs(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "refresh-spinning" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* CONNECTION STATUS */}
      <div className="live-update-info">
        <Radio size={15} />

        <span>
          {socketConnected
            ? "Socket.IO Connected • Instant updates enabled"
            : "Socket.IO Disconnected • Live updates unavailable"}

          {lastUpdated &&
            ` • Updated ${lastUpdated.toLocaleTimeString()}`}
        </span>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="live-error">
          <AlertTriangle size={18} />
          <span>{error}</span>

          <button onClick={() => fetchLogs(true)}>
            Retry
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="live-stats-grid">
        <div className="live-stat-card">
          <div className="live-stat-top">
            <span>Total Attempts</span>
            <div className="live-stat-icon total">
              <Activity size={21} />
            </div>
          </div>

          <h2>{totalAttempts}</h2>
          <p>Recorded delivery attempts</p>
        </div>

        <div className="live-stat-card">
          <div className="live-stat-top">
            <span>Successful</span>
            <div className="live-stat-icon success">
              <CheckCircle2 size={21} />
            </div>
          </div>

          <h2>{successfulAttempts}</h2>
          <p>Successful provider attempts</p>
        </div>

        <div className="live-stat-card">
          <div className="live-stat-top">
            <span>Failed</span>
            <div className="live-stat-icon failed">
              <XCircle size={21} />
            </div>
          </div>

          <h2>{failedAttempts}</h2>
          <p>Failed provider attempts</p>
        </div>

        <div className="live-stat-card">
          <div className="live-stat-top">
            <span>Success Rate</span>
            <div className="live-stat-icon rate">
              <TrendingUp size={21} />
            </div>
          </div>

          <h2>{successRate}%</h2>
          <p>Successful attempts / total attempts</p>
        </div>
      </div>

      {/* CHANNEL PERFORMANCE */}
      <section className="live-section">
        <div className="live-section-heading">
          <div>
            <h2>Channel Performance</h2>
            <p>
              Delivery attempts grouped by communication channel.
            </p>
          </div>
        </div>

        <div className="channel-monitor-grid">
          {channels.map((channel) => {
            const Icon = channel.icon;
            const total = getChannelCount(channel.key);
            const success = getChannelSuccess(channel.key);
            const failed = getChannelFailure(channel.key);

            return (
              <div
                className="channel-monitor-card"
                key={channel.key}
              >
                <div className="channel-monitor-header">
                  <div
                    className={`channel-monitor-icon ${channel.color}`}
                  >
                    <Icon size={21} />
                  </div>

                  <span>{channel.name}</span>
                  <strong>{total}</strong>
                </div>

                <div className="channel-progress-track">
                  <div
                    className={`channel-progress-fill ${channel.color}`}
                    style={{
                      width: `${
                        total > 0 ? (success / total) * 100 : 0
                      }%`,
                    }}
                  ></div>
                </div>

                <div className="channel-monitor-details">
                  <span className="channel-success">
                    <CheckCircle2 size={14} />
                    {success} Success
                  </span>

                  <span className="channel-failed">
                    <XCircle size={14} />
                    {failed} Failed
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* RECENT DELIVERY ACTIVITY */}
      <section className="live-section">
        <div className="live-section-heading">
          <div>
            <h2>Recent Delivery Activity</h2>
            <p>
              Delivery attempts recorded by your backend.
            </p>
          </div>

          <span className="activity-count">
            {logs.length} Records
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="live-empty">
            <Activity size={35} />

            <h3>No delivery activity yet</h3>

            <p>
              Delivery attempts will appear here when your
              notification scheduler processes notifications.
            </p>
          </div>
        ) : (
          <div className="live-activity-list">
            {logs.map((log) => {
              const Icon = getChannelIcon(log.channel);
              const notification = log.notification;

              return (
                <div
                  className="live-activity-item"
                  key={log._id}
                >
                  <div
                    className={`activity-channel-icon ${log.channel}`}
                  >
                    <Icon size={19} />
                  </div>

                  <div className="activity-main">
                    <div className="activity-title-row">
                      <h3>
                        {log.channel?.toUpperCase()} Attempt
                      </h3>

                      <span
                        className={`activity-status ${log.status}`}
                      >
                        {log.status === "success" ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <XCircle size={13} />
                        )}

                        {log.status}
                      </span>
                    </div>

                    <p className="activity-recipient">
                      {notification?.recipient || "Unknown recipient"}
                    </p>

                    <div className="activity-meta">
                      <span>
                        {notification?.title || "Notification"}
                      </span>

                      <span>
                        {notification?.application || "Other"}
                      </span>
                    </div>

                    {log.errorMessage && (
                      <div className="activity-error-message">
                        <AlertTriangle size={14} />
                        {log.errorMessage}
                      </div>
                    )}

                    {log.providerResponse && (
                      <div className="activity-provider-response">
                        Provider: {log.providerResponse}
                      </div>
                    )}

                    <div className="activity-time">
                      <Clock size={13} />
                      {formatDate(log.attemptedAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default LiveMonitoring;
