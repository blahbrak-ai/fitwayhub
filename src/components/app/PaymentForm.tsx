import { useState, useEffect, useRef } from "react";
import { CreditCard, Lock, Smartphone, CheckCircle, Upload, X, AlertCircle, ExternalLink } from "lucide-react";

declare global {
  interface Window { paypal?: any; }
}

interface PaymentFormProps {
  amount: number;
  plan: "monthly" | "annual";
  type: "user" | "coach";
  token: string | null;
  onSuccess: () => void;
  onError?: (msg: string) => void;
}

const iStyle: React.CSSProperties = {
  backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 10,
  padding: "11px 14px", width: "100%", fontSize: 14, color: "var(--text-primary)",
  fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box",
};

export default function PaymentForm({ amount, plan, type, token, onSuccess, onError }: PaymentFormProps) {
  type Method = "card" | "paypal" | "ewallet";
  const [method, setMethod] = useState<Method>("paypal");

  // Admin-configured payment settings
  const [paypalClientId, setPaypalClientId] = useState<string | null>(null);
  const [ewalletPhone, setEwalletPhone] = useState<string>("+20 12 8790 4338");
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Card state
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardProcessing, setCardProcessing] = useState(false);
  const [cardError, setCardError] = useState("");

  // E-wallet state
  const [walletType, setWalletType] = useState<"orange" | "vodafone">("orange");
  const [senderNumber, setSenderNumber] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [ewalletProcessing, setEwalletProcessing] = useState(false);
  const [ewalletError, setEwalletError] = useState("");
  const [ewalletSuccess, setEwalletSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // PayPal
  const paypalContainerRef = useRef<HTMLDivElement>(null);
  const paypalRendered = useRef(false);
  const loadedClientId = useRef<string | null>(null);

  const formatCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const formatExpiry = (v: string) => {
    const clean = v.replace(/\D/g, "").slice(0, 4);
    return clean.length > 2 ? `${clean.slice(0, 2)}/${clean.slice(2)}` : clean;
  };

  const api = (path: string, opts?: RequestInit) =>
    fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers || {}) } });

  // Fetch admin-configured settings
  useEffect(() => {
    fetch("/api/payments/public-settings")
      .then(r => r.json())
      .then(data => {
        const s = data.settings || {};
        const clientIdKey = type === "coach" ? "paypal_coach_client_id" : "paypal_user_client_id";
        if (s[clientIdKey]) setPaypalClientId(s[clientIdKey]);
        if (s.ewallet_phone) setEwalletPhone(s.ewallet_phone);
        setSettingsLoaded(true);
      })
      .catch(() => setSettingsLoaded(true));
  }, [type]);

  // Load PayPal SDK and render button when we have a client ID
  useEffect(() => {
    if (method !== "paypal" || !paypalClientId || !settingsLoaded) return;
    // If already rendered with same client id, skip
    if (paypalRendered.current && loadedClientId.current === paypalClientId) return;

    const renderButtons = () => {
      if (!window.paypal || !paypalContainerRef.current) { setTimeout(renderButtons, 200); return; }
      paypalContainerRef.current.innerHTML = "";
      paypalRendered.current = false;
      loadedClientId.current = paypalClientId;
      paypalRendered.current = true;
      window.paypal.Buttons({
        style: { layout: "vertical", color: "gold", shape: "rect", label: "pay", height: 45 },
        createOrder: async () => {
          const res = await api("/api/payments/paypal/create-order", {
            method: "POST",
            body: JSON.stringify({ amount: amount.toFixed(2), plan, type }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.message || "Failed to create order");
          return data.id;
        },
        onApprove: async (data: any) => {
          const res = await api("/api/payments/paypal/capture-order", {
            method: "POST",
            body: JSON.stringify({ orderId: data.orderID, plan, type, amount }),
          });
          const result = await res.json();
          if (!res.ok) { onError?.(result.message || "Capture failed"); return; }
          onSuccess();
        },
        onError: () => { onError?.("PayPal encountered an error. Please try again or use a different payment method."); },
        onCancel: () => { onError?.("Payment was cancelled."); },
      }).render(paypalContainerRef.current);
    };

    // Remove old PayPal script if it was loaded with a different client-id
    const existingScript = document.querySelector(`script[src*="paypal.com/sdk"]`);
    if (existingScript && !existingScript.getAttribute("src")?.includes(paypalClientId)) {
      existingScript.remove();
      (window as any).paypal = undefined;
      paypalRendered.current = false;
    }

    if (!document.querySelector(`script[src*="${paypalClientId}"]`)) {
      const script = document.createElement("script");
      script.src = `https://www.paypal.com/sdk/js?client-id=${paypalClientId}&currency=USD`;
      script.async = true;
      script.onload = renderButtons;
      document.head.appendChild(script);
    } else {
      renderButtons();
    }
  }, [method, paypalClientId, settingsLoaded, amount]);

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCardError("");
    const rawCard = cardNumber.replace(/\s/g, "");
    if (rawCard.length < 13) { setCardError("Please enter a valid card number."); return; }
    if (!cardName.trim()) { setCardError("Please enter the cardholder name."); return; }
    const [mm, yy] = expiry.split("/");
    if (!mm || !yy || parseInt(mm) < 1 || parseInt(mm) > 12) { setCardError("Invalid expiry date."); return; }
    if (cvv.length < 3) { setCardError("Invalid CVV."); return; }
    setCardProcessing(true);
    try {
      const endpoint = type === "coach" ? "/api/payments/coach-membership" : "/api/payments/subscribe";
      const res = await api(endpoint, {
        method: "POST",
        body: JSON.stringify({ plan, cardLast4: rawCard.slice(-4), cardName, expiry }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error((d as any).message || "Payment failed.");
      }
      onSuccess();
    } catch (err: any) {
      setCardError(err.message || "Payment failed.");
    } finally {
      setCardProcessing(false);
    }
  };

  const handleEwalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEwalletError("");
    if (!senderNumber.trim()) { setEwalletError("Please enter your wallet number."); return; }
    if (!proofFile) { setEwalletError("Please upload a screenshot of the transaction."); return; }
    setEwalletProcessing(true);
    try {
      const formData = new FormData();
      formData.append("plan", plan);
      formData.append("type", type);
      formData.append("walletType", walletType);
      formData.append("senderNumber", senderNumber);
      formData.append("proof", proofFile);
      const res = await fetch("/api/payments/ewallet", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error((d as any).message || "Payment submission failed.");
      }
      setEwalletSuccess(true);
      // E-wallet is PENDING admin approval — do NOT call onSuccess which would close the modal
      // The user needs to see the "pending review" message and the modal stays open
    } catch (err: any) {
      setEwalletError(err.message || "Failed to submit payment.");
    } finally {
      setEwalletProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setProofPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const methodBtn = (m: Method, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={() => { setMethod(m); paypalRendered.current = false; }}
      style={{
        flex: 1, padding: "12px 8px", borderRadius: 11,
        border: `2px solid ${method === m ? "var(--accent)" : "var(--border)"}`,
        backgroundColor: method === m ? "var(--accent-dim)" : "var(--bg-surface)",
        color: method === m ? "var(--accent)" : "var(--text-secondary)",
        cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        fontSize: 12, fontWeight: 600, transition: "all 0.15s",
      }}
    >{icon}{label}</button>
  );

  const walletColor = walletType === "orange" ? "#FF6900" : "#E60000";

  if (ewalletSuccess) {
    return (
      <div style={{ textAlign: "center", padding: "28px 16px" }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", backgroundColor: "rgba(255,179,64,0.12)", border: "2px solid rgba(255,179,64,0.4)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
          <CheckCircle size={32} color="var(--amber)" />
        </div>
        <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Proof Submitted!</p>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 20 }}>
          Your payment screenshot was sent for admin review.<br/>
          <strong style={{ color: "var(--amber)" }}>Your account will be activated once approved.</strong>
        </p>
        <div style={{ padding: "14px 18px", backgroundColor: "rgba(255,179,64,0.07)", border: "1px solid rgba(255,179,64,0.25)", borderRadius: 12, marginBottom: 20, textAlign: "left" }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "var(--amber)", marginBottom: 6 }}>⏳ What happens next?</p>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            The admin will review your screenshot and activate your account — usually within a few hours.
          </p>
        </div>
        <button onClick={onSuccess} style={{ padding: "11px 28px", borderRadius: 10, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14, fontWeight: 500 }}>
          Close
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Method Selector */}
      <div>
        <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Payment Method</p>
        <div style={{ display: "flex", gap: 10 }}>
          {methodBtn("paypal", <img src="https://www.paypalobjects.com/webstatic/mktg/logo/pp_cc_mark_37x23.jpg" alt="PayPal" style={{ height: 22, borderRadius: 3 }} />, "PayPal")}
          {methodBtn("card", <CreditCard size={20} />, "Card")}
          {methodBtn("ewallet", <Smartphone size={20} />, "E-Wallet")}
        </div>
      </div>

      {/* ── PayPal ── */}
      {method === "paypal" && (
        <div>
          {!settingsLoaded ? (
            <div style={{ textAlign: "center", padding: 24, color: "var(--text-muted)", fontSize: 13 }}>Loading payment options…</div>
          ) : !paypalClientId ? (
            <div style={{ padding: "16px 18px", backgroundColor: "rgba(255,170,0,0.08)", border: "1px solid rgba(255,170,0,0.3)", borderRadius: 12, display: "flex", gap: 12, alignItems: "flex-start" }}>
              <AlertCircle size={20} color="#FFAA00" style={{ marginTop: 1, flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: "#FFAA00", marginBottom: 4 }}>PayPal Not Configured</p>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>The admin has not set up PayPal yet. Please use the E-Wallet option or check back later.</p>
              </div>
            </div>
          ) : (
            <>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 14, textAlign: "center" }}>
                You'll be redirected to PayPal to complete your payment securely.
              </p>
              <div ref={paypalContainerRef} style={{ minHeight: 50 }} />
            </>
          )}
        </div>
      )}

      {/* ── Credit/Debit Card ── */}
      {method === "card" && (
        <form onSubmit={handleCardSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Card Number</label>
            <div style={{ position: "relative" }}>
              <CreditCard size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input type="text" inputMode="numeric" value={cardNumber} onChange={(e) => setCardNumber(formatCard(e.target.value))} placeholder="1234 5678 9012 3456" style={{ ...iStyle, paddingLeft: 36 }} />
            </div>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Cardholder Name</label>
            <input type="text" value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="John Doe" style={iStyle} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Expiry</label>
              <input type="text" inputMode="numeric" value={expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} placeholder="MM/YY" style={iStyle} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>CVV</label>
              <input type="text" inputMode="numeric" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="•••" style={iStyle} />
            </div>
          </div>
          {cardError && <div style={{ padding: "10px 14px", backgroundColor: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)", borderRadius: 9, fontSize: 13, color: "var(--red)" }}>{cardError}</div>}
          <button type="submit" disabled={cardProcessing} style={{ padding: "14px", borderRadius: 11, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: cardProcessing ? "not-allowed" : "pointer", opacity: cardProcessing ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Lock size={14} /> {cardProcessing ? "Processing…" : `Pay $${amount.toFixed(2)}`}
          </button>
        </form>
      )}

      {/* ── E-Wallet ── */}
      {method === "ewallet" && (
        <form onSubmit={handleEwalletSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Wallet type selector */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Select Wallet</p>
            <div style={{ display: "flex", gap: 10 }}>
              {(["orange", "vodafone"] as const).map((w) => (
                <button key={w} type="button" onClick={() => setWalletType(w)} style={{
                  flex: 1, padding: "14px 10px", borderRadius: 12,
                  border: `2px solid ${walletType === w ? (w === "orange" ? "#FF6900" : "#E60000") : "var(--border)"}`,
                  backgroundColor: walletType === w ? (w === "orange" ? "rgba(255,105,0,0.1)" : "rgba(230,0,0,0.1)") : "var(--bg-surface)",
                  cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, transition: "all 0.15s",
                }}>
                  <span style={{ fontSize: 24 }}>{w === "orange" ? "🟠" : "🔴"}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: w === "orange" ? "#FF6900" : "#E60000" }}>
                    {w === "orange" ? "Orange Cash" : "Vodafone Cash"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Transfer instructions */}
          <div style={{ padding: "16px", backgroundColor: walletType === "orange" ? "rgba(255,105,0,0.08)" : "rgba(230,0,0,0.08)", border: `1px solid ${walletType === "orange" ? "rgba(255,105,0,0.3)" : "rgba(230,0,0,0.3)"}`, borderRadius: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 12 }}>📱 Transfer Instructions</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 13, color: "var(--text-primary)" }}>
                1. Send <strong style={{ color: walletColor }}>${amount.toFixed(2)}</strong> to this number:
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", backgroundColor: "var(--bg-surface)", borderRadius: 10, border: `1px solid ${walletColor}44` }}>
                <span style={{ fontFamily: "monospace", fontSize: 20, fontWeight: 800, color: walletColor, letterSpacing: 2 }}>
                  {ewalletPhone}
                </span>
                <button type="button" onClick={() => navigator.clipboard?.writeText(ewalletPhone)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "var(--text-muted)", padding: "4px 8px", borderRadius: 6, backgroundColor: "var(--bg-card)" }}>
                  Copy
                </button>
              </div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>2. Take a screenshot of the confirmation screen</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>3. Fill in your number below and upload the screenshot</div>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 5 }}>Your Wallet Number (Sender)</label>
            <input type="tel" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value.replace(/[\s]/g, "").slice(0, 15))} placeholder="e.g. 01012345678" style={iStyle} />
          </div>

          {/* Proof upload */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 8 }}>Transaction Screenshot *</label>
            <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFileChange} style={{ display: "none" }} />
            {proofPreview ? (
              <div style={{ position: "relative" }}>
                <img src={proofPreview} alt="Proof" style={{ width: "100%", maxHeight: 200, objectFit: "contain", borderRadius: 10, border: "1px solid var(--border)", backgroundColor: "var(--bg-surface)" }} />
                <button type="button" onClick={() => { setProofFile(null); setProofPreview(null); }} style={{ position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.6)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <X size={14} color="#fff" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: "100%", padding: "24px", borderRadius: 12, border: "2px dashed var(--border)", backgroundColor: "var(--bg-surface)", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <Upload size={24} color="var(--text-muted)" />
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Click to upload screenshot</span>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>PNG, JPG up to 5MB</span>
              </button>
            )}
          </div>

          {ewalletError && <div style={{ padding: "10px 14px", backgroundColor: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)", borderRadius: 9, fontSize: 13, color: "var(--red)" }}>{ewalletError}</div>}
          <button type="submit" disabled={ewalletProcessing || !proofFile} style={{ padding: "14px", borderRadius: 11, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: ewalletProcessing ? "not-allowed" : "pointer", opacity: (ewalletProcessing || !proofFile) ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <CheckCircle size={15} /> {ewalletProcessing ? "Submitting…" : "Submit Payment Proof"}
          </button>
        </form>
      )}

      <p style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center" }}>🔒 Secured with 256-bit SSL encryption. Cancel anytime.</p>
    </div>
  );
}
