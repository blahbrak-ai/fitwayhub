import { useState, useEffect } from "react";
import { CheckCircle, X, Clock, ChevronDown, ChevronUp, User, Ruler, Weight, Camera, AlertCircle, Calendar, Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface CoachingRequest {
  id: number; user_id: number; user_name: string; user_email: string; user_avatar: string;
  created_at: string; status: "pending" | "accepted" | "rejected";
  note: string; date: string; time: string; plan: string; level: string; booking_type: string;
  now_body_photo?: string; dream_body_photo?: string;
}

interface UserProfile {
  id: number; name: string; email: string; avatar: string;
  height?: number; weight?: number; gender?: string; age?: number;
  is_premium?: boolean; points?: number; steps?: number;
}

export default function CoachRequests() {
  const { token } = useAuth();
  const [requests, setRequests] = useState<CoachingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [userProfiles, setUserProfiles] = useState<Record<number, UserProfile>>({});
  const [loadingProfile, setLoadingProfile] = useState<number | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const api = (path: string, opts?: RequestInit) =>
    fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers || {}) } });

  const fetchRequests = async () => {
    try {
      const r = await api("/api/coaching/requests");
      if (r.ok) { const d = await r.json(); setRequests(d.requests || []); }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchRequests(); }, []);

  const fetchUserProfile = async (userId: number) => {
    if (userProfiles[userId]) return;
    setLoadingProfile(userId);
    try {
      const r = await fetch(`/api/coach/users/${userId}/profile`, { headers: { Authorization: `Bearer ${token}` } });
      if (r.ok) { const d = await r.json(); setUserProfiles(p => ({ ...p, [userId]: d.user })); }
    } catch {} finally { setLoadingProfile(null); }
  };

  const toggleExpand = (req: CoachingRequest) => {
    if (expandedId === req.id) { setExpandedId(null); } else {
      setExpandedId(req.id);
      fetchUserProfile(req.user_id);
    }
  };

  const updateStatus = async (id: number, status: "accepted" | "rejected") => {
    try {
      const r = await api(`/api/coaching/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      if (r.ok) {
        setRequests(rs => rs.map(r => r.id === id ? { ...r, status } : r));
        setMessage(status === "accepted" ? "✅ Athlete accepted!" : "Request declined.");
        setTimeout(() => setMessage(""), 3000);
      }
    } catch {}
  };

  const pending = requests.filter(r => r.status === "pending");
  const accepted = requests.filter(r => r.status === "accepted");
  const rejected = requests.filter(r => r.status === "rejected");

  const RequestCard = ({ req }: { req: CoachingRequest }) => {
    const expanded = expandedId === req.id;
    const profile = userProfiles[req.user_id];
    const isLoadingThis = loadingProfile === req.user_id;

    return (
      <div style={{ backgroundColor: "var(--bg-card)", border: `1px solid ${req.status === "pending" ? "rgba(255,179,64,0.3)" : req.status === "accepted" ? "rgba(200,255,0,0.2)" : "var(--border)"}`, borderRadius: 16, overflow: "hidden" }}>
        {/* Header row */}
        <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer" }} onClick={() => toggleExpand(req)}>
          <img src={req.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.user_email}`} alt={req.user_name} style={{ width: 46, height: 46, borderRadius: "50%", backgroundColor: "var(--bg-surface)", flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>{req.user_name}</p>
              <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, fontWeight: 600, background: req.status === "pending" ? "rgba(255,179,64,0.1)" : req.status === "accepted" ? "rgba(200,255,0,0.1)" : "rgba(255,68,68,0.08)", color: req.status === "pending" ? "var(--amber)" : req.status === "accepted" ? "var(--accent)" : "var(--red)", border: `1px solid ${req.status === "pending" ? "rgba(255,179,64,0.3)" : req.status === "accepted" ? "rgba(200,255,0,0.25)" : "rgba(255,68,68,0.2)"}` }}>
                {req.status === "pending" ? "⏳ Pending" : req.status === "accepted" ? "✓ Accepted" : "✗ Declined"}
              </span>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
              {req.plan} plan · {req.booking_type === "session" ? "Per Session" : "Monthly"} · {new Date(req.created_at).toLocaleDateString()}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {req.status === "pending" && (
              <>
                <button onClick={e => { e.stopPropagation(); updateStatus(req.id, "accepted"); }} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, background: "rgba(200,255,0,0.1)", border: "1px solid rgba(200,255,0,0.3)", color: "var(--accent)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                  <CheckCircle size={13} /> Accept
                </button>
                <button onClick={e => { e.stopPropagation(); updateStatus(req.id, "rejected"); }} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 12px", borderRadius: 8, background: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)", color: "var(--red)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                  <X size={13} /> Decline
                </button>
              </>
            )}
            {expanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
          </div>
        </div>

        {/* Expanded: full details */}
        {expanded && (
          <div style={{ borderTop: "1px solid var(--border)", padding: "20px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>

              {/* Left: User Profile */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                  <User size={11} /> Athlete Profile
                </p>
                {isLoadingThis ? (
                  <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "12px 0" }}>Loading profile…</div>
                ) : profile ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {/* Avatar + basic info */}
                    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", backgroundColor: "var(--bg-surface)", borderRadius: 12, border: "1px solid var(--border)" }}>
                      <img src={profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`} alt={profile.name} style={{ width: 48, height: 48, borderRadius: "50%", flexShrink: 0 }} />
                      <div>
                        <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>{profile.name}</p>
                        <p style={{ fontSize: 12, color: "var(--text-muted)" }}>{profile.email}</p>
                        <p style={{ fontSize: 11, color: "var(--accent)", marginTop: 2 }}>{profile.is_premium ? "⚡ Premium Member" : "Free Plan"}</p>
                      </div>
                    </div>
                    {/* Stats grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        { label: "Height", value: profile.height ? `${profile.height} cm` : "—", icon: "📏" },
                        { label: "Weight", value: profile.weight ? `${profile.weight} kg` : "—", icon: "⚖️" },
                        { label: "Gender", value: profile.gender ? (profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)) : "—", icon: "👤" },
                        { label: "Points", value: profile.points?.toLocaleString() ?? "0", icon: "⭐" },
                        { label: "Steps Today", value: profile.steps?.toLocaleString() ?? "0", icon: "🦶" },
                        { label: "Age", value: profile.age ? `${profile.age} yrs` : "—", icon: "🎂" },
                      ].map(s => (
                        <div key={s.label} style={{ backgroundColor: "var(--bg-surface)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--border)" }}>
                          <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>{s.icon} {s.label}</p>
                          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--blue)" }}>{s.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: "var(--text-muted)", fontStyle: "italic" }}>Profile data unavailable</div>
                )}
              </div>

              {/* Right: Request Details */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                  <Calendar size={11} /> Request Details
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                  {[
                    { label: "Date", value: req.date || "TBD" },
                    { label: "Time", value: req.time || "TBD" },
                    { label: "Plan", value: req.plan || "complete" },
                    { label: "Level", value: `Level ${req.level || "1"}` },
                    { label: "Type", value: req.booking_type === "session" ? "Per Session" : "Monthly" },
                    { label: "Requested", value: new Date(req.created_at).toLocaleDateString() },
                  ].map(s => (
                    <div key={s.label} style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}>
                      <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>{s.label}</p>
                      <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 13, fontWeight: 700, color: "var(--blue)", textTransform: "capitalize" }}>{s.value}</p>
                    </div>
                  ))}
                </div>
                {req.note && (
                  <div style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
                    <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>💬 Message from Athlete</p>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, fontStyle: "italic" }}>"{req.note}"</p>
                  </div>
                )}

                {/* Body photos */}
                {(req.now_body_photo || req.dream_body_photo) && (
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                      <Camera size={11} /> Body Photos
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        { label: "Now Body", src: req.now_body_photo },
                        { label: "Dream Body", src: req.dream_body_photo },
                      ].map(p => p.src ? (
                        <div key={p.label} style={{ cursor: "pointer" }} onClick={() => setLightboxSrc(p.src!)}>
                          <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{p.label}</p>
                          <div style={{ position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid var(--border)", aspectRatio: "3/4" }}>
                            <img src={p.src} alt={p.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0)", transition: "background 0.15s" }} onMouseOver={e => (e.currentTarget.style.backgroundColor = "rgba(0,0,0,0.3)")} onMouseOut={e => (e.currentTarget.style.backgroundColor = "rgba(0,0,0,0)")}>
                              <Camera size={18} color="#fff" style={{ opacity: 0 }} />
                            </div>
                          </div>
                        </div>
                      ) : null)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(18px,4vw,26px)", fontWeight: 700 }}>Coaching Requests</h1>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>Review athlete booking requests and view their profiles</p>
      </div>

      {message && <div style={{ padding: "10px 16px", backgroundColor: message.startsWith("✅") ? "var(--accent-dim)" : "rgba(255,68,68,0.08)", border: `1px solid ${message.startsWith("✅") ? "var(--accent)" : "var(--red)"}`, borderRadius: 10, fontSize: 13, color: message.startsWith("✅") ? "var(--accent)" : "var(--red)" }}>{message}</div>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {[{ label: "Pending", count: pending.length, color: "var(--amber)" }, { label: "Accepted", count: accepted.length, color: "var(--accent)" }, { label: "Declined", count: rejected.length, color: "var(--text-muted)" }].map(s => (
          <div key={s.label} style={{ flex: 1, minWidth: 100, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px" }}>
            <p style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>{s.label}</p>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, color: s.color }}>{s.count}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>Loading requests...</div>
      ) : requests.length === 0 ? (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 40, textAlign: "center" }}>
          <AlertCircle size={40} strokeWidth={1} color="var(--text-muted)" style={{ margin: "0 auto 12px" }} />
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, color: "var(--text-muted)" }}>No coaching requests yet</p>
        </div>
      ) : (
        <>
          {pending.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--amber)", textTransform: "uppercase", letterSpacing: "0.1em", display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={12} /> Awaiting Review ({pending.length})
              </p>
              {pending.map(r => <RequestCard key={r.id} req={r} />)}
            </div>
          )}
          {accepted.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.1em", display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle size={12} /> Accepted ({accepted.length})
              </p>
              {accepted.map(r => <RequestCard key={r.id} req={r} />)}
            </div>
          )}
          {rejected.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Declined ({rejected.length})</p>
              {rejected.map(r => <RequestCard key={r.id} req={r} />)}
            </div>
          )}
        </>
      )}

      {/* Lightbox */}
      {lightboxSrc && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, backgroundColor: "rgba(0,0,0,0.9)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setLightboxSrc(null)}>
          <img src={lightboxSrc} alt="Body photo" style={{ maxWidth: "100%", maxHeight: "90vh", borderRadius: 12, objectFit: "contain" }} />
          <button style={{ position: "absolute", top: 20, right: 20, width: 40, height: 40, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.15)", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
