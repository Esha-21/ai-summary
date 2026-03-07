import { Routes, Route } from "react-router-dom";
import MeetingsList from "../pages/MeetingList";
import Dashboard from "../pages/Dashboard";
import MeetingDetails from "../pages/MeetingDetails";
import MeetingRoom from "../pages/MeetingRoom";
import ScheduledMeetings from "../pages/ScheduledMeetings";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/meetings" element={<MeetingsList />} />
      <Route path="/meetings/:id" element={<MeetingDetails />} />
      <Route path="/scheduled" element={<ScheduledMeetings />} />
      <Route path="/room/:roomId" element={<MeetingRoom />} />
    </Routes>
  );
};

export default AppRoutes;
