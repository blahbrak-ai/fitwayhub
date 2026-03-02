import { useState, useEffect } from "react";
import WebsiteCMS from "@/pages/admin/WebsiteCMS";
import { Users, Dumbbell, DollarSign, Activity, TrendingUp, Trash2, Shield, UserCheck, Gift, Sun, Moon, Plus, X, Search, Video, Megaphone, Star, CheckCircle, Clock, CreditCard, Play, Lock, Unlock, Save, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useLocation } from "react-router-dom";

interface AdminUser { id: number; name: string; email: string; role: string; is_premium: boolean; points: number; steps: number; created_at: string; avatar: string; }
interface Gift { id: number; user_id: number; user_name: string; title: string; description: string; type: string; value: number; created_at: string; }
interface CoachAd { id: number; coach_id: number; coach_name: string; coach_email: string; coach_avatar: string; title: string; description: string; specialty: string; status: "active" | "pending" | "rejected"; cta: string; highlight: string; impressions: number; clicks: number; created_at: string; }
interface Payment { id: number; user_id: number; user_name: string; user_email: string; amount: number; plan: string; type: string; card_last4?: string; payment_method?: string; proof_url?: string; status: string; created_at: string; }
interface TrainingVideo { id: number; title: string; description: string; url: string; duration: string; category: string; is_premium: boolean; thumbnail: string; created_at: string; }

type Tab = "overview" | "users" | "coaches" | "payments" | "videos" | "ads" | "gifts" | "website" | "settings";
const roleColor = (role: string) => role === "admin" ? "var(--red)" : role === "coach" ? "var(--cyan)" : "var(--text-secondary)";

export default function AdminDashboard() {
  const { token } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const pathToTab = (p: string): Tab => {
    if (p.includes("/coaches")) return "coaches";
    if (p.includes("/payments")) return "payments";
    if (p.includes("/videos")) return "videos";
    if (p.includes("/ads")) return "ads";
    if (p.includes("/gifts")) return "gifts";
    if (p.includes("/settings")) return "settings";
    if (p.includes("/website")) return "website";
    if (p.includes("/users")) return "users";
    return "overview";
  };
  const [tab, setTab] = useState<Tab>(pathToTab(location.pathname));

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [ads, setAds] = useState<CoachAd[]>([]);
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [coaches, setCoaches] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState({ totalUsers: 0, coaches: 0, premium: 0, revenue: 0 });

  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [giftForm, setGiftForm] = useState({ user_id: 0, title: "", description: "", type: "points", value: 100 });
  const [videoForm, setVideoForm] = useState({ title: "", description: "", url: "", duration: "", category: "HIIT", is_premium: false });

  const [paymentSettings, setPaymentSettings] = useState({
    paypal_user_client_id: "",
    paypal_user_secret: "",
    paypal_coach_client_id: "",
    paypal_coach_secret: "",
    ewallet_phone: "+20 12 8790 4338",
  });
  const [paymentSettingsSaving, setPaymentSettingsSaving] = useState(false);
  const [paymentSettingsMsg, setPaymentSettingsMsg] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);

  useEffect(() => { fetchAll(); fetchPaymentSettings(); }, []);
  useEffect(() => { setTab(pathToTab(location.pathname)); }, [location.pathname]);

  const api = (path: string, opts?: RequestInit) =>
    fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers || {}) } });

  const fetchPaymentSettings = async () => {
    try {
      const res = await api("/api/admin/payment-settings");
      if (res.ok) {
        const data = await res.json();
        const s = data.settings || {};
        setPaymentSettings(prev => ({ ...prev, ...s }));
      }
    } catch {}
  };

  const savePaymentSettings = async () => {
    setPaymentSettingsSaving(true);
    setPaymentSettingsMsg("");
    try {
      const res = await api("/api/admin/payment-settings", {
        method: "PUT",
        body: JSON.stringify(paymentSettings),
      });
      if (res.ok) {
        setPaymentSettingsMsg("✅ Payment settings saved successfully!");
      } else {
        setPaymentSettingsMsg("❌ Failed to save settings.");
      }
    } catch {
      setPaymentSettingsMsg("❌ Network error.");
    } finally {
      setPaymentSettingsSaving(false);
      setTimeout(() => setPaymentSettingsMsg(""), 4000);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [usersRes, videosRes, adsRes, paymentsRes, giftsRes] = await Promise.all([
        api("/api/admin/users"),
        api("/api/admin/videos"),
        api("/api/admin/ads"),
        api("/api/admin/payments"),
        api("/api/admin/gifts"),
      ]);
      const usersData = await usersRes.json();
      if (usersData.users) {
        setUsers(usersData.users);
        setCoaches(usersData.users.filter((u: AdminUser) => u.role === "coach"));
        const revenue = 0; // calculated from payments below
        setStats({
          totalUsers: usersData.users.filter((u: AdminUser) => u.role === "user").length,
          coaches: usersData.users.filter((u: AdminUser) => u.role === "coach").length,
          premium: usersData.users.filter((u: AdminUser) => u.is_premium).length,
          revenue: 0,
        });
      }
      if (videosRes.ok) { const d = await videosRes.json(); setVideos(d.videos || []); }
      if (adsRes.ok) { const d = await adsRes.json(); setAds(d.ads || []); }
      if (paymentsRes.ok) {
        const d = await paymentsRes.json();
        const p = d.payments || [];
        setPayments(p);
        setStats(s => ({ ...s, revenue: p.filter((x: Payment) => x.status === "completed").reduce((sum: number, x: Payment) => sum + x.amount, 0) }));
      }
      if (giftsRes.ok) { const d = await giftsRes.json(); setGifts(d.gifts || []); }
    } catch (err) { console.error("fetchAll error:", err); }
    finally { setLoading(false); }
  };

  const showMsg = (msg: string) => { setMessage(msg); setTimeout(() => setMessage(""), 3000); };

  const updateUserRole = async (userId: number, role: string) => {
    await api(`/api/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
    setUsers(u => u.map(x => x.id === userId ? { ...x, role } : x));
    setCoaches(users.filter(u => u.role === "coach" || (u.id === userId && role === "coach")));
    showMsg(`✅ Role updated to ${role}`);
  };

  const updatePremium = async (userId: number, isPremium: boolean) => {
    await api(`/api/admin/users/${userId}/premium`, { method: "PATCH", body: JSON.stringify({ is_premium: isPremium }) });
    setUsers(u => u.map(x => x.id === userId ? { ...x, is_premium: isPremium } : x));
    showMsg(`✅ Premium ${isPremium ? "granted" : "revoked"}`);
  };

  const deleteUser = async (userId: number) => {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    await api(`/api/admin/users/${userId}`, { method: "DELETE" });
    setUsers(u => u.filter(x => x.id !== userId));
    showMsg("🗑️ User deleted");
  };

  const sendGift = async () => {
    if (!giftForm.user_id || !giftForm.title) return;
    try {
      const res = await api("/api/admin/gifts", { method: "POST", body: JSON.stringify(giftForm) });
      if (res.ok) {
        setShowGiftModal(false);
        setGiftForm({ user_id: 0, title: "", description: "", type: "points", value: 100 });
        showMsg("🎁 Gift sent!");
        fetchAll();
      }
    } catch { showMsg("❌ Failed to send gift"); }
  };

  const addVideo = async () => {
    if (!videoForm.title || !videoForm.url) return;
    try {
      const res = await api("/api/admin/videos", { method: "POST", body: JSON.stringify(videoForm) });
      const data = await res.json();
      if (res.ok && data.video) {
        setVideos(v => [data.video, ...v]);
        setShowVideoModal(false);
        setVideoForm({ title: "", description: "", url: "", duration: "", category: "HIIT", is_premium: false });
        showMsg("🎬 Video added!");
      } else { showMsg("❌ Failed to add video"); }
    } catch { showMsg("❌ Failed to add video"); }
  };

  const deleteVideo = async (videoId: number) => {
    if (!confirm("Delete this video?")) return;
    await api(`/api/admin/videos/${videoId}`, { method: "DELETE" });
    setVideos(v => v.filter(x => x.id !== videoId));
    showMsg("🗑️ Video deleted");
  };

  const updateAdStatus = async (id: number, status: CoachAd["status"]) => {
    try {
      const res = await api(`/api/admin/ads/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      if (res.ok) {
        setAds(a => a.map(x => x.id === id ? { ...x, status } : x));
        showMsg(`✅ Ad ${status}`);
      }
    } catch { showMsg("❌ Failed to update ad"); }
  };

  const deleteAd = async (id: number) => {
    await api(`/api/admin/ads/${id}`, { method: "DELETE" });
    setAds(a => a.filter(x => x.id !== id));
    showMsg("🗑️ Ad removed");
  };

  const filtered = users.filter(u => u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()));
  const tabDef: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" }, { id: "users", label: "Users" }, { id: "coaches", label: "Coaches" },
    { id: "payments", label: "Payments" }, { id: "videos", label: "Videos" }, { id: "ads", label: "Coach Ads" },
    { id: "gifts", label: "Gifts" }, { id: "website", label: "🌐 Website" }, { id: "settings", label: "Settings" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(18px,4vw,24px)", fontWeight: 700 }}>Admin Dashboard</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>Manage your platform</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={toggleTheme} style={{ width: 36, height: 36, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", color: "var(--text-secondary)" }}>
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <div style={{ padding: "6px 12px", borderRadius: 8, background: "rgba(255,68,68,0.1)", border: "1px solid var(--red)", fontSize: 12, color: "var(--red)", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
            <Shield size={12} /> Admin
          </div>
        </div>
      </div>

      <div style={{ overflowX: "auto", paddingBottom: 4 }} className="lg:hidden">
        <div style={{ display: "flex", gap: 4, backgroundColor: "var(--bg-surface)", borderRadius: 12, padding: 4, border: "1px solid var(--border)", width: "max-content", minWidth: "100%" }}>
          {tabDef.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: "7px 14px", borderRadius: 9, border: "none", cursor: "pointer", background: tab === t.id ? "var(--bg-card)" : "none", color: tab === t.id ? "var(--text-primary)" : "var(--text-muted)", fontSize: 12, fontWeight: tab === t.id ? 600 : 400, fontFamily: "'Chakra Petch', sans-serif", boxShadow: tab === t.id ? "0 1px 4px var(--shadow)" : "none", whiteSpace: "nowrap", transition: "all 0.15s" }}>{t.label}{t.id === "ads" && ads.filter(a => a.status === "pending").length > 0 ? ` (${ads.filter(a => a.status === "pending").length})` : ""}</button>
          ))}
        </div>
      </div>

      {message && <div style={{ padding: "10px 16px", backgroundColor: "var(--accent-dim)", border: "1px solid var(--accent)", borderRadius: 10, fontSize: 13, color: "var(--accent)" }}>{message}</div>}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
            {[
              { title: "Total Users", value: stats.totalUsers, icon: Users, color: "var(--blue)" },
              { title: "Coaches", value: stats.coaches, icon: UserCheck, color: "var(--cyan)" },
              { title: "Premium", value: stats.premium, icon: Activity, color: "var(--accent)" },
              { title: "Revenue", value: `$${stats.revenue.toFixed(2)}`, icon: DollarSign, color: "var(--amber)" },
            ].map(s => (
              <div key={s.title} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <p style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.title}</p>
                  <s.icon size={16} color={s.color} />
                </div>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Recent Users</p>
                <TrendingUp size={16} color="var(--red)" />
              </div>
              {users.length === 0 ? <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No users yet</p> : users.slice(0, 5).map((u, i) => (
                <div key={u.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`} alt={u.name} style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border)" }} />
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</p>
                      <p style={{ fontSize: 11, color: roleColor(u.role), marginTop: 1, textTransform: "capitalize" }}>{u.role}</p>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: u.is_premium ? "var(--accent)" : "var(--text-muted)" }}>{u.is_premium ? "⚡ Premium" : "Free"}</span>
                </div>
              ))}
            </div>
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Recent Payments</p>
                <CreditCard size={16} color="var(--accent)" />
              </div>
              {payments.length === 0 ? <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No payments yet</p> : payments.slice(0, 5).map((p, i) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{p.user_name}</p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{p.plan} · ****{p.card_last4}</p>
                  </div>
                  <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>${p.amount.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* USERS */}
      {tab === "users" && (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input className="input-base" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users..." style={{ paddingLeft: 34, padding: "8px 12px 8px 34px" }} />
            </div>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{filtered.length} users</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
              <thead>
                <tr style={{ backgroundColor: "var(--bg-surface)" }}>
                  {["User", "Role", "Premium", "Points", "Steps", "Actions"].map(h => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => (
                  <tr key={u.id} style={{ borderBottom: i < filtered.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`} alt={u.name} style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
                        <div>
                          <p style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</p>
                          <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <select value={u.role} onChange={e => updateUserRole(u.id, e.target.value)} style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 7, padding: "4px 8px", fontSize: 12, color: roleColor(u.role), cursor: "pointer", outline: "none" }}>
                        <option value="user">User</option>
                        <option value="coach">Coach</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <button onClick={() => updatePremium(u.id, !u.is_premium)} style={{ padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", border: `1px solid ${u.is_premium ? "var(--accent)" : "var(--border)"}`, background: u.is_premium ? "var(--accent-dim)" : "var(--bg-surface)", color: u.is_premium ? "var(--accent)" : "var(--text-muted)" }}>
                        {u.is_premium ? "⚡ Premium" : "Free"}
                      </button>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: 13, fontFamily: "'Chakra Petch', sans-serif", fontWeight: 600 }}>{u.points?.toLocaleString()}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13 }}>{u.steps?.toLocaleString()}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => { setGiftForm(f => ({ ...f, user_id: u.id })); setShowGiftModal(true); setTab("gifts"); }} style={{ padding: "5px 8px", borderRadius: 6, background: "rgba(255,179,64,0.1)", border: "1px solid var(--amber)", color: "var(--amber)", cursor: "pointer" }}>
                          <Gift size={13} />
                        </button>
                        <button onClick={() => deleteUser(u.id)} style={{ padding: "5px 8px", borderRadius: 6, background: "rgba(255,68,68,0.1)", border: "1px solid var(--red)", color: "var(--red)", cursor: "pointer" }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COACHES */}
      {tab === "coaches" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Manage Coaches</p>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>To add a coach, go to Users tab and change a user's role to "Coach".</p>
          {coaches.length === 0 ? (
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
              No coaches yet. Promote a user to "Coach" in the Users tab.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 }}>
              {coaches.map(c => (
                <div key={c.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 20 }}>
                  <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
                    <img src={c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.email}`} alt={c.name} style={{ width: 52, height: 52, borderRadius: "50%", backgroundColor: "var(--bg-surface)" }} />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>{c.name}</h3>
                      <p style={{ fontSize: 12, color: "var(--cyan)", marginTop: 2 }}>{c.email}</p>
                      <p style={{ fontSize: 11, color: "var(--accent)", marginTop: 4 }}>⚡ {c.points?.toLocaleString()} pts</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => updatePremium(c.id, !c.is_premium)} style={{ flex: 1, padding: "7px", borderRadius: 8, background: c.is_premium ? "var(--accent-dim)" : "var(--bg-surface)", border: `1px solid ${c.is_premium ? "var(--accent)" : "var(--border)"}`, color: c.is_premium ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                      {c.is_premium ? "⚡ Premium" : "Free"}
                    </button>
                    <button onClick={() => updateUserRole(c.id, "user")} style={{ padding: "7px 12px", borderRadius: 8, background: "rgba(255,68,68,0.1)", border: "1px solid var(--red)", color: "var(--red)", cursor: "pointer", fontSize: 12 }}>
                      Demote
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PAYMENTS */}
      {tab === "payments" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {[
              { label: "Total Revenue", value: `$${payments.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0).toFixed(2)}`, color: "var(--accent)" },
              { label: "Transactions", value: payments.length, color: "var(--cyan)" },
              { label: "Premium Subs", value: payments.filter(p => p.type === "premium").length, color: "var(--amber)" },
              { label: "Coach Members", value: payments.filter(p => p.type === "coach_membership").length, color: "var(--blue)" },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, minWidth: 120, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
                <p style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{s.label}</p>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
          {/* Pending e-wallet approvals */}
          {payments.filter(p => p.status === "pending" && p.payment_method === "ewallet").length > 0 && (
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid rgba(255,179,64,0.35)", borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,179,64,0.2)", backgroundColor: "rgba(255,179,64,0.05)", display: "flex", alignItems: "center", gap: 10 }}>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--amber)" }}>
                  ⏳ Pending E-Wallet Approvals
                </p>
                <span style={{ padding: "2px 10px", borderRadius: 20, backgroundColor: "rgba(255,179,64,0.15)", color: "var(--amber)", fontSize: 12, fontWeight: 700 }}>
                  {payments.filter(p => p.status === "pending" && p.payment_method === "ewallet").length}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {payments.filter(p => p.status === "pending" && p.payment_method === "ewallet").map((p, i, arr) => (
                  <div key={p.id} style={{ padding: "16px 20px", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <p style={{ fontSize: 13, fontWeight: 600 }}>{p.user_name}</p>
                      <p style={{ fontSize: 12, color: "var(--text-muted)" }}>{p.user_email}</p>
                      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
                        {p.type === "premium" ? "User Premium" : "Coach Membership"} · {p.plan} · <strong style={{ color: "var(--accent)" }}>${p.amount?.toFixed(2)}</strong>
                      </p>
                      {p.proof_url && (
                        <a href={p.proof_url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 6, fontSize: 11, color: "var(--blue)", textDecoration: "none", padding: "3px 8px", borderRadius: 6, border: "1px solid rgba(59,139,255,0.3)", backgroundColor: "rgba(59,139,255,0.07)" }}>
                          📎 View Payment Proof
                        </a>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                      <button
                        onClick={async () => {
                          try {
                            const r = await api(`/api/payments/approve/${p.id}`, { method: "PATCH" });
                            if (r.ok) {
                              setPayments(prev => prev.map(x => x.id === p.id ? { ...x, status: "completed" } : x));
                            }
                          } catch {}
                        }}
                        style={{ padding: "7px 16px", borderRadius: 9, background: "rgba(200,255,0,0.1)", border: "1px solid rgba(200,255,0,0.3)", color: "var(--accent)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}
                      >
                        ✓ Approve
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            const r = await api(`/api/payments/reject/${p.id}`, { method: "PATCH" });
                            if (r.ok) {
                              setPayments(prev => prev.map(x => x.id === p.id ? { ...x, status: "rejected" } : x));
                            }
                          } catch {}
                        }}
                        style={{ padding: "7px 14px", borderRadius: 9, background: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)", color: "var(--red)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}
                      >
                        ✗ Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Payment Transactions</p>
            </div>
            {payments.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>No payments recorded yet.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
                  <thead>
                    <tr style={{ backgroundColor: "var(--bg-surface)" }}>
                      {["User", "Type", "Method", "Amount", "Status", "Date"].map(h => (
                        <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p, i) => (
                      <tr key={p.id} style={{ borderBottom: i < payments.length - 1 ? "1px solid var(--border)" : "none" }}>
                        <td style={{ padding: "12px 16px" }}>
                          <p style={{ fontSize: 13, fontWeight: 600 }}>{p.user_name}</p>
                          <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{p.user_email}</p>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: p.type === "premium" ? "var(--accent)" : "var(--cyan)" }}>{p.type === "premium" ? "User Premium" : "Coach Member"}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-secondary)", textTransform: "capitalize" }}>{p.payment_method || "card"}</td>
                        <td style={{ padding: "12px 16px", fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>${p.amount?.toFixed(2)}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 20, fontWeight: 600,
                            background: p.status === "completed" ? "rgba(200,255,0,0.08)" : p.status === "pending" ? "rgba(255,179,64,0.1)" : "rgba(255,68,68,0.08)",
                            color: p.status === "completed" ? "var(--accent)" : p.status === "pending" ? "var(--amber)" : "var(--red)",
                            border: `1px solid ${p.status === "completed" ? "rgba(200,255,0,0.2)" : p.status === "pending" ? "rgba(255,179,64,0.3)" : "rgba(255,68,68,0.2)"}`,
                          }}>
                            {p.status === "completed" ? "✓ Paid" : p.status === "pending" ? "⏳ Pending" : "✗ Rejected"}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)" }}>{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIDEOS */}
      {tab === "videos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Training Videos</p>
            <button onClick={() => setShowVideoModal(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, background: "var(--red)", border: "none", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Chakra Petch', sans-serif" }}>
              <Plus size={14} /> Add Video
            </button>
          </div>
          {videos.length === 0 && !loading && (
            <div style={{ textAlign: "center", padding: "40px 20px", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, color: "var(--text-muted)", fontSize: 14 }}>
              No videos uploaded yet. Click "Add Video" to get started.
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {videos.map(v => (
              <div key={v.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
                <div style={{ height: 140, backgroundColor: "var(--bg-surface)", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 50, height: 50, borderRadius: "50%", backgroundColor: "rgba(255,68,68,0.15)", border: "1px solid var(--red)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Play size={20} color="var(--red)" style={{ marginLeft: 3 }} />
                  </div>
                  {v.is_premium && <div style={{ position: "absolute", top: 10, right: 10, padding: "3px 8px", borderRadius: 6, background: "var(--accent)", color: "#0A0A0B", fontSize: 10, fontWeight: 700, fontFamily: "'Chakra Petch', sans-serif" }}>PREMIUM</div>}
                  <div style={{ position: "absolute", bottom: 8, left: 10, fontSize: 11, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                    <Clock size={11} /> {v.duration}
                  </div>
                </div>
                <div style={{ padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                    <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{v.title}</h3>
                    <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 5, background: "var(--bg-surface)", color: "var(--text-muted)", border: "1px solid var(--border)", whiteSpace: "nowrap", marginLeft: 8 }}>{v.category}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 12 }}>{v.description}</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={async () => { await api(`/api/admin/videos/${v.id}`, { method: "PATCH", body: JSON.stringify({ ...v, is_premium: !v.is_premium }) }); setVideos(vs => vs.map(x => x.id === v.id ? { ...x, is_premium: !x.is_premium } : x)); }} style={{ flex: 1, padding: "7px", borderRadius: 8, background: v.is_premium ? "var(--accent-dim)" : "var(--bg-surface)", border: `1px solid ${v.is_premium ? "var(--accent)" : "var(--border)"}`, color: v.is_premium ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontSize: 11, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
                      {v.is_premium ? <><Lock size={11} /> Premium</> : <><Unlock size={11} /> Free</>}
                    </button>
                    <button onClick={() => deleteVideo(v.id)} style={{ padding: "7px 12px", borderRadius: 8, background: "rgba(255,68,68,0.1)", border: "1px solid var(--red)", color: "var(--red)", cursor: "pointer" }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADS */}
      {tab === "ads" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Coach Advertisements</p>
            <div style={{ fontSize: 12, color: "var(--amber)", padding: "6px 12px", borderRadius: 8, background: "rgba(255,179,64,0.1)", border: "1px solid rgba(255,179,64,0.3)" }}>
              {ads.filter(a => a.status === "pending").length} pending review
            </div>
          </div>
          {ads.length === 0 ? (
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
              No ads submitted yet. Coaches can create ads from their dashboard.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {ads.map(ad => (
                <div key={ad.id} style={{ backgroundColor: "var(--bg-card)", border: `1px solid ${ad.status === "active" ? "rgba(200,255,0,0.2)" : ad.status === "pending" ? "rgba(255,179,64,0.2)" : "rgba(255,68,68,0.2)"}`, borderRadius: 16, padding: 20 }}>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <img src={ad.coach_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${ad.coach_email}`} alt={ad.coach_name} style={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: "var(--bg-surface)", flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
                        <div>
                          <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>{ad.title}</h3>
                          <p style={{ fontSize: 12, color: "var(--cyan)", marginTop: 2 }}>{ad.coach_name} · {ad.specialty}</p>
                        </div>
                        <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 600, background: ad.status === "active" ? "rgba(200,255,0,0.1)" : ad.status === "pending" ? "rgba(255,179,64,0.1)" : "rgba(255,68,68,0.1)", color: ad.status === "active" ? "var(--accent)" : ad.status === "pending" ? "var(--amber)" : "var(--red)", border: `1px solid ${ad.status === "active" ? "rgba(200,255,0,0.3)" : ad.status === "pending" ? "rgba(255,179,64,0.3)" : "rgba(255,68,68,0.3)"}` }}>
                          {ad.status === "active" ? "✓ Active" : ad.status === "pending" ? "⏳ Pending" : "✗ Rejected"}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 14 }}>{ad.description}</p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {ad.status !== "active" && (
                          <button onClick={() => updateAdStatus(ad.id, "active")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, background: "rgba(200,255,0,0.1)", border: "1px solid rgba(200,255,0,0.3)", color: "var(--accent)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                            <CheckCircle size={13} /> Approve
                          </button>
                        )}
                        {ad.status !== "rejected" && (
                          <button onClick={() => updateAdStatus(ad.id, "rejected")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, background: "rgba(255,68,68,0.1)", border: "1px solid rgba(255,68,68,0.3)", color: "var(--red)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                            <X size={13} /> Reject
                          </button>
                        )}
                        <button onClick={() => deleteAd(ad.id)} style={{ padding: "7px 10px", borderRadius: 8, background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-muted)", cursor: "pointer" }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* GIFTS */}
      {tab === "gifts" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Gift System</p>
            <button onClick={() => setShowGiftModal(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, background: "var(--red)", border: "none", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Chakra Petch', sans-serif" }}>
              <Plus size={14} /> Send Gift
            </button>
          </div>
          {gifts.length === 0 ? (
            <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
              <Gift size={40} strokeWidth={1} style={{ margin: "0 auto 12px" }} />
              <p style={{ fontFamily: "'Chakra Petch', sans-serif" }}>No gifts sent yet</p>
              <p style={{ fontSize: 13, marginTop: 4 }}>Send points, premium access to athletes</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {gifts.map(g => (
                <div key={g.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Gift size={15} color="var(--accent)" />
                      </div>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 700 }}>{g.title}</p>
                        <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{g.type} · {g.value}</p>
                      </div>
                    </div>
                    <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 5, background: "var(--accent-dim)", color: "var(--accent)", fontWeight: 600 }}>{g.type}</span>
                  </div>
                  {g.description && <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>{g.description}</p>}
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>To: {g.user_name || `User #${g.user_id}`} · {new Date(g.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SETTINGS */}
      {tab === "website" && (
        <WebsiteCMS token={token} showMsg={showMsg} />
      )}

      {tab === "settings" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Appearance</p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600 }}>{isDark ? "Dark Mode" : "Light Mode"}</p>
                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Toggle between light and dark theme</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sun size={16} color={!isDark ? "var(--amber)" : "var(--text-muted)"} />
                <button className={`theme-toggle ${!isDark ? "active" : ""}`} onClick={toggleTheme} />
                <Moon size={16} color={isDark ? "var(--blue)" : "var(--text-muted)"} />
              </div>
            </div>
          </div>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Platform Info</p>
            {[
              { label: "Total Users", value: users.length },
              { label: "Coaches", value: coaches.length },
              { label: "Premium Members", value: users.filter(u => u.is_premium).length },
              { label: "Total Revenue", value: `$${payments.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0).toFixed(2)}` },
              { label: "Pending Ads", value: ads.filter(a => a.status === "pending").length },
            ].map(s => (
              <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>{s.label}</p>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Payment Settings */}
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>💳 Payment Settings</p>
                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>Configure PayPal credentials and e-wallet phone number</p>
              </div>
              <button type="button" onClick={() => setShowSecrets(s => !s)} style={{ background: "none", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                {showSecrets ? <EyeOff size={14} /> : <Eye size={14} />} {showSecrets ? "Hide" : "Show"} Secrets
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

              {/* User PayPal */}
              <div style={{ padding: "16px", backgroundColor: "rgba(0,112,243,0.06)", border: "1px solid rgba(0,112,243,0.2)", borderRadius: 12 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: "#0070F3", marginBottom: 12 }}>👤 User Premium — PayPal Credentials</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 12, lineHeight: 1.5 }}>
                  Create a PayPal app at <strong>developer.paypal.com</strong> → My Apps &amp; Credentials → Live → Copy Client ID and Secret.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Client ID</label>
                    <input className="input-base" type="text" value={paymentSettings.paypal_user_client_id} onChange={e => setPaymentSettings(s => ({ ...s, paypal_user_client_id: e.target.value }))} placeholder="AaBbCc..." />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Secret Key</label>
                    <input className="input-base" type={showSecrets ? "text" : "password"} value={paymentSettings.paypal_user_secret} onChange={e => setPaymentSettings(s => ({ ...s, paypal_user_secret: e.target.value }))} placeholder="••••••••••••••••" />
                  </div>
                </div>
              </div>

              {/* Coach PayPal */}
              <div style={{ padding: "16px", backgroundColor: "rgba(0,220,200,0.06)", border: "1px solid rgba(0,220,200,0.2)", borderRadius: 12 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: "var(--cyan)", marginBottom: 12 }}>🏋️ Coach Membership — PayPal Credentials</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 12, lineHeight: 1.5 }}>
                  You can use the same app or a separate PayPal app for coach payments.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Client ID</label>
                    <input className="input-base" type="text" value={paymentSettings.paypal_coach_client_id} onChange={e => setPaymentSettings(s => ({ ...s, paypal_coach_client_id: e.target.value }))} placeholder="AaBbCc..." />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Secret Key</label>
                    <input className="input-base" type={showSecrets ? "text" : "password"} value={paymentSettings.paypal_coach_secret} onChange={e => setPaymentSettings(s => ({ ...s, paypal_coach_secret: e.target.value }))} placeholder="••••••••••••••••" />
                  </div>
                </div>
              </div>

              {/* E-Wallet Phone */}
              <div style={{ padding: "16px", backgroundColor: "rgba(255,170,0,0.06)", border: "1px solid rgba(255,170,0,0.2)", borderRadius: 12 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: "#FFAA00", marginBottom: 12 }}>📱 E-Wallet Phone Number</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  Users will see this number to send Orange Cash / Vodafone Cash payments to.
                </p>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Phone Number</label>
                  <input className="input-base" type="tel" value={paymentSettings.ewallet_phone} onChange={e => setPaymentSettings(s => ({ ...s, ewallet_phone: e.target.value }))} placeholder="+20 12 8790 4338" />
                </div>
              </div>

              {paymentSettingsMsg && (
                <div style={{ padding: "12px 16px", borderRadius: 10, backgroundColor: paymentSettingsMsg.startsWith("✅") ? "rgba(0,220,130,0.1)" : "rgba(255,68,68,0.1)", border: `1px solid ${paymentSettingsMsg.startsWith("✅") ? "rgba(0,220,130,0.3)" : "rgba(255,68,68,0.3)"}`, fontSize: 14, fontWeight: 600, color: paymentSettingsMsg.startsWith("✅") ? "var(--accent)" : "var(--red)" }}>
                  {paymentSettingsMsg}
                </div>
              )}

              <button onClick={savePaymentSettings} disabled={paymentSettingsSaving} style={{ padding: "13px", borderRadius: 11, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: paymentSettingsSaving ? "not-allowed" : "pointer", opacity: paymentSettingsSaving ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <Save size={15} /> {paymentSettingsSaving ? "Saving…" : "Save Payment Settings"}
              </button>
            </div>
          </div>

        </div>
      )}

      {/* Gift Modal */}
      {showGiftModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28, width: "100%", maxWidth: 440 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>🎁 Send Gift</p>
              <button onClick={() => setShowGiftModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={20} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Recipient</label>
                <select className="input-base" value={giftForm.user_id} onChange={e => setGiftForm(f => ({ ...f, user_id: Number(e.target.value) }))}>
                  <option value={0}>Select user...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Gift Title</label>
                <input className="input-base" value={giftForm.title} onChange={e => setGiftForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Welcome Bonus" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Type</label>
                  <select className="input-base" value={giftForm.type} onChange={e => setGiftForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="points">Points</option>
                    <option value="premium">Premium Access</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Value</label>
                  <input className="input-base" type="number" value={giftForm.value} onChange={e => setGiftForm(f => ({ ...f, value: Number(e.target.value) }))} min={0} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Message (optional)</label>
                <textarea className="input-base" value={giftForm.description} onChange={e => setGiftForm(f => ({ ...f, description: e.target.value }))} placeholder="Personal message..." rows={2} style={{ resize: "none" }} />
              </div>
              <button onClick={sendGift} style={{ padding: "12px", borderRadius: 10, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <Gift size={15} /> Send Gift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {showVideoModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28, width: "100%", maxWidth: 480 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>🎬 Add Training Video</p>
              <button onClick={() => setShowVideoModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={20} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Title *</label>
                <input className="input-base" value={videoForm.title} onChange={e => setVideoForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Full Body HIIT Blast" />
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Video URL *</label>
                <input className="input-base" value={videoForm.url} onChange={e => setVideoForm(f => ({ ...f, url: e.target.value }))} placeholder="https://youtube.com/..." />
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Description</label>
                <textarea className="input-base" value={videoForm.description} onChange={e => setVideoForm(f => ({ ...f, description: e.target.value }))} rows={2} style={{ resize: "none" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Duration</label>
                  <input className="input-base" value={videoForm.duration} onChange={e => setVideoForm(f => ({ ...f, duration: e.target.value }))} placeholder="45:00" />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Category</label>
                  <select className="input-base" value={videoForm.category} onChange={e => setVideoForm(f => ({ ...f, category: e.target.value }))}>
                    {["HIIT", "Strength", "Yoga", "Cardio", "Nutrition", "General"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, cursor: "pointer" }}>
                <input type="checkbox" checked={videoForm.is_premium} onChange={e => setVideoForm(f => ({ ...f, is_premium: e.target.checked }))} style={{ width: 16, height: 16, accentColor: "var(--accent)" }} />
                Premium only
              </label>
              <button onClick={addVideo} style={{ padding: "12px", borderRadius: 10, backgroundColor: "var(--red)", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer" }}>
                Add Video
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
