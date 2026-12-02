import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

/**
 * Generates the company profile PDF on demand from the website's current data,
 * so new apps, platforms and links are always included.
 */
function ProfileDownloadButton({ className = "" }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { generateCompanyProfile } = await import("../profile/generateProfile");
      await generateCompanyProfile(setStatus);
    } catch (err) {
      console.error(err);
      setError("The profile could not be generated. Please try again.");
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  return (
    <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        aria-busy={busy}
        className={`btn-premium inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-gradient px-6 font-medium text-white shadow-glow disabled:cursor-wait disabled:opacity-80 ${className}`}
        aria-label="Download the RTL company profile as a PDF"
      >
        {busy ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Download size={17} aria-hidden="true" className="transition-transform duration-500 group-hover:translate-y-0.5" />}
        {busy ? "Preparing PDF…" : "Download profile (PDF)"}
      </button>
      <p className="min-h-[1.25rem] text-xs text-slate-500 dark:text-slate-400" role="status" aria-live="polite">
        {error || status}
      </p>
    </div>
  );
}

export default ProfileDownloadButton;
