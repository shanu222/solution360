import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { parseVideo, posterOf } from "./videoUtils";

/** Full-screen player for one video. Closes on Escape, backdrop click or the close button. */
function VideoModal({ video, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!video) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [video, onClose]);

  if (!video) return null;
  const p = parseVideo(video.source);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#06101f]/90 p-3 backdrop-blur-sm sm:p-8"
      onClick={onClose}
      data-lenis-prevent
    >
      <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-4 text-white">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-white/60">{video.category}</p>
            <h2 className="truncate text-lg font-semibold sm:text-xl">{video.title}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close video"
          >
            <X size={20} />
          </button>
        </div>
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
          {p.kind === "youtube" || p.kind === "vimeo" ? (
            <iframe
              src={p.embed}
              title={video.title}
              className="absolute inset-0 h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video src={p.src} poster={posterOf(video) || undefined} controls autoPlay playsInline className="absolute inset-0 h-full w-full bg-black object-contain" />
          )}
        </div>
        {video.description && <p className="mt-4 max-w-[75ch] text-[15px] leading-relaxed text-white/75">{video.description}</p>}
      </div>
    </div>,
    document.body
  );
}

export default VideoModal;
