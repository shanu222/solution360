/**
 * Company profile as a 16:9 document, built from the website's current data.
 * The same page model is rendered to PDF (jsPDF) and to PowerPoint (pptxgenjs), so both
 * formats always match. Units are inches; the page is 13.333 × 7.5.
 */
import { capabilities, contact, corporateFacts, team } from "../data/company";
import { mobileApps } from "../data/mobileApps";
import { deploymentPlatforms, domains, getDeployments, STATUS } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";
import { profileSettings } from "../content/liveContent";
import { getCompanyStats } from "../content/stats";
import { groupTeam } from "../components/TeamSection";

export const W = 13.333;
export const H = 7.5;
export const MX = 0.65; // side margin
export const CW = W - MX * 2;

export const C = {
  navy: "0C2340",
  navy2: "13315C",
  accent: "0D9488",
  accentSoft: "E3F4F1",
  blue: "1D4ED8",
  ink: "1E2228",
  muted: "5F6B7A",
  soft: "F4F7FA",
  rule: "DCE3EA",
  white: "FFFFFF",
  paleOnNavy: "B9CCE3",
};

export const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return String(url || "");
  }
};
export const initials = (name) =>
  String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
export const clip = (s, n) => {
  const t = String(s || "").trim();
  return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t;
};

// ---------------- image loading ----------------
const cache = new Map();
async function decode(src) {
  if (!src) return null;
  if (cache.has(src)) return cache.get(src);
  const p = (async () => {
    try {
      const res = await fetch(src, { mode: "cors" });
      if (!res.ok) return null;
      return await createImageBitmap(await res.blob());
    } catch {
      return null;
    }
  })();
  cache.set(src, p);
  return p;
}

/** Returns an image element sized for its box: "cover" crops to fill, "contain" fits inside. */
export async function img(src, x, y, w, h, { fit = "contain", png = false, maxPx = 1400 } = {}) {
  const bmp = await decode(src);
  if (!bmp) return null;
  const boxR = w / h;
  const imgR = bmp.width / bmp.height;
  let sx = 0;
  let sy = 0;
  let sw = bmp.width;
  let sh = bmp.height;
  let dx = x;
  let dy = y;
  let dw = w;
  let dh = h;
  if (fit === "cover") {
    if (imgR > boxR) {
      sw = bmp.height * boxR;
      sx = (bmp.width - sw) / 2;
    } else {
      sh = bmp.width / boxR;
      sy = (bmp.height - sh) / 2;
    }
  } else if (imgR > boxR) {
    dh = w / imgR;
    dy = y + (h - dh) / 2;
  } else {
    dw = h * imgR;
    dx = x + (w - dw) / 2;
  }
  const scale = Math.min(1, maxPx / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d");
  if (!png) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return { type: "image", x: dx, y: dy, w: dw, h: dh, data: canvas.toDataURL(png ? "image/png" : "image/jpeg", 0.9), png };
}

// ---------------- element helpers ----------------
export const rect = (x, y, w, h, fill, line) => ({ type: "rect", x, y, w, h, fill, line });
export const circle = (x, y, d, fill) => ({ type: "circle", x, y, w: d, h: d, fill });
export const line = (x1, y1, x2, y2, color = C.rule, width = 0.75) => ({ type: "line", x: x1, y: y1, x2, y2, color, width });
export const text = (s, x, y, w, h, o = {}) => ({ type: "text", text: String(s ?? ""), x, y, w, h, size: 11, color: C.ink, bold: false, italic: false, align: "left", lh: 1.25, ...o });

// ---------------- page templates ----------------
export function contentPage(pages, sectionNo, sectionTitle, title, lead) {
  const page = { section: sectionTitle, els: [] };
  const e = page.els;
  e.push(rect(0, 0, W, H, C.white));
  e.push(rect(0, 0, 0.12, H, C.navy));
  e.push(text(`${String(sectionNo).padStart(2, "0")}   ${sectionTitle.toUpperCase()}`, MX, 0.42, 8, 0.25, { size: 9, bold: true, color: C.accent, charSpacing: 1.5 }));
  e.push(text(title, MX, 0.68, CW, 0.6, { size: 26, bold: true, color: C.navy }));
  e.push(rect(MX, 1.32, 0.6, 0.05, C.accent));
  if (lead) e.push(text(lead, MX, 1.5, 9.5, 0.5, { size: 12, color: C.muted }));
  pages.push(page);
  return page;
}

export function footer(page, n, year, label = "Company Profile") {
  const e = page.els;
  e.push(line(MX, H - 0.48, W - MX, H - 0.48));
  e.push(text(`Resilience Technologies Labs  ·  ${label} ${year}`, MX, H - 0.4, 7, 0.25, { size: 8.5, color: C.muted }));
  e.push(text(String(n), W - MX - 1, H - 0.4, 1, 0.25, { size: 8.5, color: C.muted, align: "right" }));
}

export function tableEls(x, y, cols, rows, { head, rowH = 0.36, size = 10, zebra = true } = {}) {
  const els = [];
  const total = cols.reduce((a, b) => a + b, 0);
  let cy = y;
  const draw = (cells, kind, i) => {
    const fill = kind === "head" ? C.navy : kind === "group" ? C.accentSoft : zebra && i % 2 === 0 ? C.soft : C.white;
    els.push(rect(x, cy, total, rowH, fill));
    let cx = x;
    cells.forEach((c, k) => {
      const color = kind === "head" ? C.white : kind === "group" ? C.accent : k === 0 ? C.navy : C.ink;
      els.push(text(c, cx + 0.12, cy + (rowH - size / 72 * 1.2) / 2, cols[k] - 0.2, rowH, { size, bold: kind !== "row" || k === 0, color }));
      cx += cols[k];
    });
    if (kind === "row") els.push(line(x, cy + rowH, x + total, cy + rowH, C.rule, 0.5));
    cy += rowH;
  };
  if (head) draw(head, "head", 0);
  rows.forEach((r, i) => draw(r.cells || r, r.group ? "group" : "row", i));
  return { els, bottom: cy };
}

// ---------------- build ----------------
export async function buildProfileDeck() {
  const S = profileSettings;
  const now = new Date();
  const year = now.getFullYear();
  const monthYear = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const stats = getCompanyStats();
  const fact = (re) => corporateFacts.find((f) => re.test(f.label))?.value;
  const cui = fact(/CUI|Unique/i);
  const incorporated = fact(/Incorporat/i);
  const legalName = fact(/Company name/i) || "Resilience Technologies Labs (SMC-Private) Limited";
  const email = S.contactEmail || contact.email;

  const liveDomains = domains
    .map((d) => ({ ...d, live: (d.applications || []).filter((a) => a.status === STATUS.LIVE) }))
    .filter((d) => d.live.length);
  const teamGroups = groupTeam(team, "profile");
  const staff = teamGroups.filter((g) => g.group !== "Interns").flatMap((g) => g.members);
  const interns = teamGroups.find((g) => g.group === "Interns")?.members || [];
  const apps = mobileApps.filter((a) => a.release !== "testing");
  const testingApps = mobileApps.filter((a) => a.release === "testing");
  const shown = new Set([...webPlatforms.map((w) => norm(w.name)), ...mobileApps.flatMap((m) => [norm(m.name), norm(m.fullName)])]);
  const others = liveDomains.flatMap((d) => d.live).filter((a) => a.href && !/play\.google|apps\.apple/.test(a.href) && !shown.has(norm(a.name)));

  // Section list (used for the contents page and numbering).
  const sections = [
    "About us",
    "What we do",
    staff.length || interns.length ? "Our team" : null,
    "Corporate information",
    "Product portfolio",
    apps.length || testingApps.length ? "Mobile applications" : null,
    webPlatforms.length ? "Web platforms" : null,
    others.length ? "Other products" : null,
    "Contact",
  ].filter(Boolean);
  const num = (name) => sections.indexOf(name) + 1;
  const pages = [];

  // ---------- 1. Cover ----------
  {
    const e = [];
    e.push(rect(0, 0, W, H, C.navy));
    e.push(rect(0, H - 0.14, W, 0.14, C.accent));
    const logo = await img("/logo.png", 0.8, 0.75, 1.15, 1.15, { png: true, maxPx: 600 });
    if (logo) e.push(logo);
    e.push(text(`COMPANY PROFILE  ${year}`, 0.8, 2.55, 6, 0.3, { size: 11, bold: true, color: "5FD9BF", charSpacing: 2 }));
    e.push(text("Resilience\nTechnologies Labs", 0.8, 2.95, 7, 1.7, { size: 44, bold: true, color: C.white, lh: 1.05 }));
    e.push(text("(SMC-Private) Limited", 0.8, 4.62, 6, 0.35, { size: 14, color: C.paleOnNavy }));
    e.push(text(S.tagline, 0.8, 5.15, 6.6, 0.7, { size: 15, italic: true, color: C.white }));
    const facts = [
      ["Incorporated", incorporated || String(year)],
      ["Registration", cui ? `SECP · CUI ${cui}` : "SECP"],
      ["Head office", "Islamabad, Pakistan"],
    ];
    facts.forEach(([k, v], i) => {
      const x = 0.8 + i * 2.35;
      e.push(text(k.toUpperCase(), x, 6.2, 2.2, 0.22, { size: 8, bold: true, color: "5FD9BF", charSpacing: 1 }));
      e.push(text(v, x, 6.45, 2.25, 0.3, { size: 11, color: C.white }));
    });
    // Product screens on the right.
    const shots = apps.filter((a) => a.screens?.length).slice(0, 3);
    const pw = 1.62;
    const ph = 3.3;
    const pos = [
      [8.15, 1.95],
      [9.95, 1.2],
      [11.75, 1.95],
    ];
    for (let i = 0; i < shots.length; i += 1) {
      const [x, y] = pos[i];
      e.push(rect(x - 0.06, y - 0.06, pw + 0.12, ph + 0.12, C.navy2));
      const im = await img(shots[i].screens[0], x, y, pw, ph, { fit: "cover", maxPx: 700 });
      if (im) e.push(im);
      e.push(text(shots[i].name, x - 0.1, y + ph + 0.15, pw + 0.2, 0.25, { size: 8.5, color: C.paleOnNavy, align: "center" }));
    }
    e.push(text(`${S.website}   ·   ${monthYear}`, 8.1, 6.45, 4.6, 0.3, { size: 10, color: C.paleOnNavy, align: "right" }));
    pages.push({ section: "Cover", els: e, noFooter: true });
  }

  // ---------- 2. Contents ----------
  {
    const p = { section: "Contents", els: [rect(0, 0, W, H, C.white), rect(0, 0, 4.6, H, C.soft)] };
    p.els.push(text("Contents", MX, 0.9, 3.5, 0.7, { size: 30, bold: true, color: C.navy }));
    p.els.push(rect(MX, 1.65, 0.6, 0.05, C.accent));
    p.els.push(text(`${legalName}\nCompany profile, ${monthYear}`, MX, 2.0, 3.6, 0.8, { size: 11, color: C.muted }));
    sections.forEach((s, i) => {
      const y = 0.95 + i * 0.62;
      p.els.push(text(String(i + 1).padStart(2, "0"), 5.4, y, 0.8, 0.45, { size: 20, bold: true, color: C.accent }));
      p.els.push(text(s, 6.3, y + 0.06, 5.5, 0.4, { size: 16, color: C.navy }));
      p.els.push(line(5.4, y + 0.54, W - MX, y + 0.54, C.rule, 0.5));
    });
    pages.push(p);
  }

  // ---------- 3. About us ----------
  {
    const p = contentPage(pages, num("About us"), "About us", "Who we are");
    p.els.push(text(S.intro, MX, 1.62, 6.9, 1.45, { size: 12.5, lh: 1.4 }));
    p.els.push(text(S.founderNote, MX, 3.1, 6.9, 1.45, { size: 12.5, lh: 1.4 }));
    const mv = [
      ["Our mission", "Build intelligent technologies that create safer, smarter and more resilient communities."],
      ["Our vision", "Become a leader in AI-powered resilience technologies and digital infrastructure innovation."],
    ];
    mv.forEach(([k, v], i) => {
      const x = MX + i * 3.5;
      p.els.push(rect(x, 4.85, 3.3, 1.65, C.soft));
      p.els.push(rect(x, 4.85, 0.06, 1.65, C.accent));
      p.els.push(text(k.toUpperCase(), x + 0.25, 5.02, 3, 0.25, { size: 9, bold: true, color: C.accent, charSpacing: 1 }));
      p.els.push(text(v, x + 0.25, 5.32, 2.9, 1.1, { size: 11.5, color: C.navy }));
    });
    // At a glance
    const gx = 8.05;
    p.els.push(rect(gx, 1.62, W - MX - gx, 4.88, C.navy));
    p.els.push(text("AT A GLANCE", gx + 0.35, 1.85, 3, 0.25, { size: 9, bold: true, color: "5FD9BF", charSpacing: 1.5 }));
    const tiles = [
      [String(stats.liveProducts), "live products"],
      [String(stats.androidPublished), "apps on Google Play"],
      [String(stats.webPlatforms), "web platforms"],
      [String(stats.productAreas), "product areas"],
      [String(staff.length + interns.length), "team members"],
      [incorporated ? incorporated.replace(/^\d+\s+/, "") : String(year), "incorporated"],
    ];
    tiles.forEach(([n, l], i) => {
      const x = gx + 0.35 + (i % 2) * 2.3;
      const y = 2.3 + Math.floor(i / 2) * 1.35;
      p.els.push(text(n, x, y, 2.2, 0.6, { size: n.length > 6 ? 18 : 30, bold: true, color: C.white }));
      p.els.push(text(l, x, y + 0.65, 2.2, 0.3, { size: 10, color: C.paleOnNavy }));
    });
  }

  // ---------- 4. What we do ----------
  {
    const p = contentPage(pages, num("What we do"), "What we do", "Our product areas", "Live products by area, from our current catalogue.");
    const cols = 3;
    const cw = (CW - 0.3 * (cols - 1)) / cols;
    const ch = 1.38;
    liveDomains.slice(0, 9).forEach((d, i) => {
      const x = MX + (i % cols) * (cw + 0.3);
      const y = 2.1 + Math.floor(i / cols) * (ch + 0.18);
      p.els.push(rect(x, y, cw, ch, C.soft));
      p.els.push(rect(x, y, cw, 0.05, C.accent));
      p.els.push(text(d.name, x + 0.2, y + 0.18, cw - 1.1, 0.3, { size: 13, bold: true, color: C.navy }));
      p.els.push(text(`${d.live.length} live`, x + cw - 1.0, y + 0.2, 0.8, 0.3, { size: 10, bold: true, color: C.accent, align: "right" }));
      p.els.push(text(clip(d.description, 120), x + 0.2, y + 0.55, cw - 0.4, 0.75, { size: 10, color: C.muted }));
    });
    if (capabilities.length) {
      const y = 2.1 + Math.ceil(Math.min(9, liveDomains.length) / cols) * (ch + 0.18) + 0.05;
      if (y < H - 1) {
        p.els.push(text("CORE CAPABILITIES", MX, y, 3, 0.25, { size: 9, bold: true, color: C.accent, charSpacing: 1 }));
        p.els.push(text(capabilities.join("   ·   "), MX, y + 0.3, CW, 0.5, { size: 11, color: C.navy }));
      }
    }
  }

  // ---------- 5. Team ----------
  if (staff.length) {
    const perPage = 6;
    for (let start = 0; start < staff.length; start += perPage) {
      const p = contentPage(pages, num("Our team"), "Our team", start ? "Our team (continued)" : "Leadership and team", start ? null : "The people who design, build and support our products.");
      const cols = 3;
      const cw = (CW - 0.3 * (cols - 1)) / cols;
      const ch = 2.35;
      const slice = staff.slice(start, start + perPage);
      for (let i = 0; i < slice.length; i += 1) {
        const m = slice[i];
        const x = MX + (i % cols) * (cw + 0.3);
        const y = 2.05 + Math.floor(i / cols) * (ch + 0.2);
        p.els.push(rect(x, y, cw, ch, C.white, C.rule));
        const photo = m.photo ? await img(m.photo, x + 0.22, y + 0.22, 1.05, 1.05, { fit: "cover", maxPx: 500 }) : null;
        if (photo) p.els.push(photo);
        else {
          p.els.push(rect(x + 0.22, y + 0.22, 1.05, 1.05, C.navy));
          p.els.push(text(initials(m.name), x + 0.22, y + 0.53, 1.05, 0.45, { size: 22, bold: true, color: C.white, align: "center" }));
        }
        p.els.push(text(m.name, x + 1.45, y + 0.25, cw - 1.6, 0.35, { size: 14, bold: true, color: C.navy }));
        p.els.push(text(m.role || "", x + 1.45, y + 0.62, cw - 1.6, 0.45, { size: 10.5, color: C.accent }));
        if (m.engagement) p.els.push(text(m.engagement, x + 1.45, y + 1.12, cw - 1.6, 0.25, { size: 9, color: C.muted }));
        if (m.bio) p.els.push(text(clip(m.bio, 230), x + 0.22, y + 1.42, cw - 0.44, 0.9, { size: 9.5, color: C.ink }));
      }
    }
  }
  if (interns.length) {
    const p = contentPage(pages, num("Our team"), "Our team", "Interns", "Remote interns currently working with RTL.");
    const t = tableEls(MX, 2.05, [4.5, 5.5, 2.03], interns.slice(0, 12).map((m) => [m.name, m.role || "Intern", m.engagement || "Internship"]), { head: ["Name", "Role", "Engagement"], rowH: 0.38 });
    p.els.push(...t.els);
  }

  // ---------- 6. Corporate information ----------
  {
    const p = contentPage(pages, num("Corporate information"), "Corporate information", "Corporate information");
    const t = tableEls(MX, 1.75, [3.2, 4.7], corporateFacts.map((f) => [f.label, f.value]), { rowH: 0.52, size: 10.5 });
    p.els.push(...t.els);
    const bx = 9.0;
    p.els.push(rect(bx, 1.75, W - MX - bx, 3.2, C.soft));
    p.els.push(text("CONTACT", bx + 0.3, 1.95, 3, 0.25, { size: 9, bold: true, color: C.accent, charSpacing: 1 }));
    const rows = [
      ["Email", email],
      ["Phone", contact.phone],
      ["Website", S.website],
      ["Location", "Islamabad, Pakistan"],
    ].filter(([, v]) => v);
    rows.forEach(([k, v], i) => {
      p.els.push(text(k, bx + 0.3, 2.35 + i * 0.6, 3.2, 0.22, { size: 9, color: C.muted }));
      p.els.push(text(v, bx + 0.3, 2.57 + i * 0.6, 3.4, 0.3, { size: 11, bold: true, color: C.navy }));
    });
  }

  // ---------- 7. Portfolio overview ----------
  {
    const platformName = (id) => deploymentPlatforms.find((pl) => pl.id === id)?.shortName || id;
    const rows = [];
    liveDomains.forEach((d) => d.live.forEach((a) => rows.push([a.name, d.shortName || d.name, Object.keys(getDeployments(a)).map(platformName).join(", ") || "Web"])));
    const per = 12;
    for (let i = 0; i < rows.length; i += per) {
      const p = contentPage(pages, num("Product portfolio"), "Product portfolio", i ? "Product portfolio (continued)" : "Product portfolio", i ? null : `${stats.liveProducts} live products, designed, built and maintained by RTL.`);
      const t = tableEls(MX, 2.05, [5.2, 3.4, 3.43], rows.slice(i, i + per), { head: ["Product", "Area", "Available on"], rowH: 0.36, size: 10 });
      p.els.push(...t.els);
    }
  }

  // ---------- 8. Mobile apps (two per page) ----------
  const allApps = [...apps, ...testingApps];
  for (let i = 0; i < allApps.length; i += 2) {
    const p = contentPage(pages, num("Mobile applications"), "Mobile applications", i ? "Mobile applications (continued)" : "Mobile applications", i ? null : "Published under our own organisation account on Google Play.");
    const pair = allApps.slice(i, i + 2);
    const colW = (CW - 0.4) / 2;
    for (let k = 0; k < pair.length; k += 1) {
      const a = pair[k];
      const x = MX + k * (colW + 0.4);
      const y = 1.95;
      const icon = a.icon ? await img(a.icon, x, y, 0.5, 0.5, { png: true, maxPx: 200 }) : null;
      const tx = icon ? x + 0.65 : x;
      if (icon) p.els.push(icon);
      p.els.push(text(a.fullName || a.name, tx, y - 0.02, colW - 0.7, 0.32, { size: 15, bold: true, color: C.navy }));
      p.els.push(text(`${a.category || ""}  ·  ${a.release === "testing" ? "In testing on Google Play" : "Live on Google Play"}`, tx, y + 0.3, colW - 0.7, 0.25, { size: 9.5, color: C.muted }));
      p.els.push(rect(x, y + 0.7, colW, 2.75, C.soft));
      const shots = (a.screens || []).slice(0, 3);
      const sw = 1.18;
      const sh = 2.45;
      const total = shots.length * sw + (shots.length - 1) * 0.25;
      for (let s = 0; s < shots.length; s += 1) {
        const sx = x + (colW - total) / 2 + s * (sw + 0.25);
        const im = await img(shots[s], sx, y + 0.85, sw, sh, { fit: "cover", maxPx: 600 });
        if (im) {
          p.els.push(rect(sx - 0.03, y + 0.82, sw + 0.06, sh + 0.06, C.rule));
          p.els.push(im);
        }
      }
      p.els.push(text(clip(a.summary, 190), x, y + 3.6, colW, 0.75, { size: 10.5, color: C.ink }));
      if (a.highlights?.length) p.els.push(text(a.highlights.slice(0, 4).join("   ·   "), x, y + 4.32, colW, 0.25, { size: 9, color: C.accent, bold: true }));
      const link = a.links?.android || a.links?.web || a.links?.ios;
      if (link) p.els.push(text(a.links?.android ? "View on Google Play" : hostOf(link), x, y + 4.62, colW, 0.25, { size: 9.5, color: C.blue, link }));
    }
  }

  // ---------- 9. Web platforms (two per page) ----------
  for (let i = 0; i < webPlatforms.length; i += 2) {
    const p = contentPage(pages, num("Web platforms"), "Web platforms", i ? "Web platforms (continued)" : "Web platforms", i ? null : "Products that run in the browser, each on its own site.");
    const pair = webPlatforms.slice(i, i + 2);
    const colW = (CW - 0.4) / 2;
    for (let k = 0; k < pair.length; k += 1) {
      const w = pair[k];
      const x = MX + k * (colW + 0.4);
      const y = 1.95;
      p.els.push(rect(x, y, colW, 3.05, C.soft));
      const shot = await img(w.image, x + 0.15, y + 0.15, colW - 0.3, 2.75, { fit: "contain", maxPx: 1200 });
      if (shot) p.els.push(rect(shot.x - 0.02, shot.y - 0.02, shot.w + 0.04, shot.h + 0.04, C.rule), shot);
      p.els.push(text(w.name, x, y + 3.2, colW, 0.32, { size: 15, bold: true, color: C.navy }));
      p.els.push(text(w.category || "", x, y + 3.52, colW, 0.25, { size: 9.5, color: C.muted }));
      p.els.push(text(clip(w.summary, 170), x, y + 3.82, colW, 0.6, { size: 10.5 }));
      if (w.url) p.els.push(text(w.domain || hostOf(w.url), x, y + 4.5, colW, 0.25, { size: 9.5, color: C.blue, link: w.url }));
    }
  }

  // ---------- 10. Other products ----------
  if (others.length) {
    const per = 10;
    for (let i = 0; i < others.length; i += per) {
      const p = contentPage(pages, num("Other products"), "Other products", "Other products", i ? null : "Further platforms built and maintained by RTL.");
      const t = tableEls(MX, 2.05, [3.0, 6.3, 2.73], others.slice(i, i + per).map((a) => [a.name, clip(a.description || a.category || "", 110), hostOf(a.href)]), { head: ["Product", "Description", "Website"], rowH: 0.42, size: 9.5 });
      p.els.push(...t.els);
    }
  }

  // ---------- 11. Contact ----------
  {
    const e = [rect(0, 0, W, H, C.navy), rect(0, H - 0.14, W, 0.14, C.accent)];
    const logo = await img("/logo.png", 0.8, 0.8, 1.0, 1.0, { png: true, maxPx: 500 });
    if (logo) e.push(logo);
    e.push(text(`${String(num("Contact")).padStart(2, "0")}   CONTACT`, 0.8, 2.3, 6, 0.3, { size: 10, bold: true, color: "5FD9BF", charSpacing: 2 }));
    e.push(text("Let's talk", 0.8, 2.65, 6, 0.9, { size: 40, bold: true, color: C.white }));
    e.push(text("We welcome pilots, partnerships, institutional deployments and custom development projects.", 0.8, 3.6, 5.6, 0.8, { size: 14, color: C.paleOnNavy }));
    const rows = [
      ["Email", email, email ? `mailto:${email}` : null],
      ["Phone / WhatsApp", contact.phone, contact.phoneHref],
      ["Website", S.website, `https://${String(S.website).replace(/^https?:\/\//, "")}`],
      ["LinkedIn", contact.companyLinkedIn ? "Resilience Technologies Labs" : null, contact.companyLinkedIn],
      ["Location", "Islamabad, Pakistan", null],
    ].filter(([, v]) => v);
    rows.forEach(([k, v, href], i) => {
      const y = 1.9 + i * 0.78;
      e.push(text(k.toUpperCase(), 7.6, y, 4.8, 0.22, { size: 8.5, bold: true, color: "5FD9BF", charSpacing: 1 }));
      e.push(text(v, 7.6, y + 0.26, 5.0, 0.35, { size: 15, color: C.white, link: href || undefined }));
      e.push(line(7.6, y + 0.68, W - 0.8, y + 0.68, "2A4A73", 0.5));
    });
    e.push(text(legalName, 0.8, H - 0.75, 8, 0.3, { size: 9, color: C.paleOnNavy }));
    pages.push({ section: "Contact", els: e, noFooter: true });
  }

  pages.forEach((p, i) => {
    if (!p.noFooter) footer(p, i + 1, year);
  });
  return { pages, year };
}
