/**
 * Builds the RTL company profile PDF in the visitor's browser from the website's live data
 * (built-in data + anything edited in the admin panel). Adding an app, platform or link in
 * the admin panel therefore updates the downloadable profile automatically.
 */
import { capabilities, contact, corporateFacts } from "../data/company";
import { mobileApps, RELEASE } from "../data/mobileApps";
import { comingSoonProducts, deploymentPlatforms, domains, getDeployments, STATUS } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";
import { profileSettings } from "../content/liveContent";

const NAVY = [11, 37, 69];
const TEAL = [14, 159, 142];
const BLUE = [31, 95, 191];
const GREY = [91, 100, 114];
const INK = [34, 34, 34];
const LIGHT = [242, 246, 250];
const LINE = [217, 225, 234];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16; // margin
const CW = PAGE_W - M * 2;

// Standard PDF fonts only cover Latin-1 / WinAnsi; replace characters they cannot draw.
const clean = (s) =>
  String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/→/g, "->")
    .replace(/[^\x20-\x7E -ÿ–—•·…\n]/g, "");

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Loads any image the browser can decode (incl. WebP) and returns a JPEG/PNG data URL with its size. */
async function loadImage(src, { maxW = 900, png = false } = {}) {
  if (!src) return null;
  try {
    const res = await fetch(src, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const bmp = await createImageBitmap(blob);
    const scale = Math.min(1, maxW / bmp.width);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!png) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bmp, 0, 0, w, h);
    return { data: canvas.toDataURL(png ? "image/png" : "image/jpeg", 0.86), w, h, fmt: png ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
}

export async function generateCompanyProfile(onProgress = () => {}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const settings = profileSettings;
  const today = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const liveDomains = domains
    .map((d) => ({ ...d, applications: (d.applications || []).filter((a) => a.status !== STATUS.INTERNAL && a.status !== STATUS.ARCHIVED) }))
    .filter((d) => d.applications.length);
  const playCount = mobileApps.filter((a) => a.links?.android).length || mobileApps.length;
  const webCount = new Set(
    liveDomains.flatMap((d) => d.applications).filter((a) => getDeployments(a).web).map((a) => a.id)
  ).size || webPlatforms.length;

  // ---------- drawing helpers ----------
  let y = M;
  let pageNo = 1;
  const font = (size, style = "normal", color = INK) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const header = () => {
    font(7.5, "bold", NAVY);
    doc.text("RESILIENCE TECHNOLOGIES LABS", M, 10);
    font(7.5, "normal", GREY);
    doc.text(clean(`|  ${settings.title}`), M + 47, 10);
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.4);
    doc.line(M, 12.5, PAGE_W - M, 12.5);
    font(7.5, "normal", GREY);
    doc.text(clean(`${settings.website}   ·   ${contact.phone || ""}   ·   Page ${pageNo}`), PAGE_W - M, PAGE_H - 8, { align: "right" });
  };
  const newPage = () => {
    doc.addPage();
    pageNo += 1;
    header();
    y = 20;
  };
  const ensure = (h) => {
    if (y + h > PAGE_H - 16) newPage();
  };
  const para = (text, { size = 10, color = INK, style = "normal", gap = 2, width = CW, x = M, lh = 1.38 } = {}) => {
    font(size, style, color);
    const lines = doc.splitTextToSize(clean(text), width);
    const step = size * 0.3528 * lh;
    ensure(lines.length * step);
    doc.text(lines, x, y + size * 0.3528, { lineHeightFactor: lh });
    y += lines.length * step + gap;
  };
  const sectionTitle = (kicker, title, intro) => {
    ensure(30);
    font(8, "bold", TEAL);
    doc.text(clean(kicker.toUpperCase()), M, y + 3);
    y += 6;
    font(19, "bold", NAVY);
    doc.text(clean(title), M, y + 6);
    y += 9;
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.6);
    doc.line(M, y, PAGE_W - M, y);
    y += 5;
    if (intro) para(intro, { size: 10, color: GREY, gap: 4 });
  };
  const pill = (text, x, yy, fill) => {
    font(7, "bold", [255, 255, 255]);
    const w = doc.getTextWidth(clean(text)) + 4;
    doc.setFillColor(...fill);
    doc.roundedRect(x, yy - 3.4, w, 4.8, 1, 1, "F");
    doc.text(clean(text), x + 2, yy);
    return w;
  };
  const linkLine = (label, links) => {
    if (!links.length) return;
    ensure(6);
    font(8.5, "bold", NAVY);
    doc.text(label, M, y + 3);
    let x = M + doc.getTextWidth(label) + 2;
    links.forEach(([text, url], i) => {
      font(8.5, "normal", BLUE);
      const t = clean(text);
      const w = doc.getTextWidth(t);
      if (x + w > PAGE_W - M) {
        y += 4.5;
        x = M;
      }
      doc.textWithLink(t, x, y + 3, { url });
      x += w + (i < links.length - 1 ? 5 : 0);
    });
    y += 7;
  };
  const table = (rows, widths, { head, zebra = true, size = 8.5 } = {}) => {
    const pad = 1.7;
    const all = head ? [{ head: true, cells: head }, ...rows] : rows;
    all.forEach((row, ri) => {
      const cells = row.cells || row;
      font(size, row.head || row.bold ? "bold" : "normal");
      const wrapped = cells.map((c, i) => doc.splitTextToSize(clean(c), widths[i] - pad * 2));
      const h = Math.max(...wrapped.map((w) => w.length)) * size * 0.3528 * 1.3 + pad * 2;
      ensure(h);
      let x = M;
      const fill = row.head ? NAVY : row.group ? [227, 244, 241] : zebra && ri % 2 ? [255, 255, 255] : LIGHT;
      doc.setFillColor(...fill);
      doc.rect(M, y, widths.reduce((a, b) => a + b, 0), h, "F");
      wrapped.forEach((lines, i) => {
        const color = row.head ? [255, 255, 255] : row.group ? TEAL : i === 0 ? NAVY : INK;
        font(size, row.head || row.group || i === 0 ? "bold" : "normal", color);
        doc.text(lines, x + pad, y + pad + size * 0.3528, { lineHeightFactor: 1.3 });
        x += widths[i];
      });
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.2);
      doc.line(M, y + h, M + widths.reduce((a, b) => a + b, 0), y + h);
      y += h;
    });
    y += 4;
  };

  // ---------- cover ----------
  onProgress("Preparing cover");
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");
  const logo = await loadImage("/logo.png", { maxW: 500, png: true });
  if (logo) doc.addImage(logo.data, logo.fmt, PAGE_W / 2 - 25, 46, 50, (50 * logo.h) / logo.w);
  font(20, "bold", [255, 255, 255]);
  doc.text("RESILIENCE TECHNOLOGIES LABS", PAGE_W / 2, 122, { align: "center" });
  font(10, "normal", [159, 216, 208]);
  doc.text("(SMC-PRIVATE) LIMITED", PAGE_W / 2, 129, { align: "center" });
  font(26, "bold", [255, 255, 255]);
  doc.text(clean(settings.title), PAGE_W / 2, 150, { align: "center" });
  font(11.5, "italic", [207, 227, 245]);
  doc.text(doc.splitTextToSize(clean(settings.tagline), 150), PAGE_W / 2, 160, { align: "center" });

  const stats = [
    [String(playCount), "mobile apps"],
    [`${webCount}+`, "web platforms"],
    [String(liveDomains.length), "product domains"],
    [String(new Date().getFullYear()), "profile updated"],
  ];
  const sw = (CW - 9) / 4;
  stats.forEach(([n, l], i) => {
    const x = M + i * (sw + 3);
    doc.setFillColor(23, 52, 89);
    doc.roundedRect(x, 190, sw, 28, 2, 2, "F");
    font(20, "bold", [94, 214, 196]);
    doc.text(n, x + sw / 2, 204, { align: "center" });
    font(8.5, "normal", [207, 227, 245]);
    doc.text(l, x + sw / 2, 212, { align: "center" });
  });
  const cui = corporateFacts.find((f) => /CUI|Corporate/i.test(f.label))?.value;
  font(8, "normal", [170, 190, 210]);
  doc.text(clean(`Incorporated under the Companies Act, 2017 · Registered with SECP${cui ? ` · CUI ${cui}` : ""}`), PAGE_W / 2, 262, { align: "center" });
  font(9.5, "bold", [255, 255, 255]);
  doc.text(clean(`${settings.website}   ·   ${today}`), PAGE_W / 2, 270, { align: "center" });

  // ---------- about ----------
  newPage();
  sectionTitle("Who we are", "About Resilience Technologies Labs");
  para(settings.intro, { size: 10.5, gap: 3 });
  if (settings.founderNote) para(settings.founderNote, { size: 10.5, gap: 5 });
  if (capabilities.length) {
    font(13, "bold", NAVY);
    ensure(12);
    doc.text("Core capabilities", M, y + 4);
    y += 8;
    para(capabilities.join("   ·   "), { size: 9.5, style: "bold", color: TEAL, gap: 6 });
  }
  if (corporateFacts.length) {
    font(13, "bold", NAVY);
    ensure(14);
    doc.text("Corporate information", M, y + 4);
    y += 8;
    table(corporateFacts.map((f) => [f.label, f.value]), [60, CW - 60], { size: 9 });
  }

  // ---------- portfolio at a glance ----------
  newPage();
  sectionTitle("Portfolio at a glance", "Our products", "Every product below is designed, built and maintained by our own team.");
  const platformName = (id) => deploymentPlatforms.find((p) => p.id === id)?.shortName || id;
  const rows = [];
  liveDomains.forEach((d) => {
    rows.push({ group: true, cells: [d.name, "", ""] });
    d.applications.forEach((a) => {
      const deps = Object.keys(getDeployments(a));
      rows.push([a.name, deps.map(platformName).join(" · ") || "-", a.status || "Live"]);
    });
  });
  table(rows, [CW * 0.5, CW * 0.3, CW * 0.2], { head: ["Product", "Platform", "Status"], zebra: false, size: 8.5 });

  // ---------- mobile apps ----------
  if (mobileApps.length) {
    newPage();
    sectionTitle("Mobile apps", "Apps on Google Play", "Designed, built and released by RTL under our own developer account.");
    for (let i = 0; i < mobileApps.length; i += 1) {
      const app = mobileApps[i];
      onProgress(`Adding ${app.name}`);
      const shots = (await Promise.all((app.screens || []).slice(0, 3).map((s) => loadImage(s, { maxW: 420 })))).filter(Boolean);
      const icon = app.icon ? await loadImage(app.icon, { maxW: 160, png: true }) : null;
      const shotH = 72;
      ensure(14 + (shots.length ? shotH + 6 : 0) + 26);
      let x = M;
      if (icon) {
        doc.addImage(icon.data, icon.fmt, M, y, 10, 10);
        x = M + 13;
      }
      font(14, "bold", NAVY);
      doc.text(clean(app.fullName || app.name), x, y + 4.5);
      font(8.5, "normal", GREY);
      const cat = clean(app.category || "");
      doc.text(cat, x, y + 9.5);
      pill((RELEASE[app.release]?.note || "Live").toUpperCase(), x + doc.getTextWidth(cat) + 3, y + 9.5, app.release === "testing" ? [234, 88, 12] : TEAL);
      y += 14;
      if (shots.length) {
        const ws = shots.map((s) => (shotH * s.w) / s.h);
        const total = ws.reduce((a, b) => a + b, 0) + (shots.length - 1) * 6;
        const boxW = Math.min(CW, total + 16);
        const bx = M + (CW - boxW) / 2;
        doc.setFillColor(...LIGHT);
        doc.roundedRect(bx, y, boxW, shotH + 8, 3, 3, "F");
        let sx = M + (CW - total) / 2;
        shots.forEach((s, k) => {
          doc.addImage(s.data, s.fmt, sx, y + 4, ws[k], shotH);
          doc.setDrawColor(30, 30, 40);
          doc.setLineWidth(0.6);
          doc.roundedRect(sx, y + 4, ws[k], shotH, 2, 2, "S");
          sx += ws[k] + 6;
        });
        y += shotH + 12;
      }
      para(app.summary, { size: 9.5, gap: 1.5 });
      if (app.highlights?.length) para(`Key features:  ${app.highlights.join("   •   ")}`, { size: 8.5, color: GREY, gap: 1.5 });
      const L = app.links || {};
      linkLine("Available at:  ", [
        L.android && ["Google Play", L.android],
        L.ios && ["App Store", L.ios],
        L.web && [hostOf(L.web), L.web],
      ].filter(Boolean));
      y += 4;
    }
  }

  // ---------- web platforms ----------
  if (webPlatforms.length) {
    newPage();
    sectionTitle("Web platforms", "Products live in the browser", "Each platform runs on its own site.");
    for (const p of webPlatforms) {
      onProgress(`Adding ${p.name}`);
      const shot = await loadImage(p.image, { maxW: 1000 });
      const imgW = 120;
      const imgH = shot ? (imgW * shot.h) / shot.w : 0;
      ensure(14 + imgH + 26);
      font(14, "bold", NAVY);
      doc.text(clean(p.name), M, y + 4.5);
      font(8.5, "normal", GREY);
      doc.text(clean(p.category || ""), M, y + 9.5);
      y += 13;
      if (shot) {
        const x = M + (CW - imgW) / 2;
        doc.setFillColor(236, 239, 244);
        doc.roundedRect(x, y, imgW, imgH + 6, 2, 2, "F");
        [[255, 95, 87], [254, 188, 46], [40, 200, 64]].forEach((c, k) => {
          doc.setFillColor(...c);
          doc.circle(x + 4 + k * 3.5, y + 3, 1, "F");
        });
        font(6.5, "normal", GREY);
        doc.text(clean(p.domain || hostOf(p.url)), x + 16, y + 4);
        doc.addImage(shot.data, shot.fmt, x, y + 6, imgW, imgH);
        y += imgH + 10;
      }
      para(p.summary, { size: 9.5, gap: 1.5 });
      linkLine("Visit:  ", p.url ? [[p.domain || hostOf(p.url), p.url]] : []);
      y += 4;
    }
  }

  // ---------- all web products ----------
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const shown = new Set([...webPlatforms.map((w) => norm(w.name)), ...mobileApps.flatMap((m) => [norm(m.name), norm(m.fullName)])]);
  const webOnly = liveDomains
    .flatMap((d) => d.applications)
    .filter((a) => a.href && !/play\.google\.com|apps\.apple\.com/.test(a.href) && !shown.has(norm(a.name)));
  if (webOnly.length) {
    newPage();
    sectionTitle("Also in the portfolio", "More products", "Additional platforms built and maintained by RTL.");
    table(webOnly.map((a) => [a.name, a.description || a.category || "", hostOf(a.href)]), [CW * 0.26, CW * 0.5, CW * 0.24], { size: 8.5 });
  }
  if (settings.includePlannedProducts && comingSoonProducts.length) {
    sectionTitle("Roadmap", "In development", "Products we are planning next.");
    table(comingSoonProducts.map((c) => [c.name, c.description, (c.sdgs || []).join(", ")]), [CW * 0.3, CW * 0.5, CW * 0.2], { size: 8.5 });
  }

  // ---------- contact ----------
  newPage();
  doc.setFillColor(...NAVY);
  doc.roundedRect(M, y, CW, 62, 3, 3, "F");
  if (logo) doc.addImage(logo.data, logo.fmt, PAGE_W / 2 - 11, y + 7, 22, (22 * logo.h) / logo.w);
  font(17, "bold", [255, 255, 255]);
  doc.text("Let's build what's next, together.", PAGE_W / 2, y + 42, { align: "center" });
  font(9.5, "normal", [207, 227, 245]);
  doc.text("Pilots, partnerships, institutional deployments and custom development.", PAGE_W / 2, y + 50, { align: "center" });
  y += 70;
  const contactRows = [
    ["Email", settings.contactEmail || contact.email],
    ["Phone / WhatsApp", contact.phone],
    ["Website", settings.website],
    ["LinkedIn", contact.companyLinkedIn],
    ["Founder LinkedIn", contact.founderLinkedIn],
    ["Instagram", contact.instagram ? "@resilience_technologies_labs" : null],
    ["GitHub", contact.github],
    ["Address", "Kuri, Islamabad, Pakistan"],
  ].filter(([, v]) => v);
  table(contactRows.map(([k, v]) => [k, String(v).replace(/^https?:\/\//, "").replace(/\?.*$/, "")]), [50, CW - 50], { size: 9.5 });

  onProgress("Saving");
  doc.setProperties({ title: "RTL Company Profile", author: "Resilience Technologies Labs (SMC-Private) Limited", subject: settings.title });
  doc.save(`RTL_Company_Profile_${new Date().toISOString().slice(0, 10)}.pdf`);
}
