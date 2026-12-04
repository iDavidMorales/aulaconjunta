(function () {
  "use strict";
  var login = document.getElementById("panel-login");
  var dashboard = document.getElementById("panel-dashboard");
  var form = document.getElementById("panel-login-form");
  var logout = document.getElementById("panel-logout");
  var status = document.getElementById("panel-status");
  var students = [];
  function api(action, options) {
    options = options || {};
    var url = "/api/aula-conjunta?action=" + encodeURIComponent(action);
    if (options.query) url += "&" + new URLSearchParams(options.query).toString();
    return fetch(url, { method: options.method || "GET", credentials: "same-origin", cache: "no-store",
      headers: options.body ? { "Content-Type": "application/json" } : {},
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok) throw new Error(data.error || "No se pudo completar la solicitud.");
        return data;
      });
    });
  }
  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function showDashboard() {
    login.hidden = true; dashboard.hidden = false; logout.hidden = false;
    loadStudents();
  }
  function loadStudents() {
    api("admin-students").then(function (data) {
      students = data.students || [];
      document.getElementById("student-count").textContent = data.count;
      document.getElementById("available-count").textContent = Math.max(0, data.capacity - data.count);
      document.getElementById("evaluation-count").textContent = students.reduce(function (sum, student) {
        return sum + (student.exams || []).filter(function (exam) { return exam.completed; }).length;
      }, 0);
      renderStudents(students);
    }).catch(function () { login.hidden = false; dashboard.hidden = true; logout.hidden = true; });
  }
  function renderStudents(list) {
    var root = document.getElementById("student-list");
    if (!list.length) { root.innerHTML = '<p class="empty-state">Aún no hay alumnos registrados.</p>'; return; }
    root.innerHTML = list.map(function (student) {
      var completed = Object.keys(student.progress || {}).length;
      var total = Object.values(student.totals || {}).reduce(function (sum, value) { return sum + (Number(value) || 0); }, 0);
      var percent = total ? Math.min(100, Math.round(completed / total * 100)) : 0;
      var resume = student.lastStep ? "/" + encodeURIComponent(student.lastStep.course) + ".html#" + encodeURIComponent(student.lastStep.anchor) : "/estudio.html";
      var avatar = student.photo ? '<img class="student-avatar" src="' + escapeHtml(student.photo) + '" alt="" loading="lazy">' : '<span class="student-avatar">' + escapeHtml((student.name || "A").slice(0, 1).toUpperCase()) + '</span>';
      var evals = (student.exams || []).filter(function (exam) { return exam.completed; }).length;
      var last = student.lastSeenAt ? new Date(student.lastSeenAt).toLocaleDateString("es-MX") : "Sin registro";
      return '<article class="student-row"><div class="student-identity">' + avatar + '<span class="student-name"><strong>' + escapeHtml(student.name) + '</strong><small>' + escapeHtml(student.email) + '</small></span></div><div class="student-meta"><small>' + completed + (total ? ' / ' + total : '') + ' pasos · ' + percent + '%</small><span class="student-progress"><span style="width:' + percent + '%"></span></span></div><div class="student-meta"><strong>' + evals + ' evaluaciones</strong><small>Último acceso: ' + escapeHtml(last) + '</small></div><div class="student-meta"><strong>' + Object.values(student.points || {}).reduce(function (a, b) { return a + (Number(b) || 0); }, 0) + ' puntos</strong><small>' + (student.reminders && student.reminders.enabled ? 'Recordatorios activos' : 'Sin recordatorios') + '</small></div><a href="' + escapeHtml(resume) + '" target="_blank" rel="noopener" aria-label="Abrir último curso" title="Abrir último curso"><i class="fa-solid fa-arrow-up-right-from-square"></i></a></article>';
    }).join("");
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("panel-password");
    var error = document.getElementById("login-error");
    error.textContent = "";
    api("admin-login", { method: "POST", body: { password: input.value } }).then(function () {
      input.value = ""; showDashboard();
    }).catch(function () { error.textContent = "Contraseña incorrecta o panel no configurado."; });
  });
  document.getElementById("password-toggle").addEventListener("click", function () {
    var input = document.getElementById("panel-password");
    input.type = input.type === "password" ? "text" : "password";
  });
  logout.addEventListener("click", function () {
    api("admin-logout", { method: "POST", body: {} }).finally(function () { location.reload(); });
  });
  document.getElementById("student-search").addEventListener("input", function (event) {
    var term = event.target.value.trim().toLowerCase();
    renderStudents(students.filter(function (student) { return (student.name + " " + student.email).toLowerCase().includes(term); }));
  });
  document.getElementById("report-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var to = document.getElementById("report-email").value;
    status.textContent = "Enviando reporte…";
    api("admin-report", { method: "POST", body: { to: to } }).then(function () {
      status.textContent = "Reporte enviado.";
    }).catch(function (error) { status.textContent = error.message; });
  });
  api("admin-students").then(function () { showDashboard(); }).catch(function () {});
})();
