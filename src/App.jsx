import { useState, useEffect, useCallback, useRef } from "react";

// ─── DATA ─────────────────────────────────────────────────────────────────────
const PLANS = [
  { id:1, name:"Plan 1", capital:15000,  totalReturn:65000,   weeklyPayout:16250  },
  { id:2, name:"Plan 2", capital:45000,  totalReturn:172485,  weeklyPayout:43121  },
  { id:3, name:"Plan 3", capital:115000, totalReturn:383295,  weeklyPayout:95824  },
  { id:4, name:"Plan 4", capital:270000, totalReturn:764910,  weeklyPayout:191228 },
  { id:5, name:"Plan 5", capital:500000, totalReturn:1166500, weeklyPayout:291625 },
];

const VALID_REF_CODES = ["TREASURE001","PMADMIN","HOMES2024","PMREF001","GIFT2025"];
const fmt  = n => "₦" + Number(n).toLocaleString("en-NG");
const fmtD = d => new Date(d).toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"});
const uid  = () => Math.random().toString(36).slice(2,8).toUpperCase();
const nowD = () => new Date().toISOString().slice(0,10);

const SEED_USERS = [
  {
    id:"U001", name:"Chukwudi Okafor", email:"chukwudi@email.com", phone:"08012345678",
    state:"Lagos", password:"pass123", refCode:"PMI-U001", referredBy:"TREASURE001",
    role:"user", kycLevel:2, walletBalance:645180, totalEarned:1240000,
    totalDeposited:3500000, totalWithdrawn:870000,
    investments:[
      {id:"I001",planId:5,capital:500000,startDate:"2026-01-01",status:"active"},
      {id:"I002",planId:4,capital:270000,startDate:"2025-12-01",status:"active"},
    ],
    transactions:[
      {id:"T001",type:"earning",  desc:"Plan 5 Weekly Payout",    amount:291625,  date:"2026-06-12"},
      {id:"T002",type:"withdrawal",desc:"Withdrawal to GTBank",   amount:-200000, date:"2026-06-10"},
      {id:"T003",type:"earning",  desc:"Plan 4 Weekly Payout",    amount:191228,  date:"2026-06-05"},
      {id:"T004",type:"deposit",  desc:"Deposit – Plan 5",        amount:500000,  date:"2026-06-01"},
    ],
    dailyTaskDone:false, lastTaskDate:"",
    banks:[
      {bank:"Guaranty Trust Bank", acct:"0123004421", name:"Chukwudi Okafor"},
      {bank:"Zenith Bank",         acct:"2109879807", name:"Chukwudi Okafor"},
    ],
    referrals:["U002","U003"], referralEarnings:35000,
  },
  {
    id:"U002", name:"Adaeze Okonkwo", email:"adaeze@email.com", phone:"08023456789",
    state:"Rivers", password:"pass123", refCode:"PMI-U002", referredBy:"PMI-U001",
    role:"user", kycLevel:1, walletBalance:120000, totalEarned:260000,
    totalDeposited:145000, totalWithdrawn:0,
    investments:[{id:"I003",planId:1,capital:15000,startDate:"2026-04-01",status:"active"}],
    transactions:[
      {id:"T005",type:"earning",desc:"Plan 1 Weekly Payout",amount:16250,date:"2026-06-12"},
      {id:"T006",type:"deposit",desc:"Deposit – Plan 1",   amount:15000, date:"2026-04-01"},
    ],
    dailyTaskDone:false, lastTaskDate:"", banks:[], referrals:[], referralEarnings:0,
  },
  {
    id:"U003", name:"Taiwo Badmus", email:"taiwo@email.com", phone:"08034567890",
    state:"Oyo", password:"pass123", refCode:"PMI-U003", referredBy:"PMI-U001",
    role:"user", kycLevel:1, walletBalance:250000, totalEarned:95824,
    totalDeposited:115000, totalWithdrawn:0,
    investments:[{id:"I004",planId:3,capital:115000,startDate:"2026-03-01",status:"active"}],
    transactions:[
      {id:"T007",type:"earning",desc:"Plan 3 Weekly Payout",amount:95824,date:"2026-06-05"},
    ],
    dailyTaskDone:false, lastTaskDate:"", banks:[], referrals:[], referralEarnings:0,
  },
];
const SEED_ADMIN = {id:"ADMIN",name:"PM Admin",email:"admin@pminvest.ng",password:"admin2024",role:"admin"};
const SEED_DEPS  = [
  {id:"D001",userId:"U001",amount:500000,planId:5,method:"Bank Transfer",status:"approved",date:"2026-06-01"},
  {id:"D002",userId:"U002",amount:15000, planId:1,method:"Bank Transfer",status:"approved",date:"2026-04-01"},
  {id:"D003",userId:"U003",amount:115000,planId:3,method:"Bank Transfer",status:"pending", date:"2026-06-14"},
];
const SEED_WDS = [
  {id:"W001",userId:"U001",amount:200000,bank:"GTBank ****4421",  status:"completed",date:"2026-06-10"},
  {id:"W002",userId:"U001",amount:670000,bank:"Zenith ****9807",  status:"completed",date:"2026-05-15"},
  {id:"W003",userId:"U002",amount:20000, bank:"Access ****1122",  status:"pending",  date:"2026-06-15"},
];

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  earth:"#14231A", soil:"#1E3526", leaf:"#2E7D4F", harvest:"#D4A843",
  gold:"#F0C860",  clay:"#C4622A", cream:"#F7F3EC", pale:"#F2EDE4",
  mist:"#E8E2D8",  white:"#FFFFFF", muted:"#6B7B6B", border:"rgba(20,35,26,0.1)",
  red:"#D94F4F", blue:"#3B7DD8", dark:"#0F1E14",
};

// Shared style atoms
const btn = (bg,color,extra={}) => ({
  background:bg, color, border:"none", borderRadius:10, padding:"0.75rem 1.2rem",
  fontFamily:"system-ui,sans-serif", fontSize:"0.92rem", fontWeight:700,
  cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center",
  gap:"0.4rem", minHeight:44, ...extra,
});
const pill = (color,bg) => ({
  display:"inline-flex", alignItems:"center", padding:"0.22rem 0.65rem",
  borderRadius:100, fontSize:"0.72rem", fontWeight:600, color, background:bg,
});
const card = (extra={}) => ({
  background:C.white, border:`1px solid ${C.border}`, borderRadius:14,
  padding:"1.1rem", ...extra,
});
const inp = {
  width:"100%", padding:"0.75rem 0.9rem", border:`1.5px solid ${C.border}`,
  borderRadius:10, fontFamily:"system-ui,sans-serif", fontSize:"0.95rem",
  color:C.earth, background:C.pale, outline:"none", boxSizing:"border-box",
  minHeight:44,
};
const lbl = { fontSize:"0.82rem", fontWeight:600, color:C.earth,
  display:"block", marginBottom:"0.35rem" };
const fg = { marginBottom:"0.9rem" };

// ─── TINY COMPONENTS ──────────────────────────────────────────────────────────
const StatusPill = ({s}) => {
  const m = {
    active:[C.leaf,"rgba(46,125,79,0.1)"],  approved:[C.leaf,"rgba(46,125,79,0.1)"],
    completed:[C.leaf,"rgba(46,125,79,0.1)"],pending:[C.harvest,"rgba(212,168,67,0.12)"],
    rejected:[C.red,"rgba(217,79,79,0.1)"],  earning:[C.harvest,"rgba(212,168,67,0.1)"],
    deposit:[C.blue,"rgba(59,125,216,0.1)"], withdrawal:[C.red,"rgba(217,79,79,0.1)"],
    referral:[C.leaf,"rgba(46,125,79,0.1)"],
  };
  const [c,bg] = m[s]||[C.muted,"rgba(0,0,0,0.05)"];
  return <span style={pill(c,bg)}>{s.charAt(0).toUpperCase()+s.slice(1)}</span>;
};

const Divider = () => <div style={{height:1,background:C.border,margin:"0.6rem 0"}}/>;

const KpiCard = ({color,icon,label,value,sub}) => (
  <div style={{...card(), borderTop:`3px solid ${color}`, position:"relative", overflow:"hidden"}}>
    <div style={{position:"absolute",top:"0.9rem",right:"0.9rem",fontSize:"1.3rem",opacity:0.1}}>{icon}</div>
    <div style={{fontSize:"0.72rem",color:C.muted,fontWeight:600,textTransform:"uppercase",
      letterSpacing:"0.4px",marginBottom:"0.4rem"}}>{label}</div>
    <div style={{fontSize:"1.55rem",fontWeight:800,color:C.earth,lineHeight:1,
      fontFamily:"Georgia,serif",letterSpacing:"-0.5px"}}>{value}</div>
    {sub && <div style={{fontSize:"0.75rem",color:C.leaf,marginTop:"0.3rem"}}>{sub}</div>}
  </div>
);

// Full-screen overlay that closes on backdrop tap
const Modal = ({onClose, children, sheet=false}) => (
  <div
    style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:300,
      display:"flex", alignItems: sheet?"flex-end":"center", justifyContent:"center",
      backdropFilter:"blur(4px)", WebkitBackdropFilter:"blur(4px)"}}
    onPointerDown={e => { if(e.target===e.currentTarget) onClose(); }}
  >
    <div style={{background:C.white, width:"100%", maxWidth: sheet?"100%":"480px",
      borderRadius: sheet?"18px 18px 0 0":"18px",
      padding:"1.5rem 1.25rem", maxHeight:"92vh", overflowY:"auto",
      position:"relative", boxShadow:"0 -4px 32px rgba(0,0,0,0.18)"}}
      onPointerDown={e=>e.stopPropagation()}
    >
      {/* drag handle on sheet */}
      {sheet && <div style={{width:36,height:4,background:C.mist,borderRadius:100,
        margin:"-0.75rem auto 1.25rem"}}/>}
      <button
        style={{position:"absolute",top:"1rem",right:"1rem",background:C.pale,
          border:"none",borderRadius:8,width:32,height:32,cursor:"pointer",
          color:C.muted,fontSize:"1rem",display:"flex",alignItems:"center",justifyContent:"center"}}
        onClick={onClose}
      >✕</button>
      {children}
    </div>
  </div>
);

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [users,      setUsers]      = useState(SEED_USERS);
  const [deposits,   setDeposits]   = useState(SEED_DEPS);
  const [withdrawals,setWithdrawals]= useState(SEED_WDS);
  const [currentUser,setCurrentUser]= useState(null);
  const [page,       setPage]       = useState("home");
  const [dashPage,   setDashPage]   = useState("home");
  const [adminPage,  setAdminPage]  = useState("overview");
  const [modal,      setModal]      = useState(null);
  const [sidebarOpen,setSidebarOpen]= useState(false);
  const [toast,      setToast]      = useState(null);

  const showToast = useCallback((msg,type="ok")=>{
    setToast({msg,type}); setTimeout(()=>setToast(null),3400);
  },[]);

  // always read fresh user from state
  const liveUser = currentUser?.role==="user"
    ? (users.find(u=>u.id===currentUser.id)||currentUser) : currentUser;

  const patchUser = (id, patch) => {
    setUsers(p=>p.map(u=>u.id===id?{...u,...patch}:u));
    if(currentUser?.id===id) setCurrentUser(p=>({...p,...patch}));
  };

  // Close sidebar when navigating
  const navigate = (p) => { setDashPage(p); setSidebarOpen(false); };
  const adminNav  = (p) => { setAdminPage(p); setSidebarOpen(false); };

  // ── AUTH ──
  const login = (email,pw) => {
    if(email===SEED_ADMIN.email && pw===SEED_ADMIN.password){
      setCurrentUser(SEED_ADMIN); setPage("admin"); return;
    }
    const u = users.find(u=>u.email===email&&u.password===pw);
    if(u){ setCurrentUser(u); setPage("dashboard"); setDashPage("home"); }
    else showToast("Invalid email or password","err");
  };
  const logout = () => { setCurrentUser(null); setPage("home"); setSidebarOpen(false); };

  const register = (data) => {
    const all = [...VALID_REF_CODES,...users.map(u=>u.refCode)];
    if(!all.includes(data.refCode)){
      showToast("Invalid referral code — a valid code is required to register.","err");
      return false;
    }
    const newId = "U"+String(users.length+1).padStart(3,"0");
    const nu = {
      id:newId, name:data.name, email:data.email, phone:data.phone,
      state:data.state, password:data.password, refCode:"PMI-"+newId,
      referredBy:data.refCode, role:"user", kycLevel:0,
      walletBalance:0, totalEarned:0, totalDeposited:0, totalWithdrawn:0,
      investments:[], transactions:[], dailyTaskDone:false, lastTaskDate:"",
      banks:[], referrals:[], referralEarnings:0,
    };
    setUsers(p=>{
      const updated = p.map(u=>u.refCode===data.refCode
        ? {...u, referrals:[...u.referrals,newId]} : u);
      return [...updated, nu];
    });
    showToast("Account created! Please log in.");
    setPage("login"); return true;
  };

  // ── DEPOSITS ──
  const doDeposit = (planId, method) => {
    const plan = PLANS.find(p=>p.id===planId);
    if(!plan) return;
    const dep = {id:"D"+uid(), userId:liveUser.id, amount:plan.capital,
      planId, method, status:"pending", date:nowD()};
    setDeposits(p=>[dep,...p]);
    const tx = {id:"T"+uid(), type:"deposit",
      desc:`Deposit – ${plan.name} (Pending Approval)`, amount:plan.capital, date:nowD()};
    patchUser(liveUser.id,{transactions:[tx,...liveUser.transactions]});
    showToast("Deposit submitted! Awaiting admin approval.");
    setModal(null);
  };

  // ── WITHDRAW ──
  const doWithdraw = (amount, bank) => {
    const u = users.find(u=>u.id===liveUser.id);
    if(amount>u.walletBalance){ showToast("Insufficient balance","err"); return; }
    if(amount<5000){ showToast("Minimum withdrawal is ₦5,000","err"); return; }
    const wd = {id:"W"+uid(), userId:u.id, amount, bank, status:"pending", date:nowD()};
    setWithdrawals(p=>[wd,...p]);
    const tx = {id:"T"+uid(), type:"withdrawal",
      desc:`Withdrawal to ${bank} (Pending)`, amount:-amount, date:nowD()};
    patchUser(u.id,{
      walletBalance:u.walletBalance-amount,
      totalWithdrawn:(u.totalWithdrawn||0)+amount,
      transactions:[tx,...u.transactions],
    });
    showToast("Withdrawal requested! Processing within 24 hrs.");
    setModal(null);
  };

  // ── DAILY TASK ──
  const claimDaily = () => {
    const u = users.find(u=>u.id===liveUser.id);
    const today = new Date().toDateString();
    if(u.lastTaskDate===today){ showToast("Already claimed today. Come back tomorrow!","err"); return; }
    if(!u.investments.length){ showToast("You need an active investment first.","err"); return; }
    const daily = u.investments.reduce((s,inv)=>{
      const p=PLANS.find(p=>p.id===inv.planId);
      return s+(p&&inv.status==="active"?Math.round(p.weeklyPayout/7):0);
    },0);
    const tx = {id:"T"+uid(), type:"earning", desc:"Daily Task Reward", amount:daily, date:nowD()};
    patchUser(u.id,{
      walletBalance:u.walletBalance+daily,
      totalEarned:(u.totalEarned||0)+daily,
      dailyTaskDone:true, lastTaskDate:today,
      transactions:[tx,...u.transactions],
    });
    showToast(`✅ ${fmt(daily)} daily reward credited!`);
    setModal(null);
  };

  // ── ADMIN ACTIONS ──
  const approveDeposit = (depId) => {
    const dep = deposits.find(d=>d.id===depId);
    const plan = PLANS.find(p=>p.id===dep?.planId);
    const u = users.find(u=>u.id===dep?.userId);
    if(!dep||!plan||!u) return;
    setDeposits(p=>p.map(d=>d.id===depId?{...d,status:"approved"}:d));
    const inv = {id:"I"+uid(), planId:dep.planId, capital:dep.amount,
      startDate:nowD(), status:"active"};
    const tx = {id:"T"+uid(), type:"deposit",
      desc:`Deposit Approved – ${plan.name}`, amount:dep.amount, date:nowD()};
    setUsers(p=>p.map(u2=>u2.id===dep.userId?{
      ...u2,
      totalDeposited:(u2.totalDeposited||0)+dep.amount,
      investments:[...u2.investments,inv],
      transactions:[tx,...u2.transactions],
    }:u2));
    showToast("Deposit approved & investment activated!");
  };
  const rejectDeposit = id =>
    setDeposits(p=>p.map(d=>d.id===id?{...d,status:"rejected"}:d));

  const approveWithdrawal = id =>
    setWithdrawals(p=>p.map(w=>w.id===id?{...w,status:"completed"}:w));
  const rejectWithdrawal = (wdId) => {
    const wd = withdrawals.find(w=>w.id===wdId);
    if(!wd) return;
    setWithdrawals(p=>p.map(w=>w.id===wdId?{...w,status:"rejected"}:w));
    const u = users.find(u=>u.id===wd.userId);
    if(u) setUsers(p=>p.map(u2=>u2.id===wd.userId
      ?{...u2,walletBalance:u2.walletBalance+wd.amount}:u2));
    showToast("Withdrawal rejected. Funds returned.");
  };

  const processPayout = (userId, planId) => {
    const u = users.find(u=>u.id===userId);
    const plan = PLANS.find(p=>p.id===planId);
    if(!u||!plan) return;
    const tx = {id:"T"+uid(), type:"earning",
      desc:`${plan.name} Weekly Payout`, amount:plan.weeklyPayout, date:nowD()};
    setUsers(p=>p.map(u2=>u2.id===userId?{
      ...u2, walletBalance:u2.walletBalance+plan.weeklyPayout,
      totalEarned:u2.totalEarned+plan.weeklyPayout,
      transactions:[tx,...u2.transactions],
    }:u2));
    // 50% referral bonus
    const ref = users.find(r=>r.refCode===u.referredBy);
    if(ref){
      const bonus = Math.round(plan.weeklyPayout*0.5);
      const rtx = {id:"T"+uid(), type:"referral",
        desc:`Referral Bonus from ${u.name}`, amount:bonus, date:nowD()};
      setUsers(p=>p.map(r2=>r2.id===ref.id?{
        ...r2, walletBalance:r2.walletBalance+bonus,
        totalEarned:r2.totalEarned+bonus,
        referralEarnings:(r2.referralEarnings||0)+bonus,
        transactions:[rtx,...r2.transactions],
      }:r2));
    }
    showToast(`Payout of ${fmt(plan.weeklyPayout)} sent!`);
  };

  // ── COMPUTED ──
  const today = new Date().toDateString();
  const taskDone = liveUser?.lastTaskDate===today;
  const dailyAmt = (liveUser?.investments||[]).reduce((s,inv)=>{
    const p=PLANS.find(p=>p.id===inv.planId);
    return s+(p&&inv.status==="active"?Math.round(p.weeklyPayout/7):0);
  },0);

  // ─────────────────────────────────────────────────────────────────────────────
  // ── HOME PAGE ──
  // ─────────────────────────────────────────────────────────────────────────────
  if(page==="home") return (
    <div style={{fontFamily:"system-ui,sans-serif",background:C.earth,minHeight:"100vh",color:C.white}}>
      {/* nav */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        padding:"1rem 1.1rem",position:"sticky",top:0,background:C.earth,
        borderBottom:"1px solid rgba(255,255,255,0.07)",zIndex:10}}>
        <div>
          <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1.35rem",color:C.harvest}}>PMInvest</div>
          <div style={{fontSize:"0.58rem",color:"rgba(255,255,255,0.3)",letterSpacing:"2px",textTransform:"uppercase"}}>by TREASURE HOMES</div>
        </div>
        <div style={{display:"flex",gap:"0.6rem"}}>
          <button style={btn("transparent",C.harvest,{border:`1px solid ${C.harvest}`,padding:"0.6rem 1rem",fontSize:"0.85rem"})}
            onClick={()=>setPage("login")}>Log In</button>
          <button style={btn(C.harvest,C.earth,{padding:"0.6rem 1rem",fontSize:"0.85rem"})}
            onClick={()=>setPage("register")}>Register</button>
        </div>
      </div>

      {/* hero */}
      <div style={{padding:"2.5rem 1.25rem 2rem",textAlign:"center"}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:"0.5rem",
          padding:"0.3rem 0.85rem",background:"rgba(212,168,67,0.1)",
          border:"1px solid rgba(212,168,67,0.25)",borderRadius:100,
          color:C.harvest,fontSize:"0.75rem",fontWeight:500,marginBottom:"1.25rem"}}>
          <span style={{width:6,height:6,background:"#4ADE80",borderRadius:"50%",display:"inline-block"}}/>
          Trusted by 12,000+ Nigerian investors
        </div>
        <h1 style={{fontFamily:"Georgia,serif",fontSize:"2.1rem",fontWeight:700,
          lineHeight:1.15,letterSpacing:"-0.5px",marginBottom:"0.85rem"}}>
          Grow Your Wealth.<br/>
          <span style={{color:C.harvest,fontStyle:"italic"}}>Feed a Nation.</span>
        </h1>
        <p style={{color:"rgba(255,255,255,0.55)",fontSize:"0.95rem",lineHeight:1.7,
          maxWidth:480,margin:"0 auto 2rem"}}>
          PMInvest — operated by{" "}
          <strong style={{color:"rgba(255,255,255,0.85)"}}>TREASURE HOMES</strong> — grows your capital
          through real estate, crypto &amp; agriculture, while funding food relief for vulnerable Nigerians.
        </p>
        <div style={{display:"flex",gap:"0.75rem",justifyContent:"center",flexWrap:"wrap"}}>
          <button style={btn(C.harvest,C.earth,{padding:"0.85rem 1.75rem",fontSize:"1rem"})}
            onClick={()=>setPage("register")}>Start Investing →</button>
          <button style={btn("rgba(255,255,255,0.08)",C.white,
            {border:"1px solid rgba(255,255,255,0.15)",padding:"0.85rem 1.75rem",fontSize:"1rem"})}
            onClick={()=>setPage("login")}>Log In</button>
        </div>
      </div>

      {/* TREASURE HOMES badge */}
      <div style={{background:"rgba(212,168,67,0.07)",borderTop:"1px solid rgba(212,168,67,0.15)",
        borderBottom:"1px solid rgba(212,168,67,0.15)",padding:"1.1rem 1.25rem",textAlign:"center"}}>
        <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.3)",letterSpacing:"3px",
          textTransform:"uppercase",marginBottom:"0.2rem"}}>Operated by</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"1.4rem",fontWeight:700,
          color:C.harvest,letterSpacing:"1px"}}>TREASURE HOMES</div>
        <div style={{fontSize:"0.75rem",color:"rgba(255,255,255,0.35)",marginTop:"0.15rem"}}>
          Real Estate · Agricultural Investment · Food Security · Crypto
        </div>
      </div>

      {/* stats */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0",padding:"0"}}>
        {[["₦8.2B+","Total Invested"],["12,400","Active Investors"],["98.3%","Payout Rate"],["3,200+","Families Fed"]].map(([n,l])=>(
          <div key={l} style={{textAlign:"center",padding:"1.1rem 0.5rem",
            borderBottom:"1px solid rgba(255,255,255,0.06)",borderRight:"1px solid rgba(255,255,255,0.06)"}}>
            <div style={{fontFamily:"Georgia,serif",fontSize:"1.4rem",fontWeight:700,color:C.harvest}}>{n}</div>
            <div style={{fontSize:"0.72rem",color:"rgba(255,255,255,0.4)",marginTop:"0.1rem"}}>{l}</div>
          </div>
        ))}
      </div>

      {/* plans table */}
      <div style={{padding:"2rem 1.1rem"}}>
        <div style={{fontSize:"0.68rem",color:C.harvest,textTransform:"uppercase",
          letterSpacing:"2px",textAlign:"center",marginBottom:"0.5rem"}}>Investment Plans</div>
        <h2 style={{fontFamily:"Georgia,serif",fontSize:"1.5rem",fontWeight:700,
          textAlign:"center",marginBottom:"1.5rem"}}>Choose your plan</h2>
        <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
          {PLANS.map((p,i)=>(
            <div key={p.id} style={{background:i===2?"rgba(212,168,67,0.08)":"rgba(255,255,255,0.04)",
              border:`1px solid ${i===2?"rgba(212,168,67,0.3)":"rgba(255,255,255,0.08)"}`,
              borderRadius:12,padding:"1rem 1.1rem"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
                <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1.05rem",
                  color:i===2?C.harvest:C.white}}>{p.name}</div>
                {i===2 && <span style={pill(C.earth,C.harvest)}>POPULAR</span>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.4rem"}}>
                <div>
                  <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.3)",textTransform:"uppercase",marginBottom:"0.15rem"}}>Capital</div>
                  <div style={{fontWeight:600,fontSize:"0.9rem"}}>{fmt(p.capital)}</div>
                </div>
                <div>
                  <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.3)",textTransform:"uppercase",marginBottom:"0.15rem"}}>Returns</div>
                  <div style={{fontWeight:600,fontSize:"0.9rem",color:"#4ADE80"}}>{fmt(p.totalReturn)}</div>
                </div>
                <div>
                  <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.3)",textTransform:"uppercase",marginBottom:"0.15rem"}}>Weekly</div>
                  <div style={{fontWeight:700,fontSize:"0.9rem",color:C.harvest}}>{fmt(p.weeklyPayout)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{marginTop:"1.5rem",background:"rgba(212,168,67,0.07)",
          border:"1px solid rgba(212,168,67,0.2)",borderRadius:12,padding:"1rem 1.1rem",
          fontSize:"0.85rem",color:"rgba(255,255,255,0.6)",lineHeight:1.7}}>
          🤝 <strong style={{color:C.harvest}}>Referral Bonus:</strong> Earn{" "}
          <strong style={{color:C.white}}>50% of your referral's weekly payout</strong> — automatically credited every week.
        </div>
        <button style={{...btn(C.harvest,C.earth,{width:"100%",marginTop:"1.25rem",
          padding:"1rem",fontSize:"1rem"})}}
          onClick={()=>setPage("register")}>Open Free Account →</button>
      </div>

      {/* sectors */}
      <div style={{padding:"0 1.1rem 2rem"}}>
        <div style={{fontSize:"0.68rem",color:C.harvest,textTransform:"uppercase",
          letterSpacing:"2px",textAlign:"center",marginBottom:"0.5rem"}}>Our Sectors</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem"}}>
          {[["🏙️","Real Estate","Land banking & properties"],
            ["₿","Crypto","Algo trading BTC/ETH/USDT"],
            ["🌾","Agriculture","Rice, maize, cassava farms"],
            ["🚜","AgriMech","Mechanised farming + food relief"]
          ].map(([ico,name,desc])=>(
            <div key={name} style={{background:"rgba(255,255,255,0.04)",
              border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"1rem"}}>
              <div style={{fontSize:"1.5rem",marginBottom:"0.5rem"}}>{ico}</div>
              <div style={{fontWeight:700,fontSize:"0.9rem",marginBottom:"0.25rem"}}>{name}</div>
              <div style={{fontSize:"0.78rem",color:"rgba(255,255,255,0.4)",lineHeight:1.5}}>{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* footer */}
      <div style={{padding:"1.5rem 1.1rem",borderTop:"1px solid rgba(255,255,255,0.07)",
        textAlign:"center",fontSize:"0.75rem",color:"rgba(255,255,255,0.3)"}}>
        <div style={{color:C.harvest,fontFamily:"Georgia,serif",fontSize:"1rem",marginBottom:"0.3rem"}}>
          PMInvest · by TREASURE HOMES
        </div>
        CAC Reg: RC-1847203 · Lagos, Nigeria<br/>
        <span style={{fontSize:"0.68rem"}}>
          ⚠️ Investment involves risk. Only invest what you can afford to lose.
        </span>
      </div>
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // ── LOGIN ──
  // ─────────────────────────────────────────────────────────────────────────────
  if(page==="login") return (
    <AuthShell title="Welcome back" sub="Log in to your account">
      <LoginForm onLogin={login} onReg={()=>setPage("register")} onBack={()=>setPage("home")}/>
    </AuthShell>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // ── REGISTER ──
  // ─────────────────────────────────────────────────────────────────────────────
  if(page==="register") return (
    <AuthShell title="Create account" sub="A referral code is required to join">
      <RegisterForm onRegister={register} onLogin={()=>setPage("login")} onBack={()=>setPage("home")}/>
    </AuthShell>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // ── DASHBOARD ──
  // ─────────────────────────────────────────────────────────────────────────────
  if(page==="dashboard" && liveUser) {
    const u = liveUser;
    const TABS = [
      {id:"home",  icon:"🏠", label:"Home"},
      {id:"invest",icon:"💹", label:"Invest"},
      {id:"wallet",icon:"💳", label:"Wallet"},
      {id:"more",  icon:"☰",  label:"More"},
    ];
    const MENU = [
      {id:"home",     icon:"🏠", label:"Dashboard"},
      {id:"invest",   icon:"💹", label:"Invest"},
      {id:"wallet",   icon:"💳", label:"Wallet"},
      {id:"plans",    icon:"📁", label:"My Plans"},
      {id:"transactions",icon:"🔄",label:"Transactions"},
      {id:"impact",   icon:"🌾", label:"Impact"},
      {id:"referrals",icon:"👥", label:"Referrals"},
      {id:"profile",  icon:"👤", label:"Profile & KYC"},
      {id:"support",  icon:"💬", label:"Support"},
    ];

    return (
      <div style={{fontFamily:"system-ui,sans-serif",background:C.pale,minHeight:"100vh",
        display:"flex",flexDirection:"column",maxWidth:"100vw",overflowX:"hidden"}}>

        {/* ── TOPBAR ── */}
        <div style={{background:C.earth,padding:"0.85rem 1.1rem",display:"flex",
          justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,zIndex:50}}>
          <div>
            <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1.1rem",color:C.harvest}}>PMInvest</div>
            <div style={{fontSize:"0.6rem",color:"rgba(255,255,255,0.3)",letterSpacing:"1.5px",textTransform:"uppercase"}}>by TREASURE HOMES</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:"0.6rem"}}>
            {/* daily task badge */}
            {!taskDone && (
              <button style={{...btn(C.harvest,C.earth,{padding:"0.5rem 0.85rem",fontSize:"0.8rem",
                borderRadius:8,position:"relative"}),animation:"pulse 2s infinite"}}
                onClick={()=>setModal("task")}>
                ⚡ Daily
                <span style={{position:"absolute",top:-3,right:-3,width:8,height:8,
                  background:C.red,borderRadius:"50%",border:`2px solid ${C.earth}`}}/>
              </button>
            )}
            {taskDone && (
              <span style={pill(C.leaf,"rgba(46,125,79,0.15)")}>✓ Done</span>
            )}
            {/* avatar / menu */}
            <div style={{width:36,height:36,background:C.harvest,borderRadius:"50%",
              display:"flex",alignItems:"center",justifyContent:"center",
              fontFamily:"Georgia,serif",fontWeight:700,color:C.earth,fontSize:"0.95rem",
              cursor:"pointer"}}
              onClick={()=>setSidebarOpen(true)}>
              {u.name[0]}
            </div>
          </div>
        </div>

        {/* ── SLIDE DRAWER + BACKDROP ── */}
        {sidebarOpen && (
          <>
            {/* Backdrop — tapping closes the drawer */}
            <div
              style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",
                zIndex:200,WebkitBackdropFilter:"blur(2px)",backdropFilter:"blur(2px)"}}
              onPointerDown={()=>setSidebarOpen(false)}
            />
            {/* Drawer panel — stop propagation so taps inside don't close it */}
            <div
              style={{position:"fixed",top:0,right:0,bottom:0,width:280,
                background:C.earth,zIndex:201,display:"flex",flexDirection:"column",
                boxShadow:"-8px 0 32px rgba(0,0,0,0.35)"}}
              onPointerDown={e=>e.stopPropagation()}
            >
              {/* drawer header */}
              <div style={{padding:"1.25rem 1.1rem",borderBottom:"1px solid rgba(255,255,255,0.08)",
                display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontFamily:"Georgia,serif",fontWeight:700,color:C.harvest}}>PMInvest</div>
                  <div style={{fontSize:"0.62rem",color:"rgba(255,255,255,0.3)",letterSpacing:"2px",textTransform:"uppercase"}}>by TREASURE HOMES</div>
                </div>
                <button style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:8,
                  width:32,height:32,color:"rgba(255,255,255,0.6)",cursor:"pointer",
                  display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1rem"}}
                  onClick={()=>setSidebarOpen(false)}>✕</button>
              </div>

              {/* user info */}
              <div style={{padding:"1rem 1.1rem",borderBottom:"1px solid rgba(255,255,255,0.06)",
                display:"flex",alignItems:"center",gap:"0.75rem"}}>
                <div style={{width:40,height:40,background:C.harvest,borderRadius:"50%",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontFamily:"Georgia,serif",fontWeight:700,color:C.earth,flexShrink:0}}>{u.name[0]}</div>
                <div>
                  <div style={{fontWeight:600,color:C.white,fontSize:"0.9rem"}}>{u.name}</div>
                  <div style={{fontSize:"0.72rem",color:C.harvest}}>{u.refCode}</div>
                </div>
              </div>

              {/* nav items */}
              <div style={{flex:1,overflowY:"auto",padding:"0.5rem 0.6rem"}}>
                {MENU.map(({id,icon,label})=>(
                  <button key={id}
                    style={{width:"100%",display:"flex",alignItems:"center",gap:"0.75rem",
                      padding:"0.8rem 0.85rem",margin:"0.1rem 0",borderRadius:10,
                      background:dashPage===id?"rgba(212,168,67,0.12)":"transparent",
                      color:dashPage===id?C.harvest:"rgba(255,255,255,0.6)",
                      border:"none",cursor:"pointer",fontFamily:"system-ui,sans-serif",
                      fontSize:"0.9rem",fontWeight:dashPage===id?700:500,textAlign:"left"}}
                    onClick={()=>navigate(id)}>
                    <span style={{width:22,textAlign:"center"}}>{icon}</span>{label}
                  </button>
                ))}
              </div>

              {/* logout */}
              <div style={{padding:"1rem",borderTop:"1px solid rgba(255,255,255,0.07)"}}>
                <button style={{...btn("rgba(255,255,255,0.06)","rgba(255,255,255,0.5)",
                  {width:"100%",fontSize:"0.88rem"})}} onClick={logout}>
                  ⎋ Log Out
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── PAGE CONTENT ── */}
        <div style={{flex:1,padding:"1rem 1.1rem 5.5rem",overflowY:"auto"}}>
          {dashPage==="home"         && <DHome u={u} taskDone={taskDone} dailyAmt={dailyAmt} navigate={navigate} setModal={setModal}/>}
          {dashPage==="invest"       && <DInvest u={u} doDeposit={doDeposit}/>}
          {dashPage==="wallet"       && <DWallet u={u} deposits={deposits} withdrawals={withdrawals} setModal={setModal} doWithdraw={doWithdraw}/>}
          {dashPage==="plans"        && <DPlans u={u} navigate={navigate}/>}
          {dashPage==="transactions" && <DTransactions u={u}/>}
          {dashPage==="impact"       && <DImpact u={u}/>}
          {dashPage==="referrals"    && <DReferrals u={u} users={users}/>}
          {dashPage==="profile"      && <DProfile u={u} showToast={showToast}/>}
          {dashPage==="support"      && <DSupport showToast={showToast}/>}
        </div>

        {/* ── BOTTOM TAB BAR ── */}
        <div style={{position:"fixed",bottom:0,left:0,right:0,
          background:C.white,borderTop:`1px solid ${C.border}`,
          display:"flex",zIndex:100,paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
          {TABS.map(({id,icon,label})=>{
            const active = id==="more"
              ? !["home","invest","wallet"].includes(dashPage) && dashPage!==""
              : dashPage===id;
            return (
              <button key={id}
                style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",
                  justifyContent:"center",gap:"0.15rem",padding:"0.6rem 0.25rem",
                  background:"transparent",border:"none",cursor:"pointer",
                  color:active?C.harvest:C.muted,minHeight:56}}
                onClick={()=>{
                  if(id==="more") setSidebarOpen(true);
                  else navigate(id);
                }}>
                <span style={{fontSize:"1.25rem"}}>{icon}</span>
                <span style={{fontSize:"0.65rem",fontWeight:active?700:500}}>{label}</span>
                {id==="more" && !taskDone && (
                  <span style={{position:"absolute",width:6,height:6,background:C.red,
                    borderRadius:"50%",marginTop:-12,marginLeft:20}}/>
                )}
              </button>
            );
          })}
        </div>

        {/* ── MODALS ── */}
        {modal==="task" && (
          <Modal onClose={()=>setModal(null)} sheet>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:"2.5rem",marginBottom:"0.5rem"}}>⚡</div>
              <div style={{fontFamily:"Georgia,serif",fontSize:"1.35rem",fontWeight:700,
                color:C.earth,marginBottom:"0.4rem"}}>Daily Task Reward</div>
              <p style={{fontSize:"0.87rem",color:C.muted,marginBottom:"1.25rem",lineHeight:1.6}}>
                Claim your daily earnings — calculated as your total weekly payout ÷ 7.
              </p>
              <div style={{background:C.pale,borderRadius:12,padding:"1.25rem",marginBottom:"1.25rem"}}>
                <div style={{fontSize:"0.72rem",color:C.muted,textTransform:"uppercase",
                  letterSpacing:"1px",marginBottom:"0.4rem"}}>Today's Reward</div>
                <div style={{fontFamily:"Georgia,serif",fontSize:"2.2rem",fontWeight:700,
                  color:C.harvest}}>{fmt(dailyAmt)}</div>
              </div>
              {u.investments.map(inv=>{
                const p=PLANS.find(p=>p.id===inv.planId);
                return p&&inv.status==="active"?(
                  <div key={inv.id} style={{display:"flex",justifyContent:"space-between",
                    padding:"0.45rem 0",borderBottom:`1px solid ${C.border}`,fontSize:"0.85rem"}}>
                    <span style={{color:C.muted}}>{p.name}</span>
                    <span style={{fontWeight:600,color:C.leaf}}>+{fmt(Math.round(p.weeklyPayout/7))}/day</span>
                  </div>
                ):null;
              })}
              {dailyAmt>0
                ? <button style={{...btn(C.leaf,C.white,{width:"100%",marginTop:"1.25rem",
                    padding:"0.9rem",fontSize:"1rem"})}} onClick={claimDaily}>
                    Claim {fmt(dailyAmt)} →
                  </button>
                : <div style={{marginTop:"1rem",padding:"1rem",background:C.pale,borderRadius:10,
                    fontSize:"0.85rem",color:C.muted}}>
                    You need an active investment to earn daily rewards.{" "}
                    <button style={{background:"none",border:"none",color:C.harvest,fontWeight:600,
                      cursor:"pointer"}} onClick={()=>{setModal(null);navigate("invest");}}>
                      Invest now →
                    </button>
                  </div>
              }
            </div>
          </Modal>
        )}
        {modal==="deposit" && (
          <Modal onClose={()=>setModal(null)} sheet>
            <DepositSheet doDeposit={doDeposit} onClose={()=>setModal(null)}/>
          </Modal>
        )}
        {modal==="withdraw" && (
          <Modal onClose={()=>setModal(null)} sheet>
            <WithdrawSheet u={u} doWithdraw={doWithdraw} onClose={()=>setModal(null)}/>
          </Modal>
        )}

        {toast && <Toast t={toast}/>}
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.6}}`}</style>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ── ADMIN ──
  // ─────────────────────────────────────────────────────────────────────────────
  if(page==="admin") {
    const AMENU = [
      {id:"overview",    icon:"📊",label:"Overview"},
      {id:"users",       icon:"👥",label:"Users"},
      {id:"deposits",    icon:"💳",label:"Deposits"},
      {id:"withdrawals", icon:"⬆️",label:"Withdrawals"},
      {id:"payouts",     icon:"💰",label:"Payouts"},
      {id:"referrals",   icon:"🔗",label:"Referrals"},
      {id:"settings",    icon:"⚙️",label:"Settings"},
    ];
    const pendDep = deposits.filter(d=>d.status==="pending").length;
    const pendWd  = withdrawals.filter(w=>w.status==="pending").length;
    const totDep  = users.reduce((s,u)=>s+u.totalDeposited,0);
    const totEarn = users.reduce((s,u)=>s+u.totalEarned,0);

    return (
      <div style={{fontFamily:"system-ui,sans-serif",background:C.pale,minHeight:"100vh"}}>
        {/* admin topbar */}
        <div style={{background:C.dark,padding:"0.85rem 1.1rem",display:"flex",
          justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,zIndex:50}}>
          <div>
            <div style={{fontFamily:"Georgia,serif",fontWeight:700,color:C.harvest}}>PMInvest Admin</div>
            <div style={{fontSize:"0.62rem",color:"rgba(255,255,255,0.3)",letterSpacing:"1.5px",textTransform:"uppercase"}}>TREASURE HOMES</div>
          </div>
          <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
            {pendDep>0 && <span style={pill(C.harvest,"rgba(212,168,67,0.15)")}>{pendDep} dep</span>}
            {pendWd>0  && <span style={pill(C.red,"rgba(217,79,79,0.12)")}>{pendWd} wd</span>}
            <button style={{background:"none",border:"none",color:"rgba(255,255,255,0.4)",
              cursor:"pointer",fontSize:"1rem",padding:"0.25rem"}} onClick={logout}>⎋</button>
            <button style={{background:"rgba(255,255,255,0.08)",border:"none",borderRadius:8,
              width:34,height:34,color:"rgba(255,255,255,0.7)",cursor:"pointer",fontSize:"1.1rem",
              display:"flex",alignItems:"center",justifyContent:"center"}}
              onClick={()=>setSidebarOpen(true)}>☰</button>
          </div>
        </div>

        {/* admin drawer */}
        {sidebarOpen && (
          <>
            <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:200}}
              onPointerDown={()=>setSidebarOpen(false)}/>
            <div style={{position:"fixed",top:0,right:0,bottom:0,width:260,
              background:C.dark,zIndex:201,display:"flex",flexDirection:"column",
              boxShadow:"-8px 0 32px rgba(0,0,0,0.4)"}}
              onPointerDown={e=>e.stopPropagation()}>
              <div style={{padding:"1.1rem",borderBottom:"1px solid rgba(255,255,255,0.07)",
                display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontFamily:"Georgia,serif",color:C.harvest,fontWeight:700}}>Admin Panel</div>
                <button style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:8,
                  width:30,height:30,color:"rgba(255,255,255,0.5)",cursor:"pointer",
                  display:"flex",alignItems:"center",justifyContent:"center"}}
                  onClick={()=>setSidebarOpen(false)}>✕</button>
              </div>
              <div style={{flex:1,overflowY:"auto",padding:"0.5rem 0.5rem"}}>
                {AMENU.map(({id,icon,label})=>(
                  <button key={id}
                    style={{width:"100%",display:"flex",alignItems:"center",gap:"0.7rem",
                      padding:"0.8rem 0.85rem",margin:"0.1rem 0",borderRadius:9,
                      background:adminPage===id?"rgba(212,168,67,0.12)":"transparent",
                      color:adminPage===id?C.harvest:"rgba(255,255,255,0.55)",
                      border:"none",cursor:"pointer",fontFamily:"system-ui,sans-serif",
                      fontSize:"0.9rem",fontWeight:adminPage===id?700:500,textAlign:"left"}}
                    onClick={()=>adminNav(id)}>
                    <span>{icon}</span>{label}
                    {id==="deposits"    && pendDep>0 && <span style={{...pill(C.white,C.clay),marginLeft:"auto"}}>{pendDep}</span>}
                    {id==="withdrawals" && pendWd>0  && <span style={{...pill(C.white,C.red), marginLeft:"auto"}}>{pendWd}</span>}
                  </button>
                ))}
              </div>
              <div style={{padding:"1rem",borderTop:"1px solid rgba(255,255,255,0.07)"}}>
                <button style={{...btn("rgba(255,255,255,0.06)","rgba(255,255,255,0.5)",{width:"100%",fontSize:"0.88rem"})}}
                  onClick={logout}>⎋ Log Out</button>
              </div>
            </div>
          </>
        )}

        {/* admin content */}
        <div style={{padding:"1rem 1.1rem 2rem"}}>
          {/* page title */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.1rem"}}>
            <div style={{fontFamily:"Georgia,serif",fontSize:"1.2rem",fontWeight:700,color:C.earth}}>
              {{overview:"Overview",users:"Users",deposits:"Deposits",
                withdrawals:"Withdrawals",payouts:"Payouts",referrals:"Referrals",
                settings:"Settings"}[adminPage]}
            </div>
            <button style={{...btn(C.mist,C.earth,{padding:"0.5rem 0.85rem",fontSize:"0.82rem",borderRadius:8})}}
              onClick={()=>setSidebarOpen(true)}>☰ Menu</button>
          </div>

          {adminPage==="overview" && (
            <div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.85rem",marginBottom:"1rem"}}>
                <KpiCard color={C.harvest} icon="👥" label="Users" value={users.length} sub="Registered"/>
                <KpiCard color={C.leaf}    icon="💹" label="Investments" value={users.reduce((s,u)=>s+u.investments.length,0)} sub="Active"/>
                <KpiCard color={C.blue}    icon="💰" label="Total Deposited" value={fmt(totDep)} sub="Platform"/>
                <KpiCard color={C.clay}    icon="📈" label="Total Earned" value={fmt(totEarn)} sub="Paid out"/>
              </div>
              <div style={{...card(),marginBottom:"1rem"}}>
                <div style={{fontWeight:700,marginBottom:"0.75rem",color:C.earth}}>⚠️ Pending Actions</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem"}}>
                  <div style={{padding:"0.85rem",background:"rgba(212,168,67,0.07)",
                    border:"1px solid rgba(212,168,67,0.2)",borderRadius:10,textAlign:"center",
                    cursor:"pointer"}} onClick={()=>adminNav("deposits")}>
                    <div style={{fontFamily:"Georgia,serif",fontSize:"1.8rem",fontWeight:700,color:C.harvest}}>{pendDep}</div>
                    <div style={{fontSize:"0.75rem",color:C.muted}}>Deposits awaiting</div>
                  </div>
                  <div style={{padding:"0.85rem",background:"rgba(217,79,79,0.06)",
                    border:"1px solid rgba(217,79,79,0.15)",borderRadius:10,textAlign:"center",
                    cursor:"pointer"}} onClick={()=>adminNav("withdrawals")}>
                    <div style={{fontFamily:"Georgia,serif",fontSize:"1.8rem",fontWeight:700,color:C.red}}>{pendWd}</div>
                    <div style={{fontSize:"0.75rem",color:C.muted}}>Withdrawals awaiting</div>
                  </div>
                </div>
              </div>
              <div style={card()}>
                <div style={{fontWeight:700,marginBottom:"0.75rem",color:C.earth}}>Liquidity Monitor</div>
                {[["Total Deposited",fmt(totDep),C.earth],
                  ["Total Withdrawn",fmt(users.reduce((s,u)=>s+u.totalWithdrawn,0)),C.red],
                  ["Total Paid Out",fmt(totEarn),C.leaf],
                  ["Pending Withdrawals",`${pendWd} requests`,C.harvest],
                ].map(([l,v,c])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",
                    padding:"0.55rem 0",borderBottom:`1px solid ${C.border}`,fontSize:"0.85rem"}}>
                    <span style={{color:C.muted}}>{l}</span>
                    <span style={{fontWeight:700,color:c}}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {adminPage==="users" && (
            <div>
              {users.map(u=>(
                <div key={u.id} style={{...card(),marginBottom:"0.75rem"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"0.6rem"}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:"0.95rem"}}>{u.name}</div>
                      <div style={{fontSize:"0.75rem",color:C.muted}}>{u.email} · {u.state}</div>
                    </div>
                    <StatusPill s={u.kycLevel>=2?"approved":"pending"}/>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem"}}>
                    {[["Wallet",fmt(u.walletBalance)],[`Plans`,u.investments.length+" active"],["Ref Code",u.refCode]].map(([l,v])=>(
                      <div key={l} style={{background:C.pale,borderRadius:8,padding:"0.5rem 0.6rem"}}>
                        <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase"}}>{l}</div>
                        <div style={{fontSize:"0.82rem",fontWeight:600,color:C.earth,marginTop:"0.1rem",
                          fontFamily:l==="Ref Code"?"monospace":"inherit",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminPage==="deposits" && (
            <div>
              {deposits.map(d=>{
                const u=users.find(u=>u.id===d.userId);
                const p=PLANS.find(p=>p.id===d.planId);
                return (
                  <div key={d.id} style={{...card(),marginBottom:"0.75rem"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"0.5rem"}}>
                      <div>
                        <div style={{fontWeight:700}}>{u?.name}</div>
                        <div style={{fontSize:"0.75rem",color:C.muted}}>{p?.name} · {fmtD(d.date)}</div>
                      </div>
                      <StatusPill s={d.status}/>
                    </div>
                    <div style={{fontFamily:"Georgia,serif",fontSize:"1.3rem",fontWeight:700,
                      color:C.earth,marginBottom:"0.75rem"}}>{fmt(d.amount)}</div>
                    {d.status==="pending" && (
                      <div style={{display:"flex",gap:"0.6rem"}}>
                        <button style={btn(C.leaf,C.white,{flex:1,padding:"0.65rem",fontSize:"0.9rem",borderRadius:9})}
                          onClick={()=>approveDeposit(d.id)}>✓ Approve</button>
                        <button style={btn("rgba(217,79,79,0.1)",C.red,{flex:1,padding:"0.65rem",fontSize:"0.9rem",
                          borderRadius:9,border:`1px solid rgba(217,79,79,0.25)`})}
                          onClick={()=>rejectDeposit(d.id)}>✕ Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {adminPage==="withdrawals" && (
            <div>
              {withdrawals.map(w=>{
                const u=users.find(u=>u.id===w.userId);
                return (
                  <div key={w.id} style={{...card(),marginBottom:"0.75rem"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"0.5rem"}}>
                      <div>
                        <div style={{fontWeight:700}}>{u?.name}</div>
                        <div style={{fontSize:"0.75rem",color:C.muted}}>{w.bank} · {fmtD(w.date)}</div>
                      </div>
                      <StatusPill s={w.status}/>
                    </div>
                    <div style={{fontFamily:"Georgia,serif",fontSize:"1.3rem",fontWeight:700,
                      color:C.red,marginBottom:"0.75rem"}}>-{fmt(w.amount)}</div>
                    {w.status==="pending" && (
                      <div style={{display:"flex",gap:"0.6rem"}}>
                        <button style={btn(C.leaf,C.white,{flex:1,padding:"0.65rem",fontSize:"0.9rem",borderRadius:9})}
                          onClick={()=>approveWithdrawal(w.id)}>✓ Approve</button>
                        <button style={btn("rgba(217,79,79,0.1)",C.red,{flex:1,padding:"0.65rem",fontSize:"0.9rem",
                          borderRadius:9,border:`1px solid rgba(217,79,79,0.25)`})}
                          onClick={()=>rejectWithdrawal(w.id)}>✕ Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {adminPage==="payouts" && (
            <div>
              <div style={{fontSize:"0.85rem",color:C.muted,marginBottom:"1rem",lineHeight:1.6}}>
                Trigger weekly payouts. Referral bonuses (50%) are auto-credited to referrers.
              </div>
              {users.flatMap(u=>u.investments.map(inv=>{
                const p=PLANS.find(p=>p.id===inv.planId);
                const ref=users.find(r=>r.refCode===u.referredBy);
                return p?(
                  <div key={inv.id} style={{...card(),marginBottom:"0.75rem"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"0.5rem"}}>
                      <div>
                        <div style={{fontWeight:700}}>{u.name}</div>
                        <div style={{fontSize:"0.75rem",color:C.muted}}>{p.name}</div>
                      </div>
                      <StatusPill s={inv.status}/>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem",marginBottom:"0.75rem"}}>
                      <div style={{background:C.pale,borderRadius:8,padding:"0.5rem 0.65rem"}}>
                        <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase"}}>Weekly Payout</div>
                        <div style={{fontWeight:700,color:C.leaf}}>{fmt(p.weeklyPayout)}</div>
                      </div>
                      <div style={{background:C.pale,borderRadius:8,padding:"0.5rem 0.65rem"}}>
                        <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase"}}>Ref Bonus 50%</div>
                        <div style={{fontWeight:700,color:C.harvest}}>{fmt(Math.round(p.weeklyPayout*0.5))}</div>
                      </div>
                    </div>
                    {ref && <div style={{fontSize:"0.78rem",color:C.muted,marginBottom:"0.6rem"}}>
                      Referrer: <strong>{ref.name}</strong> gets {fmt(Math.round(p.weeklyPayout*0.5))}
                    </div>}
                    <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.7rem",fontSize:"0.9rem",borderRadius:9})}
                      onClick={()=>processPayout(u.id,inv.planId)}>
                      Pay {fmt(p.weeklyPayout)} Now →
                    </button>
                  </div>
                ):null;
              }))}
            </div>
          )}

          {adminPage==="referrals" && (
            <div>
              {users.map(u=>(
                <div key={u.id} style={{...card(),marginBottom:"0.75rem"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
                    <div style={{fontWeight:700}}>{u.name}</div>
                    <div style={{fontFamily:"monospace",color:C.harvest,fontSize:"0.82rem"}}>{u.refCode}</div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem"}}>
                    <div style={{background:C.pale,borderRadius:8,padding:"0.5rem 0.65rem"}}>
                      <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase"}}>Referred by</div>
                      <div style={{fontSize:"0.82rem",fontWeight:600}}>{u.referredBy||"—"}</div>
                    </div>
                    <div style={{background:C.pale,borderRadius:8,padding:"0.5rem 0.65rem"}}>
                      <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase"}}>Referrals</div>
                      <div style={{fontSize:"0.82rem",fontWeight:600}}>{u.referrals.length} · {fmt(u.referralEarnings)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {adminPage==="settings" && (
            <div>
              <div style={card()}>
                <div style={{fontWeight:700,marginBottom:"0.85rem"}}>System Settings</div>
                {[["Platform","PMInvest"],["Parent Company","TREASURE HOMES"],
                  ["Min Withdrawal","₦5,000"],["Processing Time","24 hours"],
                  ["Referral Rate","50% of weekly payout"],
                  ["KYC","Optional (Level 0–3)"],
                ].map(([l,v])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",
                    padding:"0.6rem 0",borderBottom:`1px solid ${C.border}`,fontSize:"0.87rem"}}>
                    <span style={{color:C.muted}}>{l}</span><span style={{fontWeight:600}}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{...card(),marginTop:"1rem"}}>
                <div style={{fontWeight:700,marginBottom:"0.75rem"}}>Risk Status</div>
                <div style={{background:"rgba(46,125,79,0.07)",border:"1px solid rgba(46,125,79,0.2)",
                  borderRadius:10,padding:"1rem",fontSize:"0.87rem",lineHeight:1.65}}>
                  <div style={{fontWeight:700,color:C.leaf,marginBottom:"0.3rem"}}>✅ System Healthy</div>
                  All liquidity reserves within safe range. No alerts.
                </div>
              </div>
            </div>
          )}
        </div>

        {toast && <Toast t={toast}/>}
      </div>
    );
  }

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// ── AUTH SHELL ──
// ─────────────────────────────────────────────────────────────────────────────
function AuthShell({title,sub,children}){
  return (
    <div style={{fontFamily:"system-ui,sans-serif",background:C.earth,minHeight:"100vh",
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      padding:"1.5rem 1.1rem"}}>
      <div style={{textAlign:"center",marginBottom:"1.5rem"}}>
        <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1.6rem",color:C.harvest}}>PMInvest</div>
        <div style={{fontSize:"0.62rem",color:"rgba(255,255,255,0.3)",letterSpacing:"2px",
          textTransform:"uppercase",marginBottom:"0.85rem"}}>by TREASURE HOMES</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"1.35rem",fontWeight:700,color:C.white}}>{title}</div>
        <div style={{fontSize:"0.85rem",color:"rgba(255,255,255,0.45)",marginTop:"0.2rem"}}>{sub}</div>
      </div>
      <div style={{background:C.white,borderRadius:18,padding:"1.5rem 1.25rem",
        width:"100%",maxWidth:420}}>
        {children}
      </div>
    </div>
  );
}

function LoginForm({onLogin,onReg,onBack}){
  const [email,setEmail]=useState(""); const [pw,setPw]=useState("");
  return (
    <div>
      <div style={fg}><label style={lbl}>Email</label>
        <input style={inp} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com"/></div>
      <div style={fg}><label style={lbl}>Password</label>
        <input style={inp} type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="••••••••"/></div>
      <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.9rem",fontSize:"0.95rem",marginTop:"0.25rem"})}
        onClick={()=>onLogin(email,pw)}>Log In →</button>
      <div style={{textAlign:"center",marginTop:"1.1rem",fontSize:"0.85rem",color:C.muted}}>
        No account?{" "}
        <button style={{background:"none",border:"none",color:C.harvest,fontWeight:700,
          cursor:"pointer",fontFamily:"system-ui,sans-serif",fontSize:"0.85rem"}}
          onClick={onReg}>Register with referral code</button>
      </div>
      <div style={{textAlign:"center",marginTop:"0.5rem"}}>
        <button style={{background:"none",border:"none",color:C.muted,fontSize:"0.8rem",
          cursor:"pointer"}} onClick={onBack}>← Back to Home</button>
      </div>
      <div style={{marginTop:"1rem",background:C.pale,borderRadius:9,padding:"0.75rem 0.9rem",
        fontSize:"0.75rem",color:C.muted,lineHeight:1.6}}>
        <strong>Demo:</strong> chukwudi@email.com / pass123<br/>
        Admin: admin@pminvest.ng / admin2024
      </div>
    </div>
  );
}

function RegisterForm({onRegister,onLogin,onBack}){
  const [f,setF]=useState({name:"",email:"",phone:"",state:"",password:"",refCode:""});
  const [err,setErr]=useState("");
  const set=k=>e=>setF(p=>({...p,[k]:e.target.value}));
  const submit=()=>{
    if(!f.name||!f.email||!f.phone||!f.state||!f.password){setErr("All fields are required.");return;}
    if(!f.refCode){setErr("A valid referral code is required to register.");return;}
    const ok=onRegister(f);
    if(!ok) setErr("Invalid referral code. Get a valid code from an existing investor.");
  };
  return (
    <div>
      {err && <div style={{background:"rgba(217,79,79,0.08)",border:"1px solid rgba(217,79,79,0.2)",
        borderRadius:9,padding:"0.75rem",color:C.red,fontSize:"0.83rem",marginBottom:"0.9rem"}}>⚠️ {err}</div>}
      <div style={{background:"rgba(212,168,67,0.08)",border:"1px solid rgba(212,168,67,0.2)",
        borderRadius:9,padding:"0.75rem",fontSize:"0.82rem",color:C.earth,marginBottom:"1rem"}}>
        🔑 <strong>Referral code required</strong> — you must have a code from an existing member.
      </div>
      {[["name","Full Name","Chukwudi Okafor","text"],
        ["email","Email","your@email.com","email"],
        ["phone","Phone","08012345678","tel"],
        ["password","Password","Min 8 characters","password"],
      ].map(([k,label,ph,type])=>(
        <div key={k} style={fg}><label style={lbl}>{label}</label>
          <input style={inp} type={type} value={f[k]} onChange={set(k)} placeholder={ph}/></div>
      ))}
      <div style={fg}><label style={lbl}>State</label>
        <select style={{...inp,height:44}} value={f.state} onChange={set("state")}>
          <option value="">Select state...</option>
          {["Lagos","Abuja (FCT)","Rivers","Kano","Ogun","Oyo","Anambra","Enugu","Delta","Kaduna","Imo","Borno","Other"]
            .map(s=><option key={s}>{s}</option>)}
        </select>
      </div>
      <div style={fg}>
        <label style={{...lbl,color:C.clay}}>Referral Code <span style={{color:C.red}}>*Required</span></label>
        <input style={{...inp,borderColor:f.refCode?C.leaf:C.clay}} value={f.refCode}
          onChange={set("refCode")} placeholder="e.g. PMI-U001 or TREASURE001"/>
      </div>
      <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.9rem",fontSize:"0.95rem"})}
        onClick={submit}>Create Account →</button>
      <div style={{textAlign:"center",marginTop:"1rem",fontSize:"0.85rem",color:C.muted}}>
        Already have an account?{" "}
        <button style={{background:"none",border:"none",color:C.harvest,fontWeight:700,
          cursor:"pointer",fontFamily:"system-ui,sans-serif",fontSize:"0.85rem"}}
          onClick={onLogin}>Log in</button>
      </div>
      <div style={{textAlign:"center",marginTop:"0.4rem"}}>
        <button style={{background:"none",border:"none",color:C.muted,fontSize:"0.78rem",
          cursor:"pointer"}} onClick={onBack}>← Back to Home</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ── DASHBOARD SUB-PAGES ──
// ─────────────────────────────────────────────────────────────────────────────
function DHome({u,taskDone,dailyAmt,navigate,setModal}){
  return (
    <div>
      {/* wallet card */}
      <div style={{background:`linear-gradient(135deg,${C.soil},${C.earth})`,borderRadius:16,
        padding:"1.5rem 1.25rem",marginBottom:"1rem",color:C.white}}>
        <div style={{fontSize:"0.72rem",color:"rgba(255,255,255,0.45)",textTransform:"uppercase",
          letterSpacing:"1px",marginBottom:"0.4rem"}}>Wallet Balance</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"2.4rem",fontWeight:700,
          color:C.harvest,lineHeight:1,marginBottom:"0.6rem"}}>{fmt(u.walletBalance)}</div>
        <div style={{display:"flex",gap:"0.75rem"}}>
          <button style={btn(C.harvest,C.earth,{flex:1,padding:"0.7rem",fontSize:"0.9rem",borderRadius:10})}
            onClick={()=>setModal("deposit")}>+ Deposit</button>
          <button style={btn("rgba(255,255,255,0.1)",C.white,{flex:1,padding:"0.7rem",fontSize:"0.9rem",
            borderRadius:10,border:"1px solid rgba(255,255,255,0.15)"})}
            onClick={()=>setModal("withdraw")}>↑ Withdraw</button>
        </div>
      </div>

      {/* daily task */}
      {!taskDone ? (
        <div style={{background:`linear-gradient(135deg,#1a4a28,${C.soil})`,border:"1px solid rgba(212,168,67,0.25)",
          borderRadius:14,padding:"1.1rem",marginBottom:"1rem",
          display:"flex",justifyContent:"space-between",alignItems:"center",gap:"0.75rem"}}>
          <div>
            <div style={{fontWeight:700,color:C.white,fontSize:"0.95rem"}}>⚡ Daily Task Ready!</div>
            <div style={{fontSize:"0.8rem",color:"rgba(255,255,255,0.5)",marginTop:"0.2rem"}}>
              Claim <strong style={{color:C.harvest}}>{fmt(dailyAmt)}</strong> now
            </div>
          </div>
          <button style={btn(C.harvest,C.earth,{padding:"0.65rem 1.1rem",fontSize:"0.88rem",
            borderRadius:10,whiteSpace:"nowrap"})} onClick={()=>setModal("task")}>
            Claim →
          </button>
        </div>
      ) : (
        <div style={{background:"rgba(46,125,79,0.07)",border:"1px solid rgba(46,125,79,0.2)",
          borderRadius:12,padding:"0.85rem 1rem",marginBottom:"1rem",
          fontSize:"0.85rem",color:C.leaf,display:"flex",alignItems:"center",gap:"0.5rem"}}>
          ✅ Daily task claimed! Come back tomorrow.
        </div>
      )}

      {/* stats row */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem",marginBottom:"1rem"}}>
        <KpiCard color={C.leaf}    icon="📈" label="Total Earned" value={fmt(u.totalEarned)}/>
        <KpiCard color={C.harvest} icon="💹" label="Active Plans" value={u.investments.length}/>
      </div>

      {/* active plans */}
      {u.investments.length>0 && (
        <div style={{...card(),marginBottom:"1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.85rem"}}>
            <div style={{fontWeight:700,fontSize:"0.95rem",color:C.earth}}>Active Plans</div>
            <button style={{background:"none",border:"none",color:C.harvest,fontWeight:600,
              cursor:"pointer",fontSize:"0.82rem"}} onClick={()=>navigate("plans")}>View all →</button>
          </div>
          {u.investments.map(inv=>{
            const p=PLANS.find(p=>p.id===inv.planId);
            return p?(
              <div key={inv.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                padding:"0.7rem 0",borderBottom:`1px solid ${C.border}`}}>
                <div>
                  <div style={{fontWeight:600,fontSize:"0.9rem"}}>{p.name}</div>
                  <div style={{fontSize:"0.75rem",color:C.muted}}>Capital: {fmt(inv.capital)}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontWeight:700,color:C.leaf,fontSize:"0.9rem"}}>{fmt(p.weeklyPayout)}<span style={{fontSize:"0.7rem",color:C.muted}}>/wk</span></div>
                  <StatusPill s={inv.status}/>
                </div>
              </div>
            ):null;
          })}
        </div>
      )}

      {/* recent txns */}
      <div style={card()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.85rem"}}>
          <div style={{fontWeight:700,fontSize:"0.95rem",color:C.earth}}>Recent Activity</div>
          <button style={{background:"none",border:"none",color:C.harvest,fontWeight:600,
            cursor:"pointer",fontSize:"0.82rem"}} onClick={()=>navigate("transactions")}>All →</button>
        </div>
        {u.transactions.slice(0,4).map(tx=>(
          <div key={tx.id} style={{display:"flex",alignItems:"center",gap:"0.75rem",
            padding:"0.65rem 0",borderBottom:`1px solid ${C.border}`}}>
            <div style={{width:34,height:34,borderRadius:9,flexShrink:0,
              background:tx.amount>0?"rgba(46,125,79,0.1)":"rgba(217,79,79,0.1)",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.85rem"}}>
              {tx.type==="earning"?"💰":tx.type==="deposit"?"⬇️":tx.type==="referral"?"👥":"⬆️"}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:"0.85rem",fontWeight:500,
                overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tx.desc}</div>
              <div style={{fontSize:"0.72rem",color:C.muted}}>{fmtD(tx.date)}</div>
            </div>
            <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"0.92rem",
              color:tx.amount>0?C.leaf:C.red,whiteSpace:"nowrap"}}>
              {tx.amount>0?"+":""}{fmt(Math.abs(tx.amount))}
            </div>
          </div>
        ))}
      </div>

      {/* referral card */}
      <div style={{background:`linear-gradient(135deg,${C.soil},${C.earth})`,borderRadius:14,
        padding:"1.1rem",marginTop:"1rem"}}>
        <div style={{fontWeight:700,color:C.white,marginBottom:"0.25rem"}}>👥 Refer & Earn</div>
        <div style={{fontSize:"0.82rem",color:"rgba(255,255,255,0.5)",marginBottom:"0.85rem"}}>
          Earn 50% of your referral's weekly payout — forever.
        </div>
        <div style={{display:"flex",gap:"0.65rem",alignItems:"center"}}>
          <div style={{flex:1,padding:"0.6rem 0.85rem",background:"rgba(212,168,67,0.12)",
            border:"1px dashed rgba(212,168,67,0.4)",borderRadius:9,
            fontFamily:"monospace",fontSize:"0.95rem",color:C.harvest,letterSpacing:"2px"}}>
            {u.refCode}
          </div>
          <button style={btn(C.harvest,C.earth,{padding:"0.65rem 1rem",fontSize:"0.85rem",borderRadius:9})}
            onClick={()=>{ navigator.clipboard?.writeText(u.refCode).catch(()=>{}); }}>
            Copy
          </button>
        </div>
        <div style={{display:"flex",gap:"1rem",marginTop:"0.85rem"}}>
          <div style={{textAlign:"center"}}>
            <div style={{fontFamily:"Georgia,serif",fontSize:"1.2rem",fontWeight:700,color:C.harvest}}>{u.referrals.length}</div>
            <div style={{fontSize:"0.68rem",color:"rgba(255,255,255,0.35)"}}>Referred</div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{fontFamily:"Georgia,serif",fontSize:"1.2rem",fontWeight:700,color:"#4ADE80"}}>{fmt(u.referralEarnings)}</div>
            <div style={{fontSize:"0.68rem",color:"rgba(255,255,255,0.35)"}}>Earned</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DInvest({u,doDeposit}){
  const [sel,setSel]=useState(null);
  const plan=PLANS.find(p=>p.id===sel);
  return (
    <div>
      <div style={{fontSize:"0.87rem",color:C.muted,marginBottom:"1rem",lineHeight:1.6}}>
        Select a plan below and submit a deposit. Investments activate after admin approval.
      </div>
      {PLANS.map((p,i)=>(
        <div key={p.id} onClick={()=>setSel(sel===p.id?null:p.id)}
          style={{...card({marginBottom:"0.75rem"}),cursor:"pointer",
            borderColor:sel===p.id?C.harvest:C.border,
            background:sel===p.id?"rgba(212,168,67,0.04)":C.white}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.6rem"}}>
            <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1rem"}}>{p.name}</div>
            <div style={{display:"flex",gap:"0.4rem",alignItems:"center"}}>
              {i===2 && <span style={pill(C.earth,C.harvest)}>POPULAR</span>}
              {sel===p.id && <span style={pill(C.leaf,"rgba(46,125,79,0.1)")}>✓</span>}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem"}}>
            <div style={{background:C.pale,borderRadius:8,padding:"0.5rem"}}>
              <div style={{fontSize:"0.62rem",color:C.muted,textTransform:"uppercase"}}>Capital</div>
              <div style={{fontWeight:700,fontSize:"0.88rem",color:C.earth}}>{fmt(p.capital)}</div>
            </div>
            <div style={{background:"rgba(46,125,79,0.07)",borderRadius:8,padding:"0.5rem"}}>
              <div style={{fontSize:"0.62rem",color:C.muted,textTransform:"uppercase"}}>Weekly</div>
              <div style={{fontWeight:700,fontSize:"0.88rem",color:C.leaf}}>{fmt(p.weeklyPayout)}</div>
            </div>
            <div style={{background:"rgba(212,168,67,0.07)",borderRadius:8,padding:"0.5rem"}}>
              <div style={{fontSize:"0.62rem",color:C.muted,textTransform:"uppercase"}}>Total</div>
              <div style={{fontWeight:700,fontSize:"0.88rem",color:C.harvest}}>{fmt(p.totalReturn)}</div>
            </div>
          </div>
          {sel===p.id && (
            <div style={{marginTop:"0.85rem"}}>
              <div style={{background:"rgba(212,168,67,0.07)",border:"1px solid rgba(212,168,67,0.2)",
                borderRadius:9,padding:"0.8rem",fontSize:"0.8rem",marginBottom:"0.75rem",lineHeight:1.6}}>
                🏦 Transfer <strong>{fmt(p.capital)}</strong> to:<br/>
                <strong>Sterling Bank · 0123456789 · PMInvest Ltd</strong><br/>
                Use your name as reference.
              </div>
              <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.8rem",fontSize:"0.9rem",borderRadius:10})}
                onClick={e=>{e.stopPropagation();doDeposit(p.id,"Bank Transfer");}}>
                Submit Deposit Request →
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function DWallet({u,deposits,withdrawals,setModal,doWithdraw}){
  return (
    <div>
      <div style={{background:`linear-gradient(135deg,${C.soil},${C.earth})`,borderRadius:16,
        padding:"1.5rem 1.25rem",marginBottom:"1rem"}}>
        <div style={{fontSize:"0.72rem",color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"1px",marginBottom:"0.3rem"}}>Available Balance</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"2.2rem",fontWeight:700,color:C.harvest,marginBottom:"0.85rem"}}>{fmt(u.walletBalance)}</div>
        <div style={{display:"flex",gap:"0.75rem"}}>
          <button style={btn(C.harvest,C.earth,{flex:1,padding:"0.7rem",borderRadius:10})}
            onClick={()=>setModal("deposit")}>+ Deposit</button>
          <button style={btn("rgba(255,255,255,0.1)",C.white,{flex:1,padding:"0.7rem",
            borderRadius:10,border:"1px solid rgba(255,255,255,0.15)"})}
            onClick={()=>setModal("withdraw")}>↑ Withdraw</button>
        </div>
      </div>

      <div style={{...card(),marginBottom:"1rem"}}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>My Deposits</div>
        {deposits.filter(d=>d.userId===u.id).map(d=>{
          const p=PLANS.find(p=>p.id===d.planId);
          return (
            <div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
              padding:"0.65rem 0",borderBottom:`1px solid ${C.border}`}}>
              <div>
                <div style={{fontSize:"0.87rem",fontWeight:500}}>{p?.name}</div>
                <div style={{fontSize:"0.72rem",color:C.muted}}>{fmtD(d.date)} · {d.method}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontWeight:700,color:C.leaf}}>{fmt(d.amount)}</div>
                <StatusPill s={d.status}/>
              </div>
            </div>
          );
        })}
      </div>

      <div style={card()}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>My Withdrawals</div>
        {withdrawals.filter(w=>w.userId===u.id).map(w=>(
          <div key={w.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
            padding:"0.65rem 0",borderBottom:`1px solid ${C.border}`}}>
            <div>
              <div style={{fontSize:"0.87rem",fontWeight:500}}>{w.bank}</div>
              <div style={{fontSize:"0.72rem",color:C.muted}}>{fmtD(w.date)}</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontWeight:700,color:C.red}}>-{fmt(w.amount)}</div>
              <StatusPill s={w.status}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DPlans({u,navigate}){
  return (
    <div>
      {u.investments.length===0
        ? <div style={{...card(),textAlign:"center",padding:"3rem 1rem"}}>
            <div style={{fontSize:"2.5rem",marginBottom:"0.75rem"}}>💹</div>
            <div style={{color:C.muted,marginBottom:"1rem"}}>No active plans yet.</div>
            <button style={btn(C.harvest,C.earth,{padding:"0.75rem 1.5rem"})}
              onClick={()=>navigate("invest")}>Start Investing →</button>
          </div>
        : u.investments.map(inv=>{
            const p=PLANS.find(p=>p.id===inv.planId);
            return p?(
              <div key={inv.id} style={{...card({marginBottom:"0.85rem"})}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.75rem"}}>
                  <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1.05rem"}}>{p.name}</div>
                  <StatusPill s={inv.status}/>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.6rem"}}>
                  {[["Capital",fmt(inv.capital),C.earth],["Weekly ROI",fmt(p.weeklyPayout),C.leaf],
                    ["Total Return",fmt(p.totalReturn),C.harvest],["Started",fmtD(inv.startDate),C.muted]
                  ].map(([l,v,c])=>(
                    <div key={l} style={{background:C.pale,borderRadius:9,padding:"0.6rem 0.75rem"}}>
                      <div style={{fontSize:"0.65rem",color:C.muted,textTransform:"uppercase",marginBottom:"0.15rem"}}>{l}</div>
                      <div style={{fontWeight:700,color:c,fontSize:"0.9rem"}}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            ):null;
          })
      }
    </div>
  );
}

function DTransactions({u}){
  return (
    <div style={card()}>
      <div style={{fontWeight:700,marginBottom:"0.85rem"}}>All Transactions</div>
      {u.transactions.map(tx=>(
        <div key={tx.id} style={{display:"flex",alignItems:"center",gap:"0.75rem",
          padding:"0.7rem 0",borderBottom:`1px solid ${C.border}`}}>
          <div style={{width:34,height:34,borderRadius:9,flexShrink:0,
            background:tx.amount>0?"rgba(46,125,79,0.1)":"rgba(217,79,79,0.1)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.85rem"}}>
            {tx.type==="earning"?"💰":tx.type==="deposit"?"⬇️":tx.type==="referral"?"👥":"⬆️"}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:"0.85rem",fontWeight:500,overflow:"hidden",
              textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tx.desc}</div>
            <div style={{fontSize:"0.72rem",color:C.muted}}>{fmtD(tx.date)}</div>
          </div>
          <div style={{fontWeight:700,fontSize:"0.9rem",color:tx.amount>0?C.leaf:C.red,whiteSpace:"nowrap"}}>
            {tx.amount>0?"+":""}{fmt(Math.abs(tx.amount))}
          </div>
        </div>
      ))}
    </div>
  );
}

function DImpact({u}){
  const contrib = Math.round(u.totalEarned*0.05);
  return (
    <div>
      <div style={{...card({marginBottom:"1rem"})}}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>Your Social Impact</div>
        <p style={{fontSize:"0.85rem",color:C.muted,lineHeight:1.65,marginBottom:"1rem"}}>
          5% of your earnings fund PMFeed & PMFarm. Here's what your investment has done:
        </p>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem"}}>
          {[[Math.floor(contrib/5000)+"","Families fed monthly"],
            [fmt(contrib),"Total contributed"],
            [Math.floor(contrib/20000)+"","School children fed"],
            [(contrib/150000).toFixed(2)+"ha","Farmland mechanised"],
          ].map(([n,l])=>(
            <div key={l} style={{background:C.pale,borderRadius:10,padding:"0.85rem",textAlign:"center"}}>
              <div style={{fontFamily:"Georgia,serif",fontSize:"1.5rem",fontWeight:700,color:C.leaf}}>{n}</div>
              <div style={{fontSize:"0.73rem",color:C.muted,lineHeight:1.4,marginTop:"0.2rem"}}>{l}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{background:C.earth,borderRadius:14,padding:"1.5rem",textAlign:"center"}}>
        <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.3)",letterSpacing:"2px",
          textTransform:"uppercase",marginBottom:"0.6rem"}}>Impact Certificate</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"1.3rem",fontWeight:700,color:C.harvest,marginBottom:"0.2rem"}}>{u.name}</div>
        <div style={{fontSize:"0.8rem",color:"rgba(255,255,255,0.4)",marginBottom:"1rem"}}>
          contributed {fmt(contrib)} to Nigeria's food security
        </div>
        <div style={{fontSize:"2.5rem"}}>🌾</div>
        <div style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.2)",marginTop:"0.75rem",fontFamily:"monospace"}}>
          PMI-IMPACT-{u.id} · {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );
}

function DReferrals({u,users}){
  const refs=users.filter(r=>u.referrals.includes(r.id));
  return (
    <div>
      <div style={{...card({marginBottom:"1rem"}),textAlign:"center"}}>
        <div style={{fontSize:"0.75rem",color:C.muted,marginBottom:"0.4rem"}}>Your Referral Code</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"1.8rem",fontWeight:700,
          color:C.harvest,letterSpacing:"3px",marginBottom:"0.85rem"}}>{u.refCode}</div>
        <button style={btn(C.harvest,C.earth,{padding:"0.7rem 1.5rem",borderRadius:10})}
          onClick={()=>navigator.clipboard?.writeText(u.refCode).catch(()=>{})}>
          📋 Copy Code
        </button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.75rem",marginBottom:"1rem"}}>
        {[[u.referrals.length,"Referred","👥"],[fmt(u.referralEarnings),"Earned","💰"],["50%","Bonus rate","📈"]].map(([v,l,ico])=>(
          <div key={l} style={{...card(),textAlign:"center"}}>
            <div style={{fontSize:"1.2rem",marginBottom:"0.25rem"}}>{ico}</div>
            <div style={{fontFamily:"Georgia,serif",fontSize:"1.3rem",fontWeight:700,color:C.earth}}>{v}</div>
            <div style={{fontSize:"0.72rem",color:C.muted}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={card()}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>Your Referrals</div>
        {refs.length===0
          ? <div style={{fontSize:"0.87rem",color:C.muted,textAlign:"center",padding:"1.5rem"}}>
              No referrals yet. Share your code!
            </div>
          : refs.map(r=>(
              <div key={r.id} style={{display:"flex",justifyContent:"space-between",
                alignItems:"center",padding:"0.65rem 0",borderBottom:`1px solid ${C.border}`}}>
                <div>
                  <div style={{fontWeight:600,fontSize:"0.9rem"}}>{r.name}</div>
                  <div style={{fontSize:"0.73rem",color:C.muted}}>{r.state}</div>
                </div>
                <div style={{fontSize:"0.82rem",fontWeight:500,color:C.leaf}}>
                  {r.investments.length} plan{r.investments.length!==1?"s":""}
                </div>
              </div>
            ))
        }
      </div>
    </div>
  );
}

function DProfile({u,showToast}){
  return (
    <div>
      {[
        {title:"Personal Info",rows:[["Full Name",u.name],["Email",u.email],["Phone",u.phone],["State",u.state],["Ref Code",u.refCode],["Referred By",u.referredBy]]},
        {title:"KYC Verification",rows:[["BVN",u.kycLevel>=1?"✅ Verified":"⏳ Pending"],["NIN",u.kycLevel>=1?"✅ Verified":"⏳ Pending"],["ID Document",u.kycLevel>=2?"✅ Approved":"⏳ Pending"],["Address Proof",u.kycLevel>=3?"✅ Approved":"⏳ Pending"],["KYC Level",`Level ${u.kycLevel} of 3`]]},
      ].map(({title,rows})=>(
        <div key={title} style={{...card({marginBottom:"1rem"})}}>
          <div style={{fontWeight:700,marginBottom:"0.75rem"}}>{title}</div>
          {rows.map(([l,v])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",
              padding:"0.55rem 0",borderBottom:`1px solid ${C.border}`,fontSize:"0.87rem"}}>
              <span style={{color:C.muted}}>{l}</span>
              <span style={{fontWeight:500,maxWidth:"55%",textAlign:"right",
                overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v}</span>
            </div>
          ))}
        </div>
      ))}
      <div style={card()}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>Linked Banks</div>
        {u.banks.length ? u.banks.map((b,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",gap:"0.75rem",
            padding:"0.75rem",border:`1px solid ${C.border}`,borderRadius:10,marginBottom:"0.5rem"}}>
            <div style={{width:36,height:36,background:C.earth,borderRadius:8,
              display:"flex",alignItems:"center",justifyContent:"center",
              color:C.harvest,fontFamily:"Georgia,serif",fontWeight:700,fontSize:"0.72rem"}}>
              {b.bank.slice(0,2).toUpperCase()}
            </div>
            <div>
              <div style={{fontSize:"0.87rem",fontWeight:600}}>{b.bank}</div>
              <div style={{fontSize:"0.73rem",color:C.muted,fontFamily:"monospace"}}>
                {b.acct.slice(0,2)}****{b.acct.slice(-4)}
              </div>
            </div>
          </div>
        )) : <div style={{fontSize:"0.85rem",color:C.muted}}>No bank linked yet.</div>}
        <button style={btn(C.mist,C.earth,{width:"100%",marginTop:"0.75rem",fontSize:"0.88rem",borderRadius:10})}
          onClick={()=>showToast("Add bank feature coming soon!")}>+ Add Bank Account</button>
      </div>
    </div>
  );
}

function DSupport({showToast}){
  return (
    <div>
      {[["💬 WhatsApp","Usually replies in 10 minutes","https://wa.me/2348100000000"],
        ["📧 Email","support@pminvest.ng","mailto:support@pminvest.ng"],
        ["📞 Phone","0800-PMINVEST (08:00–20:00)","tel:+2348100000000"],
      ].map(([t,s,h])=>(
        <a key={t} href={h} target="_blank" rel="noreferrer"
          style={{display:"flex",alignItems:"center",gap:"0.85rem",padding:"1rem",
            border:`1px solid ${C.border}`,borderRadius:12,textDecoration:"none",
            color:C.earth,marginBottom:"0.75rem",background:C.white}}>
          <span style={{fontSize:"1.4rem"}}>{t.slice(0,2)}</span>
          <div>
            <div style={{fontWeight:600,fontSize:"0.9rem"}}>{t.slice(2)}</div>
            <div style={{fontSize:"0.75rem",color:C.muted}}>{s}</div>
          </div>
        </a>
      ))}
      <div style={card()}>
        <div style={{fontWeight:700,marginBottom:"0.75rem"}}>Send a Message</div>
        <div style={fg}><label style={lbl}>Subject</label>
          <input style={inp} placeholder="e.g. Withdrawal issue"/></div>
        <div style={fg}><label style={lbl}>Message</label>
          <textarea style={{...inp,minHeight:100,resize:"vertical"}} placeholder="Describe your issue..."/></div>
        <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.85rem",borderRadius:10})}
          onClick={()=>showToast("Message sent! We'll reply within 2 hours.")}>Send →</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ── MODAL SHEETS ──
// ─────────────────────────────────────────────────────────────────────────────
function DepositSheet({doDeposit,onClose}){
  const [planId,setPlanId]=useState(1);
  const plan=PLANS.find(p=>p.id===planId);
  return (
    <div>
      <div style={{fontFamily:"Georgia,serif",fontSize:"1.35rem",fontWeight:700,
        color:C.earth,marginBottom:"0.3rem"}}>Deposit Funds</div>
      <p style={{fontSize:"0.85rem",color:C.muted,marginBottom:"1.25rem"}}>Select a plan to invest in.</p>
      <div style={fg}><label style={lbl}>Investment Plan</label>
        <select style={{...inp,height:44}} value={planId} onChange={e=>setPlanId(Number(e.target.value))}>
          {PLANS.map(p=><option key={p.id} value={p.id}>{p.name} — {fmt(p.capital)}</option>)}
        </select>
      </div>
      {plan && (
        <div style={{background:C.pale,borderRadius:10,padding:"0.85rem",marginBottom:"1rem",
          fontSize:"0.82rem",lineHeight:1.7}}>
          Capital: <strong>{fmt(plan.capital)}</strong> · Weekly: <strong style={{color:C.leaf}}>{fmt(plan.weeklyPayout)}</strong> · Total: <strong style={{color:C.harvest}}>{fmt(plan.totalReturn)}</strong>
        </div>
      )}
      <div style={{background:"rgba(212,168,67,0.07)",border:"1px solid rgba(212,168,67,0.2)",
        borderRadius:10,padding:"0.85rem",fontSize:"0.8rem",marginBottom:"1rem",lineHeight:1.65}}>
        🏦 Transfer <strong>{plan&&fmt(plan.capital)}</strong> to:<br/>
        <strong>Sterling Bank · 0123456789 · PMInvest Ltd</strong><br/>
        Use your name as reference. Activated within 2 hours.
      </div>
      <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.9rem",borderRadius:10})}
        onClick={()=>doDeposit(planId,"Bank Transfer")}>Submit Deposit →</button>
    </div>
  );
}

function WithdrawSheet({u,doWithdraw,onClose}){
  const [amt,setAmt]=useState("");
  const [bank,setBank]=useState(u.banks[0]?`${u.banks[0].bank} ****${u.banks[0].acct.slice(-4)}`:"");
  return (
    <div>
      <div style={{fontFamily:"Georgia,serif",fontSize:"1.35rem",fontWeight:700,
        color:C.earth,marginBottom:"0.3rem"}}>Withdraw Funds</div>
      <div style={{background:"rgba(46,125,79,0.07)",border:"1px solid rgba(46,125,79,0.15)",
        borderRadius:10,padding:"0.85rem",marginBottom:"1rem"}}>
        <div style={{fontSize:"0.72rem",color:C.muted}}>Available</div>
        <div style={{fontFamily:"Georgia,serif",fontSize:"1.7rem",fontWeight:700,color:C.leaf}}>{fmt(u.walletBalance)}</div>
      </div>
      <div style={fg}><label style={lbl}>Bank Account</label>
        <select style={{...inp,height:44}} value={bank} onChange={e=>setBank(e.target.value)}>
          {u.banks.length
            ? u.banks.map((b,i)=><option key={i}>{b.bank} ****{b.acct.slice(-4)}</option>)
            : <option>No bank linked — add in Profile</option>}
        </select>
      </div>
      <div style={fg}><label style={lbl}>Amount (₦)</label>
        <input style={inp} type="number" value={amt} onChange={e=>setAmt(e.target.value)} placeholder="e.g. 100000"/>
      </div>
      <div style={{display:"flex",gap:"0.5rem",flexWrap:"wrap",marginBottom:"1rem"}}>
        {[10000,50000,100000,200000].map(v=>(
          <button key={v} style={btn(C.mist,C.earth,{padding:"0.5rem 0.85rem",fontSize:"0.8rem",borderRadius:8})}
            onClick={()=>setAmt(String(v))}>{fmt(v)}</button>
        ))}
      </div>
      <div style={{fontSize:"0.78rem",color:C.muted,marginBottom:"1rem"}}>
        Min ₦5,000 · No fees above ₦50,000 · Processed in 24 hrs
      </div>
      <button style={btn(C.earth,C.harvest,{width:"100%",padding:"0.9rem",borderRadius:10})}
        onClick={()=>doWithdraw(Number(amt),bank||"Default Bank")}>
        Request Withdrawal →
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TOAST ──
// ─────────────────────────────────────────────────────────────────────────────
function Toast({t}){
  return (
    <div style={{position:"fixed",bottom:"5.5rem",left:"50%",transform:"translateX(-50%)",
      background:t.type==="err"?C.red:C.earth,color:C.white,
      padding:"0.85rem 1.25rem",borderRadius:12,fontSize:"0.88rem",fontWeight:500,
      zIndex:500,boxShadow:"0 8px 24px rgba(0,0,0,0.25)",
      maxWidth:"calc(100vw - 2rem)",whiteSpace:"nowrap",
      display:"flex",alignItems:"center",gap:"0.5rem"}}>
      {t.type==="err"?"❌":"✅"} {t.msg}
    </div>
  );
}
