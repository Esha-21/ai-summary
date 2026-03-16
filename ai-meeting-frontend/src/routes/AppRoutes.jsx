import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import MeetingsList from "../pages/MeetingList";
import MeetingDetails from "../pages/MeetingDetails";
import MeetingRoom from "../pages/MeetingRoom";
import ScheduledMeetings from "../pages/ScheduledMeetings";
import JoinMeeting from "../pages/JoinMeeting";
import Settings from "../pages/Settings";

// Wraps authenticated pages in the sidebar + topbar layout
const AppLayout = ({ children }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className={`app-layout${sidebarOpen ? " sidebar-open" : ""}`}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="layout-right">
        <Topbar onToggleSidebar={() => setSidebarOpen((open) => !open)} />
        <main className="main-content">{children}</main>
      </div>
      {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
};

// Redirects unauthenticated users to /login
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Join meeting — full screen, no sidebar */}
      <Route path="/join/:roomId" element={<JoinMeeting />} />

      {/* Meeting room — full screen, no sidebar, no auth required (join page is the gatekeeper) */}
      <Route path="/room/:roomId" element={<MeetingRoom />} />

      {/* Protected app routes with sidebar layout */}
      <Route path="/" element={
        <ProtectedRoute>
          <AppLayout><Dashboard /></AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/meetings" element={
        <ProtectedRoute>
          <AppLayout><MeetingsList /></AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/meetings/:id" element={
        <ProtectedRoute>
          <AppLayout><MeetingDetails /></AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/scheduled" element={
        <ProtectedRoute>
          <AppLayout><ScheduledMeetings /></AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/settings" element={
        <ProtectedRoute>
          <AppLayout><Settings /></AppLayout>
        </ProtectedRoute>
      } />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
