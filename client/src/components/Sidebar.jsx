
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth.js";

import {
  LayoutDashboard,
  PlusCircle,
  History,
  LogOut,
  Bell,
  Activity,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const menuItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/create", label: "Create Notification", icon: PlusCircle },
    { to: "/history", label: "Notification History", icon: History },
    { to: "/live", label: "Live Monitoring", icon: Activity },
  ];

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      {/* SIDEBAR HEADER */}
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Bell size={23} />
          </div>

          {!collapsed && (
            <div className="brand-text">
              <h2>NotifyFlow</h2>
              <span>Notification Engine</span>
            </div>
          )}
        </div>

        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen size={19} />
          ) : (
            <PanelLeftClose size={19} />
          )}
        </button>
      </div>

      {/* NAVIGATION */}
      <div className="sidebar-section">
        {!collapsed && (
          <p className="sidebar-label">WORKSPACE</p>
        )}

        {menuItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            title={collapsed ? label : ""}
          >
            <Icon size={19} />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </div>

      {/* SIDEBAR FOOTER */}
      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="user-avatar">
            {(user?.name || user?.email || "U")
              .charAt(0)
              .toUpperCase()}
          </div>

          {!collapsed && (
            <div className="user-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.email}</span>
            </div>
          )}
        </div>

        {/* LOGOUT BUTTON */}
        <button
          className="logout-button"
          onClick={handleLogout}
          title={collapsed ? "Logout" : ""}
          aria-label="Logout"
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
