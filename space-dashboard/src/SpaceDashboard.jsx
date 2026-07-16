import { useState, useEffect, useRef, useCallback } from "react";
import useSpaceData from "./hooks/useSpaceData";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import {
  LayoutDashboard, Satellite, Trash2, Bell, Activity, Brain, Globe,
  FileText, Settings, Users, Wifi, AlertTriangle, ChevronDown, ChevronUp,
  Maximize2, Minimize2, Radio, Shield, TrendingUp, ArrowUpRight, Target,
  Navigation, Cpu, Clock, X, Check, RefreshCw, Filter, Download,
  Search, Plus, Edit2, Trash, Eye, Power, Zap, Database, Lock,
  Unlock, ToggleLeft, ToggleRight, Send, ChevronRight, Info,
  AlertCircle, CheckCircle, Pause, Play, RotateCcw, Map, BarChart2,
  Moon, Sun, Sliders, UserPlus, LogOut, ExternalLink, Layers
} from "lucide-react";

/* ─── CONSTANTS ─────────────────────────────────────── */
const C = { cyan:"#00e5ff", red:"#ff1744", orange:"#ff6d00", yellow:"#ffd600",
            green:"#00e676", purple:"#7c4dff", blue:"#2979ff", pink:"#f50057" };

/* ─── GLOBAL CSS ─────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;700;900&family=Exo+2:wght@300;400;500;600&family=Share+Tech+Mono&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#020b18;overflow:hidden;}
  ::-webkit-scrollbar{width:4px;height:4px;}
  ::-webkit-scrollbar-track{background:#0a1628;}
  ::-webkit-scrollbar-thumb{background:#00e5ff33;border-radius:2px;}
  ::-webkit-scrollbar-thumb:hover{background:#00e5ff66;}
  .orb{font-family:'Orbitron',monospace;}
  .exo{font-family:'Exo 2',sans-serif;}
  .mono{font-family:'Share Tech Mono',monospace;}
  @keyframes pulse-ring{0%{transform:scale(.8);opacity:1;}100%{transform:scale(2.4);opacity:0;}}
  @keyframes blink{0%,100%{opacity:1;}50%{opacity:.15;}}
  @keyframes spin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}
  @keyframes float{0%,100%{transform:translateY(0);}50%{transform:translateY(-6px);}}
  @keyframes slide-in-right{from{opacity:0;transform:translateX(20px);}to{opacity:1;transform:translateX(0);}}
  @keyframes slide-in-up{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
  @keyframes fade-in{from{opacity:0;}to{opacity:1;}}
  @keyframes glow-pulse{0%,100%{box-shadow:0 0 8px #00e5ff33,0 0 20px #00e5ff11;}50%{box-shadow:0 0 20px #00e5ff77,0 0 40px #00e5ff33;}}
  @keyframes row-in{from{opacity:0;transform:translateX(-8px);}to{opacity:1;transform:translateX(0);}}
  .pulse-dot::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;animation:pulse-ring 1.6s ease-out infinite;}
  .blink{animation:blink 1.4s infinite;}
  .spin{animation:spin .7s linear infinite;}
  .float{animation:float 4s ease-in-out infinite;}
  .nav-item{transition:all .18s;cursor:pointer;border-left:2px solid transparent;}
  .nav-item:hover{background:rgba(0,229,255,.07);border-left-color:#00e5ff55;}
  .nav-item.active{background:rgba(0,229,255,.12);border-left-color:#00e5ff;}
  .btn{cursor:pointer;transition:all .18s;border:none;background:none;}
  .btn:hover{opacity:.85;}
  .icon-btn{cursor:pointer;transition:all .18s;display:flex;align-items:center;justify-content:center;}
  .icon-btn:hover{transform:scale(1.08);}
  .card{transition:all .2s;}
  .card:hover{transform:translateY(-2px);}
  .slide-in{animation:slide-in-right .3s ease forwards;}
  .slide-up{animation:slide-in-up .3s ease forwards;}
  .fade-in{animation:fade-in .3s ease forwards;}
  .row-in{animation:row-in .25s ease forwards;}
  .glow{animation:glow-pulse 3s ease-in-out infinite;}
  input,select,textarea{font-family:'Exo 2',sans-serif;outline:none;}
  input[type=range]{accent-color:#00e5ff;cursor:pointer;}
  input[type=checkbox]{accent-color:#00e5ff;cursor:pointer;width:14px;height:14px;}
  .overlay{position:fixed;inset:0;background:rgba(0,5,15,.75);backdrop-filter:blur(4px);z-index:200;display:flex;align-items:center;justify-content:center;}
  .modal{background:rgba(2,18,38,.97);border:1px solid #00e5ff22;border-radius:14px;padding:24px;max-width:560px;width:95%;box-shadow:0 0 60px rgba(0,229,255,.1),0 40px 80px rgba(0,0,0,.6);}
  .notif-panel{position:absolute;top:52px;right:0;width:320px;background:rgba(2,15,32,.98);border:1px solid #00e5ff22;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6);z-index:150;overflow:hidden;}
  .table-row{border-bottom:1px solid #00e5ff08;transition:background .15s;}
  .table-row:hover{background:rgba(0,229,255,.04);}
  .tag{display:inline-flex;align-items:center;padding:2px 8px;border-radius:4px;font-size:9px;font-family:'Orbitron',monospace;font-weight:600;letter-spacing:.5px;}
  .progress-bar{height:4px;border-radius:2px;background:#0a1e30;overflow:hidden;}
  .progress-fill{height:100%;border-radius:2px;transition:width .6s ease;}
  .search-input{background:rgba(0,20,45,.7);border:1px solid #00e5ff22;border-radius:7px;padding:7px 12px 7px 34px;color:#d0eeff;font-size:12px;width:200px;transition:all .2s;}
  .search-input:focus{border-color:#00e5ff66;width:240px;}
  .action-btn{padding:6px 14px;border-radius:7px;font-size:11px;font-family:'Orbitron';cursor:pointer;transition:all .2s;border:1px solid;}
  .page-container{padding:16px;overflow-y:auto;height:100%;animation:fade-in .25s ease;}
`;

/* ─── STATIC FALLBACK DATA (used if API is unavailable) ─ */
const REPORTS = [
  {id:"RPT-2025-042",title:"Monthly Collision Risk Report",date:"2025-05-01",type:"Risk",status:"Final",size:"2.4 MB"},
  {id:"RPT-2025-039",title:"SAT-ALPHA-7 Orbit Analysis",date:"2025-04-28",type:"Orbit",status:"Final",size:"1.1 MB"},
  {id:"RPT-2025-035",title:"Debris Field Survey — Sector 7B",date:"2025-04-15",type:"Debris",status:"Final",size:"4.8 MB"},
  {id:"RPT-2025-031",title:"System Health Q1 2025",date:"2025-04-01",type:"Health",status:"Final",size:"3.2 MB"},
  {id:"RPT-2025-028",title:"AI Model Accuracy Assessment",date:"2025-03-22",type:"AI",status:"Draft",size:"0.9 MB"},
  {id:"RPT-2025-019",title:"Annual Mission Control Review",date:"2025-02-28",type:"Mission",status:"Final",size:"8.7 MB"},
];

const USERS_DATA = [
  {id:1,name:"Alex Jordan",username:"admin",role:"Mission Control",access:"Full",status:"Online",last:"Just now",avatar:"AJ"},
  {id:2,name:"Sam Rivera",username:"operator",role:"Satellite Operator",access:"Operator",status:"Online",last:"5 min ago",avatar:"SR"},
  {id:3,name:"Dr. Priya Singh",username:"p.singh",role:"Orbit Analyst",access:"Analyst",status:"Offline",last:"2 hr ago",avatar:"PS"},
  {id:4,name:"Marco Chen",username:"m.chen",role:"AI Specialist",access:"Analyst",status:"Away",last:"45 min ago",avatar:"MC"},
  {id:5,name:"Leila Nazari",username:"l.nazari",role:"Systems Engineer",access:"Operator",status:"Online",last:"12 min ago",avatar:"LN"},
];

const genVelData = () => {
  const times = ["10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30","14:00","14:30"];
  return times.map(t => ({ time:t, velocity: +(6.5+Math.random()*2.5).toFixed(2), altitude: +(490+Math.random()*80).toFixed(0) }));
};

/* ─── SMALL HELPERS ──────────────────────────────────── */
const Divider = () => <div style={{height:1,background:"#00e5ff0a",margin:"2px 0"}}/>;

const Tag = ({label, color, bg}) => (
  <span className="tag" style={{color, background: bg || color+"18", border:`1px solid ${color}33`}}>{label}</span>
);

const IconBtn = ({icon:Icon, onClick, color=C.cyan, size=14, title, danger}) => (
  <button title={title} onClick={onClick} className="icon-btn" style={{
    background: danger?"rgba(255,23,68,.08)":"rgba(0,229,255,.07)",
    border:`1px solid ${danger?"#ff174422":"#00e5ff22"}`,
    borderRadius:6, width:28, height:28, flexShrink:0
  }}>
    <Icon size={size} color={danger?C.red:color}/>
  </button>
);

const GlassCard = ({children, style={}}) => (
  <div style={{background:"rgba(0,15,32,.7)",border:"1px solid #00e5ff18",borderRadius:10,
    backdropFilter:"blur(8px)", ...style}}>{children}</div>
);

const SectionTitle = ({label, children}) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
    <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:2}}>{label}</span>
    {children}
  </div>
);

const StatusDot = ({status}) => {
  const col = status==="Online"||status==="Active"?C.green:status==="Away"?C.yellow:status==="Maintenance"?C.orange:"#4a7a9a";
  return <span style={{width:7,height:7,borderRadius:"50%",background:col,display:"inline-block",
    boxShadow:`0 0 5px ${col}`,flexShrink:0}}/>;
};

/* ─── GLOBE CANVAS ───────────────────────────────────── */
const SatelliteGlobe = ({zoom=1,paused}) => {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const angleRef = useRef(0);
  useEffect(()=>{
    const canvas = canvasRef.current; if(!canvas) return;
    const ctx = canvas.getContext("2d");
    const W=canvas.width,H=canvas.height,cx=W/2,cy=H/2;
    const R = Math.min(W,H)*0.34*Math.min(zoom,1.6);
    const draw=()=>{
      ctx.clearRect(0,0,W,H);
      if(!paused) angleRef.current+=0.003;
      const a=angleRef.current;
      // grid
      ctx.strokeStyle="rgba(0,229,255,.035)";ctx.lineWidth=.5;
      for(let i=0;i<W;i+=40){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke();}
      for(let j=0;j<H;j+=40){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(W,j);ctx.stroke();}
      // glow bg
      const grd=ctx.createRadialGradient(cx,cy,R*.3,cx,cy+20,R*1.5);
      grd.addColorStop(0,"rgba(0,50,110,.0)");grd.addColorStop(.6,"rgba(0,30,80,.12)");grd.addColorStop(1,"rgba(0,229,255,.06)");
      ctx.fillStyle=grd;ctx.beginPath();ctx.arc(cx,cy,R*1.7,0,Math.PI*2);ctx.fill();
      // globe
      const globe=ctx.createRadialGradient(cx-R*.2,cy-R*.2,0,cx,cy,R);
      globe.addColorStop(0,"#1a4a7a");globe.addColorStop(.4,"#0d2a4a");globe.addColorStop(.8,"#071828");globe.addColorStop(1,"#030e18");
      ctx.fillStyle=globe;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
      // glow border
      ctx.strokeStyle="rgba(0,229,255,.3)";ctx.lineWidth=1.5;ctx.shadowColor="#00e5ff";ctx.shadowBlur=12;
      ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;
      // lat lines
      ctx.strokeStyle="rgba(0,229,255,.1)";ctx.lineWidth=.7;
      [-60,-30,0,30,60].forEach(lat=>{const y=cy+(lat/90)*R;const rx=Math.sqrt(Math.max(0,R*R-(y-cy)**2));ctx.beginPath();ctx.ellipse(cx,y,rx,rx*.2,0,0,Math.PI*2);ctx.stroke();});
      for(let i=0;i<6;i++){const ag=(i/6)*Math.PI+a*.5;ctx.beginPath();ctx.ellipse(cx,cy,R*Math.abs(Math.cos(ag)),R,0,0,Math.PI*2);ctx.stroke();}
      // orbits
      [{rx:R*1.28,ry:R*.32,rot:-.4,col:"#00e5ff"},{rx:R*1.46,ry:R*.55,rot:.6,col:"#7c4dff"},{rx:R*1.62,ry:R*.4,rot:-.9,col:"#00e5ff"}].forEach((o,i)=>{
        ctx.save();ctx.translate(cx,cy);ctx.rotate(o.rot);ctx.strokeStyle=o.col+"55";ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.shadowColor=o.col;ctx.shadowBlur=6;
        ctx.beginPath();ctx.ellipse(0,0,o.rx,o.ry,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.shadowBlur=0;ctx.restore();
      });
      // sat on orbits
      [{rx:R*1.28,ry:R*.32,rot:-.4,speed:1,col:"#00e5ff"},{rx:R*1.46,ry:R*.55,rot:.6,speed:-.7,col:"#7c4dff"},{rx:R*1.62,ry:R*.4,rot:-.9,speed:.5,col:"#00e5ff"}].forEach((o,i)=>{
        const t=a*o.speed;
        const sx=cx+Math.cos(t)*o.rx*Math.cos(o.rot)-Math.sin(t)*o.ry*Math.sin(o.rot);
        const sy=cy+Math.cos(t)*o.rx*Math.sin(o.rot)+Math.sin(t)*o.ry*Math.cos(o.rot);
        const pr=(a*2+i)%(Math.PI*2);const pr2=6+Math.sin(pr)*5;
        ctx.strokeStyle=`rgba(0,229,255,${.5-pr2/20})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sy,pr2,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle=o.col;ctx.shadowColor=o.col;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(sx,sy,5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
        if(i===0){ctx.fillStyle="#00e5ff";ctx.font="bold 9px 'Orbitron'";ctx.fillText("SAT-α7",sx+7,sy-7);}
      });
      // debris
      [{x:-30,y:40},{x:50,y:-30},{x:-70,y:10},{x:20,y:-60},{x:60,y:30},{x:-50,y:-55},{x:10,y:70},{x:-80,y:35}].forEach((d,i)=>{
        const dr=R*(1.1+(i%3)*.15);ctx.fillStyle="#ff4444cc";ctx.beginPath();ctx.arc(cx+d.x*(dr/100),cy+d.y*(dr/100),2.5,0,Math.PI*2);ctx.fill();
      });
      // ground stations
      [[-30,20],[40,-10],[0,50],[60,-30],[-60,10]].forEach(([lng,lat])=>{
        const ag=(lng/180)*Math.PI+a*.1;const b=(lat/90)*(Math.PI/2);
        const px=cx+R*Math.cos(b)*Math.sin(ag);const py=cy-R*Math.sin(b);
        if(Math.cos(ag)>-.3){ctx.fillStyle="#ffd600";ctx.shadowColor="#ffd600";ctx.shadowBlur=6;ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
      });
      animRef.current=requestAnimationFrame(draw);
    };
    draw();
    return()=>cancelAnimationFrame(animRef.current);
  },[zoom,paused]);
  return(
    <div style={{position:"relative",width:"100%",height:"100%"}}>
      <canvas ref={canvasRef} width={700} height={400} style={{width:"100%",height:"100%",display:"block"}}/>
      <div style={{position:"absolute",top:12,left:12,display:"flex",gap:16}}>
        {[{color:C.cyan,label:"Active Satellites (24)"},{color:C.red,label:"Space Debris (156)"},{color:C.yellow,label:"Ground Stations (5)"}].map(l=>(
          <div key={l.label} style={{display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:l.color,boxShadow:`0 0 5px ${l.color}`}}/>
            <span className="exo" style={{fontSize:10,color:"#8bafc0"}}>{l.label}</span>
          </div>
        ))}
      </div>
      <div style={{position:"absolute",bottom:12,left:12,background:"rgba(0,18,38,.88)",border:"1px solid #00e5ff33",borderRadius:9,padding:"8px 14px",backdropFilter:"blur(8px)",display:"flex",gap:20,alignItems:"center"}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <Satellite size={14} color={C.cyan}/>
          <span className="orb" style={{fontSize:11,color:C.cyan,fontWeight:700}}>SAT-ALPHA-7</span>
          <Tag label="ACTIVE" color={C.green}/>
        </div>
        {[["LAT","28.61° N"],["LON","77.20° E"],["ALT","550 km"],["VEL","7.66 km/s"]].map(([k,v])=>(
          <div key={k}><div className="exo" style={{fontSize:8,color:"#4a7a9a",letterSpacing:1}}>{k}</div><div className="mono" style={{fontSize:12,color:"#d0eeff"}}>{v}</div></div>
        ))}
      </div>
    </div>
  );
};

/* ─── LIVE CLOCK ─────────────────────────────────────── */
const LiveClock = ()=>{
  const [t,setT]=useState(new Date());
  useEffect(()=>{const i=setInterval(()=>setT(new Date()),1000);return()=>clearInterval(i);},[]);
  return(
    <div style={{textAlign:"center"}}>
      <div className="exo" style={{fontSize:8,color:"#4a7a9a",letterSpacing:2}}>UTC TIME</div>
      <div className="mono" style={{fontSize:14,color:"#d0eeff"}}>{t.toISOString().slice(0,19).replace("T"," ")}</div>
    </div>
  );
};

/* ─── COLLISION GAUGE ────────────────────────────────── */
const CollisionGauge=({value=14.2})=>{
  const col=value>10?C.red:value>1?C.orange:C.green;
  return(
    <div style={{position:"relative",width:120,height:120}}>
      <svg viewBox="0 0 120 120" style={{position:"absolute",inset:0}}>
        <circle cx="60" cy="60" r="48" fill="none" stroke="#0a1e30" strokeWidth="12"/>
        <circle cx="60" cy="60" r="48" fill="none" stroke={col} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${(value/100)*301.6} 301.6`} transform="rotate(-90 60 60)"
          style={{filter:`drop-shadow(0 0 6px ${col})`}}/>
      </svg>
      <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
        <span className="orb" style={{fontSize:18,fontWeight:700,color:col}}>{value}%</span>
        <span className="exo" style={{fontSize:8,color:col,letterSpacing:1}}>HIGH RISK</span>
      </div>
    </div>
  );
};

/* ─── TREND SPARKLINE ────────────────────────────────── */
const Spark=({data,color})=>(
  <ResponsiveContainer width={72} height={24}>
    <LineChart data={data}><Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false}/></LineChart>
  </ResponsiveContainer>
);

/* ─── NOTIFICATION PANEL ─────────────────────────────── */
const NotifPanel=({alerts,onClose,onAck})=>(
  <div className="notif-panel fade-in">
    <div style={{padding:"10px 14px",borderBottom:"1px solid #00e5ff11",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1}}>NOTIFICATIONS</span>
      <button className="btn" onClick={onClose}><X size={13} color="#4a7a9a"/></button>
    </div>
    <div style={{maxHeight:320,overflowY:"auto"}}>
      {alerts.filter(a=>!a.ack).map(a=>(
        <div key={a.id} style={{padding:"10px 14px",borderBottom:"1px solid #00e5ff08",display:"flex",gap:10,alignItems:"flex-start"}}>
          <AlertTriangle size={13} color={a.color} style={{flexShrink:0,marginTop:2}}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:11,color:"#c8e6f5",marginBottom:2}}>{a.title}</div>
            <div style={{fontSize:9,color:"#4a7a9a"}}>{a.sub} · {a.time}</div>
          </div>
          <button className="btn" title="Acknowledge" onClick={()=>onAck(a.id)}>
            <Check size={13} color={C.green}/>
          </button>
        </div>
      ))}
      {alerts.filter(a=>!a.ack).length===0&&<div style={{padding:20,textAlign:"center",color:"#3a6a80",fontSize:11}}>All caught up ✓</div>}
    </div>
    <div style={{padding:"8px 14px",borderTop:"1px solid #00e5ff11"}}>
      <button className="btn" style={{width:"100%",color:C.cyan,fontSize:10,padding:"5px"}} onClick={()=>{}}>
        View All Alerts
      </button>
    </div>
  </div>
);

/* ─── ALERT DETAIL MODAL ─────────────────────────────── */
const AlertModal=({alert,onClose,onAck})=>(
  <div className="overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="modal slide-up">
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <AlertTriangle size={16} color={alert.color}/>
          <span className="orb" style={{fontSize:12,color:alert.color,letterSpacing:1}}>{alert.level.toUpperCase()} ALERT</span>
        </div>
        <button className="btn" onClick={onClose}><X size={15} color="#4a7a9a"/></button>
      </div>
      <div className="orb" style={{fontSize:15,color:"#d0eeff",fontWeight:700,marginBottom:6}}>{alert.title}</div>
      <div style={{fontSize:12,color:"#6a9ab0",marginBottom:14}}>{alert.sub}</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
        {[["Status",alert.ack?"Acknowledged":"Unacknowledged"],["Time",alert.time],["ETA",alert.eta],["Detail",alert.detail]].map(([k,v])=>(
          <div key={k} style={{background:"rgba(0,20,45,.6)",border:"1px solid #00e5ff11",borderRadius:7,padding:"8px 12px"}}>
            <div style={{fontSize:9,color:"#4a7a9a",marginBottom:3}}>{k}</div>
            <div className="mono" style={{fontSize:12,color:"#c8e6f5"}}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:10}}>
        {!alert.ack&&<button onClick={()=>{onAck(alert.id);onClose();}} style={{flex:1,padding:"10px",background:"rgba(0,230,118,.1)",border:`1px solid ${C.green}44`,borderRadius:8,color:C.green,fontFamily:"'Orbitron'",fontSize:10,cursor:"pointer",letterSpacing:1}}>
          ✓ ACKNOWLEDGE
        </button>}
        <button onClick={onClose} style={{flex:1,padding:"10px",background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff22",borderRadius:8,color:C.cyan,fontFamily:"'Orbitron'",fontSize:10,cursor:"pointer",letterSpacing:1}}>
          CLOSE
        </button>
      </div>
    </div>
  </div>
);

/* ─── SPACECRAFT SVG ILLUSTRATIONS ──────────────────── */
const SpacecraftISS = () => (
  <svg viewBox="0 0 300 180" style={{width:"100%",height:"100%"}}>
    <defs>
      <radialGradient id="issGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.15"/>
        <stop offset="100%" stopColor="#00e5ff" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="panel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1a3a6a"/>
        <stop offset="100%" stopColor="#0a1e3a"/>
      </linearGradient>
      <linearGradient id="module" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#d0e8ff"/>
        <stop offset="50%" stopColor="#9ab8d8"/>
        <stop offset="100%" stopColor="#6a8aaa"/>
      </linearGradient>
    </defs>
    {/* Background glow */}
    <ellipse cx="150" cy="90" rx="120" ry="70" fill="url(#issGlow)"/>
    {/* Main truss */}
    <rect x="30" y="86" width="240" height="8" fill="#8aaccc" rx="2"/>
    <rect x="30" y="86" width="240" height="2" fill="#c0d8f0" rx="1"/>
    {/* Left solar arrays */}
    <rect x="32" y="52" width="50" height="32" fill="url(#panel)" rx="2" stroke="#00e5ff33" strokeWidth="1"/>
    <line x1="32" y1="58" x2="82" y2="58" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="64" x2="82" y2="64" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="70" x2="82" y2="70" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="76" x2="82" y2="76" stroke="#00e5ff22" strokeWidth="0.5"/>
    <rect x="32" y="96" width="50" height="32" fill="url(#panel)" rx="2" stroke="#00e5ff33" strokeWidth="1"/>
    <line x1="32" y1="102" x2="82" y2="102" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="108" x2="82" y2="108" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="114" x2="82" y2="114" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="32" y1="120" x2="82" y2="120" stroke="#00e5ff22" strokeWidth="0.5"/>
    {/* Right solar arrays */}
    <rect x="218" y="52" width="50" height="32" fill="url(#panel)" rx="2" stroke="#00e5ff33" strokeWidth="1"/>
    <line x1="218" y1="58" x2="268" y2="58" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="64" x2="268" y2="64" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="70" x2="268" y2="70" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="76" x2="268" y2="76" stroke="#00e5ff22" strokeWidth="0.5"/>
    <rect x="218" y="96" width="50" height="32" fill="url(#panel)" rx="2" stroke="#00e5ff33" strokeWidth="1"/>
    <line x1="218" y1="102" x2="268" y2="102" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="108" x2="268" y2="108" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="114" x2="268" y2="114" stroke="#00e5ff22" strokeWidth="0.5"/>
    <line x1="218" y1="120" x2="268" y2="120" stroke="#00e5ff22" strokeWidth="0.5"/>
    {/* Modules */}
    <rect x="100" y="72" width="40" height="36" fill="url(#module)" rx="5" stroke="#c0d8f0" strokeWidth="1"/>
    <rect x="138" y="74" width="36" height="32" fill="url(#module)" rx="4" stroke="#b0c8e0" strokeWidth="1"/>
    <rect x="172" y="76" width="28" height="28" fill="url(#module)" rx="4" stroke="#a0b8d0" strokeWidth="1"/>
    <rect x="82" y="74" width="20" height="32" fill="url(#module)" rx="4" stroke="#c0d8f0" strokeWidth="1"/>
    {/* Cupola */}
    <ellipse cx="120" cy="72" rx="10" ry="6" fill="#1a4060" stroke="#00e5ff55" strokeWidth="1"/>
    {/* Radiators */}
    <rect x="140" y="44" width="8" height="36" fill="#c8e0f0" rx="1" stroke="#a0b8d0" strokeWidth="0.5"/>
    <rect x="152" y="44" width="8" height="36" fill="#c8e0f0" rx="1" stroke="#a0b8d0" strokeWidth="0.5"/>
    <rect x="140" y="100" width="8" height="36" fill="#c8e0f0" rx="1" stroke="#a0b8d0" strokeWidth="0.5"/>
    <rect x="152" y="100" width="8" height="36" fill="#c8e0f0" rx="1" stroke="#a0b8d0" strokeWidth="0.5"/>
    {/* Glow dots on truss */}
    {[60,80,100,120,140,160,180,200,220].map((x,i)=>(
      <circle key={i} cx={x} cy="90" r="1.5" fill="#00e5ff" opacity={0.6+Math.sin(i)*0.3}/>
    ))}
    {/* Label */}
    <text x="150" y="162" textAnchor="middle" fill="#00e5ff" fontSize="10" fontFamily="'Orbitron'" letterSpacing="3">ISS</text>
    <text x="150" y="173" textAnchor="middle" fill="#4a7a9a" fontSize="7" fontFamily="'Exo 2'">INTERNATIONAL SPACE STATION</text>
  </svg>
);

const SpacecraftHubble = () => (
  <svg viewBox="0 0 300 180" style={{width:"100%",height:"100%"}}>
    <defs>
      <radialGradient id="hubbleGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#7c4dff" stopOpacity="0.2"/>
        <stop offset="100%" stopColor="#7c4dff" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="hbody" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#4a6888"/>
        <stop offset="40%" stopColor="#c8d8e8"/>
        <stop offset="60%" stopColor="#8aaac8"/>
        <stop offset="100%" stopColor="#3a5878"/>
      </linearGradient>
      <linearGradient id="hpanel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1a2a5a"/>
        <stop offset="100%" stopColor="#0a1030"/>
      </linearGradient>
    </defs>
    <ellipse cx="150" cy="90" rx="100" ry="60" fill="url(#hubbleGlow)"/>
    {/* Main telescope tube */}
    <rect x="75" y="70" width="150" height="40" fill="url(#hbody)" rx="8" stroke="#c0d8f0" strokeWidth="1"/>
    {/* Gold foil bands */}
    <rect x="85" y="70" width="4" height="40" fill="#ffd600" opacity="0.6"/>
    <rect x="100" y="70" width="4" height="40" fill="#ffd600" opacity="0.4"/>
    <rect x="195" y="70" width="4" height="40" fill="#ffd600" opacity="0.6"/>
    <rect x="208" y="70" width="4" height="40" fill="#ffd600" opacity="0.4"/>
    {/* Aperture door */}
    <ellipse cx="76" cy="90" rx="14" ry="18" fill="#0a1828" stroke="#00e5ff55" strokeWidth="1.5"/>
    <ellipse cx="76" cy="90" rx="10" ry="13" fill="#050e18" stroke="#7c4dff55" strokeWidth="1"/>
    <ellipse cx="76" cy="90" rx="4" ry="5" fill="#7c4dff33"/>
    {/* Rear equipment bay */}
    <rect x="218" y="74" width="28" height="32" fill="#4a6888" rx="4" stroke="#8aaac8" strokeWidth="1"/>
    <rect x="222" y="78" width="8" height="8" fill="#1a3050" rx="1"/>
    <rect x="234" y="78" width="8" height="8" fill="#1a3050" rx="1"/>
    {/* Solar panels LEFT */}
    <rect x="28" y="68" width="48" height="22" fill="url(#hpanel)" rx="2" stroke="#7c4dff44" strokeWidth="1"/>
    <line x1="28" y1="74" x2="76" y2="74" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="28" y1="80" x2="76" y2="80" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="28" y1="86" x2="76" y2="86" stroke="#7c4dff33" strokeWidth="0.5"/>
    <rect x="28" y="90" width="48" height="22" fill="url(#hpanel)" rx="2" stroke="#7c4dff44" strokeWidth="1"/>
    <line x1="28" y1="96" x2="76" y2="96" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="28" y1="102" x2="76" y2="102" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="28" y1="108" x2="76" y2="108" stroke="#7c4dff33" strokeWidth="0.5"/>
    {/* Solar panels RIGHT */}
    <rect x="224" y="68" width="48" height="22" fill="url(#hpanel)" rx="2" stroke="#7c4dff44" strokeWidth="1"/>
    <line x1="224" y1="74" x2="272" y2="74" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="224" y1="80" x2="272" y2="80" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="224" y1="86" x2="272" y2="86" stroke="#7c4dff33" strokeWidth="0.5"/>
    <rect x="224" y="90" width="48" height="22" fill="url(#hpanel)" rx="2" stroke="#7c4dff44" strokeWidth="1"/>
    <line x1="224" y1="96" x2="272" y2="96" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="224" y1="102" x2="272" y2="102" stroke="#7c4dff33" strokeWidth="0.5"/>
    <line x1="224" y1="108" x2="272" y2="108" stroke="#7c4dff33" strokeWidth="0.5"/>
    {/* Connecting arms */}
    <rect x="74" y="79" width="4" height="22" fill="#8aaac8"/>
    <rect x="222" y="79" width="4" height="22" fill="#8aaac8"/>
    {/* Stars around */}
    {[[20,30],[280,40],[15,140],[285,150],[150,20],[50,160]].map(([x,y],i)=>(
      <circle key={i} cx={x} cy={y} r="1" fill="white" opacity={0.5+Math.random()*0.5}/>
    ))}
    <text x="150" y="158" textAnchor="middle" fill="#7c4dff" fontSize="10" fontFamily="'Orbitron'" letterSpacing="2">HST</text>
    <text x="150" y="169" textAnchor="middle" fill="#4a7a9a" fontSize="7" fontFamily="'Exo 2'">HUBBLE SPACE TELESCOPE</text>
  </svg>
);

const SpacecraftGeneric = ({color="#00e5ff", name=""}) => (
  <svg viewBox="0 0 300 180" style={{width:"100%",height:"100%"}}>
    <defs>
      <radialGradient id="satGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={color} stopOpacity="0.15"/>
        <stop offset="100%" stopColor={color} stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="satBody" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#c8d8e8"/>
        <stop offset="100%" stopColor="#6888a8"/>
      </linearGradient>
      <linearGradient id="satPanel" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#0a1840"/>
        <stop offset="50%" stopColor="#1a3060"/>
        <stop offset="100%" stopColor="#0a1030"/>
      </linearGradient>
    </defs>
    <ellipse cx="150" cy="90" rx="80" ry="55" fill="url(#satGlow)"/>
    {/* Left solar panel */}
    <rect x="40" y="72" width="70" height="36" fill="url(#satPanel)" rx="3" stroke={color+"44"} strokeWidth="1"/>
    {[78,84,90,96,102].map((y,i)=>(
      <line key={i} x1="40" y1={y} x2="110" y2={y} stroke={color+"22"} strokeWidth="0.7"/>
    ))}
    {[55,70,85,100].map((x,i)=>(
      <line key={i} x1={x} y1="72" x2={x} y2="108" stroke={color+"11"} strokeWidth="0.7"/>
    ))}
    {/* Right solar panel */}
    <rect x="190" y="72" width="70" height="36" fill="url(#satPanel)" rx="3" stroke={color+"44"} strokeWidth="1"/>
    {[78,84,90,96,102].map((y,i)=>(
      <line key={i} x1="190" y1={y} x2="260" y2={y} stroke={color+"22"} strokeWidth="0.7"/>
    ))}
    {[205,220,235,250].map((x,i)=>(
      <line key={i} x1={x} y1="72" x2={x} y2="108" stroke={color+"11"} strokeWidth="0.7"/>
    ))}
    {/* Panel connection arms */}
    <rect x="108" y="84" width="14" height="12" fill="#8aaac8"/>
    <rect x="178" y="84" width="14" height="12" fill="#8aaac8"/>
    {/* Main body */}
    <rect x="118" y="68" width="64" height="44" fill="url(#satBody)" rx="6" stroke="#d0e8ff" strokeWidth="1.5"/>
    <rect x="120" y="70" width="60" height="40" fill="url(#satBody)" rx="5"/>
    {/* Gold foil */}
    <rect x="122" y="72" width="56" height="36" fill="#ffd60015" rx="4"/>
    {/* Antenna dish */}
    <ellipse cx="150" cy="62" rx="14" ry="8" fill="none" stroke={color} strokeWidth="1.5"/>
    <line x1="150" y1="62" x2="150" y2="70" stroke={color+"88"} strokeWidth="1"/>
    <circle cx="150" cy="62" r="2" fill={color}/>
    {/* Thrusters */}
    <rect x="119" y="68" width="6" height="8" fill="#4a6888" rx="1"/>
    <rect x="175" y="68" width="6" height="8" fill="#4a6888" rx="1"/>
    <rect x="119" y="104" width="6" height="8" fill="#4a6888" rx="1"/>
    <rect x="175" y="104" width="6" height="8" fill="#4a6888" rx="1"/>
    {/* Status light */}
    <circle cx="150" cy="90" r="4" fill={color} opacity="0.8"/>
    <circle cx="150" cy="90" r="7" fill="none" stroke={color} strokeWidth="0.5" opacity="0.5"/>
    {/* Stars */}
    {[[25,25],[275,35],[20,155],[280,145],[150,15],[60,165],[240,160]].map(([x,y],i)=>(
      <circle key={i} cx={x} cy={y} r={i%2===0?1.2:0.8} fill="white" opacity={0.3+i*0.08}/>
    ))}
    <text x="150" y="158" textAnchor="middle" fill={color} fontSize="9" fontFamily="'Orbitron'" letterSpacing="1">{name}</text>
  </svg>
);

/* ─── SPACECRAFT DATA REGISTRY ───────────────────────── */
const SPACECRAFT_DB = {
  "ISS": {
    type:"Space Station", color:C.cyan,
    image: <SpacecraftISS/>,
    mission:"International Space Station — habitable microgravity research laboratory",
    operator:"NASA / Roscosmos / ESA / JAXA / CSA",
    launched:"Nov 20, 1998",
    crew:7, modules:16,
    description:"The ISS is a modular space station in low Earth orbit. It is a multinational collaborative project involving five space agencies. The station serves as a microgravity and space environment research laboratory.",
    facts:["Largest human-made object in space","Travels at 27,600 km/h","Orbits Earth every 92 minutes","Visible to naked eye from Earth"],
  },
  "HST": {
    type:"Space Telescope", color:"#7c4dff",
    image: <SpacecraftHubble/>,
    mission:"Hubble Space Telescope — deep space optical observatory",
    operator:"NASA / ESA",
    launched:"Apr 24, 1990",
    crew:0, modules:5,
    description:"The Hubble Space Telescope is a space telescope that was launched into low Earth orbit in 1990 and remains in operation. It has contributed to many astronomical discoveries and improved our understanding of the universe.",
    facts:["Observed over 1.5 million times","Images over 40,000 celestial objects","Mirror diameter: 2.4 metres","Data transmitted: 120 GB/week"],
  },
  "HUBBLE": {
    type:"Space Telescope", color:"#7c4dff",
    image: <SpacecraftHubble/>,
    mission:"Hubble Space Telescope — deep space optical observatory",
    operator:"NASA / ESA",
    launched:"Apr 24, 1990",
    crew:0, modules:5,
    description:"The Hubble Space Telescope orbits Earth at 547 km altitude completing one orbit every 95 minutes. Its 2.4-metre mirror captures light from objects billions of light-years away with extraordinary clarity above Earth's atmosphere.",
    facts:["Orbital altitude: 547 km","Mirror diameter: 2.4 m","Launched: STS-31 Discovery","Serviced 5 times by astronauts"],
  },
  "JWST": {
    type:"Space Telescope", color:C.yellow,
    image: <SpacecraftGeneric color={C.yellow} name="JWST"/>,
    mission:"James Webb Space Telescope — infrared deep field observatory at L2",
    operator:"NASA / ESA / CSA",
    launched:"Dec 25, 2021",
    crew:0, modules:1,
    description:"The James Webb Space Telescope is the largest and most powerful space telescope ever built. Positioned at the Lagrange point L2 (1.5 million km from Earth), it observes the universe in infrared to see through dust clouds and observe the earliest galaxies formed after the Big Bang.",
    facts:["Positioned at Sun-Earth L2 point","Primary mirror: 6.5 metres","100× more powerful than Hubble","Operating temperature: -233°C"],
  },
  "SAT-ALPHA-7": {
    type:"Communications", color:C.cyan,
    image: <SpacecraftGeneric color={C.cyan} name="SAT-ALPHA-7"/>,
    mission:"High-bandwidth communications relay satellite",
    operator:"Mission Control Alpha",
    launched:"Mar 15, 2023",
    crew:0, modules:1,
    description:"SAT-ALPHA-7 is an active communications satellite in low Earth orbit. It provides high-bandwidth relay services for ground station networks and supports real-time telemetry transmission.",
    facts:["Coverage: 35% of Earth surface","Bandwidth: 40 Gbps","Design life: 10 years","Redundant systems: 4"],
  },
  "SAT-BETA-3": {
    type:"Earth Observation", color:C.green,
    image: <SpacecraftGeneric color={C.green} name="SAT-BETA-3"/>,
    mission:"High-resolution Earth observation and imagery satellite",
    operator:"Mission Control Beta",
    launched:"Nov 8, 2022",
    crew:0, modules:1,
    description:"SAT-BETA-3 provides high-resolution optical and multispectral imagery of Earth's surface for environmental monitoring, disaster response, and geographic intelligence.",
    facts:["Resolution: 0.3m per pixel","Revisit time: 3 days","Spectral bands: 8","Daily coverage: 2M km²"],
  },
  "SAT-GAMMA-1": {
    type:"Weather", color:C.yellow,
    image: <SpacecraftGeneric color={C.yellow} name="SAT-GAMMA-1"/>,
    mission:"Meteorological and atmospheric monitoring satellite",
    operator:"Mission Control Gamma",
    launched:"Jan 22, 2024",
    crew:0, modules:1,
    description:"SAT-GAMMA-1 is a polar-orbiting weather satellite that provides real-time atmospheric data, storm tracking, and climate monitoring for global weather forecasting services.",
    facts:["Instruments: 6","Data updates: every 15 min","Atmospheric layers: 40","Coverage: polar orbital"],
  },
  "SAT-DELTA-9": {
    type:"Navigation", color:C.orange,
    image: <SpacecraftGeneric color={C.orange} name="SAT-DELTA-9"/>,
    mission:"Precision navigation and positioning satellite (under maintenance)",
    operator:"Mission Control Delta",
    launched:"Jun 30, 2021",
    crew:0, modules:1,
    description:"SAT-DELTA-9 is a navigation satellite currently undergoing maintenance due to low fuel and degraded system health. Scheduled for orbit adjustment and system diagnostics.",
    facts:["Positioning accuracy: 1m","Signal type: L1/L2/L5","Atomic clocks: 3","Health status: CRITICAL"],
  },
  "SAT-ECHO-2": {
    type:"Communications", color:C.purple,
    image: <SpacecraftGeneric color={C.purple} name="SAT-ECHO-2"/>,
    mission:"Broadband internet and data relay satellite",
    operator:"Mission Control Echo",
    launched:"Aug 10, 2023",
    crew:0, modules:1,
    description:"SAT-ECHO-2 is a sun-synchronous communications satellite providing broadband internet relay and data transmission services for remote and maritime users worldwide.",
    facts:["Orbit type: Sun-synchronous","Internet users served: 1.2M","Uptime: 99.7%","Frequency bands: Ka/Ku"],
  },
  "SAT-FOXT-5": {
    type:"Retired", color:"#4a7a9a",
    image: <SpacecraftGeneric color="#4a7a9a" name="SAT-FOXT-5"/>,
    mission:"Decommissioned experimental technology demonstrator",
    operator:"Mission Control",
    launched:"Feb 14, 2020",
    crew:0, modules:1,
    description:"SAT-FOXT-5 was an experimental technology demonstrator satellite that has been decommissioned due to complete power system failure. Currently tracked as orbital debris.",
    facts:["Mission duration: 4 years","Status: OFFLINE","De-orbit planned: 2027","Technology tested: 12 experiments"],
  },
};

/* ─── ENHANCED SAT DETAIL MODAL ──────────────────────── */
const SatModal=({sat, onClose, onNavigate})=>{
  const [activeTab,   setActiveTab]   = useState("overview");
  const [pingState,   setPingState]   = useState("idle"); // idle | pinging | success | fail
  const [pingResult,  setPingResult]  = useState(null);
  const [trackActive, setTrackActive] = useState(false);

  const id = sat.satelliteId || sat.id || "";

  // Match spacecraft in DB
  const dbKey = Object.keys(SPACECRAFT_DB).find(k =>
    id.includes(k) || k.includes(id) || id === k
  ) || id;
  const craft = SPACECRAFT_DB[dbKey] || {
    type:"Satellite", color:C.cyan,
    image:<SpacecraftGeneric color={C.cyan} name={id}/>,
    mission:"Orbital monitoring satellite",
    operator:"Mission Control",
    launched:"Unknown",
    crew:0, modules:1,
    description:"Active satellite in low Earth orbit performing mission operations.",
    facts:["Status: Active","Orbit: LEO"],
  };

  const statusColor = sat.status==="Active"?C.green:sat.status==="Maintenance"?C.orange:C.red;
  const health = sat.health?.overall ?? sat.health ?? 0;
  const alt    = sat.position?.altitude ?? sat.alt ?? 0;
  const vel    = sat.orbit?.velocity    ?? sat.vel ?? 0;
  const fuel   = sat.fuelLevel          ?? sat.fuel ?? 0;
  const signal = sat.signal ?? 0;
  const inc    = sat.orbit?.inclination ?? sat.inclination ?? 0;
  const period = sat.orbit?.period      ?? sat.period ?? 0;

  // ── 📡 PING SATELLITE ─────────────────────────────────
  const handlePing = async () => {
    if (pingState === "pinging") return;
    setPingState("pinging");
    setPingResult(null);

    // Simulate signal round-trip delay
    const delay = sat.status === "Active"
      ? 200 + Math.random() * 600    // 200–800ms for active
      : 1200 + Math.random() * 800;  // slower for maintenance

    await new Promise(r => setTimeout(r, 1400)); // show "pinging" animation

    if (sat.status === "Offline") {
      setPingState("fail");
      setPingResult({ latency: null, strength: 0, packets: "0/4", status: "NO RESPONSE" });
    } else {
      const latency = Math.round(delay);
      const strength = Math.max(0, 100 + signal); // signal is negative dBm
      setPingState("success");
      setPingResult({
        latency,
        strength: Math.round(strength),
        packets: `${3 + (sat.status==="Active"?1:0)}/4`,
        status: latency < 400 ? "EXCELLENT" : latency < 700 ? "GOOD" : "WEAK",
      });
    }
    // Auto-reset after 8 seconds
    setTimeout(() => { setPingState("idle"); setPingResult(null); }, 8000);
  };

  // ── 🎯 TRACK ORBIT ────────────────────────────────────
  const handleTrackOrbit = () => {
    setTrackActive(true);
    setTimeout(() => {
      onClose();
      if (onNavigate) onNavigate("Orbit Analysis");
    }, 600);
  };

  // ── 📊 FULL TELEMETRY ─────────────────────────────────
  const handleFullTelemetry = () => {
    onClose();
    if (onNavigate) onNavigate("Telemetry");
  };

  return(
    <div className="overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div className="slide-up" style={{
        background:"rgba(2,14,30,.97)", border:"1px solid #00e5ff22",
        borderRadius:14, width:"95%", maxWidth:720,
        boxShadow:"0 0 60px rgba(0,229,255,.1),0 40px 80px rgba(0,0,0,.7)",
        overflow:"hidden", maxHeight:"90vh", display:"flex", flexDirection:"column"
      }}>
        {/* Header */}
        <div style={{padding:"16px 20px",borderBottom:"1px solid #00e5ff11",
          background:"rgba(0,15,32,.5)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:8,
              background:`${craft.color}15`,border:`1px solid ${craft.color}44`,
              display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Satellite size={18} color={craft.color}/>
            </div>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span className="orb" style={{fontSize:14,color:craft.color,fontWeight:700}}>{id}</span>
                <Tag label={sat.status?.toUpperCase()||"UNKNOWN"} color={statusColor}/>
                <Tag label={craft.type.toUpperCase()} color={craft.color}/>
              </div>
              <div style={{fontSize:10,color:"#4a7a9a",marginTop:2}}>{craft.mission}</div>
            </div>
          </div>
          <button className="btn" onClick={onClose}><X size={16} color="#4a7a9a"/></button>
        </div>

        {/* Tabs */}
        <div style={{display:"flex",borderBottom:"1px solid #00e5ff11",background:"rgba(0,10,24,.4)"}}>
          {["overview","telemetry","mission"].map(tab=>(
            <button key={tab} onClick={()=>setActiveTab(tab)} style={{
              padding:"10px 18px",background:"none",border:"none",cursor:"pointer",
              borderBottom:`2px solid ${activeTab===tab?craft.color:"transparent"}`,
              color:activeTab===tab?craft.color:"#4a7a9a",
              fontFamily:"'Orbitron'",fontSize:9,letterSpacing:1,transition:"all .2s"
            }}>{tab.toUpperCase()}</button>
          ))}
        </div>

        <div style={{overflowY:"auto",flex:1}}>
          {/* ── OVERVIEW TAB ── */}
          {activeTab==="overview"&&(
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:0}}>
              <div style={{padding:20,borderRight:"1px solid #00e5ff0a",
                background:"radial-gradient(ellipse at center,rgba(0,229,255,.04),transparent 70%)",
                display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:280}}>
                <div style={{width:"100%",maxWidth:260,height:170}}>{craft.image}</div>
                <div style={{display:"flex",gap:12,marginTop:12}}>
                  {[
                    {l:"SIGNAL",v:signal<-100?"WEAK":"STRONG",c:signal<-100?C.red:C.green},
                    {l:"POWER",v:health>50?"NOMINAL":"LOW",c:health>50?C.green:C.orange},
                    {l:"COMMS",v:sat.status==="Offline"?"LOST":"ACTIVE",c:sat.status==="Offline"?C.red:C.cyan},
                  ].map(s=>(
                    <div key={s.l} style={{textAlign:"center"}}>
                      <div style={{width:8,height:8,borderRadius:"50%",background:s.c,
                        margin:"0 auto 3px",boxShadow:`0 0 6px ${s.c}`}}
                        className={sat.status==="Active"?"blink":""}/>
                      <div style={{fontSize:7,color:"#4a7a9a"}}>{s.l}</div>
                      <div className="orb" style={{fontSize:7,color:s.c}}>{s.v}</div>
                    </div>
                  ))}
                </div>
                {/* Ping result panel */}
                {pingResult&&(
                  <div className="fade-in" style={{
                    marginTop:12,width:"100%",background:pingState==="success"?"rgba(0,230,118,.08)":"rgba(255,23,68,.08)",
                    border:`1px solid ${pingState==="success"?C.green:C.red}33`,
                    borderRadius:8,padding:"9px 12px"
                  }}>
                    <div className="orb" style={{fontSize:9,color:pingState==="success"?C.green:C.red,
                      marginBottom:6,textAlign:"center"}}>{pingResult.status}</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5}}>
                      {(pingState==="success"?[
                        ["Latency",`${pingResult.latency} ms`],
                        ["Signal",`${pingResult.strength}%`],
                        ["Packets",pingResult.packets],
                        ["Quality",pingResult.status],
                      ]:[
                        ["Status","NO RESPONSE"],
                        ["Packets","0/4"],
                        ["Reason","OFFLINE"],
                        ["Action","MAINTENANCE"],
                      ]).map(([k,v])=>(
                        <div key={k} style={{textAlign:"center"}}>
                          <div style={{fontSize:7,color:"#4a7a9a"}}>{k}</div>
                          <div className="mono" style={{fontSize:10,
                            color:pingState==="success"?C.green:C.red}}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div style={{padding:18}}>
                <div style={{fontSize:9,color:"#4a7a9a",letterSpacing:1,marginBottom:8}} className="orb">LIVE METRICS</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:14}}>
                  {[
                    ["Altitude",  `${alt} km`,    C.cyan],
                    ["Velocity",  `${vel} km/s`,  C.purple],
                    ["Health",    `${health}%`,   health>70?C.green:health>40?C.orange:C.red],
                    ["Fuel",      `${fuel}%`,     fuel>30?C.green:C.orange],
                    ["Signal",    `${signal} dBm`,signal<-100?C.red:C.cyan],
                    ["Inclination",`${inc}°`,     C.yellow],
                    ["Period",    `${period} min`,C.purple],
                    ["Launched",  sat.launchedAt?new Date(sat.launchedAt).toISOString().slice(0,10):craft.launched, "#8bafc0"],
                  ].map(([k,v,c])=>(
                    <div key={k} style={{background:"rgba(0,18,38,.6)",border:"1px solid #00e5ff0f",borderRadius:7,padding:"7px 9px"}}>
                      <div style={{fontSize:8,color:"#4a7a9a",marginBottom:2}}>{k}</div>
                      <div className="mono" style={{fontSize:11,color:c||"#c8e6f5"}}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{fontSize:9,color:"#4a7a9a",letterSpacing:1,marginBottom:6}} className="orb">SYSTEM HEALTH</div>
                <div style={{display:"flex",flexDirection:"column",gap:5}}>
                  {[
                    {l:"Overall",   v:health},
                    {l:"Power",     v:sat.health?.power    ?? Math.round(health*1.01)},
                    {l:"Comms",     v:sat.health?.comms    ?? Math.round(health*0.97)},
                    {l:"Thermal",   v:sat.health?.thermal  ?? Math.round(health*0.99)},
                  ].map(s=>(
                    <div key={s.l}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                        <span style={{fontSize:9,color:"#6a9ab0"}}>{s.l}</span>
                        <span className="mono" style={{fontSize:9,color:s.v>70?C.green:s.v>40?C.orange:C.red}}>{s.v}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{width:`${s.v}%`,
                          background:s.v>70?C.green:s.v>40?C.orange:C.red}}/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── TELEMETRY TAB ── */}
          {activeTab==="telemetry"&&(
            <div style={{padding:18}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:14}}>
                {[
                  {l:"Velocity",    v:`${vel}`,   u:"km/s", c:C.cyan},
                  {l:"Altitude",    v:`${alt}`,   u:"km",   c:C.purple},
                  {l:"Period",      v:`${period}`,u:"min",  c:C.yellow},
                  {l:"Fuel Level",  v:`${fuel}`,  u:"%",    c:fuel>30?C.green:C.orange},
                ].map(k=>(
                  <GlassCard key={k.l} style={{padding:"10px 12px",textAlign:"center"}}>
                    <div style={{fontSize:8,color:"#4a7a9a",marginBottom:3}}>{k.l}</div>
                    <div className="mono" style={{fontSize:18,color:k.c,fontWeight:700}}>
                      {k.v}<span style={{fontSize:9,marginLeft:2}}>{k.u}</span>
                    </div>
                  </GlassCard>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                {[
                  {l:"Power",       v:sat.health?.power      ?? Math.round(health*1.01)},
                  {l:"Comms",       v:sat.health?.comms      ?? Math.round(health*0.97)},
                  {l:"Thermal",     v:sat.health?.thermal    ?? Math.round(health*0.99)},
                  {l:"Attitude",    v:Math.min(100,Math.round(health*1.02))},
                  {l:"Propulsion",  v:sat.health?.propulsion ?? Math.round(health*0.98)},
                  {l:"Payload",     v:sat.health?.payload    ?? Math.round(health*0.96)},
                  {l:"Navigation",  v:Math.min(100,Math.round(health*1.03))},
                  {l:"Memory",      v:Math.round(40+Math.random()*30)},
                ].map(s=>(
                  <div key={s.l} style={{background:"rgba(0,18,38,.5)",border:"1px solid #00e5ff11",borderRadius:7,padding:"7px 10px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontSize:9,color:"#6a9ab0"}}>{s.l}</span>
                      <span className="mono" style={{fontSize:9,color:s.v>70?C.green:s.v>40?C.orange:C.red}}>{s.v}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{width:`${s.v}%`,background:s.v>70?C.green:s.v>40?C.orange:C.red}}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── MISSION TAB ── */}
          {activeTab==="mission"&&(
            <div style={{padding:18}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
                <div>
                  <div style={{fontSize:9,color:"#4a7a9a",marginBottom:6,letterSpacing:1}} className="orb">MISSION PROFILE</div>
                  <GlassCard style={{padding:"14px"}}>
                    <div style={{fontSize:11,color:"#c8e6f5",lineHeight:1.7,marginBottom:12}}>{craft.description}</div>
                    {[
                      ["Operator",  craft.operator],
                      ["Launched",  craft.launched],
                      ["Type",      craft.type],
                      ["Crew",      craft.crew===0?"Uncrewed":`${craft.crew} crew members`],
                    ].map(([k,v])=>(
                      <div key={k} style={{display:"flex",justifyContent:"space-between",
                        borderTop:"1px solid #00e5ff08",padding:"7px 0"}}>
                        <span style={{fontSize:9,color:"#4a7a9a"}}>{k}</span>
                        <span className="mono" style={{fontSize:10,color:"#c8e6f5"}}>{v}</span>
                      </div>
                    ))}
                  </GlassCard>
                </div>
                <div>
                  <div style={{fontSize:9,color:"#4a7a9a",marginBottom:6,letterSpacing:1}} className="orb">KEY FACTS</div>
                  <div style={{display:"flex",flexDirection:"column",gap:7}}>
                    {craft.facts.map((f,i)=>(
                      <GlassCard key={i} style={{padding:"9px 12px",display:"flex",gap:9,alignItems:"center"}}>
                        <div style={{width:24,height:24,borderRadius:6,
                          background:`${craft.color}15`,border:`1px solid ${craft.color}33`,
                          display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                          <span style={{fontSize:12}}>{"🛰🔭🌍⚡📡🔬"[i]||"⭐"}</span>
                        </div>
                        <span style={{fontSize:10,color:"#8bafc0"}}>{f}</span>
                      </GlassCard>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER ACTION BUTTONS ── */}
        <div style={{padding:"12px 20px",borderTop:"1px solid #00e5ff0a",
          display:"flex",gap:8,background:"rgba(0,10,22,.5)"}}>

          {/* 📡 PING */}
          <button onClick={handlePing} disabled={pingState==="pinging"} style={{
            flex:1,padding:"9px",cursor:"pointer",borderRadius:7,
            fontFamily:"'Orbitron'",fontSize:9,letterSpacing:.5,
            transition:"all .2s",
            background: pingState==="success"?"rgba(0,230,118,.12)":pingState==="fail"?"rgba(255,23,68,.1)":"rgba(0,229,255,.08)",
            border: `1px solid ${pingState==="success"?C.green:pingState==="fail"?C.red:C.cyan}44`,
            color:  pingState==="success"?C.green:pingState==="fail"?C.red:C.cyan,
            opacity: pingState==="pinging"?.7:1,
          }}>
            {pingState==="pinging"
              ? <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:5}}>
                  <span className="spin" style={{width:10,height:10,border:`1.5px solid ${C.cyan}`,borderTop:"1.5px solid transparent",borderRadius:"50%",display:"inline-block"}}/>
                  PINGING...
                </span>
              : pingState==="success" ? "✅ PING OK"
              : pingState==="fail"    ? "❌ NO RESPONSE"
              : "📡 PING SATELLITE"}
          </button>

          {/* 🎯 TRACK ORBIT */}
          <button onClick={handleTrackOrbit} style={{
            flex:1,padding:"9px",cursor:"pointer",borderRadius:7,
            fontFamily:"'Orbitron'",fontSize:9,letterSpacing:.5,
            transition:"all .2s",
            background: trackActive?"rgba(0,230,118,.15)":"rgba(0,229,255,.08)",
            border:`1px solid ${trackActive?C.green:C.cyan}44`,
            color: trackActive?C.green:C.cyan,
          }}>
            {trackActive?"✅ TRACKING...":"🎯 TRACK ORBIT"}
          </button>

          {/* 📊 FULL TELEMETRY */}
          <button onClick={handleFullTelemetry} style={{
            flex:1,padding:"9px",cursor:"pointer",borderRadius:7,
            fontFamily:"'Orbitron'",fontSize:9,letterSpacing:.5,
            background:"rgba(0,230,118,.08)",border:`1px solid ${C.green}33`,
            color:C.green,transition:"all .2s",
          }}
            onMouseEnter={e=>e.currentTarget.style.background="rgba(0,230,118,.18)"}
            onMouseLeave={e=>e.currentTarget.style.background="rgba(0,230,118,.08)"}>
            📊 FULL TELEMETRY
          </button>

          {/* ✕ CLOSE */}
          <button onClick={onClose} style={{
            flex:1,padding:"9px",cursor:"pointer",borderRadius:7,
            fontFamily:"'Orbitron'",fontSize:9,letterSpacing:.5,
            background:"rgba(255,23,68,.07)",border:"1px solid #ff174422",
            color:C.red,transition:"all .2s",
          }}
            onMouseEnter={e=>e.currentTarget.style.background="rgba(255,23,68,.18)"}
            onMouseLeave={e=>e.currentTarget.style.background="rgba(255,23,68,.07)"}>
            ✕ CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
/* ══════════════════════════════════════════════════════
   PAGE COMPONENTS
══════════════════════════════════════════════════════ */

/* ─── DASHBOARD PAGE ─────────────────────────────────── */
const DashboardPage=({alerts,velData,currentVel,isLive,setIsLive,mapZoom,setMapZoom,onViewAllAlerts,onAlertClick,onAI})=>{
  const [collProb]=useState(14.2);
  const telemetry=[
    {label:"VELOCITY",val:currentVel.toFixed(2),unit:"km/s",delta:"+2.4%",color:C.cyan,trend:[{v:7.2},{v:7.4},{v:7.1},{v:7.5},{v:currentVel}]},
    {label:"ALTITUDE",val:"550",unit:"km",delta:"+1.7%",color:C.purple,trend:[{v:545},{v:548},{v:544},{v:549},{v:550}]},
    {label:"HEALTH",val:"98.2",unit:"%",delta:"+0.8%",color:C.green,trend:[{v:97.5},{v:98},{v:97.8},{v:98.1},{v:98.2}]},
  ];
  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
      {/* Map + right panel */}
      <div style={{display:"flex",flex:"0 0 auto"}}>
        {/* Map */}
        <div style={{flex:1,borderBottom:"1px solid #00e5ff0a",borderRight:"1px solid #00e5ff0a"}}>
          <div style={{padding:"8px 14px 6px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid #00e5ff08"}}>
            <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:2}}>SATELLITE MONITORING MAP</span>
            <div style={{display:"flex",gap:5}}>
              <button onClick={()=>setMapZoom(z=>Math.min(z+0.2,1.6))} style={{background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff22",borderRadius:5,width:24,height:24,color:C.cyan,cursor:"pointer",fontSize:14}}>+</button>
              <button onClick={()=>setMapZoom(z=>Math.max(z-0.2,0.6))} style={{background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff22",borderRadius:5,width:24,height:24,color:C.cyan,cursor:"pointer",fontSize:14}}>−</button>
              <button onClick={()=>setMapZoom(1)} style={{background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff22",borderRadius:5,width:24,height:24,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><Navigation size={11} color={C.cyan}/></button>
              <button onClick={()=>setIsLive(v=>!v)} style={{background:isLive?"rgba(0,230,118,.1)":"rgba(255,109,0,.1)",border:`1px solid ${isLive?C.green:C.orange}33`,borderRadius:5,padding:"0 8px",height:24,color:isLive?C.green:C.orange,cursor:"pointer",fontSize:9,fontFamily:"'Orbitron'"}}>{isLive?<><span className="blink">●</span> LIVE</>:"⏸ PAUSED"}</button>
            </div>
          </div>
          <div style={{height:390}}><SatelliteGlobe zoom={mapZoom} paused={!isLive}/></div>
        </div>
        {/* Right alerts + telemetry + AI */}
        <div style={{width:330,display:"flex",flexDirection:"column",borderBottom:"1px solid #00e5ff0a"}}>
          {/* Alerts */}
          <div style={{borderBottom:"1px solid #00e5ff0a"}}>
            <div style={{padding:"8px 12px 5px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{display:"flex",alignItems:"center",gap:5}}><AlertTriangle size={12} color={C.red}/><span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1}}>ACTIVE ALERTS</span></div>
              <button className="btn" onClick={onViewAllAlerts} style={{fontSize:10,color:C.cyan}}>View All</button>
            </div>
            {alerts.filter(a=>!a.ack).slice(0,3).map(a=>(
              <div key={a.id} onClick={()=>onAlertClick(a)} style={{margin:"0 8px 5px",background:a.color+"0a",border:`1px solid ${a.color}22`,borderRadius:7,padding:"8px 10px",cursor:"pointer",transition:"all .2s"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor=a.color+"55"}
                onMouseLeave={e=>e.currentTarget.style.borderColor=a.color+"22"}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                  <Tag label={a.level.toUpperCase()+" RISK"} color={a.color}/>
                  <span style={{fontSize:9,color:"#4a7a9a"}}>{a.time}</span>
                </div>
                <div className="orb" style={{fontSize:10,color:"#d0eeff",fontWeight:700,marginBottom:2}}>{a.title}</div>
                <div style={{fontSize:9,color:"#6a9ab0"}}>{a.sub}</div>
                <div style={{fontSize:10,color:a.color,fontWeight:600}}>{a.detail}</div>
              </div>
            ))}
          </div>
          {/* Telemetry mini */}
          <div style={{padding:"8px 8px 6px",borderBottom:"1px solid #00e5ff0a"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"0 4px",marginBottom:6}}>
              <span className="orb" style={{fontSize:9,color:"#8bafc0",letterSpacing:1}}>TELEMETRY OVERVIEW</span>
              <span style={{fontSize:9,color:C.green}}>{isLive?"● Live":"⏸ Paused"}</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:5}}>
              {telemetry.map(m=>(
                <div key={m.label} className="card" style={{background:"rgba(0,18,38,.7)",border:"1px solid #00e5ff13",borderRadius:7,padding:"6px 8px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div><div className="mono" style={{fontSize:13,color:m.color,fontWeight:700}}>{m.val}</div><div style={{fontSize:7,color:"#3a6a80"}}>{m.unit}</div></div>
                    <Spark color={m.color} data={m.trend}/>
                  </div>
                  <div style={{fontSize:8,color:m.color}}>▲ {m.delta}</div>
                  <div style={{fontSize:7,color:"#4a7a9a",letterSpacing:.5}}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>
          {/* AI Insights mini */}
          <div style={{padding:"8px",flex:1}}>
            <span className="orb" style={{fontSize:9,color:"#8bafc0",letterSpacing:1,display:"block",marginBottom:6,padding:"0 4px"}}>AI INSIGHTS</span>
            <div style={{display:"flex",gap:8,padding:"0 4px",marginBottom:8}}>
              <div style={{width:36,height:36,borderRadius:8,flexShrink:0,background:"rgba(124,77,255,.15)",border:"1px solid #7c4dff33",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <Brain size={18} color={C.purple}/>
              </div>
              <ul style={{fontSize:10,color:"#7a9ab0",listStyle:"disc",paddingLeft:14,lineHeight:1.9}}>
                {["Collision probability +14% in last 30 min.","Debris cluster in LEO sector 7B.","Recommend orbit adjustment SAT-ALPHA-7.","Tracking conditions optimal."].map((ins,i)=><li key={i}>{ins}</li>)}
              </ul>
            </div>
            <button onClick={onAI} style={{width:"100%",background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff33",borderRadius:7,padding:"7px",color:C.cyan,fontSize:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between",fontFamily:"'Orbitron'"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(0,229,255,.14)"}
              onMouseLeave={e=>e.currentTarget.style.background="rgba(0,229,255,.07)"}>
              <span>View Detailed Analysis</span><ArrowUpRight size={13}/>
            </button>
          </div>
        </div>
      </div>
      {/* Bottom charts */}
      <div style={{display:"flex",flex:"0 0 auto",borderTop:"1px solid #00e5ff0a"}}>
        {/* Velocity chart */}
        <div style={{flex:1,padding:"10px 14px",borderRight:"1px solid #00e5ff0a"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:2}}>VELOCITY OVER TIME</span>
            <div style={{display:"flex",gap:6,alignItems:"center"}}>
              <button onClick={()=>setIsLive(v=>!v)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:4,color:isLive?C.green:C.orange,fontSize:9,fontFamily:"'Orbitron'"}}>
                {isLive?<><Pause size={10}/> PAUSE</>:<><Play size={10}/> RESUME</>}
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={145}>
            <AreaChart data={velData}>
              <defs>
                <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.cyan} stopOpacity={0.2}/>
                  <stop offset="95%" stopColor={C.cyan} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#0a2030"/>
              <XAxis dataKey="time" tick={{fontSize:8,fill:"#3a6a80"}} stroke="#0a2030"/>
              <YAxis domain={[0,10]} tick={{fontSize:8,fill:"#3a6a80"}} stroke="#0a2030" tickFormatter={v=>v.toFixed(1)}/>
              <Tooltip contentStyle={{background:"#071828",border:"1px solid #00e5ff33",borderRadius:6,fontSize:10}} formatter={v=>[`${v.toFixed(2)} km/s`,"Velocity"]}/>
              <Area type="monotone" dataKey="velocity" stroke={C.cyan} strokeWidth={2} fill="url(#velGrad)" dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
          <div className="mono" style={{fontSize:10,color:"#4a7a9a",textAlign:"right"}}>
            Current: <span style={{color:C.cyan}}>{currentVel.toFixed(2)} km/s</span>
          </div>
        </div>
        {/* Collision gauge */}
        <div style={{width:240,padding:"10px 12px",borderRight:"1px solid #00e5ff0a"}}>
          <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:2,display:"block",marginBottom:6}}>COLLISION PROBABILITY</span>
          <div style={{display:"flex",justifyContent:"center"}}><CollisionGauge value={collProb}/></div>
          <div style={{marginTop:8,display:"flex",flexDirection:"column",gap:3}}>
            {[{l:"HIGH",r:"> 10%",c:C.red},{l:"MEDIUM",r:"1–10%",c:C.orange},{l:"LOW",r:"< 1%",c:C.green}].map(r=>(
              <div key={r.l} style={{display:"flex",justifyContent:"space-between",background:r.c+"11",border:`1px solid ${r.c}33`,borderRadius:4,padding:"2px 7px",alignItems:"center"}}>
                <span className="orb" style={{fontSize:8,color:r.c}}>{r.l}</span>
                <span style={{fontSize:8,color:"#6a9ab0"}}>{r.r}</span>
              </div>
            ))}
          </div>
          <div style={{marginTop:7,paddingTop:6,borderTop:"1px solid #00e5ff0a",display:"flex",alignItems:"center",gap:4}}>
            <TrendingUp size={11} color={C.red}/>
            <span className="mono" style={{fontSize:10,color:C.red}}>▲ 3.6% (Last 1h)</span>
          </div>
        </div>
        {/* System health */}
        <div style={{width:260,padding:"10px 12px"}}>
          <span className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:2,display:"block",marginBottom:6}}>SYSTEM HEALTH</span>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
            {[{label:"CPU Load",val:62,color:C.cyan},{label:"Memory",val:47,color:C.purple},{label:"Bandwidth",val:83,color:C.green},{label:"Storage",val:34,color:C.yellow}].map(m=>(
              <div key={m.label} style={{background:"rgba(0,18,38,.6)",border:"1px solid #00e5ff11",borderRadius:6,padding:"6px 8px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                  <span style={{fontSize:8,color:"#4a7a9a"}}>{m.label}</span>
                  <span className="mono" style={{fontSize:9,color:m.color}}>{m.val}%</span>
                </div>
                <div className="progress-bar"><div className="progress-fill" style={{width:`${m.val}%`,background:m.color,boxShadow:`0 0 5px ${m.color}`}}/></div>
              </div>
            ))}
          </div>
          <div style={{marginTop:7,background:"rgba(0,18,38,.5)",border:"1px solid #00e5ff11",borderRadius:6,padding:"6px 8px"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
              <span style={{fontSize:8,color:"#4a7a9a"}}>DEBRIS COUNT</span>
              <span className="mono" style={{fontSize:10,color:C.red}}>156</span>
            </div>
            <div style={{fontSize:8,color:"#3a6a80"}}>↑ 3 new objects in last 6h</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── SATELLITES PAGE ────────────────────────────────── */
const SatellitesPage=({satellites=[], onNavigate})=>{

  // ── Special objects always shown (ISS, Hubble, Webb) ──
  const SPECIAL_OBJECTS = [
    {
      id:"ISS", satelliteId:"ISS", status:"Active",
      alt:408, vel:7.66, health:99, lat:28.6, lng:77.2,
      inclination:51.6, period:92.9, signal:-89, fuel:100,
      launched:"1998-11-20",
      position:{altitude:408,latitude:28.6,longitude:77.2},
      orbit:{velocity:7.66,inclination:51.6,period:92.9},
      health:{overall:99}, fuelLevel:100,
      _isSpecial: true,
    },
    {
      id:"HUBBLE", satelliteId:"HUBBLE", status:"Active",
      alt:540, vel:7.59, health:82, lat:28.5, lng:-20.0,
      inclination:28.5, period:95.4, signal:-91, fuel:0,
      launched:"1990-04-24",
      position:{altitude:540,latitude:28.5,longitude:-20.0},
      orbit:{velocity:7.59,inclination:28.5,period:95.4},
      health:{overall:82}, fuelLevel:0,
      _isSpecial: true,
    },
    {
      id:"JWST", satelliteId:"JWST", status:"Active",
      alt:1500000, vel:0.5, health:98, lat:0, lng:0,
      inclination:0, period:365*24*60, signal:-95, fuel:85,
      launched:"2021-12-25",
      position:{altitude:1500000,latitude:0,longitude:0},
      orbit:{velocity:0.5,inclination:0,period:525600},
      health:{overall:98}, fuelLevel:85,
      _isSpecial: true,
    },
  ];

  // Merge: special objects first, then API satellites
  // Avoid duplicates if backend also returns ISS
  const apiIds = new Set(satellites.map(s => s.satelliteId || s.id));
  const extras = SPECIAL_OBJECTS.filter(s => !apiIds.has(s.id));
  const allSats = [...extras, ...satellites];

  // Normalise all to UI shape
  const rows = allSats.map(s=>({
    id:          s.satelliteId || s.id,
    status:      s.status,
    alt:         s.position?.altitude  ?? s.alt  ?? 0,
    vel:         s.orbit?.velocity     ?? s.vel  ?? 0,
    health:      s.health?.overall     ?? (typeof s.health==="number"?s.health:0),
    lat:         s.position?.latitude  ?? s.lat  ?? 0,
    lng:         s.position?.longitude ?? s.lng  ?? 0,
    inclination: s.orbit?.inclination  ?? s.inclination ?? 0,
    period:      s.orbit?.period       ?? s.period ?? 0,
    signal:      s.signal ?? 0,
    fuel:        s.fuelLevel ?? s.fuel ?? 0,
    launched:    s.launchedAt ? new Date(s.launchedAt).toISOString().slice(0,10) : s.launched ?? "—",
    // Pass full raw object for the modal
    _raw: s,
  }));
  const [search,setSearch]=useState("");
  const [selected,setSelected]=useState(null);
  const [filter,setFilter]=useState("All");
  const filtered=rows.filter(s=>(filter==="All"||s.status===filter)&&s.id.toLowerCase().includes(search.toLowerCase()));
  return(
    <div className="page-container">
      <SectionTitle label="SATELLITE FLEET MANAGEMENT">
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {["All","Active","Maintenance","Offline"].map(f=>(
            <button key={f} onClick={()=>setFilter(f)} style={{padding:"4px 10px",borderRadius:5,border:`1px solid ${filter===f?C.cyan+"55":"#00e5ff1a"}`,background:filter===f?"rgba(0,229,255,.12)":"transparent",color:filter===f?C.cyan:"#4a7a9a",fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>{f}</button>
          ))}
          <div style={{position:"relative"}}>
            <Search size={11} color="#4a7a9a" style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)"}}/>
            <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search satellite..."/>
          </div>
        </div>
      </SectionTitle>
      <GlassCard>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{borderBottom:"1px solid #00e5ff11"}}>
              {["ID","Status","Altitude","Velocity","Health","Signal","Fuel","Launched","Actions"].map(h=>(
                <th key={h} style={{padding:"9px 12px",textAlign:"left",fontSize:9,color:"#4a7a9a",fontFamily:"'Orbitron'",letterSpacing:.5,fontWeight:400}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((s,i)=>(
              <tr key={s.id} className="table-row row-in" style={{animationDelay:`${i*.04}s`}}>
                <td style={{padding:"9px 12px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span className="orb" style={{fontSize:11,color:
                      s.id==="ISS"?C.cyan:s.id==="HUBBLE"?C.purple:s.id==="JWST"?C.yellow:C.cyan
                    }}>{s.id}</span>
                    {(s.id==="ISS"||s.id==="HUBBLE"||s.id==="JWST")&&(
                      <Tag label={s.id==="ISS"?"STATION":s.id==="JWST"?"L2":"TELESCOPE"}
                        color={s.id==="ISS"?C.cyan:s.id==="HUBBLE"?C.purple:C.yellow}/>
                    )}
                  </div>
                </td>
                <td style={{padding:"9px 12px"}}><div style={{display:"flex",alignItems:"center",gap:5}}><StatusDot status={s.status}/><span style={{fontSize:10,color:"#c8e6f5"}}>{s.status}</span></div></td>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:11,color:"#c8e6f5"}}>{s.alt} km</span></td>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:11,color:"#c8e6f5"}}>{s.vel} km/s</span></td>
                <td style={{padding:"9px 12px",width:100}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div className="progress-bar" style={{flex:1}}><div className="progress-fill" style={{width:`${s.health}%`,background:s.health>70?C.green:s.health>40?C.orange:C.red}}/></div>
                    <span className="mono" style={{fontSize:9,color:"#8bafc0",width:28}}>{s.health}%</span>
                  </div>
                </td>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:s.signal<-100?C.red:C.cyan}}>{s.signal} dBm</span></td>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:s.fuel<30?C.orange:C.green}}>{s.fuel}%</span></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{s.launched}</span></td>
                <td style={{padding:"9px 12px"}}><div style={{display:"flex",gap:5}}>
                  <IconBtn icon={Eye} onClick={()=>setSelected(s._raw||s)} title="View Details"/>
                  <IconBtn icon={Target} onClick={()=>{}} title="Track"/>
                  <IconBtn icon={Radio} onClick={()=>{}} title="Ping"/>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length===0&&<div style={{padding:24,textAlign:"center",color:"#3a6a80",fontSize:11}}>{rows.length===0?"Loading satellites...":"No satellites match filter"}</div>}
      </GlassCard>
      {/* Stats row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginTop:14}}>
        {[{l:"Total Fleet",v:rows.length,c:C.cyan},{l:"Active",v:rows.filter(s=>s.status==="Active").length,c:C.green},{l:"Maintenance",v:rows.filter(s=>s.status==="Maintenance").length,c:C.orange},{l:"Offline",v:rows.filter(s=>s.status==="Offline").length,c:C.red}].map(s=>(
          <GlassCard key={s.l} style={{padding:"14px 16px",textAlign:"center"}}>
            <div className="orb" style={{fontSize:22,color:s.c,marginBottom:3}}>{s.v}</div>
            <div style={{fontSize:10,color:"#4a7a9a"}}>{s.l}</div>
          </GlassCard>
        ))}
      </div>
      {selected&&<SatModal sat={selected} onClose={()=>setSelected(null)} onNavigate={onNavigate}/>}
    </div>
  );
};

/* ─── DEBRIS PAGE ────────────────────────────────────── */
const DebrisPage=({debris=[]})=>{
  const rows=debris.map(d=>({
    id:   d.debrisId||d.id,
    size: d.size,
    risk: d.riskLevel||d.risk,
    alt:  d.position?.altitude??d.alt??0,
    vel:  d.velocity?.speed??d.vel??0,
    dist: d.closestApproachKm??d.dist??0,
    origin: d.origin||"Unknown",
    tracked: d.detectedAt?new Date(d.detectedAt).toISOString().slice(0,10):d.tracked||"—",
  }));
  const [filter,setFilter]=useState("All");
  const [search,setSearch]=useState("");
  const filtered=rows.filter(d=>(filter==="All"||d.risk===filter)&&d.id.toLowerCase().includes(search.toLowerCase()));
  return(
    <div className="page-container">
      <SectionTitle label="DEBRIS TRACKING SYSTEM">
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {["All","High","Medium","Low"].map(f=>(
            <button key={f} onClick={()=>setFilter(f)} style={{padding:"4px 10px",borderRadius:5,border:`1px solid ${filter===f?(f==="High"?C.red:f==="Medium"?C.orange:f==="Low"?C.yellow:C.cyan)+"55":"#00e5ff1a"}`,background:filter===f?"rgba(0,229,255,.08)":"transparent",color:filter===f?C.cyan:"#4a7a9a",fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>{f}</button>
          ))}
          <div style={{position:"relative"}}>
            <Search size={11} color="#4a7a9a" style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)"}}/>
            <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search debris ID..."/>
          </div>
        </div>
      </SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}>
        {[{l:"Total Tracked",v:rows.length||156,c:C.cyan},{l:"High Risk",v:rows.filter(d=>d.risk==="High"||d.risk==="Critical").length,c:C.red},{l:"Within 10km",v:rows.filter(d=>d.dist<10).length,c:C.orange}].map(s=>(
          <GlassCard key={s.l} style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div className="orb" style={{fontSize:20,color:s.c}}>{s.v}</div><div style={{fontSize:9,color:"#4a7a9a"}}>{s.l}</div></div>
            <Trash2 size={22} color={s.c+"55"}/>
          </GlassCard>
        ))}
      </div>
      <GlassCard>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{borderBottom:"1px solid #00e5ff11"}}>
              {["Debris ID","Size","Risk","Altitude","Velocity","Distance","Origin","Tracked Since","Actions"].map(h=>(
                <th key={h} style={{padding:"9px 12px",textAlign:"left",fontSize:9,color:"#4a7a9a",fontFamily:"'Orbitron'",letterSpacing:.5,fontWeight:400}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length===0
              ? <tr><td colSpan={9} style={{padding:24,textAlign:"center",color:"#3a6a80",fontSize:11}}>{rows.length===0?"Loading debris data...":"No debris match filter"}</td></tr>
              : filtered.map((d,i)=>{
              const rc=d.risk==="High"||d.risk==="Critical"?C.red:d.risk==="Medium"?C.orange:C.yellow;
              return(
                <tr key={d.id} className="table-row row-in" style={{animationDelay:`${i*.04}s`}}>
                  <td style={{padding:"9px 12px"}}><span className="orb" style={{fontSize:10,color:"#c8e6f5"}}>{d.id}</span></td>
                  <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#8bafc0"}}>{d.size}</span></td>
                  <td style={{padding:"9px 12px"}}><Tag label={(d.risk||"Low").toUpperCase()} color={rc}/></td>
                  <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:"#c8e6f5"}}>{d.alt} km</span></td>
                  <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:"#c8e6f5"}}>{d.vel} km/s</span></td>
                  <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:d.dist<10?C.red:d.dist<30?C.orange:C.green}}>{d.dist} km</span></td>
                  <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{d.origin}</span></td>
                  <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{d.tracked}</span></td>
                  <td style={{padding:"9px 12px"}}><div style={{display:"flex",gap:5}}>
                    <IconBtn icon={Target} onClick={()=>{}} title="Track"/>
                    <IconBtn icon={AlertTriangle} onClick={()=>{}} title="Flag" danger/>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};

/* ─── ALERTS PAGE ────────────────────────────────────── */
const AlertsPage=({alerts,onAck,onAckAll})=>{
  const [filter,setFilter]=useState("All");
  const [selected,setSelected]=useState(null);
  const filtered=alerts.filter(a=>filter==="All"||a.level===filter||(filter==="Unread"&&!a.ack));
  const unread=alerts.filter(a=>!a.ack).length;
  return(
    <div className="page-container">
      <SectionTitle label="MISSION ALERTS">
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {["All","Unread","High","Medium","Low"].map(f=>(
            <button key={f} onClick={()=>setFilter(f)} style={{padding:"4px 10px",borderRadius:5,border:`1px solid ${filter===f?C.cyan+"55":"#00e5ff1a"}`,background:filter===f?"rgba(0,229,255,.1)":"transparent",color:filter===f?C.cyan:"#4a7a9a",fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>{f}{f==="Unread"&&unread>0?` (${unread})`:""}</button>
          ))}
          <button onClick={onAckAll} style={{padding:"4px 12px",borderRadius:5,border:`1px solid ${C.green}33`,background:"rgba(0,230,118,.07)",color:C.green,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>✓ ACK ALL</button>
        </div>
      </SectionTitle>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {filtered.map((a,i)=>(
          <div key={a.id} onClick={()=>setSelected(a)} className="card row-in" style={{animationDelay:`${i*.05}s`,background:a.color+"07",border:`1px solid ${a.color}${a.ack?"11":"33"}`,borderRadius:9,padding:"12px 14px",cursor:"pointer",opacity:a.ack?.6:1,transition:"all .2s"}}
            onMouseEnter={e=>e.currentTarget.style.borderColor=a.color+"66"}
            onMouseLeave={e=>e.currentTarget.style.borderColor=a.color+(a.ack?"11":"33")}>
            <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
              <AlertTriangle size={15} color={a.color} style={{flexShrink:0,marginTop:2}}/>
              <div style={{flex:1}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                  <div style={{display:"flex",gap:7,alignItems:"center"}}>
                    <Tag label={a.level.toUpperCase()+" RISK"} color={a.color}/>
                    {a.ack&&<Tag label="ACKNOWLEDGED" color={C.green}/>}
                    {a.eta!=="—"&&<Tag label={`ETA ${a.eta}`} color={C.orange}/>}
                  </div>
                  <span style={{fontSize:9,color:"#4a7a9a"}}>{a.time}</span>
                </div>
                <div className="orb" style={{fontSize:12,color:"#d0eeff",fontWeight:700,marginBottom:3}}>{a.title}</div>
                <div style={{fontSize:10,color:"#6a9ab0",marginBottom:3}}>{a.sub}</div>
                <div style={{fontSize:10,color:a.color}}>{a.detail}</div>
              </div>
              {!a.ack&&<button onClick={e=>{e.stopPropagation();onAck(a.id);}} style={{background:"rgba(0,230,118,.1)",border:`1px solid ${C.green}33`,borderRadius:6,padding:"5px 10px",color:C.green,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer",flexShrink:0}}>ACK</button>}
            </div>
          </div>
        ))}
        {filtered.length===0&&<div style={{textAlign:"center",color:"#3a6a80",padding:40,fontSize:12}}>✓ No alerts in this category</div>}
      </div>
      {selected&&<AlertModal alert={selected} onClose={()=>setSelected(null)} onAck={onAck}/>}
    </div>
  );
};

/* ─── TELEMETRY PAGE ─────────────────────────────────── */
const TelemetryPage=({velData=[],currentVel=7.66,satellites=[]})=>{
  const [activeSat,setActiveSat]=useState("SAT-ALPHA-7");

  // Build satellite options — use real data or fallback
  const satOptions = satellites.length > 0
    ? satellites.filter(s=>s.status==="Active").map(s=>s.satelliteId||s.id)
    : ["SAT-ALPHA-7","SAT-BETA-3","SAT-GAMMA-1","SAT-ECHO-2"];

  // Ensure velData has enough points for charts
  const chartData = velData.length > 0 ? velData : Array.from({length:10},(_,i)=>({
    time:`${10+i}:00`, velocity:7.5+Math.random()*0.5, altitude:548+Math.random()*4
  }));

  // Get selected satellite details from real data or fallback
  const selSat = satellites.find(s=>(s.satelliteId||s.id)===activeSat);
  const kpis = [
    {l:"Velocity",  v:`${currentVel.toFixed(2)}`, u:"km/s", c:C.cyan},
    {l:"Altitude",  v:`${selSat?.position?.altitude ?? 550}`, u:"km", c:C.purple},
    {l:"Health",    v:`${selSat?.health?.overall ?? 98}`, u:"%", c:C.green},
    {l:"Collision P",v:"14.2", u:"%", c:C.red},
    {l:"Fuel",      v:`${selSat?.fuelLevel ?? 72}`, u:"%", c:C.yellow},
  ];

  const radarData=[{subject:"Signal",A:87},{subject:"Health",A:selSat?.health?.overall??98},{subject:"Fuel",A:selSat?.fuelLevel??72},{subject:"Sync",A:94},{subject:"Power",A:selSat?.health?.power??88}];
  return(
    <div className="page-container">
      <SectionTitle label="TELEMETRY DATA CENTER">
        <select value={activeSat} onChange={e=>setActiveSat(e.target.value)} style={{background:"rgba(0,20,45,.7)",border:"1px solid #00e5ff22",borderRadius:6,color:C.cyan,fontSize:10,padding:"4px 10px",fontFamily:"'Orbitron'"}}>
          {satOptions.map(s=><option key={s}>{s}</option>)}
        </select>
      </SectionTitle>
      {/* KPI cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:14}}>
        {kpis.map(k=>(
          <GlassCard key={k.l} className="card" style={{padding:"12px 14px"}}>
            <div style={{fontSize:9,color:"#4a7a9a",marginBottom:4}}>{k.l}</div>
            <div className="mono" style={{fontSize:20,color:k.c,fontWeight:700}}>{k.v}<span style={{fontSize:10,marginLeft:3}}>{k.u}</span></div>
          </GlassCard>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:12,marginBottom:12}}>
        <GlassCard style={{padding:"14px"}}>
          <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>VELOCITY & ALTITUDE OVER TIME</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#0a2030"/>
              <XAxis dataKey="time" tick={{fontSize:8,fill:"#3a6a80"}} stroke="#0a2030"/>
              <YAxis yAxisId="left" tick={{fontSize:8,fill:"#3a6a80"}} stroke="#0a2030" domain={[5,11]}/>
              <YAxis yAxisId="right" orientation="right" tick={{fontSize:8,fill:"#3a6a80"}} stroke="#0a2030"/>
              <Tooltip contentStyle={{background:"#071828",border:"1px solid #00e5ff33",borderRadius:6,fontSize:10}}/>
              <Line yAxisId="left" type="monotone" dataKey="velocity" stroke={C.cyan} strokeWidth={2} dot={false} name="Velocity (km/s)"/>
              <Line yAxisId="right" type="monotone" dataKey="altitude" stroke={C.purple} strokeWidth={2} dot={false} name="Altitude (km)"/>
            </LineChart>
          </ResponsiveContainer>
        </GlassCard>
        <GlassCard style={{padding:"14px"}}>
          <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>SYSTEM RADAR</div>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#00e5ff11"/>
              <PolarAngleAxis dataKey="subject" tick={{fontSize:9,fill:"#4a7a9a"}}/>
              <PolarRadiusAxis angle={30} domain={[0,100]} tick={false} axisLine={false}/>
              <Radar name="Metrics" dataKey="A" stroke={C.cyan} fill={C.cyan} fillOpacity={0.15} strokeWidth={2}/>
            </RadarChart>
          </ResponsiveContainer>
        </GlassCard>
      </div>
      <GlassCard style={{padding:"14px"}}>
        <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>SUBSYSTEM STATUS</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
          {[{l:"Power",v:94,c:C.green},{l:"Comms",v:87,c:C.cyan},{l:"Thermal",v:78,c:C.yellow},{l:"Attitude",v:99,c:C.green},{l:"Propulsion",v:72,c:C.cyan},{l:"Payload",v:91,c:C.purple},{l:"Navigation",v:96,c:C.green},{l:"Memory",v:47,c:C.orange}].map(m=>(
            <div key={m.l} style={{background:"rgba(0,18,38,.5)",border:"1px solid #00e5ff11",borderRadius:7,padding:"8px 10px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <span style={{fontSize:9,color:"#6a9ab0"}}>{m.l}</span>
                <span className="mono" style={{fontSize:10,color:m.c}}>{m.v}%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{width:`${m.v}%`,background:m.c,boxShadow:`0 0 4px ${m.c}`}}/></div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

/* ─── AI INSIGHTS PAGE ───────────────────────────────── */
const AIPage=()=>{
  const [processing,setProcessing]=useState(false);
  const [processed,setProcessed]=useState(false);
  const [input,setInput]=useState("");
  const [chat,setChat]=useState([
    {role:"ai",text:"Mission AI initialized. I have analyzed current orbital data for all 24 active satellites. Collision probability for SAT-ALPHA-7 is elevated at 14.2%. Recommend immediate orbit adjustment."},
  ]);
  const runAnalysis=()=>{
    setProcessing(true);
    setTimeout(()=>{setProcessing(false);setProcessed(true);},2200);
  };
  const sendMsg=()=>{
    if(!input.trim())return;
    const q=input;
    setChat(c=>[...c,{role:"user",text:q}]);
    setInput("");
    setTimeout(()=>{
      const replies=["Analysis complete. Based on current trajectories, I recommend adjusting SAT-ALPHA-7 orbit by +0.4° inclination to avoid DEBRIS-4521.","Debris cluster in sector 7B has increased density by 12% over last 48 hours. Monitoring.","Collision window for SAT-ALPHA-7 and DEBRIS-4521 opens in approximately 8 minutes. Initiating avoidance protocol.","All ground stations are reporting nominal signal strength. Next telemetry sync in 14 minutes."];
      setChat(c=>[...c,{role:"ai",text:replies[Math.floor(Math.random()*replies.length)]}]);
    },900);
  };
  const insights=[
    {title:"Collision Risk Elevated",desc:"SAT-ALPHA-7 has 14.2% collision probability with DEBRIS-4521 in next 8 min.",sev:"High",color:C.red},
    {title:"Orbit Drift Detected",desc:"SAT-GAMMA-1 showing 0.8° inclination drift — monitor over next 24h.",sev:"Medium",color:C.orange},
    {title:"Fuel Optimization",desc:"SAT-DELTA-9 fuel at 21%. Recommend hibernation mode to extend mission life.",sev:"Medium",color:C.orange},
    {title:"Tracking Window Open",desc:"Weather and atmospheric conditions optimal for all ground stations.",sev:"Info",color:C.cyan},
    {title:"Debris Field Expanding",desc:"Sector 7B debris count increased by 3 objects in last 6 hours.",sev:"Low",color:C.yellow},
  ];
  return(
    <div className="page-container">
      <SectionTitle label="AI MISSION INTELLIGENCE">
        <div style={{display:"flex",gap:8}}>
          <button onClick={runAnalysis} disabled={processing} style={{padding:"5px 14px",background:"rgba(124,77,255,.12)",border:`1px solid ${C.purple}44`,borderRadius:6,color:C.purple,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer",display:"flex",alignItems:"center",gap:5}}>
            {processing?<><span className="spin" style={{width:10,height:10,border:`1.5px solid ${C.purple}`,borderTop:`1.5px solid transparent`,borderRadius:"50%",display:"inline-block"}}/> ANALYZING...</>:<><Brain size={10}/> RUN ANALYSIS</>}
          </button>
        </div>
      </SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {insights.map((ins,i)=>(
            <GlassCard key={i} className="card" style={{padding:"12px 14px",borderLeft:`3px solid ${ins.color}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
                <div className="orb" style={{fontSize:11,color:ins.color,fontWeight:700}}>{ins.title}</div>
                <Tag label={ins.sev.toUpperCase()} color={ins.color}/>
              </div>
              <div style={{fontSize:11,color:"#8bafc0",lineHeight:1.5}}>{ins.desc}</div>
            </GlassCard>
          ))}
          {processed&&(
            <GlassCard style={{padding:"12px 14px",border:`1px solid ${C.green}33`,animation:"slide-in-up .4s ease"}}>
              <div className="orb" style={{fontSize:10,color:C.green,marginBottom:6}}>✓ ANALYSIS COMPLETE</div>
              <div style={{fontSize:10,color:"#8bafc0",lineHeight:1.6}}>
                Processed 24 satellites · 156 debris objects · 5 ground stations.<br/>
                Overall fleet health: <span style={{color:C.green}}>Good (87%)</span>.<br/>
                Priority action: Adjust SAT-ALPHA-7 orbit within <span style={{color:C.red}}>8 minutes</span>.
              </div>
            </GlassCard>
          )}
        </div>
        {/* AI Chat */}
        <GlassCard style={{display:"flex",flexDirection:"column",height:460}}>
          <div style={{padding:"12px 14px",borderBottom:"1px solid #00e5ff0a",display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:28,height:28,borderRadius:"50%",background:"rgba(124,77,255,.2)",border:"1px solid #7c4dff44",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Brain size={14} color={C.purple}/>
            </div>
            <div>
              <div className="orb" style={{fontSize:10,color:C.purple}}>MISSION AI</div>
              <div style={{display:"flex",alignItems:"center",gap:4}}><span className="blink" style={{width:5,height:5,borderRadius:"50%",background:C.green,display:"inline-block"}}/><span style={{fontSize:8,color:C.green}}>ONLINE</span></div>
            </div>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"10px 12px",display:"flex",flexDirection:"column",gap:8}}>
            {chat.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
                <div style={{maxWidth:"82%",background:m.role==="user"?"rgba(0,229,255,.1)":"rgba(124,77,255,.1)",border:`1px solid ${m.role==="user"?C.cyan:C.purple}22`,borderRadius:8,padding:"7px 10px"}}>
                  <div style={{fontSize:10,color:m.role==="user"?"#c8e6f5":"#b0a0e0",lineHeight:1.5}}>{m.text}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{padding:"8px 10px",borderTop:"1px solid #00e5ff0a",display:"flex",gap:7}}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendMsg()} placeholder="Ask Mission AI..." style={{flex:1,background:"rgba(0,18,40,.7)",border:"1px solid #00e5ff22",borderRadius:7,padding:"7px 10px",color:"#d0eeff",fontSize:11,outline:"none"}}/>
            <button onClick={sendMsg} style={{background:"rgba(124,77,255,.15)",border:`1px solid ${C.purple}44`,borderRadius:7,width:32,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
              <Send size={13} color={C.purple}/>
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

/* ─── ORBIT ANALYSIS PAGE ────────────────────────────── */
const OrbitPage=({satellites=[]})=>{
  // Normalise DB shape → UI shape
  const rows = satellites.length > 0 ? satellites.map(s=>({
    id:          s.satelliteId || s.id || "UNKNOWN",
    status:      s.status || "Unknown",
    alt:         s.position?.altitude  ?? s.alt  ?? 0,
    vel:         s.orbit?.velocity     ?? s.vel  ?? 0,
    inclination: s.orbit?.inclination  ?? s.inclination ?? 0,
    period:      s.orbit?.period       ?? s.period ?? 0,
  })) : [
    // Fallback data if backend not connected
    {id:"SAT-ALPHA-7",status:"Active",alt:550,vel:7.66,inclination:51.6,period:95.6},
    {id:"SAT-BETA-3", status:"Active",alt:480,vel:7.81,inclination:45.0,period:93.1},
    {id:"SAT-GAMMA-1",status:"Active",alt:620,vel:7.52,inclination:63.4,period:97.2},
    {id:"SAT-ECHO-2", status:"Active",alt:590,vel:7.60,inclination:97.8,period:96.4},
  ];

  const activeSats = rows.filter(s=>s.status==="Active");
  const barData    = activeSats.map(s=>({
    name:     s.id.replace("SAT-",""),
    altitude: s.alt,
    velocity: +(s.vel * 10).toFixed(1),
  }));

  return(
    <div className="page-container">
      <SectionTitle label="ORBIT ANALYSIS CENTER"/>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:12,marginBottom:12}}>
        <GlassCard style={{padding:14}}>
          <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>ALTITUDE DISTRIBUTION BY SATELLITE</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#0a2030"/>
              <XAxis dataKey="name" tick={{fontSize:9,fill:"#3a6a80"}} stroke="#0a2030"/>
              <YAxis tick={{fontSize:9,fill:"#3a6a80"}} stroke="#0a2030"/>
              <Tooltip contentStyle={{background:"#071828",border:"1px solid #00e5ff33",borderRadius:6,fontSize:10}}/>
              <Bar dataKey="altitude" fill={C.cyan} radius={[3,3,0,0]} fillOpacity={0.8}/>
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
        <GlassCard style={{padding:14}}>
          <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>ORBITAL PARAMETERS</div>
          <div style={{display:"flex",flexDirection:"column",gap:7,overflowY:"auto",maxHeight:260}}>
            {activeSats.length===0
              ? <div style={{color:"#3a6a80",fontSize:11,padding:12}}>Loading satellite data...</div>
              : activeSats.map(s=>(
              <div key={s.id} style={{background:"rgba(0,18,38,.5)",border:"1px solid #00e5ff11",borderRadius:7,padding:"7px 10px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span className="orb" style={{fontSize:9,color:C.cyan}}>{s.id}</span>
                  <span style={{fontSize:8,color:"#4a7a9a"}}>{s.inclination}° incl.</span>
                </div>
                <div style={{display:"flex",gap:12}}>
                  <span style={{fontSize:9,color:"#8bafc0"}}>Alt: <span className="mono" style={{color:"#c8e6f5"}}>{s.alt}km</span></span>
                  <span style={{fontSize:9,color:"#8bafc0"}}>T: <span className="mono" style={{color:"#c8e6f5"}}>{s.period}min</span></span>
                  <span style={{fontSize:9,color:"#8bafc0"}}>Vel: <span className="mono" style={{color:"#c8e6f5"}}>{s.vel}km/s</span></span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
      <GlassCard style={{padding:14}}>
        <div className="orb" style={{fontSize:10,color:"#8bafc0",letterSpacing:1,marginBottom:10}}>CONJUNCTIONS & CLOSE APPROACHES (Next 24h)</div>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid #00e5ff11"}}>
            {["Primary Object","Secondary Object","TCA","Min Distance","Probability","Action"].map(h=><th key={h} style={{padding:"8px 12px",textAlign:"left",fontSize:9,color:"#4a7a9a",fontFamily:"'Orbitron'",fontWeight:400}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {[{a:"SAT-ALPHA-7",b:"DEBRIS-4521",tca:"14:43:21",dist:"2.4 km",prob:"14.2%",risk:"High"},
              {a:"SAT-BETA-3",b:"DEBRIS-3102",tca:"16:12:08",dist:"18.2 km",prob:"3.1%",risk:"Medium"},
              {a:"SAT-ECHO-2",b:"DEBRIS-5567",tca:"19:55:44",dist:"29.1 km",prob:"0.8%",risk:"Low"}].map((r,i)=>(
              <tr key={i} className="table-row"><td style={{padding:"9px 12px"}}><span className="orb" style={{fontSize:10,color:C.cyan}}>{r.a}</span></td>
              <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#c8e6f5"}}>{r.b}</span></td>
              <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:"#c8e6f5"}}>{r.tca}</span></td>
              <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:r.risk==="High"?C.red:r.risk==="Medium"?C.orange:C.green}}>{r.dist}</span></td>
              <td style={{padding:"9px 12px"}}><Tag label={r.prob} color={r.risk==="High"?C.red:r.risk==="Medium"?C.orange:C.green}/></td>
              <td style={{padding:"9px 12px"}}><button style={{padding:"4px 10px",background:"rgba(0,229,255,.08)",border:"1px solid #00e5ff22",borderRadius:5,color:C.cyan,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>MANEUVER</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};

/* ─── REPORTS PAGE ───────────────────────────────────── */
const ReportsPage=()=>{
  const [gen,setGen]=useState(false);
  return(
    <div className="page-container">
      <SectionTitle label="MISSION REPORTS">
        <button onClick={()=>{setGen(true);setTimeout(()=>setGen(false),2000);}} style={{display:"flex",alignItems:"center",gap:6,padding:"5px 14px",background:"rgba(0,229,255,.1)",border:`1px solid ${C.cyan}44`,borderRadius:6,color:C.cyan,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>
          {gen?<><span className="spin" style={{width:10,height:10,border:`1.5px solid ${C.cyan}`,borderTop:"1.5px solid transparent",borderRadius:"50%",display:"inline-block"}}/> GENERATING...</>:<><Plus size={10}/> GENERATE REPORT</>}
        </button>
      </SectionTitle>
      <GlassCard>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid #00e5ff11"}}>
            {["Report ID","Title","Date","Type","Status","Size","Actions"].map(h=><th key={h} style={{padding:"9px 12px",textAlign:"left",fontSize:9,color:"#4a7a9a",fontFamily:"'Orbitron'",fontWeight:400}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {REPORTS.map((r,i)=>(
              <tr key={r.id} className="table-row row-in" style={{animationDelay:`${i*.05}s`}}>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:"#8bafc0"}}>{r.id}</span></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:11,color:"#c8e6f5"}}>{r.title}</span></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{r.date}</span></td>
                <td style={{padding:"9px 12px"}}><Tag label={r.type.toUpperCase()} color={C.cyan}/></td>
                <td style={{padding:"9px 12px"}}><Tag label={r.status.toUpperCase()} color={r.status==="Final"?C.green:C.orange}/></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{r.size}</span></td>
                <td style={{padding:"9px 12px"}}><div style={{display:"flex",gap:5}}>
                  <IconBtn icon={Eye} onClick={()=>{}} title="View"/>
                  <IconBtn icon={Download} onClick={()=>{}} title="Download"/>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};

/* ─── SETTINGS PAGE ──────────────────────────────────── */
const Toggle=({on,onToggle})=>(
  <button onClick={onToggle} style={{background:"none",border:"none",cursor:"pointer",padding:0}}>
    {on?<ToggleRight size={24} color={C.cyan}/>:<ToggleLeft size={24} color="#3a6a80"/>}
  </button>
);

const SettingsPage=()=>{
  const [s,setS]=useState({liveData:true,soundAlerts:false,autoAck:false,darkMap:true,orbitPaths:true,debrisVis:true,aiInsights:true,notifications:true,dataLogging:true,encryptedComms:true});
  const toggle=k=>setS(prev=>({...prev,[k]:!prev[k]}));
  const [range,setRange]=useState({updateRate:2500,mapZoom:1,alertThreshold:5});
  const groups=[
    {title:"Live Data & Streaming",items:[{k:"liveData",l:"Real-time Data Stream",d:"Enable live telemetry updates"},{k:"dataLogging",l:"Data Logging",d:"Log all telemetry to disk"},{k:"autoAck",l:"Auto-Acknowledge Low Alerts",d:"Automatically dismiss low priority alerts"}]},
    {title:"Display & Visualization",items:[{k:"darkMap",l:"Dark Map Theme",d:"Use dark satellite map style"},{k:"orbitPaths",l:"Show Orbit Paths",d:"Display orbital trajectory lines"},{k:"debrisVis",l:"Debris Visualization",d:"Show debris markers on map"}]},
    {title:"Alerts & Notifications",items:[{k:"soundAlerts",l:"Sound Alerts",d:"Play audio on high-risk alerts"},{k:"notifications",l:"Browser Notifications",d:"Push notifications when minimized"},{k:"aiInsights",l:"AI Recommendations",d:"Show AI-generated insights"}]},
    {title:"Security",items:[{k:"encryptedComms",l:"Encrypted Communications",d:"AES-256 data encryption"}]},
  ];
  return(
    <div className="page-container">
      <SectionTitle label="SYSTEM SETTINGS"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {groups.slice(0,2).map(g=>(
            <GlassCard key={g.title} style={{padding:14}}>
              <div className="orb" style={{fontSize:10,color:C.cyan,letterSpacing:1,marginBottom:10}}>{g.title}</div>
              {g.items.map((item,i)=>(
                <div key={item.k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:i<g.items.length-1?"1px solid #00e5ff08":"none"}}>
                  <div><div style={{fontSize:11,color:"#c8e6f5",marginBottom:2}}>{item.l}</div><div style={{fontSize:9,color:"#4a7a9a"}}>{item.d}</div></div>
                  <Toggle on={s[item.k]} onToggle={()=>toggle(item.k)}/>
                </div>
              ))}
            </GlassCard>
          ))}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {groups.slice(2).map(g=>(
            <GlassCard key={g.title} style={{padding:14}}>
              <div className="orb" style={{fontSize:10,color:C.cyan,letterSpacing:1,marginBottom:10}}>{g.title}</div>
              {g.items.map((item,i)=>(
                <div key={item.k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:i<g.items.length-1?"1px solid #00e5ff08":"none"}}>
                  <div><div style={{fontSize:11,color:"#c8e6f5",marginBottom:2}}>{item.l}</div><div style={{fontSize:9,color:"#4a7a9a"}}>{item.d}</div></div>
                  <Toggle on={s[item.k]} onToggle={()=>toggle(item.k)}/>
                </div>
              ))}
            </GlassCard>
          ))}
          <GlassCard style={{padding:14}}>
            <div className="orb" style={{fontSize:10,color:C.cyan,letterSpacing:1,marginBottom:10}}>PERFORMANCE TUNING</div>
            {[{l:"Update Rate",k:"updateRate",min:500,max:5000,unit:"ms"},{l:"Alert Threshold",k:"alertThreshold",min:1,max:20,unit:"%"}].map(r=>(
              <div key={r.k} style={{marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                  <span style={{fontSize:11,color:"#c8e6f5"}}>{r.l}</span>
                  <span className="mono" style={{fontSize:11,color:C.cyan}}>{range[r.k]}{r.unit}</span>
                </div>
                <input type="range" min={r.min} max={r.max} value={range[r.k]} onChange={e=>setRange(v=>({...v,[r.k]:+e.target.value}))} style={{width:"100%"}}/>
              </div>
            ))}
          </GlassCard>
          <div style={{display:"flex",gap:8}}>
            <button style={{flex:1,padding:"9px",background:"rgba(0,229,255,.08)",border:"1px solid #00e5ff33",borderRadius:7,color:C.cyan,fontFamily:"'Orbitron'",fontSize:9,cursor:"pointer"}} onClick={()=>alert("Settings saved ✓")}>SAVE SETTINGS</button>
            <button style={{flex:1,padding:"9px",background:"rgba(255,23,68,.07)",border:"1px solid #ff174422",borderRadius:7,color:C.red,fontFamily:"'Orbitron'",fontSize:9,cursor:"pointer"}}>RESET DEFAULTS</button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── USERS PAGE ─────────────────────────────────────── */
const UsersPage=()=>{
  const [users,setUsers]=useState(USERS_DATA);
  const statusCol={Online:C.green,Away:C.yellow,Offline:"#4a7a9a"};
  const accessCol={Full:C.red,Operator:C.cyan,Analyst:C.purple};
  return(
    <div className="page-container">
      <SectionTitle label="USER MANAGEMENT">
        <button style={{display:"flex",alignItems:"center",gap:6,padding:"5px 14px",background:"rgba(0,229,255,.1)",border:`1px solid ${C.cyan}44`,borderRadius:6,color:C.cyan,fontSize:9,fontFamily:"'Orbitron'",cursor:"pointer"}}>
          <UserPlus size={11}/> INVITE USER
        </button>
      </SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        {[{l:"Total Users",v:users.length,c:C.cyan},{l:"Online",v:users.filter(u=>u.status==="Online").length,c:C.green},{l:"Away",v:users.filter(u=>u.status==="Away").length,c:C.yellow},{l:"Offline",v:users.filter(u=>u.status==="Offline").length,c:"#4a7a9a"}].map(s=>(
          <GlassCard key={s.l} style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div className="orb" style={{fontSize:20,color:s.c}}>{s.v}</div><div style={{fontSize:9,color:"#4a7a9a"}}>{s.l}</div></div>
            <Users size={20} color={s.c+"44"}/>
          </GlassCard>
        ))}
      </div>
      <GlassCard>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid #00e5ff11"}}>
            {["User","Username","Role","Access Level","Status","Last Seen","Actions"].map(h=><th key={h} style={{padding:"9px 12px",textAlign:"left",fontSize:9,color:"#4a7a9a",fontFamily:"'Orbitron'",fontWeight:400}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {users.map((u,i)=>(
              <tr key={u.id} className="table-row row-in" style={{animationDelay:`${i*.05}s`}}>
                <td style={{padding:"9px 12px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:28,height:28,borderRadius:"50%",background:`linear-gradient(135deg,${C.cyan}22,${C.purple}22)`,border:`1px solid ${C.cyan}33`,display:"flex",alignItems:"center",justifyContent:"center"}}>
                      <span className="orb" style={{fontSize:8,color:C.cyan}}>{u.avatar}</span>
                    </div>
                    <span style={{fontSize:11,color:"#c8e6f5"}}>{u.name}</span>
                  </div>
                </td>
                <td style={{padding:"9px 12px"}}><span className="mono" style={{fontSize:10,color:"#8bafc0"}}>@{u.username}</span></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#c8e6f5"}}>{u.role}</span></td>
                <td style={{padding:"9px 12px"}}><Tag label={u.access.toUpperCase()} color={accessCol[u.access]||C.cyan}/></td>
                <td style={{padding:"9px 12px"}}><div style={{display:"flex",alignItems:"center",gap:5}}><StatusDot status={u.status}/><span style={{fontSize:10,color:"#c8e6f5"}}>{u.status}</span></div></td>
                <td style={{padding:"9px 12px"}}><span style={{fontSize:10,color:"#6a9ab0"}}>{u.last}</span></td>
                <td style={{padding:"9px 12px"}}><div style={{display:"flex",gap:5}}>
                  <IconBtn icon={Edit2} onClick={()=>{}} title="Edit"/>
                  <IconBtn icon={Trash} onClick={()=>setUsers(us=>us.filter(x=>x.id!==u.id))} title="Remove" danger/>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};

/* ══════════════════════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════════════════════ */
export default function SpaceDashboard({user={username:"admin",role:"Mission Control",avatar:"MC"},onLogout}){
  // ── All data + live socket updates from one hook ────
  const {
    satellites, debris, alerts, currentVel, velData,
    loading, error, isConnected, systemStats,
    ackAlert, ackAll, refresh,
  } = useSpaceData();

  const [activePage,setActivePage]=useState("Dashboard");
  const [isLive,setIsLive]=useState(true);
  const [mapZoom,setMapZoom]=useState(1);
  const [showNotif,setShowNotif]=useState(false);
  const [isFullscreen,setIsFullscreen]=useState(false);
  const [alertModal,setAlertModal]=useState(null);
  const containerRef=useRef(null);

  const unread=alerts.filter(a=>!a.ack&&!a.acknowledged).length;

  const toggleFullscreen=()=>{
    if(!document.fullscreenElement){containerRef.current?.requestFullscreen();setIsFullscreen(true);}
    else{document.exitFullscreen();setIsFullscreen(false);}
  };

  const navItems=[
    {icon:LayoutDashboard,label:"Dashboard"},
    {icon:Satellite,label:"Satellites"},
    {icon:Trash2,label:"Debris Tracking"},
    {icon:Bell,label:"Alerts",badge:unread},
    {icon:Activity,label:"Telemetry"},
    {icon:Brain,label:"AI Insights"},
    {icon:Globe,label:"Orbit Analysis"},
    {icon:FileText,label:"Reports"},
    {icon:Settings,label:"Settings"},
    {icon:Users,label:"Users"},
  ];

  const renderPage=()=>{
    const props={alerts,velData,currentVel,isLive,setIsLive,mapZoom,setMapZoom};
    switch(activePage){
      case "Dashboard":    return <DashboardPage {...props} onViewAllAlerts={()=>setActivePage("Alerts")} onAlertClick={setAlertModal} onAI={()=>setActivePage("AI Insights")}/>;
      case "Satellites":   return <SatellitesPage satellites={satellites} onNavigate={setActivePage}/>;
      case "Debris Tracking": return <DebrisPage debris={debris}/>;
      case "Alerts":       return <AlertsPage alerts={alerts} onAck={ackAlert} onAckAll={ackAll}/>;
      case "Telemetry":    return <TelemetryPage velData={velData} currentVel={currentVel} satellites={satellites}/>;
      case "AI Insights":  return <AIPage/>;
      case "Orbit Analysis": return <OrbitPage satellites={satellites}/>;
      case "Reports":      return <ReportsPage/>;
      case "Settings":     return <SettingsPage/>;
      case "Users":        return <UsersPage/>;
      default:             return null;
    }
  };

  const bottomStats=[
    {icon:Satellite,label:"SATELLITES",val:String((systemStats.activeSatellites ?? satellites.filter(s=>s.status==="Active").length) || "—"),color:C.cyan,page:"Satellites"},
    {icon:Trash2,label:"DEBRIS",val:String((systemStats.debrisTracked ?? debris.length) || "—"),color:C.red,page:"Debris Tracking"},
    {icon:Radio,label:"GND STATIONS",val:"5",color:C.yellow,page:null},
    {icon:Clock,label:"UPTIME",val:"15d 7h 42m",color:C.green,page:null},
    {icon:Wifi,label:"DATA STREAM",val:isConnected?"LIVE":"OFFLINE",color:isConnected?C.green:C.red,blink:isConnected,page:null},
    {icon:Cpu,label:"AI STATUS",val:"OPERATIONAL",color:C.green,page:"AI Insights"},
  ];

  return(
    <div ref={containerRef} className="exo" style={{background:"#020b18",height:"100vh",color:"#c8e6f5",display:"flex",flexDirection:"column",overflow:"hidden",fontFamily:"'Exo 2',sans-serif"}}>
      <style>{GLOBAL_CSS}</style>

      {/* ── HEADER ── */}
      <header style={{height:56,background:"rgba(2,14,30,.97)",borderBottom:"1px solid #00e5ff1a",display:"flex",alignItems:"center",padding:"0 18px",gap:20,backdropFilter:"blur(10px)",zIndex:100,flexShrink:0,boxShadow:"0 2px 30px rgba(0,229,255,.05)"}}>
        {/* Logo */}
        <div style={{display:"flex",alignItems:"center",gap:9,minWidth:165}}>
          <div style={{width:34,height:34,borderRadius:"50%",background:"linear-gradient(135deg,#00e5ff,#7c4dff)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 0 14px #00e5ff55"}}>
            <Satellite size={16} color="#fff"/>
          </div>
          <div>
            <div className="orb" style={{fontSize:10,fontWeight:700,color:C.cyan,letterSpacing:2}}>SPACE MONITORING</div>
            <div style={{fontSize:8,color:"#4a7a9a",letterSpacing:1.5}}>MISSION CONTROL SYSTEM</div>
          </div>
        </div>
        {/* Clock */}
        <div style={{flex:1,display:"flex",justifyContent:"center"}}><LiveClock/></div>
        {/* Controls */}
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          {/* System status */}
          <div style={{display:"flex",alignItems:"center",gap:7,padding:"5px 12px",background:"rgba(0,230,118,.07)",border:"1px solid #00e67622",borderRadius:7}}>
            <div className="pulse-dot" style={{position:"relative",width:7,height:7,borderRadius:"50%",background:C.green,color:C.green}}/>
            <div><div style={{fontSize:8,color:"#4a7a9a",letterSpacing:1}}>SYSTEM STATUS</div><div className="orb" style={{fontSize:9,color:C.green,fontWeight:700}}>OPERATIONAL</div></div>
          </div>
          {/* Radio btn */}
          <div style={{position:"relative"}}>
            <button onClick={()=>setIsLive(v=>!v)} className="icon-btn" title={isLive?"Pause Stream":"Resume Stream"} style={{background:isLive?"rgba(0,229,255,.08)":"rgba(255,109,0,.08)",border:`1px solid ${isLive?C.cyan:C.orange}22`,borderRadius:7,width:32,height:32}}>
              <Radio size={14} color={isLive?C.cyan:C.orange}/>
            </button>
          </div>
          {/* Bell btn */}
          <div style={{position:"relative"}}>
            <button onClick={()=>setShowNotif(v=>!v)} className="icon-btn" title="Notifications" style={{background:showNotif?"rgba(0,229,255,.15)":"rgba(0,229,255,.07)",border:`1px solid ${showNotif?C.cyan+"55":"#00e5ff22"}`,borderRadius:7,width:32,height:32}}>
              <Bell size={14} color={unread>0?C.orange:"#8bafc0"}/>
            </button>
            {unread>0&&<span style={{position:"absolute",top:-4,right:-4,width:16,height:16,borderRadius:"50%",background:C.red,fontSize:8,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontFamily:"'Orbitron'"}}>{unread}</span>}
            {showNotif&&<NotifPanel alerts={alerts} onClose={()=>setShowNotif(false)} onAck={id=>{ackAlert(id);}}/>}
          </div>
          {/* Fullscreen btn */}
          <button onClick={toggleFullscreen} className="icon-btn" title="Toggle Fullscreen" style={{background:"rgba(0,229,255,.07)",border:"1px solid #00e5ff22",borderRadius:7,width:32,height:32}}>
            {isFullscreen?<Minimize2 size={14} color="#8bafc0"/>:<Maximize2 size={14} color="#8bafc0"/>}
          </button>
          {/* User */}
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,#00326644,#0d1a3a)",border:"1.5px solid #00e5ff33",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <span className="orb" style={{fontSize:9,color:C.cyan,fontWeight:700}}>{user.avatar||user.username.slice(0,2).toUpperCase()}</span>
            </div>
            <div><div style={{fontSize:11,fontWeight:500,color:"#d0eeff"}}>{user.username}</div><div style={{fontSize:8,color:"#4a7a9a"}}>{user.role}</div></div>
            {onLogout&&(
              <button onClick={onLogout} title="Logout" className="icon-btn" style={{background:"rgba(255,23,68,.08)",border:"1px solid #ff174422",borderRadius:6,width:28,height:28}}>
                <LogOut size={12} color={C.red}/>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{display:"flex",flex:1,overflow:"hidden"}}>
        {/* ── SIDEBAR ── */}
        <aside style={{width:192,background:"rgba(2,10,24,.99)",borderRight:"1px solid #00e5ff12",display:"flex",flexDirection:"column",flexShrink:0,boxShadow:"2px 0 20px rgba(0,0,0,.4)"}}>
          <nav style={{flex:1,paddingTop:8,overflowY:"auto"}}>
            {navItems.map(({icon:Icon,label,badge})=>{
              const active=activePage===label;
              return(
                <div key={label} className={`nav-item${active?" active":""}`} onClick={()=>setActivePage(label)}
                  style={{display:"flex",alignItems:"center",gap:9,padding:"9px 14px",margin:"1px 0"}}>
                  <Icon size={14} color={active?C.cyan:"#4a7a9a"} style={{flexShrink:0}}/>
                  <span className="exo" style={{fontSize:12,fontWeight:active?600:400,color:active?C.cyan:"#7a9ab0",flex:1,letterSpacing:.3}}>{label}</span>
                  {badge>0&&<span style={{fontSize:8,background:C.red,color:"#fff",borderRadius:10,padding:"1px 5px",fontFamily:"'Orbitron'"}}>{badge}</span>}
                </div>
              );
            })}
          </nav>
          {/* Sidebar footer */}
          <div style={{padding:"10px 12px",borderTop:"1px solid #00e5ff0a",background:"rgba(0,229,255,.02)"}}>
            <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:3}}>
              <div className="blink" style={{width:6,height:6,borderRadius:"50%",background:isLive?C.green:C.orange}}/>
              <span className="orb" style={{fontSize:9,color:isLive?C.green:C.orange}}>{isLive?"CONNECTED":"PAUSED"}</span>
            </div>
            <div style={{fontSize:9,color:"#3a6a80"}}>Live Data Stream</div>
            <div style={{fontSize:9,color:"#3a6a80"}}>Latency: 32ms</div>
          </div>
        </aside>

        {/* ── PAGE CONTENT ── */}
        <main style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column",background:"#020c1a"}}>
          <div style={{flex:1,overflow:"hidden"}} key={activePage}>
            {renderPage()}
          </div>
          {/* ── STATUS BAR ── */}
          <div style={{background:"rgba(2,8,20,.99)",borderTop:"1px solid #00e5ff0a",padding:"6px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
            <span className="orb" style={{fontSize:8,color:"#2a5a7a",letterSpacing:2}}>SYSTEM STATUS OVERVIEW</span>
            <div style={{display:"flex",gap:20}}>
              {bottomStats.map((s,i)=>(
                <div key={i} onClick={()=>s.page&&setActivePage(s.page)} style={{display:"flex",alignItems:"center",gap:6,cursor:s.page?"pointer":"default",transition:"opacity .2s"}}
                  onMouseEnter={e=>{if(s.page)e.currentTarget.style.opacity=".7";}}
                  onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
                  <s.icon size={12} color={s.color}/>
                  <div><div style={{fontSize:7,color:"#3a6a80",letterSpacing:.5}}>{s.label}</div>
                  <div className={`mono${s.blink?" blink":""}`} style={{fontSize:11,fontWeight:600,color:s.color}}>{s.val}</div></div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>

      {/* Alert modal */}
      {alertModal&&<AlertModal alert={alertModal} onClose={()=>setAlertModal(null)} onAck={ackAlert}/>}
    </div>
  );
}