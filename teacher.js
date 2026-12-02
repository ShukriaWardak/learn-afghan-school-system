"use strict";

const TeacherDashboard = {
  sequence: 0,
  data: null,
  error: "",
  classId: "",
  date: "",
  page: "classes",
  pages: {classes:"My Classes", subjects:"My Subjects", students:"My Students", attendance:"Attendance"},

  available() {
    return Live.active && Live.user?.role === "teacher";
  },
  reset() {
    ++this.sequence;
    this.data = null;
    this.error = "";
    this.classId = "";
    const parts = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kabul", year:"numeric", month:"2-digit", day:"2-digit"})
      .formatToParts().filter(part=>part.type!=="literal").reduce((parts,part)=>({...parts,[part.type]:part.value}), {});
    this.date = [parts.year,parts.month,parts.day].join("-");
    this.page = "classes";
  },
  async load() {
    const sequence = ++this.sequence;
    const csrf = Live.csrf;
    this.error = "";
    this.data = null;
    render();
    const query = this.classId ? "?" + new URLSearchParams({class_id:this.classId,date:this.date}) : "";
    try {
      const data = await Live.request("teacher_dashboard.php" + query);
      if (sequence !== this.sequence || csrf !== Live.csrf || !this.available()) return;
      this.data = data;
    } catch (error) {
      if (sequence !== this.sequence || csrf !== Live.csrf || !this.available()) return;
      if (error.status === 401) return Live.showLogin();
      this.error = error.message;
    }
    render();
  },
  navigation() {
    $("#nav").innerHTML = '<div>'+Object.entries(this.pages).map(([key,label])=>
      '<button type="button" class="nav-link '+(this.page===key?"active":"")+'" data-teacher-page="'+key+'">'+label+'</button>'
    ).join("")+'</div>';
    document.querySelectorAll("[data-teacher-page]").forEach(button=>{
      button.onclick = ()=>{
        this.page = button.dataset.teacherPage;
        $("#sidebar").classList.remove("open");
        render();
      };
    });
  },
  className(row) {
    return [row.academic_year, "Grade "+row.grade_level, "Section "+row.section].join(" · ");
  },
  table(headers, rows) {
    return '<div class="table-wrap"><table><thead><tr>'+headers.map(label=>'<th scope="col">'+label+'</th>').join("")
      +'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(value=>'<td>'+escapeHtml(value)+'</td>').join("")+'</tr>').join("")
      +'</tbody></table></div>';
  },
  view() {
    const title = '<h1>Teacher Dashboard</h1>';
    if (!this.data) {
      const message = this.error ? '<p role="alert">'+escapeHtml(this.error)+'</p><button id="teacherRetry" class="ghost-btn">Try again</button>'
        : '<p role="status">Loading teacher dashboard…</p>';
      return '<div class="teacher-dashboard">'+title+message+'</div>';
    }
    const {teacher,assignments,students} = this.data;
    const classRows = [...new Map(assignments.map(row=>[String(row.class_id),row])).values()];
    const subtitles = '<p class="muted">'+escapeHtml([teacher.full_name,teacher.code,teacher.branch,teacher.zone].join(" · "))+'</p>';
    let content = '<p>No classes have been assigned to your account yet.</p>';
    if (assignments.length && this.page === "classes") {
      content = this.table(["Academic year","Grade","Section"],classRows.map(row=>[row.academic_year,row.grade_level,row.section]));
    }
    if (assignments.length && this.page === "subjects") {
      content = this.table(["Subject","Class"],assignments.map(row=>[row.subject,this.className(row)]));
    }
    if (assignments.length && ["students","attendance"].includes(this.page)) {
      const attendance = this.page === "attendance";
      const statuses = {present:"Present", absent:"Absent", late:"Late", excused:"Excused"};
      content = '<div class="toolbar"><label>Class<select id="teacherClass" class="field">'
        +'<option value="">Select a class</option>'+classRows.map(row=>'<option value="'+escapeHtml(row.class_id)+'" '
          +(String(row.class_id)===this.classId?"selected":"")+'>'+escapeHtml(this.className(row))+'</option>').join("")
        +'</select></label>'+(attendance?'<label>Date<input id="teacherDate" class="field" type="date" value="'+escapeHtml(this.date)+'" required></label>':"")
        +'</div>';
      if (this.classId) {
        content += students.length ? this.table(attendance ? ["Student code","Student name","Attendance status"] : ["Student code","Student name"],
          students.map(row=>attendance?[row.student_code,row.full_name,statuses[row.attendance]??"Not recorded"]:[row.student_code,row.full_name]))
          : '<p>No active students are enrolled in this class.</p>';
      }
    }
    return '<div class="teacher-dashboard">'+title+subtitles+panel(this.pages[this.page],content)+'</div>';
  },
  bind() {
    const retry = $("#teacherRetry");
    if (retry) retry.onclick = ()=>{this.classId="";this.load();};
    const classField = $("#teacherClass");
    if (classField) classField.onchange = ()=>{this.classId=classField.value;this.load();};
    const dateField = $("#teacherDate");
    if (dateField) dateField.onchange = ()=>{
      if (!dateField.value || !dateField.checkValidity()) return;
      this.date=dateField.value;
      if (this.classId) this.load();
    };
  }
};

const TeacherSetup = {
  async open() {
    const csrf = Live.csrf;
    const isCurrent = ()=>Live.active && Live.user?.role==="super_admin" && csrf===Live.csrf && current==="users";
    const button = $("#teacherSetup");
    button.disabled = true;
    try {
      const data = await Live.request("teacher_setup.php");
      if (!isCurrent()) return;
      this.form(data.classes, isCurrent, csrf);
    } catch (error) {
      if (!isCurrent()) return;
      if (error.status===401) return Live.showLogin();
      toast(error.message);
    } finally {
      button.disabled = false;
    }
  },
  form(classes, isCurrent, csrf) {
    const layer = document.createElement("div");
    layer.className = "modal-overlay";
    layer.innerHTML = `<form class="modal" id="teacherSetupForm">
      <h2>Teacher accounts and assignments</h2>
      <p class="muted">Use existing codes from the Teachers or Students directory.</p>
      <div class="form-grid">
        <label>Action<select class="field" name="operation">
          <option value="account">Create teacher account</option>
          <option value="assign">Assign teacher and subject</option>
          <option value="unassign">Remove teacher and subject</option>
          <option value="enroll">Enroll student in a class</option>
          <option value="unenroll">Remove student from a class</option>
        </select></label>
        <label><span id="teacherSetupCode">Teacher code</span><input class="field" name="code" maxlength="45" required></label>
        <label>Username<input class="field" name="username" minlength="3" maxlength="100" autocomplete="off"></label>
        <label>Initial password<input class="field" name="password" type="password" minlength="12" maxlength="72" autocomplete="new-password"></label>
        <label>Class<select class="field" name="class_id"><option value="">Select a class</option>
          ${classes.map(row=>'<option value="'+escapeHtml(row.id)+'">'+escapeHtml([row.branch,row.academic_year,"Grade "+row.grade_level,row.section].join(" · "))+'</option>').join("")}
        </select></label>
        <label>Subject<input class="field" name="subject" maxlength="120"></label>
      </div>
      <p role="alert" class="auth-error"></p>
      <div class="modal-actions"><button type="button" class="ghost-btn">Cancel</button>
      <button type="submit" class="primary-btn">Save</button></div>
    </form>`;
    document.body.append(layer);
    const form = layer.querySelector("form");
    const {operation,code,username,password,class_id,subject} = form.elements;
    const message = layer.querySelector('[role="alert"]');
    const submit = layer.querySelector('[type="submit"]');
    const cancel = layer.querySelector('[type="button"]');
    cancel.onclick = ()=>layer.remove();
    const sync = ()=>{
      const account = operation.value==="account";
      const teaching = ["assign","unassign"].includes(operation.value);
      for (const [field,visible] of [[username,account],[password,account],[class_id,!account],[subject,teaching]]) {
        field.closest("label").hidden = !visible;
        field.disabled = !visible;
        field.required = visible;
      }
      layer.querySelector("#teacherSetupCode").textContent = account || teaching ? "Teacher code" : "Student code";
      password.value = "";
      message.textContent = "";
    };
    sync();
    operation.onchange = sync;
    form.onsubmit = async event=>{
      event.preventDefault();
      const action = operation.value;
      const body = {operation:action,code:code.value.trim()};
      if (action==="account") {
        body.username = username.value.trim();
        body.password = password.value;
      } else {
        body.class_id = Number(class_id.value);
        if (!subject.disabled) body.subject = subject.value.trim();
      }
      submit.disabled = true;
      message.textContent = "";
      try {
        await Live.request("teacher_setup.php", {method:"POST",
          headers:{"Content-Type":"application/json","X-CSRF-Token":csrf},body:JSON.stringify(body)});
        password.value = "";
        layer.remove();
        if (!isCurrent()) return;
        toast("Teacher setup saved");
        if (action==="account") Live.loadPage("users");
      } catch (error) {
        if (!isCurrent()) return;
        if (error.status===401) {layer.remove();return Live.showLogin();}
        message.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    };
  }
};
