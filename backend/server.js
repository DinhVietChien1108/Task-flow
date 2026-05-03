const express = require("express");
const cors    = require("cors");
const fs      = require("fs");
const path    = require("path");
const { v4: uuidv4 } = require("uuid");

const app  = express();
const PORT = process.env.PORT || 3000;
const DB   = path.join(__dirname, "data.json");

app.use(cors());
app.use(express.json());
// Phục vụ toàn bộ frontend (HTML/CSS/JS) — đó là lý do chỉ cần chạy backend
app.use(express.static(path.join(__dirname, "../frontend")));

/* ── DB helpers ── */
function read() {
  if (!fs.existsSync(DB)) {
    const init = { tasks: [], categories: ["Công việc", "Cá nhân", "Học tập", "Sức khoẻ"] };
    fs.writeFileSync(DB, JSON.stringify(init, null, 2));
    return init;
  }
  return JSON.parse(fs.readFileSync(DB, "utf8"));
}
function write(data) { fs.writeFileSync(DB, JSON.stringify(data, null, 2)); }

/* ── GET /api/tasks ── */
app.get("/api/tasks", (req, res) => {
  let { tasks } = read();
  const { status, priority, category, search } = req.query;
  const today = new Date().toISOString().split("T")[0];

  if (status === "active")    tasks = tasks.filter(t => !t.completed);
  if (status === "completed") tasks = tasks.filter(t => t.completed);
  if (status === "overdue")   tasks = tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today);
  if (priority)  tasks = tasks.filter(t => t.priority === priority);
  if (category)  tasks = tasks.filter(t => t.category === category);
  if (search) {
    const q = search.toLowerCase();
    tasks = tasks.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q))
    );
  }
  const pOrd = { high: 0, medium: 1, low: 2 };
  tasks.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (pOrd[a.priority] !== pOrd[b.priority]) return pOrd[a.priority] - pOrd[b.priority];
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    return a.dueDate ? -1 : b.dueDate ? 1 : 0;
  });
  res.json({ success: true, data: tasks });
});

/* ── GET /api/stats ── */
app.get("/api/stats", (req, res) => {
  const { tasks } = read();
  const today = new Date().toISOString().split("T")[0];
  res.json({
    success: true,
    data: {
      total:     tasks.length,
      completed: tasks.filter(t => t.completed).length,
      active:    tasks.filter(t => !t.completed).length,
      overdue:   tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today).length,
      dueToday:  tasks.filter(t => !t.completed && t.dueDate === today).length,
    }
  });
});

/* ── GET /api/categories ── */
app.get("/api/categories", (req, res) => {
  res.json({ success: true, data: read().categories });
});

/* ── POST /api/tasks ── */
app.post("/api/tasks", (req, res) => {
  const { title, description, priority, category, dueDate } = req.body;
  if (!title?.trim()) return res.status(400).json({ success: false, message: "Tiêu đề không được trống" });
  const db = read();
  const task = {
    id: uuidv4(), title: title.trim(),
    description: description?.trim() || "",
    priority: priority || "medium",
    category: category || "Cá nhân",
    dueDate: dueDate || null,
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.tasks.unshift(task);
  write(db);
  res.status(201).json({ success: true, data: task, message: "Đã tạo công việc!" });
});

/* ── PUT /api/tasks/:id ── */
app.put("/api/tasks/:id", (req, res) => {
  const db = read();
  const i  = db.tasks.findIndex(t => t.id === req.params.id);
  if (i === -1) return res.status(404).json({ success: false, message: "Không tìm thấy" });
  const { title, description, priority, category, dueDate } = req.body;
  db.tasks[i] = { ...db.tasks[i], ...
    (title       !== undefined && { title: title.trim() }),
    ...(description !== undefined && { description: description.trim() }),
    ...(priority    !== undefined && { priority }),
    ...(category    !== undefined && { category }),
    ...(dueDate     !== undefined && { dueDate: dueDate || null }),
    updatedAt: new Date().toISOString()
  };
  write(db);
  res.json({ success: true, data: db.tasks[i], message: "Đã cập nhật!" });
});

/* ── PATCH /api/tasks/:id/toggle ── */
app.patch("/api/tasks/:id/toggle", (req, res) => {
  const db   = read();
  const task = db.tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ success: false, message: "Không tìm thấy" });
  task.completed = !task.completed;
  task.updatedAt = new Date().toISOString();
  write(db);
  res.json({ success: true, data: task, message: task.completed ? "Hoàn thành!" : "Đã mở lại" });
});

/* ── DELETE /api/tasks/completed/all ── */
app.delete("/api/tasks/completed/all", (req, res) => {
  const db = read();
  const n  = db.tasks.filter(t => t.completed).length;
  db.tasks  = db.tasks.filter(t => !t.completed);
  write(db);
  res.json({ success: true, message: `Đã xoá ${n} công việc hoàn thành` });
});

/* ── DELETE /api/tasks/:id ── */
app.delete("/api/tasks/:id", (req, res) => {
  const db = read();
  const i  = db.tasks.findIndex(t => t.id === req.params.id);
  if (i === -1) return res.status(404).json({ success: false, message: "Không tìm thấy" });
  const [deleted] = db.tasks.splice(i, 1);
  write(db);
  res.json({ success: true, data: deleted, message: "Đã xoá!" });
});

/* ── POST /api/categories ── */
app.post("/api/categories", (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ success: false, message: "Tên không hợp lệ" });
  const db = read();
  if (db.categories.includes(name.trim())) return res.status(400).json({ success: false, message: "Đã tồn tại" });
  db.categories.push(name.trim());
  write(db);
  res.json({ success: true, data: db.categories });
});

/* ── Serve SPA ── */
app.get("*", (_, res) => res.sendFile(path.join(__dirname, "../frontend/index.html")));

app.listen(PORT, () => {
  console.log(`\n✅  TaskFlow đang chạy: http://localhost:${PORT}\n`);
});