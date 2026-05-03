# ⚡ TaskFlow — Quản lý công việc

Ứng dụng quản lý công việc full-stack đẹp mắt, xây dựng với **Node.js + Express** (backend) và **HTML/CSS/JS thuần** (frontend).

---

## 🚀 Tính năng

- ✅ Thêm / Sửa / Xoá công việc
- ✅ Đánh dấu hoàn thành
- ✅ Phân loại theo **ưu tiên** (Cao / Trung bình / Thấp)
- ✅ **Danh mục** tuỳ chỉnh
- ✅ **Hạn chót** với cảnh báo quá hạn
- ✅ Lọc theo trạng thái, ưu tiên, danh mục
- ✅ Tìm kiếm real-time
- ✅ Sắp xếp theo nhiều tiêu chí
- ✅ Dashboard thống kê + thanh tiến độ
- ✅ Toast notifications
- ✅ Phím tắt: `Ctrl+N` thêm việc, `Esc` đóng modal

---

## 📁 Cấu trúc dự án

```
task-manager/
├── backend/
│   ├── server.js       # Express API server
│   ├── package.json    # Dependencies
│   └── data.json       # Database (tự tạo khi chạy)
├── frontend/
│   ├── index.html      # Giao diện chính
│   ├── css/
│   │   └── style.css   # Styles
│   └── js/
│       └── app.js      # Logic frontend
├── .gitignore
└── README.md
```

---

## ⚙️ Cách cài đặt & chạy

### 1. Cài đặt Node.js
Tải về tại: https://nodejs.org (chọn phiên bản LTS)

### 2. Cài dependencies
```bash
cd task-manager/backend
npm install
```

### 3. Chạy server
```bash
# Chạy thường:
npm start

# Hoặc chạy với auto-reload (dev mode):
npm run dev
```

### 4. Mở trình duyệt
Truy cập: **http://localhost:3000**

---

## 🌐 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/tasks` | Lấy danh sách công việc |
| POST | `/api/tasks` | Tạo công việc mới |
| PUT | `/api/tasks/:id` | Cập nhật công việc |
| PATCH | `/api/tasks/:id/toggle` | Đổi trạng thái hoàn thành |
| DELETE | `/api/tasks/:id` | Xoá công việc |
| GET | `/api/stats` | Thống kê |
| GET | `/api/categories` | Danh sách danh mục |
| POST | `/api/categories` | Thêm danh mục |
| DELETE | `/api/tasks/completed/all` | Xoá việc đã hoàn thành |

### Query params cho GET /api/tasks:
- `status` = `active` | `completed`
- `priority` = `high` | `medium` | `low`
- `category` = tên danh mục
- `search` = từ khoá tìm kiếm

---

## 📤 Upload lên GitHub

### Bước 1: Tạo repo trên GitHub
1. Đăng nhập github.com
2. Click **New repository**
3. Đặt tên: `task-manager`
4. Click **Create repository**

### Bước 2: Khởi tạo Git và push
```bash
# Từ thư mục gốc task-manager/
git init
git add .
git commit -m "feat: initial commit - TaskFlow app"

# Kết nối với GitHub (thay YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/task-manager.git
git branch -M main
git push -u origin main
```

### Bước 3: Các lần sau khi có thay đổi
```bash
git add .
git commit -m "feat: mô tả thay đổi của bạn"
git push
```

---

## 🔧 Phím tắt

| Phím | Chức năng |
|------|-----------|
| `Ctrl + N` | Thêm công việc mới |
| `Esc` | Đóng modal |
| `Enter` | Lưu công việc (khi modal mở) |

---

## 🛠 Tech Stack

- **Backend**: Node.js, Express, UUID
- **Frontend**: HTML5, CSS3, Vanilla JS
- **Database**: JSON file (không cần cài DB)
- **Font**: Syne + DM Sans (Google Fonts)
