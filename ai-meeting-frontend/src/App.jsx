import Topbar from "./components/Topbar";
import AppRoutes from "./routes/AppRoutes";

function App() {
  return (
    <div className="layout-wrapper">
      {/* Background orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <Topbar />

      <main className="main-content">
        <AppRoutes />
      </main>
    </div>
  );
}

export default App;