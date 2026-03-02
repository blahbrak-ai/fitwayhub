import { Calendar, MessageSquare, Star, Lock, X, Search, SlidersHorizontal, Camera, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";

const specialties = ["All", "Strength & Conditioning", "HIIT & Weight Loss", "Yoga & Mobility", "Nutrition & Fitness", "Cardio & Endurance"];
const locations = ["All Locations", "Cairo", "Alexandria", "Giza"];
const sortOptions = [
  { value: "rating", label: "Highest Rated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "sessions", label: "Most Experienced" },
];

interface Coach {
  id: number; name: string; email: string; avatar: string;
  bio: string; specialty: string; location: string;
  price: number; available: boolean; sessions_count: number; rating: number; review_count: number;
}

export default function Coaching() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingCoach, setBookingCoach] = useState<Coach | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [bookingNote, setBookingNote] = useState("");
  const [bookingType, setBookingType] = useState<"session" | "month">("session");
  const [bookingPlan, setBookingPlan] = useState<"complete" | "nutrition" | "workout">("complete");
  const [bookingLevel, setBookingLevel] = useState<"1" | "2" | "3">("1");
  const [bookingMsg, setBookingMsg] = useState("");
  const [nowBodyPhoto, setNowBodyPhoto] = useState<File | null>(null);
  const [dreamBodyPhoto, setDreamBodyPhoto] = useState<File | null>(null);
  const [nowBodyPreview, setNowBodyPreview] = useState<string | null>(null);
  const [dreamBodyPreview, setDreamBodyPreview] = useState<string | null>(null);

  const [reviewingCoach, setReviewingCoach] = useState<Coach | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");
  const [coachReviews, setCoachReviews] = useState<Record<number, any[]>>({});

  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All");
  const [location, setLocation] = useState("All Locations");
  const [sortBy, setSortBy] = useState("rating");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetch("/api/coaching/coaches", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setCoaches(d.coaches || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const fetchReviews = async (coachId: number) => {
    const res = await fetch(`/api/coaching/reviews/${coachId}`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { const d = await res.json(); setCoachReviews(p => ({ ...p, [coachId]: d.reviews || [] })); }
  };

  const submitReview = async () => {
    if (!reviewingCoach || !reviewText.trim()) return;
    setReviewSubmitting(true);
    try {
      const res = await fetch("/api/coaching/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ coachId: reviewingCoach.id, rating: reviewRating, text: reviewText }),
      });
      if (!res.ok) throw new Error();
      setReviewMsg("✅ Review submitted!");
      setReviewText(""); setReviewRating(5);
      fetchReviews(reviewingCoach.id);
      setTimeout(() => { setReviewMsg(""); setReviewingCoach(null); }, 2000);
    } catch { setReviewMsg("Failed to submit review."); }
    finally { setReviewSubmitting(false); }
  };

  const filtered = useMemo(() => {
    let result = [...coaches];
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(q) || (c.specialty || "").toLowerCase().includes(q) || (c.bio || "").toLowerCase().includes(q));
    }
    if (specialty !== "All") result = result.filter(c => c.specialty === specialty);
    if (location !== "All Locations") result = result.filter(c => c.location === location);
    if (availableOnly) result = result.filter(c => c.available);
    result.sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "sessions") return b.sessions_count - a.sessions_count;
      return 0;
    });
    return result;
  }, [coaches, query, specialty, location, sortBy, availableOnly]);

  const activeFilters = [specialty !== "All", location !== "All Locations", availableOnly].filter(Boolean).length;

  if (!user?.isPremium) {
    return (
      <div style={{ minHeight: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
          <Lock size={28} color="var(--text-muted)" />
        </div>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, marginBottom: 10 }}>Personal Coaching</h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", maxWidth: 380, lineHeight: 1.7, marginBottom: 24 }}>Upgrade to Premium to get 1-on-1 sessions with certified coaches.</p>
        <Link to="/app/pricing" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 28px", borderRadius: 11, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, textDecoration: "none" }}>Upgrade to Premium</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px 20px 40px", maxWidth: 1000, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(20px, 4vw, 28px)", fontWeight: 700 }}>Find Your Coach</h1>
      </div>

      <div style={{ position: "relative", marginBottom: 14 }}>
        <Search size={16} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
        <input type="text" value={query} onChange={e => setQuery(e.target.value)} className="input-base" placeholder="Search by name, specialty, or keywords..." style={{ paddingLeft: 46, paddingRight: 140, fontSize: 14 }} />
        <button onClick={() => setShowFilters(!showFilters)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, background: showFilters ? "var(--accent-dim)" : "var(--bg-surface)", border: `1px solid ${showFilters ? "var(--accent)" : "var(--border)"}`, color: showFilters ? "var(--accent)" : "var(--text-secondary)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
          <SlidersHorizontal size={13} /> Filters {activeFilters > 0 && <span style={{ width: 17, height: 17, borderRadius: "50%", background: "var(--accent)", color: "#0A0A0B", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{activeFilters}</span>}
        </button>
      </div>

      {showFilters && (
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "16px 20px", marginBottom: 16, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end" }}>
          <div style={{ flex: 1, minWidth: 180 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Specialty</label>
            <select className="input-base" value={specialty} onChange={e => setSpecialty(e.target.value)}>{specialties.map(s => <option key={s}>{s}</option>)}</select>
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Location</label>
            <select className="input-base" value={location} onChange={e => setLocation(e.target.value)}>{locations.map(l => <option key={l}>{l}</option>)}</select>
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sort By</label>
            <select className="input-base" value={sortBy} onChange={e => setSortBy(e.target.value)}>{sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 2 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--accent)", cursor: "pointer" }} /> Available only
            </label>
            {activeFilters > 0 && <button onClick={() => { setSpecialty("All"); setLocation("All Locations"); setSortBy("rating"); setAvailableOnly(false); }} style={{ padding: "5px 10px", borderRadius: 7, background: "rgba(255,68,68,0.1)", border: "1px solid rgba(255,68,68,0.2)", color: "var(--red)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Clear</button>}
          </div>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>{filtered.length === coaches.length ? `${coaches.length} coaches available` : `${filtered.length} of ${coaches.length} coaches`}</p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["All", "Strength & Conditioning", "HIIT & Weight Loss", "Yoga & Mobility"].map(s => (
            <button key={s} onClick={() => setSpecialty(s)} style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: specialty === s ? 600 : 400, cursor: "pointer", border: `1px solid ${specialty === s ? "var(--accent)" : "var(--border)"}`, background: specialty === s ? "var(--accent-dim)" : "transparent", color: specialty === s ? "var(--accent)" : "var(--text-muted)", transition: "all 0.15s" }}>{s === "All" ? "All" : s.split(" ")[0]}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 60, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>Loading coaches...</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 60, textAlign: "center", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16 }}>
          <Search size={40} strokeWidth={1} color="var(--text-muted)" style={{ margin: "0 auto 12px" }} />
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            {coaches.length === 0 ? "No coaches registered yet" : "No coaches found"}
          </p>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            {coaches.length === 0 ? "Coaches need to set up their profile in the coach dashboard." : "Try adjusting your search or filters"}
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 16, marginBottom: 32 }}>
          {filtered.map((c) => (
            <div key={c.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px", transition: "border-color 0.15s" }}>
              <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
                <img src={c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.email}`} alt={c.name} style={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: "var(--bg-surface)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div>
                      <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>{c.name}</h3>
                      <p style={{ fontSize: 12, color: "var(--accent)", marginTop: 2 }}>{c.specialty || "General Fitness"}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 13, color: "var(--amber)", fontWeight: 700 }}>
                      <Star size={13} style={{ fill: "var(--amber)" }} /> {Number(c.rating).toFixed(1)}
                    </div>
                  </div>
                  <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, backgroundColor: c.available ? "rgba(200,255,0,0.1)" : "var(--bg-surface)", color: c.available ? "var(--accent)" : "var(--text-muted)", border: `1px solid ${c.available ? "rgba(200,255,0,0.2)" : "var(--border)"}` }}>
                      {c.available ? "● Available" : "○ Unavailable"}
                    </span>
                    {c.location && <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.location}</span>}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 14 }}>{c.bio || "No bio yet."}</p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>${c.price || 50}</span>/session
                </div>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.review_count} review{c.review_count !== 1 ? "s" : ""}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => navigate(`/app/chat?coach=${c.id}`)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px", borderRadius: 9, backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.2)", color: "var(--accent)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <MessageSquare size={14} /> Chat
                </button>
                <button onClick={() => { if (!c.available) return; setBookingCoach(c); setBookingDate(""); setBookingTime(""); setBookingNote(""); setBookingMsg(""); }} disabled={!c.available} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px", borderRadius: 9, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", color: c.available ? "var(--text-primary)" : "var(--text-muted)", fontSize: 13, fontWeight: 600, cursor: c.available ? "pointer" : "not-allowed", opacity: c.available ? 1 : 0.6 }}>
                  <Calendar size={14} /> Book
                </button>
                <button onClick={() => { setReviewingCoach(c); setReviewRating(5); setReviewText(""); setReviewMsg(""); fetchReviews(c.id); }} style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "9px 12px", borderRadius: 9, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--amber)", cursor: "pointer" }}>
                  <Star size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {bookingCoach && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: "rgba(0,0,0,0.7)", overflowY: "auto" }}>
          <div style={{ width: "100%", maxWidth: 480, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 20, padding: "24px", margin: "auto", maxHeight: "90dvh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img src={bookingCoach.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${bookingCoach.email}`} alt={bookingCoach.name} style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "var(--bg-card)" }} />
                <div>
                  <h4 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>Book with {bookingCoach.name}</h4>
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{bookingCoach.specialty}</p>
                </div>
              </div>
              <button onClick={() => setBookingCoach(null)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}><X size={15} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>Booking Type</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {(["session", "month"] as const).map(type => (
                    <button key={type} onClick={() => setBookingType(type)} style={{ flex: 1, padding: "10px", borderRadius: 10, fontSize: 13, fontWeight: 600, border: `1px solid ${bookingType === type ? "var(--accent)" : "var(--border)"}`, background: bookingType === type ? "var(--accent-dim)" : "var(--bg-card)", color: bookingType === type ? "var(--accent)" : "var(--text-secondary)", cursor: "pointer" }}>
                      {type === "session" ? "📅 Per Session" : "📆 Monthly Plan"}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>{bookingType === "session" ? `$${bookingCoach.price}/session` : `$${Math.round(bookingCoach.price * 3.5)}/month`}</p>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>Plan</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {([{ id: "complete", label: "🏆 Complete Plan", desc: "Workout + Nutrition" }, { id: "workout", label: "💪 Workout Only", desc: "Strength & conditioning" }, { id: "nutrition", label: "🥗 Nutrition Only", desc: "Personalized meals" }] as const).map(plan => (
                    <button key={plan.id} onClick={() => setBookingPlan(plan.id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderRadius: 10, border: `1px solid ${bookingPlan === plan.id ? "var(--accent)" : "var(--border)"}`, background: bookingPlan === plan.id ? "var(--accent-dim)" : "var(--bg-card)", cursor: "pointer", textAlign: "left" }}>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: bookingPlan === plan.id ? "var(--accent)" : "var(--text-primary)" }}>{plan.label}</p>
                        <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{plan.desc}</p>
                      </div>
                      {bookingPlan === plan.id && <span style={{ color: "var(--accent)" }}>✓</span>}
                    </button>
                  ))}
                </div>
              </div>
              {bookingType === "session" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[{ label: "Date", type: "date", val: bookingDate, set: setBookingDate }, { label: "Time", type: "time", val: bookingTime, set: setBookingTime }].map((f) => (
                    <div key={f.label}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>{f.label}</label>
                      <input type={f.type} value={f.val} onChange={(e) => f.set(e.target.value)} className="input-base" />
                    </div>
                  ))}
                </div>
              )}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>Note for Coach</label>
                <textarea value={bookingNote} onChange={(e) => setBookingNote(e.target.value)} className="input-base" placeholder="Goals, injuries, preferences…" rows={2} style={{ resize: "none" }} />
              </div>
              {/* Body Photos */}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>Body Photos (Optional)</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { label: "Now Body", preview: nowBodyPreview, setter: setNowBodyPhoto, previewSetter: setNowBodyPreview },
                    { label: "Dream Body", preview: dreamBodyPreview, setter: setDreamBodyPhoto, previewSetter: setDreamBodyPreview },
                  ].map((p) => (
                    <label key={p.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, height: 100, borderRadius: 12, border: "2px dashed var(--border)", backgroundColor: "var(--bg-card)", cursor: "pointer", position: "relative", overflow: "hidden" }}>
                      {p.preview ? (
                        <img src={p.preview} alt={p.label} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <>
                          <Camera size={20} color="var(--text-muted)" />
                          <span style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center", lineHeight: 1.3 }}>{p.label}</span>
                        </>
                      )}
                      <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) { p.setter(file); const url = URL.createObjectURL(file); p.previewSetter(url); }
                      }} />
                    </label>
                  ))}
                </div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Help your coach understand your current physique and goals</p>
              </div>

              <div style={{ padding: "12px 16px", backgroundColor: "var(--bg-card)", borderRadius: 10, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p style={{ fontSize: 12, color: "var(--text-muted)" }}>{bookingType === "session" ? "Per Session" : "Monthly"} · {bookingPlan}</p>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>${bookingType === "session" ? bookingCoach.price : Math.round(bookingCoach.price * 3.5)}</p>
              </div>
              {bookingMsg && <div style={{ padding: "10px 14px", backgroundColor: bookingMsg.startsWith("✅") ? "var(--accent-dim)" : "rgba(255,68,68,0.08)", border: `1px solid ${bookingMsg.startsWith("✅") ? "var(--accent)" : "var(--red)"}`, borderRadius: 9, fontSize: 13, color: bookingMsg.startsWith("✅") ? "var(--accent)" : "var(--red)" }}>{bookingMsg}</div>}
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={() => setBookingCoach(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14 }}>Cancel</button>
                <button onClick={async () => {
                  try {
                    const fd = new FormData();
                    fd.append("coachId", String(bookingCoach.id));
                    fd.append("date", bookingDate);
                    fd.append("time", bookingTime);
                    fd.append("note", bookingNote);
                    fd.append("bookingType", bookingType);
                    fd.append("plan", bookingPlan);
                    fd.append("level", bookingLevel);
                    if (nowBodyPhoto) fd.append("nowBodyPhoto", nowBodyPhoto);
                    if (dreamBodyPhoto) fd.append("dreamBodyPhoto", dreamBodyPhoto);
                    const r = await fetch("/api/coaching/book", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
                    if (!r.ok) throw new Error();
                    setBookingMsg("✅ Booking requested! The coach will confirm shortly.");
                    setTimeout(() => setBookingCoach(null), 2000);
                  } catch { setBookingMsg("❌ Booking failed. Please try again."); }
                }} style={{ flex: 2, padding: "11px", borderRadius: 10, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer" }}>
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewingCoach && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: "rgba(0,0,0,0.7)", overflowY: "auto" }}>
          <div style={{ width: "100%", maxWidth: 460, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 20, padding: "24px", margin: "auto", maxHeight: "90dvh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img src={reviewingCoach.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${reviewingCoach.email}`} alt={reviewingCoach.name} style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "var(--bg-card)" }} />
                <div>
                  <h4 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700 }}>Review {reviewingCoach.name}</h4>
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{reviewingCoach.specialty}</p>
                </div>
              </div>
              <button onClick={() => setReviewingCoach(null)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}><X size={15} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>Your Rating</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {[1, 2, 3, 4, 5].map(r => (
                    <button key={r} onClick={() => setReviewRating(r)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}>
                      <Star size={28} color="var(--amber)" style={{ fill: r <= reviewRating ? "var(--amber)" : "transparent", transition: "fill 0.1s" }} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>Your Review</label>
                <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Share your experience with this coach…" rows={4} className="input-base" style={{ resize: "none" }} />
              </div>
              {(coachReviews[reviewingCoach.id] || []).length > 0 && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Recent Reviews</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 180, overflowY: "auto" }}>
                    {(coachReviews[reviewingCoach.id] || []).map((rv: any, i: number) => (
                      <div key={i} style={{ backgroundColor: "var(--bg-card)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <div style={{ display: "flex", gap: 2 }}>{[1,2,3,4,5].map(s => <Star key={s} size={11} color="var(--amber)" style={{ fill: s <= rv.rating ? "var(--amber)" : "transparent" }} />)}</div>
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{rv.userName || "User"}</span>
                        </div>
                        <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>{rv.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {reviewMsg && <div style={{ padding: "10px 14px", backgroundColor: reviewMsg.startsWith("✅") ? "var(--accent-dim)" : "rgba(255,68,68,0.08)", border: `1px solid ${reviewMsg.startsWith("✅") ? "var(--accent)" : "var(--red)"}`, borderRadius: 9, fontSize: 13, color: reviewMsg.startsWith("✅") ? "var(--accent)" : "var(--red)" }}>{reviewMsg}</div>}
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setReviewingCoach(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14 }}>Cancel</button>
                <button onClick={submitReview} disabled={reviewSubmitting || !reviewText.trim()} style={{ flex: 2, padding: "11px", borderRadius: 10, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: reviewSubmitting || !reviewText.trim() ? "not-allowed" : "pointer", opacity: reviewSubmitting || !reviewText.trim() ? 0.6 : 1 }}>
                  {reviewSubmitting ? "Submitting…" : "Submit Review"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
