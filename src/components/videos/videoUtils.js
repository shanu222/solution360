import { videos } from "../../data/videos";

const YT = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const VIMEO = /vimeo\.com\/(?:video\/)?(\d+)/;

/** Works out how a video should be played from its source link. */
export function parseVideo(source) {
  const src = String(source || "").trim();
  const yt = src.match(YT);
  if (yt) return { kind: "youtube", id: yt[1], embed: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0&modestbranding=1`, thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vm = src.match(VIMEO);
  if (vm) return { kind: "vimeo", id: vm[1], embed: `https://player.vimeo.com/video/${vm[1]}?autoplay=1&title=0&byline=0`, thumb: null };
  if (src) return { kind: "file", src, thumb: null };
  return { kind: "none" };
}

export const publishedVideos = () =>
  videos.filter((v) => v && v.published !== false && String(v.source || "").trim() && String(v.title || "").trim());

export const posterOf = (v) => v.poster || parseVideo(v.source).thumb || null;
