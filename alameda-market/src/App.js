import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

/* ━━━ API KEY ━━━ */
const ANTHROPIC_API_KEY = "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";

/* ━━━ FALLBACK DATA (Redfin, Zillow, Bankrate — Feb 2026) ━━━ */
const FALLBACK = {
  overview: {
    medianPrice: 1166181, priceChange: -2.5, dom: 14, domChange: -4,
    activeListings: 89, pricePerSqft: 601, sqftChange: -5.9,
    saleToList: 101.2, offersPerHome: 2, soldLastMonth: 99, soldChange: 191,
    monthsSupply: 2.2, priceReductions: 18, updated: "February 2026", source: "Zillow, Redfin"
  },
  mortgage: {
    rate30: 5.99, rate15: 5.37, rateCA30: 6.21,
    conformingLimit: 1249125, avgRent: 2999, rentChange: 3.5,
    updated: "February 2026", source: "Bankrate, CBS News"
  },
  neighborhoods: {
    neighborhoods: [
      { name: "Gold Coast", median: 1520000, change: 0.5, dom: 9 },
      { name: "Bay Farm Island", median: 1350000, change: -1.8, dom: 11 },
      { name: "East End", median: 1280000, change: -3.2, dom: 13 },
      { name: "South Shore", median: 1180000, change: -1.5, dom: 14 },
      { name: "West End", median: 1100000, change: -2.1, dom: 16 },
      { name: "Central Alameda", median: 950000, change: -5.9, dom: 20 }
    ],
    updated: "February 2026"
  },
  trends: {
    prices: [
      { m: "Mar", p: 1195000 }, { m: "Apr", p: 1210000 }, { m: "May", p: 1230000 },
      { m: "Jun", p: 1245000 }, { m: "Jul", p: 1220000 }, { m: "Aug", p: 1200000 },
      { m: "Sep", p: 1180000 }, { m: "Oct", p: 1170000 }, { m: "Nov", p: 1100000 },
      { m: "Dec", p: 1068000 }, { m: "Jan", p: 1150000 }, { m: "Feb", p: 1166000 }
    ],
    inventory: [
      { m: "Mar", v: 82 }, { m: "Apr", v: 95 }, { m: "May", v: 108 },
      { m: "Jun", v: 112 }, { m: "Jul", v: 105 }, { m: "Aug", v: 98 },
      { m: "Sep", v: 91 }, { m: "Oct", v: 88 }, { m: "Nov", v: 85 },
      { m: "Dec", v: 89 }, { m: "Jan", v: 92 }, { m: "Feb", v: 89 }
    ],
    dom: [
      { m: "Mar", v: 16 }, { m: "Apr", v: 15 }, { m: "May", v: 14 },
      { m: "Jun", v: 13 }, { m: "Jul", v: 15 }, { m: "Aug", v: 17 },
      { m: "Sep", v: 19 }, { m: "Oct", v: 20 }, { m: "Nov", v: 20 },
      { m: "Dec", v: 22 }, { m: "Jan", v: 18 }, { m: "Feb", v: 14 }
    ],
    updated: "February 2026"
  }
};

/* ━━━ AI FETCH ━━━ */
const PROMPTS = {
  overview: `Search for the latest Alameda CA city housing market data. Return ONLY valid JSON: {"medianPrice":1170000,"priceChange":-2.5,"dom":14,"domChange":-4,"activeListings":89,"pricePerSqft":601,"sqftChange":-5.9,"saleToList":101.2,"offersPerHome":2,"soldLastMonth":99,"soldChange":191,"monthsSupply":2.2,"priceReductions":18,"updated":"February 2026","source":"Redfin, Zillow"}`,
  mortgage: `Search for current US mortgage rates today and Alameda County 2026 loan limits and Alameda CA average rent. Return ONLY valid JSON: {"rate30":5.99,"rate15":5.37,"rateCA30":6.21,"conformingLimit":1249125,"avgRent":2999,"rentChange":3.5,"updated":"February 2026","source":"Bankrate"}`,
  neighborhoods: `Search for Alameda CA neighborhood median home prices. Return ONLY valid JSON: {"neighborhoods":[{"name":"Gold Coast","median":1520000,"change":0.5,"dom":9},{"name":"Bay Farm Island","median":1350000,"change":-1.8,"dom":11},{"name":"East End","median":1280000,"change":-3.2,"dom":13},{"name":"South Shore","median":1180000,"change":-1.5,"dom":14},{"name":"West End","median":1100000,"change":-2.1,"dom":16},{"name":"Central Alameda","median":950000,"change":-5.9,"dom":20}],"updated":"February 2026"}`,
  trends: `Search for Alameda CA housing 12-month price trends. Return ONLY valid JSON: {"prices":[{"m":"Mar","p":1195000},{"m":"Apr","p":1210000},{"m":"May","p":1230000},{"m":"Jun","p":1245000},{"m":"Jul","p":1220000},{"m":"Aug","p":1200000},{"m":"Sep","p":1180000},{"m":"Oct","p":1170000},{"m":"Nov","p":1100000},{"m":"Dec","p":1068000},{"m":"Jan","p":1150000},{"m":"Feb","p":1166000}],"inventory":[{"m":"Mar","v":82},{"m":"Apr","v":95},{"m":"May","v":108},{"m":"Jun","v":112},{"m":"Jul","v":105},{"m":"Aug","v":98},{"m":"Sep","v":91},{"m":"Oct","v":88},{"m":"Nov","v":85},{"m":"Dec","v":89},{"m":"Jan","v":92},{"m":"Feb","v":89}],"dom":[{"m":"Mar","v":16},{"m":"Apr","v":15},{"m":"May","v":14},{"m":"Jun","v":13},{"m":"Jul","v":15},{"m":"Aug","v":17},{"m":"Sep","v":19},{"m":"Oct","v":20},{"m":"Nov","v":20},{"m":"Dec","v":22},{"m":"Jan","v":18},{"m":"Feb","v":14}],"updated":"February 2026"}`
};

async function fetchAI(key) {
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514", max_tokens: 1000,
        messages: [{ role: "user", content: PROMPTS[key] }],
        tools: [{ type: "web_search_20250305", name: "web_search" }]
      })
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const txt = d.content.filter(b => b.type === "text").map(b => b.text).join("\n");
    return { data: JSON.parse(txt.replace(/```json|```/g, "").trim()), live: true };
  } catch (e) {
    return { data: FALLBACK[key], live: false };
  }
}

/* ━━━ EMAIL ━━━ */
const FORMSPREE_ID = "mwvnvbol";

async function sendLeadNotification(data) {
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone || "Not provided",
    intent: data.intent || "Not specified",
    source: "Alameda Market Report",
    _subject: `New Lead: ${data.name} — ${data.intent || "Interested"}`,
    _cc: "andrewrusca@gmail.com",
    _replyto: data.email
  };

  if (FORMSPREE_ID !== "YOUR_FORMSPREE_ID") {
    const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) return true;
  }

  const subject = encodeURIComponent(`New Lead from Alameda Market Report: ${data.name}`);
  const body = encodeURIComponent(
    `New lead from Alameda Market Report\n\n` +
    `Name: ${data.name}\n` +
    `Email: ${data.email}\n` +
    `Phone: ${data.phone || "Not provided"}\n` +
    `Intent: ${data.intent || "Not specified"}\n` +
    `Submitted: ${new Date().toLocaleString()}`
  );
  window.open(`mailto:lee.raymond61@gmail.com,andrewrusca@gmail.com?subject=${subject}&body=${body}`, "_blank");
  return true;
}

/* ━━━ UTILS ━━━ */
const fmt = v => v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v}`;
const calcPmt = (price, dp, rate, yr) => {
  const l = price * (1 - dp / 100), r = rate / 100 / 12, n = yr * 12;
  return Math.round((l * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
};

/* ━━━ Reveal ━━━ */
function Reveal({ children, delay = 0, style = {} }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVis(true); obs.disconnect(); }
    }, { threshold: 0.08 });
    obs.observe(el); return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} style={{
      ...style, opacity: vis ? 1 : 0,
      transform: vis ? "translateY(0)" : "translateY(32px)",
      transition: `opacity 0.8s cubic-bezier(0.25,0.46,0.45,0.94) ${delay}s, transform 0.8s cubic-bezier(0.25,0.46,0.45,0.94) ${delay}s`
    }}>{children}</div>
  );
}

function StatBlock({ label, value, sub, subColor = "#86868b" }) {
  return (
    <div style={{ padding: "0 0 36px" }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "#86868b", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 38, fontWeight: 700, color: "#1d1d1f", letterSpacing: "-0.03em", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 14, color: subColor, marginTop: 10, fontWeight: 500 }}>{sub}</div>}
    </div>
  );
}

function SectionHead({ eyebrow, title, sub }) {
  return (
    <div style={{ marginBottom: 52 }}>
      {eyebrow && <div style={{ fontSize: 13, fontWeight: 600, color: "#6e6e73", letterSpacing: 0.4, marginBottom: 10 }}>{eyebrow}</div>}
      <h2 style={{ fontSize: "clamp(28px, 4.5vw, 44px)", fontWeight: 700, color: "#1d1d1f", lineHeight: 1.07, letterSpacing: "-0.028em", margin: 0 }}>{title}</h2>
      {sub && <p style={{ fontSize: 17, color: "#86868b", lineHeight: 1.5, marginTop: 14, maxWidth: 520, fontWeight: 400 }}>{sub}</p>}
    </div>
  );
}

/* ━━━ LEAD MODAL ━━━ */
function LeadModal({ open, onClose }) {
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", intent: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!formData.name || !formData.email) {
      setError(true);
      setTimeout(() => setError(false), 2000);
      return;
    }
    setSending(true);
    try {
      await sendLeadNotification(formData);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setFormData({ name: "", email: "", phone: "", intent: "" });
        onClose();
      }, 2500);
    } catch (e) {
      console.error("Lead submission error:", e);
    }
    setSending(false);
  };

  if (submitted) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(20px) saturate(180%)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.25s ease" }}>
        <div style={{ background: "#fff", borderRadius: 20, padding: "52px 40px", maxWidth: 400, width: "92%", boxShadow: "0 24px 80px rgba(0,0,0,0.18)", textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#f0fdf4", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontSize: 28 }}>✓</div>
          <h3 style={{ fontSize: 24, fontWeight: 700, color: "#1d1d1f", margin: "0 0 8px", letterSpacing: "-0.02em" }}>You're all set.</h3>
          <p style={{ fontSize: 15, color: "#86868b", margin: 0, lineHeight: 1.5 }}>Your personalized report is on its way.</p>
        </div>
      </div>
    );
  }

  const fields = [
    { key: "name", placeholder: "Full name", required: true },
    { key: "email", placeholder: "Email", required: true },
    { key: "phone", placeholder: "Phone (optional)", required: false }
  ];

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(20px) saturate(180%)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.25s ease" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 20, padding: "44px 40px", maxWidth: 400, width: "92%", boxShadow: "0 24px 80px rgba(0,0,0,0.18)" }}>
        <h3 style={{ fontSize: 26, fontWeight: 700, color: "#1d1d1f", margin: "0 0 6px", letterSpacing: "-0.02em" }}>Get your report.</h3>
        <p style={{ fontSize: 15, color: "#86868b", margin: "0 0 28px", lineHeight: 1.5 }}>A personalized Alameda market analysis, delivered free to your inbox.</p>

        {fields.map((f, i) => (
          <input key={i} placeholder={f.placeholder} value={formData[f.key]}
            onChange={e => setFormData(d => ({ ...d, [f.key]: e.target.value }))}
            style={{
              width: "100%", padding: "14px 0", marginBottom: 4,
              background: "transparent", border: "none",
              borderBottom: `1px solid ${error && f.required && !formData[f.key] ? "#ff3b30" : "#d2d2d7"}`,
              color: "#1d1d1f", fontSize: 17, outline: "none", fontFamily: "inherit",
              boxSizing: "border-box", transition: "border-color 0.2s"
            }}
            onFocus={e => e.target.style.borderBottomColor = "#0071e3"}
            onBlur={e => e.target.style.borderBottomColor = (error && f.required && !formData[f.key]) ? "#ff3b30" : "#d2d2d7"}
          />
        ))}
        {error && <div style={{ fontSize: 13, color: "#ff3b30", marginTop: 4, fontWeight: 500 }}>Please enter your name and email.</div>}

        <div style={{ height: 8 }} />
        <select value={formData.intent} onChange={e => setFormData(d => ({ ...d, intent: e.target.value }))}
          style={{ width: "100%", padding: "14px 0", marginBottom: 28, background: "transparent", border: "none", borderBottom: "1px solid #d2d2d7", color: formData.intent ? "#1d1d1f" : "#86868b", fontSize: 17, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}>
          <option value="">I'm looking to…</option>
          <option value="Buy a home">Buy a home</option>
          <option value="Sell my home">Sell my home</option>
          <option value="Buy and sell">Buy and sell</option>
          <option value="Just researching">Just researching</option>
        </select>

        <button onClick={handleSubmit} disabled={sending}
          style={{
            width: "100%", padding: "16px",
            background: sending ? "#86868b" : "#0071e3",
            border: "none", borderRadius: 12, color: "#fff", fontSize: 17,
            fontWeight: 600, cursor: sending ? "default" : "pointer",
            fontFamily: "inherit", transition: "background 0.2s"
          }}>
          {sending ? "Sending…" : "Send My Free Report"}
        </button>
        <p style={{ fontSize: 12, color: "#86868b", margin: "14px 0 0", textAlign: "center" }}>No spam. Unsubscribe anytime.</p>
      </div>
    </div>
  );
}

const TIP = { background: "#fff", border: "1px solid #e8e8ed", borderRadius: 12, padding: "10px 14px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)", fontSize: 13 };
const NB_C = ["#1d1d1f", "#0071e3", "#6e6e73", "#bf4800", "#2d6b22", "#86468a"];
const P = "max(24px, calc((100% - 940px) / 2))";

/* ━━━ MAIN APP ━━━ */
export default function App() {
  const [modal, setModal] = useState(false);
  const [ov, setOv] = useState(FALLBACK.overview);
  const [mt, setMt] = useState(FALLBACK.mortgage);
  const [nb, setNb] = useState(FALLBACK.neighborhoods);
  const [tr, setTr] = useState(FALLBACK.trends);
  const [live, setLive] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    let ok = true;
    (async () => {
      const [o, m, n, t] = await Promise.all([
        fetchAI("overview"), fetchAI("mortgage"),
        fetchAI("neighborhoods"), fetchAI("trends")
      ]);
      if (!ok) return;
      setOv(o.data); setMt(m.data); setNb(n.data); setTr(t.data);
      setLive(o.live || m.live || n.live || t.live);
      setFetching(false);
    })();
    return () => { ok = false; };
  }, []);

  const mo = calcPmt(ov.medianPrice, 20, mt.rate30, 30);
  const loan = Math.round(ov.medianPrice * 0.8);
  const down = Math.round(ov.medianPrice * 0.2);

  return (
    <div style={{ background: "#fff", fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif", color: "#1d1d1f", overflowX: "hidden" }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes pDot { 0%,100% { opacity:.4 } 50% { opacity:1 } }
        ::selection { background:#0071e3; color:#fff }
        * { -webkit-font-smoothing:antialiased }
      `}</style>

      {/* NAV */}
      <nav style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(255,255,255,0.72)", backdropFilter: "saturate(180%) blur(20px)", borderBottom: "0.5px solid rgba(0,0,0,0.09)", padding: `0 ${P}`, height: 48, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 26, height: 26, borderRadius: 6, background: "#1d1d1f", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700 }}>A</div>
          <span style={{ fontSize: 14, fontWeight: 600, color: "#1d1d1f" }}>Alameda Market Report</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 20, background: fetching ? "#f5f5f7" : live ? "rgba(45,180,100,0.08)" : "#f5f5f7", fontSize: 11, fontWeight: 600, color: fetching ? "#86868b" : live ? "#2d6b22" : "#86868b" }}>
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: fetching ? "#86868b" : live ? "#30a14e" : "#86868b", animation: fetching ? "pDot 1s infinite" : "none" }} />
            {fetching ? "Updating…" : live ? "Live" : "Feb 2026"}
          </div>
          <button onClick={() => setModal(true)} style={{ padding: "6px 14px", background: "#0071e3", border: "none", borderRadius: 18, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Free Report</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ padding: `96px ${P} 72px`, textAlign: "center" }}>
        <Reveal><div style={{ fontSize: 13, fontWeight: 600, color: "#6e6e73", letterSpacing: 0.3, marginBottom: 14 }}>{ov.updated} · {ov.source}</div></Reveal>
        <Reveal delay={0.08}><h1 style={{ fontSize: "clamp(40px, 7vw, 66px)", fontWeight: 700, color: "#1d1d1f", lineHeight: 1.04, letterSpacing: "-0.04em", margin: "0 auto 16px", maxWidth: 680 }}>Alameda, California.</h1></Reveal>
        <Reveal delay={0.16}><p style={{ fontSize: "clamp(16px, 2.2vw, 19px)", color: "#6e6e73", lineHeight: 1.5, maxWidth: 460, margin: "0 auto" }}>Your complete guide to the local housing market. Live data. Real insights. Zero fluff.</p></Reveal>
      </section>

      {/* METRICS */}
      <section style={{ padding: `0 ${P} 72px` }}>
        <Reveal>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", borderTop: "1px solid #d2d2d7", paddingTop: 40, gap: "0 40px" }}>
            <StatBlock label="Median home price" value={fmt(ov.medianPrice)} sub={`${ov.priceChange > 0 ? "+" : ""}${ov.priceChange}% year over year`} subColor={ov.priceChange > 0 ? "#2d6b22" : "#bf4800"} />
            <StatBlock label="Days on market" value={`${ov.dom}`} sub={`${ov.domChange > 0 ? "+" : ""}${ov.domChange} days vs last year`} subColor={ov.domChange < 0 ? "#2d6b22" : "#bf4800"} />
            <StatBlock label="Active listings" value={`${ov.activeListings}`} sub={`${ov.monthsSupply} months of supply`} />
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", borderTop: "1px solid #e8e8ed", paddingTop: 36, gap: "0 40px" }}>
            <StatBlock label="Price per sqft" value={`$${ov.pricePerSqft}`} sub={`${ov.sqftChange > 0 ? "+" : ""}${ov.sqftChange}% year over year`} subColor={ov.sqftChange > 0 ? "#2d6b22" : "#bf4800"} />
            <StatBlock label="Sale-to-list ratio" value={`${ov.saleToList}%`} sub={`Avg ${ov.offersPerHome} offers per home`} subColor="#2d6b22" />
            <StatBlock label="Homes sold" value={`${ov.soldLastMonth}`} sub={`${ov.soldChange > 0 ? "+" : ""}${ov.soldChange}% vs last year`} subColor={ov.soldChange > 0 ? "#2d6b22" : "#bf4800"} />
          </div>
        </Reveal>
      </section>

      <div style={{ height: 0.5, background: "#d2d2d7", margin: `0 ${P}` }} />

      {/* PRICE TREND */}
      <section style={{ padding: `80px ${P}` }}>
        <Reveal><SectionHead eyebrow="Price Trends" title="Tracking every movement." sub="Twelve months of median sale prices in Alameda." /></Reveal>
        <Reveal delay={0.12}>
          <div style={{ background: "#f5f5f7", borderRadius: 20, padding: "36px 28px 20px" }}>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={tr.prices}>
                <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0071e3" stopOpacity={0.12} /><stop offset="100%" stopColor="#0071e3" stopOpacity={0} /></linearGradient></defs>
                <XAxis dataKey="m" tick={{ fill: "#86868b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#86868b", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1e6).toFixed(1)}M`} domain={["dataMin - 50000", "dataMax + 50000"]} />
                <Tooltip contentStyle={TIP} labelStyle={{ color: "#86868b" }} formatter={v => [fmt(v), "Median"]} />
                <Area type="monotone" dataKey="p" stroke="#0071e3" strokeWidth={2.5} fill="url(#pg)" dot={false} activeDot={{ r: 5, fill: "#0071e3", stroke: "#fff", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Reveal>
      </section>

      {/* INVENTORY + DOM */}
      <section style={{ padding: `0 ${P} 80px` }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <Reveal>
            <div style={{ background: "#f5f5f7", borderRadius: 20, padding: "28px 24px 16px" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1d1d1f", marginBottom: 20 }}>Inventory</div>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={tr.inventory}>
                  <XAxis dataKey="m" tick={{ fill: "#86868b", fontSize: 10 }} axisLine={false} tickLine={false} interval={1} />
                  <YAxis tick={{ fill: "#86868b", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TIP} formatter={v => [v, "Listings"]} />
                  <Bar dataKey="v" fill="#0071e3" radius={[3, 3, 0, 0]} opacity={0.7} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div style={{ background: "#f5f5f7", borderRadius: 20, padding: "28px 24px 16px" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1d1d1f", marginBottom: 20 }}>Days on Market</div>
              <ResponsiveContainer width="100%" height={190}>
                <LineChart data={tr.dom}>
                  <XAxis dataKey="m" tick={{ fill: "#86868b", fontSize: 10 }} axisLine={false} tickLine={false} interval={1} />
                  <YAxis tick={{ fill: "#86868b", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, "dataMax + 5"]} />
                  <Tooltip contentStyle={TIP} formatter={v => [`${v} days`, "DOM"]} />
                  <Line type="monotone" dataKey="v" stroke="#1d1d1f" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#1d1d1f", stroke: "#fff", strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Reveal>
        </div>
      </section>

      <div style={{ height: 0.5, background: "#d2d2d7", margin: `0 ${P}` }} />

      {/* NEIGHBORHOODS */}
      <section style={{ padding: `80px ${P}` }}>
        <Reveal><SectionHead eyebrow="Neighborhoods" title="Every block tells a story." sub="Compare median prices and pace across Alameda's neighborhoods." /></Reveal>
        {nb.neighborhoods.map((n, i) => (
          <Reveal key={i} delay={i * 0.05}>
            <div style={{ display: "grid", gridTemplateColumns: "200px 1fr 100px 72px", alignItems: "center", padding: "20px 4px", borderBottom: "0.5px solid #e8e8ed", transition: "background 0.25s", cursor: "default" }}
              onMouseEnter={e => e.currentTarget.style.background = "#fafafa"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 3, height: 28, borderRadius: 2, background: NB_C[i] }} />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#1d1d1f" }}>{n.name}</div>
                  <div style={{ fontSize: 12, color: "#86868b" }}>{n.dom} days avg</div>
                </div>
              </div>
              <div style={{ padding: "0 28px" }}>
                <div style={{ height: 3, borderRadius: 2, background: "#e8e8ed", overflow: "hidden" }}>
                  <div style={{ height: "100%", borderRadius: 2, width: `${(n.median / 1600000) * 100}%`, background: NB_C[i], transition: "width 1s cubic-bezier(0.25,0.46,0.45,0.94)" }} />
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "#1d1d1f", textAlign: "right" }}>{fmt(n.median)}</div>
              <div style={{ fontSize: 14, fontWeight: 600, textAlign: "right", color: n.change > 0 ? "#2d6b22" : "#bf4800" }}>{n.change > 0 ? "+" : ""}{n.change}%</div>
            </div>
          </Reveal>
        ))}
      </section>

      <div style={{ height: 0.5, background: "#d2d2d7", margin: `0 ${P}` }} />

      {/* MORTGAGE */}
      <section style={{ padding: `80px ${P}` }}>
        <Reveal><SectionHead eyebrow="Financing" title="Know your numbers." sub="Current mortgage rates and what they mean for buying in Alameda." /></Reveal>
        <Reveal delay={0.1}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 48 }}>
            {[
              { l: "30-Yr Fixed", v: `${mt.rate30}%`, s: "National avg" },
              { l: "15-Yr Fixed", v: `${mt.rate15}%`, s: "National avg" },
              { l: "CA 30-Yr", v: `${mt.rateCA30}%`, s: "California avg" },
              { l: "Loan Limit", v: fmt(mt.conformingLimit), s: "Alameda County" },
            ].map((r, i) => (
              <div key={i} style={{ background: "#f5f5f7", borderRadius: 16, padding: "26px 22px" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#86868b", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>{r.l}</div>
                <div style={{ fontSize: 30, fontWeight: 700, color: "#1d1d1f", letterSpacing: "-0.02em" }}>{r.v}</div>
                <div style={{ fontSize: 12, color: "#86868b", marginTop: 6 }}>{r.s}</div>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.18}>
          <div style={{ background: "#f5f5f7", borderRadius: 24, padding: "52px 40px", textAlign: "center", marginBottom: 48 }}>
            <div style={{ fontSize: 14, color: "#86868b", fontWeight: 500, marginBottom: 6 }}>Monthly payment at median price · 20% down · {mt.rate30}% · 30yr fixed</div>
            <div style={{ fontSize: "clamp(42px, 7vw, 64px)", fontWeight: 700, color: "#1d1d1f", letterSpacing: "-0.04em", lineHeight: 1 }}>
              ${mo.toLocaleString()}<span style={{ fontSize: "0.33em", color: "#86868b", fontWeight: 400, verticalAlign: "super", marginLeft: 3 }}>/mo</span>
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 56, marginTop: 36 }}>
              {[
                { l: "Down payment", v: fmt(down) },
                { l: "Loan amount", v: fmt(loan) },
                { l: "Total interest", v: fmt(mo * 360 - loan) },
              ].map((d, i) => (
                <div key={i}>
                  <div style={{ fontSize: 12, color: "#86868b", marginBottom: 4 }}>{d.l}</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: "#1d1d1f" }}>{d.v}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.22}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ background: "#f5f5f7", borderRadius: 20, padding: "36px 28px", textAlign: "center" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#86868b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Buy</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: "#1d1d1f", letterSpacing: "-0.02em" }}>${mo.toLocaleString()}</div>
              <div style={{ fontSize: 13, color: "#86868b", marginTop: 8 }}>Monthly P&I at median</div>
              <div style={{ fontSize: 13, color: "#2d6b22", marginTop: 14, fontWeight: 500 }}>Building equity →</div>
            </div>
            <div style={{ background: "#f5f5f7", borderRadius: 20, padding: "36px 28px", textAlign: "center" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#86868b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Rent</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: "#1d1d1f", letterSpacing: "-0.02em" }}>${mt.avgRent.toLocaleString()}</div>
              <div style={{ fontSize: 13, color: "#86868b", marginTop: 8 }}>Average apartment</div>
              <div style={{ fontSize: 13, color: "#bf4800", marginTop: 14, fontWeight: 500 }}>+{mt.rentChange}% year over year</div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section style={{ padding: `100px ${P}`, textAlign: "center", background: "#f5f5f7" }}>
        <Reveal><h2 style={{ fontSize: "clamp(28px, 4.5vw, 44px)", fontWeight: 700, color: "#1d1d1f", lineHeight: 1.08, letterSpacing: "-0.028em", margin: "0 0 14px" }}>What's your home worth?</h2></Reveal>
        <Reveal delay={0.08}><p style={{ fontSize: 17, color: "#86868b", maxWidth: 440, margin: "0 auto 36px", lineHeight: 1.5 }}>Get a personalized valuation and full market analysis for your Alameda property. Free — no strings.</p></Reveal>
        <Reveal delay={0.16}>
          <button onClick={() => setModal(true)} style={{ padding: "16px 34px", background: "#0071e3", border: "none", borderRadius: 28, color: "#fff", fontSize: 17, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "transform 0.2s, background 0.2s" }}
            onMouseEnter={e => { e.target.style.background = "#0077ed"; e.target.style.transform = "scale(1.04)"; }}
            onMouseLeave={e => { e.target.style.background = "#0071e3"; e.target.style.transform = "scale(1)"; }}>Get My Free Report</button>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: `20px ${P}`, borderTop: "0.5px solid #d2d2d7" }}>
        <p style={{ fontSize: 11, color: "#86868b", lineHeight: 1.7, margin: 0 }}>Data sourced from Zillow, Redfin, Bankrate, and public records. {live ? "Live data via AI-powered web search." : "Using February 2026 cached data."} For informational purposes only — not financial or real estate advice.</p>
      </footer>

      <LeadModal open={modal} onClose={() => setModal(false)} />
    </div>
  );
}