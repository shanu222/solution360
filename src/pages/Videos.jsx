import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useContentReady } from "../content/ContentProvider";
import ClosingCTA from "../components/ClosingCTA";
import PageHeader from "../components/PageHeader";
import { Reveal } from "../components/motion/primitives";
import VideoCard from "../components/videos/VideoCard";
import VideoGrid from "../components/videos/VideoGrid";
import VideoModal from "../components/videos/VideoModal";
import { publishedVideos } from "../components/videos/videoUtils";
import { VIDEO_CATEGORIES } from "../data/videos";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

function Videos() {
  useDocumentMeta(
    "Videos | RESILIENCE TECHNOLOGIES LABS",
    "Product demonstrations, team stories and company videos from Resilience Technologies Labs."
  );
  const all = publishedVideos();
  const featured = all.find((v) => v.featured) || all[0];
  const categories = useMemo(() => VIDEO_CATEGORIES.filter((c) => all.some((v) => v.category === c)), [all]);
  const [filter, setFilter] = useState("All");
  const [playing, setPlaying] = useState(null);
  const rest = all.filter((v) => v !== featured && (filter === "All" || v.category === filter));
  const ready = useContentReady();

  // No published videos: the page does not exist. Wait for the admin content before deciding.
  if (!all.length) return ready ? <Navigate to="/" replace /> : <div className="min-h-[60vh]" />;

  return (
    <section className="space-y-16 sm:space-y-24">
      <PageHeader
        kicker="Videos"
        title="See our work in action"
        intro="Product demonstrations, behind-the-scenes looks at our team, and updates from Resilience Technologies Labs."
      />
      <div className="px-5 sm:px-6">
        <div className="mx-auto w-full max-w-7xl">
          {(
            <>
              {featured && filter === "All" && (
                <Reveal className="mb-16">
                  <VideoCard video={featured} onPlay={setPlaying} large />
                  {featured.description && (
                    <p className="mt-4 max-w-[75ch] text-[15.5px] leading-relaxed text-slate-600 dark:text-slate-300">{featured.description}</p>
                  )}
                </Reveal>
              )}
              {categories.length > 1 && (
                <div className="mb-10 flex flex-wrap gap-2" role="tablist" aria-label="Filter videos">
                  {["All", ...categories].map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="tab"
                      aria-selected={filter === c}
                      onClick={() => setFilter(c)}
                      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                        filter === c
                          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                          : "border-slate-900/15 text-slate-600 hover:border-slate-900/40 dark:border-white/15 dark:text-slate-300 dark:hover:border-white/40"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              {(filter === "All" ? rest : all.filter((v) => v.category === filter)).length > 0 && (
                <VideoGrid items={filter === "All" ? rest : all.filter((v) => v.category === filter)} />
              )}
            </>
          )}
        </div>
      </div>
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
      <ClosingCTA />
    </section>
  );
}

export default Videos;
