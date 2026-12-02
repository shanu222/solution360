import { useState } from "react";
import { Reveal } from "../motion/primitives";
import VideoCard from "./VideoCard";
import VideoModal from "./VideoModal";

/** A responsive grid of video cards with a shared player. */
function VideoGrid({ items, columns = 3 }) {
  const [playing, setPlaying] = useState(null);
  const cols = columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <>
      <div className={`grid gap-x-6 gap-y-10 ${cols}`}>
        {items.map((v, i) => (
          <Reveal key={v.id || `${v.title}-${i}`} delay={Math.min(i, 5) * 0.05}>
            <VideoCard video={v} onPlay={setPlaying} />
          </Reveal>
        ))}
      </div>
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
    </>
  );
}

export default VideoGrid;
