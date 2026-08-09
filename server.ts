import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("hostelops.db");

// Enable WAL mode for better concurrency and performance
db.pragma('journal_mode = WAL');

// Initialize & Migrate Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usn TEXT UNIQUE,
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
    usn TEXT,
    student_name TEXT,
    category TEXT,
    description TEXT,
    room_number TEXT,
    block TEXT,
    priority TEXT CHECK(priority IN ('low', 'medium', 'high')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'under-review', 'in-progress', 'resolved', 'rejected')),
    assigned_staff TEXT DEFAULT 'Unassigned',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS complaint_joins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER,
    student_id INTEGER,
    usn TEXT,
    full_name TEXT,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(complaint_id, student_id),
    FOREIGN KEY(complaint_id) REFERENCES complaints(id),
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER,
    status TEXT,
    comment TEXT,
    assigned_staff TEXT,
    admin_id INTEGER,
    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(complaint_id) REFERENCES complaints(id),
    FOREIGN KEY(admin_id) REFERENCES users(id)
  );
`);

// Safe Column Migrations for Existing Databases
const addColumnSafe = (table: string, columnDef: string) => {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`);
  } catch (e) {
    // Column already exists
  }
};

addColumnSafe("users", "usn TEXT UNIQUE");
addColumnSafe("users", "full_name TEXT");
addColumnSafe("users", "email TEXT");
addColumnSafe("users", "phone TEXT");

addColumnSafe("complaints", "usn TEXT");
addColumnSafe("complaints", "student_name TEXT");
addColumnSafe("complaints", "assigned_staff TEXT DEFAULT 'Unassigned'");

// Seed Initial Admin and Sample Data if empty
try {
  const adminCount = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get() as any).count;
  if (adminCount === 0) {
    db.prepare(`
      INSERT INTO users (usn, username, password, role, full_name, email, phone)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('ADM001', 'admin', 'admin123', 'admin', 'System Administrator', 'admin@hostelops.edu', '9876543210');
    console.log("Seeded default admin user (USN: ADM001 / Pass: admin123)");
  }

  const studentCount = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'").get() as any).count;
  if (studentCount === 0) {
    const student1 = db.prepare(`
      INSERT INTO users (usn, username, password, role, full_name, email, phone)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('1RV21CS001', '1rv21cs001', 'student123', 'student', 'Aarav Sharma', 'aarav@student.edu', '9123456789');

    const student2 = db.prepare(`
      INSERT INTO users (usn, username, password, role, full_name, email, phone)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('1RV21CS042', '1rv21cs042', 'student123', 'student', 'Ananya Patel', 'ananya@student.edu', '9812345678');

    const s1Id = student1.lastInsertRowid;
    const s2Id = student2.lastInsertRowid;

    // Seed realistic initial complaints
    const c1 = db.prepare(`
      INSERT INTO complaints (student_id, usn, student_name, category, description, room_number, block, priority, status, assigned_staff)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(s1Id, '1RV21CS001', 'Aarav Sharma', 'Plumbing', 'Water leakage from bathroom flush tank causing floor flooding.', '204', 'Block A', 'high', 'in-progress', 'Mike Smith (Plumber)');

    const c2 = db.prepare(`
      INSERT INTO complaints (student_id, usn, student_name, category, description, room_number, block, priority, status, assigned_staff)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(s2Id, '1RV21CS042', 'Ananya Patel', 'Internet', 'Wi-Fi router on 3rd floor disconnected and showing red light.', '312', 'Block B', 'medium', 'under-review', 'Sam Wilson (IT & Wi-Fi)');

    db.prepare(`
      INSERT INTO complaints (student_id, usn, student_name, category, description, room_number, block, priority, status, assigned_staff)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(s1Id, '1RV21CS001', 'Aarav Sharma', 'Electrical', 'Ceiling fan making loud squeaking noise and operating at very low speed.', '204', 'Block A', 'low', 'pending', 'Unassigned');

    // Add sample join
    db.prepare(`
      INSERT OR IGNORE INTO complaint_joins (complaint_id, student_id, usn, full_name)
      VALUES (?, ?, ?, ?)
    `).run(c1.lastInsertRowid, s2Id, '1RV21CS042', 'Ananya Patel');

    // Add sample history
    db.prepare(`
      INSERT INTO complaint_history (complaint_id, status, comment, assigned_staff, admin_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(c1.lastInsertRowid, 'in-progress', 'Assigned plumber Mike to inspect water pipeline.', 'Mike Smith (Plumber)', 1);

    console.log("Seeded initial sample students and complaints.");
  }
} catch (e) {
  console.error("Seeding warning:", e);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- AUTHENTICATION ROUTES ---

  // Student & Admin Registration
  app.post("/api/register", (req, res) => {
    let { usn, full_name, password, role, email, phone } = req.body;

    role = role || 'student';
    usn = (usn || '').trim().toUpperCase();
    full_name = (full_name || '').trim();
    password = (password || '').trim();

    // Validations
    if (role === 'student' && (!usn || usn.length < 3)) {
      return res.status(400).json({ error: "A valid University Seat Number (USN) / Student ID is required." });
    }
    if (!full_name || full_name.length < 2) {
      return res.status(400).json({ error: "Full name must be at least 2 characters long." });
    }
    if (!password || password.length < 4) {
      return res.status(400).json({ error: "Password must be at least 4 characters long." });
    }

    // Check USN uniqueness
    if (usn) {
      const existingUser = db.prepare("SELECT id FROM users WHERE UPPER(usn) = ?").get(usn);
      if (existingUser) {
        return res.status(400).json({ error: `A student with USN '${usn}' is already registered. Please log in instead.` });
      }
    }

    const username = usn ? usn.toLowerCase() : full_name.toLowerCase().replace(/\s+/g, '_');

    try {
      const stmt = db.prepare(`
        INSERT INTO users (usn, username, password, role, full_name, email, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const info = stmt.run(usn || username, username, password, role, full_name, email || '', phone || '');

      res.json({
        id: info.lastInsertRowid,
        usn: usn || username,
        username,
        full_name,
        role,
        email: email || '',
        phone: phone || ''
      });
    } catch (err: any) {
      console.error("Register Error:", err);
      res.status(400).json({ error: "Registration failed. Username or USN may already exist." });
    }
  });

  // Login
  app.post("/api/login", (req, res) => {
    let { username, password } = req.body;
    username = (username || '').trim();
    password = (password || '').trim();

    if (!username || !password) {
      return res.status(400).json({ error: "Please enter both USN/Username and Password." });
    }

    const user = db.prepare(`
      SELECT * FROM users 
      WHERE (UPPER(usn) = UPPER(?) OR LOWER(username) = LOWER(?)) 
      AND password = ?
    `).get(username, username, password) as any;

    if (user) {
      res.json({
        id: user.id,
        usn: user.usn || user.username,
        username: user.username,
        full_name: user.full_name || user.username,
        role: user.role,
        email: user.email || '',
        phone: user.phone || ''
      });
    } else {
      res.status(401).json({ error: "Invalid USN/Username or Password." });
    }
  });

  // Reset Password (Verify USN + Full Name)
  app.post("/api/reset-password", (req, res) => {
    let { usn, full_name, new_password } = req.body;
    usn = (usn || '').trim();
    full_name = (full_name || '').trim();
    new_password = (new_password || '').trim();

    if (!usn || !full_name || !new_password) {
      return res.status(400).json({ error: "Please provide your USN, Registered Full Name, and New Password." });
    }

    if (new_password.length < 4) {
      return res.status(400).json({ error: "New password must be at least 4 characters long." });
    }

    try {
      const user = db.prepare(`
        SELECT * FROM users WHERE UPPER(usn) = UPPER(?) AND LOWER(full_name) = LOWER(?)
      `).get(usn, full_name) as any;

      if (!user) {
        return res.status(404).json({ error: "No student account matched this USN and Full Name combination." });
      }

      db.prepare("UPDATE users SET password = ? WHERE id = ?").run(new_password, user.id);
      res.json({ success: true, message: "Password reset successfully! You can now sign in with your new password." });
    } catch (err: any) {
      console.error("Reset Password Error:", err);
      res.status(500).json({ error: "Failed to reset password." });
    }
  });

  // Update Profile
  app.put("/api/users/:id", (req, res) => {
    const { full_name, email, phone } = req.body;
    try {
      const stmt = db.prepare("UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?");
      stmt.run(full_name || '', email || '', phone || '', req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to update profile." });
    }
  });

  // --- PUBLIC & COMPLAINT ROUTES ---

  // Public Dashboard Complaints List (No Auth Required)
  app.get("/api/complaints/public", (req, res) => {
    const userId = req.query.user_id ? Number(req.query.user_id) : null;

    try {
      const complaints = db.prepare(`
        SELECT c.*, 
               COALESCE(u.full_name, u.username, c.student_name) as student_name,
               COALESCE(u.usn, c.usn) as usn
        FROM complaints c
        LEFT JOIN users u ON c.student_id = u.id
        ORDER BY 
          CASE c.priority 
            WHEN 'high' THEN 1 
            WHEN 'medium' THEN 2 
            WHEN 'low' THEN 3 
          END ASC, 
          c.created_at DESC
      `).all() as any[];

      const joins = db.prepare("SELECT complaint_id, student_id, usn, full_name, joined_at FROM complaint_joins").all() as any[];

      const formatted = complaints.map(c => {
        const cJoins = joins.filter(j => j.complaint_id === c.id);
        const joinedStudents = cJoins.map(j => ({
          id: j.student_id,
          usn: j.usn,
          full_name: j.full_name,
          joined_at: j.joined_at
        }));

        const isCreator = userId ? c.student_id === userId : false;
        const isJoined = userId ? cJoins.some(j => j.student_id === userId) : false;

        return {
          ...c,
          joined_count: 1 + joinedStudents.length, // Creator + Joined Students
          joined_students: joinedStudents,
          is_joined_by_user: isCreator || isJoined
        };
      });

      res.json(formatted);
    } catch (err: any) {
      console.error("Fetch Public Complaints Error:", err);
      res.status(500).json({ error: "Failed to fetch public complaints." });
    }
  });

  // Create New Complaint (With Validation & Duplicate Prevention)
  app.post("/api/complaints", (req, res) => {
    let { student_id, usn, student_name, category, description, priority, room_number, block } = req.body;

    block = (block || '').trim();
    room_number = (room_number || '').trim();
    description = (description || '').trim();
    category = (category || 'Other').trim();
    priority = priority || 'medium';

    // Strict Validations
    if (!student_id) {
      return res.status(401).json({ error: "User authentication required to submit a complaint." });
    }
    if (!block) {
      return res.status(400).json({ error: "Hostel Block name is required (e.g. Block A, Godavari)." });
    }
    if (!room_number) {
      return res.status(400).json({ error: "Valid Room Number is required (e.g. 102, 304B)." });
    }
    if (!description || description.length < 8) {
      return res.status(400).json({ error: "Description must be at least 8 characters long describing the issue clearly." });
    }

    try {
      // Check for active Duplicate Complaints in same Block, Room & Category
      const duplicate = db.prepare(`
        SELECT id, category, block, room_number, status 
        FROM complaints 
        WHERE LOWER(block) = LOWER(?) 
          AND LOWER(room_number) = LOWER(?) 
          AND category = ? 
          AND status IN ('pending', 'under-review', 'in-progress')
      `).get(block, room_number, category) as any;

      if (duplicate) {
        return res.status(409).json({
          error: `An active complaint for ${category} already exists in ${block}, Room ${room_number} (Complaint #${duplicate.id}). Please join the existing complaint from the Public Dashboard instead of re-reporting!`,
          duplicate_id: duplicate.id
        });
      }

      // Fetch user details if not provided
      if (!student_name || !usn) {
        const u = db.prepare("SELECT usn, full_name, username FROM users WHERE id = ?").get(student_id) as any;
        if (u) {
          usn = usn || u.usn || u.username;
          student_name = student_name || u.full_name || u.username;
        }
      }

      const stmt = db.prepare(`
        INSERT INTO complaints (student_id, usn, student_name, category, description, room_number, block, priority, status, assigned_staff)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'Unassigned')
      `);
      const info = stmt.run(student_id, usn || '', student_name || 'Student', category, description, room_number, block, priority);

      const complaintId = info.lastInsertRowid;

      // Log initial history entry
      db.prepare(`
        INSERT INTO complaint_history (complaint_id, status, comment, assigned_staff, admin_id)
        VALUES (?, 'pending', 'Complaint submitted by student.', 'Unassigned', NULL)
      `).run(complaintId);

      res.json({
        success: true,
        id: complaintId,
        message: `Complaint #${complaintId} successfully registered and saved in database.`
      });
    } catch (err: any) {
      console.error("Create Complaint Error:", err);
      res.status(500).json({ error: "Failed to save complaint to database. Please try again." });
    }
  });

  // Join Existing Complaint ("Me Too" / Affected Student)
  app.post("/api/complaints/:id/join", (req, res) => {
    const complaintId = Number(req.params.id);
    let { student_id, usn, full_name } = req.body;

    if (!student_id) {
      return res.status(401).json({ error: "Please log in to join an existing complaint." });
    }

    const complaint = db.prepare("SELECT id, student_id, status FROM complaints WHERE id = ?").get(complaintId) as any;
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found." });
    }

    if (complaint.student_id === student_id) {
      return res.status(400).json({ error: "You are the original creator of this complaint." });
    }

    if (!usn || !full_name) {
      const u = db.prepare("SELECT usn, full_name, username FROM users WHERE id = ?").get(student_id) as any;
      if (u) {
        usn = usn || u.usn || u.username;
        full_name = full_name || u.full_name || u.username;
      }
    }

    try {
      db.prepare(`
        INSERT INTO complaint_joins (complaint_id, student_id, usn, full_name)
        VALUES (?, ?, ?, ?)
      `).run(complaintId, student_id, usn || '', full_name || '');

      res.json({ success: true, message: "Successfully registered as an affected student for this complaint." });
    } catch (err: any) {
      if (err.message && err.message.includes("UNIQUE")) {
        return res.status(400).json({ error: "You have already joined this complaint." });
      }
      console.error("Join Complaint Error:", err);
      res.status(500).json({ error: "Failed to join complaint." });
    }
  });

  // Student Complaints (Created or Joined)
  app.get("/api/complaints/student/:id", (req, res) => {
    const studentId = Number(req.params.id);
    try {
      const complaints = db.prepare(`
        SELECT c.*, 
               COALESCE(u.full_name, c.student_name) as student_name,
               COALESCE(u.usn, c.usn) as usn
        FROM complaints c
        LEFT JOIN users u ON c.student_id = u.id
        WHERE c.student_id = ? 
           OR c.id IN (SELECT complaint_id FROM complaint_joins WHERE student_id = ?)
        ORDER BY c.created_at DESC
      `).all(studentId, studentId) as any[];

      const joins = db.prepare("SELECT complaint_id, student_id, usn, full_name, joined_at FROM complaint_joins").all() as any[];

      const formatted = complaints.map(c => {
        const cJoins = joins.filter(j => j.complaint_id === c.id);
        return {
          ...c,
          joined_count: 1 + cJoins.length,
          joined_students: cJoins,
          is_joined_by_user: true
        };
      });

      res.json(formatted);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch student complaints." });
    }
  });

  // Admin All Complaints
  app.get("/api/complaints/admin", (req, res) => {
    try {
      const complaints = db.prepare(`
        SELECT c.*, 
               COALESCE(u.full_name, u.username, c.student_name) as student_name,
               COALESCE(u.usn, c.usn) as usn
        FROM complaints c 
        LEFT JOIN users u ON c.student_id = u.id 
        ORDER BY 
          CASE c.priority 
            WHEN 'high' THEN 1 
            WHEN 'medium' THEN 2 
            WHEN 'low' THEN 3 
          END ASC, 
          c.created_at DESC
      `).all() as any[];

      const joins = db.prepare("SELECT complaint_id, student_id, usn, full_name, joined_at FROM complaint_joins").all() as any[];

      const formatted = complaints.map(c => {
        const cJoins = joins.filter(j => j.complaint_id === c.id);
        return {
          ...c,
          joined_count: 1 + cJoins.length,
          joined_students: cJoins
        };
      });

      res.json(formatted);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch admin complaints." });
    }
  });

  // Bulk Update Status & Assigned Staff (Admin Only)
  app.post("/api/complaints/bulk-update", (req, res) => {
    const { complaint_ids, status, admin_id, comment, assigned_staff } = req.body;

    if (!Array.isArray(complaint_ids) || complaint_ids.length === 0) {
      return res.status(400).json({ error: "Please provide a non-empty array of complaint_ids." });
    }

    const allowedStatuses = ['pending', 'under-review', 'in-progress', 'resolved', 'rejected'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status value provided." });
    }

    try {
      const updateStmt = db.prepare("UPDATE complaints SET status = COALESCE(?, status), assigned_staff = COALESCE(?, assigned_staff) WHERE id = ?");
      const historyStmt = db.prepare(`
        INSERT INTO complaint_history (complaint_id, status, comment, assigned_staff, admin_id)
        VALUES (?, ?, ?, ?, ?)
      `);

      const transaction = db.transaction((ids: number[]) => {
        let updatedCount = 0;
        for (const id of ids) {
          const existing = db.prepare("SELECT * FROM complaints WHERE id = ?").get(id) as any;
          if (!existing) continue;

          const newStatus = status || existing.status;
          const newStaff = assigned_staff !== undefined && assigned_staff !== null ? assigned_staff : existing.assigned_staff;

          updateStmt.run(status || null, (assigned_staff !== undefined && assigned_staff !== null) ? assigned_staff : null, id);

          const autoComment = comment || (
            status && assigned_staff 
              ? `Bulk updated status to '${status}' and assigned to '${assigned_staff}'` 
              : status 
                ? `Bulk updated status to '${status}'` 
                : `Bulk assigned to '${assigned_staff}'`
          );

          historyStmt.run(id, newStatus, autoComment, newStaff, admin_id || null);
          updatedCount++;
        }
        return updatedCount;
      });

      const count = transaction(complaint_ids);
      res.json({ success: true, count, message: `Successfully updated ${count} complaint(s).` });
    } catch (err: any) {
      console.error("Bulk Update Error:", err);
      res.status(500).json({ error: "Failed to perform bulk update." });
    }
  });

  // Update Status & Assigned Staff (Admin Only)
  app.patch("/api/complaints/:id/status", (req, res) => {
    const complaintId = Number(req.params.id);
    const { status, admin_id, comment, assigned_staff } = req.body;

    const allowedStatuses = ['pending', 'under-review', 'in-progress', 'resolved', 'rejected'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status value provided." });
    }

    try {
      const existing = db.prepare("SELECT * FROM complaints WHERE id = ?").get(complaintId) as any;
      if (!existing) {
        return res.status(404).json({ error: "Complaint not found." });
      }

      const newStatus = status || existing.status;
      const newStaff = assigned_staff !== undefined ? assigned_staff : existing.assigned_staff;

      db.prepare("UPDATE complaints SET status = ?, assigned_staff = ? WHERE id = ?").run(newStatus, newStaff, complaintId);

      // Record in audit log history
      db.prepare(`
        INSERT INTO complaint_history (complaint_id, status, comment, assigned_staff, admin_id)
        VALUES (?, ?, ?, ?, ?)
      `).run(complaintId, newStatus, comment || (assigned_staff ? `Assigned to ${assigned_staff}` : `Status updated to ${newStatus}`), newStaff, admin_id || null);

      res.json({ success: true, message: "Complaint updated successfully." });
    } catch (err: any) {
      console.error("Update Status Error:", err);
      res.status(500).json({ error: "Failed to update complaint status." });
    }
  });

  // Get Complaint Audit Trail History
  app.get("/api/complaints/:id/history", (req, res) => {
    try {
      const history = db.prepare(`
        SELECT h.*, 
               COALESCE(u.full_name, u.username, 'System Admin') as admin_name 
        FROM complaint_history h 
        LEFT JOIN users u ON h.admin_id = u.id 
        WHERE h.complaint_id = ? 
        ORDER BY h.changed_at DESC
      `).all(req.params.id);

      res.json(history);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch complaint history." });
    }
  });

  // Vite Middleware for Development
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
