import React, { useEffect, useMemo, useRef, useState } from 'react';
import './IntelligenceSuite.css';

const STORE = 'scrollforge.intelligence.v1';
const starterPresets = [
  { id:'web-starter', name:'Web App Starter', language:'html', code:'<!doctype html>\n<html><body><h1>Hello ScrollForge</h1></body></html>' },
  { id:'python-analysis', name:'Python Analysis', language:'python', code:'values = [4, 8, 15, 16, 23, 42]\nprint("count:", len(values))\nprint("average:", sum(values) / len(values))' },
  { id:'algorithm-lab', name:'Algorithm Lab', language:'javascript', code:'const values = [4, 8, 15, 16, 23, 42];\nconsole.log(values.reduce((a, b) => a + b, 0));' }
];
function loadData() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function saveData(data) { localStorage.setItem(STORE, JSON.stringify(data)); }
function Panel({ title, subtitle, children, action }) {
  return <section className="sf-panel"><div className="sf-panel-head"><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</div>{children}</section>;
}
export default function IntelligenceSuite({ code, setCode, onOpenEditor }) {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(() => ({ presets: starterPresets, events: [], observations: [], ...(loadData()) }));
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0,10));
  const [cameraState, setCameraState] = useState('Camera is off');
  const [cameraError, setCameraError] = useState('');
  const [algorithmInput, setAlgorithmInput] = useState('4, 8, 15, 16, 23, 42');
  const [algorithmOutput, setAlgorithmOutput] = useState(null);
  const [patternText, setPatternText] = useState('12, 14, 13, 17, 18, 21');
  const [patternOutput, setPatternOutput] = useState(null);
  const [presetName, setPresetName] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  useEffect(() => { saveData(data); }, [data]);
  useEffect(() => () => stopCamera(), []);
  const upcoming = useMemo(() => [...data.events].sort((a,b)=>a.date.localeCompare(b.date)), [data.events]);
  const nav = [
    ['overview','◈','Overview'],['presets','▦','Presets'],['calendar','▣','Calendar'],
    ['camera','◎','Camera View'],['algorithms','ƒ','Algorithm Lab'],['patterns','⌁','Pattern Intelligence']
  ];
  function addEvent(e) {
    e.preventDefault(); if (!eventTitle.trim()) return;
    setData(d=>({...d,events:[...d.events,{id:crypto.randomUUID(),title:eventTitle.trim(),date:eventDate}]})); setEventTitle('');
  }
  function addPreset(e) {
    e.preventDefault(); if (!presetName.trim()) return;
    setData(d=>({...d,presets:[...d.presets,{id:crypto.randomUUID(),name:presetName.trim(),language:'python',code}]})); setPresetName('');
  }
  function stopCamera() {
    if (streamRef.current) streamRef.current.getTracks().forEach(t=>t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraState('Camera is off');
  }
  async function startCamera() {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('Camera access requires HTTPS or localhost and a supported browser.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraState('Live camera connected');
    } catch (e) { setCameraError(e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow access in browser settings to continue.' : e.message); }
  }
  function captureObservation() {
    const video = videoRef.current; if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas'); canvas.width=video.videoWidth; canvas.height=video.videoHeight;
    canvas.getContext('2d').drawImage(video,0,0);
    const image = canvas.toDataURL('image/jpeg',0.72);
    setData(d=>({...d,observations:[{id:crypto.randomUUID(),createdAt:new Date().toISOString(),image,label:'Camera snapshot'},...d.observations].slice(0,12)}));
  }
  function runAnalysis() {
    const nums = algorithmInput.split(/[\s,;]+/).filter(Boolean).map(Number);
    if (!nums.length || nums.some(n=>!Number.isFinite(n))) { setAlgorithmOutput({error:'Enter a comma-separated list of numbers.'}); return; }
    const sorted=[...nums].sort((a,b)=>a-b), sum=nums.reduce((a,b)=>a+b,0);
    setAlgorithmOutput({count:nums.length,sum,mean:sum/nums.length,min:sorted[0],max:sorted.at(-1),median:sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2});
  }
  function detectPattern() {
    const nums=patternText.split(/[\s,;]+/).filter(Boolean).map(Number);
    if(nums.length<2 || nums.some(n=>!Number.isFinite(n))){setPatternOutput({error:'Enter at least two valid numbers.'});return;}
    const deltas=nums.slice(1).map((n,i)=>+(n-nums[i]).toFixed(4));
    const increasing=deltas.every(n=>n>0), decreasing=deltas.every(n=>n<0), stable=deltas.every(n=>n===0);
    const avg=deltas.reduce((a,b)=>a+b,0)/deltas.length;
    setPatternOutput({deltas,trend:increasing?'Increasing':decreasing?'Decreasing':stable?'Stable':'Mixed / fluctuating',averageChange:+avg.toFixed(3),range:+(Math.max(...nums)-Math.min(...nums)).toFixed(3)});
    setData(d=>({...d,observations:[{id:crypto.randomUUID(),createdAt:new Date().toISOString(),label:'Numeric pattern analysis',summary:'Trend: '+(increasing?'Increasing':decreasing?'Decreasing':stable?'Stable':'Mixed')+', average change '+avg.toFixed(3)} ,...d.observations].slice(0,12)}));
  }
  const today = new Date().toISOString().slice(0,10);
  return <div className="sf-intelligence">
    <aside className="sf-side"><div className="sf-brand"><span>SF</span><div><b>SCROLLFORGE</b><small>INTELLIGENCE SUITE</small></div></div>
      <div className="sf-side-label">WORKSPACE</div>{nav.map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><i>{icon}</i>{label}</button>)}
      <div className="sf-side-foot">LOCAL-FIRST WORKSPACE<br/><span>Data stays in this browser</span></div>
    </aside>
    <main className="sf-main"><header className="sf-top"><div><span className="sf-eyebrow">SCROLLFORGE IDE / INTELLIGENCE</span><h1>{nav.find(n=>n[0]===tab)?.[2]}</h1></div><div className="sf-head-actions"><button className="sf-editor-link" onClick={onOpenEditor}>Open Code Editor ↗</button><span className="sf-status"><i/> Workspace ready</span></div></header>
    {tab==='overview' && <><div className="sf-hero"><div><span className="sf-eyebrow">CONNECTED DEVELOPMENT TOOLS</span><h2>Turn observations into<br/><em>working applications.</em></h2><p>Presets, schedules, visual input and analysis tools connected in one workspace.</p><button onClick={()=>setTab('presets')}>Explore presets <b>→</b></button></div><div className="sf-orbit"><div className="orbit-core">SF</div><span>PRESETS</span><span>VISION</span><span>DATA</span><span>MEMORY</span></div></div>
      <div className="sf-metrics"><div><small>SAVED PRESETS</small><b>{data.presets.length}</b></div><div><small>CALENDAR EVENTS</small><b>{data.events.length}</b></div><div><small>OBSERVATIONS</small><b>{data.observations.length}</b></div><div><small>ENGINE STATUS</small><b className="green">Ready</b></div></div>
      <div className="sf-grid"><Panel title="Quick launch" subtitle="Open an intelligence module">{nav.slice(1).map(([id,icon,label])=><button className="sf-launch" key={id} onClick={()=>setTab(id)}><span>{icon}</span>{label}<b>↗</b></button>)}</Panel><Panel title="Recent observations" subtitle="Latest saved analysis and captures">{data.observations.slice(0,4).map(o=><div className="sf-observation" key={o.id}><span>◉</span><div><b>{o.label}</b><small>{new Date(o.createdAt).toLocaleString()}</small></div></div>)}{!data.observations.length&&<p className="sf-empty">No observations yet. Run an analysis or capture a camera frame.</p>}</Panel></div></>}
    {tab==='presets' && <Panel title="Preset Studio" subtitle="Save reusable code starters and load them into the editor"><form className="sf-inline-form" onSubmit={addPreset}><input value={presetName} onChange={e=>setPresetName(e.target.value)} placeholder="Name this preset"/><button className="sf-primary">Save current editor code</button></form><div className="sf-card-grid">{data.presets.map(p=><article className="sf-card" key={p.id}><span className="sf-tag">{p.language}</span><h3>{p.name}</h3><pre>{p.code.slice(0,180)}</pre><div className="sf-card-actions"><button onClick={()=>{setCode(p.code);setTab('overview');}}>Load into editor</button><button className="sf-quiet" onClick={()=>setData(d=>({...d,presets:d.presets.filter(x=>x.id!==p.id)}))}>Delete</button></div></article>)}</div></Panel>}
    {tab==='calendar' && <Panel title="Project Calendar" subtitle="Track milestones and dates in this browser"><form className="sf-inline-form" onSubmit={addEvent}><input value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="Event or project milestone"/><input type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)}/><button className="sf-primary">Add event</button></form><div className="sf-event-list">{upcoming.map(ev=><div className="sf-event" key={ev.id}><div className="sf-date"><b>{new Date(ev.date+'T12:00:00').getDate()}</b><small>{new Date(ev.date+'T12:00:00').toLocaleString(undefined,{month:'short'})}</small></div><div><b>{ev.title}</b><small>{ev.date}{ev.date<today?' · Past event':''}</small></div><button className="sf-quiet" onClick={()=>setData(d=>({...d,events:d.events.filter(x=>x.id!==ev.id)}))}>Remove</button></div>)}{!upcoming.length&&<p className="sf-empty">Your project calendar is clear. Add a milestone above.</p>}</div></Panel>}
    {tab==='camera' && <Panel title="Camera & Vision" subtitle="Camera input is opt-in; frames are saved only when you capture them"><div className="sf-camera"><video ref={videoRef} autoPlay muted playsInline/><div className="sf-camera-overlay">{cameraState}</div></div><div className="sf-actions"><button className="sf-primary" onClick={startCamera}>Enable camera</button><button onClick={captureObservation} disabled={!streamRef.current}>Capture observation</button><button className="sf-quiet" onClick={stopCamera}>Stop camera</button></div>{cameraError&&<p className="sf-error">{cameraError}</p>}<div className="sf-card-grid">{data.observations.filter(o=>o.image).map(o=><article className="sf-card" key={o.id}><img className="sf-snapshot" src={o.image} alt="Saved camera observation"/><small>{new Date(o.createdAt).toLocaleString()}</small></article>)}</div></Panel>}
    {tab==='algorithms' && <Panel title="Algorithm Laboratory" subtitle="Run deterministic numeric analysis on sample data"><label className="sf-label">INPUT DATA</label><textarea className="sf-textarea" value={algorithmInput} onChange={e=>setAlgorithmInput(e.target.value)}/><button className="sf-primary" onClick={runAnalysis}>Analyze dataset</button>{algorithmOutput&&<div className="sf-result">{algorithmOutput.error?<p className="sf-error">{algorithmOutput.error}</p>:Object.entries(algorithmOutput).map(([k,v])=><div key={k}><small>{k.toUpperCase()}</small><b>{typeof v==='number'?Number(v.toFixed(4)):v}</b></div>)}</div>}</Panel>}
    {tab==='patterns' && <Panel title="Pattern Intelligence" subtitle="Compare sequential values and detect directional changes"><label className="sf-label">OBSERVATION SERIES</label><textarea className="sf-textarea" value={patternText} onChange={e=>setPatternText(e.target.value)}/><button className="sf-primary" onClick={detectPattern}>Detect patterns</button>{patternOutput&&<div className="sf-pattern-result">{patternOutput.error?<p className="sf-error">{patternOutput.error}</p>:<><div><small>DETECTED TREND</small><b>{patternOutput.trend}</b></div><div><small>AVERAGE CHANGE</small><b>{patternOutput.averageChange}</b></div><div><small>OBSERVED RANGE</small><b>{patternOutput.range}</b></div><div><small>STEP CHANGES</small><b>{patternOutput.deltas.join('  ·  ')}</b></div></>}</div>}<p className="sf-note">Pattern results describe the supplied values; they are not predictions or proof of causation.</p></Panel>}
    </main>
  </div>;
}
