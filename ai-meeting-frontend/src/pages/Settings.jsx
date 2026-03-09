import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  user:    "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  bell:    "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  shield:  "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  ai:      "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
  save:    "M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4",
};

const Toggle = ({ checked, onChange }) => (
  <label className="toggle-switch">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
    <span className="toggle-slider" />
  </label>
);

const SectionHeader = ({ icon, title, description }) => (
  <div className="settings-section-header">
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(99,102,241,0.15)", color: "#818CF8", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon path={icon} size={15} />
      </div>
      <div>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>{title}</h2>
        {description && <p style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: 1 }}>{description}</p>}
      </div>
    </div>
  </div>
);

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName]   = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [saved, setSaved] = useState(false);

  const [notifs, setNotifs] = useState({
    emailReminders: true,
    summaryReady: true,
    weeklyDigest: false,
  });
  const [aiPrefs, setAiPrefs] = useState({
    autoSummarize: true,
    detectRisks: true,
    sentimentAnalysis: true,
    generateTasks: true,
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    updateProfile({ name: name.trim(), email: email.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
          Settings
        </h1>
        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 3 }}>
          Manage your account preferences and AI configuration
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}>
        {/* Left column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Profile */}
          <div className="settings-section">
            <SectionHeader icon={PATHS.user} title="Profile" description="Update your display name and email" />
            <form onSubmit={handleSaveProfile}>
              <div className="settings-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 14 }}>
                <div>
                  <label className="form-label" htmlFor="s-name">Full name</label>
                  <input id="s-name" className="input-dark" type="text" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div>
                  <label className="form-label" htmlFor="s-email">Email address</label>
                  <input id="s-email" className="input-dark" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                </div>

                {/* Avatar preview */}
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 13, background: "linear-gradient(135deg,#6366F1,#22C55E)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "1rem", color: "white" }}>
                    {name ? name.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase() : "?"}
                  </div>
                  <div>
                    <p style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)" }}>{name || "Your name"}</p>
                    <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Avatar auto-generated from initials</p>
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 7, padding: "9px 18px" }}>
                  <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 7 }}>
                    <Icon path={PATHS.save} size={14} />
                    {saved ? "Saved!" : "Save changes"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Security */}
          <div className="settings-section">
            <SectionHeader icon={PATHS.shield} title="Security" description="Account access and session management" />
            <div className="settings-row">
              <div>
                <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-primary)" }}>Password</p>
                <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>Last changed never</p>
              </div>
              <button className="btn-ghost" style={{ fontSize: "0.78rem", padding: "6px 14px" }}>Change password</button>
            </div>
            <div className="settings-row">
              <div>
                <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-primary)" }}>Two-factor authentication</p>
                <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>Add an extra layer of security</p>
              </div>
              <button className="btn-ghost" style={{ fontSize: "0.78rem", padding: "6px 14px" }}>Enable 2FA</button>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Notifications */}
          <div className="settings-section">
            <SectionHeader icon={PATHS.bell} title="Notifications" description="Control how and when you receive alerts" />
            {[
              { key: "emailReminders", label: "Email reminders", desc: "10-minute reminder before meetings" },
              { key: "summaryReady",   label: "Summary ready",   desc: "Notify when AI summary is generated" },
              { key: "weeklyDigest",   label: "Weekly digest",   desc: "Summary of your week's meetings" },
            ].map(({ key, label, desc }) => (
              <div key={key} className="settings-row">
                <div>
                  <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-primary)" }}>{label}</p>
                  <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>{desc}</p>
                </div>
                <Toggle checked={notifs[key]} onChange={v => setNotifs(p => ({ ...p, [key]: v }))} />
              </div>
            ))}
          </div>

          {/* AI preferences */}
          <div className="settings-section">
            <SectionHeader icon={PATHS.ai} title="AI Features" description="Configure AI analysis for your meetings" />
            {[
              { key: "autoSummarize",     label: "Auto-summarize",      desc: "Generate summaries after every meeting" },
              { key: "detectRisks",       label: "Risk detection",       desc: "Flag potential risks in discussions" },
              { key: "sentimentAnalysis", label: "Sentiment analysis",   desc: "Measure meeting mood and tone" },
              { key: "generateTasks",     label: "Action items",         desc: "Extract tasks from meeting transcripts" },
            ].map(({ key, label, desc }) => (
              <div key={key} className="settings-row">
                <div>
                  <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-primary)" }}>{label}</p>
                  <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>{desc}</p>
                </div>
                <Toggle checked={aiPrefs[key]} onChange={v => setAiPrefs(p => ({ ...p, [key]: v }))} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
