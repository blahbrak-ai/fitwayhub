import { useState, useEffect } from "react";
import PaymentForm from "@/components/app/PaymentForm";
import { Plus, X, Eye, TrendingUp, Users, Star, Megaphone, Edit3, Trash2, CreditCard, Lock, Crown, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";

interface Ad {
  id: string; title: string; description: string; specialty: string;
  status: "active" | "pending" | "rejected" | "draft";
  impressions: number; clicks: number; created_at: string;
  cta: string; highlight: string; image_url?: string; payment_method?: string;
}

const specialties = ["Strength & Conditioning", "HIIT & Weight Loss", "Yoga & Mobility", "Nutrition & Fitness", "Cardio & Endurance"];

type View = "ads" | "membership" | "payment";

export default function CoachAds() {
  const { user, token } = useAuth();
  const [view, setView] = useState<View>("ads");
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Ad | null>(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ title: "", description: "", specialty: specialties[0], cta: "Book Free Consultation", highlight: "" });
  const [adImageFile, setAdImageFile] = useState<File | null>(null);
  const [adImagePreview, setAdImagePreview] = useState<string | null>(null);
  const [modalStep, setModalStep] = useState<"details" | "payment">("details");
  const [adCardNumber, setAdCardNumber] = useState("");
  const [adCardName, setAdCardName] = useState("");
  const [adExpiry, setAdExpiry] = useState("");
  const [adCvv, setAdCvv] = useState("");
  const [adPayProcessing, setAdPayProcessing] = useState(false);
  const [adPayError, setAdPayError] = useState("");

  // Membership payment
  const [membershipPlan, setMembershipPlan] = useState<"monthly" | "annual">("monthly");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [payProcessing, setPayProcessing] = useState(false);
  const [payError, setPayError] = useState("");

  const monthlyPrice = 29.99;
  const annualPrice = 22.99;

  const formatCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const formatExpiry = (v: string) => {
    const clean = v.replace(/\D/g, "").slice(0, 4);
    return clean.length > 2 ? `${clean.slice(0, 2)}/${clean.slice(2)}` : clean;
  };

  const iStyle: React.CSSProperties = {
    backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 10,
    padding: "11px 14px", width: "100%", fontSize: 14, color: "var(--text-primary)",
    fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box"
  };

  const showMsg = (m: string) => { setMessage(m); setTimeout(() => setMessage(""), 3500); };

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/coach/ads", { headers: { Authorization: `Bearer ${token}` } });
      setAds(res.data.ads || []);
    } catch {
      // If endpoint not ready yet, start with empty
      setAds([]);
    } finally {
      setLoading(false);
    }
  };

  const totalImpressions = ads.reduce((s, a) => s + (a.impressions || 0), 0);
  const totalClicks = ads.reduce((s, a) => s + (a.clicks || 0), 0);
  const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : "0.0";

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", description: "", specialty: specialties[0], cta: "Book Free Consultation", highlight: "" });
    setAdImageFile(null); setAdImagePreview(null);
    setModalStep("details"); setAdCardNumber(""); setAdCardName(""); setAdExpiry(""); setAdCvv(""); setAdPayError("");
    setShowModal(true);
  };
  const openEdit = (ad: Ad) => {
    setEditing(ad);
    setForm({ title: ad.title, description: ad.description, specialty: ad.specialty, cta: ad.cta, highlight: ad.highlight });
    setAdImageFile(null); setAdImagePreview(ad.image_url || null);
    setModalStep("details"); setAdCardNumber(""); setAdCardName(""); setAdExpiry(""); setAdCvv(""); setAdPayError("");
    setShowModal(true);
  };

  const saveAd = async (paymentMethod = "free") => {
    if (!form.title || !form.description) return;
    try {
      const token = localStorage.getItem("token");
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      fd.append("paymentMethod", paymentMethod);
      if (adImageFile) fd.append("image", adImageFile);
      if (editing) {
        await axios.put(`/api/coach/ads/${editing.id}`, fd, { headers: { Authorization: `Bearer ${token}` } });
        showMsg("✅ Ad updated — pending admin review");
      } else {
        await axios.post("/api/coach/ads", fd, { headers: { Authorization: `Bearer ${token}` } });
        showMsg("✅ Ad submitted for review!");
      }
      setShowModal(false);
      fetchAds();
    } catch (err: any) {
      showMsg(err.response?.data?.message || "Failed to save ad. Please try again.");
    }
  };

  const deleteAd = async (id: string) => {
    if (!confirm("Remove this ad?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`/api/coach/ads/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      showMsg("🗑️ Ad removed");
      fetchAds();
    } catch {
      showMsg("Failed to delete ad.");
    }
  };

  const handleMembershipPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");
    const rawCard = cardNumber.replace(/\s/g, "");
    if (rawCard.length < 13) { setPayError("Enter a valid card number."); return; }
    if (!cardName.trim()) { setPayError("Enter the cardholder name."); return; }
    const [mm, yy] = expiry.split("/");
    if (!mm || !yy || parseInt(mm) < 1 || parseInt(mm) > 12) { setPayError("Invalid expiry date."); return; }
    if (cvv.length < 3) { setPayError("Invalid CVV."); return; }

    setPayProcessing(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/payments/coach-membership", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan: membershipPlan, cardLast4: rawCard.slice(-4), cardName, expiry }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Payment failed.");
      }
      setView("ads");
      showMsg("✅ Membership activated! You can now post ads.");
      fetchAds();
    } catch (err: any) {
      setPayError(err.message || "Payment failed. Please check your details.");
    } finally {
      setPayProcessing(false);
    }
  };

  const statusStyle = (status: Ad["status"]) => ({
    active: { bg: "rgba(200,255,0,0.1)", color: "var(--accent)", border: "rgba(200,255,0,0.25)", label: "✓ Active" },
    pending: { bg: "rgba(255,179,64,0.1)", color: "var(--amber)", border: "rgba(255,179,64,0.3)", label: "⏳ Under Review" },
    rejected: { bg: "rgba(255,68,68,0.08)", color: "var(--red)", border: "rgba(255,68,68,0.25)", label: "✗ Rejected" },
    draft: { bg: "var(--bg-surface)", color: "var(--text-muted)", border: "var(--border)", label: "Draft" },
  }[status]);

  // Membership payment view
  if (view === "payment") {
    const membershipAmount = membershipPlan === "annual" ? annualPrice * 12 : monthlyPrice;
    return (
      <div style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <button onClick={() => setView("membership")} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: 13, padding: 0 }}>
          <ArrowLeft size={15} /> Back
        </button>
        <div style={{ backgroundColor: "var(--bg-card)", border: "2px solid var(--accent)", borderRadius: 18, padding: "28px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <Crown size={18} color="var(--accent)" />
            <h2 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 18, fontWeight: 700 }}>Coach Membership</h2>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 6 }}>
            {membershipPlan === "annual" ? `$${annualPrice}/month · billed $${(annualPrice * 12).toFixed(2)}/year` : `$${monthlyPrice}/month`}
          </p>
          <div style={{ display: "flex", gap: 4, backgroundColor: "var(--bg-surface)", padding: 3, borderRadius: 9, marginBottom: 16 }}>
            {(["monthly", "annual"] as const).map((c) => (
              <button key={c} onClick={() => setMembershipPlan(c)} style={{ flex: 1, padding: "8px 0", borderRadius: 7, fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer", backgroundColor: membershipPlan === c ? "var(--accent)" : "transparent", color: membershipPlan === c ? "#0A0A0B" : "var(--text-secondary)", transition: "all 0.15s" }}>
                {c === "monthly" ? "Monthly" : "Annual (save 23%)"}
              </button>
            ))}
          </div>
          <div style={{ padding: "12px 14px", backgroundColor: "var(--bg-surface)", borderRadius: 10, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{membershipPlan === "annual" ? "Annual total" : "Monthly charge"}</span>
            <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>${membershipAmount.toFixed(2)}</span>
          </div>
          <PaymentForm
            amount={membershipAmount}
            plan={membershipPlan}
            type="coach"
            token={token}
            onSuccess={() => { setView("ads"); showMsg("✅ Membership activated! You can now post ads."); fetchAds(); }}
          />
        </div>
      </div>
    );
  }

  // Membership info view
  if (view === "membership") {
    return (
      <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <button onClick={() => setView("ads")} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: 13, padding: 0 }}>
          <ArrowLeft size={15} /> Back to Ads
        </button>
        <div style={{ backgroundColor: "var(--bg-card)", border: "2px solid var(--accent)", borderRadius: 18, padding: "28px 24px" }}>
          <Crown size={32} color="var(--accent)" style={{ marginBottom: 12 }} />
          <h2 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Coach Membership</h2>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: 24 }}>
            Activate your coach membership to post ads and appear in the coach directory. Get more clients and grow your coaching business.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 28 }}>
            {["Post unlimited ads in the coach directory", "Appear in athlete searches", "Track ad impressions & clicks", "Priority listing placement", "Manage athlete requests"].map(f => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 10, color: "var(--accent)" }}>✓</span>
                </div>
                {f}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
            <div style={{ padding: "16px", backgroundColor: "var(--bg-surface)", borderRadius: 12, border: "1px solid var(--border)", textAlign: "center" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>MONTHLY</p>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, color: "var(--accent)" }}>${monthlyPrice}</p>
              <p style={{ fontSize: 11, color: "var(--text-muted)" }}>per month</p>
            </div>
            <div style={{ padding: "16px", backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.3)", borderRadius: 12, textAlign: "center" }}>
              <p style={{ fontSize: 11, color: "var(--accent)", marginBottom: 4 }}>ANNUAL · SAVE 23%</p>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 26, fontWeight: 700, color: "var(--accent)" }}>${annualPrice}</p>
              <p style={{ fontSize: 11, color: "var(--text-muted)" }}>per month</p>
            </div>
          </div>
          <button onClick={() => setView("payment")} style={{ width: "100%", padding: "14px", borderRadius: 11, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <CreditCard size={15} /> Activate Membership
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(18px,4vw,26px)", fontWeight: 700 }}>My Advertisements</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>Create and manage ads that appear in the coach directory</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setView("membership")} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 16px", borderRadius: 10, background: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--accent)", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            <Crown size={14} /> Membership
          </button>
          <button onClick={openCreate} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", borderRadius: 10, background: "var(--blue)", border: "none", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            <Plus size={15} /> Create Ad
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Impressions", value: totalImpressions.toLocaleString(), icon: Eye, color: "var(--blue)" },
          { label: "Total Clicks", value: totalClicks, icon: TrendingUp, color: "var(--accent)" },
          { label: "Click Rate", value: `${ctr}%`, icon: Megaphone, color: "var(--amber)" },
          { label: "Active Ads", value: ads.filter(a => a.status === "active").length, icon: Star, color: "var(--cyan)" },
        ].map(s => (
          <div key={s.label} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.label}</p>
              <s.icon size={14} color={s.color} />
            </div>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {message && <div style={{ padding: "10px 16px", backgroundColor: "var(--accent-dim)", border: "1px solid var(--accent)", borderRadius: 10, fontSize: 13, color: "var(--accent)" }}>{message}</div>}

      {/* Ads List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>Loading ads…</div>
        ) : ads.length === 0 ? (
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: 60, textAlign: "center", color: "var(--text-muted)" }}>
            <Megaphone size={40} strokeWidth={1} style={{ margin: "0 auto 12px" }} />
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", marginBottom: 4 }}>No ads yet</p>
            <p style={{ fontSize: 13 }}>Create your first ad to appear in the coach directory</p>
          </div>
        ) : ads.map(ad => {
          const st = statusStyle(ad.status);
          return (
            <div key={ad.id} style={{ backgroundColor: "var(--bg-card)", border: `1px solid ${ad.status === "active" ? "rgba(200,255,0,0.2)" : "var(--border)"}`, borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                    <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>{ad.title}</h3>
                    <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, fontWeight: 600, backgroundColor: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{st.label}</span>
                    {ad.highlight && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, backgroundColor: "rgba(59,139,255,0.1)", color: "var(--blue)", border: "1px solid rgba(59,139,255,0.25)" }}>⭐ {ad.highlight}</span>}
                  </div>
                  {ad.image_url && (
                    <div style={{ marginBottom: 10, borderRadius: 10, overflow: "hidden", maxHeight: 160 }}>
                      <img src={ad.image_url} alt={ad.title} style={{ width: "100%", height: 160, objectFit: "cover" }} />
                    </div>
                  )}
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 12 }}>{ad.description}</p>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>📊 {(ad.impressions || 0).toLocaleString()} impressions</span>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>👆 {ad.clicks || 0} clicks</span>
                    {(ad.impressions || 0) > 0 && <span style={{ fontSize: 12, color: "var(--accent)" }}>⚡ {((ad.clicks/ad.impressions)*100).toFixed(1)}% CTR</span>}
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>🎯 {ad.specialty}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <button onClick={() => openEdit(ad)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 12 }}>
                    <Edit3 size={13} /> Edit
                  </button>
                  <button onClick={() => deleteAd(ad.id)} style={{ padding: "7px 10px", borderRadius: 8, background: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.2)", color: "var(--red)", cursor: "pointer" }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              {ad.status === "active" && (ad.impressions || 0) > 0 && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Engagement Rate</span>
                    <span style={{ fontSize: 11, fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, color: "var(--accent)" }}>{((ad.clicks/ad.impressions)*100).toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 4, backgroundColor: "var(--bg-surface)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.min((ad.clicks/ad.impressions)*100*10, 100)}%`, backgroundColor: "var(--accent)", borderRadius: 2 }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, overflowY: "auto" }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: 24, width: "100%", maxWidth: 540, margin: "auto" }}>
            {/* Modal header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>{editing ? "Edit Ad" : "Create New Ad"}</p>
                <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                  {["details", "payment"].map((s, i) => (
                    <div key={s} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <div style={{ width: 20, height: 20, borderRadius: "50%", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: modalStep === s || (s === "details" && modalStep === "payment") ? "var(--blue)" : "var(--bg-surface)", color: modalStep === s || (s === "details" && modalStep === "payment") ? "#fff" : "var(--text-muted)", border: `1px solid ${modalStep === s ? "var(--blue)" : "var(--border)"}` }}>{i+1}</div>
                      <span style={{ fontSize: 11, color: modalStep === s ? "var(--text-primary)" : "var(--text-muted)", textTransform: "capitalize" }}>{s}</span>
                      {i < 1 && <span style={{ fontSize: 11, color: "var(--text-muted)", margin: "0 2px" }}>→</span>}
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={20} /></button>
            </div>

            {/* Step 1: Ad Details */}
            {modalStep === "details" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Image upload */}
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Ad Image (optional)</label>
                  <label style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, height: adImagePreview ? 160 : 100, borderRadius: 12, border: "2px dashed var(--border)", backgroundColor: "var(--bg-surface)", cursor: "pointer", position: "relative", overflow: "hidden" }}>
                    {adImagePreview ? (
                      <>
                        <img src={adImagePreview} alt="Preview" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                        <div style={{ position: "absolute", bottom: 8, right: 8, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 6, padding: "4px 8px", fontSize: 11, color: "#fff" }}>Change</div>
                      </>
                    ) : (
                      <>
                        <Plus size={22} color="var(--text-muted)" />
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Upload ad image</span>
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>PNG, JPG, WEBP — max 5MB</span>
                      </>
                    )}
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) { setAdImageFile(file); setAdImagePreview(URL.createObjectURL(file)); }
                    }} />
                  </label>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Ad Title *</label>
                  <input className="input-base" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Transform Your Body in 30 Days" />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Description *</label>
                  <textarea className="input-base" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe your coaching services..." rows={3} style={{ resize: "none" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Specialty</label>
                    <select className="input-base" value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))}>
                      {specialties.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Call to Action</label>
                    <input className="input-base" value={form.cta} onChange={e => setForm(f => ({ ...f, cta: e.target.value }))} placeholder="Book Free Consultation" />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Highlight Badge (optional)</label>
                  <input className="input-base" value={form.highlight} onChange={e => setForm(f => ({ ...f, highlight: e.target.value }))} placeholder="e.g. 8 Years Experience, 500+ Clients" />
                </div>
                <button onClick={() => { if (!form.title || !form.description) return; if (editing) { saveAd(); } else { setModalStep("payment"); } }}
                  disabled={!form.title || !form.description}
                  style={{ padding: "12px", borderRadius: 11, background: "var(--blue)", border: "none", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, cursor: !form.title || !form.description ? "not-allowed" : "pointer", opacity: !form.title || !form.description ? 0.5 : 1 }}>
                  {editing ? "Update Ad" : "Next: Payment →"}
                </button>
              </div>
            )}

            {/* Step 2: Payment */}
            {modalStep === "payment" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ backgroundColor: "var(--bg-surface)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border)" }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 2 }}>Ad: {form.title}</p>
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{form.specialty} · {form.cta}</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[{ label: "Free Listing", desc: "Basic placement, pending review", price: "$0", id: "free" }, { label: "Featured ($9.99)", desc: "Priority placement + highlighted border", price: "$9.99", id: "featured" }].map(p => (
                    <div key={p.id} style={{ padding: "14px", borderRadius: 12, border: `2px solid ${adCardNumber.startsWith("__") ? "var(--blue)" : "var(--border)"}`, backgroundColor: "var(--bg-card)", cursor: "pointer" }}>
                      <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 13, fontWeight: 700, color: p.id === "featured" ? "var(--blue)" : "var(--text-primary)" }}>{p.label}</p>
                      <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3, lineHeight: 1.4 }}>{p.desc}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Card Number</label>
                  <div style={{ position: "relative" }}>
                    <CreditCard size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <input type="text" inputMode="numeric" value={adCardNumber} onChange={e => setAdCardNumber(formatCard(e.target.value))} placeholder="1234 5678 9012 3456" className="input-base" style={{ paddingLeft: 36 }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Cardholder Name</label>
                  <input type="text" value={adCardName} onChange={e => setAdCardName(e.target.value)} placeholder="Full Name" className="input-base" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Expiry</label>
                    <input type="text" inputMode="numeric" value={adExpiry} onChange={e => setAdExpiry(formatExpiry(e.target.value))} placeholder="MM/YY" className="input-base" />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>CVV</label>
                    <input type="text" inputMode="numeric" value={adCvv} onChange={e => setAdCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="•••" className="input-base" />
                  </div>
                </div>
                {adPayError && <div style={{ padding: "10px 14px", backgroundColor: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)", borderRadius: 9, fontSize: 13, color: "var(--red)" }}>{adPayError}</div>}
                <p style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center" }}>🔒 Secured with 256-bit SSL. You can also skip payment for free listing.</p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setModalStep("details")} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14 }}>← Back</button>
                  <button onClick={async () => {
                    setAdPayError("");
                    setAdPayProcessing(true);
                    try {
                      // Validate card only if fields filled
                      if (adCardNumber && adCardNumber.replace(/\s/g, "").length < 13) { setAdPayError("Enter a valid card number."); setAdPayProcessing(false); return; }
                      await saveAd(adCardNumber ? "card" : "free");
                    } finally { setAdPayProcessing(false); }
                  }} disabled={adPayProcessing} style={{ flex: 2, padding: "11px", borderRadius: 10, backgroundColor: "var(--blue)", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: adPayProcessing ? "not-allowed" : "pointer", opacity: adPayProcessing ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <Lock size={14} /> {adPayProcessing ? "Submitting…" : "Submit Ad"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
