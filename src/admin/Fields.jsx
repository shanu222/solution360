import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, Film, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { uploadMedia } from "./api";
import { prepareImage } from "./prepareImage";

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20";
const labelCls = "mb-1 block text-[13px] font-semibold text-slate-700";
const helpCls = "mt-1 text-xs text-slate-500";
const btnSm = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40";

// Any image the browser can read, plus PDF (first page is turned into an image).
const IMAGE_ACCEPT = "image/*,.heic,.heif,application/pdf,.pdf";
const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime";

function MediaUpload({ onUploaded, accept = IMAGE_ACCEPT, label = "Upload", Icon = ImagePlus }) {
  const [progress, setProgress] = useState(null);
  const [err, setErr] = useState("");
  const onChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setProgress(0);
    setErr("");
    try {
      const ready = accept === IMAGE_ACCEPT ? await prepareImage(file) : file;
      const res = await uploadMedia(ready, setProgress);
      onUploaded(res.url);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setProgress(null);
    }
  };
  const busy = progress !== null;
  return (
    <span className="inline-flex flex-col">
      <label className={`${btnSm} cursor-pointer`}>
        {busy ? <Loader2 size={13} className="animate-spin" /> : <Icon size={13} />}
        {busy ? `Uploading ${progress}%` : label}
        <input type="file" accept={accept} className="hidden" onChange={onChange} disabled={busy} />
      </label>
      {err && <span className="mt-1 text-xs text-red-600">{err}</span>}
    </span>
  );
}

const ImageUpload = (props) => <MediaUpload {...props} />;

const Thumb = ({ src }) =>
  src ? <img src={src} alt="" className="h-16 w-auto max-w-[120px] rounded border border-slate-200 bg-slate-50 object-contain" /> : null;

function ListEditor({ items, onChange, fields, itemTitle = "name", template = {} }) {
  const [open, setOpen] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const list = Array.isArray(items) ? items : [];
  const update = (i, v) => onChange(list.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => {
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
    setOpen(open === i ? i + d : open);
  };
  // Two-step remove (no blocking browser dialog): first click asks, second click removes.
  const remove = (i) => {
    if (confirming !== i) {
      setConfirming(i);
      setTimeout(() => setConfirming((c) => (c === i ? null : c)), 4000);
      return;
    }
    onChange(list.filter((_, k) => k !== i));
    setConfirming(null);
    setOpen(null);
  };
  return (
    <div className="space-y-2">
      {list.map((item, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center gap-2 px-3 py-2">
            <button type="button" className="flex min-w-0 flex-1 basis-full items-center gap-2 text-left text-sm font-semibold text-slate-800 sm:basis-auto" onClick={() => setOpen(open === i ? null : i)}>
              {open === i ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <span className="truncate">{String(item?.[itemTitle] || `Item ${i + 1}`)}</span>
              {item?.status && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{item.status}</span>}
              {item?.role && <span className="hidden truncate text-xs font-normal text-slate-500 sm:inline">{item.role}</span>}
              {item?.group && <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">{item.group}</span>}
              {(item?.visibility && item.visibility !== "both") || item?.showOnWebsite === false ? (
                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
                  {{ website: "website only", profile: "profile only", hidden: "hidden" }[item.visibility] || "hidden"}
                </span>
              ) : null}
              {item?.published === false && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">draft</span>}
              {item?.featured === true && item?.source !== undefined && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">featured</span>}
              {item?.category && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{item.category}</span>}
              {item?.release && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{item.release}</span>}
            </button>
            <button type="button" className={`${btnSm} ${open === i ? "border-sky-400 bg-sky-50 text-sky-700" : ""}`} onClick={() => setOpen(open === i ? null : i)} title="Edit">
              <Pencil size={13} /> {open === i ? "Close" : "Edit"}
            </button>
            <button type="button" className={btnSm} onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><ArrowUp size={13} /></button>
            <button type="button" className={btnSm} onClick={() => move(i, 1)} disabled={i === list.length - 1} title="Move down"><ArrowDown size={13} /></button>
            <button type="button" className={btnSm} onClick={() => onChange([...list.slice(0, i + 1), { ...JSON.parse(JSON.stringify(item)), id: "" , [itemTitle]: `${item?.[itemTitle] || "Item"} (copy)` }, ...list.slice(i + 1)])} title="Duplicate"><Copy size={13} /></button>
            <button type="button" className={`${btnSm} ${confirming === i ? "border-red-500 bg-red-600 text-white hover:bg-red-700" : "text-red-600"}`} onClick={() => remove(i)} title="Remove">
              <Trash2 size={13} /> {confirming === i ? "Confirm remove" : ""}
            </button>
          </div>
          {open === i && (
            <div className="border-t border-slate-100 p-3 sm:p-4">
              <FieldGroup fields={fields} value={item || {}} onChange={(v) => update(i, v)} />
            </div>
          )}
        </div>
      ))}
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-sky-400 px-3 py-2 text-sm font-medium text-sky-700 hover:bg-sky-50"
        onClick={() => {
          onChange([...list, JSON.parse(JSON.stringify(template))]);
          setOpen(list.length);
        }}
      >
        <Plus size={15} /> Add
      </button>
    </div>
  );
}

export function Field({ field, value, onChange }) {
  const { type } = field;
  if (type === "textarea") return <textarea className={`${inputCls} min-h-[96px]`} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  if (type === "select")
    return (
      <select className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {field.options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    );
  if (type === "suggest") {
    const listId = `dl-${field.key}`;
    return (
      <>
        <input className={inputCls} list={listId} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="Start typing or choose…" />
        <datalist id={listId}>
          {field.options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </>
    );
  }
  if (type === "checkbox")
    return (
      <label className="inline-flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4" /> Yes
      </label>
    );
  if (type === "color")
    return (
      <div className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || "") ? value : "#3b82f6"} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 rounded border border-slate-300" />
        <input className={`${inputCls} max-w-[140px]`} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="#3B82F6" />
      </div>
    );
  if (type === "tags")
    return (
      <textarea
        className={`${inputCls} min-h-[72px]`}
        value={(Array.isArray(value) ? value : []).join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        onBlur={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
      />
    );
  if (type === "image")
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Thumb src={value} />
        <input className={`${inputCls} min-w-[220px] flex-1`} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="Upload a file, or paste an image link" />
        <ImageUpload onUploaded={onChange} />
        {value && <button type="button" className={btnSm} onClick={() => onChange(null)}><X size={13} /> Clear</button>}
      </div>
    );
  if (type === "video")
    return (
      <div className="space-y-2">
        <input className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="https://www.youtube.com/watch?v=… or upload a file" />
        <div className="flex flex-wrap items-center gap-2">
          <MediaUpload accept={VIDEO_ACCEPT} label="Upload video" Icon={Film} onUploaded={onChange} />
          {value && <button type="button" className={btnSm} onClick={() => onChange("")}><X size={13} /> Clear</button>}
        </div>
      </div>
    );
  if (type === "images") {
    const list = Array.isArray(value) ? value : [];
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-3">
          {list.map((src, i) => (
            <div key={`${src}-${i}`} className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 p-1.5">
              <Thumb src={src} />
              <div className="flex gap-1">
                <button type="button" className={btnSm} disabled={i === 0} onClick={() => { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }}><ArrowUp size={12} className="-rotate-90" /></button>
                <button type="button" className={btnSm} disabled={i === list.length - 1} onClick={() => { const n = [...list]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; onChange(n); }}><ArrowDown size={12} className="-rotate-90" /></button>
                <button type="button" className={`${btnSm} text-red-600`} onClick={() => onChange(list.filter((_, k) => k !== i))}><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ImageUpload onUploaded={(url) => onChange([...list, url])} />
          <button type="button" className={btnSm} onClick={() => { const url = window.prompt("Image URL or path"); if (url) onChange([...list, url.trim()]); }}><Plus size={13} /> Add by URL</button>
        </div>
      </div>
    );
  }
  if (type === "links") {
    const obj = value && typeof value === "object" ? value : {};
    return (
      <div className="grid gap-2">
        {field.keys.map(([k, l]) => (
          <div key={k} className="grid gap-1 sm:grid-cols-[150px_1fr] sm:items-center">
            <span className="text-xs font-medium text-slate-600">{l}</span>
            <input className={inputCls} value={obj[k] ?? ""} placeholder="https://…" onChange={(e) => onChange({ ...obj, [k]: e.target.value })} />
          </div>
        ))}
      </div>
    );
  }
  if (type === "list") return <ListEditor items={value} onChange={onChange} fields={field.fields} itemTitle={field.itemTitle} template={field.template} />;
  if (type === "object") return <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"><FieldGroup fields={field.fields} value={value || {}} onChange={onChange} /></div>;
  return <input className={inputCls} type={type === "url" ? "url" : "text"} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
}

export function FieldGroup({ fields, value, onChange }) {
  return (
    <div className="grid gap-4">
      {fields.map((f) => (
        <div key={f.key}>
          <span className={labelCls}>
            {f.label}
            {f.required && <span className="text-red-500"> *</span>}
          </span>
          <Field field={f} value={value?.[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
          {f.help && <p className={helpCls}>{f.help}</p>}
        </div>
      ))}
    </div>
  );
}

export { ListEditor };
