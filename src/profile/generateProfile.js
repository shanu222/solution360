/**
 * Downloads the company profile, built from the website's current data.
 * Visitors get the PDF; the admin panel can also download an editable PowerPoint.
 */
import { buildProfileDeck, H, W } from "./profileDeck";

const FILE = (year, ext, name = "Company_Profile") => `Resilience_Technologies_Labs_${name}_${year}.${ext}`;
const rgb = (hex) => [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];

// The PDF's built-in fonts cover Latin-1 only.
const pdfSafe = (s) =>
  String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7E -ÿ–—•·\n]/g, "");

async function renderPdf({ pages, year, fileName = "Company_Profile", title = "Company Profile" }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "in", format: [W, H], orientation: "landscape", compress: true });
  pages.forEach((page, idx) => {
    if (idx) doc.addPage([W, H], "landscape");
    for (const el of page.els) {
      if (el.type === "rect") {
        if (el.fill) doc.setFillColor(...rgb(el.fill));
        if (el.line) {
          doc.setDrawColor(...rgb(el.line));
          doc.setLineWidth(0.75 / 72);
        }
        doc.rect(el.x, el.y, el.w, el.h, el.fill && el.line ? "FD" : el.fill ? "F" : "S");
      } else if (el.type === "circle") {
        doc.setFillColor(...rgb(el.fill));
        doc.circle(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, "F");
      } else if (el.type === "line") {
        doc.setDrawColor(...rgb(el.color));
        doc.setLineWidth(el.width / 72);
        doc.line(el.x, el.y, el.x2, el.y2);
      } else if (el.type === "image") {
        doc.addImage(el.data, el.png ? "PNG" : "JPEG", el.x, el.y, el.w, el.h, undefined, "FAST");
      } else if (el.type === "text") {
        doc.setFont("helvetica", el.bold ? (el.italic ? "bolditalic" : "bold") : el.italic ? "italic" : "normal");
        doc.setFontSize(el.size);
        doc.setTextColor(...rgb(el.color));
        if (el.charSpacing) doc.setCharSpace(el.charSpacing / 72);
        const step = (el.size / 72) * el.lh;
        let lines = pdfSafe(el.text)
          .split("\n")
          .flatMap((para) => doc.splitTextToSize(para, el.w));
        const maxLines = Math.max(1, Math.floor((el.h + step * 0.35) / step));
        if (lines.length > maxLines) {
          lines = lines.slice(0, maxLines);
          lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s+\S*$/, "")}...`;
        }
        const baseline = el.y + (el.size / 72) * 0.85;
        const x = el.align === "right" ? el.x + el.w : el.align === "center" ? el.x + el.w / 2 : el.x;
        lines.forEach((ln, i) => {
          const opts = { align: el.align };
          if (el.link) doc.textWithLink(ln, x, baseline + i * step, { url: el.link, ...opts });
          else doc.text(ln, x, baseline + i * step, opts);
        });
        if (el.charSpacing) doc.setCharSpace(0);
      }
    }
  });
  doc.setProperties({ title: `Resilience Technologies Labs - ${title}`, author: "Resilience Technologies Labs (SMC-Private) Limited", subject: title });
  doc.save(FILE(year, "pdf", fileName));
}

async function renderPptx({ pages, year, fileName = "Company_Profile", title = "Company Profile" }) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
  pptx.author = "Resilience Technologies Labs";
  pptx.company = "Resilience Technologies Labs (SMC-Private) Limited";
  pptx.title = title;
  for (const page of pages) {
    const slide = pptx.addSlide();
    for (const el of page.els) {
      if (el.type === "rect") {
        slide.addShape(pptx.ShapeType.rect, {
          x: el.x, y: el.y, w: el.w, h: el.h,
          fill: el.fill ? { color: el.fill } : { type: "none" },
          line: el.line ? { color: el.line, width: 0.75 } : { type: "none" },
        });
      } else if (el.type === "circle") {
        slide.addShape(pptx.ShapeType.ellipse, { x: el.x, y: el.y, w: el.w, h: el.h, fill: { color: el.fill }, line: { type: "none" } });
      } else if (el.type === "line") {
        slide.addShape(pptx.ShapeType.line, { x: el.x, y: el.y, w: Math.max(0.0001, el.x2 - el.x), h: Math.max(0, el.y2 - el.y), line: { color: el.color, width: el.width } });
      } else if (el.type === "image") {
        slide.addImage({ data: el.data, x: el.x, y: el.y, w: el.w, h: el.h });
      } else if (el.type === "text") {
        slide.addText(el.link ? [{ text: el.text, options: { hyperlink: { url: el.link } } }] : el.text, {
          x: el.x, y: el.y - 0.02, w: el.w, h: el.h,
          fontFace: "Arial", fontSize: el.size, bold: el.bold, italic: el.italic, color: el.color,
          align: el.align, valign: "top", margin: 0, lineSpacingMultiple: el.lh,
          charSpacing: el.charSpacing || undefined, fit: "shrink", isTextBox: true,
        });
      }
    }
  }
  // Remove folder entries from the ZIP: some cloud editors refuse files that contain them.
  const raw = await pptx.write({ outputType: "arraybuffer" });
  const { default: JSZip } = await import("jszip");
  const src = await JSZip.loadAsync(raw);
  const zip = new JSZip();
  for (const name of Object.keys(src.files)) {
    const entry = src.files[name];
    if (!entry.dir) zip.file(name, await entry.async("uint8array"), { createFolders: false });
  }
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = FILE(year, "pptx", fileName);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function generateCompanyProfile({ format = "pdf" } = {}) {
  const deck = await buildProfileDeck();
  if (format === "pptx") return renderPptx(deck);
  return renderPdf(deck);
}

/** Investor pitch deck (admin only), built from the same live data plus the "Investor deck" section. */
export async function generatePitchDeck({ format = "pdf" } = {}) {
  const { buildPitchDeck } = await import("./pitchDeck");
  const deck = { ...(await buildPitchDeck()), fileName: "Investor_Pitch_Deck", title: "Investor Presentation" };
  if (format === "pptx") return renderPptx(deck);
  return renderPdf(deck);
}
