import { useState, useEffect, useRef } from "react";
import { Satellite, Eye, EyeOff, Shield, Wifi, Lock, User, AlertCircle, CheckCircle } from "lucide-react";

const CYAN = "#00e5ff";
const GREEN = "#00e676";
const RED = "#ff1744";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700;900&family=Exo+2:wght@300;400;500;600&family=Share+Tech+Mono&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
  @keyframes pulse-ring {
    0%{transform:scale(0.8);opacity:1} 100%{transform:scale(2.4);opacity:0}
  }
  @keyframes scanline {
    0%{top:-10%} 100%{top:110%}
  }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.2} }
  @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  @keyframes slide-up {
    from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)}
  }
  @keyframes fade-in { from{opacity:0} to{opacity:1} }
  @keyframes orbit-anim { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  @keyframes glitch {
    0%{clip-path:inset(0 0 98% 0)} 10%{clip-path:inset(30% 0 50% 0)}
    20%{clip-path:inset(70% 0 10% 0)} 30%{clip-path:inset(20% 0 60% 0)}
    40%{clip-path:inset(80% 0 5% 0)}  50%{clip-path:inset(10% 0 80% 0)}
    60%{clip-path:inset(50% 0 30% 0)} 70%{clip-path:inset(5% 0 90% 0)}
    80%{clip-path:inset(40% 0 40% 0)} 90%{clip-path:inset(60% 0 20% 0)}
    100%{clip-path:inset(0 0 98% 0)}
  }
  @keyframes matrix-rain { 0%{opacity:1;transform:translateY(-100%)} 100%{opacity:0;transform:translateY(100vh)} }

  .login-card { animation: slide-up 0.6s ease forwards; }
  .blink { animation: blink 1.2s infinite; }
  .float { animation: float 4s ease-in-out infinite; }
  .spin { animation: spin 12s linear infinite; }
  .spin-rev { animation: spin 18s linear infinite reverse; }
  .fade-in { animation: fade-in 0.8s ease forwards; }

  .input-field {
    width: 100%;
    background: rgba(0,20,45,0.7);
    border: 1px solid #00e5ff22;
    border-radius: 8px;
    padding: 12px 16px 12px 44px;
    color: #d0eeff;
    font-family: 'Exo 2', sans-serif;
    font-size: 14px;
    outline: none;
    transition: all 0.25s;
  }
  .input-field:focus {
    border-color: #00e5ff88;
    background: rgba(0,30,60,0.8);
    box-shadow: 0 0 0 3px rgba(0,229,255,0.08), 0 0 20px rgba(0,229,255,0.12);
  }
  .input-field::placeholder { color: #2a5a7a; }
  .input-field:disabled { opacity: 0.5; cursor: not-allowed; }

  .login-btn {
    width: 100%;
    padding: 13px;
    background: linear-gradient(135deg, rgba(0,229,255,0.15), rgba(0,150,200,0.1));
    border: 1px solid #00e5ff55;
    border-radius: 8px;
    color: #00e5ff;
    font-family: 'Orbitron', monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 3px;
    cursor: pointer;
    transition: all 0.25s;
    position: relative;
    overflow: hidden;
  }
  .login-btn:hover:not(:disabled) {
    background: linear-gradient(135deg, rgba(0,229,255,0.25), rgba(0,180,230,0.15));
    border-color: #00e5ffaa;
    box-shadow: 0 0 30px rgba(0,229,255,0.25), 0 0 60px rgba(0,229,255,0.1);
    letter-spacing: 4px;
  }
  .login-btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .login-btn::before {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(0,229,255,0.1), transparent);
    transition: left 0.5s;
  }
  .login-btn:hover::before { left: 100%; }

  .grid-bg {
    background-image:
      linear-gradient(rgba(0,229,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,229,255,0.03) 1px, transparent 1px);
    background-size: 50px 50px;
  }
`;

const MatrixRain = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const cols = Math.floor(canvas.width / 20);
    const drops = Array(cols).fill(1);
    const chars = "01アイウエオカキクケコサシスセソタチツテトナニヌネノ".split("");
    const draw = () => {
      ctx.fillStyle = "rgba(2,11,24,0.05)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(0,229,255,0.08)";
      ctx.font = "12px 'Share Tech Mono'";
      drops.forEach((y, i) => {
        const char = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(char, i * 20, y * 20);
        if (y * 20 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      });
    };
    const interval = setInterval(draw, 60);
    return () => clearInterval(interval);
  }, []);
  return <canvas ref={canvasRef} style={{ position:"fixed", inset:0, zIndex:0, opacity:0.6 }} />;
};

const OrbitingRings = () => (
  <div style={{ position:"relative", width:200, height:200 }}>
    {/* Core */}
    <div style={{ position:"absolute", top:"50%", left:"50%",
      transform:"translate(-50%,-50%)",
      width:60, height:60, borderRadius:"50%",
      background:"radial-gradient(circle, #00e5ff22, #00326600)",
      border:"1.5px solid #00e5ff66",
      boxShadow:"0 0 30px #00e5ff44, inset 0 0 20px #00e5ff11",
      display:"flex", alignItems:"center", justifyContent:"center" }}>
      <Satellite size={22} color={CYAN} />
    </div>

    {/* Ring 1 */}
    <div className="spin" style={{ position:"absolute", inset:20,
      borderRadius:"50%", border:"1px dashed #00e5ff33" }}>
      <div style={{ position:"absolute", top:-4, left:"50%",
        transform:"translateX(-50%)",
        width:8, height:8, borderRadius:"50%",
        background:CYAN, boxShadow:`0 0 10px ${CYAN}` }} />
    </div>

    {/* Ring 2 */}
    <div className="spin-rev" style={{ position:"absolute", inset:0,
      borderRadius:"50%", border:"1px dashed #7c4dff44" }}>
      <div style={{ position:"absolute", bottom:-4, left:"50%",
        transform:"translateX(-50%)",
        width:6, height:6, borderRadius:"50%",
        background:"#7c4dff", boxShadow:"0 0 8px #7c4dff" }} />
    </div>

    {/* Ring 3 */}
    <div className="spin" style={{ position:"absolute", inset:-20,
      borderRadius:"50%", border:"1px solid #00e5ff11",
      animationDuration:"20s" }}>
      <div style={{ position:"absolute", top:"25%", right:-4,
        width:5, height:5, borderRadius:"50%",
        background:GREEN, boxShadow:`0 0 8px ${GREEN}` }} />
    </div>

    {/* Pulse rings */}
    {[0,1,2].map(i => (
      <div key={i} style={{
        position:"absolute", inset:20,
        borderRadius:"50%", border:`1px solid ${CYAN}`,
        animation:`pulse-ring 2.4s ease-out ${i*0.8}s infinite`,
        opacity: 0
      }} />
    ))}
  </div>
);

const DEMO_USERS = [
  { username: "admin", password: "admin123", role: "Mission Control", avatar: "MC" },
  { username: "operator", password: "space2025", role: "Satellite Operator", avatar: "SO" },
];

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [dots, setDots] = useState(".");
  const [scanY, setScanY] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setDots(d => d.length >= 3 ? "." : d + "."), 400);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => {
    const t = setInterval(() => setScanY(y => (y + 1) % 100), 30);
    return () => clearInterval(t);
  }, []);

  const handleLogin = async () => {
    setError("");
    if (!username || !password) {
      setError("All fields are required.");
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1800));
    const user = DEMO_USERS.find(u => u.username === username && u.password === password);
    if (!user) {
      setLoading(false);
      setError("Invalid credentials. Access denied.");
      return;
    }
    setSuccess(true);
    await new Promise(r => setTimeout(r, 900));
    onLogin(user);
  };

  const handleKey = e => { if (e.key === "Enter") handleLogin(); };

  return (
    <div className="grid-bg" style={{
      minHeight:"100vh", background:"#020b18",
      display:"flex", alignItems:"center", justifyContent:"center",
      position:"relative", overflow:"hidden",
      fontFamily:"'Exo 2', sans-serif"
    }}>
      <style>{css}</style>
      <MatrixRain />

      {/* Scanline effect */}
      <div style={{
        position:"fixed", left:0, right:0, height:2,
        background:"linear-gradient(90deg,transparent,rgba(0,229,255,0.15),transparent)",
        top:`${scanY}%`, zIndex:1, pointerEvents:"none"
      }} />

      {/* Radial glow center */}
      <div style={{ position:"fixed", top:"50%", left:"50%",
        transform:"translate(-50%,-50%)",
        width:600, height:600, borderRadius:"50%", zIndex:0,
        background:"radial-gradient(circle, rgba(0,50,100,0.15) 0%, transparent 70%)",
        pointerEvents:"none" }} />

      {/* Corner decorations */}
      {[
        {top:0,left:0,borderTop:"2px solid",borderLeft:"2px solid"},
        {top:0,right:0,borderTop:"2px solid",borderRight:"2px solid"},
        {bottom:0,left:0,borderBottom:"2px solid",borderLeft:"2px solid"},
        {bottom:0,right:0,borderBottom:"2px solid",borderRight:"2px solid"},
      ].map((s,i) => (
        <div key={i} style={{ position:"fixed", width:40, height:40,
          borderColor:"#00e5ff33", zIndex:2, ...s }} />
      ))}

      {/* Status bar top */}
      <div style={{ position:"fixed", top:0, left:0, right:0, height:32, zIndex:5,
        background:"rgba(2,8,20,0.9)", borderBottom:"1px solid #00e5ff11",
        display:"flex", alignItems:"center", justifyContent:"space-between",
        padding:"0 20px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:16 }}>
          <div style={{ display:"flex", alignItems:"center", gap:5 }}>
            <div className="blink" style={{ width:6,height:6,borderRadius:"50%",background:GREEN }} />
            <span style={{ fontSize:9, color:"#3a6a80", fontFamily:"'Share Tech Mono'" }}>SYSTEM ONLINE</span>
          </div>
          <span style={{ fontSize:9, color:"#2a4a60", fontFamily:"'Share Tech Mono'" }}>
            ENCRYPTION: AES-256 ✓
          </span>
        </div>
        <span style={{ fontSize:9, color:"#2a4a60", fontFamily:"'Share Tech Mono'" }}>
          SECURE CHANNEL ESTABLISHED
        </span>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}>
          <Wifi size={10} color="#3a6a80" />
          <span style={{ fontSize:9, color:"#3a6a80", fontFamily:"'Share Tech Mono'" }}>LATENCY: 32ms</span>
        </div>
      </div>

      {/* Main login card */}
      <div className="login-card" style={{
        position:"relative", zIndex:10, width:"100%", maxWidth:440,
        padding:"0 20px"
      }}>
        {/* Header logo area */}
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="float" style={{ display:"inline-block", marginBottom:16 }}>
            <OrbitingRings />
          </div>
          <div style={{ fontFamily:"'Orbitron'", fontSize:20, fontWeight:900,
            color:CYAN, letterSpacing:4, marginBottom:4 }}>
            SPACE MONITORING
          </div>
          <div style={{ fontFamily:"'Orbitron'", fontSize:10, color:"#4a7a9a",
            letterSpacing:6 }}>MISSION CONTROL SYSTEM</div>
          <div style={{ width:80, height:1, background:`linear-gradient(90deg,transparent,${CYAN},transparent)`,
            margin:"12px auto 0" }} />
        </div>

        {/* Card */}
        <div style={{
          background:"rgba(2,15,32,0.85)", border:"1px solid #00e5ff22",
          borderRadius:16, padding:"32px 28px",
          backdropFilter:"blur(20px)",
          boxShadow:"0 0 60px rgba(0,229,255,0.08), 0 40px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(0,229,255,0.1)"
        }}>
          {/* Card header */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
            marginBottom:24 }}>
            <div>
              <div style={{ fontFamily:"'Orbitron'", fontSize:12, color:"#8bafc0",
                letterSpacing:2, marginBottom:4 }}>AUTHENTICATION</div>
              <div style={{ fontSize:11, color:"#3a6a80" }}>Enter your credentials to access</div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5,
              background:"rgba(0,230,118,0.08)", border:"1px solid #00e67633",
              borderRadius:6, padding:"5px 9px" }}>
              <Shield size={11} color={GREEN} />
              <span style={{ fontFamily:"'Orbitron'", fontSize:8,
                color:GREEN, letterSpacing:1 }}>SECURE</span>
            </div>
          </div>

          {/* Demo credentials hint */}
          <div style={{ background:"rgba(0,229,255,0.05)", border:"1px solid #00e5ff22",
            borderRadius:8, padding:"8px 12px", marginBottom:20 }}>
            <div style={{ fontFamily:"'Orbitron'", fontSize:8, color:"#4a7a9a",
              letterSpacing:1, marginBottom:4 }}>DEMO ACCESS CREDENTIALS</div>
            <div style={{ fontFamily:"'Share Tech Mono'", fontSize:10, color:"#5a8aaa" }}>
              admin / admin123 &nbsp;·&nbsp; operator / space2025
            </div>
          </div>

          {/* Username */}
          <div style={{ position:"relative", marginBottom:14 }}>
            <div style={{ position:"absolute", left:14, top:"50%",
              transform:"translateY(-50%)", zIndex:1 }}>
              <User size={15} color="#2a5a7a" />
            </div>
            <input
              className="input-field"
              type="text"
              placeholder="Username"
              value={username}
              onChange={e => { setUsername(e.target.value); setError(""); }}
              onKeyDown={handleKey}
              disabled={loading || success}
              autoComplete="off"
            />
          </div>

          {/* Password */}
          <div style={{ position:"relative", marginBottom:20 }}>
            <div style={{ position:"absolute", left:14, top:"50%",
              transform:"translateY(-50%)", zIndex:1 }}>
              <Lock size={15} color="#2a5a7a" />
            </div>
            <input
              className="input-field"
              type={showPass ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(""); }}
              onKeyDown={handleKey}
              disabled={loading || success}
              autoComplete="off"
            />
            <button onClick={() => setShowPass(v => !v)}
              style={{ position:"absolute", right:14, top:"50%",
                transform:"translateY(-50%)", background:"none",
                border:"none", cursor:"pointer", padding:0 }}>
              {showPass
                ? <EyeOff size={15} color="#2a5a7a" />
                : <Eye size={15} color="#2a5a7a" />}
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="fade-in" style={{ display:"flex", alignItems:"center", gap:7,
              background:"rgba(255,23,68,0.08)", border:"1px solid #ff174433",
              borderRadius:7, padding:"8px 12px", marginBottom:16 }}>
              <AlertCircle size={13} color={RED} />
              <span style={{ fontSize:11, color:RED }}>{error}</span>
            </div>
          )}

          {/* Success message */}
          {success && (
            <div className="fade-in" style={{ display:"flex", alignItems:"center", gap:7,
              background:"rgba(0,230,118,0.08)", border:"1px solid #00e67633",
              borderRadius:7, padding:"8px 12px", marginBottom:16 }}>
              <CheckCircle size={13} color={GREEN} />
              <span style={{ fontSize:11, color:GREEN }}>
                Access granted. Initializing mission control{dots}
              </span>
            </div>
          )}

          {/* Login button */}
          <button className="login-btn" onClick={handleLogin}
            disabled={loading || success}>
            {loading ? (
              <span style={{ display:"flex", alignItems:"center",
                justifyContent:"center", gap:10 }}>
                <span style={{ width:14, height:14, border:`2px solid ${CYAN}33`,
                  borderTop:`2px solid ${CYAN}`, borderRadius:"50%",
                  display:"inline-block", animation:"spin 0.7s linear infinite" }} />
                AUTHENTICATING{dots}
              </span>
            ) : success ? "ACCESS GRANTED ✓" : "INITIATE LOGIN"}
          </button>

          {/* Footer links */}
          <div style={{ display:"flex", justifyContent:"space-between",
            marginTop:16, paddingTop:16, borderTop:"1px solid #00e5ff0a" }}>
            <span style={{ fontSize:10, color:"#2a5a7a", cursor:"pointer",
              transition:"color 0.2s" }}
              onMouseEnter={e => e.target.style.color=CYAN}
              onMouseLeave={e => e.target.style.color="#2a5a7a"}>
              Forgot credentials?
            </span>
            <span style={{ fontSize:10, color:"#2a5a7a", cursor:"pointer",
              transition:"color 0.2s" }}
              onMouseEnter={e => e.target.style.color=CYAN}
              onMouseLeave={e => e.target.style.color="#2a5a7a"}>
              Request access
            </span>
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign:"center", marginTop:20 }}>
          <div style={{ fontFamily:"'Share Tech Mono'", fontSize:9, color:"#1a4a6a" }}>
            CLASSIFIED SYSTEM — AUTHORIZED PERSONNEL ONLY
          </div>
          <div style={{ fontFamily:"'Share Tech Mono'", fontSize:9,
            color:"#1a3a55", marginTop:3 }}>
            ALL ACCESS ATTEMPTS ARE MONITORED AND LOGGED
          </div>
        </div>
      </div>
    </div>
  );
}