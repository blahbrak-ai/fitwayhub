import { useState, useEffect } from "react";
import { Star, MapPin, Edit3, Save, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function CoachProfile() {
  const { user, token } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [profile, setProfile] = useState({
    bio: "", specialty: "", location: "", price: 50, available: true,
  });
  const [editProfile, setEditProfile] = useState({ ...profile });

  const api = (path: string, opts?: RequestInit) =>
    fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers || {}) } });

  useEffect(() => {
    api("/api/coaching/profile").then(r => r.json()).then(d => {
      if (d.profile) {
        const p = { bio: d.profile.bio || "", specialty: d.profile.specialty || "", location: d.profile.location || "", price: d.profile.price || 50, available: Boolean(d.profile.available) };
        setProfile(p); setEditProfile(p);
      }
    }).catch(() => {});
    if (user?.id) {
      api(`/api/coaching/reviews/${user.id}`).then(r => r.json()).then(d => setReviews(d.reviews || [])).catch(() => {});
    }
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const r = await api("/api/coaching/profile", { method: "POST", body: JSON.stringify(editProfile) });
      if (r.ok) {
        setProfile({ ...editProfile });
        setMessage("✅ Profile updated! Athletes can now find you.");
        setEditMode(false);
        setTimeout(() => setMessage(""), 3000);
      }
    } catch { setMessage("❌ Failed to save."); }
    finally { setSaving(false); }
  };

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 700, margin: "0 auto" }}>
      <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: "28px 28px" }}>
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
          <img src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt={user?.name} style={{ width: 80, height: 80, borderRadius: "50%", backgroundColor: "var(--bg-surface)", border: "3px solid var(--blue)" }} />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 22, fontWeight: 700 }}>{user?.name}</h1>
            <p style={{ fontSize: 13, color: "var(--blue)", marginTop: 2 }}>{profile.specialty || "Fitness Coach"}</p>
            {profile.location && (
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6, fontSize: 12, color: "var(--text-muted)" }}>
                <MapPin size={12} /> {profile.location}
              </div>
            )}
            <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: "var(--amber)", fontWeight: 700 }}>
                <Star size={14} style={{ fill: reviews.length > 0 ? "var(--amber)" : "none" }} /> {avgRating}
                <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 400 }}>({reviews.length} reviews)</span>
              </div>
              <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: profile.available ? "rgba(200,255,0,0.1)" : "var(--bg-surface)", color: profile.available ? "var(--accent)" : "var(--text-muted)", border: `1px solid ${profile.available ? "rgba(200,255,0,0.25)" : "var(--border)"}` }}>
                {profile.available ? "● Available" : "○ Unavailable"}
              </span>
            </div>
          </div>
          <button onClick={() => { setEditMode(true); setEditProfile({ ...profile }); }} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            <Edit3 size={13} /> Edit Profile
          </button>
        </div>
      </div>

      {message && <div style={{ padding: "10px 16px", backgroundColor: message.startsWith("✅") ? "var(--accent-dim)" : "rgba(255,68,68,0.08)", border: `1px solid ${message.startsWith("✅") ? "var(--accent)" : "var(--red)"}`, borderRadius: 10, fontSize: 13, color: message.startsWith("✅") ? "var(--accent)" : "var(--red)" }}>{message}</div>}

      <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {[{ label: "Session Rate", value: `$${profile.price}/session`, color: "var(--accent)" }, { label: "Avg Rating", value: avgRating, color: "var(--amber)" }, { label: "Reviews", value: reviews.length, color: "var(--blue)" }].map(s => (
            <div key={s.label} style={{ flex: 1, minWidth: 100, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
              <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{s.label}</p>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {profile.bio && (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 10 }}>About Me</p>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.7 }}>{profile.bio}</p>
        </div>
      )}

      {reviews.length > 0 && (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 22px" }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Reviews ({reviews.length})</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {reviews.map((rv, i) => (
              <div key={i} style={{ backgroundColor: "var(--bg-surface)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ display: "flex", gap: 2 }}>{[1,2,3,4,5].map(s => <Star key={s} size={13} color="var(--amber)" style={{ fill: s <= rv.rating ? "var(--amber)" : "transparent" }} />)}</div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{rv.userName || "User"}</span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", marginLeft: "auto" }}>{new Date(rv.created_at).toLocaleDateString()}</span>
                </div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>{rv.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!profile.bio && reviews.length === 0 && (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px dashed var(--border)", borderRadius: 16, padding: 40, textAlign: "center", color: "var(--text-muted)" }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, marginBottom: 8 }}>Your profile is empty</p>
          <p style={{ fontSize: 13, marginBottom: 16 }}>Edit your profile to be discoverable by athletes searching for coaches.</p>
          <button onClick={() => { setEditMode(true); setEditProfile({ ...profile }); }} style={{ padding: "10px 24px", borderRadius: 9, background: "var(--blue)", border: "none", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Set Up Profile</button>
        </div>
      )}

      {editMode && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28, width: "100%", maxWidth: 520, maxHeight: "90dvh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Edit Coach Profile</p>
              <button onClick={() => setEditMode(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={20} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { label: "Specialty", field: "specialty" as const, placeholder: "e.g. Strength & Conditioning" },
                { label: "Location", field: "location" as const, placeholder: "e.g. Cairo, Egypt" },
              ].map(f => (
                <div key={f.field}>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>{f.label}</label>
                  <input className="input-base" value={editProfile[f.field] as string} onChange={e => setEditProfile(p => ({ ...p, [f.field]: e.target.value }))} placeholder={f.placeholder} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Session Rate ($/hour)</label>
                <input className="input-base" type="number" value={editProfile.price} onChange={e => setEditProfile(p => ({ ...p, price: Number(e.target.value) }))} min={0} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Bio</label>
                <textarea className="input-base" value={editProfile.bio} onChange={e => setEditProfile(p => ({ ...p, bio: e.target.value }))} placeholder="Describe your coaching philosophy, experience, and what you help athletes achieve..." rows={4} style={{ resize: "none" }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Availability</label>
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={editProfile.available} onChange={e => setEditProfile(p => ({ ...p, available: e.target.checked }))} style={{ width: 16, height: 16, accentColor: "var(--accent)" }} />
                  <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Available for new clients</span>
                </label>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={() => setEditMode(false)} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14 }}>Cancel</button>
                <button onClick={saveProfile} disabled={saving} style={{ flex: 2, padding: "11px", borderRadius: 10, backgroundColor: "var(--blue)", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Save size={14} /> {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
