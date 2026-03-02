import { useState, useEffect } from "react";
import { Users, TrendingUp, Activity, CheckCircle, Clock, DollarSign, Star, MessageSquare, ClipboardList } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";

interface CoachStats {
  athletes: number;
  pendingRequests: number;
  monthlyRevenue: number;
  avgRating: number;
  reviewCount: number;
  sessionsThisWeek: number;
  completionRate: number;
  weekly: { day: string; sessions: number; revenue: number }[];
}

interface Session {
  id: number;
  athlete_name: string;
  athlete_avatar: string;
  date: string;
  time: string;
  booking_type: string;
  status: string;
}

interface ActivityItem {
  type: "booking" | "message" | "review";
  id: number;
  actor_name: string;
  actor_avatar: string;
  created_at: string;
  status?: string;
  content?: string;
  rating?: number;
}

export default function CoachHome() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState<CoachStats | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const api = (path: string) =>
    fetch(path, { headers: { Authorization: `Bearer ${token}` } }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });

  useEffect(() => {
    if (!token) return;
    Promise.allSettled([
      api("/api/coach/stats"),
      api("/api/coach/upcoming-sessions"),
      api("/api/coach/activity"),
    ])
      .then(([statsResult, sessionsResult, activityResult]) => {
        if (statsResult.status === "fulfilled" && statsResult.value?.weekly) {
          setStats(statsResult.value);
        } else {
          // Set empty stats to avoid crash
          setStats({ athletes: 0, pendingRequests: 0, monthlyRevenue: 0, avgRating: 0, reviewCount: 0, sessionsThisWeek: 0, completionRate: 0, weekly: [{day:'Sun',sessions:0,revenue:0},{day:'Mon',sessions:0,revenue:0},{day:'Tue',sessions:0,revenue:0},{day:'Wed',sessions:0,revenue:0},{day:'Thu',sessions:0,revenue:0},{day:'Fri',sessions:0,revenue:0},{day:'Sat',sessions:0,revenue:0}] });
        }
        if (sessionsResult.status === "fulfilled") setSessions(sessionsResult.value?.sessions || []);
        if (activityResult.status === "fulfilled") setActivity(activityResult.value?.activity || []);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return "just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  const getActivityIcon = (item: ActivityItem) => {
    if (item.type === "booking") return { icon: ClipboardList, color: "var(--amber)", text: item.status === "pending" ? `New coaching request from ${item.actor_name}` : `Booking ${item.status} for ${item.actor_name}` };
    if (item.type === "message") return { icon: MessageSquare, color: "var(--blue)", text: `${item.actor_name} sent you a message` };
    if (item.type === "review") return { icon: Star, color: "var(--amber)", text: `New ${item.rating}★ review from ${item.actor_name}` };
    return { icon: CheckCircle, color: "var(--accent)", text: "Activity" };
  };

  const maxSessions = stats ? Math.max(...stats.weekly.map((d) => d.sessions), 1) : 1;

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "50vh", color: "var(--text-muted)", fontSize: 14 }}>
        Loading dashboard...
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(18px,4vw,26px)", fontWeight: 700 }}>
            Welcome back, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>Here's your coaching overview for this week</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/coach/requests" style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, backgroundColor: "var(--blue)", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, textDecoration: "none" }}>
            <ClipboardList size={14} /> Requests
            {(stats?.pendingRequests || 0) > 0 && (
              <span style={{ width: 18, height: 18, borderRadius: "50%", backgroundColor: "var(--red)", color: "#fff", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{stats?.pendingRequests}</span>
            )}
          </Link>
          <Link to="/coach/profile" style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-primary)", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 600, fontSize: 13, textDecoration: "none" }}>
            View Profile
          </Link>
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        {[
          { label: "My Athletes", value: stats?.athletes ?? 0, icon: Users, color: "var(--blue)", link: "/coach/athletes" },
          { label: "Pending Requests", value: stats?.pendingRequests ?? 0, icon: ClipboardList, color: "var(--amber)", link: "/coach/requests" },
          { label: "Sessions / Week", value: stats?.sessionsThisWeek ?? 0, icon: Activity, color: "var(--accent)", link: "/coach/athletes" },
          { label: "Monthly Revenue", value: `$${(stats?.monthlyRevenue ?? 0).toFixed(0)}`, icon: DollarSign, color: "var(--cyan)", link: "/coach/ads" },
          { label: "Avg Rating", value: `${stats?.avgRating ?? "—"}★`, icon: Star, color: "var(--amber)", link: "/coach/profile" },
          { label: "Completion %", value: `${stats?.completionRate ?? 0}%`, icon: TrendingUp, color: "var(--accent)", link: "/coach/athletes" },
        ].map((s) => (
          <Link key={s.label} to={s.link} style={{ textDecoration: "none", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "block" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.label}</p>
              <s.icon size={15} color={s.color} />
            </div>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</p>
          </Link>
        ))}
      </div>

      {/* Mid Row: Chart + Sessions */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        {/* Weekly chart */}
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Sessions This Week</p>
            <span style={{ fontSize: 12, color: "var(--blue)", fontWeight: 600 }}>{stats?.sessionsThisWeek ?? 0} total</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100 }}>
            {(stats?.weekly || []).map((d) => (
              <div key={d.day} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: "100%", backgroundColor: d.sessions > 0 ? "var(--blue)" : "var(--bg-surface)", borderRadius: "4px 4px 0 0", height: `${(d.sessions / maxSessions) * 80}px`, minHeight: 4, opacity: d.sessions > 0 ? 1 : 0.3, transition: "height 0.3s" }} />
                <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{d.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Upcoming Sessions</p>
            <Link to="/coach/requests" style={{ fontSize: 12, color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>View all</Link>
          </div>
          {sessions.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--text-muted)", textAlign: "center", paddingTop: 20 }}>No upcoming sessions</p>
          ) : sessions.slice(0, 3).map((s, i) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < Math.min(sessions.length, 3) - 1 ? "1px solid var(--border)" : "none" }}>
              <img src={s.athlete_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.id}`} alt={s.athlete_name} style={{ width: 38, height: 38, borderRadius: "50%", backgroundColor: "var(--bg-surface)" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.athlete_name}</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{s.date || "TBD"} {s.time || ""} · {s.booking_type || "Session"}</p>
              </div>
              <div style={{ padding: "3px 10px", borderRadius: 20, backgroundColor: s.status === "accepted" ? "var(--accent-dim)" : "rgba(255,179,64,0.1)", fontSize: 11, fontWeight: 600, color: s.status === "accepted" ? "var(--accent)" : "var(--amber)", border: `1px solid ${s.status === "accepted" ? "rgba(200,255,0,0.3)" : "rgba(255,179,64,0.3)"}` }}>
                {s.status === "accepted" ? "Confirmed" : "Pending"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>Recent Activity</p>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Live</span>
        </div>
        {activity.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--text-muted)", textAlign: "center", paddingTop: 12 }}>No recent activity yet</p>
        ) : activity.map((a, i) => {
          const { icon: Icon, color, text } = getActivityIcon(a);
          return (
            <div key={`${a.type}-${a.id}`} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: i < activity.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={16} color={color} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text}</p>
                {a.type === "message" && a.content && (
                  <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.content}</p>
                )}
              </div>
              <span style={{ fontSize: 11, color: "var(--text-muted)", flexShrink: 0 }}>{formatTime(a.created_at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
