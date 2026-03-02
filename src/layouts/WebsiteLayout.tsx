import { Outlet, Link, useLocation } from "react-router-dom";
import { Menu, X, Activity, Instagram, Facebook, Twitter, Youtube, Sun, Moon } from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";

export function WebsiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  // Dynamic header BG based on theme
  const headerBg = isDark ? "rgba(10,10,11,0.88)" : "rgba(248,248,250,0.92)";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "var(--bg-primary)", color: "var(--text-primary)" }}>

      {/* ── Header ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        backgroundColor: headerBg,
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid var(--border)",
        transition: "background-color 0.2s",
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", height: 64 }}>
          {/* Logo */}
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <div style={{ backgroundColor: "var(--accent)", width: 30, height: 30, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Activity size={16} color="#0A0A0B" />
            </div>
            <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 18, fontWeight: 700, letterSpacing: "0.04em", color: "var(--text-primary)" }}>FITWAY HUB</span>
          </Link>

          {/* Desktop nav (lg screens only) */}
          <nav className="hidden lg:flex" style={{ alignItems: "center", gap: 6 }}>
            {navLinks.map((link) => (
              <Link key={link.path} to={link.path} style={{
                padding: "6px 14px", borderRadius: 8, fontSize: 14, fontWeight: 500,
                textDecoration: "none",
                color: location.pathname === link.path ? "var(--accent)" : "var(--text-secondary)",
                backgroundColor: location.pathname === link.path ? "var(--accent-dim)" : "transparent",
                transition: "all 0.15s",
              }}>
                {link.name}
              </Link>
            ))}
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{
                marginLeft: 4, width: 36, height: 36, borderRadius: 9,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "var(--bg-card)", border: "1px solid var(--border)",
                cursor: "pointer", color: "var(--text-secondary)",
                transition: "all 0.15s",
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link to="/auth/login" style={{
              marginLeft: 6, padding: "8px 20px", borderRadius: 9, fontSize: 14, fontWeight: 700,
              textDecoration: "none", backgroundColor: "var(--accent)", color: "#0A0A0B",
              fontFamily: "'Chakra Petch', sans-serif", letterSpacing: "0.02em",
              transition: "opacity 0.15s",
            }}>
              Get Started
            </Link>
          </nav>

          {/* Tablet/Mobile — hamburger button */}
          <div className="lg:hidden" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              onClick={toggleTheme}
              style={{
                width: 36, height: 36, borderRadius: 9,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "var(--bg-card)", border: "1px solid var(--border)",
                cursor: "pointer", color: "var(--text-secondary)",
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              style={{
                width: 40, height: 40, borderRadius: 10,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: menuOpen ? "var(--accent-dim)" : "var(--bg-card)",
                border: `1px solid ${menuOpen ? "var(--accent)" : "var(--border)"}`,
                cursor: "pointer", color: menuOpen ? "var(--accent)" : "var(--text-primary)",
                transition: "all 0.15s",
              }}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet dropdown menu */}
        {menuOpen && (
          <div style={{
            borderTop: "1px solid var(--border)",
            backgroundColor: "var(--bg-surface)",
            padding: "12px 16px 20px",
            display: "flex", flexDirection: "column", gap: 4,
            boxShadow: "0 8px 32px var(--shadow)",
          }}>
            {navLinks.map((link) => (
              <Link key={link.path} to={link.path}
                style={{
                  padding: "12px 16px", borderRadius: 10, fontSize: 15, fontWeight: 500,
                  textDecoration: "none",
                  color: location.pathname === link.path ? "var(--accent)" : "var(--text-primary)",
                  backgroundColor: location.pathname === link.path ? "var(--accent-dim)" : "transparent",
                  display: "flex", alignItems: "center", gap: 8,
                  transition: "all 0.15s",
                }}
                onClick={() => setMenuOpen(false)}
              >
                {link.name}
              </Link>
            ))}
            <div style={{ height: 1, backgroundColor: "var(--border)", margin: "8px 0" }} />
            <Link to="/auth/login"
              style={{
                padding: "13px 16px", borderRadius: 10, textAlign: "center",
                fontSize: 15, fontWeight: 700, textDecoration: "none",
                backgroundColor: "var(--accent)", color: "#0A0A0B",
                fontFamily: "'Chakra Petch', sans-serif", letterSpacing: "0.02em",
              }}
              onClick={() => setMenuOpen(false)}
            >
              Get Started →
            </Link>
          </div>
        )}
      </header>

      {/* ── Main ── */}
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer style={{ borderTop: "1px solid var(--border)", backgroundColor: "var(--bg-surface)", padding: "48px 24px 32px", transition: "background-color 0.2s" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40 }} className="footer-grid">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
              <div style={{ backgroundColor: "var(--accent)", width: 26, height: 26, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Activity size={14} color="#0A0A0B" />
              </div>
              <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: 16, fontWeight: 700 }}>FITWAY HUB</span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7, maxWidth: 260 }}>Egypt's #1 digital fitness ecosystem. Certified training, smart tools, and a community that pushes you forward.</p>
            <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
              {[Instagram, Facebook, Twitter, Youtube].map((Icon, i) => (
                <a key={i} href="#" style={{ color: "var(--text-muted)", transition: "color 0.15s" }}
                  onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent)")}
                  onMouseOut={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 16 }}>Product</p>
            {["Home", "About", "Contact"].map((l) => (
              <Link key={l} to={l === "Home" ? "/" : `/${l.toLowerCase()}`}
                style={{ display: "block", fontSize: 13, color: "var(--text-secondary)", textDecoration: "none", marginBottom: 10, transition: "color 0.15s" }}
                onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent)")}
                onMouseOut={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
              >{l}</Link>
            ))}
          </div>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 16 }}>Legal</p>
            {["Privacy Policy", "Terms of Service"].map((l) => (
              <a key={l} href="#" style={{ display: "block", fontSize: 13, color: "var(--text-secondary)", textDecoration: "none", marginBottom: 10 }}>{l}</a>
            ))}
          </div>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 16 }}>Get the App</p>
            {["App Store", "Google Play"].map((l) => (
              <a key={l} href="#" style={{ display: "block", fontSize: 13, color: "var(--text-secondary)", textDecoration: "none", marginBottom: 10 }}>{l}</a>
            ))}
          </div>
        </div>
        <div style={{ maxWidth: 1100, margin: "32px auto 0", paddingTop: 24, borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>© {new Date().getFullYear()} Fitway Hub. All rights reserved.</p>
          <button onClick={toggleTheme} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 8, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", fontSize: 12, color: "var(--text-muted)" }}>
            {isDark ? <Sun size={13} /> : <Moon size={13} />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </footer>
    </div>
  );
}
