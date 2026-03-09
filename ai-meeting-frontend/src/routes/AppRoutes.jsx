import { Routes, Route, Navigate, useLocation } from "react-router-dom";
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
const AppLayout = ({ children }) => (
  <div className="app-layout">
    <Sidebar />
    <div className="layout-right">
      <Topbar />
      <main className="main-content">{children}</main>
    </div>
  </div>
);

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
