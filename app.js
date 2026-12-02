"use strict";
const NAV=[
["MAIN",[["overview","◫","Overview"],["branches","▦","Branches"],["zones","◎","Zones"],["departments","▤","Departments"]]],
["PEOPLE",[["admins","♙","Branch Admins"],["teachers","♧","Teachers"],["students","♧","Students"],["staff","♙","Staff & HR"],["users","♧","Users & Permissions"]]],
["OPERATIONS",[["classes","▤","Classes"],["tasks","✓","Task Log"],["attendance","◷","Student Attendance"],["teacher_attendance","♧","Teacher Attendance"],["staff_attendance","♙","Staff Attendance"],["forms","▣","Data Entry Forms"],["approvals","◷","Approvals"],["reports","▥","Reports & Export"],["audit","⌁","Audit History"]]],
["DEPARTMENTS",[["education","◇","Education & Curriculum"],["finance","◇","Finance & Accounting"],["health","◇","Healthcare & Midwifery"],["logistics","◇","Logistics & Security"],["development","◇","Development & Proposals"],["survey","◇","Survey & Data Collection"],["it","◇","IT & Technology"],["media","◇","Media & Marketing"],["safeguarding","◇","Safeguarding / PSEA"]]],
["SYSTEM",[["backup","◈","Backups & Recovery"],["settings","⚙","Settings"]]]
];
const KEY="learn-afghan-superadmin-demo-v1";
const defaultBranches=Array.from({length:25},(_,i)=>({id:i+1,code:"BR-"+String(i+1).padStart(2,"0"),name:"Branch "+String(i+1).padStart(2,"0"),zone:"Zone "+(Math.floor(i/9)+1>3?3:Math.floor(i/9)+1),admin:"Not assigned",status:"Pending setup"}));
const defaults={branches:defaultBranches,activity:[{text:"Demo workspace initialized",time:"Local demo"}]};
let saved;try{saved=JSON.parse(localStorage.getItem(KEY)||"null")}catch{saved=null}
let state=saved&&Array.isArray(saved.branches)?saved:structuredClone(defaults);
let current="overview",filterText="",filterZone="all";
const $=s=>document.querySelector(s);
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{if(!Live.active)localStorage.setItem(KEY,JSON.stringify(state));};
const go=p=>{if(Finance.member())p="finance";Finance.reset();if(typeof Classes!=="undefined")Classes.reset();if(typeof TaskLog!=="undefined")TaskLog.reset();Students.reset();Attendance.reset();PersonnelAttendance.reset();Reports.reset();Approvals.reset();current=p;filterText="";filterZone="all";render();$("#sidebar").classList.remove("open");if(Live.active&&Registry.pages.includes(p))Registry.load(p);if(Live.active&&p==="classes")Classes.load();if(Live.active&&p==="finance")Finance.load();if(Live.active&&p==="tasks")TaskLog.load();if(Live.active&&p==="students")Students.load();if(Live.active&&p==="attendance")Attendance.load();if(Live.active&&p==="reports")Reports.load();if(Live.active&&p==="approvals")Approvals.load();if(Live.active&&["teacher_attendance","staff_attendance"].includes(p))PersonnelAttendance.load(p);if(Live.active&&(p==="users"||p==="audit"))Live.loadPage(p)};
const titleOf=id=>NAV.flatMap(x=>x[1]).find(x=>x[0]===id)?.[2]||id;
function navigation(){if(TeacherDashboard.available())return TeacherDashboard.navigation(); const visibleNav=Finance.member()?NAV.map(g=>[g[0],g[1].filter(item=>item[0]==="finance")]).filter(g=>g[1].length):NAV;$("#nav").innerHTML=visibleNav.map(g=>'<div class="group-label">'+g[0]+'</div>'+g[1].map(x=>'<button class="nav-link '+(current===x[0]?"active":"")+'" data-page="'+x[0]+'"><span class="nav-symbol">'+x[1]+'</span>'+x[2]+'</button>').join("")).join("");document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>go(b.dataset.page))}
const heading=(title,desc,button="")=>'<div class="page-top"><div><span class="eyebrow">CENTRAL ADMINISTRATION / '+escapeHtml(title)+'</span><h1>'+escapeHtml(title)+'</h1><p class="muted section-desc">'+desc+'</p></div>'+button+'</div>';
const metric=(label,num,icon,sub)=>'<div class="metric"><div class="metric-title">'+label+'<span class="metric-icon">'+icon+'</span></div><strong>'+num+'</strong><small>'+sub+'</small></div>';
const panel=(title,body,link="")=>'<section class="panel"><div class="panel-head"><h3>'+title+'</h3>'+link+'</div>'+body+'</section>';
const statusBadge=s=>'<span class="status '+(s==="Active"?"":s==="Inactive"?"inactive":"pending")+'">'+escapeHtml(s)+'</span>';
const branchesTable=rows=>'<div class="table-wrap"><table><thead><tr><th>Code</th><th>Branch</th><th>Zone</th><th>Admin</th><th>Status</th></tr></thead><tbody>'+rows.map(b=>'<tr><td>'+escapeHtml(b.code)+'</td><td><b>'+escapeHtml(b.name)+'</b></td><td>'+escapeHtml(b.zone)+'</td><td>'+escapeHtml(b.admin)+'</td><td>'+statusBadge(b.status)+'</td></tr>').join("")+'</tbody></table></div>'+(rows.length?"":'<div class="empty">No branches match your search.</div>');
function overview(){
 if(Live.active)return Live.overview();
 const assigned=state.branches.filter(b=>b.admin!=="Not assigned").length;
 const pending=state.branches.filter(b=>b.status!=="Active").length;
 const modules=[["branches","▦","Branch Network"],["zones","◎","Zones"],["departments","▤","Departments"],["teachers","♧","Teachers"],["staff","♙","Staff & Users"],["users","♜","Permissions"],["forms","▣","Forms & Data Entry"],["approvals","☑","Review & Approval"],["reports","▥","Reports"],["audit","⌁","Audit Trail"],["backup","◈","Backup & Recovery"],["settings","⚙","Settings"]];
 const activity=state.activity.slice(0,5).map(x=>'<div class="activity-line"><strong>'+escapeHtml(x.text)+'</strong><small>'+escapeHtml(x.time)+'</small></div>').join("");
 const stat=(label,value,icon,detail)=>metric(label,value,icon,detail);
 const flow=[["▣","Submitted","—"],["⌕","In Review","—"],["✓","Approved","—"],["↶","Returned","—"]];
 const overviewMap='<div class="coverage-layout"><div class="afghan-map-map"><div class="map-outline">AFGHANISTAN<div class="map-center">3 ZONES · 25 BRANCHES</div></div><div class="map-disclaimer">Geographic map pending verified GIS boundaries and approved branch locations</div></div><div class="coverage-totals"><div><span>◎</span><b>3</b><small>Zones</small></div><div><span>▦</span><b>25</b><small>Branches</small></div><div><span>♙</span><b>'+assigned+'</b><small>Admins assigned (demo)</small></div></div></div>';
 const bars=[42,67,56,75,50,89,73,62,85,51,71,91,61,78,64,87,45,76,56,81,73,67,92,74,60,88,70,82];
 const flowHtml='<div class="workflow">'+flow.map(x=>'<div class="workflow-step"><div class="bubble">'+x[0]+'</div><small>'+x[1]+'</small><strong>'+x[2]+'</strong></div>').join("")+'</div><div class="line-chart">'+bars.map((h,i)=>'<span style="height:'+h+'%;background:'+(i%4===0?"#2d9df4":i%4===1?"#11bba0":i%4===2?"#eca642":"#d35d66")+'"></span>').join("")+'</div><small>Illustrative sample chart — live records not connected.</small>';
 const security='<div class="system-state"><span>◈</span><div><b>Access control</b><small>Authentication integration pending</small></div><strong>DEV</strong></div><div class="system-state"><span>▤</span><div><b>Database status</b><small>Not connected to dashboard</small></div><strong>DEV</strong></div><div class="system-state"><span>☁</span><div><b>Last backup</b><small>No verified backup yet</small></div><strong>—</strong></div><div class="system-state"><span>⌁</span><div><b>Audit records</b><small>Server logging not enabled</small></div><strong>—</strong></div>';
 const ranking=state.branches.slice(0,5).map((x,i)=>'<div class="rank-line"><span class="rank-number">'+(i+1)+'</span><strong>'+escapeHtml(x.name)+'</strong><small>'+escapeHtml(x.code)+'</small>'+statusBadge(x.status)+'</div>').join("");
 const deadlines=['Confirm official zone and branch lists','Approve department data fields','Approve access permissions','Select pilot branch'].map((x,i)=>'<div class="deadline-line"><span class="deadline-date">'+(i+1).toString().padStart(2,"0")+'</span><div><b>'+x+'</b><small>Awaiting administration</small></div></div>').join("");
 return '<div class="banner-pro"><div class="banner-text"><div class="banner-headline">Good Morning, Super Admin <span>👋</span></div><p>Centralized data management · 3 Zones · 25 Branches · LEARN Afghan</p><small>Secure · Accountable · Education focused</small></div><div class="banner-quote">“Education empowers people.<br>Stronger people build a brighter Afghanistan.”</div></div>'
 +'<div class="executive-stats">'+stat("Zones","3","◎","Defined in proposal")+stat("Branches","25","▦","Planned branches")+stat("Branch Admins",assigned+" / 25","♙","Assigned in demo")+stat("Teachers","—","♧","Awaiting verified count")+stat("Staff & Users","—","♙","Awaiting verified count")+stat("Total Submissions","—","▤","Backend pending")+stat("Approved","—","✓","Backend pending")+stat("Pending Review",pending,"◷","Demo branch setup")+'</div>'
 +'<div class="executive-panels">'
 +panel("Afghanistan — Zone & Branch Coverage",overviewMap,'<button class="link-btn" data-go="branches">View Branches →</button>')
 +panel("Branch Submissions & Approval Workflow",flowHtml,'<button class="link-btn" data-go="approvals">Review →</button>')
 +panel("Security & System Health",security,'<button class="link-btn" data-go="backup">Details →</button>')
 +'</div><div class="executive-bottom">'
 +panel("Branches — Demo Registry",ranking,'<button class="link-btn" data-go="branches">View All →</button>')
 +panel("Recent Activity",'<div class="activity">'+activity+'</div>','<button class="link-btn" data-go="audit">View All →</button>')
 +panel("Upcoming Administrative Tasks",deadlines,'<button class="link-btn" data-go="forms">View Modules →</button>')
 +panel("Key Focal Points",'<div class="mini-stat"><span>HR Lead</span><b>Navid Amini</b></div><div class="mini-stat"><span>Finance Lead</span><b>Asadullah Popal</b></div><div class="mini-stat"><span>Safeguarding / PSEA</span><b>Asadullah Arakzai</b></div><div class="mini-stat"><span>M&E / Reporting</span><b>Khoshal Ahmad</b></div>')+'</div>'
 +'<div class="executive-foot">'
 +panel("Quick Access — Administrative Modules",'<div class="module-links">'+modules.map(m=>'<button data-go="'+m[0]+'"><span>'+m[1]+'</span>'+m[2]+'</button>').join("")+'</div>')
 +panel("Access Hierarchy / Super Admin Control",'<div class="access-flow"><div>♛<small>Super Admin</small></div><span>→</span><div>◎<small>3 Zones</small></div><span>→</span><div>▦<small>25 Branches</small></div><span>→</span><div>♙<small>Teachers & Staff</small></div></div>')+'</div>'
 +'<p class="muted disclaimer">DEMO: Numbers not verified are intentionally omitted. The dashboard is not connected to a live database.</p>';
}
function branches(){
 const rows=state.branches.filter(b=>(b.zone===filterZone||filterZone==="all")&&JSON.stringify(b).toLowerCase().includes(filterText.toLowerCase()));
 const live=Live.active;
 const mayEdit=!live||Live.user.role==="super_admin";
 const options=live?Live.zones.map(z=>'<option value="'+escapeHtml(z.name)+'" '+(filterZone===z.name?"selected":"")+'>'+escapeHtml(z.name)+'</option>').join(""):[1,2,3].map(i=>'<option value="Zone '+i+'" '+(filterZone==="Zone "+i?"selected":"")+'>Zone '+i+'</option>').join("");
 return heading("Branch Management",live?"Showing database records within your authorized branch scope. Editing is restricted to super administrators.":"Manage 25 planned branches and their zone assignments. Demo records can be edited locally.",mayEdit?(live?'<div class="toolbar"><button class="primary-btn" id="newBranch">+ Add approved branch</button><button class="ghost-btn" id="addBranch">Edit branch</button></div>':'<button class="primary-btn" id="addBranch">+ Edit demo branch</button>'):"")
 +'<div class="metrics">'+metric("Visible branches",state.branches.length,"▦",live?"Server records":"Demo registry")
 +metric("Assigned admins",state.branches.filter(b=>b.admin!=="Not assigned").length,"♙",live?"Active branch accounts":"Demo records")
 +metric("Active status",state.branches.filter(b=>b.status==="Active").length,"●",live?"Database status":"Locally marked")
 +metric("Visible zones",live?Live.zones.length:3,"◎",live?"Authorized scope":"Planned")+'</div>'
 +panel("Branches registry",'<div class="toolbar"><input id="search" class="search" placeholder="Search branch, code or admin..." value="'+escapeHtml(filterText)+'"><select id="zoneFilter" class="select"><option value="all">All zones</option>'+options+'</select><button class="ghost-btn" id="exportBranches">↓ Export CSV</button></div><div id="branchTable">'+branchesTable(rows)+'</div>');
}
function zones(){if(Live.active)return Live.zonesView();return heading("Zone Management","The proposal specifies three zones; official names, codes and managers must be confirmed.")+panel("Organizational zones",'<div class="zones">'+[1,2,3].map(i=>'<div class="zone"><div class="zone-title">Zone '+i+'</div><div class="zone-stat">'+state.branches.filter(b=>b.zone==="Zone "+i).length+' branches</div><small>Official zone name pending confirmation</small><div class="progress"><span style="width:'+state.branches.filter(b=>b.zone==="Zone "+i).length/25*100+'%"></span></div></div>').join("")+'</div>')}
const directory=[["Executive & Board","Oversight and central management"],["Education & Curriculum","Education, curriculum review and teachers"],["Human Resources","Staff records and employment processes"],["Finance & Accounting","Department-specific financial records"],["Healthcare & Midwifery","Health program records"],["Logistics & Security","Logistics and security functions"],["Development & Proposals","Development and proposal writing"],["Surveys & Data Collection","Survey coordination and data collection"],["IT & Technology","Technology services and support"],["Media & Marketing","Communications and outreach"],["Safeguarding / PSEA","Safeguarding records and oversight"],["Reporting & Monitoring","Operational reporting and monitoring"]];
function departmentView(){return heading("Departments","Department modules follow the organizational requirements; exact forms and permissions need approval.")+panel("Department directory",'<div class="action-grid">'+directory.map(d=>'<div class="action-tile"><b>'+escapeHtml(d[0])+'</b><small>'+escapeHtml(d[1])+'</small></div>').join("")+'</div>')}
function generic(id){const map={admins:["Branch administrators","Accounts for one authorized administrator per branch. Actual authentication will require a secure server."],teachers:["Teacher directory","Teacher forms and assigned branches will be implemented after the required fields are approved."],staff:["Staff and HR","Employee records, departmental assignments and reporting structures."],users:["Role-based permissions","Central, zone, branch and departmental roles; server-side access enforcement is required."],forms:["Departmental data-entry forms","Separate validated forms per department, zone and branch; duplicate controls are planned."],approvals:["Review and approvals","Workflows for reviewing and approving submitted records."],reports:["Reports and export","Authorized filtered reporting with Excel/PDF export is planned."],audit:["Audit history","A tamper-resistant, server-generated history of edits and deletions is planned."],backup:["Backups and recovery","Server backups and recovery are not available in this browser-only demo."],settings:["System configuration","Languages, organizational identity and privacy settings are pending approval."]};const t=map[id]||[titleOf(id),titleOf(id)+" department: record fields, authorization and reports to be confirmed with administration."];let content='<div class="note">Prototype only: this section has not been connected to a database or live accounts. Do not enter confidential information.</div><div class="action-grid"><div class="action-tile"><b>Data-entry forms</b><small>Pending agreed fields</small></div><div class="action-tile"><b>Department roles</b><small>Pending permission matrix</small></div><div class="action-tile"><b>Reports</b><small>Pending approved formats</small></div></div>';if(id==="reports")content+='<p style="margin-top:20px"><button class="primary-btn" id="exportBranches">Download demo branch CSV</button></p>';if(id==="users")content+='<p class="muted">Access model: Super Admin → Zone Admin → Branch Admin → Department User. Exact privileges must be approved.</p>';return heading(t[0],t[1])+panel("Module planning workspace",content)}
function render(){
  navigation();
  if (TeacherDashboard.available()) {
    $("#crumb").textContent="Teacher Dashboard";
    $("#main").innerHTML=TeacherDashboard.view();
    TeacherDashboard.bind();
    return;
  }
  $("#crumb").textContent=titleOf(current);$("#main").innerHTML=Live.active&&current==="finance"?Finance.view():Live.active&&current==="classes"?Classes.view():Live.active&&current==="tasks"?TaskLog.view():current==="overview"?overview():current==="branches"?branches():current==="zones"?zones():Live.active&&current==="students"?Students.view():Live.active&&current==="attendance"?Attendance.view():Live.active&&["teacher_attendance","staff_attendance"].includes(current)?PersonnelAttendance.view(current):Live.active&&Registry.pages.includes(current)?Registry.view(current):current==="departments"?departmentView():Live.active&&current==="users"?Live.usersView():Live.active&&current==="audit"?Live.auditView():Live.active&&current==="reports"?Reports.view():Live.active&&current==="approvals"?Approvals.view():generic(current);document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));const search=$("#search");if(search){search.oninput=e=>{filterText=e.target.value;updateTable()};$("#zoneFilter").onchange=e=>{filterZone=e.target.value;updateTable()}}if(Live.active&&current==="finance")Finance.bind();if($("#teacherSetup"))$("#teacherSetup").onclick=()=>TeacherSetup.open();if($("#addBranch"))$("#addBranch").onclick=openBranchModal;if($("#newBranch"))$("#newBranch").onclick=()=>Live.openCreateModal("branch");if($("#addZone"))$("#addZone").onclick=()=>Live.openCreateModal("zone");if($("#exportBranches"))$("#exportBranches").onclick=exportCSV;if(Live.active&&Registry.pages.includes(current))Registry.bind();if(Live.active&&current==="classes")Classes.bind();if(Live.active&&current==="tasks")TaskLog.bind();if(Live.active&&current==="students")Students.bind();if(Live.active&&current==="attendance")Attendance.bind();if(Live.active&&current==="reports")Reports.bind();if(Live.active&&current==="approvals")Approvals.bind();if(Live.active&&["teacher_attendance","staff_attendance"].includes(current))PersonnelAttendance.bind()}
function updateTable(){const rows=state.branches.filter(b=>(filterZone==="all"||b.zone===filterZone)&&JSON.stringify(b).toLowerCase().includes(filterText.toLowerCase()));$("#branchTable").innerHTML=branchesTable(rows)}
function toast(msg){const t=document.createElement("div");t.className="toast";t.textContent=msg;document.body.append(t);setTimeout(()=>t.remove(),3000)}
function openBranchModal(){if(Live.active)return Live.openBranchModal();const layer=document.createElement("div");layer.className="modal-overlay";layer.innerHTML='<form class="modal" id="branchForm"><h2>Edit demo branch</h2><p class="muted">Select a branch and update its local demonstration details. No server data is changed.</p><div class="form-grid"><label>Branch<select class="field" id="editId">'+state.branches.map(b=>'<option value="'+b.id+'">'+escapeHtml(b.code+" — "+b.name)+'</option>').join("")+'</select></label><label>Zone<select class="field" id="editZone">'+[1,2,3].map(i=>'<option>Zone '+i+'</option>').join("")+'</select></label><label>Branch name<input class="field" id="editName" maxlength="70" required></label><label>Admin name<input class="field" id="editAdmin" maxlength="70" required></label><label>Status<select class="field" id="editStatus"><option>Pending setup</option><option>Active</option><option>Inactive</option></select></label></div><div class="modal-actions"><button type="button" id="cancelEdit" class="ghost-btn">Cancel</button><button type="submit" class="primary-btn">Save demo changes</button></div></form>';document.body.append(layer);const fill=()=>{let b=state.branches.find(x=>x.id===Number($("#editId").value));$("#editZone").value=b.zone;$("#editName").value=b.name;$("#editAdmin").value=b.admin;$("#editStatus").value=b.status};$("#editId").onchange=fill;fill();$("#cancelEdit").onclick=()=>layer.remove();layer.onclick=e=>{if(e.target===layer)layer.remove()};$("#branchForm").onsubmit=e=>{e.preventDefault();let b=state.branches.find(x=>x.id===Number($("#editId").value));b.zone=$("#editZone").value;b.name=$("#editName").value.trim();b.admin=$("#editAdmin").value.trim();b.status=$("#editStatus").value;state.activity.unshift({text:"Updated "+b.code+" (demo)",time:new Date().toLocaleString()});save();layer.remove();render();toast("Demo branch updated locally")}}
function csvCell(value) {
 const text=String(value??"");
 // Spreadsheet applications may execute formulas even inside quoted CSV fields.
 const safe=/^[\s\uFEFF]*[=+@-]/u.test(text)||/^[\t\r\n]/u.test(text)?"'"+text:text;
 return '"'+safe.replace(/"/g,'""')+'"';
}
function branchExportRows() {
 return state.branches.filter(b=>
  current!=="branches" ||
  ((filterZone==="all"||b.zone===filterZone)&&
   JSON.stringify(b).toLowerCase().includes(filterText.toLowerCase())));
}
function exportCSV(){
 const branches=branchExportRows();
 const rows=[["Code","Branch","Zone","Admin","Status"],...branches.map(b=>[b.code,b.name,b.zone,b.admin,b.status])];
 const csv=rows.map(r=>r.map(csvCell).join(",")).join("\r\n");
 const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;
 a.download=Live.active?"learn-afghan-authorized-branches.csv":"learn-afghan-demo-branches.csv";
 a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toast((Live.active?"Authorized":"Demo")+" branch CSV exported ("+branches.length+" records)");
}
$("#menu").onclick=()=>$("#sidebar").classList.toggle("open");
$("#language").onclick=()=>toast("Additional languages and RTL support are planned.");
render();
// Check server session before revealing the dashboard. Browser-only previews stay labelled DEMO.
Live.init();


