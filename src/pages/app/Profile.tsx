import { User, Camera, Ruler, Weight, Crown, Sun, Moon, Bell, Globe, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "@/context/I18nContext";

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t, setLang } = useI18n();
  const [isEditing, setIsEditing] = useState(false);
  const [height, setHeight] = useState(user?.height || 0);
  const [weight, setWeight] = useState(user?.weight || 0);
  const [name, setName] = useState(user?.name || "");
  const [language, setLanguage] = useState(localStorage.getItem("fithub_lang") || "en");
  const [notifications, setNotifications] = useState(() => JSON.parse(localStorage.getItem("fithub_notifications") || "true"));
  const navigate = useNavigate();

  const handleSave = () => { updateUser({ name, height, weight }); setIsEditing(false); };

  const card = { backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" };

  return (
    <div style={{ padding: "24px 20px 40px", maxWidth: 720, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(20px, 4vw, 28px)", fontWeight: 700 }}>My Profile</h1>
        <button onClick={toggleTheme} style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: isDark ? "var(--amber)" : "var(--text-secondary)" }}>
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* Avatar + Info */}
      <div style={{ ...card, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20, marginBottom: 16 }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          <img src={user?.avatar} alt="Avatar" style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border-light)" }} />
          <button style={{ position: "absolute", bottom: 0, right: 0, width: 26, height: 26, borderRadius: "50%", backgroundColor: "var(--accent)", color: "#0A0A0B", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Camera size={13} />
          </button>
        </div>
        <div style={{ flex: 1, minWidth: 180 }}>
          <h2 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 20, fontWeight: 700 }}>{user?.name}</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{user?.email}</p>
          <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
            {user?.isPremium ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 20, backgroundColor: "rgba(255,179,64,0.12)", border: "1px solid rgba(255,179,64,0.3)", fontSize: 12, fontWeight: 700, color: "var(--amber)" }}>
                <Crown size={12} /> Premium Member
              </span>
            ) : (
              <button onClick={() => navigate("/app/pricing")} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 12px", borderRadius: 20, backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.25)", fontSize: 12, fontWeight: 700, color: "var(--accent)", cursor: "pointer" }}>
                ⚡ Upgrade to Premium
              </button>
            )}
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, color: "var(--accent)" }}>{user?.points?.toLocaleString() ?? 0}</p>
          <p style={{ fontSize: 11, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Points</p>
        </div>
      </div>

      {/* Body Metrics */}
      <div style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Body Metrics</h3>
          <button onClick={() => isEditing ? handleSave() : setIsEditing(true)} style={{ padding: "6px 16px", borderRadius: 9, backgroundColor: isEditing ? "var(--accent)" : "var(--bg-surface)", border: `1px solid ${isEditing ? "transparent" : "var(--border)"}`, color: isEditing ? "#0A0A0B" : "var(--text-secondary)", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: isEditing ? "'Chakra Petch', sans-serif" : "inherit" }}>
            {isEditing ? "Save" : "Edit"}
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[
            { label: "Height", icon: Ruler, unit: "cm", val: height, set: setHeight },
            { label: "Weight", icon: Weight, unit: "kg", val: weight, set: setWeight },
          ].map((field) => (
            <div key={field.label} style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <field.icon size={14} color="var(--text-secondary)" />
                <span style={{ fontSize: 11, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{field.label}</span>
              </div>
              {isEditing ? (
                <input type="number" value={field.val} onChange={(e) => field.set(Number(e.target.value))} className="input-base" style={{ padding: "8px 10px" }} />
              ) : (
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--text-primary)" }}>
                  {field.val || "—"} <span style={{ fontSize: 13, fontWeight: 400, color: "var(--text-secondary)" }}>{field.unit}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Settings */}
      <div style={card}>
        <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Settings</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {/* Theme */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {isDark ? <Moon size={16} color="var(--text-secondary)" /> : <Sun size={16} color="var(--text-secondary)" />}
              <span style={{ fontSize: 14 }}>Theme</span>
            </div>
            <button onClick={toggleTheme} style={{ padding: "5px 14px", borderRadius: 20, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", fontSize: 12, cursor: "pointer", color: "var(--text-secondary)" }}>
              {isDark ? "Dark" : "Light"}
            </button>
          </div>
          {/* Language */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Globe size={16} color="var(--text-secondary)" />
              <span style={{ fontSize: 14 }}>Language</span>
            </div>
            <select value={language} onChange={(e) => { setLanguage(e.target.value); setLang(e.target.value); localStorage.setItem("fithub_lang", e.target.value); }}
              style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "5px 10px", fontSize: 12, color: "var(--text-primary)", cursor: "pointer" }}>
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
          </div>
          {/* Notifications */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Bell size={16} color="var(--text-secondary)" />
              <span style={{ fontSize: 14 }}>Notifications</span>
            </div>
            <button onClick={() => { const n = !notifications; setNotifications(n); localStorage.setItem("fithub_notifications", JSON.stringify(n)); }}
              style={{ width: 44, height: 24, borderRadius: 12, backgroundColor: notifications ? "var(--accent)" : "var(--bg-surface)", border: `1px solid ${notifications ? "transparent" : "var(--border)"}`, cursor: "pointer", position: "relative", transition: "background 0.2s" }}>
              <div style={{ position: "absolute", top: 3, left: notifications ? 22 : 3, width: 16, height: 16, borderRadius: "50%", backgroundColor: notifications ? "#0A0A0B" : "var(--text-muted)", transition: "left 0.2s" }} />
            </button>
          </div>
          {/* Sign out */}
          <button onClick={() => { logout(); navigate("/auth/login"); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", background: "none", border: "none", cursor: "pointer", color: "var(--red)", fontSize: 14, textAlign: "left" }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
