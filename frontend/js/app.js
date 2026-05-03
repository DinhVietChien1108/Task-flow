/* TaskFlow — app.js */
const API = "http://localhost:3000/api";

const state = {
  tasks: [], categories: [], stats: {},
  filter: { status: "all", priority: null, category: null },
  search: "", sort: "default", editId: null,
};

/* ── DOM helpers ── */
const $ = id => document.getElementById(id);
function esc(s) {
  return String(s)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function fmtDate(d) {
  if (!d) return "";
  const [y,m,day] = d.split("-");
  return `${day}/${m}/${y}`;
}

/* ── API ── */
async function api(method, path, body) {
  try {
    const r = await fetch(API + path, {
      method,
      headers: { "Content-Type":"application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return await r.json();
  } catch {
    toast("Không thể kết nối server!", "error");
    throw new Error("network");
  }
}

/* ── Fetch & render ── */
async function reload() {
  const params = new URLSearchParams();
  if (state.filter.status !== "all" && state.filter.status !== "overdue")
    params.set("status", state.filter.status);
  if (state.filter.priority) params.set("priority", state.filter.priority);
  if (state.filter.category) params.set("category", state.filter.category);
  if (state.search) params.set("search", state.search);

  const [tr, sr, cr] = await Promise.all([
    api("GET", `/tasks?${params}`),
    api("GET", "/stats"),
    api("GET", "/categories"),
  ]);

  let tasks = tr.data || [];
  if (state.filter.status === "overdue") {
    const today = new Date().toISOString().split("T")[0];
    tasks = tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today);
  }
  tasks = sortTasks(tasks, state.sort);
  state.tasks = tasks;
  state.stats = sr.data || {};
  state.categories = cr.data || [];

  renderStats();
  renderTasks();
  renderCatNav();
  renderCatSelect();
  updateNavCounts();
}

function sortTasks(tasks, sort) {
  const c = [...tasks];
  if (sort === "dueDate") c.sort((a,b) => (!a.dueDate&&!b.dueDate)?0:!a.dueDate?1:!b.dueDate?-1:new Date(a.dueDate)-new Date(b.dueDate));
  else if (sort === "priority") { const p={high:0,medium:1,low:2}; c.sort((a,b)=>p[a.priority]-p[b.priority]); }
  else if (sort === "name") c.sort((a,b)=>a.title.localeCompare(b.title,"vi"));
  return c;
}

function renderStats() {
  const s = state.stats;
  $("s-total").textContent   = s.total     ?? 0;
  $("s-active").textContent  = s.active    ?? 0;
  $("s-done").textContent    = s.completed ?? 0;
  $("s-overdue").textContent = s.overdue   ?? 0;
  $("s-today").textContent   = s.dueToday  ?? 0;
  const pct = s.total > 0 ? Math.round((s.completed/s.total)*100) : 0;
  $("s-pct").textContent     = pct + "%";
  $("prog-pct").textContent  = pct + "%";
  $("prog-bar").style.width  = pct + "%";
}

function renderTasks() {
  const tasks = state.tasks;
  $("task-count").textContent = `${tasks.length} công việc`;
  if (!tasks.length) {
    $("task-list").innerHTML = "";
    $("empty-state").classList.remove("hidden");
    return;
  }
  $("empty-state").classList.add("hidden");
  const today = new Date().toISOString().split("T")[0];

  $("task-list").innerHTML = tasks.map(t => {
    const pLabel = { high:"🔴 Cao", medium:"🟡 TB", low:"🟢 Thấp" }[t.priority];
    let dueTag = "";
    if (t.dueDate) {
      if (!t.completed && t.dueDate < today)
        dueTag = `<span class="tag tag-due late">⚠ ${fmtDate(t.dueDate)}</span>`;
      else if (!t.completed && t.dueDate === today)
        dueTag = `<span class="tag tag-due today">📅 Hôm nay</span>`;
      else
        dueTag = `<span class="tag tag-due">📅 ${fmtDate(t.dueDate)}</span>`;
    }
    return `
<div class="task-card p-${t.priority} ${t.completed?"done":""}" data-id="${t.id}">
  <button class="cb" onclick="toggle('${t.id}')" title="${t.completed?"Mở lại":"Đánh dấu xong"}">
    ${t.completed?`<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`:""}
  </button>
  <div class="task-body">
    <div class="task-title">${esc(t.title)}</div>
    ${t.description?`<div class="task-desc">${esc(t.description)}</div>`:""}
    <div class="task-meta">
      <span class="tag tag-p-${t.priority}">${pLabel}</span>
      <span class="tag tag-cat">📁 ${esc(t.category)}</span>
      ${dueTag}
    </div>
  </div>
  <div class="task-actions">
    <button class="task-act-btn" onclick="openEdit('${t.id}')" title="Sửa">
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M9 2L11 4L5 10H3V8L9 2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
    </button>
    <button class="task-act-btn del" onclick="askDelete('${t.id}')" title="Xoá">
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 3.5h9M5 3.5V2.5h3v1M4 3.5l.5 7h4l.5-7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
  </div>
</div>`;
  }).join("");
}

function renderCatNav() {
  $("cat-nav").innerHTML = state.categories.map(c => `
    <button class="cat-nav-btn ${state.filter.category===c?"active":""}" onclick="setFilter('category','${esc(c)}')" data-cat="${esc(c)}">
      <span class="cat-icon">📁</span> ${esc(c)}
    </button>`).join("");
}

function renderCatSelect() {
  $("f-cat").innerHTML = state.categories
    .map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
}

function updateNavCounts() {
  const s = state.stats;
  $("cnt-all").textContent     = s.total     ?? 0;
  $("cnt-active").textContent  = s.active    ?? 0;
  $("cnt-done").textContent    = s.completed ?? 0;
  $("cnt-overdue").textContent = s.overdue   ?? 0;
}

/* ── Actions ── */
async function toggle(id) {
  const r = await api("PATCH", `/tasks/${id}/toggle`);
  if (r.success) { toast(r.message, r.data.completed?"success":"info"); reload(); }
}

async function saveTask() {
  const title = $("f-title").value.trim();
  if (!title) { $("f-title").focus(); toast("Vui lòng nhập tiêu đề!", "error"); return; }
  const pri = document.querySelector(".pri-btn.selected")?.dataset.v || "medium";
  const payload = {
    title,
    description: $("f-desc").value.trim(),
    priority: pri,
    category: $("f-cat").value,
    dueDate: $("f-due").value || null,
  };
  const r = state.editId
    ? await api("PUT",  `/tasks/${state.editId}`, payload)
    : await api("POST", "/tasks", payload);
  if (r.success) { toast(r.message, "success"); closeModal(); reload(); }
  else toast(r.message||"Có lỗi!", "error");
}

/* ── Filter ── */
function setFilter(type, val) {
  if (type==="status")   { state.filter = { status:val, priority:null, category:null }; }
  if (type==="priority") { state.filter.priority = state.filter.priority===val ? null : val; state.filter.status="all"; state.filter.category=null; }
  if (type==="category") { state.filter.category = state.filter.category===val ? null : val; state.filter.status="all"; state.filter.priority=null; }
  syncNavActive();
  reload();
}

function syncNavActive() {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".cat-nav-btn").forEach(b => b.classList.remove("active"));
  if (state.filter.category) {
    document.querySelector(`.cat-nav-btn[data-cat="${state.filter.category}"]`)?.classList.add("active");
  } else if (state.filter.priority) {
    document.querySelector(`[data-priority="${state.filter.priority}"]`)?.classList.add("active");
  } else {
    document.querySelector(`[data-filter="${state.filter.status}"]`)?.classList.add("active");
  }
  const titles = { all:"Tất cả công việc", active:"Đang làm", completed:"Hoàn thành", overdue:"⚠ Quá hạn" };
  $("page-title").textContent =
    state.filter.category ? `📁 ${state.filter.category}` :
    state.filter.priority ? `Ưu tiên: ${state.filter.priority==="high"?"Cao":state.filter.priority==="medium"?"Trung bình":"Thấp"}` :
    titles[state.filter.status];
}

/* ── Modal ── */
function openModal(task = null) {
  state.editId = task?.id ?? null;
  $("modal-ttl").textContent = task ? "Chỉnh sửa công việc" : "Thêm công việc mới";
  $("f-title").value = task?.title ?? "";
  $("f-desc").value  = task?.description ?? "";
  $("f-due").value   = task?.dueDate ?? "";
  if (state.categories.length) $("f-cat").value = task?.category ?? state.categories[0];
  document.querySelectorAll(".pri-btn").forEach(b => {
    b.classList.toggle("selected", b.dataset.v === (task?.priority ?? "medium"));
  });
  $("modal-bg").classList.add("open");
  setTimeout(() => $("f-title").focus(), 80);
}

function openEdit(id) {
  const t = state.tasks.find(t => t.id===id);
  if (t) openModal(t);
}

function closeModal() {
  $("modal-bg").classList.remove("open");
  state.editId = null;
}

/* ── Delete confirm ── */
let _delId = null;
function askDelete(id) {
  _delId = id;
  const t = state.tasks.find(t=>t.id===id);
  $("confirm-msg").textContent = `Xoá công việc "${t?.title}"?`;
  $("confirm-bg").classList.add("open");
}

$("confirm-yes").onclick = async () => {
  $("confirm-bg").classList.remove("open");
  if (!_delId) return;
  if (_delId === "__clear__") {
    const r = await api("DELETE", "/tasks/completed/all");
    if (r.success) { toast(r.message, "success"); reload(); }
  } else {
    const r = await api("DELETE", `/tasks/${_delId}`);
    if (r.success) { toast(r.message, "success"); reload(); }
  }
  _delId = null;
};
$("confirm-no").onclick = () => { $("confirm-bg").classList.remove("open"); _delId = null; };

/* ── Toast ── */
function toast(msg, type="info") {
  const ico = { success:"✓", error:"✕", info:"i" }[type];
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="t-ico">${ico}</span> ${esc(msg)}`;
  $("toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(()=>el.remove(),220); }, 3000);
}

/* ── Init & events ── */
function setDate() {
  const d = new Date();
  const days=["CN","T2","T3","T4","T5","T6","T7"];
  $("page-date").textContent = `${days[d.getDay()]}, ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
}

// Sidebar nav filters
document.querySelectorAll(".nav-btn[data-filter]").forEach(b =>
  b.addEventListener("click", () => setFilter("status", b.dataset.filter)));
document.querySelectorAll(".nav-btn[data-priority]").forEach(b =>
  b.addEventListener("click", () => setFilter("priority", b.dataset.priority)));

// Add task buttons
$("btn-new-task").addEventListener("click", () => openModal());

// Modal close
$("modal-x").addEventListener("click", closeModal);
$("btn-cancel").addEventListener("click", closeModal);
$("modal-bg").addEventListener("click", e => { if(e.target===$("modal-bg")) closeModal(); });
$("btn-save").addEventListener("click", saveTask);

// Priority picker
document.querySelectorAll(".pri-btn").forEach(b =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".pri-btn").forEach(x=>x.classList.remove("selected"));
    b.classList.add("selected");
  }));

// Sort pills
document.querySelectorAll(".sort-pill").forEach(pill =>
  pill.addEventListener("click", () => {
    document.querySelectorAll(".sort-pill").forEach(p=>p.classList.remove("active"));
    pill.classList.add("active");
    state.sort = pill.dataset.sort;
    state.tasks = sortTasks(state.tasks, state.sort);
    renderTasks();
  }));

// Search debounce
let _st;
$("search").addEventListener("input", () => {
  clearTimeout(_st);
  _st = setTimeout(() => { state.search=$("search").value.trim(); reload(); }, 300);
});

// Clear done
$("btn-clear-done").addEventListener("click", () => {
  _delId = "__clear__";
  $("confirm-msg").textContent = "Xoá tất cả công việc đã hoàn thành?";
  $("confirm-bg").classList.add("open");
});

// Add category
$("btn-add-cat").addEventListener("click", async () => {
  const name = prompt("Tên danh mục mới:");
  if (!name?.trim()) return;
  const r = await api("POST", "/categories", { name: name.trim() });
  if (r.success) { toast("Đã thêm danh mục!", "success"); reload(); }
  else toast(r.message, "error");
});

// Mobile menu
$("menu-toggle")?.addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

// Keyboard
document.addEventListener("keydown", e => {
  if (e.key==="Escape") { closeModal(); $("confirm-bg").classList.remove("open"); }
  if ((e.ctrlKey||e.metaKey) && e.key==="n") { e.preventDefault(); openModal(); }
  if (e.key==="Enter" && $("modal-bg").classList.contains("open") && document.activeElement!==$("f-desc")) saveTask();
});

setDate();
reload();