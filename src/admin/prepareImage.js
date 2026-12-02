/**
 * Turns whatever the admin picks for an image field into a web-friendly image before upload:
 * - PDF: the first page is rendered to a JPEG (e.g. a scanned photo or a CV picture page)
 * - HEIC, BMP, TIFF and other formats the browser can read: converted to JPEG
 * - Very large photos: resized to at most 2000 px on the long side
 * PNG, JPEG, WebP, GIF and SVG files that are already small are uploaded unchanged.
 */
const KEEP = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];
const MAX_SIDE = 2000;
const MAX_KEEP_BYTES = 2 * 1024 * 1024;

const baseName = (name) => String(name || "image").replace(/\.[^.]+$/, "");

function canvasToFile(canvas, name, type = "image/jpeg", quality = 0.88) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], `${baseName(name)}.${type === "image/png" ? "png" : "jpg"}`, { type })) : reject(new Error("Could not convert the image."))), type, quality);
  });
}

async function pdfToImage(file) {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(3, MAX_SIDE / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvasToFile(canvas, file.name);
}

async function rasterToImage(file) {
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error("This image format can't be read by the browser. Please use PNG, JPG or PDF.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const keepPng = file.type === "image/png";
  const ctx = canvas.getContext("2d");
  if (!keepPng) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvasToFile(canvas, file.name, keepPng ? "image/png" : "image/jpeg");
}

export async function prepareImage(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) return pdfToImage(file);
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  if (KEEP.includes(file.type) && file.size <= MAX_KEEP_BYTES) return file;
  return rasterToImage(file);
}
