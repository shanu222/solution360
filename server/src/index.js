import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { audit, migrate, query, seedAdmin } from "./db.js";
import { getObject, r2Enabled, r2Info, readUrl, removeObject, signUpload } from "./r2.js";

const PORT = Number(process.env.PORT) || 8080;
const JWT_SECRET = process.env.JWT_SECRET;
const PUBLIC_API_URL = (process.env.PUBLIC_API_URL || "").replace(/\/$/, "");
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://www.sustainablesolution360.com,https://sustainablesolution360.com")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("[api] JWT_SECRET must be set to a random string of at least 32 characters.");
  process.exit(1);
}

/** Content sections the admin can edit. Anything else is rejected. */
const CONTENT_KEYS = ["mobileApps", "webPlatforms", "portfolioDomains", "futureDomains", "comingSoonProducts", "company", "profile", "team", "videos", "pitch"];
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_VIDEO = Number(process.env.MAX_VIDEO_MB || 60) * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_R2_VIDEO = Number(process.env.MAX_R2_VIDEO_MB || 2048) * 1024 * 1024;
const MAX_R2_IMAGE = 15 * 1024 * 1024;

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / server-to-server calls (no Origin header), listed origins and local dev.
      if (!origin || ALLOWED_ORIGINS.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: false,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// ---------- helpers ----------
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function requireAdmin(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Sign in required." });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
}

// Simple in-memory login throttle: 8 attempts per 15 minutes per IP.
const attempts = new Map();
function loginThrottle(req, res, next) {
  const now = Date.now();
  const rec = attempts.get(req.ip) || { count: 0, first: now };
  if (now - rec.first > 15 * 60 * 1000) {
    rec.count = 0;
    rec.first = now;
  }
  rec.count += 1;
  attempts.set(req.ip, rec);
  if (rec.count > 8) return res.status(429).json({ error: "Too many sign-in attempts. Try again in 15 minutes." });
  return next();
}

const mediaUrl = (req, id) => `${PUBLIC_API_URL || `${req.protocol}://${req.get("host")}`}/api/media/${id}`;

// ---------- public ----------
app.get("/", (req, res) => res.json({ service: "RTL admin API", status: "ok" }));
app.get("/health", wrap(async (req, res) => {
  await query("SELECT 1");
  res.json({ status: "ok" });
}));

app.get("/api/content", wrap(async (req, res) => {
  const { rows } = await query("SELECT key, data, updated_at FROM site_content");
  const content = {};
  let updatedAt = null;
  for (const row of rows) {
    content[row.key] = row.data;
    if (!updatedAt || row.updated_at > updatedAt) updatedAt = row.updated_at;
  }
  res.setHeader("Cache-Control", "no-cache");
  res.json({ content, updatedAt });
}));

app.get("/api/media/:id", wrap(async (req, res) => {
  const meta = await query("SELECT mime, size, storage, r2_key FROM media WHERE id = $1", [req.params.id]);
  if (!meta.rows.length) return res.status(404).end();
  const { mime, size, storage, r2_key: r2Key } = meta.rows[0];
  if (storage === "r2") {
    if (!r2Enabled) return res.status(503).json({ error: "Cloud storage is not configured." });
    res.setHeader("Access-Control-Allow-Origin", "*");
    // Images are served through the API (same CORS headers as before), so they can be drawn
    // into the company profile PDF/PPTX. Videos go straight to R2, which streams and seeks itself.
    if (mime.startsWith("image/")) {
      const body = await getObject(r2Key);
      res.setHeader("Content-Type", mime);
      res.setHeader("Content-Length", body.length);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      if (mime === "image/svg+xml") res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
      return res.end(body);
    }
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.redirect(302, await readUrl(r2Key));
  }
  res.setHeader("Content-Type", mime);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Accept-Ranges", "bytes");
  if (mime === "image/svg+xml") res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");

  // Byte ranges let browsers seek in videos and start playing before the whole file arrives.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.get("range") || "");
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    end = Math.min(end, size - 1, start + 4 * 1024 * 1024 - 1); // at most 4 MB per request
    if (start >= size || start > end) {
      res.setHeader("Content-Range", `bytes */${size}`);
      return res.status(416).end();
    }
    const { rows } = await query("SELECT substring(data FROM $2 FOR $3) AS chunk FROM media WHERE id = $1", [req.params.id, start + 1, end - start + 1]);
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
    res.setHeader("Content-Length", rows[0].chunk.length);
    return res.end(rows[0].chunk);
  }
  const { rows } = await query("SELECT data FROM media WHERE id = $1", [req.params.id]);
  res.setHeader("Content-Length", rows[0].data.length);
  return res.end(rows[0].data);
}));

// ---------- auth ----------
app.post("/api/admin/login", loginThrottle, wrap(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const { rows } = await query("SELECT id, email, password_hash FROM admin_users WHERE email = $1", [email]);
  const ok = rows.length && (await bcrypt.compare(password, rows[0].password_hash));
  if (!ok) return res.status(401).json({ error: "Email or password is incorrect." });
  attempts.delete(req.ip);
  const token = jwt.sign({ sub: rows[0].id, email: rows[0].email }, JWT_SECRET, { expiresIn: "12h" });
  await audit(email, "login");
  return res.json({ token, email: rows[0].email });
}));

app.get("/api/admin/me", requireAdmin, (req, res) => res.json({ email: req.admin.email }));

app.post("/api/admin/password", requireAdmin, wrap(async (req, res) => {
  const current = String(req.body?.currentPassword || "");
  const next = String(req.body?.newPassword || "");
  if (next.length < 8) return res.status(400).json({ error: "The new password must be at least 8 characters." });
  const { rows } = await query("SELECT password_hash FROM admin_users WHERE id = $1", [req.admin.sub]);
  if (!rows.length || !(await bcrypt.compare(current, rows[0].password_hash))) {
    return res.status(400).json({ error: "The current password is incorrect." });
  }
  await query("UPDATE admin_users SET password_hash = $2, updated_at = now() WHERE id = $1", [req.admin.sub, await bcrypt.hash(next, 12)]);
  await audit(req.admin.email, "password_change");
  return res.json({ ok: true });
}));

// ---------- content ----------
app.get("/api/admin/content", requireAdmin, wrap(async (req, res) => {
  const { rows } = await query("SELECT key, data, updated_at, updated_by FROM site_content");
  res.json({ keys: CONTENT_KEYS, items: rows });
}));

app.put("/api/admin/content/:key", requireAdmin, wrap(async (req, res) => {
  const { key } = req.params;
  if (!CONTENT_KEYS.includes(key)) return res.status(400).json({ error: `Unknown section "${key}".` });
  const data = req.body?.data;
  if (data === undefined || data === null || typeof data !== "object") return res.status(400).json({ error: "Section data must be a JSON object or array." });
  await query(
    `INSERT INTO site_content (key, data, updated_at, updated_by) VALUES ($1, $2, now(), $3)
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now(), updated_by = EXCLUDED.updated_by`,
    [key, JSON.stringify(data), req.admin.email]
  );
  await audit(req.admin.email, "content_update", key);
  return res.json({ ok: true });
}));

// Removing a section makes the website fall back to the built-in defaults for it.
app.delete("/api/admin/content/:key", requireAdmin, wrap(async (req, res) => {
  const { key } = req.params;
  if (!CONTENT_KEYS.includes(key)) return res.status(400).json({ error: `Unknown section "${key}".` });
  await query("DELETE FROM site_content WHERE key = $1", [key]);
  await audit(req.admin.email, "content_reset", key);
  return res.json({ ok: true });
}));

// ---------- media ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: Math.max(MAX_IMAGE, MAX_VIDEO), files: 1 } });

app.post("/api/admin/media", requireAdmin, upload.single("file"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file received." });
  const isImage = IMAGE_TYPES.includes(req.file.mimetype);
  const isVideo = VIDEO_TYPES.includes(req.file.mimetype);
  if (!isImage && !isVideo) return res.status(400).json({ error: "Upload an image (PNG, JPEG, WebP, GIF, SVG) or a video (MP4, WebM, MOV)." });
  if (isImage && req.file.size > MAX_IMAGE) return res.status(400).json({ error: "Images must be 5 MB or smaller." });
  const id = crypto.randomUUID();
  const filename = String(req.file.originalname || "image").slice(0, 200);
  await query("INSERT INTO media (id, filename, mime, size, data, created_by) VALUES ($1, $2, $3, $4, $5, $6)", [
    id, filename, req.file.mimetype, req.file.size, req.file.buffer, req.admin.email,
  ]);
  await audit(req.admin.email, "media_upload", filename);
  return res.json({ id, url: mediaUrl(req, id), filename, size: req.file.size });
}));

app.get("/api/admin/storage", requireAdmin, (req, res) => res.json({ r2: r2Info(), limits: { imageMB: 15, videoMB: Math.round(MAX_R2_VIDEO / 1048576) } }));

// Step 1 of a cloud upload: check the file and return a signed URL to PUT it to R2.
app.post("/api/admin/uploads/sign", requireAdmin, wrap(async (req, res) => {
  if (!r2Enabled) return res.status(400).json({ error: "Cloud storage (Cloudflare R2) is not configured." });
  const filename = String(req.body?.filename || "file").slice(0, 200);
  const mime = String(req.body?.contentType || "");
  const size = Number(req.body?.size || 0);
  const isImage = IMAGE_TYPES.includes(mime);
  const isVideo = VIDEO_TYPES.includes(mime);
  if (!isImage && !isVideo) return res.status(400).json({ error: "Upload an image (PNG, JPEG, WebP, GIF, SVG) or a video (MP4, WebM, MOV)." });
  if (isImage && size > MAX_R2_IMAGE) return res.status(400).json({ error: "Images must be 15 MB or smaller." });
  if (isVideo && size > MAX_R2_VIDEO) return res.status(400).json({ error: `Videos must be ${Math.round(MAX_R2_VIDEO / 1048576)} MB or smaller.` });
  const id = crypto.randomUUID();
  const safe = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-80) || "file";
  const key = `${isVideo ? "videos" : "images"}/${id}-${safe}`;
  const uploadUrl = await signUpload(key, mime);
  return res.json({ id, key, uploadUrl, contentType: mime });
}));

// Step 2: after the browser has uploaded the file, record it in the media library.
app.post("/api/admin/uploads/complete", requireAdmin, wrap(async (req, res) => {
  const { id, key, filename, contentType, size } = req.body || {};
  if (!id || !key || !/^(videos|images)\/[0-9a-f-]{36}-/.test(String(key)) || !String(key).startsWith(`${String(key).split("/")[0]}/${id}-`)) {
    return res.status(400).json({ error: "Invalid upload." });
  }
  await query("INSERT INTO media (id, filename, mime, size, data, storage, r2_key, created_by) VALUES ($1, $2, $3, $4, NULL, 'r2', $5, $6) ON CONFLICT (id) DO NOTHING", [
    id, String(filename || "file").slice(0, 200), String(contentType), Number(size) || 0, key, req.admin.email,
  ]);
  await audit(req.admin.email, "media_upload", String(filename || key));
  return res.json({ id, url: mediaUrl(req, id) });
}));

app.get("/api/admin/media", requireAdmin, wrap(async (req, res) => {
  const { rows } = await query("SELECT id, filename, mime, size, created_at FROM media ORDER BY created_at DESC LIMIT 500");
  res.json({ items: rows.map((r) => ({ ...r, url: mediaUrl(req, r.id) })) });
}));

app.delete("/api/admin/media/:id", requireAdmin, wrap(async (req, res) => {
  const { rows } = await query("DELETE FROM media WHERE id = $1 RETURNING storage, r2_key", [req.params.id]);
  if (rows[0]?.storage === "r2" && r2Enabled) {
    try {
      await removeObject(rows[0].r2_key);
    } catch (err) {
      console.error("[r2] delete failed:", err.message);
    }
  }
  await audit(req.admin.email, "media_delete", req.params.id);
  res.json({ ok: true });
}));

app.get("/api/admin/audit", requireAdmin, wrap(async (req, res) => {
  const { rows } = await query("SELECT email, action, target, at FROM audit_log ORDER BY at DESC LIMIT 100");
  res.json({ items: rows });
}));

// ---------- errors ----------
app.use((req, res) => res.status(404).json({ error: "Not found" }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? `Videos must be ${Math.round(MAX_VIDEO / 1048576)} MB or smaller. For longer videos, upload to YouTube and paste the link.` : err.message });
  }
  console.error("[api]", err);
  return res.status(500).json({ error: "Something went wrong on the server." });
});

(async () => {
  try {
    await migrate();
    await seedAdmin();
  } catch (err) {
    console.error("[api] Database setup failed:", err.message);
    process.exit(1);
  }
  app.listen(PORT, "0.0.0.0", () => console.log(`[api] listening on ${PORT}; uploads stored in ${r2Enabled ? "Cloudflare R2" : "the database"}`));
})();
