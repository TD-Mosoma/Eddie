import { useEffect, useState } from "react";
import { Activity, ArrowRight, Bell, Check, Circle, FolderKanban, LayoutDashboard, ListTodo, Menu, MessageCircle, Moon, Plus, Search, Settings, Sparkles, Sun, X } from "lucide-react";

const starter = [
  { id: "1", title: "Review project requirements", project: "Eddie MVP", due: "Today", priority: "High", done: false },
  { id: "2", title: "Prepare sample meeting notes", project: "Eddie MVP", due: "Tomorrow", priority: "Medium", done: false },
  { id: "3", title: "Sketch the dashboard layout", project: "Product design", due: "Yesterday", priority: "Low", done: true }
];
const links = [{label:"Overview",icon:LayoutDashboard},{label:"Assistant",icon:MessageCircle},{label:"My tasks",icon:ListTodo},{label:"Projects",icon:FolderKanban}];

function Orb({small=false}) {
  return <div className={"orb-wrap " + (small ? "orb-small" : "")} aria-label="Eddie assistant orb"><div className="orb-halo"/><div className="orb-core"><span/></div></div>;
}
function TaskRow({task,onToggle}) {
  return <div className={"task-row " + (task.done ? "task-done" : "")}>
    <button className="task-check" onClick={()=>onToggle(task.id)} aria-label={task.done ? "Mark incomplete" : "Complete task"}>{task.done ? <Check size={14}/> : <Circle size={17}/>}</button>
    <div className="task-main"><strong>{task.title}</strong><span>{task.project}</span></div>
    <span className={"priority priority-" + task.priority.toLowerCase()}>{task.priority}</span><span className="task-due">{task.due}</span>
  </div>;
}
export default function App() {
  const [tasks,setTasks] = useState(()=>{try{return JSON.parse(localStorage.getItem("eddie.tasks")) || starter;}catch{return starter;}});
  const [active,setActive] = useState("Overview");
  const [dark,setDark] = useState(true);
  const [query,setQuery] = useState("");
  const [newTask,setNewTask] = useState("");
  const [showForm,setShowForm] = useState(false);
  const [mobileOpen,setMobileOpen] = useState(false);
  useEffect(()=>{localStorage.setItem("eddie.tasks",JSON.stringify(tasks));},[tasks]);
  const openTasks = tasks.filter(t=>!t.done);
  const completed = tasks.length-openTasks.length;
  const filtered = tasks.filter(t=>t.title.toLowerCase().includes(query.toLowerCase()));
  function toggleTask(id){setTasks(current=>current.map(t=>t.id===id?{...t,done:!t.done}:t));}
  function addTask(e){
    e.preventDefault(); if(!newTask.trim()) return;
    setTasks(current=>[{id:crypto.randomUUID(),title:newTask.trim(),project:"Personal",due:"No date",priority:"Medium",done:false},...current]);
    setNewTask("");setShowForm(false);
  }
  return <div className={"app-shell " + (dark ? "theme-dark" : "theme-light")}>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <aside className={"sidebar " + (mobileOpen ? "sidebar-open" : "")}>
      <div className="brand-row"><div className="brand-mark"><Sparkles size={19}/></div><span className="brand-name">eddie<span>.</span></span><button className="icon-button mobile-close" onClick={()=>setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list" aria-label="Main navigation">{links.map(({label,icon:Icon})=><button key={label} className={"nav-item " + (active===label?"nav-active":"")} onClick={()=>{setActive(label);setMobileOpen(false);}}><Icon size={18}/><span>{label}</span>{label==="My tasks"&&<span className="nav-count">{openTasks.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><Sparkles size={16}/><p>Your thoughts, organised.</p><span>One step at a time.</span></div><button className="nav-item"><Settings size={18}/><span>Settings</span></button><div className="profile-row"><div className="avatar">TM</div><div><strong>Your workspace</strong><span>Personal account</span></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{active}</strong></div><div className="top-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tasks..." aria-label="Search tasks"/></label><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><button className="icon-button" onClick={()=>setDark(v=>!v)} aria-label="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="status-dot"/> YOUR PERSONAL WORKSPACE</div><h1>{active==="Overview"?"Your day, in focus.":active}</h1><p className="page-subtitle">A little clarity can change the whole day.</p></div><div className="date-chip"><Activity size={15}/> Your productivity space</div></div>
        {active==="Overview"&&<>
          <section className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> MEET YOUR ASSISTANT</div><h2>What’s on your mind<span>?</span></h2><p>I’m Eddie. Bring me your notes, plans, or half-formed thoughts. We’ll make sense of them together.</p><button className="primary-button" onClick={()=>setActive("Assistant")}>Talk to Eddie <ArrowRight size={16}/></button></div><Orb/></section>
          <section className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Open tasks</span><ListTodo size={17}/></div><strong>{String(openTasks.length).padStart(2,"0")}</strong><small>Things still in motion</small></div><div className="stat-card"><div className="stat-top"><span>Completed</span><Check size={17}/></div><strong>{String(completed).padStart(2,"0")}</strong><small>Small wins add up</small></div><div className="stat-card"><div className="stat-top"><span>Active projects</span><FolderKanban size={17}/></div><strong>02</strong><small>Keep your focus clear</small></div></section>
          <section className="content-grid"><div className="panel"><div className="panel-heading"><div><span className="section-eyebrow">YOUR PRIORITIES</span><h3>Tasks to focus on</h3></div><button className="text-button" onClick={()=>setActive("My tasks")}>View all <ArrowRight size={14}/></button></div><div className="task-list">{tasks.slice(0,4).map(t=><TaskRow key={t.id} task={t} onToggle={toggleTask}/>)}</div><button className="add-task-link" onClick={()=>setShowForm(true)}><Plus size={16}/> Add a task</button></div>
          <div className="panel"><div className="panel-heading"><div><span className="section-eyebrow">A MOMENT OF CLARITY</span><h3>Your daily briefing</h3></div><Sparkles size={18}/></div><div className="briefing-date">A FRESH START</div><p className="briefing-copy">You have <strong>{openTasks.length} open {openTasks.length===1?"task":"tasks"}</strong> on your list. Pick one meaningful thing and give it your attention.</p><div className="briefing-progress"><div><span>Progress</span><strong>{tasks.length?Math.round(completed/tasks.length*100):0}%</strong></div><div className="progress-track"><span style={{width:(tasks.length?completed/tasks.length*100:0)+"%"}}/></div></div><div className="gentle-note">✦ You don’t have to do everything at once.</div></div></section>
        </>}
        {active==="My tasks"&&<section className="panel full-panel"><div className="panel-heading"><div><span className="section-eyebrow">STAY ON TOP OF IT</span><h3>All tasks · {tasks.length}</h3></div><button className="primary-button compact" onClick={()=>setShowForm(true)}><Plus size={16}/> New task</button></div><div className="task-list">{filtered.map(t=><TaskRow key={t.id} task={t} onToggle={toggleTask}/>)}{filtered.length===0&&<p className="empty-state">No matching tasks.</p>}</div></section>}
        {active==="Assistant"&&<section className="assistant-placeholder panel"><Orb small/><span className="section-eyebrow">EDDIE IS HERE</span><h2>Let’s think it through.</h2><p>The conversation space is taking shape. Notes analysis and AI-powered actions will be connected in the next stage.</p><div className="suggestion-chips"><span>Help me plan my day</span><span>Organise my thoughts</span><span>What should I focus on?</span></div></section>}
        {active==="Projects"&&<section className="panel full-panel project-placeholder"><FolderKanban size={25}/><h3>Projects are coming into focus.</h3><p>Project creation and task grouping will be added in the next build stage.</p></section>}
      </div>
    </main>
    {showForm&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="task-modal" onSubmit={addTask}><div className="modal-heading"><div><span className="section-eyebrow">A NEW ACTION</span><h3>Create a task</h3></div><button type="button" className="icon-button" onClick={()=>setShowForm(false)} aria-label="Close"><X size={18}/></button></div><label htmlFor="task-title">What needs to get done?</label><input id="task-title" autoFocus value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="Give your task a clear name..."/><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={16}/> Create task</button></div></form></div>}
  </div>;
}