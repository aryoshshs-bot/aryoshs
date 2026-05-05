import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import fs from "fs";

const app = express();
const PORT = 3000;

// Initialize Database
const db = new Database("packages.db");

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS packages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    url TEXT NOT NULL,
    thumbnail TEXT,
    uploadDate INTEGER NOT NULL,
    size INTEGER DEFAULT 0,
    authorId TEXT
  )
`);

app.use(express.json());

// API Routes
app.get("/api/packages", (req, res) => {
  try {
    const packages = db.prepare("SELECT * FROM packages ORDER BY uploadDate DESC").all();
    res.json(packages);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/packages", (req, res) => {
  try {
    const pkg = req.body;
    const insert = db.prepare(`
      INSERT INTO packages (id, title, description, url, thumbnail, uploadDate, size, authorId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    insert.run(
      pkg.id,
      pkg.title,
      pkg.description || null,
      pkg.url,
      pkg.thumbnail || null,
      pkg.uploadDate,
      pkg.size || 0,
      pkg.authorId || 'anonymous'
    );
    
    res.status(201).json(pkg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/packages/:id", (req, res) => {
  try {
    const { id } = req.params;
    db.prepare("DELETE FROM packages WHERE id = ?").run(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
