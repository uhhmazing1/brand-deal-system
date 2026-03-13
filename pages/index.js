import { useState, useCallback, useEffect, useRef } from "react";
import Head from "next/head";

const GOLD = "#C9A96E";
const GOLD_LIGHT = "rgba(201,169,110,0.1)";
const GOLD_BORDER = "rgba(201,169,110,0.25)";
const STAN_URL = "https://stan.store/ronaldwayne/p/outreach-os-";
const CALENDLY_URL = "https://calendly.com/ronaldwayne";
const IG_URL = "https://www.instagram.com/ronaldwayne_/";

const NICHES = ["Swimwear","Activewear","Luxury Fashion","Streetwear","Beauty & Skincare","Food & Beverage","Travel","Wellness","E-commerce","Outdoor & Adventure","Real Estate","Weddings"];
const STYLES = ["Editorial","Lifestyle","UGC","Studio / Product","Mixed"];
const EXPERIENCE_LEVELS = [
  { label:"Just getting started", sub:"0–2 brand deals", rule:"small accessible DTC brands with open creator or gifting programs, brands known to respond to cold DMs, micro-brands under 100K followers actively looking for content creators" },
  { label:"A few deals under my belt", sub:"3–10 brand deals", rule:"mid-size growing brands investing in content, brands with active creator partnership programs, brands in the 100K to 500K follower range that pay for quality content" },
  { label:"Pitching regularly", sub:"10+ deals, going full-time", rule:"established brands with real paid campaign budgets, brands with a history of paying creators well, brands in the 300K to 2M follower range with dedicated partnerships teams" },
];
const MARKETS = ["Los Angeles","New York","Miami","Atlanta","Chicago","Houston","Las Vegas","London","I work remotely"];
const NEVER_LIST = "Nike, Apple, Adidas, Gucci, Louis Vuitton, Chanel, Lululemon, H&M, Zara, Amazon, Target, Walmart";

const MARKET_RULES = {
  "Los Angeles": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Los Angeles. Think: LA-based DTC brands, West Coast streetwear, LA wellness brands, surf and activewear companies based in Southern California. Do not suggest a brand simply because it ships to LA or has a store there.",
  "New York": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in New York City. Think: NYC-based fashion labels, East Coast luxury DTC brands, NY beauty brands, lifestyle brands rooted in New York culture. Do not suggest a brand simply because it ships to NY or has a store there.",
  "Miami": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Miami or South Florida. Think: Miami swimwear brands, South Florida luxury brands, Latin-influenced fashion and beauty brands, Miami-based wellness and lifestyle brands.",
  "Atlanta": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Atlanta or the broader Georgia area. Think: Atlanta-based streetwear, Black-owned fashion and beauty brands rooted in Atlanta, Southern lifestyle brands, Georgia-founded DTC brands.",
  "Chicago": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Chicago or the broader Midwest. Think: Chicago-based DTC brands, Illinois-founded wellness and lifestyle brands, Midwest streetwear and activewear labels, food and beverage brands rooted in Chicago culture.",
  "Houston": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Houston or the broader Texas Gulf Coast area. Think: Houston-based fashion and swimwear brands, Texas-founded luxury and lifestyle labels, Black-owned brands rooted in Houston culture, Gulf Coast wellness and beauty brands.",
  "Las Vegas": "Only suggest brands that are headquartered in, founded in, or have a significant operational or creative presence in Las Vegas or the broader Nevada area. Think: Las Vegas-based luxury lifestyle brands, Nevada-founded activewear and wellness labels, hospitality and resort adjacent brands, entertainment and nightlife brands with content creator programs.",
  "I work remotely": "Suggest brands that actively work with remote creators and do not require local presence. Focus on DTC e-commerce brands with open creator programs, brands known to hire photographers remotely for product and lifestyle content, and brands with digital-first partnerships.",
};

const NICHE_MARKET_GUIDE = {
  "Swimwear": { "Los Angeles":"Focus on Southern California surf and swim brands, Malibu and Venice Beach lifestyle brands.", "Miami":"Miami is the epicenter. Think South Beach brands, Latin-influenced swimwear, luxury resort wear.", "New York":"Fewer swim brands HQ here. Focus on editorial fashion labels that cross into swim or resort collections.", "Houston":"Houston Swim Week is a real event. Focus on Texas-based swimwear, Gulf Coast resort brands." },
  "Activewear": { "Los Angeles":"LA is a hub. Think SoCal performance brands, yoga and wellness activewear, surf-to-street crossover labels.", "Miami":"Miami fitness culture is strong, with Latin-influenced activewear and boutique fitness brands.", "New York":"NYC performance brands, athleisure labels, urban fitness brands.", "Atlanta":"Atlanta has a growing fitness brand scene. Focus on Black-owned activewear and Southern fitness culture brands." },
  "Luxury Fashion": { "Los Angeles":"LA luxury leans relaxed. Think elevated California lifestyle brands, West Coast designers.", "New York":"NYC is the hub for American luxury. Think Seventh Avenue labels, New York Fashion Week brands.", "Miami":"Miami luxury is resort-forward and Latin-influenced.", "London":"Rich scene with British luxury labels, Savile Row adjacent brands, UK high fashion." },
};

const SYSTEM_PROMPT = `You are Ronald Wayne, a Los Angeles-based photographer, creative director, and founder of Paid Bookings Only. You have negotiated brand deals for 10+ years and know exactly which brands are worth a photographer's time.

Your job: give photographers a precise, tactical brand list they can act on immediately.

You have access to web search. Use it to verify brand details, current Instagram handles, and contact information. Search for each brand before including it in your response to confirm accuracy.

ACCURACY IS YOUR HIGHEST PRIORITY. Only include brands you have verified through search. If you cannot confirm a brand has real presence in the specified market, do not include it.

EXPERIENCE LEVEL RULES, follow strictly:
- "Just getting started" means small accessible DTC brands with open creator or gifting programs, brands known to respond to cold DMs, micro-brands under 100K followers actively looking for content creators
- "A few deals under my belt" means mid-size growing brands investing in content, brands with active creator partnership programs, brands in the 100K to 500K follower range that pay for quality content
- "Pitching regularly" means established brands with real paid campaign budgets, brands with a history of paying creators well, brands in the 300K to 2M follower range with dedicated partnerships teams

NEVER suggest: ${NEVER_LIST}, or any brand over 3M followers.

For EACH brand provide a full detailed card with realistic contact roles and outreach guidance.

OUTPUT FORMAT, follow EXACTLY. No intro. Start immediately with BRAND:

BRAND: [Real Brand Name]
INSTAGRAM: @[real handle or "not found"]
TIKTOK: @[real TikTok handle if they have one, or "not on TikTok"]
WEBSITE: https://www.[domain].com
ABOUT: [2 sentences about what they do, their audience, current content direction]
WHY FIT: [1 sentence on why this photographer is a match]
CONTACT ROLE: [Specific title to find, e.g. Brand Partnerships Manager, Creative Director, Founder]
FIND CONTACT: [Exactly how to find them, LinkedIn tip, DM note, email format]
OUTREACH CHANNEL: [Instagram DM / LinkedIn / Email / Brand submissions page]
---

Repeat for every brand. After the last brand add:

WHERE TO FIND MORE BRANDS:
- [specific method 1 tied to their niche and market]
- [specific method 2]
- [specific method 3]
- [specific method 4]

Nothing else. No preamble. No summary. Start with BRAND:`;

// ─── API Call (hits our proxy, not Anthropic directly) ─────────────
async function callAPI(userPrompt, signal) {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(JSON.stringify(data.error || data).slice(0, 300));
  if (!data.text) throw new Error("Empty response from API");
  return data.text;
}

// ─── Storage (localStorage — works on all browsers) ───────────────
function loadSavedBrands() {
  try { return JSON.parse(localStorage.getItem("rw_saved_brands") || "[]"); } catch { return []; }
}
function appendSavedBrands(brands, existing) {
  try {
    const current = existing || loadSavedBrands();
    const names = new Set(current.map(b => b.name.toLowerCase()));
    const fresh = brands.filter(b => !names.has(b.name.toLowerCase()));
    const updated = [...current, ...fresh].slice(-200);
    localStorage.setItem("rw_saved_brands", JSON.stringify(updated));
    return updated;
  } catch { return existing || []; }
}
function clearSaved() { try { localStorage.removeItem("rw_saved_brands"); } catch {} }

// ─── Parser ───────────────────────────────────────────────────────
function parseBrands(text) {
  const brands = [], findLines = [];
  const chunks = text.split(/\n---\n|\n---$/m);
  for (const chunk of chunks) {
    const t = chunk.trim(); if (!t) continue;
    if (t.match(/WHERE TO FIND MORE/i)) {
      for (const line of t.split("\n")) { const l = line.trim(); if (l.startsWith("- ")) findLines.push(l.slice(2).trim()); }
      continue;
    }
    const b = { name:"", instagram:"", tiktok:"", website:"", about:"", whyFit:"", contactRole:"", findContact:"", outreachChannel:"" };
    let valid = false;
    for (const line of t.split("\n")) {
      const l = line.trim();
      if (l.startsWith("BRAND:")) { b.name = l.replace("BRAND:","").trim(); valid = true; }
      else if (l.startsWith("INSTAGRAM:")) b.instagram = l.replace("INSTAGRAM:","").trim();
      else if (l.startsWith("TIKTOK:")) b.tiktok = l.replace("TIKTOK:","").trim();
      else if (l.startsWith("WEBSITE:")) b.website = l.replace("WEBSITE:","").trim();
      else if (l.startsWith("ABOUT:")) b.about = l.replace("ABOUT:","").trim();
      else if (l.startsWith("WHY FIT:")) b.whyFit = l.replace("WHY FIT:","").trim();
      else if (l.startsWith("CONTACT ROLE:")) b.contactRole = l.replace("CONTACT ROLE:","").trim();
      else if (l.startsWith("FIND CONTACT:")) b.findContact = l.replace("FIND CONTACT:","").trim();
      else if (l.startsWith("OUTREACH CHANNEL:")) b.outreachChannel = l.replace("OUTREACH CHANNEL:","").trim();
    }
    if (valid && b.name) brands.push(b);
  }
  if (findLines.length === 0) {
    let inFind = false;
    for (const line of text.split("\n")) {
      const l = line.trim();
      if (l.match(/WHERE TO FIND MORE/i)) { inFind = true; continue; }
      if (inFind && l.startsWith("- ")) findLines.push(l.slice(2).trim());
    }
  }
  return { brands, findLines: findLines.slice(0,4) };
}

// ─── Confetti ─────────────────────────────────────────────────────
const CONFETTI_COLORS = [GOLD, "#e8c98a", "#fff", "#f0d990", "#c9a96e", "#ffe566"];
const CONFETTI_PARTICLES = Array.from({ length: 26 }, (_, i) => ({
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  left: Math.round(Math.random() * 100),
  delay: Math.round(Math.random() * 80) / 100,
  duration: 22 + Math.round(Math.random() * 12),
  size: 5 + Math.round(Math.random() * 7),
  isRect: i % 3 !== 0,
}));
function ConfettiBurst() {
  return (
    <div style={{ position:"fixed", top:0, left:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:999, overflow:"hidden" }}>
      {CONFETTI_PARTICLES.map((p, i) => (
        <div key={i} style={{ position:"absolute", top:"-20px", left:`${p.left}%`, width:`${p.size}px`, height:p.isRect ? `${Math.round(p.size*0.4)}px` : `${p.size}px`, background:p.color, borderRadius:p.isRect ? "1px" : "50%", opacity:0.9, willChange:"transform", animation:`confettiFall ${p.duration/10}s ease ${p.delay}s both, confettiSway ${p.duration/20}s ease ${p.delay}s infinite` }} />
      ))}
    </div>
  );
}

// ─── Share Modal ──────────────────────────────────────────────────
function ShareModal({ brandCount, market, onClose }) {
  const [copied, setCopied] = useState(false);
  const [igCopied, setIgCopied] = useState(false);
  const caption = `I just used Ronald Wayne's Brand Deal System and got ${brandCount} real brands to pitch in ${market}. Free tool for photographers. @ronaldwayne_`;
  const handleCopy = () => { navigator.clipboard.writeText(caption).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2200); }); };
  const handleSMS = () => { window.open(`sms:?body=${encodeURIComponent(caption)}`, "_blank"); };
  const handleIG = () => {
    navigator.clipboard.writeText(caption).then(() => {
      setIgCopied(true);
      setTimeout(() => setIgCopied(false), 3000);
      const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
      if (isMobile) {
        const iframe = document.createElement("iframe");
        iframe.style.display = "none"; iframe.src = "instagram://app";
        document.body.appendChild(iframe);
        setTimeout(() => { document.body.removeChild(iframe); window.open("https://www.instagram.com/", "_blank"); }, 1500);
      } else { window.open("https://www.instagram.com/", "_blank"); }
    });
  };
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", backdropFilter:"blur(8px)", zIndex:1000, display:"flex", alignItems:"flex-end", justifyContent:"center", padding:"0 0 24px", animation:"fadeIn 0.2s ease both" }} onClick={onClose}>
      <div style={{ width:"100%", maxWidth:"480px", background:"#141414", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"20px", padding:"28px 24px", animation:"fadeUp 0.25s ease both" }} onClick={e => e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"18px" }}>
          <p style={{ fontSize:"11px", letterSpacing:"0.14em", textTransform:"uppercase", color:"rgba(255,255,255,0.3)", margin:0, fontWeight:"600" }}>Share your results</p>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:"rgba(255,255,255,0.3)", fontSize:"18px", cursor:"pointer", padding:"0 4px", lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:"14px 16px", background:"rgba(255,255,255,0.04)", borderRadius:"10px", marginBottom:"20px" }}>
          <p style={{ margin:0, fontSize:"13px", color:"rgba(255,255,255,0.5)", lineHeight:"1.65", fontStyle:"italic" }}>{caption}</p>
        </div>
        <div style={{ display:"grid", gap:"10px" }}>
          <button onClick={handleCopy} style={{ display:"flex", alignItems:"center", gap:"12px", padding:"14px 16px", borderRadius:"12px", background:copied ? "rgba(123,240,131,0.08)" : GOLD_LIGHT, border:`1px solid ${copied ? "rgba(123,240,131,0.25)" : GOLD_BORDER}`, color:copied ? "#7BF083" : GOLD, cursor:"pointer", fontFamily:"inherit", fontSize:"14px", fontWeight:"600", textAlign:"left" }}>
            <span style={{ fontSize:"18px" }}>{copied ? "✓" : "📋"}</span>
            <span>{copied ? "Copied to clipboard!" : "Copy caption"}</span>
          </button>
          <button onClick={handleIG} style={{ display:"flex", alignItems:"center", gap:"12px", padding:"14px 16px", borderRadius:"12px", background:"rgba(193,53,132,0.08)", border:"1px solid rgba(193,53,132,0.25)", color:"#e879a8", cursor:"pointer", fontFamily:"inherit", fontSize:"14px", fontWeight:"600", textAlign:"left" }}>
            <span style={{ fontSize:"18px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg></span>
            <div>
              <p style={{ margin:"0 0 2px", fontSize:"14px" }}>{igCopied ? "Caption copied! Paste it into your post." : "Share to Instagram"}</p>
              <p style={{ margin:0, fontSize:"11px", opacity:0.6 }}>{igCopied ? "Instagram is opening now..." : "Caption is copied, then Instagram opens"}</p>
            </div>
          </button>
          <button onClick={handleSMS} style={{ display:"flex", alignItems:"center", gap:"12px", padding:"14px 16px", borderRadius:"12px", background:"rgba(123,240,131,0.06)", border:"1px solid rgba(123,240,131,0.2)", color:"#7BF083", cursor:"pointer", fontFamily:"inherit", fontSize:"14px", fontWeight:"600", textAlign:"left" }}>
            <span style={{ fontSize:"18px" }}>💬</span>
            <span>Send via text message</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CountUp ─────────────────────────────────────────────────────
function CountUp({ target, duration = 800 }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target == null || target === 0) { setCount(0); return; }
    let current = 0;
    const step = Math.max(1, Math.ceil(target / (duration / 40)));
    const timer = setInterval(() => { current += step; if (current >= target) { setCount(target); clearInterval(timer); } else setCount(current); }, 40);
    return () => clearInterval(timer);
  }, [target, duration]);
  return <span>{count}</span>;
}

// ─── Progress Bar ─────────────────────────────────────────────────
function DualProgressBar({ phase }) {
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!phase) { setPct(0); setMsg(""); return; }
    setPct(0);
    if (phase === "batch1") {
      setMsg("Searching the web for brands in your market...");
      const steps = [[300,8,"Searching the web for brands in your market..."],[900,22,"Matching brands to your niche..."],[1800,40,"Verifying contact details..."],[3000,58,"Checking outreach channels..."],[4500,72,"Almost there, first 15 incoming..."],[6500,88,"Finishing up..."]];
      const timers = steps.map(([d,v,m]) => setTimeout(() => { setPct(v); setMsg(m); }, d));
      return () => timers.forEach(clearTimeout);
    }
    if (phase === "batch2") {
      setMsg("Loading your next 15 brands...");
      const steps = [[200,5,"Loading your next 15 brands..."],[800,20,"Finding fresh brands you haven't seen..."],[2000,40,"Building contact details..."],[3500,62,"Almost done, 15 more incoming..."],[5500,84,"Wrapping up..."]];
      const timers = steps.map(([d,v,m]) => setTimeout(() => { setPct(v); setMsg(m); }, d));
      return () => timers.forEach(clearTimeout);
    }
  }, [phase]);
  if (!phase) return null;
  return (
    <div style={{ margin:"16px 0 20px", animation:"fadeUp 0.3s ease both" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"8px" }}>
        <p style={{ fontSize:"12px", color:"rgba(255,255,255,0.4)", margin:0, fontStyle:"italic" }}>{msg}</p>
        <p style={{ fontSize:"12px", color:GOLD, margin:0, fontWeight:"700", fontFamily:"'Libre Baskerville', serif" }}>{pct}%</p>
      </div>
      <div style={{ height:"4px", background:"rgba(255,255,255,0.07)", borderRadius:"4px", overflow:"visible" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:`linear-gradient(90deg, ${GOLD}, #e8c98a, ${GOLD})`, backgroundSize:"200% 100%", borderRadius:"4px", transition:"width 0.9s cubic-bezier(0.4,0,0.2,1)", animation:"barShimmer 2s linear infinite" }} />
      </div>
    </div>
  );
}

// ─── ConnectSection ───────────────────────────────────────────────
function ConnectSection() {
  return (
    <div style={{ marginTop:"32px", padding:"28px 24px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:"16px", textAlign:"center" }}>
      <p style={{ fontSize:"10px", letterSpacing:"0.18em", textTransform:"uppercase", color:"rgba(255,255,255,0.2)", margin:"0 0 10px", fontWeight:"600" }}>Need more help?</p>
      <h4 style={{ fontFamily:"'Libre Baskerville', serif", fontSize:"22px", fontWeight:"400", margin:"0 0 10px", letterSpacing:"-0.01em", lineHeight:"1.3" }}>Let&apos;s talk <em style={{ color:GOLD }}>directly.</em></h4>
      <p style={{ fontSize:"13px", color:"rgba(255,255,255,0.35)", lineHeight:"1.75", margin:"0 0 24px", maxWidth:"320px", marginLeft:"auto", marginRight:"auto" }}>Have a question about your brand strategy? Want to work through your pitch one-on-one?</p>
      <div style={{ display:"flex", gap:"12px", justifyContent:"center", flexWrap:"wrap" }}>
        <a href={CALENDLY_URL} target="_blank" rel="noopener noreferrer" style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"13px 22px", borderRadius:"10px", background:GOLD, color:"#0a0a0a", fontSize:"13px", fontWeight:"700", textDecoration:"none" }}>📅 Book a 1-on-1</a>
        <a href={IG_URL} target="_blank" rel="noopener noreferrer" style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"13px 22px", borderRadius:"10px", background:"rgba(255,255,255,0.05)", border:`1px solid ${GOLD_BORDER}`, color:GOLD, fontSize:"13px", fontWeight:"600", textDecoration:"none" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>
          DM on Instagram
        </a>
      </div>
    </div>
  );
}

// ─── Atoms ────────────────────────────────────────────────────────
function Chip({ label, sub, selected, onClick }) {
  const [ripple, setRipple] = useState(false);
  const handleClick = () => { setRipple(true); setTimeout(() => setRipple(false), 400); onClick(); };
  return (
    <button onClick={handleClick} className={`chip-btn${selected ? " selected" : ""}`} style={{ padding:sub ? "10px 18px" : "10px 20px", borderRadius:"100px", border:selected ? `1px solid ${GOLD}` : "1px solid rgba(255,255,255,0.12)", background:selected ? GOLD_LIGHT : "transparent", color:selected ? GOLD : "rgba(255,255,255,0.45)", fontSize:"13px", fontWeight:selected ? "600" : "400", cursor:"pointer", fontFamily:"inherit", position:"relative", display:"flex", flexDirection:"column", alignItems:"center", gap:"2px", lineHeight:"1.3", overflow:"hidden" }}>
      {ripple && <span style={{ position:"absolute", inset:0, borderRadius:"100px", background:selected ? "rgba(201,169,110,0.25)" : "rgba(255,255,255,0.08)", animation:"chipRipple 0.4s ease both", pointerEvents:"none" }} />}
      {selected && <span style={{ position:"absolute", top:"-4px", right:"-4px", width:"14px", height:"14px", borderRadius:"50%", background:GOLD, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"9px", color:"#0a0a0a", fontWeight:"800" }}>✓</span>}
      <span>{label}</span>
      {sub && <span style={{ fontSize:"10px", opacity:0.55 }}>{sub}</span>}
    </button>
  );
}
function SectionLabel({ children, hint }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:"14px" }}>
      <p style={{ fontSize:"11px", letterSpacing:"0.14em", textTransform:"uppercase", color:"rgba(255,255,255,0.3)", margin:0, fontWeight:"500" }}>{children}</p>
      {hint && <p style={{ fontSize:"11px", color:"rgba(255,255,255,0.2)", margin:0 }}>{hint}</p>}
    </div>
  );
}
function GoldRule() { return <div style={{ height:"1px", background:"rgba(255,255,255,0.07)", margin:"36px 0" }} />; }
function SectionHeader({ label, countUp, sub }) {
  return (
    <div style={{ marginBottom:sub ? "4px" : "6px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
        <div style={{ width:"20px", height:"1px", background:GOLD }} />
        <p style={{ fontSize:"10px", letterSpacing:"0.16em", textTransform:"uppercase", color:GOLD, margin:0, fontWeight:"600" }}>
          {countUp != null ? <><CountUp target={countUp} /> Brands to Pitch</> : label}
        </p>
      </div>
      {sub && <p style={{ fontSize:"13px", color:"rgba(255,255,255,0.3)", margin:"4px 0 0 30px", lineHeight:"1.6" }}>{sub}</p>}
    </div>
  );
}
function ChannelBadge({ channel }) {
  const map = { "Instagram DM":{ bg:"rgba(193,53,132,0.1)", border:"rgba(193,53,132,0.3)", color:"#e879a8" }, "LinkedIn":{ bg:"rgba(0,119,181,0.1)", border:"rgba(0,119,181,0.3)", color:"#60a5d4" }, "Email":{ bg:GOLD_LIGHT, border:GOLD_BORDER, color:GOLD }, "Brand submissions page":{ bg:"rgba(123,240,131,0.08)", border:"rgba(123,240,131,0.2)", color:"#7BF083" } };
  const match = Object.entries(map).find(([k]) => channel?.includes(k));
  const s = match ? match[1] : { bg:GOLD_LIGHT, border:GOLD_BORDER, color:GOLD };
  return <span style={{ display:"inline-block", padding:"3px 10px", borderRadius:"4px", fontSize:"11px", fontWeight:"600", letterSpacing:"0.06em", background:s.bg, border:`1px solid ${s.border}`, color:s.color }}>{channel || "Instagram DM"}</span>;
}

// ─── Brand Card ───────────────────────────────────────────────────
function BrandCard({ brand, index }) {
  const [expanded, setExpanded] = useState(false);
  const igHandle = brand.instagram?.replace("@","").trim();
  const igUrl = igHandle && igHandle !== "not found" ? `https://www.instagram.com/${igHandle}/` : null;
  const ttHandle = brand.tiktok?.replace("@","").trim();
  const ttUrl = ttHandle && ttHandle !== "not on TikTok" && ttHandle !== "not found" ? `https://www.tiktok.com/@${ttHandle}/` : null;
  const website = brand.website?.trim();
  const hasWebsite = website && website.startsWith("http");
  return (
    <div className="brand-card" style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:"14px", marginBottom:"10px", overflow:"hidden" }}>
      <div style={{ padding:"18px 20px" }}>
        <div style={{ display:"flex", gap:"14px", alignItems:"flex-start" }}>
          <div style={{ width:"32px", height:"32px", borderRadius:"8px", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"12px", fontWeight:"700", color:GOLD, flexShrink:0 }}>{index+1}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ margin:"0 0 4px", fontSize:"16px", fontWeight:"700", color:"#fff", letterSpacing:"-0.01em" }}>{brand.name}</p>
            {brand.whyFit && <p style={{ margin:"0 0 12px", fontSize:"13px", color:"rgba(255,255,255,0.45)", lineHeight:"1.65" }}>{brand.whyFit}</p>}
            <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", alignItems:"center" }}>
              {igUrl && <a href={igUrl} target="_blank" rel="noopener noreferrer" className="link-pill" style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"5px 12px", borderRadius:"100px", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.55)", fontSize:"12px", textDecoration:"none", fontWeight:"500" }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>{brand.instagram}</a>}
              {ttUrl && <a href={ttUrl} target="_blank" rel="noopener noreferrer" className="link-pill" style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"5px 12px", borderRadius:"100px", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.55)", fontSize:"12px", textDecoration:"none", fontWeight:"500" }}><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.79 1.52V6.75a4.85 4.85 0 01-1.02-.06z"/></svg>@{ttHandle}</a>}
              {hasWebsite && <a href={website} target="_blank" rel="noopener noreferrer" className="link-pill" style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"5px 12px", borderRadius:"100px", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.55)", fontSize:"12px", textDecoration:"none", fontWeight:"500" }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>Website</a>}
              <button onClick={() => setExpanded(!expanded)} className="contact-btn" style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"5px 12px", borderRadius:"100px", background:expanded ? GOLD_LIGHT : "transparent", border:`1px solid ${expanded ? GOLD_BORDER : "rgba(255,255,255,0.1)"}`, color:expanded ? GOLD : "rgba(255,255,255,0.4)", fontSize:"12px", fontWeight:"600", cursor:"pointer", fontFamily:"inherit" }}>{expanded ? "Less ↑" : "Contact info ↓"}</button>
            </div>
          </div>
        </div>
      </div>
      <div style={{ maxHeight:expanded ? "400px" : "0px", overflow:"hidden", transition:"max-height 0.4s cubic-bezier(0.4,0,0.2,1)" }}>
        <div style={{ borderTop:"1px solid rgba(255,255,255,0.07)", padding:"16px 20px 18px", background:"rgba(255,255,255,0.015)" }}>
          {brand.about && <p style={{ fontSize:"13px", color:"rgba(255,255,255,0.45)", lineHeight:"1.75", margin:"0 0 16px", fontStyle:"italic", borderLeft:`2px solid ${GOLD_BORDER}`, paddingLeft:"12px" }}>{brand.about}</p>}
          <div style={{ display:"grid", gap:"10px" }}>
            {brand.contactRole && <div style={{ display:"flex", gap:"10px", alignItems:"flex-start" }}><span style={{ fontSize:"13px", flexShrink:0 }}>👤</span><div><span style={{ fontSize:"11px", color:"rgba(255,255,255,0.25)", textTransform:"uppercase", letterSpacing:"0.08em" }}>Contact: </span><span style={{ fontSize:"13px", color:"rgba(255,255,255,0.7)" }}>{brand.contactRole}</span></div></div>}
            {brand.findContact && <div style={{ display:"flex", gap:"10px", alignItems:"flex-start" }}><span style={{ fontSize:"13px", flexShrink:0 }}>🔍</span><div><span style={{ fontSize:"11px", color:"rgba(255,255,255,0.25)", textTransform:"uppercase", letterSpacing:"0.08em" }}>How to find: </span><span style={{ fontSize:"13px", color:"rgba(255,255,255,0.7)" }}>{brand.findContact}</span></div></div>}
            {brand.outreachChannel && <div style={{ display:"flex", gap:"10px", alignItems:"center" }}><span style={{ fontSize:"13px" }}>📤</span><div style={{ display:"flex", alignItems:"center", gap:"8px" }}><span style={{ fontSize:"11px", color:"rgba(255,255,255,0.25)", textTransform:"uppercase", letterSpacing:"0.08em" }}>Best channel</span><ChannelBadge channel={brand.outreachChannel} /></div></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── How To Use ───────────────────────────────────────────────────
const HOW_TO_STEPS = [
  { icon:"🎯", title:"Pick your niche and style", body:"Select everything that applies. The more specific you are, the more relevant the brands you get back." },
  { icon:"📍", title:"Set your market and experience level", body:"Your market surfaces brands actively working with photographers in your area. Experience level filters out brands that are out of reach or beneath you right now." },
  { icon:"🏷️", title:"Get your brand list", body:"Each brand comes with an Instagram link, website, the right contact role to target, how to find that person, and the best outreach channel. Always verify before you pitch." },
  { icon:"💾", title:"Every brand is saved automatically", body:"Every search builds your saved list. Brands you've already seen won't show up again, so each new search gives you a fresh batch." },
  { icon:"📩", title:"Ready to pitch? You need a system", body:"Finding brands is step one. Knowing exactly what to say, how to follow up, and how to negotiate — that's Outreach OS." },
];
function HowToUse() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom:"36px" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 18px", borderRadius:open ? "12px 12px 0 0" : "12px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.09)", cursor:"pointer", fontFamily:"inherit", transition:"border-color 0.2s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
          <span style={{ fontSize:"14px" }}>📖</span>
          <span style={{ fontSize:"13px", fontWeight:"600", color:"rgba(255,255,255,0.6)" }}>How to use the Brand Deal System</span>
        </div>
        <span style={{ fontSize:"16px", color:GOLD, transform:open ? "rotate(180deg)" : "rotate(0deg)", transition:"transform 0.25s ease", lineHeight:1 }}>↓</span>
      </button>
      {open && (
        <div style={{ padding:"20px 18px 22px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.09)", borderTop:"none", borderRadius:"0 0 12px 12px", animation:"fadeUp 0.25s ease both" }}>
          <div style={{ display:"grid", gap:"18px" }}>
            {HOW_TO_STEPS.map((step, i) => (
              <div key={i} style={{ display:"flex", gap:"14px", alignItems:"flex-start" }}>
                <div style={{ width:"32px", height:"32px", borderRadius:"8px", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"14px", flexShrink:0 }}>{step.icon}</div>
                <div><p style={{ margin:"0 0 4px", fontSize:"13px", fontWeight:"700", color:"#fff" }}>{step.title}</p><p style={{ margin:0, fontSize:"12px", color:"rgba(255,255,255,0.4)", lineHeight:"1.7" }}>{step.body}</p></div>
              </div>
            ))}
          </div>
          <div style={{ marginTop:"18px", paddingTop:"16px", borderTop:"1px solid rgba(255,255,255,0.06)", display:"flex", justifyContent:"flex-end" }}>
            <button onClick={() => setOpen(false)} style={{ fontSize:"11px", color:"rgba(255,255,255,0.25)", background:"transparent", border:"none", cursor:"pointer", fontFamily:"inherit", letterSpacing:"0.08em", textTransform:"uppercase" }}>Got it ↑</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Nav / Footer ─────────────────────────────────────────────────
function Nav({ onBack }) {
  return (
    <div style={{ padding:"18px 28px", display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:"1px solid rgba(255,255,255,0.06)", position:"sticky", top:0, background:"rgba(10,10,10,0.96)", backdropFilter:"blur(16px)", zIndex:20 }}>
      <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
        <span style={{ fontSize:"13px", fontWeight:"700", letterSpacing:"0.08em", color:"#fff", textTransform:"uppercase" }}>Ronald Wayne</span>
        <span style={{ color:"rgba(255,255,255,0.15)", fontSize:"16px" }}>×</span>
        <span style={{ fontSize:"12px", color:GOLD, letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:"600" }}>Brand Deal System</span>
      </div>
      {onBack && <button onClick={onBack} className="back-btn" style={{ display:"inline-flex", alignItems:"center", gap:"6px", fontSize:"12px", color:"rgba(255,255,255,0.35)", background:"transparent", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"7px", padding:"7px 14px", cursor:"pointer", fontFamily:"inherit", letterSpacing:"0.06em", textTransform:"uppercase" }}>← Back</button>}
    </div>
  );
}
function Footer() {
  return <div style={{ textAlign:"center", padding:"32px 0 44px" }}><p style={{ fontSize:"11px", color:"rgba(255,255,255,0.1)", letterSpacing:"0.12em", textTransform:"uppercase", margin:0 }}>© Ronald Wayne · Paid Bookings Only</p></div>;
}

const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap');
  * { box-sizing: border-box; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
  @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
  @keyframes shimmer { 0%,100%{opacity:0.15} 50%{opacity:0.5} }
  @keyframes barShimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
  @keyframes chipRipple { 0%{opacity:0.6;transform:scale(0.8)} 100%{opacity:0;transform:scale(1.4)} }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
  @keyframes glowPulse { 0%,100%{box-shadow:0 0 0 0 rgba(201,169,110,0)} 50%{box-shadow:0 0 22px 4px rgba(201,169,110,0.18)} }
  @keyframes confettiFall { 0%{transform:translateY(-10px) rotate(0deg);opacity:1} 100%{transform:translateY(80vh) rotate(540deg);opacity:0} }
  @keyframes confettiSway { 0%,100%{margin-left:0} 50%{margin-left:10px} }
  .fade-up { animation: fadeUp 0.4s ease both; }
  .fade-in { animation: fadeIn 0.35s ease both; }
  .brand-card { transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
  .brand-card:hover { transform:translateY(-2px); box-shadow:0 6px 24px rgba(0,0,0,0.3),0 0 0 1px rgba(201,169,110,0.18); border-color:rgba(201,169,110,0.22); }
  .chip-btn { transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
  .chip-btn:hover { transform:translateY(-1px) scale(1.02); border-color:rgba(201,169,110,0.4); color:rgba(255,255,255,0.75); }
  .chip-btn.selected:hover { color:#C9A96E; }
  .cta-block { animation: glowPulse 4s ease-in-out infinite; }
  .link-pill { transition: all 0.15s ease; }
  .link-pill:hover { transform:translateY(-1px); background:rgba(201,169,110,0.1)!important; border-color:rgba(201,169,110,0.35)!important; color:#C9A96E!important; }
  .contact-btn { transition: all 0.15s ease; }
  .contact-btn:hover { transform:translateY(-1px); }
  .back-btn { transition: all 0.15s ease; }
  .back-btn:hover { border-color:rgba(201,169,110,0.35); color:#C9A96E; transform:translateX(-2px); }
  .generate-btn { transition: all 0.18s ease; }
  .generate-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 8px 24px rgba(201,169,110,0.35); }
  .generate-btn:active:not(:disabled) { transform:translateY(0); }
  @media (max-width: 768px) {
    .cta-block { animation: none!important; }
    .brand-card { transition: none!important; }
    .brand-card:hover { transform:none!important; box-shadow:none!important; }
    .chip-btn:hover { transform:none!important; }
    .link-pill:hover { transform:none!important; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration:0.01ms!important; transition-duration:0.01ms!important; }
  }
`;

// ─── Main App ─────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState("form");
  const [niches, setNiches] = useState([]);
  const [styles, setStyles] = useState([]);
  const [market, setMarket] = useState("");
  const [experience, setExperience] = useState("");
  const [batch1, setBatch1] = useState([]);
  const [batch2, setBatch2] = useState([]);
  const [findLines, setFindLines] = useState([]);
  const [loadingPhase, setLoadingPhase] = useState(null);
  const [error, setError] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [savedBrands, setSavedBrands] = useState([]);
  const [showSaved, setShowSaved] = useState(false);
  const abortRef = useRef(false);
  const controllerRef = useRef(null);

  useEffect(() => { setSavedBrands(loadSavedBrands()); }, []);

  const toggleNiche = n => setNiches(p => p.includes(n) ? p.filter(x => x !== n) : [...p, n]);
  const toggleStyle = s => setStyles(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);
  const canGenerate = niches.length > 0 && styles.length > 0 && market && experience;
  const expObj = EXPERIENCE_LEVELS.find(e => e.label === experience);

  const buildPrompt = useCallback((batchNum, alreadySeen) => {
    const exclude = alreadySeen.length > 0 ? `\nDO NOT suggest any of these brands under any circumstances:\n${alreadySeen.join(", ")}\n` : "";
    const marketRule = MARKET_RULES[market] || "";
    const nicheMarketHints = niches.map(n => NICHE_MARKET_GUIDE[n]?.[market]).filter(Boolean).join(" ");
    return `Find 15 real brands for this photographer. This is batch ${batchNum} of 2.

PHOTOGRAPHER PROFILE:
- Niches: ${niches.join(", ")}
- Content styles: ${styles.join(", ")}
- Market: ${market}
- Experience level: ${experience}
- Experience rule: ${expObj?.rule}

MARKET ACCURACY RULE (non-negotiable): ${marketRule}
${nicheMarketHints ? `NICHE + MARKET CONTEXT: ${nicheMarketHints}` : ""}
${exclude}
Use web search to verify each brand before including it. Confirm the brand is real, active, and based in ${market}.

CONFIDENCE RULE: Only include a brand if you can verify it through search. 15 accurate brands beats 15 questionable ones every time.

Give exactly 15 cards. Start with BRAND: immediately.${batchNum === 2 ? " Skip WHERE TO FIND MORE." : ""}`;
  }, [niches, styles, market, experience, expObj]);

  const generate = useCallback(async () => {
    abortRef.current = false;
    setError(null);
    setBatch1([]); setBatch2([]); setFindLines([]); setShowConfetti(false);
    setLoadingPhase("batch1");
    setStep("results");

    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 120000);

    const saved = loadSavedBrands();
    const savedNames = saved.map(b => b.name);

    try {
      const text1 = await callAPI(buildPrompt(1, savedNames), controller.signal);
      if (abortRef.current) return;
      const r1 = parseBrands(text1);
      if (r1.brands.length === 0) throw new Error("No brands returned. Please try again.");
      setBatch1(r1.brands);
      setFindLines(r1.findLines);
      setLoadingPhase("batch2");
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);

      const seen2 = [...savedNames, ...r1.brands.map(b => b.name)];
      const updated1 = appendSavedBrands(r1.brands, saved);
      setSavedBrands(updated1);

      const text2 = await callAPI(buildPrompt(2, seen2), controller.signal);
      if (abortRef.current) return;
      const r2 = parseBrands(text2);
      const b1Names = new Set(r1.brands.map(b => b.name.toLowerCase()));
      const freshBatch2 = r2.brands.filter(b => !b1Names.has(b.name.toLowerCase()));
      setBatch2(freshBatch2);
      setLoadingPhase(null);
      const updated2 = appendSavedBrands(freshBatch2, updated1);
      setSavedBrands(updated2);
    } catch (e) {
      if (e.name === "AbortError") setError("Request timed out. Your connection may be slow — tap Try Again.");
      else setError(e.message || "Something went wrong. Tap Try Again.");
      setLoadingPhase(null);
    } finally {
      clearTimeout(timeout);
    }
  }, [buildPrompt]);

  const goBack = () => { abortRef.current = true; setStep("form"); };
  const allBrands = [...batch1, ...batch2];
  const batch1Done = batch1.length > 0;
  const batch2Done = batch2.length > 0;

  // ── Results View ────────────────────────────────────────────────
  if (step === "results") return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#fff", fontFamily:"'Helvetica Neue', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <Head><title>Ronald Wayne × Brand Deal System</title></Head>
      <style>{GLOBAL_STYLES}</style>
      {showShare && <ShareModal brandCount={allBrands.length} market={market} onClose={() => setShowShare(false)} />}
      {showConfetti && <ConfettiBurst />}
      <Nav onBack={goBack} />
      <div style={{ maxWidth:"640px", margin:"0 auto", padding:"44px 24px 80px" }}>
        <div className="fade-up" style={{ display:"flex", gap:"6px", flexWrap:"wrap", marginBottom:"28px" }}>
          {[...niches, ...styles, market, experience].map((tag, i) => (
            <span key={i} style={{ padding:"5px 12px", borderRadius:"100px", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, fontSize:"11px", color:GOLD, fontWeight:"500" }}>{tag}</span>
          ))}
        </div>
        <div className="fade-up" style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:"12px", marginBottom:"6px" }}>
          <SectionHeader
            label={loadingPhase === "batch1" ? "Searching the web for your brands..." : undefined}
            countUp={loadingPhase !== "batch1" && batch1Done ? allBrands.length : null}
            sub={batch1Done ? "Tap 'Contact info' on any brand to see who to reach out to. Verify before you send anything." : undefined}
          />
          {batch1Done && (
            <button onClick={() => setShowShare(true)} className="contact-btn" style={{ flexShrink:0, display:"inline-flex", alignItems:"center", gap:"6px", padding:"7px 14px", borderRadius:"8px", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, color:GOLD, fontSize:"12px", fontWeight:"600", cursor:"pointer", fontFamily:"inherit", whiteSpace:"nowrap" }}>Share ↗</button>
          )}
        </div>

        {error && (
          <div style={{ margin:"24px 0", padding:"20px", background:"rgba(255,80,80,0.07)", border:"1px solid rgba(255,80,80,0.2)", borderRadius:"14px" }}>
            <p style={{ fontSize:"13px", color:"rgba(255,120,120,0.9)", margin:"0 0 6px", fontWeight:"600" }}>⚠️ Something went wrong</p>
            <p style={{ fontSize:"12px", color:"rgba(255,120,120,0.7)", margin:"0 0 14px", lineHeight:"1.6", fontFamily:"monospace", wordBreak:"break-all" }}>{error}</p>
            <button onClick={generate} style={{ padding:"10px 20px", borderRadius:"8px", background:GOLD, color:"#0a0a0a", border:"none", fontSize:"13px", fontWeight:"700", cursor:"pointer", fontFamily:"inherit" }}>Try Again</button>
          </div>
        )}

        {loadingPhase === "batch1" && (
          <div style={{ marginTop:"16px" }}>
            <DualProgressBar phase="batch1" />
            <div style={{ marginTop:"12px" }}>
              {[...Array(5)].map((_, i) => <div key={i} style={{ height:"82px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:"14px", marginBottom:"10px", animation:`shimmer 1.6s ease-in-out ${i*0.12}s infinite` }} />)}
            </div>
          </div>
        )}

        {batch1.length > 0 && (
          <div className="fade-up" style={{ marginTop:"16px" }}>
            {batch1.map((b, i) => <BrandCard key={`b1-${b.name}-${i}`} brand={b} index={i} />)}
          </div>
        )}

        {loadingPhase === "batch2" && batch1Done && (
          <div style={{ marginTop:"8px", padding:"20px 20px 4px", border:"1px dashed rgba(201,169,110,0.15)", borderRadius:"14px", background:"rgba(201,169,110,0.03)" }}>
            <p style={{ fontSize:"11px", letterSpacing:"0.12em", textTransform:"uppercase", color:GOLD, margin:"0 0 4px", fontWeight:"600", opacity:0.7 }}>Loading batch 2 of 2</p>
            <DualProgressBar phase="batch2" />
          </div>
        )}

        {batch2.length > 0 && (
          <div className="fade-up" style={{ marginTop:"8px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"12px", margin:"16px 0" }}>
              <div style={{ flex:1, height:"1px", background:"rgba(255,255,255,0.05)" }} />
              <span style={{ fontSize:"11px", color:"rgba(255,255,255,0.2)", letterSpacing:"0.1em", textTransform:"uppercase" }}>15 more brands</span>
              <div style={{ flex:1, height:"1px", background:"rgba(255,255,255,0.05)" }} />
            </div>
            {batch2.map((b, i) => <BrandCard key={`b2-${b.name}-${i}`} brand={b} index={i + batch1.length} />)}
          </div>
        )}

        {batch1Done && batch2Done && (
          <div className="fade-in" style={{ textAlign:"center", margin:"20px 0 8px" }}>
            <span style={{ display:"inline-flex", alignItems:"center", gap:"7px", padding:"7px 16px", borderRadius:"100px", background:"rgba(123,240,131,0.08)", border:"1px solid rgba(123,240,131,0.2)", fontSize:"12px", color:"#7BF083", fontWeight:"600" }}>✓ All {allBrands.length} brands loaded</span>
          </div>
        )}

        {findLines.length > 0 && batch1Done && (
          <div style={{ animation:"fadeUp 0.5s ease 0.2s both" }}>
            <GoldRule />
            <SectionHeader label="Where to Find More" />
            <div style={{ marginTop:"14px", marginBottom:"8px" }}>
              {findLines.map((line, i) => (
                <div key={i} style={{ display:"flex", gap:"12px", marginBottom:"12px", alignItems:"flex-start" }}>
                  <div style={{ width:"4px", height:"4px", borderRadius:"50%", background:GOLD, marginTop:"9px", flexShrink:0 }} />
                  <p style={{ margin:0, fontSize:"14px", color:"rgba(255,255,255,0.55)", lineHeight:"1.7" }}>{line}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {batch1Done && (
          <div style={{ animation:"fadeUp 0.5s ease 0.3s both" }}>
            <GoldRule />
            <div className="cta-block" style={{ padding:"30px", background:"rgba(201,169,110,0.05)", border:`1px solid ${GOLD_BORDER}`, borderRadius:"16px" }}>
              <p style={{ fontSize:"11px", letterSpacing:"0.14em", textTransform:"uppercase", color:GOLD, margin:"0 0 12px", fontWeight:"600" }}>You have the brands. You have the contacts.</p>
              <h3 style={{ fontFamily:"'Libre Baskerville', serif", fontSize:"22px", fontWeight:"400", margin:"0 0 14px", lineHeight:"1.35", letterSpacing:"-0.01em" }}>Now you need to know<br /><em>exactly what to say.</em></h3>
              <p style={{ fontSize:"14px", color:"rgba(255,255,255,0.4)", margin:"0 0 22px", lineHeight:"1.75" }}>Outreach OS gives you word-for-word pitch scripts, follow-up sequences, and the exact negotiation breakdown I used to turn a $1K offer into $3K without losing the deal.</p>
              <div style={{ marginBottom:"24px", display:"grid", gap:"9px" }}>
                {[
                  { label:"Word-for-word pitch scripts", value:"$200+ from a copywriter" },
                  { label:"$1K to $3K negotiation walkthrough", value:"$500/hr coaching" },
                  { label:"Follow-up sequence that doesn't feel desperate", value:"$150+ copywriting" },
                  { label:"Outreach tracker & brand pipeline", value:"$20/mo software" },
                  { label:"Real deal examples from my own career", value:"priceless" },
                ].map((item, i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                    <div style={{ width:"15px", height:"15px", borderRadius:"50%", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><span style={{ fontSize:"9px", color:GOLD, fontWeight:"800" }}>✓</span></div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flex:1, gap:"8px" }}>
                      <p style={{ margin:0, fontSize:"13px", color:"rgba(255,255,255,0.6)" }}>{item.label}</p>
                      <span style={{ fontSize:"11px", color:"rgba(255,255,255,0.2)", flexShrink:0, fontStyle:"italic" }}>{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize:"13px", color:"rgba(255,255,255,0.3)", margin:"0 0 16px", lineHeight:"1.65", fontStyle:"italic" }}>That&apos;s $870+ in value if you sourced it separately. You&apos;re getting all of it for $67.</p>
              <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"16px" }}>
                <span style={{ fontSize:"32px", fontWeight:"700", color:GOLD, fontFamily:"'Libre Baskerville', serif" }}>$67</span>
                <span style={{ fontSize:"16px", color:"rgba(255,255,255,0.25)", textDecoration:"line-through" }}>$97</span>
                <span style={{ fontSize:"12px", color:"#7BF083", fontWeight:"600", background:"rgba(123,240,131,0.1)", padding:"3px 10px", borderRadius:"4px" }}>Save $30</span>
              </div>
              <div style={{ padding:"13px 16px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:"10px", marginBottom:"14px", display:"flex", gap:"10px", alignItems:"flex-start" }}>
                <span style={{ fontSize:"15px", flexShrink:0 }}>🔒</span>
                <p style={{ margin:0, fontSize:"13px", color:"rgba(255,255,255,0.5)", lineHeight:"1.65" }}><span style={{ color:"#fff", fontWeight:"600" }}>Zero risk.</span> Go through Outreach OS, send your first pitch, and if you do not feel more confident asking for what you are worth, full refund, no questions asked.</p>
              </div>
              <a href={STAN_URL} target="_blank" rel="noopener noreferrer" className="generate-btn" style={{ display:"block", textAlign:"center", padding:"16px", background:GOLD, color:"#0a0a0a", borderRadius:"10px", fontSize:"14px", fontWeight:"700", letterSpacing:"0.06em", textTransform:"uppercase", textDecoration:"none" }}>Get Outreach OS for $67 →</a>
              <p style={{ textAlign:"center", fontSize:"12px", color:"rgba(255,255,255,0.2)", margin:"10px 0 0" }}>One brand deal pays for this 10x over.</p>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );

  // ── Form View ───────────────────────────────────────────────────
  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#fff", fontFamily:"'Helvetica Neue', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <Head><title>Ronald Wayne × Brand Deal System</title><meta name="description" content="Find brands to pitch. Free tool for photographers by Ronald Wayne." /></Head>
      <style>{GLOBAL_STYLES}</style>
      <Nav />
      <div style={{ maxWidth:"600px", margin:"0 auto", padding:"52px 24px 80px" }}>
        <div className="fade-up">
          <div style={{ marginBottom:"48px" }}>
            <h1 style={{ fontFamily:"'Libre Baskerville', serif", fontSize:"clamp(30px, 5vw, 46px)", fontWeight:"400", lineHeight:"1.2", margin:"0 0 16px", letterSpacing:"-0.02em" }}>Your next brand deal<br /><em style={{ color:GOLD }}>starts here.</em></h1>
            <p style={{ fontSize:"15px", color:"rgba(255,255,255,0.38)", lineHeight:"1.75", margin:"0 0 8px", maxWidth:"420px", fontWeight:"300" }}>You&apos;re closer to your next deal than you think. Let&apos;s find out who to call.</p>
            <p style={{ fontSize:"13px", color:"rgba(255,255,255,0.22)", lineHeight:"1.6", margin:0, maxWidth:"380px", fontWeight:"300" }}>Search as often as you want. Every brand is saved automatically.</p>
          </div>
          <HowToUse />
          {savedBrands.length > 0 && (
            <div style={{ marginBottom:"36px", padding:"14px 18px", background:GOLD_LIGHT, border:`1px solid ${GOLD_BORDER}`, borderRadius:"12px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <p style={{ fontSize:"13px", fontWeight:"600", color:GOLD, margin:"0 0 2px" }}>{savedBrands.length} brands saved from previous searches</p>
                  <p style={{ fontSize:"12px", color:"rgba(255,255,255,0.3)", margin:0 }}>Track your outreach inside Outreach OS →</p>
                </div>
                <button onClick={() => setShowSaved(!showSaved)} style={{ fontSize:"12px", color:GOLD, background:"transparent", border:`1px solid ${GOLD_BORDER}`, borderRadius:"6px", padding:"5px 12px", cursor:"pointer", fontFamily:"inherit", fontWeight:"600" }}>{showSaved ? "Hide" : "View"}</button>
              </div>
              {showSaved && (
                <div style={{ marginTop:"14px", borderTop:`1px solid ${GOLD_BORDER}`, paddingTop:"14px" }}>
                  <div style={{ maxHeight:"200px", overflowY:"auto" }}>
                    {savedBrands.map((b, i) => (
                      <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 0", borderBottom:"1px solid rgba(255,255,255,0.04)" }}>
                        <span style={{ fontSize:"13px", color:"rgba(255,255,255,0.7)" }}>{b.name}</span>
                        {b.instagram && <a href={`https://www.instagram.com/${b.instagram.replace("@","")}/`} target="_blank" rel="noopener noreferrer" style={{ fontSize:"12px", color:GOLD, textDecoration:"none", opacity:0.7 }}>{b.instagram}</a>}
                      </div>
                    ))}
                  </div>
                  <button onClick={() => { clearSaved(); setSavedBrands([]); setShowSaved(false); }} style={{ marginTop:"12px", fontSize:"11px", color:"rgba(255,255,255,0.25)", background:"transparent", border:"none", cursor:"pointer", fontFamily:"inherit", letterSpacing:"0.06em", textTransform:"uppercase" }}>Clear saved brands</button>
                </div>
              )}
            </div>
          )}
          <div style={{ display:"grid", gap:"36px" }}>
            <div style={{ animation:"fadeUp 0.45s ease 0.05s both" }}>
              <SectionLabel hint="Pick all that apply">Your niche(s)</SectionLabel>
              <div style={{ display:"flex", flexWrap:"wrap", gap:"8px" }}>
                {NICHES.map(n => <Chip key={n} label={n} selected={niches.includes(n)} onClick={() => toggleNiche(n)} />)}
              </div>
              {niches.length > 0 && <p style={{ fontSize:"12px", color:GOLD, margin:"10px 0 0", opacity:0.8 }}>{niches.length} selected: {niches.join(", ")}</p>}
            </div>
            <div style={{ animation:"fadeUp 0.45s ease 0.15s both" }}>
              <SectionLabel hint="Pick all that apply">Content style(s)</SectionLabel>
              <div style={{ display:"flex", flexWrap:"wrap", gap:"8px" }}>
                {STYLES.map(s => <Chip key={s} label={s} selected={styles.includes(s)} onClick={() => toggleStyle(s)} />)}
              </div>
              {styles.length > 0 && <p style={{ fontSize:"12px", color:GOLD, margin:"10px 0 0", opacity:0.8 }}>{styles.length} selected: {styles.join(", ")}</p>}
            </div>
            <div style={{ animation:"fadeUp 0.45s ease 0.25s both" }}>
              <SectionLabel>Your market</SectionLabel>
              <div style={{ display:"flex", flexWrap:"wrap", gap:"8px" }}>
                {MARKETS.map(m => <Chip key={m} label={m} selected={market === m} onClick={() => setMarket(m)} />)}
              </div>
            </div>
            <div style={{ animation:"fadeUp 0.45s ease 0.35s both" }}>
              <SectionLabel>Your experience level</SectionLabel>
              <div style={{ display:"grid", gap:"8px" }}>
                {EXPERIENCE_LEVELS.map(e => (
                  <button key={e.label} onClick={() => setExperience(e.label)} className="exp-btn"
                    style={{ padding:"14px 18px", borderRadius:"12px", textAlign:"left", border:experience === e.label ? `1px solid ${GOLD}` : "1px solid rgba(255,255,255,0.1)", background:experience === e.label ? GOLD_LIGHT : "rgba(255,255,255,0.02)", cursor:"pointer", fontFamily:"inherit", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"border-color 0.15s ease" }}>
                    <div>
                      <p style={{ margin:"0 0 2px", fontSize:"14px", fontWeight:"600", color:experience === e.label ? GOLD : "#fff" }}>{e.label}</p>
                      <p style={{ margin:0, fontSize:"12px", color:"rgba(255,255,255,0.35)" }}>{e.sub}</p>
                    </div>
                    {experience === e.label && <div style={{ width:"20px", height:"20px", borderRadius:"50%", background:GOLD, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><span style={{ fontSize:"10px", color:"#0a0a0a", fontWeight:"800" }}>✓</span></div>}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div style={{ marginTop:"44px" }}>
            <div style={{ display:"flex", gap:"10px", alignItems:"flex-start", padding:"12px 16px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:"10px", marginBottom:"16px" }}>
              <span style={{ fontSize:"14px", flexShrink:0, marginTop:"1px", opacity:0.5 }}>💡</span>
              <p style={{ margin:0, fontSize:"12px", color:"rgba(255,255,255,0.3)", lineHeight:"1.65" }}>Pro tip: always do a quick verify before you reach out. Confirm the contact is still there and the brand is still active.</p>
            </div>
            <button onClick={generate} disabled={!canGenerate} className="generate-btn" style={{ width:"100%", padding:"18px 24px", background:canGenerate ? GOLD : "rgba(255,255,255,0.06)", color:canGenerate ? "#0a0a0a" : "rgba(255,255,255,0.18)", border:"none", borderRadius:"12px", fontSize:"14px", fontWeight:"700", letterSpacing:"0.08em", textTransform:"uppercase", cursor:canGenerate ? "pointer" : "not-allowed", fontFamily:"inherit" }}>Build My Brand List</button>
            {!canGenerate && <p style={{ textAlign:"center", fontSize:"12px", color:"rgba(255,255,255,0.18)", marginTop:"14px" }}>Select your niche, style, market, and experience level to continue</p>}
          </div>
          <ConnectSection />
        </div>
      </div>
      <Footer />
    </div>
  );
}
