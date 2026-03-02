import { useState, useEffect } from "react";
import { Heart, MessageSquare, Share2, Plus, X, TrendingUp, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface Post {
  id: number; user_id: number; content: string; media_url: string | null;
  hashtags: string | null; likes: number; created_at: string;
  user_name: string; user_avatar: string; user_role: string; isLiked?: boolean;
}

export default function CoachCommunity() {
  const { user, token } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [showCompose, setShowCompose] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");
  const [loading, setLoading] = useState(true);

  const api = (path: string, opts?: RequestInit) =>
    fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers || {}) } });

  const fetchPosts = async () => {
    try {
      const r = await api("/api/community/posts");
      if (r.ok) { const d = await r.json(); setPosts(Array.isArray(d) ? d : []); }
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPosts(); }, []);

  const toggleLike = async (post: Post) => {
    const method = post.isLiked ? "DELETE" : "POST";
    await api(`/api/community/posts/${post.id}/like`, { method });
    setPosts(ps => ps.map(p => p.id === post.id ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 } : p));
  };

  const publishPost = async () => {
    if (!newContent.trim()) return;
    try {
      const r = await api("/api/community/posts", { method: "POST", body: JSON.stringify({ content: newContent.trim(), hashtags: newTags.trim() }) });
      if (r.ok) { fetchPosts(); setNewContent(""); setNewTags(""); setShowCompose(false); }
    } catch {}
  };

  const coachPosts = posts.filter(p => p.user_role === "coach");
  const topTags = Array.from(new Set(posts.flatMap(p => (p.hashtags || "").split(" ").filter(t => t.startsWith("#"))))).slice(0, 6);

  return (
    <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: "clamp(18px,4vw,26px)", fontWeight: 700 }}>Community</h1>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>Share insights and connect with the community</p>
          </div>
          <button onClick={() => setShowCompose(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 18px", borderRadius: 10, background: "var(--blue)", border: "none", color: "#fff", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            <Plus size={15} /> Post
          </button>
        </div>

        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
          <img src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt="" style={{ width: 38, height: 38, borderRadius: "50%", backgroundColor: "var(--bg-surface)" }} />
          <button onClick={() => setShowCompose(true)} style={{ flex: 1, textAlign: "left", padding: "10px 14px", borderRadius: 10, background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-muted)", cursor: "pointer", fontSize: 13 }}>
            Share an insight, tip, or success story...
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>Loading posts...</div>
        ) : posts.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, color: "var(--text-muted)", fontSize: 14 }}>
            No posts yet. Be the first to share something!
          </div>
        ) : (
          posts.map(post => (
            <div key={post.id} style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "18px 20px" }}>
              <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                <img src={post.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.user_name}`} alt={post.user_name} style={{ width: 42, height: 42, borderRadius: "50%", backgroundColor: "var(--bg-surface)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700 }}>{post.user_name}</p>
                    <span style={{ fontSize: 11, color: post.user_role === "coach" ? "var(--blue)" : "var(--text-muted)", backgroundColor: post.user_role === "coach" ? "rgba(59,139,255,0.1)" : "var(--bg-surface)", padding: "2px 8px", borderRadius: 20, border: `1px solid ${post.user_role === "coach" ? "rgba(59,139,255,0.2)" : "var(--border)"}` }}>
                      {post.user_role === "coach" ? "Coach" : "Athlete"}
                    </span>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{new Date(post.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <p style={{ fontSize: 14, color: "var(--text-primary)", lineHeight: 1.7, marginBottom: 12 }}>{post.content}</p>
              {post.media_url && <img src={post.media_url} alt="" style={{ width: "100%", maxHeight: 300, objectFit: "cover", borderRadius: 10, marginBottom: 12 }} />}
              {post.hashtags && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>{post.hashtags.split(" ").filter(t => t).map((t, i) => <span key={i} style={{ fontSize: 12, color: "var(--blue)", cursor: "pointer" }}>{t.startsWith("#") ? t : `#${t}`}</span>)}</div>}
              <div style={{ display: "flex", gap: 16, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <button onClick={() => toggleLike(post)} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", fontSize: 13, color: post.isLiked ? "var(--red)" : "var(--text-muted)", fontWeight: post.isLiked ? 600 : 400 }}>
                  <Heart size={15} style={{ fill: post.isLiked ? "var(--red)" : "none", stroke: post.isLiked ? "var(--red)" : "currentColor" }} /> {post.likes}
                </button>
                <button style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--text-muted)" }}>
                  <MessageSquare size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden lg:flex" style={{ width: 260, flexDirection: "column", gap: 14, flexShrink: 0, position: "sticky", top: 20 }}>
        <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "18px 18px" }}>
          <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Community Stats</p>
          {[{ label: "Total Posts", value: posts.length, icon: MessageSquare }, { label: "Coach Posts", value: coachPosts.length, icon: Users }, { label: "Total Likes", value: posts.reduce((s, p) => s + p.likes, 0), icon: TrendingUp }].map(s => (
            <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <s.icon size={14} color="var(--blue)" />
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{s.label}</span>
              </div>
              <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 14, fontWeight: 700, color: "var(--blue)" }}>{s.value}</span>
            </div>
          ))}
        </div>
        {topTags.length > 0 && (
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 16, padding: "18px" }}>
            <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Trending Topics</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {topTags.map((tag, i) => (
                <div key={tag} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, color: "var(--blue)", cursor: "pointer" }}>{tag}</span>
                  <span style={{ fontSize: 10, color: "var(--text-muted)" }}>#{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showCompose && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28, width: "100%", maxWidth: 520, maxHeight: "90dvh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>Create Post</p>
              <button onClick={() => setShowCompose(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={20} /></button>
            </div>
            <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
              <img src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt="" style={{ width: 42, height: 42, borderRadius: "50%", backgroundColor: "var(--bg-surface)" }} />
              <div style={{ flex: 1 }}>
                <p style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 13, fontWeight: 700 }}>{user?.name || "Coach"}</p>
                <p style={{ fontSize: 11, color: "var(--blue)" }}>Fitness Coach</p>
              </div>
            </div>
            <textarea className="input-base" value={newContent} onChange={e => setNewContent(e.target.value)} placeholder="Share an insight, celebrate a win, or ask the community..." rows={5} style={{ resize: "none", marginBottom: 12, fontSize: 14 }} autoFocus />
            <div>
              <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Tags (e.g. #strength #nutrition)</label>
              <input className="input-base" value={newTags} onChange={e => setNewTags(e.target.value)} placeholder="#strength #nutrition" style={{ marginBottom: 16 }} />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowCompose(false)} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 13 }}>Cancel</button>
              <button onClick={publishPost} disabled={!newContent.trim()} style={{ flex: 2, padding: "11px", borderRadius: 10, background: newContent.trim() ? "var(--blue)" : "var(--bg-surface)", border: `1px solid ${newContent.trim() ? "var(--blue)" : "var(--border)"}`, color: newContent.trim() ? "#fff" : "var(--text-muted)", fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: 14, cursor: newContent.trim() ? "pointer" : "default" }}>Publish Post</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
