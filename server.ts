import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("hostelops.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT CHECK(role IN ('student', 'admin')),
    full_name TEXT,
    email TEXT,
    phone TEXT
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    category TEXT,
    description TEXT,
    room_number TEXT,
    block TEXT,
    priority TEXT CHECK(priority IN ('low', 'medium', 'high')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'in-progress', 'resolved', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER,
    status TEXT,
    comment TEXT,
    admin_id INTEGER,
    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(complaint_id) REFERENCES complaints(id),
    FOREIGN KEY(admin_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Routes
  app.post("/api/register", (req, res) => {
    const { username, password, role } = req.body;
    try {
      const stmt = db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)");
      const info = stmt.run(username, password, role || 'student');
      res.json({ id: info.lastInsertRowid, username, role: role || 'student' });
    } catch (err: any) {
      res.status(400).json({ error: "Username already exists" });
    }
  });

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password) as any;
    if (user) {
      res.json({ 
        id: user.id, 
        username: user.username, 
        role: user.role,
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.put("/api/users/:id", (req, res) => {
    const { full_name, email, phone } = req.body;
    try {
      const stmt = db.prepare("UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?");
      stmt.run(full_name, email, phone, req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Complaint Routes
  app.post("/api/complaints", (req, res) => {
    const { student_id, category, description, priority, room_number, block } = req.body;
    const stmt = db.prepare("INSERT INTO complaints (student_id, category, description, priority, room_number, block) VALUES (?, ?, ?, ?, ?, ?)");
    const info = stmt.run(student_id, category, description, priority, room_number, block);
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/complaints/student/:id", (req, res) => {
    const complaints = db.prepare("SELECT * FROM complaints WHERE student_id = ? ORDER BY created_at DESC").all(req.params.id);
    res.json(complaints);
  });

  app.get("/api/complaints/admin", (req, res) => {
    const complaints = db.prepare(`
      SELECT c.*, u.username as student_name 
      FROM complaints c 
      JOIN users u ON c.student_id = u.id 
      ORDER BY created_at DESC
    `).all();
    res.json(complaints);
  });

  app.patch("/api/complaints/:id/status", (req, res) => {
    const { status, admin_id, comment } = req.body;
    const updateStmt = db.prepare("UPDATE complaints SET status = ? WHERE id = ?");
    updateStmt.run(status, req.params.id);

    if (admin_id) {
      const historyStmt = db.prepare("INSERT INTO complaint_history (complaint_id, status, admin_id, comment) VALUES (?, ?, ?, ?)");
      historyStmt.run(req.params.id, status, admin_id, comment || '');
    }

    res.json({ success: true });
  });

  app.get("/api/complaints/:id/history", (req, res) => {
    const history = db.prepare(`
      SELECT h.*, u.username as admin_name 
      FROM complaint_history h 
      JOIN users u ON h.admin_id = u.id 
      WHERE h.complaint_id = ? 
      ORDER BY h.changed_at DESC
    `).all(req.params.id);
    res.json(history);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
