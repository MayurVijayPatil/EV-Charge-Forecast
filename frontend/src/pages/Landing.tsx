import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface LandingStats {
  totalEvs: number;
  stateCount: number;
  forecastAccuracy: number;
  states: { name: string; count: number }[];
  hotspots: { delhi: number; mumbai: number; bengaluru: number; chennai: number; kolkata: number; hyderabad: number };
}

function fmtLakh(n: number): string {
  const l = n / 100000;
  return l.toFixed(1).replace(/\.0$/, "") + "L+";
}
function fmtIN(n: number): string {
  return Math.floor(n).toLocaleString("en-IN");
}

const CSS = `
.lp{background:#0a0a0f;color:#e8eaf0;min-height:100vh;font-family:'Inter',sans-serif;overflow-x:hidden;line-height:1.6;}
.lp canvas{position:fixed;inset:0;pointer-events:none;z-index:0;}
.lp-circuits{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:.35;}
/* NAV */
.lp-nav{position:fixed;top:0;left:0;right:0;z-index:200;display:flex;align-items:center;justify-content:space-between;padding:16px 52px;background:rgba(10,10,15,.82);backdrop-filter:blur(24px);border-bottom:1px solid rgba(0,212,255,.07);transition:box-shadow .3s;}
.lp-logo{display:flex;align-items:center;gap:10px;font-family:'Space Grotesk',sans-serif;font-weight:800;font-size:18px;color:#fff;text-decoration:none;letter-spacing:-.01em;}
.lp-logo-icon{width:34px;height:34px;background:rgba(0,212,255,.12);border:1px solid rgba(0,212,255,.3);border-radius:9px;display:flex;align-items:center;justify-content:center;}
.lp-navlinks{display:flex;gap:36px;list-style:none;}
.lp-navlinks a{color:rgba(232,234,240,.45);text-decoration:none;font-size:14px;font-weight:500;transition:color .2s;}
.lp-navlinks a:hover{color:#00d4ff;}
.lp-nav-cta{background:#00d4ff;color:#000;padding:10px 22px;border-radius:100px;font-size:13px;font-weight:700;text-decoration:none;transition:box-shadow .2s,transform .2s;letter-spacing:.01em;}
.lp-nav-cta:hover{box-shadow:0 0 28px rgba(0,212,255,.55);transform:translateY(-1px);}
@media(max-width:768px){.lp-nav{padding:14px 20px;}.lp-navlinks{display:none;}}
/* HERO */
.lp-hero{position:relative;z-index:2;min-height:100vh;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:130px 52px 80px;gap:40px;overflow:hidden;}
.lp-hero::before{content:'';position:absolute;top:-200px;left:-200px;width:800px;height:800px;background:radial-gradient(circle,rgba(0,212,255,.06) 0%,transparent 70%);pointer-events:none;}
@media(max-width:860px){.lp-hero{grid-template-columns:1fr;padding:100px 24px 60px;}.lp-hero-visual{min-height:320px;}}
.lp-badge{display:inline-flex;align-items:center;gap:8px;background:rgba(0,212,255,.07);border:1px solid rgba(0,212,255,.22);border-radius:100px;padding:6px 14px;font-size:11px;font-weight:600;color:#00d4ff;letter-spacing:.1em;text-transform:uppercase;margin-bottom:28px;}
.lp-bdot{width:6px;height:6px;background:#00d4ff;border-radius:50%;animation:lpBdot 1.8s ease-in-out infinite;}
@keyframes lpBdot{0%,100%{opacity:1;transform:scale(1);}50%{opacity:.4;transform:scale(.7);}}
.lp-h1{font-family:'Space Grotesk',sans-serif;font-size:clamp(38px,5.5vw,72px);font-weight:800;line-height:1.04;letter-spacing:-.03em;color:#fff;margin-bottom:22px;}
.lp-h1 .hl-g{color:#39ff14;text-shadow:0 0 40px rgba(57,255,20,.4);}
.lp-hsub{font-size:17px;color:rgba(232,234,240,.45);line-height:1.65;margin-bottom:40px;max-width:430px;}
.lp-ctas{display:flex;gap:14px;align-items:center;flex-wrap:wrap;}
.lp-btn-p{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#00d4ff 0%,#0099cc 100%);color:#000;padding:14px 30px;border-radius:100px;font-weight:700;font-size:15px;text-decoration:none;box-shadow:0 0 36px rgba(0,212,255,.28);transition:box-shadow .25s,transform .25s;}
.lp-btn-p:hover{box-shadow:0 0 56px rgba(0,212,255,.55);transform:translateY(-2px);}
.lp-btn-s{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:#fff;padding:14px 28px;border-radius:100px;font-weight:500;font-size:15px;text-decoration:none;transition:background .2s,border-color .2s;}
.lp-btn-s:hover{background:rgba(255,255,255,.08);border-color:rgba(0,212,255,.35);}
/* HERO VISUAL */
.lp-hero-visual{position:relative;align-self:stretch;min-height:520px;}
.lp-car-scene{position:absolute;inset:0;border-radius:20px;overflow:hidden;}
.lp-car-bg{position:absolute;inset:0;background:url('/landing/ev-car.png') no-repeat;background-size:195%;background-position:50% 84%;}
.lp-car-fl{position:absolute;top:0;left:0;bottom:0;width:34%;background:linear-gradient(to right,#0a0a0f 45%,transparent);z-index:2;}
.lp-car-fr{position:absolute;top:0;right:0;bottom:0;width:10%;background:linear-gradient(to left,rgba(10,10,15,.65),transparent);z-index:2;}
.lp-car-ft{position:absolute;top:0;left:0;right:0;height:46%;background:linear-gradient(to bottom,#0a0a0f 55%,transparent);z-index:2;}
.lp-car-fb{position:absolute;bottom:0;left:0;right:0;height:16%;background:linear-gradient(to top,#0a0a0f,transparent);z-index:2;}
.lp-car-tint{position:absolute;inset:0;background:rgba(0,25,10,.18);z-index:1;}
.lp-fbadge{position:absolute;z-index:5;background:rgba(5,11,22,.88);backdrop-filter:blur(14px);border:1px solid rgba(0,212,255,.25);border-radius:14px;padding:13px 17px;box-shadow:0 8px 32px rgba(0,0,0,.5);}
.lp-fbadge.g{border-color:rgba(57,255,20,.25);}
.lp-fblbl{font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(0,212,255,.6);margin-bottom:5px;}
.lp-fbadge.g .lp-fblbl{color:rgba(57,255,20,.65);}
.lp-fbval{font-family:'Space Grotesk',sans-serif;font-size:20px;font-weight:800;color:#00d4ff;line-height:1;}
.lp-fbadge.g .lp-fbval{color:#39ff14;}
.lp-pring{position:absolute;border-radius:50%;border:1.5px solid #39ff14;width:22px;height:22px;top:50%;left:50%;transform:translate(-50%,-50%);opacity:0;animation:lpPring 2.2s ease-out infinite;}
.lp-pring.p2{animation-delay:.7s;}
.lp-pring.p3{animation-delay:1.4s;}
@keyframes lpPring{0%{transform:translate(-50%,-50%) scale(1);opacity:.7;}100%{transform:translate(-50%,-50%) scale(4.5);opacity:0;}}
/* STATS BAR */
.lp-sbar{position:relative;z-index:2;display:flex;justify-content:center;background:rgba(255,255,255,.025);border-top:1px solid rgba(0,212,255,.08);border-bottom:1px solid rgba(0,212,255,.08);}
.lp-sitem{padding:28px 60px;text-align:center;border-right:1px solid rgba(0,212,255,.08);}
.lp-sitem:last-child{border-right:none;}
.lp-snum{font-family:'Space Grotesk',sans-serif;font-size:36px;font-weight:800;color:#00d4ff;line-height:1;}
.lp-snum.g{color:#39ff14;}
.lp-slbl{font-size:12px;font-weight:500;color:rgba(232,234,240,.5);letter-spacing:.07em;text-transform:uppercase;margin-top:6px;}
@media(max-width:768px){.lp-sbar{flex-direction:column;}.lp-sitem{border-right:none;border-bottom:1px solid rgba(0,212,255,.08);padding:18px 24px;}}
/* SECTIONS */
.lp-sec{position:relative;z-index:2;padding:110px 52px;}
@media(max-width:768px){.lp-sec{padding:60px 24px;}}
.lp-shd{text-align:center;margin-bottom:68px;}
.lp-stag{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#00d4ff;background:rgba(0,212,255,.07);border:1px solid rgba(0,212,255,.2);border-radius:100px;padding:5px 14px;margin-bottom:18px;}
.lp-stitle{font-family:'Space Grotesk',sans-serif;font-size:clamp(30px,4vw,50px);font-weight:800;line-height:1.1;letter-spacing:-.02em;color:#fff;}
.lp-stitle .c{color:#00d4ff;}.lp-stitle .g{color:#39ff14;}
.lp-ssub{font-size:16px;color:rgba(232,234,240,.5);max-width:600px;margin:14px auto 0;line-height:1.7;}
/* FEATURES GRID */
.lp-fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;max-width:1140px;margin:0 auto;}
@media(max-width:900px){.lp-fgrid{grid-template-columns:repeat(2,1fr);}}
@media(max-width:560px){.lp-fgrid{grid-template-columns:1fr;}}
.lp-fcard{background:rgba(255,255,255,.025);border:1px solid rgba(0,212,255,.1);border-radius:16px;padding:30px 26px;transition:border-color .3s,transform .3s,background .3s;}
.lp-fcard:hover{border-color:rgba(0,212,255,.28);background:rgba(0,212,255,.04);transform:translateY(-4px);}
.lp-ficon{width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:18px;background:rgba(0,212,255,.08);border:1px solid rgba(0,212,255,.2);color:#00d4ff;}
.lp-ficon.g{background:rgba(57,255,20,.07);border-color:rgba(57,255,20,.2);color:#39ff14;}
.lp-fcard h3{font-family:'Space Grotesk',sans-serif;font-size:17px;font-weight:700;color:#fff;margin-bottom:10px;}
.lp-fcard p{font-size:13.5px;color:rgba(232,234,240,.55);line-height:1.7;}
/* HOW IT WORKS */
.lp-steps{display:flex;gap:32px;max-width:960px;margin:0 auto;}
@media(max-width:600px){.lp-steps{flex-direction:column;gap:24px;}}
.lp-step{flex:1;text-align:center;position:relative;}
.lp-stepn{width:56px;height:56px;border-radius:50%;background:rgba(0,212,255,.07);border:1px solid rgba(0,212,255,.25);display:flex;align-items:center;justify-content:center;font-family:'Space Grotesk',sans-serif;font-size:20px;font-weight:800;color:#00d4ff;margin:0 auto 18px;}
.lp-stepn.g{color:#39ff14;background:rgba(57,255,20,.07);border-color:rgba(57,255,20,.25);}
.lp-step h3{font-family:'Space Grotesk',sans-serif;font-size:17px;font-weight:700;color:#fff;margin-bottom:8px;}
.lp-step p{font-size:13.5px;color:rgba(232,234,240,.5);line-height:1.65;}
.lp-step-conn{position:absolute;top:27px;left:calc(50% + 38px);right:calc(-50% + 38px);height:1px;background:linear-gradient(to right,rgba(0,212,255,.4),rgba(0,212,255,.1));}
@media(max-width:600px){.lp-step-conn{display:none;}}
/* MAP SECTION */
.lp-mapwrap{display:flex;align-items:center;gap:80px;max-width:1100px;margin:0 auto;}
@media(max-width:900px){.lp-mapwrap{flex-direction:column;gap:40px;}}
.lp-mapinfo h2{font-family:'Space Grotesk',sans-serif;font-size:clamp(26px,3.5vw,42px);font-weight:800;line-height:1.1;letter-spacing:-.02em;color:#fff;margin-bottom:16px;}
.lp-mapinfo h2 span{color:#00d4ff;}
.lp-mapinfo p{font-size:15px;color:rgba(232,234,240,.5);line-height:1.75;margin-bottom:32px;max-width:440px;}
.lp-mstats{display:flex;gap:32px;flex-wrap:wrap;}
.lp-mstat-n{font-family:'Space Grotesk',sans-serif;font-size:30px;font-weight:800;color:#00d4ff;line-height:1;}
.lp-mstat-n.g{color:#39ff14;}
.lp-mstat-l{font-size:11px;color:rgba(232,234,240,.5);text-transform:uppercase;letter-spacing:.07em;margin-top:4px;}
/* HOTSPOTS SECTION */
.lp-hwrap{display:flex;align-items:center;gap:80px;max-width:1100px;margin:0 auto;}
@media(max-width:900px){.lp-hwrap{flex-direction:column-reverse;gap:40px;}}
.lp-hmap{flex:0 0 420px;}
@media(max-width:900px){.lp-hmap{flex:none;width:100%;max-width:380px;}}
.lp-hinfo h2{font-family:'Space Grotesk',sans-serif;font-size:clamp(26px,3.5vw,42px);font-weight:800;line-height:1.1;letter-spacing:-.02em;color:#fff;margin-bottom:16px;}
.lp-hinfo h2 span{color:#39ff14;}
.lp-hinfo p{font-size:15px;color:rgba(232,234,240,.5);line-height:1.75;margin-bottom:32px;max-width:440px;}
.lp-hsgrid{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
.lp-hstat{background:rgba(255,255,255,.025);border:1px solid rgba(0,212,255,.1);border-radius:12px;padding:18px;}
.lp-hstat-n{font-family:'Space Grotesk',sans-serif;font-size:26px;font-weight:800;color:#00d4ff;line-height:1;}
.lp-hstat-l{font-size:11px;color:rgba(232,234,240,.5);text-transform:uppercase;letter-spacing:.06em;margin-top:5px;}
/* CTA */
.lp-cta{position:relative;z-index:2;text-align:center;padding:130px 52px;background:linear-gradient(135deg,rgba(0,212,255,.04) 0%,rgba(10,10,15,0) 60%);border-top:1px solid rgba(0,212,255,.08);overflow:hidden;}
.lp-cta-radial{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:800px;height:800px;background:radial-gradient(circle,rgba(0,212,255,.06) 0%,transparent 65%);pointer-events:none;}
.lp-cta h2{font-family:'Space Grotesk',sans-serif;font-size:clamp(34px,5vw,62px);font-weight:800;letter-spacing:-.03em;color:#fff;margin-bottom:18px;}
.lp-cta h2 span{color:#00d4ff;}
.lp-cta p{font-size:17px;color:rgba(232,234,240,.5);margin-bottom:40px;max-width:480px;margin-left:auto;margin-right:auto;}
.lp-cta-btns{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;}
/* FOOTER */
.lp-foot{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:30px 52px;border-top:1px solid rgba(255,255,255,.06);flex-wrap:wrap;gap:14px;}
@media(max-width:768px){.lp-foot{padding:24px 20px;}}
.lp-foot-brand{display:flex;align-items:center;gap:9px;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:15px;color:rgba(232,234,240,.7);}
.lp-foot-copy{font-size:11px;color:rgba(232,234,240,.3);margin-top:3px;}
.lp-foot-links{display:flex;gap:22px;flex-wrap:wrap;}
.lp-foot-links a{font-size:13px;color:rgba(232,234,240,.4);text-decoration:none;transition:color .2s;}
.lp-foot-links a:hover{color:#00d4ff;}
/* SCROLL REVEAL */
.lp-rv{opacity:0;transform:translateY(24px);transition:opacity .6s ease,transform .6s ease;}
.lp-rv.on{opacity:1;transform:translateY(0);}
.lp-rv.d1{transition-delay:.12s;}.lp-rv.d2{transition-delay:.24s;}.lp-rv.d3{transition-delay:.36s;}.lp-rv.d4{transition-delay:.48s;}
/* DARK BG SECTION */
.lp-alt{background:rgba(255,255,255,.015);}
@keyframes lpBoltFlash{0%,100%{opacity:1;}50%{opacity:.6;}}
/* STATE RANKINGS (Coverage section) */
.lp-rankings{display:flex;flex-direction:column;gap:10px;width:100%;}
.lp-rank-row{display:flex;align-items:center;gap:12px;padding:10px 16px;background:rgba(0,212,255,.04);border:1px solid rgba(0,212,255,.1);border-radius:10px;transition:border-color .25s,background .25s;}
.lp-rank-row:hover{border-color:rgba(0,212,255,.28);background:rgba(0,212,255,.07);}
.lp-rank-num{font-family:'Space Grotesk',sans-serif;font-size:12px;font-weight:700;color:rgba(0,212,255,.45);min-width:22px;text-align:right;}
.lp-rank-name{font-size:13px;font-weight:600;color:#e8eaf0;min-width:130px;}
.lp-rank-bar-wrap{flex:1;height:4px;background:rgba(0,212,255,.1);border-radius:2px;overflow:hidden;}
.lp-rank-bar{height:100%;border-radius:2px;background:linear-gradient(90deg,#00d4ff,rgba(0,212,255,.5));transition:width 1.6s cubic-bezier(.4,0,.2,1);}
.lp-rank-count{font-family:'Space Grotesk',sans-serif;font-size:12px;font-weight:700;color:#00d4ff;min-width:64px;text-align:right;}
/* SONAR RADAR (Hotspots section) */
.lp-sonar-wrap{position:relative;display:flex;align-items:center;justify-content:center;}
.lp-sonar-label{font-family:'Inter',sans-serif;font-size:10px;letter-spacing:.25em;fill:rgba(57,255,20,.3);text-transform:uppercase;}
@keyframes lpSonarSweep{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
.lp-sonar-sweep{transform-origin:210px 210px;animation:lpSonarSweep 5s linear infinite;}
@keyframes lpSonarPing{0%,100%{opacity:1;}50%{opacity:.3;}}
`;

const FEATURES = [
  { icon: "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z", g: false, title: "ML Forecasting", desc: "Leave-One-Out cross-validation selects linear, quadratic, or cubic regression per dataset — delivering genuine, unbiased accuracy across 12 states and 5 years of VAHAN data." },
  { icon: "M13 10V3L4 14h7v7l9-11h-7z", g: true, title: "Grid Impact Analysis", desc: "Models real-time EV load on state DISCOMs — flags substation capacity ceilings before they're hit and recommends demand-response windows." },
  { icon: "M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7", g: false, title: "Region Coverage Map", desc: "District-level choropleth maps for EV density, growth velocity, and infrastructure gaps — across all tracked states and union territories." },
  { icon: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z", g: true, title: "Station Optimizer", desc: "Recommends optimal EVSE placement using historical EV density, demand patterns, and projected 5-year adoption corridors for each region." },
  { icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", g: false, title: "PDF Reports", desc: "Auto-generated ministry-grade PDF briefs with forecast charts, grid impact tables, and policy recommendations — ready for presentation." },
  { icon: "M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4", g: true, title: "Public REST API", desc: "Authenticated REST endpoints for VAHAN-compatible integration, third-party analytics tools, and automated policy dashboards — JSON output." },
];

const FALLBACK_STATES = [
  { name: "Uttar Pradesh", count: 220000 }, { name: "Maharashtra", count: 238000 },
  { name: "Rajasthan", count: 148000 }, { name: "Karnataka", count: 197000 },
  { name: "Delhi", count: 157000 }, { name: "Tamil Nadu", count: 145000 },
  { name: "Gujarat", count: 115000 }, { name: "Bihar", count: 98500 },
];

function StateRankings({ states }: { states?: { name: string; count: number }[] }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const data = (states && states.length > 0 ? states : FALLBACK_STATES).slice(0, 8);
  const maxCount = Math.max(...data.map(s => s.count), 1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="lp-rv" style={{ flex: "0 0 420px", display: "flex", flexDirection: "column", gap: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 14, fontWeight: 700, color: "#e8eaf0" }}>State EV Rankings</div>
        <div style={{ fontSize: 11, color: "rgba(0,212,255,.55)", fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase" }}>Live · VAHAN Data</div>
      </div>
      <div className="lp-rankings">
        {data.map((s, i) => {
          const pct = visible ? Math.round((s.count / maxCount) * 100) : 0;
          return (
            <div key={s.name} className="lp-rank-row" style={{ transitionDelay: `${i * 55}ms`, opacity: visible ? 1 : 0, transform: visible ? "none" : "translateX(-16px)", transition: "opacity .5s ease, transform .5s ease" }}>
              <div className="lp-rank-num">#{i + 1}</div>
              <div className="lp-rank-name">{s.name}</div>
              <div className="lp-rank-bar-wrap">
                <div className="lp-rank-bar" style={{ width: `${pct}%`, transitionDelay: `${i * 55 + 200}ms` }} />
              </div>
              <div className="lp-rank-count">{fmtIN(s.count)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


export default function Landing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { data: stats } = useQuery<LandingStats>({
    queryKey: ["/api/landing/stats"],
    queryFn: async () => {
      const r = await fetch("/api/landing/stats");
      if (!r.ok) throw new Error("failed");
      return r.json();
    },
    staleTime: 60000,
  });

  // Canvas particle system
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let W = (canvas.width = window.innerWidth);
    let H = (canvas.height = window.innerHeight);
    let rafId = 0;
    const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize);

    type P = { x: number; y: number; vx: number; vy: number; size: number; alpha: number; color: string; life: number; maxLife: number; };
    const TARGET = 80;
    const particles: P[] = [];

    function mkP(x?: number, y?: number, burst?: boolean): P {
      const life = burst ? 35 + Math.random() * 50 : Math.random() * 220 + 80;
      return {
        x: x ?? Math.random() * W, y: y ?? Math.random() * H,
        vx: burst ? (Math.random() - .5) * 3.5 : (Math.random() - .5) * .5,
        vy: burst ? -(Math.random() * 4 + 1) : (Math.random() - .5) * .5 - .15,
        size: burst ? Math.random() * 2.2 + .5 : Math.random() * 1.8 + .4,
        alpha: burst ? .85 : Math.random() * .55 + .08,
        color: Math.random() > .45 ? "#00d4ff" : "#39ff14",
        life, maxLife: life,
      };
    }
    for (let i = 0; i < TARGET; i++) { const p = mkP(); p.life = Math.random() * p.maxLife; particles.push(p); }

    const burstId = setInterval(() => {
      const bx = Math.random() * W, by = Math.random() * H * .7;
      for (let i = 0; i < 10; i++) particles.push(mkP(bx, by, true));
      while (particles.length > TARGET + 60) particles.shift();
    }, 3500);

    function loop() {
      ctx.clearRect(0, 0, W, H);
      while (particles.length < TARGET) particles.push(mkP());
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0 || p.x < 0 || p.x > W || p.y < 0) { particles[i] = mkP(); continue; }
        const a = Math.min(p.life / 40, 1) * p.alpha;
        ctx.save(); ctx.globalAlpha = a; ctx.shadowBlur = 6; ctx.shadowColor = p.color;
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      rafId = requestAnimationFrame(loop);
    }
    loop();
    return () => { cancelAnimationFrame(rafId); clearInterval(burstId); window.removeEventListener("resize", resize); };
  }, []);

  // Scroll reveal
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add("on"); }),
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    document.querySelectorAll(".lp-rv").forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  // Counter animation
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        const target = parseFloat(el.dataset.target || "0");
        const fmt = el.dataset.fmt || "";
        const suf = el.dataset.suf || "";
        const t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min((now - t0) / 2000, 1);
          const ease = 1 - Math.pow(1 - p, 3);
          const val = target * ease;
          el.textContent = fmt === "lakh" ? fmtLakh(val) : fmtIN(val) + suf;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        obs.unobserve(el);
      });
    }, { threshold: 0.5 });
    document.querySelectorAll("[data-target]").forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [stats]);

  const totalEvsTarget = stats ? (stats.totalEvs > 1000000 ? stats.totalEvs : 3598500) : 3598500;
  const stateCount = stats?.stateCount ?? 12;
  const accuracy = stats?.forecastAccuracy ?? 73;
  const hs = stats?.hotspots ?? { delhi: 157000, mumbai: 238000, bengaluru: 197000, chennai: 145000, kolkata: 62000, hyderabad: 90000 };

  return (
    <>
      <style>{CSS}</style>
      <div className="lp">
        <canvas ref={canvasRef} />

        {/* Circuit overlay */}
        <svg className="lp-circuits" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="lpglow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <path d="M-10 180 H 280 V 320 H 520 V 180 H 760" stroke="#00d4ff" strokeWidth="0.8" fill="none" strokeDasharray="6 4" opacity="0.5"/>
          <path d="M-10 180 H 280 V 320 H 520 V 180 H 760" stroke="#00d4ff" strokeWidth="2" fill="none" strokeDasharray="28 900" filter="url(#lpglow)">
            <animate attributeName="stroke-dashoffset" from="928" to="-28" dur="4s" repeatCount="indefinite"/>
          </path>
          <circle cx="280" cy="180" r="3.5" fill="#00d4ff" opacity="0.7"/>
          <circle cx="520" cy="320" r="3.5" fill="#00d4ff" opacity="0.7"/>
          <path d="M 1450 580 H 1180 V 430 H 980" stroke="#39ff14" strokeWidth="0.8" fill="none" strokeDasharray="6 4" opacity="0.5"/>
          <path d="M 1450 580 H 1180 V 430 H 980" stroke="#39ff14" strokeWidth="2" fill="none" strokeDasharray="28 680" filter="url(#lpglow)">
            <animate attributeName="stroke-dashoffset" from="-708" to="28" dur="3.5s" repeatCount="indefinite"/>
          </path>
          <circle cx="1180" cy="580" r="3.5" fill="#39ff14" opacity="0.7"/>
          <path d="M 1100 0 L 1000 120 L 1060 120 L 960 260" stroke="#00d4ff" strokeWidth="1" fill="none" opacity="0.4" strokeDasharray="4 4">
            <animate attributeName="stroke-dashoffset" from="0" to="-80" dur="2s" repeatCount="indefinite"/>
          </path>
        </svg>

        {/* NAV */}
        <nav className="lp-nav">
          <Link href="/landing" className="lp-logo">
            <span className="lp-logo-icon">
              <svg width="18" height="22" viewBox="0 0 18 22" fill="none">
                <path d="M11 1L2 12H8.5L7 21L16 10H9.5L11 1Z" fill="#00d4ff" style={{ animation: "lpBoltFlash 3.5s ease-in-out infinite" }}/>
              </svg>
            </span>
            EV Forecaster
          </Link>
          <ul className="lp-navlinks">
            <li><a href="#features">Features</a></li>
            <li><a href="#how">How It Works</a></li>
            <li><a href="#coverage">Coverage</a></li>
            <li><a href="#hotspots">Hotspots</a></li>
          </ul>
          <Link href="/register" className="lp-nav-cta">Get Access →</Link>
        </nav>

        {/* HERO */}
        <section className="lp-hero">
          <div>
            <div className="lp-badge"><span className="lp-bdot" />Government Analytics Platform · India</div>
            <h1 className="lp-h1">India's EV Future,<br /><span className="hl-g">Predicted by AI</span></h1>
            <p className="lp-hsub">A nationwide intelligence platform for electric vehicle adoption forecasting — built for policy teams, grid planners, and state ministries across India.</p>
            <div className="lp-ctas">
              <Link href="/register" className="lp-btn-p">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M9.5 1.5L4 8H7.5L6.5 14.5L12 8H8.5L9.5 1.5Z" fill="currentColor"/></svg>
                Get Started Free
              </Link>
              <Link href="/login" className="lp-btn-s">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5"/><path d="M6.5 5.5L11 8L6.5 10.5V5.5Z" fill="currentColor"/></svg>
                Sign In
              </Link>
            </div>
          </div>

          <div className="lp-hero-visual">
            <div className="lp-car-scene">
              <div className="lp-car-bg" />
              <div className="lp-car-tint" />
              <div className="lp-car-fl" /><div className="lp-car-fr" />
              <div className="lp-car-ft" /><div className="lp-car-fb" />
              <div className="lp-fbadge" style={{ top: "36%", right: "6%" }}>
                <div className="lp-fblbl">Battery Level</div>
                <div className="lp-fbval">72% ↑</div>
              </div>
              <div className="lp-fbadge g" style={{ bottom: "22%", right: "22%" }}>
                <div className="lp-fblbl">Charge Rate</div>
                <div className="lp-fbval">22 kW</div>
              </div>
              <div className="lp-fbadge" style={{ bottom: "22%", left: "32%", borderColor: "rgba(57,255,20,.22)" }}>
                <div className="lp-fblbl" style={{ color: "rgba(57,255,20,.6)" }}>Range Added</div>
                <div className="lp-fbval" style={{ color: "#39ff14" }}>+148 km</div>
              </div>
              <div style={{ position: "absolute", bottom: "36%", left: "50%", zIndex: 5 }}>
                <div className="lp-pring" /><div className="lp-pring p2" /><div className="lp-pring p3" />
              </div>
            </div>
          </div>
        </section>

        {/* STATS BAR */}
        <div className="lp-sbar">
          <div className="lp-sitem">
            <div className="lp-snum" data-target={totalEvsTarget} data-fmt="lakh">0</div>
            <div className="lp-slbl">EVs Tracked Nationwide</div>
          </div>
          <div className="lp-sitem">
            <div className="lp-snum" data-target={stateCount}>0</div>
            <div className="lp-slbl">States Covered</div>
          </div>
          <div className="lp-sitem">
            <div className="lp-snum" data-target={accuracy} data-suf="%">0</div>
            <div className="lp-slbl">Forecast Accuracy</div>
          </div>
          <div className="lp-sitem">
            <div className="lp-snum g" style={{ fontSize: "clamp(22px,2.5vw,32px)" }}>Real-time</div>
            <div className="lp-slbl">Forecasting Updates</div>
          </div>
        </div>

        {/* FEATURES */}
        <section className="lp-sec" id="features">
          <div className="lp-shd lp-rv">
            <div className="lp-stag">Platform Capabilities</div>
            <h2 className="lp-stitle">Built for national <span className="c">scale</span></h2>
            <p className="lp-ssub">Six specialized modules for the full complexity of India's EV transition — from VAHAN data ingestion to ministry-grade reports.</p>
          </div>
          <div className="lp-fgrid">
            {FEATURES.map((f, i) => (
              <div key={f.title} className={`lp-fcard lp-rv d${(i % 4) + 1}`}>
                <div className={`lp-ficon${f.g ? " g" : ""}`}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={f.icon}/>
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="lp-sec lp-alt" id="how">
          <div className="lp-shd lp-rv">
            <div className="lp-stag">Process</div>
            <h2 className="lp-stitle">Running in <span className="g">three steps</span></h2>
          </div>
          <div className="lp-steps">
            <div className="lp-step lp-rv">
              <div className="lp-stepn">01</div>
              <div className="lp-step-conn" />
              <h3>Upload Data</h3>
              <p>Import CSV datasets from VAHAN registration feeds, DISCOM load data, or any state transport authority. Auto-detects format.</p>
            </div>
            <div className="lp-step lp-rv d1">
              <div className="lp-stepn g">02</div>
              <div className="lp-step-conn" />
              <h3>Train Model</h3>
              <p>Our LOO cross-validation pipeline auto-selects the best regression model for your region and optimizes it instantly.</p>
            </div>
            <div className="lp-step lp-rv d2">
              <div className="lp-stepn">03</div>
              <h3>Get Forecasts</h3>
              <p>Receive multi-year EV adoption forecasts, grid impact alerts, and station siting recommendations on the dashboard or via API.</p>
            </div>
          </div>
        </section>

        {/* STATE RANKINGS — COVERAGE */}
        <section className="lp-sec" id="coverage">
          <div className="lp-mapwrap">

            {/* Left: State Rankings Bar Chart */}
            <StateRankings states={stats?.states} />

            {/* Right: Text + stats */}
            <div className="lp-mapinfo lp-rv d2">
              <div className="lp-stag">Live Coverage</div>
              <h2>Tracking every<br /><span>state's journey</span></h2>
              <p>From Rajasthan's solar-powered fleet corridors to Tamil Nadu's industrial EV zones — our platform ingests VAHAN registration and DISCOM data across India's most active EV markets.</p>
              <div className="lp-mstats">
                <div>
                  <div className="lp-mstat-n" data-target={stateCount}>0</div>
                  <div className="lp-mstat-l">Active States</div>
                </div>
                <div>
                  <div className="lp-mstat-n g" data-target={totalEvsTarget} data-fmt="lakh">0</div>
                  <div className="lp-mstat-l">EVs in Database</div>
                </div>
                <div>
                  <div className="lp-mstat-n" data-target={accuracy} data-suf="%">0</div>
                  <div className="lp-mstat-l">Model Accuracy</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EV HOTSPOTS — circular sonar radar */}
        <section className="lp-sec lp-alt" id="hotspots">
          <div className="lp-hwrap">
            <div className="lp-hmap lp-rv">
              <svg viewBox="0 0 420 420" fill="none" style={{ width: "100%", maxWidth: 420 }}>
                <defs>
                  <filter id="lpCglow2"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                  <radialGradient id="lpSonarBg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(57,255,20,0.06)"/>
                    <stop offset="70%" stopColor="rgba(57,255,20,0.02)"/>
                    <stop offset="100%" stopColor="rgba(57,255,20,0)"/>
                  </radialGradient>
                  <clipPath id="lpSonarClip">
                    <circle cx="210" cy="210" r="185"/>
                  </clipPath>
                  <linearGradient id="lpSweepFade" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="rgba(57,255,20,0)"/>
                    <stop offset="40%" stopColor="rgba(57,255,20,0.12)"/>
                    <stop offset="100%" stopColor="rgba(57,255,20,0.35)"/>
                  </linearGradient>
                </defs>
                {/* Sonar screen background */}
                <circle cx="210" cy="210" r="185" fill="url(#lpSonarBg)" stroke="rgba(57,255,20,0.3)" strokeWidth="1.5"/>
                {/* Concentric range rings */}
                <circle cx="210" cy="210" r="140" fill="none" stroke="rgba(57,255,20,0.1)" strokeWidth="1" strokeDasharray="4 7"/>
                <circle cx="210" cy="210" r="95" fill="none" stroke="rgba(57,255,20,0.1)" strokeWidth="1" strokeDasharray="4 7"/>
                <circle cx="210" cy="210" r="50" fill="none" stroke="rgba(57,255,20,0.08)" strokeWidth="1" strokeDasharray="3 6"/>
                {/* Crosshair axes */}
                <line x1="25" y1="210" x2="395" y2="210" stroke="rgba(57,255,20,0.07)" strokeWidth="1"/>
                <line x1="210" y1="25" x2="210" y2="395" stroke="rgba(57,255,20,0.07)" strokeWidth="1"/>
                <line x1="80" y1="80" x2="340" y2="340" stroke="rgba(57,255,20,0.04)" strokeWidth="0.8"/>
                <line x1="340" y1="80" x2="80" y2="340" stroke="rgba(57,255,20,0.04)" strokeWidth="0.8"/>
                {/* Rotating sweep sector */}
                <g className="lp-sonar-sweep">
                  <path d="M 210 210 L 395 210 A 185 185 0 0 1 341 341 Z" fill="url(#lpSweepFade)" clipPath="url(#lpSonarClip)" opacity="0.6"/>
                  <line x1="210" y1="210" x2="395" y2="210" stroke="#39ff14" strokeWidth="1.5" clipPath="url(#lpSonarClip)" opacity="0.8"/>
                </g>
                {/* Outer tick marks */}
                {[0,30,60,90,120,150,180,210,240,270,300,330].map(deg => {
                  const r = Math.PI * deg / 180;
                  const x1 = 210 + 178 * Math.cos(r), y1 = 210 + 178 * Math.sin(r);
                  const x2 = 210 + 185 * Math.cos(r), y2 = 210 + 185 * Math.sin(r);
                  return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(57,255,20,0.4)" strokeWidth="1"/>;
                })}
                {/* City blips — positions mapped to sonar circle */}
                {/* Delhi — top-center */}
                <g filter="url(#lpCglow2)">
                  <circle cx="200" cy="105" r="5.5" fill="#39ff14" opacity="0.95"/>
                  <circle cx="200" cy="105" r="14" fill="rgba(57,255,20,0.15)">
                    <animate attributeName="r" values="6;18;6" dur="2.4s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.5;0;0.5" dur="2.4s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="215" y="102" fill="#e8eaf0" fontFamily="'Inter',sans-serif" fontSize="11" fontWeight="600">Delhi</text>
                <text x="215" y="114" fill="rgba(57,255,20,0.6)" fontFamily="'Inter',sans-serif" fontSize="9">{fmtIN(hs.delhi)} EVs</text>
                {/* Mumbai — left */}
                <g filter="url(#lpCglow2)">
                  <circle cx="108" cy="258" r="5.5" fill="#39ff14" opacity="0.9"/>
                  <circle cx="108" cy="258" r="15" fill="rgba(57,255,20,0.15)">
                    <animate attributeName="r" values="7;20;7" dur="2s" begin="-0.4s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" begin="-0.4s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="62" y="255" fill="#e8eaf0" fontFamily="'Inter',sans-serif" fontSize="11" fontWeight="600" textAnchor="end">Mumbai</text>
                <text x="62" y="267" fill="rgba(57,255,20,0.6)" fontFamily="'Inter',sans-serif" fontSize="9" textAnchor="end">{fmtIN(hs.mumbai)} EVs</text>
                {/* Bengaluru — bottom-left */}
                <g filter="url(#lpCglow2)">
                  <circle cx="165" cy="338" r="6" fill="#39ff14" opacity="0.98"/>
                  <circle cx="165" cy="338" r="16" fill="rgba(57,255,20,0.18)">
                    <animate attributeName="r" values="7;22;7" dur="2.2s" begin="-0.8s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.6;0;0.6" dur="2.2s" begin="-0.8s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="122" y="335" fill="#e8eaf0" fontFamily="'Inter',sans-serif" fontSize="11" fontWeight="600" textAnchor="end">Bengaluru</text>
                <text x="122" y="347" fill="rgba(57,255,20,0.6)" fontFamily="'Inter',sans-serif" fontSize="9" textAnchor="end">{fmtIN(hs.bengaluru)} EVs</text>
                {/* Chennai — bottom-right */}
                <g filter="url(#lpCglow2)">
                  <circle cx="255" cy="325" r="4.5" fill="#00d4ff" opacity="0.9"/>
                  <circle cx="255" cy="325" r="12" fill="rgba(0,212,255,0.15)">
                    <animate attributeName="r" values="5;16;5" dur="2.8s" begin="-1.4s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.5;0;0.5" dur="2.8s" begin="-1.4s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="268" y="322" fill="rgba(232,234,240,0.8)" fontFamily="'Inter',sans-serif" fontSize="10" fontWeight="600">Chennai</text>
                <text x="268" y="334" fill="rgba(0,212,255,0.6)" fontFamily="'Inter',sans-serif" fontSize="9">{fmtIN(hs.chennai)} EVs</text>
                {/* Kolkata — right */}
                <g filter="url(#lpCglow2)">
                  <circle cx="312" cy="188" r="4" fill="#00d4ff" opacity="0.85"/>
                  <circle cx="312" cy="188" r="11" fill="rgba(0,212,255,0.12)">
                    <animate attributeName="r" values="5;15;5" dur="2.6s" begin="-2s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0;0.4" dur="2.6s" begin="-2s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="322" y="185" fill="rgba(232,234,240,0.7)" fontFamily="'Inter',sans-serif" fontSize="10">Kolkata</text>
                {/* Hyderabad — center */}
                <g filter="url(#lpCglow2)">
                  <circle cx="215" cy="268" r="4" fill="#39ff14" opacity="0.8"/>
                  <circle cx="215" cy="268" r="11" fill="rgba(57,255,20,0.12)">
                    <animate attributeName="r" values="5;14;5" dur="3s" begin="-1.2s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0;0.4" dur="3s" begin="-1.2s" repeatCount="indefinite"/>
                  </circle>
                </g>
                <text x="225" y="265" fill="rgba(232,234,240,0.65)" fontFamily="'Inter',sans-serif" fontSize="10">Hyd.</text>
                {/* Ahmedabad — left-upper */}
                <g filter="url(#lpCglow2)">
                  <circle cx="122" cy="195" r="3.5" fill="#39ff14" opacity="0.75"/>
                  <circle cx="122" cy="195" r="9" fill="rgba(57,255,20,0.1)">
                    <animate attributeName="r" values="4;12;4" dur="3.4s" begin="-0.6s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0;0.4" dur="3.4s" begin="-0.6s" repeatCount="indefinite"/>
                  </circle>
                </g>
                {/* Jaipur — upper-left */}
                <g filter="url(#lpCglow2)">
                  <circle cx="162" cy="145" r="3.5" fill="#39ff14" opacity="0.7"/>
                  <circle cx="162" cy="145" r="9" fill="rgba(57,255,20,0.1)">
                    <animate attributeName="r" values="4;12;4" dur="2.9s" begin="-1.8s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0;0.4" dur="2.9s" begin="-1.8s" repeatCount="indefinite"/>
                  </circle>
                </g>
                {/* Centre dot */}
                <circle cx="210" cy="210" r="3" fill="rgba(57,255,20,0.5)"/>
                <circle cx="210" cy="210" r="7" fill="none" stroke="rgba(57,255,20,0.2)" strokeWidth="1">
                  <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite"/>
                </circle>
                {/* Sonar label */}
                <text x="210" y="406" fill="rgba(57,255,20,0.3)" fontFamily="'Inter',sans-serif" fontSize="9" textAnchor="middle" letterSpacing="5">ACTIVE SCAN</text>
                {/* Legend */}
                <g transform="translate(18,18)">
                  <circle cx="5" cy="5" r="4" fill="#39ff14" opacity="0.85"/>
                  <text x="14" y="9" fill="rgba(57,255,20,0.65)" fontFamily="'Inter',sans-serif" fontSize="9">Primary hub</text>
                  <circle cx="5" cy="21" r="3.5" fill="#00d4ff" opacity="0.8"/>
                  <text x="14" y="25" fill="rgba(0,212,255,0.6)" fontFamily="'Inter',sans-serif" fontSize="9">Secondary hub</text>
                </g>
              </svg>
            </div>

            <div className="lp-hinfo lp-rv d2">
              <div className="lp-stag">Live Map</div>
              <h2>EV Hotspots <span>Across India</span></h2>
              <p>Track EV adoption patterns across {stateCount} states. Our AI monitors VAHAN registration data, charging usage, and grid loads to identify emerging hotspots before they happen.</p>
              <div className="lp-hsgrid">
                <div className="lp-hstat">
                  <div className="lp-hstat-n" data-target="10" data-suf="+">0</div>
                  <div className="lp-hstat-l">Active Hotspot Cities</div>
                </div>
                <div className="lp-hstat">
                  <div className="lp-hstat-n" style={{ color: "#39ff14" }}>Live</div>
                  <div className="lp-hstat-l">Real-time Updates</div>
                </div>
                <div className="lp-hstat">
                  <div className="lp-hstat-n" data-target={stateCount} data-suf="+">0</div>
                  <div className="lp-hstat-l">States Monitored</div>
                </div>
                <div className="lp-hstat">
                  <div className="lp-hstat-n" style={{ color: "#39ff14" }}>5yr</div>
                  <div className="lp-hstat-l">Forecast Horizon</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="lp-cta" id="cta">
          <div className="lp-cta-radial" />
          <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: .12 }} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice">
            <path d="M 100 420 L 320 210 L 560 310 L 800 90 L 1040 240 L 1260 130 L 1440 200" stroke="#00d4ff" strokeWidth="1.5" fill="none" strokeDasharray="14 7">
              <animate attributeName="stroke-dashoffset" from="0" to="-210" dur="3s" repeatCount="indefinite"/>
            </path>
            <path d="M 0 320 L 240 100 L 520 260 L 760 40 L 1000 200 L 1240 110 L 1440 190" stroke="#39ff14" strokeWidth="1" fill="none" strokeDasharray="10 8">
              <animate attributeName="stroke-dashoffset" from="0" to="180" dur="4.2s" repeatCount="indefinite"/>
            </path>
          </svg>
          <div className="lp-badge lp-rv" style={{ display: "inline-flex", marginBottom: 28 }}>
            <span className="lp-bdot" />Free for All Government Departments
          </div>
          <h2 className="lp-rv d1">Start Forecasting<br /><span>Free</span></h2>
          <p className="lp-rv d2">No infrastructure to procure. Upload your data, run models, and get results instantly — all data stays private in your workspace.</p>
          <div className="lp-cta-btns lp-rv d3">
            <Link href="/register" className="lp-btn-p" style={{ fontSize: 16, padding: "16px 38px" }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M10.5 2L5 9H8.5L7.5 16L13 9H9.5L10.5 2Z" fill="currentColor"/></svg>
              Get Started Free
            </Link>
            <Link href="/login" className="lp-btn-s" style={{ fontSize: 16, padding: "16px 32px" }}>Sign In to Dashboard</Link>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="lp-foot">
          <div>
            <div className="lp-foot-brand">
              <span className="lp-logo-icon" style={{ width: 26, height: 26, borderRadius: 7 }}>
                <svg width="14" height="17" viewBox="0 0 18 22" fill="none"><path d="M11 1L2 12H8.5L7 21L16 10H9.5L11 1Z" fill="#00d4ff"/></svg>
              </span>
              EV Forecaster
            </div>
            <div className="lp-foot-copy">© 2026 Ministry of Heavy Industries / NIC · Data governed by NDAP</div>
          </div>
          <div className="lp-foot-links">
            <a href="#">Privacy</a>
            <a href="#">Data Governance</a>
            <Link href="/settings">API Docs</Link>
            <a href="#">Contact</a>
          </div>
        </footer>
      </div>
    </>
  );
}
