import { useState, useEffect, useRef } from "react";
import React from "react";
import { useAuth } from "@/context/AuthContext";
import { Heart, MessageCircle, Share2, Image as ImageIcon, Plus, Trophy, Calendar, X, Users } from "lucide-react";

interface Post { id: number; user_id: number; content: string; media_url: string | null; hashtags: string | null; likes: number; created_at: string; user_name: string; user_avatar: string; user_role: string; isLiked?: boolean; comments?: Comment[]; }
interface Comment { id: number; post_id: number; user_id: number; content: string; created_at: string; user_name: string; user_avatar: string; }
interface Challenge { id: number; title: string; description: string; image_url: string | null; start_date: string; end_date: string; participant_count: number; creator_name: string; creator_avatar: string; }

export default function Community() {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState<"feed" | "challenges">("feed");
  const [posts, setPosts] = useState<Post[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostHashtags, setNewPostHashtags] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isCreatingChallenge, setIsCreatingChallenge] = useState(false);
  const [newChallenge, setNewChallenge] = useState({ title: "", description: "", startDate: "", endDate: "" });
  const [commentInputs, setCommentInputs] = useState<{ [k: number]: string }>({});
  const [showComments, setShowComments] = useState<{ [k: number]: boolean }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (activeTab === "feed") fetchPosts(); else fetchChallenges(); }, [activeTab, token]);

  const fetchPosts = async () => { try { const r = await fetch("/api/community/posts", { headers: { Authorization: `Bearer ${token}` } }); setPosts(await r.json()); } catch {} };
  const fetchChallenges = async () => { try { const r = await fetch("/api/community/challenges", { headers: { Authorization: `Bearer ${token}` } }); setChallenges(await r.json()); } catch {} };

  const createPost = async () => {
    if (!newPostContent.trim() && !selectedFile) return;
    try {
      if (selectedFile) {
        const fd = new FormData(); fd.append("media", selectedFile); fd.append("content", newPostContent); fd.append("hashtags", newPostHashtags);
        await fetch("/api/community/posts", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        setSelectedFile(null);
      } else {
        await fetch("/api/community/posts", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ content: newPostContent, hashtags: newPostHashtags }) });
      }
      setNewPostContent(""); setNewPostHashtags(""); fetchPosts();
    } catch {}
  };

  const toggleLike = async (postId: number) => {
    try {
      await fetch(`/api/community/posts/${postId}/like`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, likes: p.isLiked ? p.likes - 1 : p.likes + 1, isLiked: !p.isLiked } : p));
    } catch {}
  };

  const addComment = async (postId: number) => {
    const content = commentInputs[postId]; if (!content?.trim()) return;
    try {
      await fetch(`/api/community/posts/${postId}/comments`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ content }) });
      setCommentInputs((prev) => ({ ...prev, [postId]: "" })); fetchPosts();
    } catch {}
  };

  const createChallenge = async () => {
    try {
      await fetch("/api/community/challenges", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ title: newChallenge.title, description: newChallenge.description, startDate: newChallenge.startDate, endDate: newChallenge.endDate }) });
      setIsCreatingChallenge(false); setNewChallenge({ title: "", description: "", startDate: "", endDate: "" }); fetchChallenges();
    } catch {}
  };

  const joinChallenge = async (id: number) => {
    try { await fetch(`/api/community/challenges/${id}/join`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }); fetchChallenges(); } catch {}
  };

  const inputStyle: React.CSSProperties = { backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", width: "100%", fontSize: 13, color: "var(--text-primary)", fontFamily: "'Outfit', sans-serif", outline: "none" };

  return (
    <div style={{ padding: "24px 20px 40px", maxWidth: 720, margin: "0 auto" }}>
      {/* Header + Tabs */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(20px, 4vw, 26px)", fontWeight: 700 }}>Community</h1>
        <div style={{ display: "flex", gap: 4, backgroundColor: "var(--bg-surface)", padding: 3, borderRadius: 10, border: "1px solid var(--border)" }}>
          {(["feed", "challenges"] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "7px 18px", borderRadius: 8, fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer", backgroundColor: activeTab === tab ? "var(--accent)" : "transparent", color: activeTab === tab ? "#0A0A0B" : "var(--text-secondary)", fontFamily: activeTab === tab ? "'Chakra Petch', sans-serif" : "inherit", transition: "all 0.15s", textTransform: "capitalize" }}>
              {tab === "feed" ? "Feed" : "Challenges"}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      {activeTab === "feed" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Create Post */}
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "16px 18px" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <img src={user?.avatar} alt="Me" style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0, border: "1px solid var(--border)" }} />
              <div style={{ flex: 1 }}>
                <textarea value={newPostContent} onChange={(e) => setNewPostContent(e.target.value)} placeholder="Share a workout, milestone, or tip…" rows={2} style={{ ...inputStyle, resize: "none", marginBottom: 8 }} />
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <input value={newPostHashtags} onChange={(e) => setNewPostHashtags(e.target.value)} placeholder="#fitness #fitway" style={{ ...inputStyle, flex: 1, minWidth: 120, padding: "7px 12px" }} />
                  <input type="file" ref={fileInputRef} onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)} style={{ display: "none" }} accept="image/*" />
                  <button onClick={() => fileInputRef.current?.click()} style={{ padding: "7px 12px", borderRadius: 9, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", cursor: "pointer", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                    <ImageIcon size={14} /> {selectedFile ? selectedFile.name.slice(0, 10) + "…" : "Photo"}
                  </button>
                  <button onClick={createPost} style={{ padding: "7px 18px", borderRadius: 9, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, border: "none", cursor: "pointer" }}>Post</button>
                </div>
              </div>
            </div>
          </div>

          {/* Posts */}
          {posts.map((post) => (
            <div key={post.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "16px 18px 12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <img src={post.user_avatar} alt={post.user_name} style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid var(--border)" }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{post.user_name}</p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{new Date(post.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <p style={{ fontSize: 14, color: "var(--text-primary)", lineHeight: 1.65, marginBottom: 8 }}>{post.content}</p>
                {post.hashtags && <p style={{ fontSize: 12, color: "var(--accent)" }}>{post.hashtags}</p>}
              </div>
              {post.media_url && <img src={post.media_url} alt="Post media" style={{ width: "100%", maxHeight: 300, objectFit: "cover" }} />}
              <div style={{ padding: "10px 18px", borderTop: "1px solid var(--border)", display: "flex", gap: 16 }}>
                <button onClick={() => toggleLike(post.id)} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: post.isLiked ? "var(--red)" : "var(--text-secondary)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                  <Heart size={16} style={{ fill: post.isLiked ? "var(--red)" : "none" }} /> {post.likes}
                </button>
                <button onClick={() => setShowComments((p) => ({ ...p, [post.id]: !p[post.id] }))} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: "var(--text-secondary)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                  <MessageCircle size={16} /> {post.comments?.length ?? 0}
                </button>
              </div>
              {showComments[post.id] && (
                <div style={{ padding: "0 18px 14px", borderTop: "1px solid var(--border)" }}>
                  {(post.comments || []).map((c) => (
                    <div key={c.id} style={{ display: "flex", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                      <img src={c.user_avatar} alt={c.user_name} style={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0 }} />
                      <div><p style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>{c.user_name}</p><p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{c.content}</p></div>
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <input value={commentInputs[post.id] || ""} onChange={(e) => setCommentInputs((p) => ({ ...p, [post.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") addComment(post.id); }} placeholder="Add a comment…" style={{ ...inputStyle, flex: 1, padding: "8px 12px" }} />
                    <button onClick={() => addComment(post.id)} style={{ padding: "8px 14px", borderRadius: 9, backgroundColor: "var(--accent)", color: "#0A0A0B", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Send</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Challenges */}
      {activeTab === "challenges" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <button onClick={() => setIsCreatingChallenge(true)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 12, backgroundColor: "var(--accent-dim)", border: "1px solid rgba(200,255,0,0.25)", color: "var(--accent)", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            <Plus size={18} /> Create Challenge
          </button>
          {challenges.map((ch) => (
            <div key={ch.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
              {ch.image_url && <img src={ch.image_url} alt={ch.title} style={{ width: "100%", height: 140, objectFit: "cover" }} />}
              <div style={{ padding: "16px 18px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{ch.title}</h3>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 10 }}>{ch.description}</p>
                    <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--text-muted)" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Users size={12} /> {ch.participant_count} members</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Calendar size={12} /> {new Date(ch.start_date).toLocaleDateString()}</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Trophy size={12} /> Ends {new Date(ch.end_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <button onClick={() => joinChallenge(ch.id)} style={{ padding: "8px 16px", borderRadius: 9, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, border: "none", cursor: "pointer", flexShrink: 0 }}>Join</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Challenge Modal */}
      {isCreatingChallenge && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: "rgba(0,0,0,0.7)" }}>
          <div style={{ width: "100%", maxWidth: 440, backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 20, padding: "24px", maxHeight: "90dvh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <h4 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Create Challenge</h4>
              <button onClick={() => setIsCreatingChallenge(false)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}><X size={15} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[{ key: "title", label: "Title", type: "text", ph: "30-Day Step Challenge" }, { key: "description", label: "Description", type: "textarea", ph: "Describe your challenge…" }, { key: "startDate", label: "Start Date", type: "date", ph: "" }, { key: "endDate", label: "End Date", type: "date", ph: "" }].map((f) => (
                <div key={f.key}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 5 }}>{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea rows={3} value={(newChallenge as any)[f.key]} onChange={(e) => setNewChallenge((p) => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} style={{ ...inputStyle, resize: "none" }} />
                  ) : (
                    <input type={f.type} value={(newChallenge as any)[f.key]} onChange={(e) => setNewChallenge((p) => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} style={inputStyle} />
                  )}
                </div>
              ))}
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={() => setIsCreatingChallenge(false)} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14 }}>Cancel</button>
                <button onClick={createChallenge} style={{ flex: 1, padding: "11px", borderRadius: 10, backgroundColor: "var(--accent)", color: "#0A0A0B", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer" }}>Create</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
