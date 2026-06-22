// Premium green UI version
// @ts-nocheck
import { useState, useMemo } from "react";

// ─── Workout Plan ─────────────────────────────────────────────────
const WORKOUT_PLAN = {
  1:{label:"Day 1",title:"Push + Shoulders + Abs",groups:[
    {name:"CHEST",color:"#22C55E",exercises:["Inclined Dumbbell Press","Dumbbell Bench Press","Dumbbell Flies"]},
    {name:"TRICEPS",color:"#84CC16",exercises:["Tricep Kickbacks","Dumbbell Overhead Triceps Extension"]},
    {name:"SHOULDERS + ABS",color:"#14B8A6",exercises:["Arnold Press","Lateral Raises","Crunches","Mountain Climbers"]},
  ]},
  2:{label:"Day 2",title:"Back + Biceps + Forearms",groups:[
    {name:"BACK",color:"#22C55E",exercises:["Lat Pulldowns","Seated Cable Rowing","Barbell Rowing","Deadlift"]},
    {name:"BICEPS",color:"#84CC16",exercises:["Ezee Bar Curls","Inclined Dumbbell Curls","Preacher Curls"]},
    {name:"FOREARMS",color:"#14B8A6",exercises:["Wrist Rotations","Barbell Rotations"]},
  ]},
  3:{label:"Day 3",title:"Legs",groups:[
    {name:"QUADS",color:"#22C55E",exercises:["Back Squats","Leg Press","Leg Extension","Calf Raises"]},
    {name:"HAMSTRINGS",color:"#84CC16",exercises:["Walking Lunges","Hamstring Curls","Hip Thrusts"]},
  ]},
  4:{label:"Day 4",title:"Push + Shoulders + Abs",groups:[
    {name:"CHEST",color:"#22C55E",exercises:["Inclined Barbell Press","Barbell Bench Press","Cable Flies / Machine Flies"]},
    {name:"TRICEPS",color:"#84CC16",exercises:["Rope Pushdowns (Drop Set)","Rope Overhead Triceps Extension"]},
    {name:"SHOULDERS + ABS",color:"#14B8A6",exercises:["Rear Delt Flies","Shrugs","Russian Twist","Leg Raises"]},
  ]},
  5:{label:"Day 5",title:"Back + Biceps + Forearms",groups:[
    {name:"BACK",color:"#22C55E",exercises:["Lat Pull Downs","Seated Cable Rowing","Single Arm Dumbbell Rowing","Hyper-Extensions"]},
    {name:"BICEPS",color:"#84CC16",exercises:["Dumbbell Curls","Ezee Bar Wide Grip Curls","Hammer Curls"]},
    {name:"FOREARMS",color:"#14B8A6",exercises:["Wrist Rotations","Reverse Curls"]},
  ]},
};
const ALL_PLAN_EX = Object.values(WORKOUT_PLAN).flatMap(d=>d.groups.flatMap(g=>g.exercises));
const DAY_COLORS={"1":"#22C55E","2":"#84CC16","3":"#10B981","4":"#F59E0B","5":"#EF4444","rest":"#374151","custom":"#F97316"};
const DAY_ICONS ={"1":"💪","2":"🏋️","3":"🦵","4":"💪","5":"🏋️","rest":"🌊","custom":"✏️"};

// ─── Workout Storage ──────────────────────────────────────────────
const IDX_KEY="shabri-index-v1";
const eKey=dk=>`shabri-entry-${dk}`;
const loadIdx=()=>{try{return JSON.parse(localStorage.getItem(IDX_KEY)||"[]");}catch{return[];}};
const saveIdx=a=>localStorage.setItem(IDX_KEY,JSON.stringify(a));
const loadEntry=dk=>{try{return JSON.parse(localStorage.getItem(eKey(dk))||"null");}catch{return null;}};
function saveEntry(dk,entry){ const i=loadIdx(); if(!i.includes(dk)){i.push(dk);saveIdx(i);} localStorage.setItem(eKey(dk),JSON.stringify(entry)); }
function delEntry(dk){ saveIdx(loadIdx().filter(k=>k!==dk)); localStorage.removeItem(eKey(dk)); }
function loadAll(){ return loadIdx().map(k=>({dateKey:k,...loadEntry(k)})).filter(Boolean).sort((a,b)=>b.dateKey.localeCompare(a.dateKey)); }

// ─── Body Weight Storage ──────────────────────────────────────────
const W_IDX="shabri-wt-index-v1";
const wtKey=dk=>`shabri-wt-${dk}`;
const loadWIdx=()=>{try{return JSON.parse(localStorage.getItem(W_IDX)||"[]");}catch{return[];}};
const saveWIdx=a=>localStorage.setItem(W_IDX,JSON.stringify(a));
const loadWt=dk=>{try{return JSON.parse(localStorage.getItem(wtKey(dk))||"null");}catch{return null;}};
function saveWt(dk,val){ if(!val) return; const i=loadWIdx(); if(!i.includes(dk)){i.push(dk);saveWIdx(i);} localStorage.setItem(wtKey(dk),JSON.stringify({value:val})); }
function delWt(dk){ saveWIdx(loadWIdx().filter(k=>k!==dk)); localStorage.removeItem(wtKey(dk)); }
function loadAllWts(){ return loadWIdx().map(k=>({dateKey:k,...loadWt(k)})).filter(Boolean).sort((a,b)=>a.dateKey.localeCompare(b.dateKey)); }

// ─── Share ────────────────────────────────────────────────────────
function encodeShare(entries){
  const weights=loadAllWts().map(w=>({d:w.dateKey,v:w.value}));
  const data={
    workouts:entries.slice(0,60).map(e=>({
      d:e.dateKey,t:String(e.workoutDay),wn:e.workoutNotes||"",
      ex:Object.entries(e.log||{}).map(([n,sets])=>({n,s:sets.map(s=>({w:s.weight||"",r:s.reps||"",n:s.notes||""}))}))
    })),
    weights,
  };
  try{return btoa(encodeURIComponent(JSON.stringify(data)));}catch{return null;}
}
function decodeShare(enc){
  try{
    const raw=JSON.parse(decodeURIComponent(atob(enc)));
    if(Array.isArray(raw)) return {workouts:raw,weights:[]};
    return raw;
  }catch{return null;}
}
function getShareParam(){ const h=window.location.hash; return h.startsWith("#share=")?h.slice(7):null; }

// ─── Helpers ──────────────────────────────────────────────────────
const dKey=d=>d.toISOString().split("T")[0];
const todayStr=()=>dKey(new Date());
const fmtDate=dk=>{const d=new Date(dk+"T00:00:00");return d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});};
const blankSet=()=>({weight:"",reps:"",notes:""});
function makeBlankLog(day){ if(day==="rest"||day==="custom") return {}; const log={}; WORKOUT_PLAN[day].groups.forEach(g=>g.exercises.forEach(ex=>{log[ex]=[blankSet(),blankSet(),blankSet()];})); return log; }
function getLast30(){ const days=[],t=new Date(); for(let i=29;i>=0;i--){const d=new Date(t);d.setDate(t.getDate()-i);days.push(dKey(d));} return days; }
function getStreak(){ let s=0; const t=new Date(); for(let i=0;i<=999;i++){const d=new Date(t);d.setDate(t.getDate()-i);if(loadEntry(dKey(d)))s++;else break;} return s; }

// ─── Logo ─────────────────────────────────────────────────────────
function Logo({size=44}){
  return(<svg width={size} height={size} viewBox="0 0 44 44" fill="none"><defs>
    <linearGradient id="lg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#22C55E"/><stop offset="100%" stopColor="#84CC16"/>
    </linearGradient></defs>
    <rect width="44" height="44" rx="12" fill="url(#lg)"/>
    <rect x="11" y="20.5" width="22" height="3" rx="1.5" fill="white" opacity="0.9"/>
    <rect x="8" y="16" width="5" height="12" rx="2.5" fill="white"/>
    <rect x="31" y="16" width="5" height="12" rx="2.5" fill="white"/>
    <rect x="13" y="18.5" width="3" height="7" rx="1" fill="white" opacity="0.7"/>
    <rect x="28" y="18.5" width="3" height="7" rx="1" fill="white" opacity="0.7"/>
  </svg>);
}

// ─── Chart (SVG) ──────────────────────────────────────────────────
function LineChart({points,color="#22C55E",gradId="cg"}){
  if(!points||points.length<1) return <div style={{height:130,display:"flex",alignItems:"center",justifyContent:"center",color:"#374151",fontSize:13}}>No data yet</div>;
  if(points.length===1) return <div style={{textAlign:"center",padding:20}}><p style={{color:"#FAFAFA",fontSize:26,fontWeight:900,margin:0}}>{points[0].v}</p><p style={{color:"#A1A1AA",fontSize:12,margin:"4px 0 0"}}>Log more entries to see a trend</p></div>;
  const W=320,H=130,pl=44,pr=16,pt=12,pb=28;
  const vals=points.map(p=>parseFloat(p.v)||0);
  const minV=Math.max(0,Math.min(...vals)*0.94),maxV=Math.max(...vals)*1.06;
  const xS=i=>pl+(i/(points.length-1))*(W-pl-pr);
  const yS=v=>pt+(H-pt-pb)-((v-minV)/(maxV-minV||1))*(H-pt-pb);
  const linePts=points.map((p,i)=>`${xS(i)},${yS(parseFloat(p.v)||0)}`).join(" ");
  const area=`M${xS(0)},${yS(parseFloat(points[0].v)||0)} ${points.slice(1).map((p,i)=>`L${xS(i+1)},${yS(parseFloat(p.v)||0)}`).join(" ")} L${xS(points.length-1)},${H-pb} L${xS(0)},${H-pb} Z`;
  return(
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{overflow:"visible"}}>
      <defs><linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
        <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
      </linearGradient></defs>
      {[pt,(H-pb+pt)/2,H-pb].map((y,i)=><line key={i} x1={pl} y1={y} x2={W-pr} y2={y} stroke="#27272A" strokeWidth="1"/>)}
      {[Math.min(...vals),((Math.min(...vals)+Math.max(...vals))/2),Math.max(...vals)].map((v,i)=>{
        const y=i===0?H-pb:i===1?(H-pb+pt)/2:pt;
        return <text key={i} x={pl-6} y={y+4} fontSize="9" fill="#71717A" textAnchor="end">{Math.round(v)}</text>;
      })}
      {[0,Math.floor((points.length-1)/2),points.length-1].map(i=>(
        <text key={i} x={xS(i)} y={H+2} fontSize="9" fill="#71717A" textAnchor="middle">
          {new Date(points[i].d+"T00:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"})}
        </text>
      ))}
      <path d={area} fill={`url(#${gradId})`}/>
      <polyline points={linePts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      {points.map((p,i)=><circle key={i} cx={xS(i)} cy={yS(parseFloat(p.v)||0)} r="3.5" fill={color} stroke="#0A0A0A" strokeWidth="1.5"/>)}
    </svg>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────
export default function App(){
  const shareParam=getShareParam();
  if(shareParam){ const data=decodeShare(shareParam); if(data) return <CoachView data={data}/>; }
  return <OwnerApp/>;
}

// ─── COACH VIEW ───────────────────────────────────────────────────
function CoachView({data}){
  const workouts=data.workouts||[];
  const weights=(data.weights||[]).map(w=>({d:w.d,v:String(w.v)}));
  const [selEx,setSelEx]=useState("");
  const [openIdx,setOpenIdx]=useState(null);

  const allEx=useMemo(()=>{const s=new Set();workouts.forEach(e=>e.ex?.forEach(x=>s.add(x.n)));return[...s];},[workouts]);
  const chartPts=useMemo(()=>{
    if(!selEx) return [];
    return workouts.filter(e=>e.ex?.some(x=>x.n===selEx)).map(e=>{
      const ex=e.ex.find(x=>x.n===selEx);
      const mx=Math.max(...ex.s.map(s=>parseFloat(s.w)||0));
      return mx>0?{d:e.d,v:String(mx)}:null;
    }).filter(Boolean).sort((a,b)=>a.d.localeCompare(b.d));
  },[workouts,selEx]);

  const latestWt=weights.length>0?weights[weights.length-1].v:null;
  const startWt=weights.length>1?weights[0].v:null;
  const wtChange=latestWt&&startWt?(parseFloat(latestWt)-parseFloat(startWt)).toFixed(1):null;

  return(
    <div style={{minHeight:"100vh",background:"#0A0A0A",color:"#F5F5F5",fontFamily:"system-ui,sans-serif",paddingBottom:32}}>
      <div style={{background:"radial-gradient(circle at top left,#12351F 0%,#101410 38%,#0A0A0A 100%)",padding:"20px 16px 14px",borderBottom:"1px solid #27272A"}}>
        <div style={{maxWidth:640,margin:"0 auto"}}>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
            <Logo size={40}/>
            <div>
              <h1 style={{margin:0,fontSize:24,fontWeight:900,background:"linear-gradient(135deg,#FFFFFF 20%,#BBF7D0 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Shabri</h1>
              <p style={{margin:0,fontSize:11,color:"#22C55E",fontWeight:700,letterSpacing:"0.1em"}}>COACH VIEW · READ ONLY</p>
            </div>
          </div>
          <div style={{background:"#15151560",border:"1px solid #166534",borderRadius:10,padding:"9px 14px",display:"flex",gap:8,alignItems:"center"}}>
            <span>👁️</span><p style={{margin:0,fontSize:12,color:"#BBF7D0"}}>Shared workout log — view only. Cannot be edited.</p>
          </div>
        </div>
      </div>

      <div style={{maxWidth:640,margin:"0 auto",padding:"18px 16px"}}>
        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:20}}>
          {[
            {l:"Sessions",v:workouts.filter(e=>e.t!=="rest").length,c:"#22C55E"},
            {l:"Current Weight",v:latestWt?`${latestWt}kg`:"—",c:"#10B981"},
            {l:"Weight Change",v:wtChange?(parseFloat(wtChange)>0?`+${wtChange}`:wtChange)+"kg":"—",c:wtChange&&parseFloat(wtChange)<=0?"#10B981":"#F59E0B"},
          ].map(s=>(
            <div key={s.l} style={{background:"#151515",border:"1px solid #27272A",borderRadius:14,padding:"13px 10px",textAlign:"center"}}>
              <p style={{margin:0,fontSize:18,fontWeight:900,color:s.c}}>{s.v}</p>
              <p style={{margin:"3px 0 0",fontSize:10,color:"#A1A1AA"}}>{s.l}</p>
            </div>
          ))}
        </div>

        {/* Body weight chart */}
        {weights.length>0&&(
          <div style={{background:"#151515",border:"1px solid #10B98130",borderRadius:16,padding:16,marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
              <span style={{fontSize:18}}>⚖️</span>
              <p style={{margin:0,fontSize:13,fontWeight:700,color:"#10B981"}}>Body Weight</p>
              {latestWt&&<span style={{marginLeft:"auto",fontSize:16,fontWeight:900,color:"#FAFAFA"}}>{latestWt} kg</span>}
            </div>
            <LineChart points={weights} color="#10B981" gradId="wg_coach"/>
          </div>
        )}

        {/* Exercise progress */}
        {allEx.length>0&&(
          <div style={{background:"#151515",border:"1px solid #27272A",borderRadius:16,padding:16,marginBottom:16}}>
            <p style={{margin:"0 0 10px",fontSize:11,color:"#A1A1AA",fontWeight:600}}>EXERCISE PROGRESS</p>
            <select value={selEx} onChange={e=>setSelEx(e.target.value)}
              style={{width:"100%",background:"#27272A",border:"1px solid #3F3F46",borderRadius:8,padding:"8px 10px",color:selEx?"#FAFAFA":"#A1A1AA",fontSize:13,marginBottom:12,outline:"none"}}>
              <option value="">— Choose exercise —</option>
              {allEx.map(ex=><option key={ex} value={ex}>{ex}</option>)}
            </select>
            {selEx&&<LineChart points={chartPts} color="#22C55E" gradId="eg_coach"/>}
          </div>
        )}

        {/* Workout list */}
        <p style={{fontSize:12,color:"#A1A1AA",marginBottom:10}}>{workouts.length} workouts shared</p>
        {workouts.map((entry,idx)=>{
          const isOpen=openIdx===idx;
          const color=DAY_COLORS[entry.t]||"#374151";
          return(
            <div key={idx} style={{background:"#151515",border:`1px solid ${color}30`,borderRadius:14,marginBottom:8,overflow:"hidden"}}>
              <button onClick={()=>setOpenIdx(isOpen?null:idx)} style={{width:"100%",background:"transparent",border:"none",padding:"13px 15px",cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:18}}>{DAY_ICONS[entry.t]||"💪"}</span>
                  <div>
                    <p style={{margin:0,fontSize:13,fontWeight:700,color:"#FAFAFA"}}>{entry.t==="rest"?"Active Rest Day":entry.t==="custom"?(entry.wn||"Custom Workout"):(WORKOUT_PLAN[parseInt(entry.t)]?.title||`Day ${entry.t}`)}</p>
                    <p style={{margin:"2px 0 0",fontSize:11,color:"#A1A1AA"}}>{fmtDate(entry.d)}</p>
                  </div>
                </div>
                <span style={{color:"#71717A"}}>{isOpen?"▲":"▼"}</span>
              </button>
              {isOpen&&(
                <div style={{padding:"0 15px 14px"}}>
                  {entry.wn&&<p style={{margin:"0 0 8px",fontSize:12,color:"#D4D4D8",fontStyle:"italic"}}>📝 {entry.wn}</p>}
                  {(entry.ex||[]).map((ex,i)=>(
                    <div key={i} style={{marginBottom:10}}>
                      <p style={{margin:"0 0 5px",fontSize:13,fontWeight:700,color:"#FAFAFA"}}>{ex.n}</p>
                      {ex.s.filter(s=>s.w||s.r).map((s,j)=>(
                        <div key={j} style={{display:"flex",gap:6,marginBottom:3,alignItems:"center"}}>
                          <span style={{fontSize:9,color:"#71717A",fontWeight:700,width:14,textAlign:"center"}}>{j+1}</span>
                          <span style={{background:"#27272A",borderRadius:6,padding:"3px 8px",fontSize:12,fontWeight:700,color:"#FAFAFA"}}>{s.w||"—"} kg</span>
                          <span style={{background:"#27272A",borderRadius:6,padding:"3px 8px",fontSize:12,fontWeight:700,color:"#FAFAFA"}}>{s.r||"—"} reps</span>
                          {s.n&&<span style={{fontSize:11,color:"#A1A1AA"}}>· {s.n}</span>}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── OWNER APP ────────────────────────────────────────────────────
function OwnerApp(){
  const [tab,setTab]=useState("log");
  const [tick,setTick]=useState(0);
  const refresh=()=>setTick(n=>n+1);
  const [toast,setToast]=useState("");
  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(""),2200);};

  const [logDate,setLogDate]=useState(todayStr());
  const [dayNum,setDayNum]=useState(null);
  const [exercises,setExercises]=useState([]);
  const [workoutNotes,setWorkoutNotes]=useState("");
  const [addExInput,setAddExInput]=useState("");
  const [showPicker,setShowPicker]=useState(false);
  const [bodyWtInput,setBodyWtInput]=useState(()=>loadWt(todayStr())?.value||"");
  const [histDate,setHistDate]=useState(null);
  const [histConfirm,setHistConfirm]=useState(false);
  const [selEx,setSelEx]=useState("");
  const [shareUrl,setShareUrl]=useState("");
  const [copied,setCopied]=useState(false);

  const allEntries=useMemo(()=>loadAll(),[tick,tab]);
  const allWts=useMemo(()=>loadAllWts(),[tick,tab]);
  const allExercises=useMemo(()=>{const s=new Set([...ALL_PLAN_EX]);allEntries.forEach(e=>Object.keys(e.log||{}).forEach(k=>s.add(k)));return[...s].sort();},[allEntries]);
  const totalWorkouts=allEntries.filter(e=>e.workoutDay!=="rest").length;
  const todayEntry=loadEntry(todayStr());
  const selectedEntry=loadEntry(logDate);

  const latestWt=allWts.length>0?allWts[allWts.length-1].value:null;
  const startWt=allWts.length>0?allWts[0].value:null;
  const wtChange=latestWt&&startWt&&allWts.length>1?(parseFloat(latestWt)-parseFloat(startWt)).toFixed(1):null;
  const wtChartPts=allWts.map(w=>({d:w.dateKey,v:String(w.value)}));

  const exChartPts=useMemo(()=>{
    if(!selEx) return [];
    return allEntries.filter(e=>e.log&&e.log[selEx]).map(e=>{
      const mx=Math.max(...(e.log[selEx]||[]).map(s=>parseFloat(s.weight)||0));
      return mx>0?{d:e.dateKey,v:String(mx)}:null;
    }).filter(Boolean).sort((a,b)=>a.d.localeCompare(b.d));
  },[allEntries,selEx]);
  const pr=exChartPts.length>0?Math.max(...exChartPts.map(p=>parseFloat(p.v)||0)):0;

  const nextDay=useMemo(()=>{
    const last=allEntries.find(e=>e.workoutDay!=="rest"&&e.workoutDay!=="custom");
    const n=last?Number(last.workoutDay)+1:1;
    return n>5?1:n;
  },[allEntries]);

  function changeDate(newDate){
    setLogDate(newDate); setDayNum(null); setExercises([]); setWorkoutNotes("");
    setBodyWtInput(loadWt(newDate)?.value||"");
    const ex=loadEntry(newDate);
    if(ex){ setDayNum(ex.workoutDay); setWorkoutNotes(ex.workoutNotes||""); setExercises(Object.entries(ex.log||{}).map(([n,s])=>({name:n,sets:s}))); }
  }

  function selectDay(d){
    setDayNum(d);
    const ex=loadEntry(logDate);
    if(ex&&ex.workoutDay===d){ setWorkoutNotes(ex.workoutNotes||""); setExercises(Object.entries(ex.log||{}).map(([n,s])=>({name:n,sets:s}))); }
    else { setWorkoutNotes(""); setExercises(Object.entries(makeBlankLog(d)).map(([n,s])=>({name:n,sets:s}))); }
  }

  function addExercise(name){ if(!name.trim()) return; setExercises(p=>[...p,{name:name.trim(),sets:[blankSet(),blankSet(),blankSet()]}]); setAddExInput(""); setShowPicker(false); }
  function removeExercise(i){ setExercises(p=>p.filter((_,idx)=>idx!==i)); }
  function updateSet(ei,si,field,val){ setExercises(p=>{const ex=[...p];const sets=[...ex[ei].sets];sets[si]={...sets[si],[field]:val};ex[ei]={...ex[ei],sets};return ex;}); }
  function addSet(ei){ setExercises(p=>{const ex=[...p];ex[ei]={...ex[ei],sets:[...ex[ei].sets,blankSet()]};return ex;}); }
  function removeSet(ei,si){ setExercises(p=>{const ex=[...p];const sets=ex[ei].sets.filter((_,i)=>i!==si);ex[ei]={...ex[ei],sets};return ex;}); }

  function saveLog(){
    if(bodyWtInput) saveWt(logDate,bodyWtInput);
    if(dayNum){
      const log={}; exercises.forEach(ex=>{log[ex.name]=ex.sets;});
      saveEntry(logDate,{workoutDay:dayNum,workoutNotes,log,savedAt:new Date().toISOString()});
    }
    refresh(); showToast("Saved ✓");
  }
  function saveWeightOnly(){ if(!bodyWtInput){showToast("Add weight first");return;} saveWt(logDate,bodyWtInput); refresh(); showToast("Weight saved ✓"); }
  function deleteWorkout(dk){ delEntry(dk); setHistDate(null); refresh(); showToast("Deleted"); }
  function generateShare(){ const enc=encodeShare(loadAll()); if(!enc){showToast("Nothing to share yet");return;} setShareUrl(`${window.location.origin}${window.location.pathname}#share=${enc}`); }
  function copyShare(){ navigator.clipboard.writeText(shareUrl).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);}).catch(()=>showToast("Copy failed")); }

  const nav=[{id:"log",icon:"⚡",l:"Log"},{id:"weight",icon:"⚖️",l:"Weight"},{id:"progress",icon:"📈",l:"Progress"},{id:"history",icon:"📅",l:"History"},{id:"share",icon:"🔗",l:"Share"}];

  return(
    <div style={{minHeight:"100vh",background:"radial-gradient(circle at top,#12213D 0%,#0A0A0A 38%,#05060A 100%)",color:"#F5F5F5",fontFamily:"system-ui,-apple-system,sans-serif",paddingBottom:78}}>
      <div style={{padding:"18px 16px 12px"}}>
        <div style={{maxWidth:640,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <Logo size={42}/>
            <div>
              <h1 style={{margin:0,fontSize:24,fontWeight:900,background:"linear-gradient(135deg,#FFFFFF 20%,#BBF7D0 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Shabri</h1>
              <p style={{margin:0,fontSize:10,color:"#60A5FA",fontWeight:700,letterSpacing:"0.12em",textTransform:"uppercase"}}>Daily Training Log</p>
            </div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <div style={{background:"#151515CC",border:"1px solid #27272A",borderRadius:14,padding:"8px 11px",textAlign:"center"}}><p style={{margin:0,fontSize:15,fontWeight:900,color:"#F59E0B"}}>{getStreak()}🔥</p><p style={{margin:0,fontSize:9,color:"#A1A1AA"}}>Streak</p></div>
            <div style={{background:"#151515CC",border:"1px solid #27272A",borderRadius:14,padding:"8px 11px",textAlign:"center"}}><p style={{margin:0,fontSize:15,fontWeight:900,color:"#22C55E"}}>{totalWorkouts}</p><p style={{margin:0,fontSize:9,color:"#A1A1AA"}}>Sessions</p></div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:640,margin:"0 auto",padding:"8px 16px 18px"}}>
        {tab==="log"&&(
          <>
            <div style={{background:"linear-gradient(135deg,#111827,#172554)",border:"1px solid #2563EB55",borderRadius:24,padding:18,marginBottom:16,boxShadow:"0 20px 60px rgba(0,0,0,0.35)"}}>
              <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"flex-start"}}>
                <div>
                  <p style={{margin:"0 0 5px",fontSize:11,color:"#BBF7D0",fontWeight:800,letterSpacing:"0.1em"}}>TODAY</p>
                  <h2 style={{margin:0,fontSize:24,fontWeight:900,color:"#fff"}}>{fmtDate(todayStr()).replace(", 2026","")}</h2>
                  <p style={{margin:"6px 0 0",fontSize:13,color:todayEntry?"#4ADE80":"#D4D4D8"}}>{todayEntry?"Workout logged for today ✓":"Open the app. Log the day. Keep the streak alive."}</p>
                </div>
                <button onClick={()=>{changeDate(todayStr());setTab("log");if(!todayEntry)selectDay(nextDay);}} style={{background:"linear-gradient(135deg,#2563EB,#84CC16)",border:"none",borderRadius:14,padding:"10px 13px",color:"#fff",fontWeight:800,fontSize:12,cursor:"pointer",whiteSpace:"nowrap"}}>{todayEntry?"Edit Today":"Start"}</button>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:16}}>
                <div style={{background:"#02061780",border:"1px solid #27272A",borderRadius:14,padding:11}}><p style={{margin:0,fontSize:9,color:"#A1A1AA"}}>Next Day</p><p style={{margin:"3px 0 0",fontSize:13,fontWeight:900,color:DAY_COLORS[String(nextDay)]}}>D{nextDay}</p></div>
                <div style={{background:"#02061780",border:"1px solid #27272A",borderRadius:14,padding:11}}><p style={{margin:0,fontSize:9,color:"#A1A1AA"}}>Weight</p><p style={{margin:"3px 0 0",fontSize:13,fontWeight:900,color:"#10B981"}}>{latestWt?`${latestWt}kg`:"Add"}</p></div>
                <div style={{background:"#02061780",border:"1px solid #27272A",borderRadius:14,padding:11}}><p style={{margin:0,fontSize:9,color:"#A1A1AA"}}>Focus</p><p style={{margin:"3px 0 0",fontSize:13,fontWeight:900,color:"#FAFAFA"}}>Show up</p></div>
              </div>
            </div>

            <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"flex-end"}}>
              <div style={{flex:1}}><p style={{margin:"0 0 5px",fontSize:10,color:"#A1A1AA",fontWeight:700,letterSpacing:"0.08em"}}>DATE</p><input type="date" value={logDate} max={todayStr()} onChange={e=>changeDate(e.target.value)} style={{width:"100%",boxSizing:"border-box",background:"#151515",border:"1px solid #3F3F46",borderRadius:12,padding:"10px 12px",color:"#FAFAFA",fontSize:14,outline:"none"}}/></div>
              <button onClick={saveLog} style={{background:"linear-gradient(135deg,#22C55E,#84CC16)",border:"none",borderRadius:12,padding:"10px 18px",color:"#fff",fontSize:14,fontWeight:800,cursor:"pointer",whiteSpace:"nowrap"}}>Save</button>
            </div>

            {!dayNum?(
              <>
                <p style={{fontSize:12,color:"#D4D4D8",marginBottom:10}}>Choose today’s training</p>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  {[1,2,3,4,5].map(d=>(
                    <button key={d} onClick={()=>selectDay(d)} style={{background:"#151515",border:`1px solid ${DAY_COLORS[String(d)]}55`,borderRadius:16,padding:"13px",cursor:"pointer",textAlign:"left"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>{DAY_ICONS[String(d)]}</span><span style={{fontSize:11,fontWeight:900,color:DAY_COLORS[String(d)]}}>DAY {d}</span></div>
                      <p style={{margin:0,fontSize:12,color:"#CBD5E1"}}>{WORKOUT_PLAN[d].title}</p>
                    </button>
                  ))}
                  <button onClick={()=>selectDay("rest")} style={{background:"#151515",border:"1px solid #37415170",borderRadius:16,padding:"13px",cursor:"pointer",textAlign:"left"}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>🌊</span><span style={{fontSize:11,fontWeight:900,color:"#D4D4D8"}}>REST</span></div><p style={{margin:0,fontSize:12,color:"#CBD5E1"}}>Active Rest Day</p></button>
                  <button onClick={()=>selectDay("custom")} style={{background:"#151515",border:"1px solid #F9731655",borderRadius:16,padding:"13px",cursor:"pointer",textAlign:"left"}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>✏️</span><span style={{fontSize:11,fontWeight:900,color:"#F97316"}}>CUSTOM</span></div><p style={{margin:0,fontSize:12,color:"#CBD5E1"}}>Free workout</p></button>
                </div>
              </>
            ):(
              <>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,background:"#151515",border:"1px solid #27272A",borderRadius:16,padding:13}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:22}}>{DAY_ICONS[String(dayNum)]}</span><div><p style={{margin:0,fontSize:10,fontWeight:900,color:DAY_COLORS[String(dayNum)]||"#A1A1AA",letterSpacing:"0.08em"}}>{dayNum==="rest"?"REST DAY":dayNum==="custom"?"CUSTOM":`DAY ${dayNum}`}</p><p style={{margin:0,fontSize:14,fontWeight:800,color:"#fff"}}>{dayNum==="rest"?"Active Rest Day":dayNum==="custom"?"Your Workout":WORKOUT_PLAN[dayNum].title}</p></div></div>
                  <button onClick={()=>{setDayNum(null);setExercises([]);setWorkoutNotes("");}} style={{background:"#27272A",border:"none",borderRadius:10,padding:"7px 11px",color:"#D4D4D8",fontSize:12,cursor:"pointer"}}>Change</button>
                </div>
                {dayNum==="rest"?<RestCard/>:(
                  <>
                    <div style={{marginBottom:12}}><p style={{margin:"0 0 5px",fontSize:10,color:"#A1A1AA",fontWeight:700}}>SESSION NOTES</p><textarea value={workoutNotes} onChange={e=>setWorkoutNotes(e.target.value)} placeholder="Energy, pump, PR, pain, mood..." rows={2} style={{width:"100%",boxSizing:"border-box",background:"#151515",border:"1px solid #27272A",borderRadius:12,padding:"10px 12px",color:"#FAFAFA",fontSize:13,resize:"none",outline:"none",fontFamily:"inherit"}}/></div>
                    {exercises.map((ex,ei)=>(
                      <div key={ei} style={{background:"#151515",border:"1px solid #27272A",borderRadius:16,padding:"13px",marginBottom:9}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}><p style={{margin:0,fontSize:13,fontWeight:800,color:"#FAFAFA"}}>{ex.name}</p><button onClick={()=>removeExercise(ei)} style={{background:"transparent",border:"none",color:"#4B5563",fontSize:14,cursor:"pointer",padding:0}}>✕</button></div>
                        <div style={{display:"grid",gridTemplateColumns:"20px 1fr 1fr 1fr 20px",gap:5,marginBottom:5}}>{["#","KG","REPS","NOTES",""] .map((h,i)=><span key={i} style={{fontSize:9,color:"#71717A",fontWeight:800,textAlign:"center"}}>{h}</span>)}</div>
                        {ex.sets.map((set,si)=>(
                          <div key={si} style={{display:"grid",gridTemplateColumns:"20px 1fr 1fr 1fr 20px",gap:5,marginBottom:5,alignItems:"center"}}>
                            <div style={{width:18,height:18,borderRadius:5,background:"#27272A",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:900,color:"#22C55E"}}>{si+1}</div>
                            <input type="number" inputMode="decimal" placeholder="0" value={set.weight} onChange={e=>updateSet(ei,si,"weight",e.target.value)} style={{background:"#27272A",border:"1px solid #3F3F46",borderRadius:8,color:"#FAFAFA",fontSize:13,fontWeight:800,padding:"6px 3px",width:"100%",boxSizing:"border-box",textAlign:"center",outline:"none"}}/>
                            <input type="number" inputMode="numeric" placeholder="0" value={set.reps} onChange={e=>updateSet(ei,si,"reps",e.target.value)} style={{background:"#27272A",border:"1px solid #3F3F46",borderRadius:8,color:"#FAFAFA",fontSize:13,fontWeight:800,padding:"6px 3px",width:"100%",boxSizing:"border-box",textAlign:"center",outline:"none"}}/>
                            <input type="text" placeholder="note" value={set.notes||""} onChange={e=>updateSet(ei,si,"notes",e.target.value)} style={{background:"#27272A",border:"1px solid #3F3F46",borderRadius:8,color:"#D4D4D8",fontSize:11,padding:"6px 5px",width:"100%",boxSizing:"border-box",outline:"none"}}/>
                            <button onClick={()=>removeSet(ei,si)} disabled={ex.sets.length<=1} style={{background:"transparent",border:"none",color:ex.sets.length<=1?"#27272A":"#4B5563",fontSize:13,cursor:ex.sets.length<=1?"default":"pointer",padding:0}}>✕</button>
                          </div>
                        ))}
                        <button onClick={()=>addSet(ei)} style={{background:"transparent",border:"1px dashed #22C55E55",color:"#60A5FA",borderRadius:9,padding:"6px",fontSize:11,fontWeight:800,cursor:"pointer",width:"100%",marginTop:4}}>+ Add Set</button>
                      </div>
                    ))}
                    <div style={{display:"flex",gap:8,marginTop:10}}><input type="text" placeholder="Add exercise" value={addExInput} onChange={e=>setAddExInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addExercise(addExInput)} style={{flex:1,background:"#151515",border:"1px solid #3F3F46",borderRadius:12,padding:"10px 12px",color:"#FAFAFA",fontSize:13,outline:"none"}}/><button onClick={()=>addExercise(addExInput)} style={{background:"#27272A",border:"none",borderRadius:12,padding:"10px 13px",color:"#fff",fontSize:13,cursor:"pointer"}}>Add</button><button onClick={()=>setShowPicker(p=>!p)} style={{background:"#27272A",border:"none",borderRadius:12,padding:"10px 11px",color:"#D4D4D8",fontSize:14,cursor:"pointer"}}>📋</button></div>
                    {showPicker&&<div style={{background:"#151515",border:"1px solid #27272A",borderRadius:14,padding:"10px",marginTop:8,maxHeight:180,overflowY:"auto"}}>{allExercises.filter(e=>!exercises.find(ex=>ex.name===e)).map(ex=><button key={ex} onClick={()=>addExercise(ex)} style={{display:"block",width:"100%",background:"transparent",border:"none",padding:"7px 8px",color:"#D4D4D8",fontSize:13,cursor:"pointer",textAlign:"left",borderRadius:6}}>{ex}</button>)}</div>}
                  </>
                )}
              </>
            )}
          </>
        )}

        {tab==="weight"&&(
          <>
            <div style={{background:"linear-gradient(135deg,#052e16,#0f172a)",border:"1px solid #10B98155",borderRadius:24,padding:18,marginBottom:16}}>
              <p style={{margin:"0 0 5px",fontSize:11,color:"#34D399",fontWeight:900,letterSpacing:"0.1em"}}>WEIGHT CHECK IN</p>
              <h2 style={{margin:0,fontSize:30,fontWeight:900,color:"#fff"}}>{latestWt?`${latestWt} kg`:"Start tracking"}</h2>
              <p style={{margin:"6px 0 0",fontSize:13,color:"#D4D4D8"}}>{wtChange?`Total change: ${parseFloat(wtChange)>0?"+":""}${wtChange} kg`:"Log daily weight to see your trend."}</p>
            </div>
            <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"flex-end"}}>
              <div style={{flex:1}}><p style={{margin:"0 0 5px",fontSize:10,color:"#A1A1AA",fontWeight:700}}>DATE</p><input type="date" value={logDate} max={todayStr()} onChange={e=>changeDate(e.target.value)} style={{width:"100%",boxSizing:"border-box",background:"#151515",border:"1px solid #3F3F46",borderRadius:12,padding:"10px 12px",color:"#FAFAFA",fontSize:14,outline:"none"}}/></div>
              <div style={{flex:1,position:"relative"}}><p style={{margin:"0 0 5px",fontSize:10,color:"#A1A1AA",fontWeight:700}}>WEIGHT</p><input type="number" inputMode="decimal" placeholder="72.5" value={bodyWtInput} onChange={e=>setBodyWtInput(e.target.value)} style={{width:"100%",boxSizing:"border-box",background:"#0F2922",border:"1px solid #10B98155",borderRadius:12,padding:"10px 38px 10px 12px",color:"#FAFAFA",fontSize:17,fontWeight:900,outline:"none"}}/><span style={{position:"absolute",right:12,bottom:12,fontSize:12,color:"#10B981",fontWeight:800}}>kg</span></div>
              <button onClick={saveWeightOnly} style={{background:"#10B981",border:"none",borderRadius:12,padding:"11px 15px",color:"#04130D",fontSize:13,fontWeight:900,cursor:"pointer"}}>Save</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>{[{l:"Current",v:latestWt?`${latestWt} kg`:"—",c:"#10B981"},{l:"Start",v:startWt?`${startWt} kg`:"—",c:"#A1A1AA"},{l:"Change",v:wtChange?(parseFloat(wtChange)>0?`+${wtChange}`:wtChange)+" kg":"—",c:wtChange&&parseFloat(wtChange)<=0?"#10B981":"#F59E0B"}].map(s=><div key={s.l} style={{background:"#151515",border:"1px solid #27272A",borderRadius:14,padding:"13px 10px",textAlign:"center"}}><p style={{margin:0,fontSize:17,fontWeight:900,color:s.c}}>{s.v}</p><p style={{margin:"2px 0 0",fontSize:10,color:"#A1A1AA"}}>{s.l}</p></div>)}</div>
            <div style={{background:"#151515",border:"1px solid #10B98130",borderRadius:16,padding:16,marginBottom:14}}><p style={{margin:"0 0 4px",fontSize:11,color:"#10B981",fontWeight:800}}>7 DAY TREND</p><LineChart points={wtChartPts.slice(-7)} color="#10B981" gradId="wt_7"/></div>
            <p style={{fontSize:11,color:"#A1A1AA",fontWeight:700,marginBottom:8}}>ALL WEIGHT ENTRIES</p>
            {[...allWts].reverse().map((w,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"#151515",border:"1px solid #27272A",borderRadius:10,padding:"10px 14px",marginBottom:6}}><p style={{margin:0,fontSize:13,color:"#D4D4D8"}}>{fmtDate(w.dateKey)}</p><div style={{display:"flex",alignItems:"center",gap:10}}><p style={{margin:0,fontSize:16,fontWeight:900,color:"#10B981"}}>{w.value} <span style={{fontSize:11,color:"#A1A1AA",fontWeight:400}}>kg</span></p><button onClick={()=>{delWt(w.dateKey);refresh();showToast("Removed");}} style={{background:"transparent",border:"none",color:"#374151",fontSize:13,cursor:"pointer",padding:0}}>✕</button></div></div>)}
          </>
        )}

        {tab==="progress"&&(
          <>
            <div style={{marginBottom:14}}><p style={{margin:"0 0 6px",fontSize:10,color:"#A1A1AA",fontWeight:800}}>SELECT EXERCISE</p><select value={selEx} onChange={e=>setSelEx(e.target.value)} style={{width:"100%",background:"#151515",border:"1px solid #3F3F46",borderRadius:12,padding:"11px 12px",color:selEx?"#FAFAFA":"#A1A1AA",fontSize:14,outline:"none"}}><option value="">Choose an exercise</option>{allExercises.map(ex=><option key={ex} value={ex}>{ex}</option>)}</select></div>
            {selEx&&<><div style={{background:"linear-gradient(135deg,#16A34A20,#84CC1620)",border:"1px solid #84CC1640",borderRadius:16,padding:"15px 18px",marginBottom:14,display:"flex",alignItems:"center",gap:14}}><span style={{fontSize:32}}>🏆</span><div><p style={{margin:0,fontSize:10,color:"#A78BFA",fontWeight:900,letterSpacing:"0.08em"}}>BEST LIFT</p><p style={{margin:"2px 0 0",fontSize:26,fontWeight:900,color:"#fff"}}>{pr||"—"} kg</p><p style={{margin:"2px 0 0",fontSize:11,color:"#A1A1AA"}}>{selEx} · {exChartPts.length} sessions</p></div></div><div style={{background:"#151515",border:"1px solid #27272A",borderRadius:16,padding:16,marginBottom:14}}><p style={{margin:"0 0 12px",fontSize:11,color:"#A1A1AA",fontWeight:800}}>MAX WEIGHT OVER TIME</p><LineChart points={exChartPts} color="#22C55E" gradId="ex_only"/></div></>}
            {!selEx&&<div style={{textAlign:"center",padding:"50px 20px",color:"#374151"}}><div style={{fontSize:40,marginBottom:8}}>📈</div><p style={{fontSize:14}}>Pick an exercise to see progress</p></div>}
          </>
        )}

        {tab==="history"&&!histDate&&(
          <>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:18}}>{[{l:"Sessions",v:totalWorkouts,c:"#22C55E"},{l:"Current Wt",v:latestWt?`${latestWt}kg`:"—",c:"#10B981"},{l:"Streak",v:getStreak()+"🔥",c:"#F59E0B"}].map(s=><div key={s.l} style={{background:"#151515",border:"1px solid #27272A",borderRadius:14,padding:"13px 10px",textAlign:"center"}}><p style={{margin:0,fontSize:18,fontWeight:900,color:s.c}}>{s.v}</p><p style={{margin:"2px 0 0",fontSize:10,color:"#A1A1AA"}}>{s.l}</p></div>)}</div>
            <p style={{fontSize:11,color:"#A1A1AA",marginBottom:9}}>Tap a logged day to view</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6}}>{getLast30().map(dk=>{const e=loadEntry(dk); const w=loadWt(dk); const isT=dk===todayStr(); const d=new Date(dk+"T00:00:00"); const color=e?(DAY_COLORS[String(e.workoutDay)]||"#374151"):w?"#10B981":null; return <button key={dk} onClick={()=>(e||w)&&setHistDate(dk)} style={{background:(e||w)?`${color}18`:"#151515",border:isT?"2px solid #22C55E":`1px solid ${(e||w)?color+"50":"#27272A"}`,borderRadius:10,padding:"8px 3px",cursor:(e||w)?"pointer":"default",textAlign:"center"}}><p style={{margin:0,fontSize:9,color:"#71717A"}}>{d.toLocaleDateString("en-US",{month:"short"})}</p><p style={{margin:"1px 0",fontSize:13,fontWeight:900,color:(e||w)?color:"#27272A"}}>{d.getDate()}</p>{w&&<p style={{margin:"2px 0 0",fontSize:8,color:"#10B981",fontWeight:800}}>{w.value}kg</p>}{e&&!w&&<p style={{margin:"2px 0 0",fontSize:8,color,fontWeight:800}}>{e.workoutDay==="rest"?"R":e.workoutDay==="custom"?"C":`D${e.workoutDay}`}</p>}</button>})}</div>
          </>
        )}
        {tab==="history"&&histDate&&<HistDetail dateKey={histDate} onBack={()=>{setHistDate(null);setHistConfirm(false);}} onDelete={()=>{deleteWorkout(histDate);delWt(histDate);refresh();showToast("Deleted");setHistDate(null);}} confirm={histConfirm} setConfirm={setHistConfirm}/>}

        {tab==="share"&&(
          <>
            <div style={{background:"linear-gradient(135deg,#0D1B3E,#1E1040)",border:"1px solid #22C55E30",borderRadius:20,padding:20,marginBottom:18,textAlign:"center"}}><div style={{fontSize:46,marginBottom:8}}>🔗</div><h2 style={{margin:"0 0 6px",fontSize:18,fontWeight:900,color:"#fff"}}>Share with Your Coach</h2><p style={{margin:0,fontSize:13,color:"#D4D4D8",lineHeight:1.6}}>Create a read-only link with workouts, weight trend, and exercise PRs.</p></div>
            <button onClick={generateShare} style={{width:"100%",background:"linear-gradient(135deg,#22C55E,#84CC16)",border:"none",borderRadius:14,padding:"14px",color:"#fff",fontSize:15,fontWeight:800,cursor:"pointer",marginBottom:14}}>Generate Share Link ({allEntries.length} workouts · {allWts.length} weight entries)</button>
            {shareUrl&&<div style={{marginBottom:18}}><p style={{margin:"0 0 7px",fontSize:10,color:"#A1A1AA",fontWeight:800}}>YOUR SHARE LINK</p><div style={{background:"#151515",border:"1px solid #27272A",borderRadius:11,padding:"11px 13px",marginBottom:8,wordBreak:"break-all"}}><p style={{margin:0,fontSize:11,color:"#D4D4D8",fontFamily:"monospace",lineHeight:1.6}}>{shareUrl.slice(0,120)}{shareUrl.length>120?"…":""}</p></div><button onClick={copyShare} style={{width:"100%",background:copied?"#14532D":"#27272A",border:"none",borderRadius:10,padding:"10px",color:copied?"#4ADE80":"#fff",fontSize:13,fontWeight:800,cursor:"pointer"}}>{copied?"✓ Copied!":"Copy Link"}</button></div>}
          </>
        )}
      </div>

      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#0A0A0AEB",backdropFilter:"blur(14px)",borderTop:"1px solid #27272A",display:"flex",zIndex:20}}>
        {nav.map(t=><button key={t.id} onClick={()=>{setTab(t.id);setHistDate(null);}} style={{flex:1,padding:"9px 0",background:"transparent",border:"none",color:tab===t.id?"#60A5FA":"#71717A",cursor:"pointer",fontSize:9,fontWeight:tab===t.id?800:500,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}><span style={{fontSize:18}}>{t.icon}</span>{t.l}</button>)}
      </div>
      {toast&&<div style={{position:"fixed",bottom:84,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#22C55E,#84CC16)",color:"#fff",padding:"10px 22px",borderRadius:100,fontSize:13,fontWeight:800,zIndex:30,whiteSpace:"nowrap",boxShadow:"0 4px 20px rgba(99,102,241,0.5)"}}>{toast}</div>}
    </div>
  );
}

// ─── History / Library Detail View ───────────────────────────────
function HistDetail({dateKey,onBack,onDelete,confirm,setConfirm}){
  const entry=loadEntry(dateKey);
  const wt=loadWt(dateKey);
  if(!entry&&!wt) return null;
  const isRest=entry?.workoutDay==="rest";
  const color=DAY_COLORS[String(entry?.workoutDay)]||"#374151";
  return(
    <>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <button onClick={onBack} style={{background:"#27272A",border:"none",borderRadius:8,padding:"7px 14px",color:"#D4D4D8",fontSize:13,cursor:"pointer"}}>← Back</button>
        {!confirm?<button onClick={()=>setConfirm(true)} style={{background:"transparent",border:"1px solid #7F1D1D",borderRadius:8,padding:"7px 13px",color:"#F87171",fontSize:12,cursor:"pointer"}}>Delete</button>
          :<div style={{display:"flex",gap:7}}>
            <button onClick={()=>setConfirm(false)} style={{background:"#27272A",border:"none",borderRadius:8,padding:"7px 11px",color:"#D4D4D8",fontSize:12,cursor:"pointer"}}>Cancel</button>
            <button onClick={onDelete} style={{background:"#7F1D1D",border:"none",borderRadius:8,padding:"7px 11px",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>Confirm</button>
          </div>}
      </div>

      {/* Date header */}
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
        {entry&&<span style={{fontSize:26}}>{DAY_ICONS[String(entry.workoutDay)]}</span>}
        <div>
          {entry&&<p style={{margin:0,fontSize:10,fontWeight:800,color,letterSpacing:"0.1em"}}>{isRest?"REST DAY":entry.workoutDay==="custom"?"CUSTOM":`DAY ${entry.workoutDay}`}</p>}
          <p style={{margin:"1px 0 0",fontSize:17,fontWeight:700,color:"#fff"}}>{fmtDate(dateKey)}</p>
          {entry&&!isRest&&entry.workoutDay!=="custom"&&<p style={{margin:"1px 0 0",fontSize:11,color:"#A1A1AA"}}>{WORKOUT_PLAN[entry.workoutDay]?.title}</p>}
        </div>
      </div>

      {/* Body weight if logged */}
      {wt&&<div style={{background:"linear-gradient(135deg,#052e16,#0f172a)",border:"1px solid #10B98140",borderRadius:12,padding:"12px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontSize:22}}>⚖️</span>
        <div>
          <p style={{margin:0,fontSize:11,color:"#10B981",fontWeight:700}}>BODY WEIGHT</p>
          <p style={{margin:0,fontSize:22,fontWeight:900,color:"#fff"}}>{wt.value} <span style={{fontSize:13,color:"#A1A1AA",fontWeight:400}}>kg</span></p>
        </div>
      </div>}

      {/* Workout notes */}
      {entry?.workoutNotes&&<div style={{background:"#151515",border:"1px solid #27272A",borderRadius:10,padding:"10px 14px",marginBottom:12}}><p style={{margin:0,fontSize:12,color:"#D4D4D8",fontStyle:"italic"}}>📝 {entry.workoutNotes}</p></div>}

      {!entry?null:isRest?<RestCard/>:Object.entries(entry.log||{}).map(([ex,sets])=>{
        const hasData=sets.some(s=>s.weight||s.reps);
        return(
          <div key={ex} style={{background:"#151515",border:"1px solid #27272A",borderRadius:13,padding:"11px 13px",marginBottom:7}}>
            <p style={{margin:"0 0 7px",fontSize:13,fontWeight:700,color:"#FAFAFA"}}>{ex}</p>
            {hasData?(
              <>
                <div style={{display:"grid",gridTemplateColumns:"20px 1fr 1fr 1fr",gap:5,marginBottom:4}}>
                  {["#","KG","REPS","NOTES"].map((h,i)=><span key={i} style={{fontSize:9,color:"#71717A",fontWeight:700,textAlign:"center"}}>{h}</span>)}
                </div>
                {sets.map((s,i)=>(s.weight||s.reps)&&(
                  <div key={i} style={{display:"grid",gridTemplateColumns:"20px 1fr 1fr 1fr",gap:5,marginBottom:4,alignItems:"center"}}>
                    <div style={{width:18,height:18,borderRadius:4,background:"#27272A",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color}}>{i+1}</div>
                    <div style={{background:"#27272A",borderRadius:6,padding:"3px 6px",textAlign:"center",fontSize:13,fontWeight:700,color:"#FAFAFA"}}>{s.weight||"—"}</div>
                    <div style={{background:"#27272A",borderRadius:6,padding:"3px 6px",textAlign:"center",fontSize:13,fontWeight:700,color:"#FAFAFA"}}>{s.reps||"—"}</div>
                    <div style={{background:"#27272A",borderRadius:6,padding:"3px 6px",textAlign:"center",fontSize:11,color:"#A1A1AA",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.notes||"—"}</div>
                  </div>
                ))}
              </>
            ):<p style={{margin:0,fontSize:12,color:"#374151"}}>Not logged</p>}
          </div>
        );
      })}
    </>
  );
}

function RestCard(){
  return(
    <div style={{background:"#151515",border:"1px solid #27272A",borderRadius:16,padding:22,textAlign:"center"}}>
      <div style={{fontSize:42,marginBottom:8}}>🌊</div>
      <h3 style={{color:"#60A5FA",margin:"0 0 7px",fontSize:17}}>Active Rest Day</h3>
      <p style={{color:"#A1A1AA",margin:0,lineHeight:1.7,fontSize:13}}>No heavy resistance training.<br/>Light cardio 20–30 min.<br/>Keep protein the same. Stretch & recover.</p>
    </div>
  );
}