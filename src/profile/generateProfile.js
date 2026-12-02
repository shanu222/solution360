/**
 * Builds the RTL company profile PDF in the visitor's browser from the website's current
 * content (built-in data plus anything edited in the admin panel), so a new app, platform,
 * link or team member appears in the profile automatically.
 */
import { capabilities, contact, corporateFacts, team } from "../data/company";
import { mobileApps } from "../data/mobileApps";
import { comingSoonProducts, deploymentPlatforms, domains, getDeployments, STATUS } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";
import { profileSettings } from "../content/liveContent";
import { groupTeam } from "../components/TeamSection";

const NAVY = [12, 35, 64];
const ACCENT = [13, 148, 136];
const LINK = [29, 78, 216];
const MUTED = [100, 110, 125];
const INK = [30, 34, 40];
const SOFT = [244, 247, 250];
const RULE = [221, 227, 234];
const WHITE = [255, 255, 255];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 18;
const CW = PAGE_W - M * 2;
const PT = 0.3528; // mm per point

// The built-in PDF fonts only cover Latin-1; replace characters they cannot draw.
const clean = (s) =>
  String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/→/g, "-")
    .replace(/[^\x20-\x7E -ÿ–—•·\n]/g, "")
    .trim();

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return String(url || "");
  }
};
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const initials = (name) =>
  String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/** Loads any image the browser can decode (including WebP) as a JPEG or PNG data URL. */
async function loadImage(src, { maxW = 900, png = false } = {}) {
  if (!src) return null;
  try {
    const res = await fetch(src, { mode: "cors" });
    if (!res.ok) return null;
    const bmp = await createImageBitmap(await res.blob());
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
    return { data: canvas.toDataURL(png ? "image/png" : "image/jpeg", 0.88), w, h, fmt: png ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
}

export async function generateCompanyProfile() {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const S = profileSettings;
  const now = new Date();
  const monthYear = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const fact = (re) => corporateFacts.find((f) => re.test(f.label))?.value;
  const cui = fact(/CUI|Unique/i);
  const incorporated = fact(/Incorporat/i);

  const liveDomains = domains
    .map((d) => ({ ...d, applications: (d.applications || []).filter((a) => ![STATUS.INTERNAL, STATUS.ARCHIVED, STATUS.PLANNED].includes(a.status)) }))
    .filter((d) => d.applications.length);
  const allLive = liveDomains.flatMap((d) => d.applications);
  const webCount = new Set(allLive.filter((a) => getDeployments(a).web).map((a) => norm(a.name))).size;
  const teamGroups = groupTeam(team, "profile");
  const people = teamGroups.filter((g) => g.group !== "Interns").flatMap((g) => g.members);
  const interns = teamGroups.find((g) => g.group === "Interns")?.members || [];

  // Load shared images up front.
  const logo = await loadImage("/logo.png", { maxW: 500, png: true });

  // ---------------- helpers ----------------
  let y = 0;
  let page = 1;
  const font = (size, style = "normal", color = INK) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const chrome = () => {
    if (logo) doc.addImage(logo.data, logo.fmt, M, 8, 7, (7 * logo.h) / logo.w);
    font(8, "bold", NAVY);
    doc.text("Resilience Technologies Labs", M + 9.5, 11.6);
    font(8, "normal", MUTED);
    doc.text(clean(`Company Profile  ${now.getFullYear()}`), PAGE_W - M, 11.6, { align: "right" });
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(M, 17, PAGE_W - M, 17);
    doc.line(M, PAGE_H - 14, PAGE_W - M, PAGE_H - 14);
    font(7.5, "normal", MUTED);
    doc.text("Resilience Technologies Labs (SMC-Private) Limited", M, PAGE_H - 9);
    doc.text(String(page), PAGE_W - M, PAGE_H - 9, { align: "right" });
  };
  const newPage = () => {
    doc.addPage();
    page += 1;
    chrome();
    y = 26;
  };
  const ensure = (h) => {
    if (y + h > PAGE_H - 20) newPage();
  };
  const text = (str, { size = 10, style = "normal", color = INK, width = CW, x = M, gap = 2, lh = 1.45, align } = {}) => {
    const s = clean(str);
    if (!s) return;
    font(size, style, color);
    const lines = doc.splitTextToSize(s, width);
    const step = size * PT * lh;
    ensure(lines.length * step);
    doc.text(lines, align === "center" ? x + width / 2 : x, y + size * PT, { lineHeightFactor: lh, align });
    y += lines.length * step + gap;
  };
  let sectionNo = 0;
  const heading = (title, lead) => {
    sectionNo += 1;
    ensure(32);
    font(9, "bold", ACCENT);
    doc.text(String(sectionNo).padStart(2, "0"), M, y + 4);
    font(18, "bold", NAVY);
    doc.text(clean(title), M + 9, y + 4.6);
    y += 9;
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.5);
    doc.line(M, y, M + 22, y);
    y += 6;
    if (lead) text(lead, { size: 10, color: MUTED, gap: 5 });
  };
  const subheading = (t) => {
    ensure(12);
    font(11.5, "bold", NAVY);
    doc.text(clean(t), M, y + 4);
    y += 8;
  };
  const table = (rows, widths, { head, size = 9 } = {}) => {
    const pad = size < 8.5 ? 1.45 : 2.2;
    const total = widths.reduce((a, b) => a + b, 0);
    const drawRow = (cells, kind, idx) => {
      const bold = kind === "head" || kind === "group";
      font(size, bold ? "bold" : "normal");
      const wrapped = cells.map((c, i) => doc.splitTextToSize(clean(c), widths[i] - pad * 2));
      const h = Math.max(1, ...wrapped.map((w) => w.length)) * size * PT * 1.35 + pad * 2;
      if (y + h > PAGE_H - 20) {
        newPage();
        if (head && kind !== "head") drawRow(head, "head", 0);
      }
      if (kind === "head") doc.setFillColor(...NAVY);
      else if (kind === "group") doc.setFillColor(230, 243, 241);
      else doc.setFillColor(...(idx % 2 ? WHITE : SOFT));
      doc.rect(M, y, total, h, "F");
      let x = M;
      wrapped.forEach((lines, i) => {
        const color = kind === "head" ? WHITE : kind === "group" ? ACCENT : i === 0 ? NAVY : INK;
        font(size, kind === "head" || kind === "group" || i === 0 ? "bold" : "normal", color);
        doc.text(lines, x + pad, y + pad + size * PT, { lineHeightFactor: 1.35 });
        x += widths[i];
      });
      y += h;
    };
    if (head) drawRow(head, "head", 0);
    rows.forEach((r, i) => drawRow(r.cells || r, r.group ? "group" : "row", i));
    y += 5;
  };
  const links = (label, items) => {
    const list = items.filter(Boolean);
    if (!list.length) return;
    ensure(6);
    font(8.5, "bold", NAVY);
    doc.text(label, M, y + 3);
    let x = M + doc.getTextWidth(label) + 2;
    list.forEach(([t, url], i) => {
      font(8.5, "normal", LINK);
      const s = clean(t);
      const w = doc.getTextWidth(s);
      if (x + w > PAGE_W - M) {
        y += 4.6;
        x = M;
      }
      doc.textWithLink(s, x, y + 3, { url });
      x += w;
      if (i < list.length - 1) {
        font(8.5, "normal", MUTED);
        doc.text("  |  ", x, y + 3);
        x += doc.getTextWidth("  |  ");
      }
    });
    y += 7;
  };

  // ---------------- cover ----------------
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE_W, 190, "F");
  doc.setFillColor(...ACCENT);
  doc.rect(0, 190, PAGE_W, 2.2, "F");
  if (logo) doc.addImage(logo.data, logo.fmt, M, 26, 26, (26 * logo.h) / logo.w);
  font(10, "bold", [140, 214, 204]);
  doc.text("COMPANY PROFILE", M, 82);
  font(28, "bold", WHITE);
  doc.text("Resilience", M, 98);
  doc.text("Technologies Labs", M, 110);
  font(11, "normal", [196, 214, 233]);
  doc.text("(SMC-Private) Limited", M, 119);
  font(12.5, "normal", WHITE);
  doc.text(doc.splitTextToSize(clean(S.tagline), 150), M, 140, { lineHeightFactor: 1.4 });
  font(10, "normal", [196, 214, 233]);
  doc.text(clean(`Islamabad, Pakistan  ·  ${monthYear}`), M, 176);

  const coverFacts = [
    ["Incorporated", incorporated || "2026"],
    ["Registration", cui ? `SECP · CUI ${cui}` : "SECP"],
    ["Products", `${mobileApps.length} mobile apps · ${webCount} web platforms`],
    ["Website", S.website],
  ];
  const cw4 = CW / 2;
  coverFacts.forEach(([k, v], i) => {
    const x = M + (i % 2) * cw4;
    const yy = 214 + Math.floor(i / 2) * 22;
    font(8, "bold", ACCENT);
    doc.text(k.toUpperCase(), x, yy);
    font(11, "normal", INK);
    doc.text(doc.splitTextToSize(clean(v), cw4 - 6), x, yy + 6);
  });
  font(8, "normal", MUTED);
  doc.text(clean(`${S.contactEmail || contact.email}   ·   ${contact.phone || ""}`), M, PAGE_H - 14);

  // ---------------- overview ----------------
  newPage();
  heading("Company overview");
  text(S.intro, { size: 10.5, gap: 3.5 });
  text(S.founderNote, { size: 10.5, gap: 6 });

  const boxes = [
    [String(mobileApps.length), "Mobile apps"],
    [String(webCount), "Web platforms"],
    [String(liveDomains.length), "Product areas"],
    [String(people.length + interns.length), "Team members"],
  ];
  ensure(26);
  const bw = (CW - 9) / 4;
  boxes.forEach(([n, l], i) => {
    const x = M + i * (bw + 3);
    doc.setFillColor(...SOFT);
    doc.rect(x, y, bw, 22, "F");
    doc.setFillColor(...ACCENT);
    doc.rect(x, y, 1.2, 22, "F");
    font(18, "bold", NAVY);
    doc.text(n, x + 6, y + 11);
    font(8.5, "normal", MUTED);
    doc.text(l, x + 6, y + 17);
  });
  y += 30;

  subheading("What we do");
  liveDomains.forEach((d) => {
    ensure(14);
    font(10, "bold", NAVY);
    doc.text(clean(d.name), M, y + 3.5);
    y += 5.5;
    text(d.description, { size: 9.5, color: INK, gap: 3.5 });
  });
  if (capabilities.length) {
    y += 2;
    subheading("Core capabilities");
    text(capabilities.join("  ·  "), { size: 9.5, color: MUTED, gap: 4 });
  }

  // ---------------- team ----------------
  if (people.length) {
    newPage();
    heading("Leadership and team", "The people who design, build and support RTL's products.");
    const photos = await Promise.all(people.map((p) => (p.photo ? loadImage(p.photo, { maxW: 300 }) : null)));
    const colW = (CW - 8) / 2;
    for (let i = 0; i < people.length; i += 2) {
      const pair = people.slice(i, i + 2);
      const heights = pair.map((p) => {
        font(9, "normal");
        return 24 + doc.splitTextToSize(clean(p.bio || ""), colW - 8).length * 9 * PT * 1.4;
      });
      const h = Math.max(...heights);
      ensure(h + 4);
      pair.forEach((p, k) => {
        const x = M + k * (colW + 8);
        doc.setDrawColor(...RULE);
        doc.setLineWidth(0.3);
        doc.rect(x, y, colW, h);
        const ph = photos[i + k];
        if (ph) {
          doc.addImage(ph.data, ph.fmt, x + 4, y + 4, 14, 14);
        } else {
          doc.setFillColor(...NAVY);
          doc.circle(x + 11, y + 11, 7, "F");
          font(10, "bold", WHITE);
          doc.text(initials(p.name), x + 11, y + 12.8, { align: "center" });
        }
        font(11, "bold", NAVY);
        doc.text(clean(p.name), x + 22, y + 9);
        font(8.5, "normal", ACCENT);
        doc.text(doc.splitTextToSize(clean([p.role, p.engagement].filter(Boolean).join("  ·  ")), colW - 26), x + 22, y + 14);
        if (p.bio) {
          font(9, "normal", INK);
          doc.text(doc.splitTextToSize(clean(p.bio), colW - 8), x + 4, y + 24, { lineHeightFactor: 1.4 });
        }
        if (p.linkedin) {
          font(7.5, "normal", LINK);
          doc.textWithLink("LinkedIn", x + colW - 4 - doc.getTextWidth("LinkedIn"), y + 9, { url: p.linkedin });
        }
      });
      y += h + 5;
    }
  }

  if (interns.length) {
    if (!people.length) {
      newPage();
      heading("Leadership and team");
    }
    subheading("Interns");
    table(interns.map((p) => [p.name, p.role || "Intern", p.engagement || ""]), [CW * 0.35, CW * 0.45, CW * 0.2], { size: 9 });
  }

  // ---------------- corporate information ----------------
  if (corporateFacts.length) {
    ensure(70);
    if (!people.length && !interns.length) newPage();
    else y += 4;
    heading("Corporate information");
    table(corporateFacts.map((f) => [f.label, f.value]), [62, CW - 62], { size: 9.5 });
  }

  // ---------------- portfolio summary ----------------
  newPage();
  heading("Product portfolio", "All products below are designed, built and maintained by RTL.");
  const platformName = (id) => deploymentPlatforms.find((p) => p.id === id)?.shortName || id;
  const rows = [];
  liveDomains.forEach((d) => {
    rows.push({ group: true, cells: [d.name, "", ""] });
    d.applications.forEach((a) => rows.push([a.name, Object.keys(getDeployments(a)).map(platformName).join(", ") || "-", a.status || "Live"]));
  });
  table(rows, [CW * 0.52, CW * 0.3, CW * 0.18], { head: ["Product", "Available on", "Status"], size: 8 });

  // ---------------- mobile apps ----------------
  if (mobileApps.length) {
    newPage();
    heading("Mobile applications", "Published under RTL's organisation developer account on Google Play.");
    for (const app of mobileApps) {
      const shots = (await Promise.all((app.screens || []).slice(0, 3).map((s) => loadImage(s, { maxW: 420 })))).filter(Boolean);
      const icon = app.icon ? await loadImage(app.icon, { maxW: 160, png: true }) : null;
      const shotH = 66;
      ensure(16 + (shots.length ? shotH + 10 : 0) + 24);
      let x = M;
      if (icon) {
        doc.addImage(icon.data, icon.fmt, M, y, 10, 10);
        x = M + 13;
      }
      font(13, "bold", NAVY);
      doc.text(clean(app.fullName || app.name), x, y + 4.5);
      font(8.5, "normal", MUTED);
      doc.text(clean([app.category, app.release === "testing" ? "In testing on Google Play" : "Live on Google Play"].filter(Boolean).join("  ·  ")), x, y + 9.5);
      y += 14;
      if (shots.length) {
        const ws = shots.map((s) => (shotH * s.w) / s.h);
        const total = ws.reduce((a, b) => a + b, 0) + (shots.length - 1) * 5;
        let sx = M;
        doc.setFillColor(...SOFT);
        doc.rect(M, y, CW, shotH + 8, "F");
        sx = M + (CW - total) / 2;
        shots.forEach((s, k) => {
          doc.addImage(s.data, s.fmt, sx, y + 4, ws[k], shotH);
          doc.setDrawColor(...RULE);
          doc.setLineWidth(0.3);
          doc.rect(sx, y + 4, ws[k], shotH);
          sx += ws[k] + 5;
        });
        y += shotH + 12;
      }
      text(app.summary, { size: 9.5, gap: 1.5 });
      if (app.highlights?.length) text(`Features: ${app.highlights.join(", ")}.`, { size: 8.8, color: MUTED, gap: 1.5 });
      const L = app.links || {};
      links("Links:  ", [L.android && ["Google Play", L.android], L.ios && ["App Store", L.ios], L.web && [hostOf(L.web), L.web]]);
      y += 5;
    }
  }

  // ---------------- web platforms ----------------
  if (webPlatforms.length) {
    newPage();
    heading("Web platforms", "Products that run in the browser, each on its own site.");
    for (const p of webPlatforms) {
      const shot = await loadImage(p.image, { maxW: 1000 });
      const imgW = 118;
      const imgH = shot ? (imgW * shot.h) / shot.w : 0;
      ensure(14 + (shot ? imgH + 8 : 0) + 20);
      font(13, "bold", NAVY);
      doc.text(clean(p.name), M, y + 4.5);
      font(8.5, "normal", MUTED);
      doc.text(clean(p.category || ""), M, y + 9.5);
      y += 13;
      if (shot) {
        const x = M + (CW - imgW) / 2;
        doc.addImage(shot.data, shot.fmt, x, y, imgW, imgH);
        doc.setDrawColor(...RULE);
        doc.setLineWidth(0.3);
        doc.rect(x, y, imgW, imgH);
        y += imgH + 6;
      }
      text(p.summary, { size: 9.5, gap: 1.5 });
      links("Website:  ", p.url ? [[p.domain || hostOf(p.url), p.url]] : []);
      y += 5;
    }
  }

  // ---------------- other products ----------------
  const shown = new Set([...webPlatforms.map((w) => norm(w.name)), ...mobileApps.flatMap((m) => [norm(m.name), norm(m.fullName)])]);
  const others = allLive.filter((a) => a.href && !/play\.google\.com|apps\.apple\.com/.test(a.href) && !shown.has(norm(a.name)));
  if (others.length) {
    newPage();
    heading("Other products", "Further platforms built and maintained by RTL.");
    table(others.map((a) => [a.name, a.description || a.category || "", hostOf(a.href)]), [CW * 0.25, CW * 0.5, CW * 0.25], { head: ["Product", "Description", "Website"], size: 8.6 });
  }
  if (S.includePlannedProducts && comingSoonProducts.length) {
    ensure(60);
    heading("In development");
    table(comingSoonProducts.map((c) => [c.name, c.description || ""]), [CW * 0.3, CW * 0.7], { head: ["Product", "Description"], size: 8.6 });
  }

  // ---------------- contact ----------------
  ensure(110);
  if (y > 40) y += 4;
  heading("Contact", "For partnerships, pilots, institutional deployments or custom development.");
  const contactRows = [
    ["Email", S.contactEmail || contact.email],
    ["Phone / WhatsApp", contact.phone],
    ["Website", S.website],
    ["LinkedIn", contact.companyLinkedIn],
    ["GitHub", contact.github],
    ["Instagram", contact.instagram ? "@resilience_technologies_labs" : null],
    ["Address", "Kuri, Islamabad, Pakistan"],
  ].filter(([, v]) => v);
  table(contactRows.map(([k, v]) => [k, String(v).replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/$/, "")]), [50, CW - 50], { size: 9.5 });

  doc.setProperties({
    title: "Resilience Technologies Labs - Company Profile",
    author: "Resilience Technologies Labs (SMC-Private) Limited",
    subject: "Company profile",
    creator: "Resilience Technologies Labs",
  });
  doc.save(`Resilience_Technologies_Labs_Company_Profile_${now.getFullYear()}.pdf`);
}
