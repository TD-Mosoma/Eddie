import { useEffect, useState } from "react";
import { Activity, AlertCircle, ArrowRight, Bell, Check, Circle, FileText, FolderKanban, LayoutDashboard, ListTodo, Menu, MessageCircle, Moon, Plus, Search, Settings, Sparkles, Sun, X, WandSparkles, Save, Clock3 } from "lucide-react";

const starter = [
  { id: "1", title: "Review project requirements", project: "Eddie MVP", due: "Today", priority: "High", done: false },
  { id: "2", title: "Prepare sample meeting notes", project: "Eddie MVP", due: "Tomorrow", priority: "Medium", done: false },
  { id: "3", title: "Sketch the dashboard layout", project: "Product design", due: "Yesterday", priority: "Low", done: true }
];
const sampleNotes = [
  { title: "Team meeting", text: "Eddie MVP team meeting\nDate: 18 December 2026\n- Sarah will finish the onboarding wireframes by 22 December.\n- Kabelo to review the API contract by 21 December.\n- We need to decide on the AI provider at the next meeting. No owner assigned yet.\n- The dashboard should show open tasks and upcoming deadlines." },
  { title: "Messy brainstorming", text: "Ideas for launch... maybe get the landing page sorted soon. Need someone to check the copy. I can ask Lerato? We should test the signup flow before launch but no date yet. Also think about a short demo video. Follow up with the team about the logo. Not sure who owns that." },
  { title: "Multi-project plan", text: "Project Eddie: Thabo to finish task filters by 5 January. I will write the README this week.\nPortfolio refresh: update project screenshots, owner not decided, aim for end of January.\nHackathon prep: book a planning session with the team next Friday. Naledi will prepare the problem statement before then." }
];
const links = [{label:"Overview",icon:LayoutDashboard},{label:"Assistant",icon:MessageCircle},{label:"My tasks",icon:ListTodo},{label:"Projects",icon:FolderKanban},{label:"Notes",icon:FileText},{label:"Settings",icon:Settings}];

function Orb({small=false}) {
  return <div className={"orb-wrap " + (small ? "orb-small" : "")} aria-label="Eddie assistant orb"><div className="orb-halo"/><div className="orb-core"><span/></div></div>;
}
function TaskRow({task,onToggle}) {
  return <div className={"task-row " + (task.done ? "task-done" : "")}>
    <button className="task-check" onClick={()=>onToggle(task.id)} aria-label={task.done ? "Mark incomplete" : "Complete task"}>{task.done ? <Check size={14}/> : <Circle size={17}/>}</button>
    <div className="task-main"><strong>{task.title}</strong><span>{task.project}{task.owner ? " · " + task.owner : ""}</span></div>
    <span className={"priority priority-" + (task.priority || "Medium").toLowerCase()}>{task.priority || "Medium"}</span><span className="task-due">{task.due || "No date"}</span>
  </div>;
}
export default function App() {
  const [tasks,setTasks] = useState(()=>{try{return JSON.parse(localStorage.getItem("eddie.tasks")) || starter;}catch{return starter;}});
  const [notes,setNotes] = useState(()=>{try{return JSON.parse(localStorage.getItem("eddie.notes")) || [];}catch{return [];}});
  const [active,setActive] = useState("Overview");
  const [dark,setDark] = useState(()=>localStorage.getItem("eddie.theme")!=="light");
  const [projects,setProjects] = useState(()=>{try{return JSON.parse(localStorage.getItem("eddie.projects")) || [{id:"eddie",name:"Eddie MVP",description:"Build and prepare the Eddie assessment project.",status:"Active"}];}catch{return [];}});
  const [newProject,setNewProject] = useState("");
  const [chatInput,setChatInput] = useState("");
  const [chatMessages,setChatMessages] = useState(()=>{try{return JSON.parse(localStorage.getItem("eddie.chat")) || [{role:"assistant",text:"Hello, I’m Eddie. I can help you think through priorities, plan your day, and make sense of your tasks. What would you like to work on?"}];}catch{return [];}});
  const [chatBusy,setChatBusy] = useState(false);
  const [chatError,setChatError] = useState("");
  const [taskFilter,setTaskFilter] = useState("All");
  const [query,setQuery] = useState("");
  const [newTask,setNewTask] = useState("");
  const [showForm,setShowForm] = useState(false);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [noteText,setNoteText] = useState("");
  const [analysis,setAnalysis] = useState(null);
  const [analysisMode,setAnalysisMode] = useState("");
  const [analysing,setAnalysing] = useState(false);
  const [noteError,setNoteError] = useState("");
  const [savedNoteId,setSavedNoteId] = useState(null);
  const [selectedSamples,setSelectedSamples] = useState("");
  useEffect(()=>{localStorage.setItem("eddie.tasks",JSON.stringify(tasks));},[tasks]);
  useEffect(()=>{localStorage.setItem("eddie.notes",JSON.stringify(notes));},[notes]);
  useEffect(()=>{localStorage.setItem("eddie.projects",JSON.stringify(projects));},[projects]);
  useEffect(()=>{localStorage.setItem("eddie.chat",JSON.stringify(chatMessages.slice(-40)));},[chatMessages]);
  useEffect(()=>{localStorage.setItem("eddie.theme",dark?"dark":"light");},[dark]);
  const openTasks = tasks.filter(t=>!t.done);
  const completed = tasks.length-openTasks.length;
  const filtered = tasks.filter(t=>t.title.toLowerCase().includes(query.toLowerCase()) && (taskFilter==="All" || (taskFilter==="Open"&&!t.done) || (taskFilter==="Completed"&&t.done)));
  function toggleTask(id){setTasks(current=>current.map(t=>t.id===id?{...t,done:!t.done}:t));}
  function addTask(e){
    e.preventDefault(); if(!newTask.trim()) return;
    setTasks(current=>[{id:crypto.randomUUID(),title:newTask.trim(),project:"Personal",due:"No date",priority:"Medium",done:false},...current]);
    setNewTask("");setShowForm(false);
  }
  function addProject(e){
    e.preventDefault();
    if(!newProject.trim()) return;
    setProjects(current=>[{id:crypto.randomUUID(),name:newProject.trim(),description:"",status:"Active"},...current]);
    setNewProject("");
  }
  async function sendChat(e){
    e.preventDefault();
    const message=chatInput.trim();
    if(!message || chatBusy) return;
    setChatInput("");setChatError("");
    setChatMessages(current=>[...current,{role:"user",text:message}]);
    setChatBusy(true);
    try{
      const base=(import.meta.env.VITE_API_BASE_URL || "http://localhost:3001").replace(/\/$/,"");
      const context=tasks.slice(0,20).map(t=>"- "+t.title+" ("+(t.done?"completed":"open")+", "+(t.due||"no due date")+")").join("\n");
      const response=await fetch(base+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,context})});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || "Eddie couldn't respond.");
      setChatMessages(current=>[...current,{role:"assistant",text:payload.reply,mode:payload.mode}]);
    }catch(error){setChatError(error.message || "Check that the Eddie API is running.");}
    finally{setChatBusy(false);}
  }
  function loadSample(index){
    const sample=sampleNotes[index]; setNoteText(sample.text); setSelectedSamples(String(index)); setAnalysis(null); setNoteError(""); setSavedNoteId(null);
  }
  async function analyseNote(e){
    e.preventDefault(); if(!noteText.trim()) return;
    setAnalysing(true);setNoteError("");setAnalysis(null);setSavedNoteId(null);
    try{
      const base=(import.meta.env.VITE_API_BASE_URL || "http://localhost:3001").replace(/\/$/,"");
      const response=await fetch(base+"/api/notes/analyse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({noteText:noteText.trim()})});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || "Eddie could not analyse these notes. Please try again.");
      const result=payload.analysis;
      if(!result || typeof result.summary!=="string" || !Array.isArray(result.actionItems)) throw new Error("The analysis response was incomplete. Please try again.");
      const noteId=crypto.randomUUID();
      setAnalysis({...result,actionItems:result.actionItems.map((item,index)=>({...item,id:item.id || noteId+"-"+index,selected:false}))});
      setAnalysisMode(payload.mode || "AI");
      setSavedNoteId(noteId);
      setNotes(current=>[{id:noteId,title:noteText.trim().split("\n")[0].slice(0,64) || "Untitled note",originalText:noteText.trim(),summary:result.summary,createdAt:new Date().toISOString()},...current].slice(0,20));
    }catch(error){setNoteError(error.message || "Something went wrong. Check that the Eddie API is running.");}
    finally{setAnalysing(false);}
  }
  function updateAction(id,field,value){
    setAnalysis(current=>({...current,actionItems:current.actionItems.map(item=>item.id===id?{...item,[field]:value}:item)}));
  }
  function saveApprovedTasks(){
    const approved=(analysis?.actionItems || []).filter(item=>item.selected && typeof item.title==="string" && item.title.trim());
    if(!approved.length) return;
    const additions=approved.filter(item=>!tasks.some(task=>task.title.trim().toLowerCase()===item.title.trim().toLowerCase())).map(item=>({
      id:crypto.randomUUID(),title:item.title.trim(),description:item.description || "",project:"From notes",
      due:item.dueDate || "No date",dueDate:item.dueDate || null,owner:item.owner || null,
      priority:["Low","Medium","High"].includes(item.priority)?item.priority:"Medium",done:false,sourceNoteId:savedNoteId
    }));
    setTasks(current=>[...additions,...current]);
    setAnalysis(current=>({...current,actionItems:current.actionItems.map(item=>({...item,selected:false}))}));
    setNoteError(additions.length ? additions.length+" approved task(s) added to My tasks." : "Those tasks already exist in your task list.");
  }
  return <div className={"app-shell " + (dark ? "theme-dark" : "theme-light")}>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <aside className={"sidebar " + (mobileOpen ? "sidebar-open" : "")}>
      <div className="brand-row"><div className="brand-mark"><Sparkles size={19}/></div><span className="brand-name">eddie<span>.</span></span><button className="icon-button mobile-close" onClick={()=>setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list" aria-label="Main navigation">{links.map(({label,icon:Icon})=><button key={label} className={"nav-item " + (active===label?"nav-active":"")} onClick={()=>{setActive(label);setMobileOpen(false);}}><Icon size={18}/><span>{label}</span>{label==="My tasks"&&<span className="nav-count">{openTasks.length}</span>}{label==="Notes"&&notes.length>0&&<span className="nav-count">{notes.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><Sparkles size={16}/><p>Your thoughts, organised.</p><span>One step at a time.</span></div><button className={"nav-item "+(active==="Settings"?"nav-active":"")} onClick={()=>setActive("Settings")}><Settings size={18}/><span>Settings</span></button><div className="profile-row"><div className="avatar">TM</div><div><strong>Your workspace</strong><span>Personal account</span></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{active}</strong></div><div className="top-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tasks..." aria-label="Search tasks"/></label><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><button className="icon-button" onClick={()=>setDark(v=>!v)} aria-label="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="status-dot"/> YOUR PERSONAL WORKSPACE</div><h1>{active==="Overview"?"Your day, in focus.":active}</h1><p className="page-subtitle">A little clarity can change the whole day.</p></div><div className="date-chip"><Activity size={15}/> Your productivity space</div></div>
        {active==="Overview"&&<>
          <section className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> MEET YOUR ASSISTANT</div><h2>What’s on your mind<span>?</span></h2><p>I’m Eddie. Bring me your notes, plans, or half-formed thoughts. We’ll make sense of them together.</p><button className="primary-button" onClick={()=>setActive("Assistant")}>Talk to Eddie <ArrowRight size={16}/></button></div><Orb/></section>
          <section className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Open tasks</span><ListTodo size={17}/></div><strong>{String(openTasks.length).padStart(2,"0")}</strong><small>Things still in motion</small></div><div className="stat-card"><div className="stat-top"><span>Completed</span><Check size={17}/></div><strong>{String(completed).padStart(2,"0")}</strong><small>Small wins add up</small></div><div className="stat-card"><div className="stat-top"><span>Saved notes</span><FileText size={17}/></div><strong>{String(notes.length).padStart(2,"0")}</strong><small>Ideas kept in one place</small></div></section>
          <section className="content-grid"><div className="panel"><div className="panel-heading"><div><span className="section-eyebrow">YOUR PRIORITIES</span><h3>Tasks to focus on</h3></div><button className="text-button" onClick={()=>setActive("My tasks")}>View all <ArrowRight size={14}/></button></div><div className="task-list">{tasks.slice(0,4).map(t=><TaskRow key={t.id} task={t} onToggle={toggleTask}/>)}</div><button className="add-task-link" onClick={()=>setShowForm(true)}><Plus size={16}/> Add a task</button></div>
          <div className="panel"><div className="panel-heading"><div><span className="section-eyebrow">A MOMENT OF CLARITY</span><h3>Your daily briefing</h3></div><Sparkles size={18}/></div><div className="briefing-date">A FRESH START</div><p className="briefing-copy">You have <strong>{openTasks.length} open {openTasks.length===1?"task":"tasks"}</strong> on your list. Pick one meaningful thing and give it your attention.</p><div className="briefing-progress"><div><span>Progress</span><strong>{tasks.length?Math.round(completed/tasks.length*100):0}%</strong></div><div className="progress-track"><span style={{width:(tasks.length?completed/tasks.length*100:0)+"%"}}/></div></div><div className="gentle-note">✦ You don’t have to do everything at once.</div></div></section>
        </>}
        {active==="My tasks"&&<section className="panel full-panel"><div className="panel-heading"><div><span className="section-eyebrow">STAY ON TOP OF IT</span><h3>All tasks · {tasks.length}</h3></div><button className="primary-button compact" onClick={()=>setShowForm(true)}><Plus size={16}/> New task</button></div><div className="filter-tabs">{["All","Open","Completed"].map(filter=><button type="button" key={filter} className={taskFilter===filter?"filter-active":""} onClick={()=>setTaskFilter(filter)}>{filter}</button>)}</div><div className="task-list">{filtered.map(t=><TaskRow key={t.id} task={t} onToggle={toggleTask}/>)}{filtered.length===0&&<p className="empty-state">No matching tasks.</p>}</div></section>}
        {active==="Assistant"&&<section className="panel assistant-workspace"><div className="assistant-intro"><Orb small/><div><span className="section-eyebrow">YOUR PERSONAL ASSISTANT</span><h2>Let’s think it through.</h2><p>Eddie can help you plan and prioritise using your current task list. Task changes are made in My tasks.</p></div></div><div className="chat-messages" aria-live="polite">{chatMessages.map((message,index)=><div key={index} className={"chat-message "+(message.role==="user"?"chat-user":"chat-eddie")}><span>{message.role==="user"?"You":"Eddie"}</span><p>{message.text}</p></div>)}{chatBusy&&<div className="chat-message chat-eddie"><span>Eddie</span><p>Thinking through that...</p></div>}</div>{chatError&&<div className="inline-error"><AlertCircle size={15}/>{chatError}</div>}<form className="chat-composer" onSubmit={sendChat}><textarea value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="Ask Eddie about your priorities..." rows="2" maxLength="4000"/><button className="primary-button" disabled={chatBusy||!chatInput.trim()}><MessageCircle size={15}/> Send</button></form><div className="chat-disclaimer">Eddie provides suggestions; review your tasks before making changes.</div></section>}
        {active==="Projects"&&<section className="panel full-panel"><div className="panel-heading"><div><span className="section-eyebrow">KEEP WORK IN CONTEXT</span><h3>Your projects · {projects.length}</h3></div></div><form className="project-create" onSubmit={addProject}><input value={newProject} onChange={e=>setNewProject(e.target.value)} placeholder="Name a project..." aria-label="New project name" maxLength="80"/><button className="primary-button" disabled={!newProject.trim()}><Plus size={15}/> Add project</button></form><div className="project-grid">{projects.map(project=>{const projectTasks=tasks.filter(t=>t.project===project.name);const done=projectTasks.filter(t=>t.done).length;return <article className="project-card" key={project.id}><div className="project-card-top"><FolderKanban size={19}/><span>{project.status}</span></div><h3>{project.name}</h3><p>{project.description || "A space to organise related tasks and progress."}</p><div className="project-progress-label"><span>{projectTasks.length} linked tasks</span><strong>{projectTasks.length?Math.round(done/projectTasks.length*100):0}%</strong></div><div className="progress-track"><span style={{width:(projectTasks.length?done/projectTasks.length*100:0)+"%"}}/></div><button className="text-button" onClick={()=>{setQuery("");setActive("My tasks");}}>View tasks <ArrowRight size={14}/></button></article>})}</div></section>}
        {active==="Settings"&&<section className="panel settings-panel"><span className="section-eyebrow">MAKE EDDIE YOURS</span><h3>Settings</h3><div className="setting-row"><div><strong>Appearance</strong><span>Choose how Eddie looks on this device.</span></div><button className="secondary-button" onClick={()=>setDark(v=>!v)}>{dark?"Dark theme":"Light theme"}</button></div><div className="setting-row"><div><strong>Local data</strong><span>Tasks, projects, notes and chat are saved in this browser only.</span></div><span className="mode-pill">Browser storage</span></div><div className="setting-row"><div><strong>Clear local data</strong><span>This removes Eddie's saved tasks, projects, notes and chat from this browser.</span></div><button className="secondary-button danger-button" onClick={()=>{if(window.confirm("Clear all Eddie data saved in this browser? This cannot be undone.")){["eddie.tasks","eddie.projects","eddie.notes","eddie.chat"].forEach(key=>localStorage.removeItem(key));setTasks([]);setProjects([]);setNotes([]);setChatMessages([]);}}}>Clear data</button></div><p className="settings-footnote">Your Gemini API key is stored on the server and is not managed from this screen.</p></section>}
        {active==="Notes"&&<section className="notes-layout">
          <div className="panel notes-input-panel"><div className="panel-heading"><div><span className="section-eyebrow">FROM MESSY TO MEANINGFUL</span><h3>Give Eddie your notes</h3></div><div className="notes-icon"><WandSparkles size={18}/></div></div>
            <p className="notes-intro">Paste meeting notes, brainstorms or a rough plan. Eddie will find the important points and suggest actions without guessing missing details.</p>
            <div className="sample-picker"><label htmlFor="sample-note">Try a sample note</label><select id="sample-note" value={selectedSamples} onChange={e=>e.target.value!==""&&loadSample(Number(e.target.value))}><option value="">Choose an example...</option>{sampleNotes.map((s,i)=><option value={i} key={s.title}>{s.title}</option>)}</select></div>
            <form onSubmit={analyseNote}><label className="field-label" htmlFor="raw-notes">Your notes</label><textarea id="raw-notes" className="notes-textarea" value={noteText} onChange={e=>{setNoteText(e.target.value);setAnalysis(null);setSavedNoteId(null);}} placeholder={"Paste your notes here...\n\nFor example:\n- Sarah to send the draft by Friday\n- Need to confirm who owns the launch checklist"} maxLength={20000}/><div className="notes-form-footer"><span>{noteText.length.toLocaleString()} / 20,000 characters</span><button className="primary-button" type="submit" disabled={analysing||!noteText.trim()}>{analysing?<><span className="loading-dot"/> Analysing...</>:<><WandSparkles size={16}/> Analyse notes</>}</button></div></form>
            {noteError&&<div className={noteError.includes("added")||noteError.includes("already exist")?"inline-success":"inline-error"}><AlertCircle size={15}/>{noteError}</div>}
          </div>
          <div className="notes-results">
            {!analysis&&!analysing&&<div className="panel notes-empty"><div className="empty-orb"><Orb small/></div><h3>Your organised notes will appear here.</h3><p>After analysis, you’ll be able to review the summary, check for missing details and choose which actions to save.</p><div className="notes-promise"><Check size={15}/> You stay in control of every task.</div></div>}
            {analysing&&<div className="panel notes-empty"><div className="analysis-spinner"><WandSparkles size={25}/></div><h3>Making sense of your notes...</h3><p>Eddie is identifying key information and possible next steps.</p></div>}
            {analysis&&<><div className="panel analysis-summary"><div className="result-heading"><div><span className="section-eyebrow">YOUR NOTES, MADE CLEAR</span><h3>Summary</h3></div><span className={"mode-pill "+(analysisMode!=="AI"?"mode-demo":"")}>{analysisMode==="AI"?"AI analysis":analysisMode==="demo-fallback"?"Local fallback":"Demo mode"}</span></div><p>{analysis.summary}</p>{analysis.keyPoints?.length>0&&<><div className="result-subheading">Key points</div><ul className="key-points">{analysis.keyPoints.map((point,i)=><li key={i}>{point}</li>)}</ul></>}{analysis.warnings?.length>0&&<div className="analysis-warnings"><div><AlertCircle size={15}/> Needs your attention</div><ul>{analysis.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul></div>}</div>
              <div className="panel action-review"><div className="result-heading"><div><span className="section-eyebrow">REVIEW BEFORE SAVING</span><h3>Suggested actions <span className="action-count">{analysis.actionItems.length}</span></h3></div><span className="review-label">Not saved yet</span></div>
                {analysis.actionItems.length===0?<p className="no-actions">No clear action items were found. Your original note has still been saved.</p>:analysis.actionItems.map(item=><div className={"review-item "+(item.selected?"review-selected":"")} key={item.id}>
                  <label className="review-select"><input type="checkbox" checked={!!item.selected} onChange={e=>updateAction(item.id,"selected",e.target.checked)}/><span className="custom-check"><Check size={12}/></span></label>
                  <div className="review-fields"><input className="action-title-input" value={item.title} onChange={e=>updateAction(item.id,"title",e.target.value)} aria-label="Task title"/><textarea value={item.description||""} onChange={e=>updateAction(item.id,"description",e.target.value)} placeholder="Description (optional)" aria-label="Task description" rows="2"/><div className="action-meta"><label>Owner<input value={item.owner||""} onChange={e=>updateAction(item.id,"owner",e.target.value)} placeholder="Not specified"/></label><label>Due date<input type="date" value={item.dueDate||""} onChange={e=>updateAction(item.id,"dueDate",e.target.value)}/></label><label>Priority<select value={item.priority||"Medium"} onChange={e=>updateAction(item.id,"priority",e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label></div>{item.needsClarification&&<span className="clarification-tag"><AlertCircle size={12}/> Check details before saving</span>}{item.sourceText&&<details className="source-detail"><summary>See source from your notes</summary><p>{item.sourceText}</p></details>}</div>
                </div>)}
                {analysis.actionItems.length>0&&<div className="save-actions"><span>{analysis.actionItems.filter(i=>i.selected).length} selected</span><button className="primary-button" onClick={saveApprovedTasks} disabled={!analysis.actionItems.some(i=>i.selected)}><Save size={15}/> Save approved tasks</button></div>}
              </div>
              <div className="saved-note-caption"><Check size={13}/> Original note saved to this browser’s Notes history.</div>
            </>}
          </div>
          {notes.length>0&&<div className="panel notes-history"><div className="panel-heading"><div><span className="section-eyebrow">YOUR NOTEBOOK</span><h3>Recent notes</h3></div><span className="history-count">{notes.length} saved</span></div>{notes.slice(0,5).map(note=><div className="history-row" key={note.id}><FileText size={16}/><div><strong>{note.title}</strong><span>{new Date(note.createdAt).toLocaleDateString()} · {note.summary}</span></div></div>)}</div>}
        </section>}
      </div>
    </main>
    {showForm&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="task-modal" onSubmit={addTask}><div className="modal-heading"><div><span className="section-eyebrow">A NEW ACTION</span><h3>Create a task</h3></div><button type="button" className="icon-button" onClick={()=>setShowForm(false)} aria-label="Close"><X size={18}/></button></div><label htmlFor="task-title">What needs to get done?</label><input id="task-title" autoFocus value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="Give your task a clear name..."/><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={16}/> Create task</button></div></form></div>}
  </div>;
}