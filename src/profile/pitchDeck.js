/**
 * Investor pitch deck, built from the website's live data (products, team, counts) and the
 * "Investor deck" section of the admin panel (business models, roadmap, ask). Slides whose
 * content is empty are skipped, so the deck never shows invented figures.
 */
import { contact, corporateFacts, team } from "../data/company";
import { mobileApps } from "../data/mobileApps";
import { pitch } from "../data/pitch";
import { domains, getDeployments, STATUS } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";
import { profileSettings } from "../content/liveContent";
import { getCompanyStats } from "../content/stats";
import { groupTeam } from "../components/TeamSection";
import { C, CW, H, MX, W, clip, contentPage, footer, img, initials, line, norm, rect, tableEls, text } from "./profileDeck";

const MINT = "5FD9BF";

function findProduct(name) {
  const n = norm(name);
  const app = mobileApps.find((a) => norm(a.name) === n || norm(a.fullName) === n);
  const web = webPlatforms.find((w) => norm(w.name) === n);
  const port = domains.flatMap((d) => (d.applications || []).map((a) => ({ ...a, area: d.name }))).find((a) => norm(a.name) === n);
  if (!app && !web && !port) return null;
  return {
    name: app?.fullName || app?.name || web?.name || port?.name,
    summary: app?.summary || web?.summary || port?.description || "",
    area: port?.area || app?.category || web?.category || "",
    screen: app?.screens?.[0] || null,
    image: web?.image || null,
    platforms: port ? Object.keys(getDeployments(port)) : app ? ["android"] : ["web"],
    link: app?.links?.android || web?.url || port?.href || null,
  };
}

export async function buildPitchDeck() {
  const P = pitch;
  const S = profileSettings;
  const now = new Date();
  const year = now.getFullYear();
  const monthYear = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const stats = getCompanyStats();
  const fact = (re) => corporateFacts.find((f) => re.test(f.label))?.value;
  const incorporated = fact(/Incorporat/i);
  const cui = fact(/CUI|Unique/i);
  const email = S.contactEmail || contact.email;
  const label = "Investor Presentation";

  const liveDomains = domains
    .map((d) => ({ ...d, live: (d.applications || []).filter((a) => a.status === STATUS.LIVE) }))
    .filter((d) => d.live.length);
  const people = groupTeam(team, "profile").flatMap((g) => g.members);
  const models = (P.businessModels || []).filter((m) => m && String(m.product || "").trim());
  const flagship = (P.flagship?.length ? P.flagship : mobileApps.slice(0, 3).map((a) => a.name)).map(findProduct).filter(Boolean).slice(0, 3);
  const pages = [];
  let n = 0;
  const section = () => {
    n += 1;
    return n;
  };

  // ---------- Cover ----------
  {
    const e = [rect(0, 0, W, H, C.navy), rect(0, H - 0.14, W, 0.14, C.accent)];
    const logo = await img("/logo.png", 0.8, 0.75, 1.15, 1.15, { png: true, maxPx: 600 });
    if (logo) e.push(logo);
    e.push(text(`${(P.title || "Investor Presentation").toUpperCase()}  ${year}`, 0.8, 2.55, 7, 0.3, { size: 11, bold: true, color: MINT, charSpacing: 2 }));
    e.push(text("Resilience\nTechnologies Labs", 0.8, 2.95, 7, 1.7, { size: 44, bold: true, color: C.white, lh: 1.05 }));
    e.push(text(P.tagline || S.tagline, 0.8, 4.75, 6.6, 0.8, { size: 17, color: C.white }));
    e.push(text(P.confidentiality || "", 0.8, 6.35, 6.5, 0.3, { size: 9.5, italic: true, color: C.paleOnNavy }));
    e.push(text(`${S.website}   ·   ${monthYear}`, 8.1, 6.35, 4.6, 0.3, { size: 10, color: C.paleOnNavy, align: "right" }));
    const shots = flagship.filter((f) => f.screen).slice(0, 3);
    const pos = [[8.15, 1.95], [9.95, 1.2], [11.75, 1.95]];
    for (let i = 0; i < shots.length; i += 1) {
      const [x, y] = pos[i];
      e.push(rect(x - 0.06, y - 0.06, 1.74, 3.42, C.navy2));
      const im = await img(shots[i].screen, x, y, 1.62, 3.3, { fit: "cover", maxPx: 700 });
      if (im) e.push(im);
    }
    pages.push({ els: e, noFooter: true });
  }

  // ---------- Problem ----------
  if (P.problem?.length) {
    const p = contentPage(pages, section(), "The problem", "The problem we are solving");
    const items = P.problem.slice(0, 4);
    const cw = (CW - 0.3 * (items.length - 1)) / items.length;
    items.forEach((t, i) => {
      const x = MX + i * (cw + 0.3);
      p.els.push(rect(x, 1.9, cw, 4.3, C.soft));
      p.els.push(rect(x, 1.9, cw, 0.06, C.accent));
      p.els.push(text(String(i + 1).padStart(2, "0"), x + 0.3, 2.2, 1, 0.6, { size: 30, bold: true, color: C.accent }));
      p.els.push(text(t, x + 0.3, 3.05, cw - 0.6, 3.0, { size: 15, color: C.navy, lh: 1.35 }));
    });
  }

  // ---------- Solution ----------
  {
    const p = contentPage(pages, section(), "Our solution", "What we build");
    p.els.push(text(P.solution || S.intro, MX, 1.7, 6.2, 2.2, { size: 15, color: C.navy, lh: 1.4 }));
    const cols = 2;
    const cw = 2.85;
    liveDomains.slice(0, 8).forEach((d, i) => {
      const x = 7.2 + (i % cols) * (cw + 0.18);
      const y = 1.7 + Math.floor(i / cols) * 1.15;
      p.els.push(rect(x, y, cw, 1.0, C.soft));
      p.els.push(rect(x, y, 0.06, 1.0, C.accent));
      p.els.push(text(d.name, x + 0.22, y + 0.16, cw - 0.35, 0.3, { size: 11.5, bold: true, color: C.navy }));
      p.els.push(text(`${d.live.length} live product${d.live.length === 1 ? "" : "s"}`, x + 0.22, y + 0.52, cw - 0.35, 0.3, { size: 10, color: C.accent }));
    });
    p.els.push(rect(MX, 4.3, 6.2, 2.15, C.navy));
    const tiles = [
      [stats.liveProducts, "live products"],
      [stats.androidPublished, "apps on Google Play"],
      [stats.webPlatforms, "web platforms"],
    ];
    tiles.forEach(([v, l], i) => {
      const x = MX + 0.35 + i * 2.0;
      p.els.push(text(String(v), x, 4.65, 1.8, 0.8, { size: 36, bold: true, color: C.white }));
      p.els.push(text(l, x, 5.5, 1.8, 0.5, { size: 11, color: C.paleOnNavy }));
    });
  }

  // ---------- Flagship products ----------
  if (flagship.length) {
    const p = contentPage(pages, section(), "Flagship products", "Flagship products");
    const cw = (CW - 0.35 * (flagship.length - 1)) / flagship.length;
    for (let i = 0; i < flagship.length; i += 1) {
      const f = flagship[i];
      const x = MX + i * (cw + 0.35);
      p.els.push(rect(x, 1.7, cw, 2.75, C.soft));
      const im = f.screen
        ? await img(f.screen, x + (cw - 1.25) / 2, 1.82, 1.25, 2.5, { fit: "cover", maxPx: 600 })
        : f.image
          ? await img(f.image, x + 0.15, 1.85, cw - 0.3, 2.45, { fit: "contain", maxPx: 1000 })
          : null;
      if (im) p.els.push(rect(im.x - 0.03, im.y - 0.03, im.w + 0.06, im.h + 0.06, C.rule), im);
      p.els.push(text(f.name, x, 4.6, cw, 0.35, { size: 15, bold: true, color: C.navy }));
      p.els.push(text(f.area, x, 4.95, cw, 0.25, { size: 9.5, color: C.muted }));
      p.els.push(text(clip(f.summary, 150), x, 5.25, cw, 0.8, { size: 10.5 }));
      const m = models.find((bm) => norm(bm.product) === norm(f.name) || findProduct(bm.product)?.name === f.name);
      if (m) p.els.push(text(`Model: ${m.stream}${m.status === "Planned" ? " (planned)" : ""}`, x, 6.15, cw, 0.25, { size: 9.5, bold: true, color: C.accent }));
    }
  }

  // ---------- Business model overview ----------
  if (models.length) {
    const p = contentPage(pages, section(), "Business model", "How we make money", "Several revenue streams across the portfolio, some already in place and others planned.");
    const streams = [];
    models.forEach((m) => {
      let s = streams.find((x) => x.stream === m.stream);
      if (!s) streams.push((s = { stream: m.stream, inPlace: [], planned: [], free: [] }));
      const nm = findProduct(m.product)?.name || m.product;
      if (m.status === "Planned") s.planned.push(nm);
      else if (m.status === "Not monetised") s.free.push(nm);
      else s.inPlace.push(nm);
    });
    streams.sort((a, b) => b.inPlace.length - a.inPlace.length || b.planned.length - a.planned.length);
    const shown = streams.slice(0, 8);
    const cols = shown.length > 6 ? 4 : 3;
    const cw = (CW - 0.3 * (cols - 1)) / cols;
    const ch = 2.05;
    shown.forEach((s, i) => {
      const x = MX + (i % cols) * (cw + 0.3);
      const y = 2.05 + Math.floor(i / cols) * (ch + 0.2);
      p.els.push(rect(x, y, cw, ch, C.white, C.rule));
      p.els.push(rect(x, y, cw, 0.06, s.inPlace.length ? C.accent : C.paleOnNavy));
      p.els.push(text(s.stream, x + 0.22, y + 0.2, cw - 0.44, 0.55, { size: 13, bold: true, color: C.navy }));
      p.els.push(text(s.inPlace.length ? "IN PLACE" : s.planned.length ? "PLANNED" : "FREE / NOT MONETISED", x + 0.22, y + ch - 0.36, cw - 0.44, 0.25, { size: 8, bold: true, color: s.inPlace.length ? C.accent : C.muted, charSpacing: 1 }));
      const names = [...s.inPlace, ...s.planned.map((nm) => `${nm} (planned)`), ...s.free];
      p.els.push(text(clip(names.join(", "), 150), x + 0.22, y + 0.8, cw - 0.44, ch - 1.3, { size: 10, color: C.ink, lh: 1.3 }));
    });
  }

  // ---------- Business model by product ----------
  if (models.length) {
    const per = 10;
    for (let i = 0; i < models.length; i += per) {
      const p = contentPage(pages, i ? n : section(), "Business model", i ? "Business model by product (continued)" : "Business model by product");
      const rows = models.slice(i, i + per).map((m) => [findProduct(m.product)?.name || m.product, m.stream, clip(m.detail, 105), m.status || "In place"]);
      const t = tableEls(MX, 1.75, [3.0, 2.75, 5.08, 1.2], rows, { head: ["Product", "Revenue stream", "How it earns", "Status"], rowH: 0.46, size: 9.5 });
      p.els.push(...t.els);
    }
  }

  // ---------- Traction ----------
  {
    const p = contentPage(pages, section(), "Traction", "Traction so far");
    const auto = [
      [String(stats.liveProducts), "live products"],
      [String(stats.androidPublished), `apps published on Google Play${stats.androidTesting ? ` (+${stats.androidTesting} in testing)` : ""}`],
      [String(stats.webPlatforms), "web platforms live"],
      [String(stats.iosApps), "apps on the Apple App Store"],
      [String(people.length), "team members"],
      [incorporated || String(year), "incorporated (SECP)"],
    ].filter(([v]) => v && v !== "0");
    const tw = (CW - 0.25 * 2) / 3;
    auto.slice(0, 6).forEach(([v, l], i) => {
      const x = MX + (i % 3) * (tw + 0.25);
      const y = 1.75 + Math.floor(i / 3) * 1.35;
      p.els.push(rect(x, y, tw, 1.2, i < 3 ? C.navy : C.soft));
      p.els.push(text(v, x + 0.3, y + 0.15, tw - 0.5, 0.6, { size: v.length > 6 ? 20 : 30, bold: true, color: i < 3 ? C.white : C.navy }));
      p.els.push(text(l, x + 0.3, y + 0.78, tw - 0.5, 0.35, { size: 10.5, color: i < 3 ? C.paleOnNavy : C.muted }));
    });
    const metrics = (P.metrics || []).filter((m) => m && m.value && m.label);
    if (metrics.length) {
      p.els.push(text("KEY METRICS", MX, 4.6, 4, 0.25, { size: 9, bold: true, color: C.accent, charSpacing: 1 }));
      metrics.slice(0, 5).forEach((m, i) => {
        const w = CW / Math.min(5, metrics.length);
        const x = MX + i * w;
        p.els.push(text(m.value, x, 4.95, w - 0.2, 0.55, { size: String(m.value).length > 12 ? 15 : 22, bold: true, color: C.navy }));
        p.els.push(text(m.label + (m.note ? ` (${m.note})` : ""), x, 5.55, w - 0.2, 0.55, { size: 10, color: C.muted }));
      });
    } else {
      p.els.push(text("All counts are taken live from our product catalogue.", MX, 4.7, 8, 0.3, { size: 10, italic: true, color: C.muted }));
    }
  }

  // ---------- Market (only with real, sourced figures) ----------
  const market = (P.market || []).filter((m) => m && m.value && m.label);
  if (market.length) {
    const p = contentPage(pages, section(), "Market", "Market opportunity");
    const w = (CW - 0.3 * (Math.min(4, market.length) - 1)) / Math.min(4, market.length);
    market.slice(0, 4).forEach((m, i) => {
      const x = MX + i * (w + 0.3);
      p.els.push(rect(x, 1.9, w, 3.6, i === 0 ? C.navy : C.soft));
      p.els.push(text(m.value, x + 0.3, 2.2, w - 0.6, 0.9, { size: 32, bold: true, color: i === 0 ? C.white : C.navy }));
      p.els.push(text(m.label, x + 0.3, 3.2, w - 0.6, 1.2, { size: 13, color: i === 0 ? C.paleOnNavy : C.ink }));
      if (m.source) p.els.push(text(`Source: ${m.source}`, x + 0.3, 4.9, w - 0.6, 0.5, { size: 8.5, italic: true, color: i === 0 ? C.paleOnNavy : C.muted }));
    });
  }

  // ---------- Go-to-market and advantages ----------
  if (P.goToMarket?.length || P.advantages?.length) {
    const p = contentPage(pages, section(), "Strategy", "Go-to-market and why we win");
    const col = (title, items, x) => {
      p.els.push(text(title.toUpperCase(), x, 1.75, 5.5, 0.25, { size: 9.5, bold: true, color: C.accent, charSpacing: 1 }));
      items.slice(0, 5).forEach((t, i) => {
        const y = 2.15 + i * 0.92;
        p.els.push(rect(x, y + 0.08, 0.09, 0.09, C.accent));
        p.els.push(text(t, x + 0.3, y, 5.4, 0.85, { size: 12.5, color: C.navy, lh: 1.3 }));
        p.els.push(line(x, y + 0.82, x + 5.7, y + 0.82, C.rule, 0.5));
      });
    };
    if (P.goToMarket?.length) col("Go-to-market", P.goToMarket, MX);
    if (P.advantages?.length) col("Competitive advantage", P.advantages, P.goToMarket?.length ? 6.95 : MX);
  }

  // ---------- Team ----------
  if (people.length) {
    const p = contentPage(pages, section(), "Team", "Team");
    const list = people.slice(0, 8);
    const single = list.length <= 4; // one row of larger cards with bios
    const cols = single ? Math.max(list.length, 3) : 4;
    const cw = (CW - 0.25 * (cols - 1)) / cols;
    const ch = single ? 4.4 : 2.15;
    const ps = single ? 1.5 : 0.95;
    for (let i = 0; i < list.length; i += 1) {
      const m = list[i];
      const x = MX + (i % cols) * (cw + 0.25);
      const y = 1.75 + Math.floor(i / cols) * (ch + 0.2);
      p.els.push(rect(x, y, cw, ch, C.white, C.rule));
      const ph = m.photo ? await img(m.photo, x + 0.25, y + 0.25, ps, ps, { fit: "cover", maxPx: 500 }) : null;
      if (ph) p.els.push(ph);
      else {
        p.els.push(rect(x + 0.25, y + 0.25, ps, ps, C.navy));
        p.els.push(text(initials(m.name), x + 0.25, y + 0.25 + ps / 2 - 0.22, ps, 0.45, { size: single ? 24 : 18, bold: true, color: C.white, align: "center" }));
      }
      const ty = y + ps + 0.4;
      p.els.push(text(m.name, x + 0.25, ty, cw - 0.5, 0.32, { size: 14, bold: true, color: C.navy }));
      p.els.push(text([m.role, m.engagement].filter(Boolean).join(" · "), x + 0.25, ty + 0.36, cw - 0.5, 0.5, { size: 10, color: C.accent }));
      if (single && m.bio) p.els.push(text(clip(m.bio, 200), x + 0.25, ty + 0.95, cw - 0.5, ch - (ty - y) - 1.05, { size: 10, color: C.ink, lh: 1.3 }));
    }
  }

  // ---------- Roadmap ----------
  const roadmap = (P.roadmap || []).filter((r) => r && r.milestone);
  if (roadmap.length) {
    const p = contentPage(pages, section(), "Roadmap", "Roadmap");
    const items = roadmap.slice(0, 6);
    const step = CW / items.length;
    p.els.push(line(MX, 3.0, W - MX, 3.0, C.navy, 2));
    items.forEach((r, i) => {
      const x = MX + i * step;
      p.els.push(rect(x, 2.86, 0.28, 0.28, i === 0 ? C.accent : C.navy));
      p.els.push(text(r.period || "", x, 2.25, step - 0.2, 0.4, { size: 14, bold: true, color: C.accent }));
      p.els.push(text(r.milestone, x, 3.4, step - 0.25, 2.2, { size: 12, color: C.navy, lh: 1.35 }));
    });
  }

  // ---------- The ask ----------
  if (String(P.askAmount || "").trim()) {
    const p = contentPage(pages, section(), "The ask", "The ask");
    p.els.push(rect(MX, 1.75, 4.6, 4.7, C.navy));
    p.els.push(text("WE ARE RAISING", MX + 0.4, 2.1, 3.8, 0.25, { size: 9.5, bold: true, color: MINT, charSpacing: 1 }));
    p.els.push(text(P.askAmount, MX + 0.4, 2.5, 3.9, 1.0, { size: 34, bold: true, color: C.white }));
    if (P.askInstrument) p.els.push(text(P.askInstrument, MX + 0.4, 3.6, 3.9, 1.0, { size: 13, color: C.paleOnNavy }));
    const goals = (P.askMilestones || []).filter(Boolean);
    if (goals.length) {
      p.els.push(text("THIS ROUND WILL", MX + 0.4, 4.55, 3.8, 0.25, { size: 9, bold: true, color: MINT, charSpacing: 1 }));
      p.els.push(text(goals.slice(0, 4).map((g) => `•  ${g}`).join("\n"), MX + 0.4, 4.85, 3.9, 1.55, { size: 9.5, color: C.white, lh: 1.25 }));
    }
    const uses = (P.useOfFunds || []).filter((u) => u && u.label);
    if (uses.length) {
      p.els.push(text("USE OF FUNDS", 5.8, 1.85, 5, 0.25, { size: 9.5, bold: true, color: C.accent, charSpacing: 1 }));
      const max = 100; // bars show each share of the whole round
      uses.slice(0, 6).forEach((u, i) => {
        const y = 2.3 + i * 0.68;
        const pct = Number(u.percent) || 0;
        p.els.push(text(u.label, 5.8, y, 4.6, 0.3, { size: 12, color: C.navy }));
        if (pct) p.els.push(text(`${pct}%`, 11.6, y, 1.08, 0.3, { size: 12, bold: true, color: C.navy, align: "right" }));
        p.els.push(rect(5.8, y + 0.36, 6.88, 0.1, C.soft));
        if (pct) p.els.push(rect(5.8, y + 0.36, (6.88 * pct) / max, 0.1, C.accent));
      });
    }
  }

  // ---------- Closing ----------
  {
    const e = [rect(0, 0, W, H, C.navy), rect(0, H - 0.14, W, 0.14, C.accent)];
    const logo = await img("/logo.png", 0.8, 0.8, 1.0, 1.0, { png: true, maxPx: 500 });
    if (logo) e.push(logo);
    e.push(text("Thank you", 0.8, 2.4, 6, 0.9, { size: 44, bold: true, color: C.white }));
    e.push(text("We would welcome the chance to walk you through the products and the numbers in more detail.", 0.8, 3.45, 5.6, 0.9, { size: 14, color: C.paleOnNavy }));
    const rows = [
      ["Contact", "Shahnawaz, Founder & CEO"],
      ["Email", email],
      ["Phone / WhatsApp", contact.phone],
      ["Website", S.website],
      ["Company", cui ? `SECP CUI ${cui}, Islamabad` : "Islamabad, Pakistan"],
    ].filter(([, v]) => v);
    rows.forEach(([k, v], i) => {
      const y = 1.9 + i * 0.78;
      e.push(text(k.toUpperCase(), 7.6, y, 4.8, 0.22, { size: 8.5, bold: true, color: MINT, charSpacing: 1 }));
      e.push(text(v, 7.6, y + 0.26, 5.0, 0.35, { size: 15, color: C.white }));
      e.push(line(7.6, y + 0.68, W - 0.8, y + 0.68, "2A4A73", 0.5));
    });
    pages.push({ els: e, noFooter: true });
  }

  pages.forEach((pg, i) => {
    if (!pg.noFooter) footer(pg, i + 1, year, label);
  });
  return { pages, year };
}
