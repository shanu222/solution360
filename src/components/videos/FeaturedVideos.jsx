import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../motion/primitives";
import VideoGrid from "./VideoGrid";
import { publishedVideos } from "./videoUtils";

/** Home-page strip of the latest videos. Renders nothing until videos are published. */
function FeaturedVideos() {
  const all = publishedVideos();
  if (!all.length) return null;
  const items = [...all.filter((v) => v.featured), ...all.filter((v) => !v.featured)].slice(0, 3);
  return (
    <section className="px-5 sm:px-6" aria-labelledby="videos-heading">
      <div className="mx-auto w-full max-w-7xl">
        <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Videos</p>
            <h2 id="videos-heading" className="mt-3 text-[clamp(28px,3.2vw,40px)] font-semibold leading-[1.05] tracking-[-0.03em] text-slate-900 dark:text-white">
              See our products in action
            </h2>
          </div>
          {all.length > items.length && (
            <Link to="/videos" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-slate-800 hover:text-brand-600 dark:text-white dark:hover:text-brand-300">
              All videos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </Reveal>
        <VideoGrid items={items} />
      </div>
    </section>
  );
}

export default FeaturedVideos;
