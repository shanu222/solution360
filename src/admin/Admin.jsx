import { AlertTriangle, CheckCircle2, Code2, ExternalLink, FileDown, FolderKanban, Globe, Image as ImageIcon, KeyRound, LayoutDashboard, Loader2, LogOut, RotateCcw, Save, Smartphone, Building2, Rocket, Trash2, Copy, Users, Clapperboard, Presentation } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { applyContent, defaults } from "../content/liveContent";
import { api, apiConfigured, getStorageInfo, getToken, setToken, uploadMedia } from "./api";
import { Field, FieldGroup, inputCls } from "./Fields";
import { prepareImage } from "./prepareImage";
import { SECTIONS } from "./schemas";

const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const slugify = (s) => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** Tidies form data before saving: trims lists, drops empty links, fills missing IDs. */
function normalize(value, fields) {
  if (Array.isArray(value)) return value.map((v) => normalize(v, fields));
  if (!value || typeof value !== "object") return value;
  const out = { ...value };
  for (const f of fields || []) {
    const v = out[f.key];
    if (f.type === "tags") out[f.key] = (Array.isArray(v) ? v : []).map((s) => String(s).trim()).filter(Boolean);
    if (f.type === "images") out[f.key] = (Array.isArray(v) ? v : []).filter(Boolean);
    if (f.type === "links") {
      const clean = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, String(x || "").trim()]).filter(([, x]) => x));
      if (Object.keys(clean).length) out[f.key] = clean;
      else if (f.key === "links") out[f.key] = {};
      else delete out[f.key];
    }
    if (["image", "url", "text", "textarea", "video", "suggest"].includes(f.type) && typeof v === "string") out[f.key] = v.trim();
    if (f.type === "list") out[f.key] = normalize(Array.isArray(v) ? v : [], f.fields);
    if (f.type === "object") out[f.key] = normalize(v || {}, f.fields);
  }
  if (fields?.some((f) => f.key === "id") && !out.id) out.id = slugify(out.name || out.title || out.label) || `item-${Date.now()}`;
  if (fields?.some((f) => f.key === "slug") && !out.slug) out.slug = slugify(out.name);
  return out;
}

function validate(data, section) {
  if (section.kind !== "list") return null;
  const ids = new Set();
  for (const item of data) {
    for (const f of section.fields) {
      if (!f.required) continue;
      const v = item?.[f.key];
      const empty = Array.isArray(v) ? v.length === 0 : !String(v ?? "").trim();
      if (empty) return `“${item?.name || "An item"}” is missing ${f.label}.`;
    }
    if (item.id) {
      if (ids.has(item.id)) return `Two items share the ID “${item.id}”. IDs must be unique.`;
      ids.add(item.id);
    }
  }
  return null;
}

// ---------------- login ----------------
function Login({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api("/api/admin/login", { method: "POST", body: { email, password } });
      setToken(res.token);
      onDone(res.email);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-[#0b2545] to-[#13315c] px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-11 w-11" />
          <div>
            <p className="text-sm font-bold tracking-wide text-[#0b2545]">RTL ADMIN</p>
            <p className="text-xs text-slate-500">Resilience Technologies Labs</p>
          </div>
        </div>
        {!apiConfigured && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">The admin API is not configured yet. Set <code>VITE_API_URL</code> on the website and redeploy.</p>
        )}
        <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="admin-email">Email</label>
        <input id="admin-email" type="email" autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="mb-1 mt-4 block text-sm font-semibold text-slate-700" htmlFor="admin-pass">Password</label>
        <input id="admin-pass" type="password" autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0b2545] font-semibold text-white hover:bg-[#13315c] disabled:opacity-70">
          {busy && <Loader2 size={16} className="animate-spin" />} Sign in
        </button>
        <Link to="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-slate-700">← Back to website</Link>
      </form>
    </div>
  );
}

// ---------------- section editor ----------------
function SectionEditor({ section, stored, legacy, onSaved }) {
  const initial = useMemo(() => {
    const base = clone(defaults[section.key]);
    const saved = clone(stored?.data);
    // Object sections: keep built-in fields that were added after this section was last saved.
    if (section.kind === "object" && saved && typeof saved === "object" && !Array.isArray(saved)) return { ...base, ...saved };
    const value = saved ?? clone(legacy) ?? base;
    // Team: show the visibility choice for entries saved before it existed.
    if (section.key === "team" && Array.isArray(value)) {
      return value.map(({ showOnWebsite, ...m }) => ({ ...m, visibility: m.visibility || (showOnWebsite === false ? "hidden" : "both") }));
    }
    return value;
  }, [stored, legacy, section.key, section.kind]);
  const [draft, setDraft] = useState(initial);
  const [json, setJson] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    setDraft(clone(initial));
    setJson(false);
  }, [initial]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const save = async () => {
    let data = draft;
    if (json) {
      try {
        data = JSON.parse(jsonText);
      } catch (e) {
        setMsg({ type: "error", text: `The JSON is not valid: ${e.message}` });
        return;
      }
    }
    data = normalize(data, section.fields);
    const problem = validate(data, section);
    if (problem) {
      setMsg({ type: "error", text: problem });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await api(`/api/admin/content/${section.key}`, { method: "PUT", body: { data } });
      setMsg({ type: "ok", text: "Saved. The website and the downloadable profile now use these changes." });
      onSaved();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm(`Reset “${section.title}” to the content built into the website code? Your edits to this section will be removed.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/content/${section.key}`, { method: "DELETE" });
      setMsg({ type: "ok", text: "Reset to the built-in content." });
      onSaved();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="sticky top-[49px] z-10 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:top-0">
        <div className="mr-auto w-full min-w-0 sm:w-auto">
          <h1 className="text-xl font-bold text-slate-900">{section.title}</h1>
          <p className="text-xs text-slate-500">
            {stored ? `Edited ${new Date(stored.updated_at).toLocaleString()} by ${stored.updated_by || "admin"}` : "Showing the content built into the website. Saving creates an editable copy."}
          </p>
        </div>
        <button type="button" onClick={() => { if (!json) setJsonText(JSON.stringify(draft, null, 2)); else { try { setDraft(JSON.parse(jsonText)); } catch { /* keep */ } } setJson(!json); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          <Code2 size={15} /> {json ? "Form view" : "Advanced (JSON)"}
        </button>
        {stored && (
          <button type="button" onClick={reset} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <RotateCcw size={15} /> Reset
          </button>
        )}
        <button type="button" disabled={busy || (!dirty && !json)} onClick={() => setDraft(clone(initial))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40">
          Discard
        </button>
        <button type="button" onClick={save} disabled={busy || (!dirty && !json && Boolean(stored))} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white hover:bg-[#13315c] disabled:opacity-40">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save changes
        </button>
      </div>
      {msg && (
        <div className={`mb-5 flex items-start gap-2 rounded-lg p-3 text-sm ${msg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role="status">
          {msg.type === "ok" ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />} {msg.text}
        </div>
      )}
      {json ? (
        <textarea className={`${inputCls} min-h-[60vh] font-mono text-xs`} value={jsonText} onChange={(e) => setJsonText(e.target.value)} spellCheck={false} />
      ) : section.kind === "list" ? (
        <Field field={{ type: "list", fields: section.fields, itemTitle: section.itemTitle, template: section.template }} value={draft} onChange={setDraft} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <FieldGroup fields={section.fields} value={draft || {}} onChange={setDraft} />
        </div>
      )}
    </div>
  );
}

// ---------------- media ----------------
function MediaLibrary() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [r2, setR2] = useState(null);
  const [limits, setLimits] = useState(null);
  useEffect(() => {
    getStorageInfo().then((i) => {
      setR2(i?.r2?.enabled ? i.r2 : null);
      setLimits(i?.limits || null);
    });
  }, []);
  const load = useCallback(() => api("/api/admin/media").then((r) => setItems(r.items)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const upload = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    setBusy(true);
    setErr("");
    for (const file of files) {
      try {
        await uploadMedia(file.type.startsWith("video/") ? file : await prepareImage(file));
      } catch (ex) {
        setErr(`${file.name}: ${ex.message}`);
      }
    }
    setBusy(false);
    load();
  };
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Media library</h1>
          <p className="text-xs text-slate-500">{r2 ? `Stored on Cloudflare R2 (bucket “${r2.bucket}”): images up to 15 MB, videos up to ${limits?.videoMB || 2048} MB.` : "Stored in the database: images up to 5 MB, videos up to 60 MB. Add the R2 variables on Railway for larger videos."} Copy a link and paste it into any image or video field.</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <ImageIcon size={15} />} Upload images or videos
          <input type="file" multiple accept="image/*,.heic,.heif,application/pdf,.pdf,video/mp4,video/webm,video/quicktime" className="hidden" onChange={upload} />
        </label>
      </div>
      {err && <p className="mb-4 text-sm text-red-600">{err}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-2">
            {m.mime?.startsWith("video/") ? <video src={`${m.url}#t=0.5`} preload="metadata" muted className="h-28 w-full rounded bg-black object-contain" /> : <img src={m.url} alt={m.filename} className="h-28 w-full rounded object-contain bg-slate-50" loading="lazy" />}
            <p className="mt-1 truncate text-xs text-slate-600" title={m.filename}>{m.filename}</p>
            <div className="mt-1 flex gap-1">
              <button type="button" className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs" onClick={() => navigator.clipboard?.writeText(m.url)}><Copy size={12} /> Copy link</button>
              <button type="button" className="rounded border border-slate-300 px-2 py-1 text-xs text-red-600" onClick={async () => { if (window.confirm("Delete this image? Pages using it will show a broken image.")) { await api(`/api/admin/media/${m.id}`, { method: "DELETE" }); load(); } }}><Trash2 size={12} /></button>
            </div>
          </div>
        ))}
        {!items.length && <p className="col-span-full text-sm text-slate-500">No uploads yet.</p>}
      </div>
    </div>
  );
}

// ---------------- account ----------------
function Account({ email }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/api/admin/password", { method: "POST", body: { currentPassword: cur, newPassword: next } });
      setMsg({ ok: true, text: "Password changed." });
      setCur("");
      setNext("");
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };
  return (
    <div className="max-w-md">
      <h1 className="mb-1 text-xl font-bold text-slate-900">Account</h1>
      <p className="mb-6 text-sm text-slate-500">Signed in as {email}</p>
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="cur">Current password</label>
          <input id="cur" type="password" autoComplete="current-password" className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="new">New password</label>
          <input id="new" type="password" autoComplete="new-password" minLength={8} className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} required />
        </div>
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
        <button type="submit" className="rounded-lg bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white">Change password</button>
      </form>
    </div>
  );
}

// ---------------- overview ----------------
function Overview({ stored, onOpen }) {
  const [audit, setAudit] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/admin/audit").then((r) => setAudit(r.items)).catch(() => {}); }, [stored]);
  const counts = {
    "Mobile apps": (stored.mobileApps?.data || defaults.mobileApps).length,
    "Web platforms": (stored.webPlatforms?.data || defaults.webPlatforms).length,
    "Portfolio products": (stored.portfolioDomains?.data || defaults.portfolioDomains).reduce((n, d) => n + (d.applications?.length || 0), 0),
    "Team members": (stored.team?.data || stored.company?.data?.team || defaults.team).length,
  };
  const download = async (format, kind = "profile") => {
    setBusy(`${kind}-${format}`);
    try {
      const mod = await import("../profile/generateProfile");
      if (kind === "pitch") await mod.generatePitchDeck({ format });
      else await mod.generateCompanyProfile({ format });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <h1 className="mb-1 text-xl font-bold text-slate-900">Dashboard</h1>
      <p className="mb-6 text-sm text-slate-500">Changes you save here appear on the website and in the downloadable company profile.</p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Object.entries(counts).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-2xl font-bold text-[#0b2545]">{v}</p>
            <p className="text-xs text-slate-500">{k}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => download("pdf")} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-lg bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {busy === "profile-pdf" ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />} Company profile (PDF)
        </button>
        <button type="button" onClick={() => download("pptx")} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {busy === "profile-pptx" ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />} Company profile (PowerPoint)
        </button>
        <button type="button" onClick={() => onOpen("mobileApps")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"><Smartphone size={15} /> Add or edit an app</button>
        <button type="button" onClick={() => download("pdf", "pitch")} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-lg bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {busy === "pitch-pdf" ? <Loader2 size={15} className="animate-spin" /> : <Presentation size={15} />} Investor deck (PDF)
        </button>
        <button type="button" onClick={() => download("pptx", "pitch")} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {busy === "pitch-pptx" ? <Loader2 size={15} className="animate-spin" /> : <Presentation size={15} />} Investor deck (PowerPoint)
        </button>
        <button type="button" onClick={() => onOpen("team")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"><Users size={15} /> Manage team</button>
        <button type="button" onClick={() => onOpen("portfolioDomains")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"><FolderKanban size={15} /> Add a portfolio product</button>
      </div>
      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-wide text-slate-500">Recent activity</h2>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {audit.slice(0, 15).map((a, i) => (
          <div key={i} className="flex flex-col gap-0.5 border-b border-slate-100 px-4 py-2 text-sm last:border-0 sm:flex-row sm:justify-between">
            <span className="text-slate-700">{a.action.replace(/_/g, " ")} {a.target && <b className="font-semibold">{a.target}</b>}</span>
            <span className="text-xs text-slate-500">{new Date(a.at).toLocaleString()}</span>
          </div>
        ))}
        {!audit.length && <p className="p-4 text-sm text-slate-500">No activity yet.</p>}
      </div>
    </div>
  );
}

// ---------------- shell ----------------
const ICONS = { mobileApps: Smartphone, webPlatforms: Globe, portfolioDomains: FolderKanban, comingSoonProducts: Rocket, team: Users, videos: Clapperboard, pitch: Presentation, company: Building2, profile: FileDown };

export default function Admin() {
  useDocumentMeta("Admin | Resilience Technologies Labs", "RTL website administration");
  const [email, setEmail] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [tab, setTab] = useState("overview");
  const [stored, setStored] = useState({});
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api("/api/admin/me").then((r) => setEmail(r.email)).catch(() => setToken(null)).finally(() => setChecking(false));
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api("/api/admin/content");
      const map = {};
      res.items.forEach((it) => { map[it.key] = it; });
      setStored(map);
      setLoadErr("");
      // Refresh this browser's copy of the live site content as well.
      applyContent(Object.fromEntries(res.items.map((it) => [it.key, it.data])));
      try { localStorage.removeItem("rtl-live-content-v1"); } catch { /* ignore */ }
    } catch (e) {
      setLoadErr(e.message);
      if (e.status === 401) setEmail(null);
    }
  }, []);

  useEffect(() => { if (email) load(); }, [email, load]);

  if (checking) return <div className="grid min-h-screen place-items-center text-slate-500"><Loader2 className="animate-spin" /></div>;
  if (!email) return <Login onDone={setEmail} />;

  const nav = [{ key: "overview", title: "Dashboard", Icon: LayoutDashboard }, ...SECTIONS.map((s) => ({ key: s.key, title: s.title, Icon: ICONS[s.key] })), { key: "media", title: "Media library", Icon: ImageIcon }, { key: "account", title: "Account", Icon: KeyRound }];
  const section = SECTIONS.find((s) => s.key === tab);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-[#0b2545] text-white md:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <img src="/logo.png" alt="" className="h-9 w-9" />
          <div>
            <p className="text-sm font-bold">RTL Admin</p>
            <p className="text-[11px] text-sky-200/80">Website & profile</p>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {nav.map(({ key, title, Icon }) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm ${tab === key ? "bg-white/15 font-semibold" : "text-sky-100/85 hover:bg-white/10"}`}>
              <Icon size={16} /> {title}
            </button>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-sky-100/85 hover:bg-white/10"><ExternalLink size={15} /> View website</a>
          <button type="button" onClick={() => { setToken(null); setEmail(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-sky-100/85 hover:bg-white/10"><LogOut size={15} /> Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex h-[49px] items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#0b2545] px-3 md:hidden">
          <img src="/logo.png" alt="" className="h-7 w-7 shrink-0" />
          {nav.map(({ key, title }) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`shrink-0 rounded-md px-2.5 py-1 text-xs ${tab === key ? "bg-white text-[#0b2545]" : "text-white"}`}>{title}</button>
          ))}
          <button type="button" onClick={() => { setToken(null); setEmail(null); }} className="shrink-0 rounded-md px-2.5 py-1 text-xs text-white">Sign out</button>
        </div>
        <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
          {loadErr && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadErr}</div>}
          {tab === "overview" && <Overview stored={stored} onOpen={setTab} />}
          {section && <SectionEditor key={section.key} section={section} stored={stored[section.key]} legacy={section.key === "team" ? stored.company?.data?.team : undefined} onSaved={load} />}
          {tab === "media" && <MediaLibrary />}
          {tab === "account" && <Account email={email} />}
        </main>
      </div>
    </div>
  );
}
