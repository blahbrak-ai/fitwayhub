import { useState, useEffect, useRef } from "react";
import React from "react";
import { Search, Send, Paperclip, MoreVertical, X, Users, Image as ImageIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";

interface UserContact { id: number; name: string; avatar: string; role: string; is_premium: number; }
interface ChatChallenge { id: number; title: string; description: string; participant_count: number; }
interface Message { id: number; sender_id: number; receiver_id: number | null; challenge_id: number | null; content: string; media_url: string | null; created_at: string; sender_name: string; sender_avatar: string; }

export default function Chat() {
  const { user, token } = useAuth();
  const { t } = useI18n();
  const [contacts, setContacts] = useState<UserContact[]>([]);
  const [challenges, setChallenges] = useState<ChatChallenge[]>([]);
  const [selectedContact, setSelectedContact] = useState<UserContact | null>(null);
  const [selectedChallenge, setSelectedChallenge] = useState<ChatChallenge | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<"contacts" | "challenges">("contacts");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchContacts(); fetchChallenges(); }, [token]);

  useEffect(() => {
    if (selectedContact) { setSelectedChallenge(null); fetchMessages(selectedContact.id); const i = setInterval(() => fetchMessages(selectedContact.id), 3000); return () => clearInterval(i); }
    else if (selectedChallenge) { setSelectedContact(null); fetchChallengeMessages(selectedChallenge.id); const i = setInterval(() => fetchChallengeMessages(selectedChallenge.id), 3000); return () => clearInterval(i); }
  }, [selectedContact, selectedChallenge, token]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const fetchContacts = async () => { try { const r = await fetch("/api/chat/users", { headers: { Authorization: `Bearer ${token}` } }); const data = await r.json(); setContacts(Array.isArray(data) ? data : []); } catch { setContacts([]); } };
  const fetchChallenges = async () => { try { const r = await fetch("/api/community/challenges", { headers: { Authorization: `Bearer ${token}` } }); const data = await r.json(); setChallenges(Array.isArray(data) ? data : []); } catch { setChallenges([]); } };
  const fetchMessages = async (id: number) => { try { const r = await fetch(`/api/chat/messages/${id}`, { headers: { Authorization: `Bearer ${token}` } }); const data = await r.json(); setMessages(Array.isArray(data) ? data : []); } catch { setMessages([]); } };
  const fetchChallengeMessages = async (id: number) => { try { const r = await fetch(`/api/chat/challenge/${id}/messages`, { headers: { Authorization: `Bearer ${token}` } }); const data = await r.json(); setMessages(Array.isArray(data) ? data : []); } catch { setMessages([]); } };

  const sendMessage = async () => {
    if (!newMessage.trim() && !selectedFile) return;
    try {
      if (selectedFile) {
        const fd = new FormData(); fd.append("file", selectedFile); if (selectedContact) fd.append("receiverId", selectedContact.id.toString()); if (selectedChallenge) fd.append("challengeId", selectedChallenge.id.toString());
        await fetch("/api/chat/send-media", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        setSelectedFile(null);
      } else {
        const body: any = { content: newMessage }; if (selectedContact) body.receiverId = selectedContact.id; if (selectedChallenge) body.challengeId = selectedChallenge.id;
        await fetch("/api/chat/send", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
      }
      setNewMessage(""); if (selectedContact) fetchMessages(selectedContact.id); else if (selectedChallenge) fetchChallengeMessages(selectedChallenge.id);
    } catch {}
  };

  const filteredContacts = contacts.filter((c) => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredChallenges = challenges.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const panelBg = "var(--bg-card)";
  const borderCol = "var(--border)";

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const showSidebar = !isMobile || !(selectedContact || selectedChallenge);
  const showChat = !isMobile || !!(selectedContact || selectedChallenge);

  return (
    <div style={{ height: "calc(100dvh - 120px)", display: "flex", gap: 0, overflow: "hidden", maxWidth: 900, margin: "0 auto" }}>
      {/* Sidebar */}
      <div style={{ width: showSidebar ? (isMobile ? "100%" : 300) : 0, flexShrink: 0, backgroundColor: panelBg, borderRadius: isMobile ? 0 : 16, border: `1px solid ${borderCol}`, display: showSidebar ? "flex" : "none", flexDirection: "column", overflow: "hidden", transition: "width 0.2s" }}>
        {/* Tabs */}
        <div style={{ padding: "14px 14px 10px", borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ display: "flex", gap: 4, backgroundColor: "var(--bg-surface)", padding: 3, borderRadius: 10 }}>
            {(["contacts", "challenges"] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer", backgroundColor: activeTab === tab ? "var(--accent)" : "transparent", color: activeTab === tab ? "#0A0A0B" : "var(--text-secondary)", fontFamily: activeTab === tab ? "'Chakra Petch', sans-serif" : "inherit", transition: "all 0.15s", textTransform: "capitalize" }}>
                {tab === "contacts" ? "Direct" : "Groups"}
              </button>
            ))}
          </div>
          <div style={{ position: "relative", marginTop: 10 }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search…" style={{ width: "100%", backgroundColor: "var(--bg-surface)", border: `1px solid ${borderCol}`, borderRadius: 9, padding: "8px 10px 8px 30px", fontSize: 13, color: "var(--text-primary)", fontFamily: "'Outfit', sans-serif", outline: "none" }} />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "8px 10px" }}>
          {activeTab === "contacts" && (filteredContacts.length === 0 ? (
            <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13, marginTop: 24 }}>No contacts found.</p>
          ) : filteredContacts.map((c) => (
            <button key={c.id} onClick={() => setSelectedContact(c)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 10px", borderRadius: 10, border: "none", cursor: "pointer", backgroundColor: selectedContact?.id === c.id ? "var(--accent-dim)" : "transparent", marginBottom: 2, textAlign: "left", transition: "background 0.15s" }}>
              <img src={c.avatar} alt={c.name} style={{ width: 38, height: 38, borderRadius: "50%", flexShrink: 0, border: "1px solid var(--border)" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: selectedContact?.id === c.id ? "var(--accent)" : "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.role}</p>
              </div>
            </button>
          )))}
          {activeTab === "challenges" && (filteredChallenges.length === 0 ? (
            <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13, marginTop: 24 }}>No challenges found.</p>
          ) : filteredChallenges.map((ch) => (
            <button key={ch.id} onClick={() => setSelectedChallenge(ch)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 10px", borderRadius: 10, border: "none", cursor: "pointer", backgroundColor: selectedChallenge?.id === ch.id ? "var(--accent-dim)" : "transparent", marginBottom: 2, textAlign: "left", transition: "background 0.15s" }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Users size={16} color="var(--accent)" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: selectedChallenge?.id === ch.id ? "var(--accent)" : "var(--text-primary)" }}>{ch.title}</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{ch.participant_count} participants</p>
              </div>
            </button>
          )))}
        </div>
      </div>

      {/* Chat area — shown when a contact/challenge is selected, OR always on desktop */}
      {(showChat && !!(selectedContact || selectedChallenge)) && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", backgroundColor: panelBg, borderRadius: isMobile ? 0 : 16, border: `1px solid ${borderCol}`, overflow: "hidden", marginLeft: isMobile ? 0 : 12 }}>
          {/* Chat header */}
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${borderCol}`, display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <button onClick={() => { setSelectedContact(null); setSelectedChallenge(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)", padding: 4, marginRight: 4, display: isMobile ? "block" : "none" }}>←</button>
            {selectedContact && <img src={selectedContact.avatar} alt={selectedContact.name} style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid var(--border)" }} />}
            {selectedChallenge && <div style={{ width: 36, height: 36, borderRadius: 9, backgroundColor: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}><Users size={17} color="var(--accent)" /></div>}
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 14, fontWeight: 600 }}>{selectedContact?.name ?? selectedChallenge?.title}</p>
              <p style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 1 }}>{selectedContact ? selectedContact.role : `${selectedChallenge?.participant_count} members`}</p>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 8 }}>
            {messages.map((m) => {
              const isMe = m.sender_id === Number(user?.id);
              return (
                <div key={m.id} style={{ display: "flex", flexDirection: isMe ? "row-reverse" : "row", alignItems: "flex-end", gap: 8 }}>
                  {!isMe && <img src={m.sender_avatar} alt={m.sender_name} style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0 }} />}
                  <div style={{ maxWidth: "72%", padding: "10px 14px", borderRadius: isMe ? "14px 14px 4px 14px" : "14px 14px 14px 4px", backgroundColor: isMe ? "var(--accent)" : "var(--bg-surface)", color: isMe ? "#0A0A0B" : "var(--text-primary)", fontSize: 14, lineHeight: 1.5 }}>
                    {!isMe && <p style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", marginBottom: 4 }}>{m.sender_name}</p>}
                    {m.media_url ? <img src={m.media_url} alt="media" style={{ maxWidth: "100%", borderRadius: 8 }} /> : m.content}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{ padding: "12px 16px", borderTop: `1px solid ${borderCol}`, display: "flex", alignItems: "center", gap: 10 }}>
            <input type="file" ref={fileInputRef} onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)} style={{ display: "none" }} />
            {selectedFile && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 20, backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.2)", fontSize: 12, color: "var(--accent)", flexShrink: 0 }}>
                <ImageIcon size={12} /> {selectedFile.name.slice(0, 16)}… <button onClick={() => setSelectedFile(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", marginLeft: 2 }}><X size={12} /></button>
              </div>
            )}
            <button onClick={() => fileInputRef.current?.click()} style={{ width: 36, height: 36, borderRadius: 9, backgroundColor: "var(--bg-surface)", border: `1px solid ${borderCol}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "var(--text-muted)" }}><Paperclip size={16} /></button>
            <input
              value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={t("type_message") || "Type a message…"}
              style={{ flex: 1, backgroundColor: "var(--bg-surface)", border: `1px solid ${borderCol}`, borderRadius: 10, padding: "10px 14px", fontSize: 14, color: "var(--text-primary)", fontFamily: "'Outfit', sans-serif", outline: "none" }}
            />
            <button onClick={sendMessage} style={{ width: 36, height: 36, borderRadius: 9, backgroundColor: "var(--accent)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Send size={16} color="#0A0A0B" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop empty state — shown when no contact selected */}
      {!isMobile && !(selectedContact || selectedChallenge) && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, marginLeft: 12 }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Send size={22} color="var(--text-muted)" />
          </div>
          <p style={{ fontSize: 14, color: "var(--text-muted)" }}>Select a contact or group to start chatting</p>
        </div>
      )}
    </div>
  );
}
