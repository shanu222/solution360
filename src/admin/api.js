import { API_URL } from "../content/liveContent";

const TOKEN_KEY = "rtl-admin-token";

export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setToken = (t) => {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = "GET", body, form } = {}) {
  if (!API_URL) throw new ApiError("The admin API is not configured. Set VITE_API_URL on the website deployment.", 0);
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError("Cannot reach the admin API. Check that the Railway service is running.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) setToken(null);
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export const apiConfigured = Boolean(API_URL);

let storageInfo = null;
/** Whether uploads go to Cloudflare R2 (asked once per session). */
export async function getStorageInfo() {
  if (!storageInfo) storageInfo = api("/api/admin/storage").catch(() => ({ r2: { enabled: false } }));
  return storageInfo;
}

function putWithProgress(url, file, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new ApiError(`Cloud upload failed (${xhr.status}). Check the R2 bucket CORS settings.`, xhr.status));
    xhr.onerror = () => reject(new ApiError("Cloud upload was blocked. Add your website to the R2 bucket's CORS policy.", 0));
    xhr.send(file);
  });
}

/**
 * Uploads an image or video with progress (0–100). Resolves with { id, url }.
 * With Cloudflare R2 configured, the file goes straight to R2; otherwise it is stored by the API.
 */
export async function uploadMedia(file, onProgress = () => {}) {
  const info = await getStorageInfo();
  if (info?.r2?.enabled) {
    const contentType = file.type || "application/octet-stream";
    const signed = await api("/api/admin/uploads/sign", { method: "POST", body: { filename: file.name, contentType, size: file.size } });
    await putWithProgress(signed.uploadUrl, file, signed.contentType, onProgress);
    const done = await api("/api/admin/uploads/complete", {
      method: "POST",
      body: { id: signed.id, key: signed.key, filename: file.name, contentType: signed.contentType, size: file.size },
    });
    onProgress(100);
    return done;
  }
  return uploadToApi(file, onProgress);
}

function uploadToApi(file, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    if (!API_URL) return reject(new ApiError("The admin API is not configured.", 0));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/admin/media`);
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else {
        if (xhr.status === 401) setToken(null);
        reject(new ApiError(data.error || `Upload failed (${xhr.status})`, xhr.status));
      }
    };
    xhr.onerror = () => reject(new ApiError("Upload failed. Check your connection and try again.", 0));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
