import { Play } from "lucide-react";
import { useState } from "react";
import { parseVideo, posterOf } from "./videoUtils";

/** Thumbnail card with a play button; opens the video in the modal player. */
function VideoCard({ video, onPlay, large = false }) {
  const [posterFailed, setPosterFailed] = useState(false);
  const poster = posterFailed ? null : posterOf(video);
  const p = parseVideo(video.source);
  return (
    <button
      type="button"
      onClick={() => onPlay(video)}
      className="group block w-full text-left focus:outline-none"
      aria-label={`Play video: ${video.title}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-[18px] border border-slate-900/10 bg-[#0c1e36] dark:border-white/10">
        {poster ? (
          <img src={poster} alt="" loading="lazy" onError={() => setPosterFailed(true)} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : p.kind === "file" ? (
          <video src={`${p.src}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" aria-hidden="true" tabIndex={-1} />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#0c1e36] to-[#1d46b5]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
        <span
          className={`absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-lg transition-transform duration-500 group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-brand-400 ${
            large ? "h-20 w-20" : "h-14 w-14"
          }`}
        >
          <Play size={large ? 30 : 22} className="ml-1" fill="currentColor" aria-hidden="true" />
        </span>
        {video.duration && (
          <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-2 py-0.5 text-xs font-medium text-white">{video.duration}</span>
        )}
        {large && (
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
            <p className="text-xs uppercase tracking-[0.14em] text-white/70">{video.category}</p>
            <h3 className="mt-1 max-w-[30ch] text-[clamp(20px,2.6vw,32px)] font-semibold leading-tight text-white">{video.title}</h3>
          </div>
        )}
      </div>
      {!large && (
        <div className="mt-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">{[video.category, video.date].filter(Boolean).join(" · ")}</p>
          <h3 className="mt-1 text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300">
            {video.title}
          </h3>
          {video.description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{video.description}</p>}
        </div>
      )}
    </button>
  );
}

export default VideoCard;
