
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  XCircle,
  Clock3,
  TrendingUp,
  Activity,
  RefreshCw,
  Mail,
  MessageSquare,
  MessageCircle,
  AlertTriangle,
  Layers3,
  CalendarClock,
  Zap,
  CircleDot,
  ShieldCheck,
  Workflow,
  LayoutDashboard,
  Send,
  Radio,
  Settings,
  Search,
  ArrowRight,
} from "lucide-react";

import API from "../services/api";

const channelDetails = [
  { name: "Email", id: "email", icon: Mail, color: "email" },
  { name: "SMS", id: "sms", icon: MessageSquare, color: "sms" },
  { name: "WhatsApp", id: "whatsapp", icon: MessageCircle, color: "whatsapp" },
];

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "delivery", label: "Delivery", icon: Send },
  { id: "channels", label: "Channels", icon: Radio },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "system", label: "System", icon: Settings },
];

function Dashboard() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Fetch notifications from the backend.
  // Manual refresh shows the syncing indicator.
  const fetchNotifications = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      }

      const response = await API.get("/notifications");

      setNotifications(response.data.notifications || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load notifications."
      );
    } finally {
      setLoading(false);

      if (isManualRefresh) {
        setRefreshing(false);
      }
    }
  };

  // Initial data loading.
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
              "Unable to load notifications."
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

  const total = notifications.length;

  const delivered = notifications.filter(
    (item) => item.status === "delivered"
  ).length;

  const failed = notifications.filter(
    (item) => item.status === "failed"
  ).length;

  const scheduled = notifications.filter(
    (item) => item.status === "scheduled"
  ).length;

  const processing = notifications.filter(
    (item) => item.status === "processing"
  ).length;

  const pending = scheduled + processing;

  const completionRate =
    total === 0 ? 0 : Math.round((delivered / total) * 100);

  const channelStats = channelDetails.map((channel) => {
    const count = notifications.filter((item) =>
      item.channels?.includes(channel.id)
    ).length;

    return {
      ...channel,
      count,
      percentage:
        total === 0 ? 0 : Math.round((count / total) * 100),
    };
  });

  const priorityStats = [
    {
      name: "High",
      value: notifications.filter((item) => item.priority === "high").length,
      color: "high",
    },
    {
      name: "Medium",
      value: notifications.filter((item) => item.priority === "medium").length,
      color: "medium",
    },
    {
      name: "Low",
      value: notifications.filter((item) => item.priority === "low").length,
      color: "low",
    },
  ];

  const applicationCount = new Set(
    notifications.map((item) => item.application || "Other")
  ).size;

  const stats = [
    {
      title: "Total notifications",
      value: total,
      description: "All notification records",
      icon: Bell,
      color: "blue",
    },
    {
      title: "Delivered",
      value: delivered,
      description: "Successfully completed records",
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Failed",
      value: failed,
      description: "All channel attempts unsuccessful",
      icon: XCircle,
      color: "red",
    },
    {
      title: "Pending",
      value: pending,
      description: "Scheduled or processing",
      icon: Clock3,
      color: "orange",
    },
  ];

  const getStatusClass = (status) => {
    return {
      delivered: "status-delivered",
      failed: "status-failed",
      scheduled: "status-scheduled",
      processing: "status-processing",
      cancelled: "status-cancelled",
    }[status] || "status-scheduled";
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString();
  };

  const getChannelName = (channel) => {
    return channelDetails.find((item) => item.id === channel)?.name || channel;
  };

  const filteredNotifications = notifications.filter((item) => {
    const matchesSearch = [
      item.title,
      item.recipient,
      item.application,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(searchTerm.toLowerCase())
      );

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const renderActivityTable = (limit = null) => {
    const records = limit
      ? filteredNotifications.slice(0, limit)
      : filteredNotifications;

    if (records.length === 0) {
      return (
        <div className="dash-empty">
          <Bell size={30} />
          <h3>No matching notifications</h3>
          <p>Try changing your search or filter.</p>
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table className="notification-table dash-table">
          <thead>
            <tr>
              <th>Notification</th>
              <th>Application</th>
              <th>Recipient</th>
              <th>Fallback order</th>
              <th>Priority</th>
              <th>Scheduled at</th>
              <th>Status</th>
              <th>Attempts</th>
            </tr>
          </thead>

          <tbody>
            {records.map((item) => (
              <tr key={item._id}>
                <td className="dash-table-title">
                  {item.title || "Untitled"}
                </td>

                <td>{item.application || "Other"}</td>

                <td>{item.recipient || "—"}</td>

                <td className="dash-table-channels">
                  {item.channels?.length
                    ? item.channels.map(getChannelName).join(" → ")
                    : "—"}
                </td>

                <td>
                  <span
                    className={`priority-label ${item.priority || "medium"}`}
                  >
                    {item.priority || "medium"}
                  </span>
                </td>

                <td>{formatDate(item.scheduledAt)}</td>

                <td>
                  <span
                    className={`status-badge ${getStatusClass(item.status)}`}
                  >
                    {item.status || "unknown"}
                  </span>
                </td>

                <td>{item.attempts ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="dashboard dashboard-redesign">
        <div className="dashboard-loading">
          <RefreshCw className="refresh-spinning" size={25} />
          <p>Preparing your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard dashboard-redesign">
      {/* DASHBOARD HEADER */}

      <header className="dash-hero">
        <div className="dash-hero-content">
          <div className="dash-eyebrow">
            <span className="dash-live-dot" />
            NOTIFYFLOW / OPERATIONS
          </div>

          <h1>Control Center</h1>

          <p>
            Monitor your notification infrastructure, delivery performance
            and multichannel activity.
          </p>
        </div>

        <button
          className="dash-refresh"
          onClick={() => fetchNotifications(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "refresh-spinning" : ""}
          />
          {refreshing ? "Syncing..." : "Refresh"}
        </button>
      </header>

      {error && <div className="error-message">{error}</div>}

      {/* HORIZONTAL NAVIGATION TABS */}

      <nav className="notify-tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              className={`notify-tab ${
                activeTab === tab.id ? "active" : ""
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* OVERVIEW TAB */}

      {activeTab === "overview" && (
        <div className="notify-tab-content">
          <section className="notify-metrics">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div className="notify-metric" key={stat.title}>
                  <div className="notify-metric-top">
                    <span>{stat.title}</span>
                    <Icon size={19} />
                  </div>

                  <strong>{stat.value}</strong>

                  <small>{stat.description}</small>
                </div>
              );
            })}
          </section>

          <section className="dash-panel notify-performance">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">PERFORMANCE</span>
                <h2>Delivery completion</h2>
                <p>Based on notification record statuses</p>
              </div>

              <TrendingUp size={22} />
            </div>

            <div className="notify-performance-main">
              <div>
                <strong>{completionRate}%</strong>
                <span>
                  {delivered} of {total} notifications delivered
                </span>
              </div>

              <div className="notify-performance-side">
                <span>Delivered <b>{delivered}</b></span>
                <span>Failed <b>{failed}</b></span>
                <span>Pending <b>{pending}</b></span>
              </div>
            </div>

            <div className="dash-progress-track">
              <div
                className="dash-progress-value"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </section>

          <section className="dash-panel notify-activity-preview">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">LATEST ACTIVITY</span>
                <h2>Recent notifications</h2>
                <p>Your latest notification records</p>
              </div>

              <button
                className="notify-text-button"
                onClick={() => setActiveTab("activity")}
              >
                View all <ArrowRight size={15} />
              </button>
            </div>

            {renderActivityTable(5)}
          </section>
        </div>
      )}

      {/* DELIVERY TAB */}

      {activeTab === "delivery" && (
        <div className="notify-tab-content">
          <section className="notify-metrics">
            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Completion rate</span>
                <TrendingUp size={19} />
              </div>
              <strong>{completionRate}%</strong>
              <small>Delivered notification records</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Delivered</span>
                <CheckCircle2 size={19} />
              </div>
              <strong>{delivered}</strong>
              <small>Successful notification records</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Failed</span>
                <XCircle size={19} />
              </div>
              <strong>{failed}</strong>
              <small>Unsuccessful notification records</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Awaiting</span>
                <Clock3 size={19} />
              </div>
              <strong>{pending}</strong>
              <small>Scheduled and processing</small>
            </div>
          </section>

          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">
                  DELIVERY INTELLIGENCE
                </span>
                <h2>Delivery performance</h2>
                <p>Overall completion across notification records</p>
              </div>
              <TrendingUp size={22} />
            </div>

            <div className="notify-performance-main">
              <div>
                <strong>{completionRate}%</strong>
                <span>Overall completion rate</span>
              </div>
            </div>

            <div className="dash-progress-track">
              <div
                className="dash-progress-value"
                style={{ width: `${completionRate}%` }}
              />
            </div>

            <div className="dash-priority-list">
              {[
                { label: "Delivered", value: delivered, color: "delivered" },
                { label: "Failed", value: failed, color: "failed" },
                { label: "Scheduled", value: scheduled, color: "pending" },
                { label: "Processing", value: processing, color: "pending" },
              ].map((item) => (
                <div className="dash-priority-row" key={item.label}>
                  <div className="dash-priority-name">
                    <span className={`dash-priority-dot ${item.color}`} />
                    {item.label}
                  </div>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">FALLBACK ENGINE</span>
                <h2>Multichannel execution flow</h2>
                <p>Fallback logic when a provider attempt fails</p>
              </div>
              <Workflow size={22} />
            </div>

            <div className="notify-flow">
              <div className="notify-flow-step">
                <div className="notify-flow-icon">
                  <Send size={21} />
                </div>
                <strong>Primary channel</strong>
                <span>First configured channel</span>
              </div>

              <div className="notify-flow-arrow">→</div>

              <div className="notify-flow-step">
                <div className="notify-flow-icon">
                  <RefreshCw size={21} />
                </div>
                <strong>Fallback</strong>
                <span>Next channel on failure</span>
              </div>

              <div className="notify-flow-arrow">→</div>

              <div className="notify-flow-step">
                <div className="notify-flow-icon">
                  <ShieldCheck size={21} />
                </div>
                <strong>Final result</strong>
                <span>Success or all attempts failed</span>
              </div>
            </div>

            <p className="notify-note">
              The actual sequence depends on the channel order configured
              for each notification.
            </p>
          </section>
        </div>
      )}

      {/* CHANNELS TAB */}

      {activeTab === "channels" && (
        <div className="notify-tab-content">
          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">CHANNEL MANAGEMENT</span>
                <h2>Communication channels</h2>
                <p>Channel selection across your notification records</p>
              </div>
              <Radio size={22} />
            </div>

            <div className="notify-channel-list">
              {channelStats.map((channel) => {
                const Icon = channel.icon;

                return (
                  <div className="notify-channel-row" key={channel.id}>
                    <div className={`dash-channel-icon ${channel.color}`}>
                      <Icon size={21} />
                    </div>

                    <div className="notify-channel-info">
                      <strong>{channel.name}</strong>
                      <span>
                        Selected in {channel.count} notification records
                      </span>

                      <div className="dash-channel-track">
                        <div
                          className={`dash-channel-fill ${channel.color}`}
                          style={{ width: `${channel.percentage}%` }}
                        />
                      </div>
                    </div>

                    <strong className="notify-channel-percent">
                      {channel.percentage}%
                    </strong>
                  </div>
                );
              })}
            </div>

            <p className="notify-note">
              These percentages represent channel selections, not actual
              provider delivery success rates.
            </p>
          </section>

          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">
                  PRIORITY DISTRIBUTION
                </span>
                <h2>Notification urgency</h2>
                <p>Records grouped by assigned priority</p>
              </div>
              <AlertTriangle size={22} />
            </div>

            <div className="dash-priority-list">
              {priorityStats.map((item) => (
                <div className="dash-priority-row" key={item.name}>
                  <div className="dash-priority-name">
                    <span className={`dash-priority-dot ${item.color}`} />
                    {item.name}
                  </div>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ACTIVITY TAB */}

      {activeTab === "activity" && (
        <div className="notify-tab-content">
          <section className="dash-panel notify-activity-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">ACTIVITY STREAM</span>
                <h2>Notification history</h2>
                <p>Search and filter your notification records</p>
              </div>
              <Activity size={22} />
            </div>

            <div className="notify-activity-controls">
              <div className="notify-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search title, recipient or application..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="delivered">Delivered</option>
                <option value="failed">Failed</option>
                <option value="scheduled">Scheduled</option>
                <option value="processing">Processing</option>
              </select>
            </div>

            <div className="notify-result-count">
              Showing {filteredNotifications.length} of {total} records
            </div>

            {renderActivityTable()}
          </section>
        </div>
      )}

      {/* SYSTEM TAB */}

      {activeTab === "system" && (
        <div className="notify-tab-content">
          <section className="notify-metrics">
            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Applications used</span>
                <Layers3 size={19} />
              </div>
              <strong>{applicationCount}</strong>
              <small>Applications in your records</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Channels available</span>
                <Radio size={19} />
              </div>
              <strong>{channelDetails.length}</strong>
              <small>Email, SMS and WhatsApp</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Scheduled</span>
                <CalendarClock size={19} />
              </div>
              <strong>{scheduled}</strong>
              <small>Waiting for scheduled execution</small>
            </div>

            <div className="notify-metric">
              <div className="notify-metric-top">
                <span>Processing</span>
                <Activity size={19} />
              </div>
              <strong>{processing}</strong>
              <small>Currently processing records</small>
            </div>
          </section>

          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">SYSTEM STATUS</span>
                <h2>Queue monitor</h2>
                <p>Current notification processing state</p>
              </div>
              <Zap size={22} />
            </div>

            <div className="dash-health-banner">
              <div className="dash-health-icon">
                <CircleDot size={21} />
              </div>

              <div>
                <strong>
                  {pending > 0
                    ? "Notifications awaiting processing"
                    : "No pending notifications"}
                </strong>
                <p>{pending} notification(s) awaiting completion.</p>
              </div>
            </div>

            <div className="dash-overview-row">
              <span><CalendarClock size={16} /> Scheduled records</span>
              <strong>{scheduled}</strong>
            </div>

            <div className="dash-overview-row">
              <span><Activity size={16} /> Processing records</span>
              <strong>{processing}</strong>
            </div>

            <div className="dash-overview-row">
              <span><CheckCircle2 size={16} /> Delivered records</span>
              <strong>{delivered}</strong>
            </div>

            <div className="dash-overview-row">
              <span><XCircle size={16} /> Failed records</span>
              <strong>{failed}</strong>
            </div>
          </section>

          <section className="dash-panel">
            <div className="dash-panel-heading">
              <div>
                <span className="dash-section-label">
                  PLATFORM CONFIGURATION
                </span>
                <h2>Notification infrastructure</h2>
                <p>Available application capabilities</p>
              </div>
              <Settings size={22} />
            </div>

            <div className="dash-overview-row">
              <span><Mail size={16} /> Email channel</span>
              <strong>Available</strong>
            </div>

            <div className="dash-overview-row">
              <span><MessageSquare size={16} /> SMS channel</span>
              <strong>Configured status varies</strong>
            </div>

            <div className="dash-overview-row">
              <span><MessageCircle size={16} /> WhatsApp channel</span>
              <strong>Configured status varies</strong>
            </div>

            <p className="notify-note">
              Provider credentials and actual delivery status must be
              verified separately. Demo-mode results are simulations.
            </p>
          </section>
        </div>
      )}

      {/* FOOTER */}

      <footer className="dash-footer">
        <span>NF / NOTIFYFLOW</span>
        <span>Multichannel Notification Management</span>
      </footer>
    </div>
  );
}

export default Dashboard;
