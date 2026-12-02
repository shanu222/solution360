import { ExternalLink } from "lucide-react";
import { team } from "../data/company";
import { Reveal } from "./motion/primitives";
import VideoGrid from "./videos/VideoGrid";
import { publishedVideos } from "./videos/videoUtils";

const GROUP_ORDER = ["Leadership", "Team", "Advisors", "Interns"];
const GROUP_TITLES = { Leadership: "Leadership", Team: "Team", Advisors: "Advisors", Interns: "Interns" };

const initials = (name) =>
  String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/**
 * Where a member appears: "both" (default), "website", "profile" or "hidden".
 * Older entries used showOnWebsite: false, which means hidden everywhere.
 */
export const visibilityOf = (m) => m?.visibility || (m?.showOnWebsite === false ? "hidden" : "both");

/** Groups the members shown in a place ("website" or "profile"), in display order. */
export function groupTeam(members = team, place = "website") {
  const visible = members.filter((m) => {
    if (!m || !String(m.name || "").trim()) return false;
    const v = visibilityOf(m);
    return v === "both" || v === place;
  });
  const groups = new Map();
  visible.forEach((m) => {
    const g = GROUP_ORDER.includes(m.group) ? m.group : "Team";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(m);
  });
  return GROUP_ORDER.filter((g) => groups.has(g)).map((g) => ({ group: g, title: GROUP_TITLES[g], members: groups.get(g) }));
}

function MemberCard({ m, compact }) {
  return (
    <article className="flex h-full flex-col rounded-[18px] border border-slate-900/10 bg-white p-5 dark:border-white/10 dark:bg-[#0f2440]">
      <div className="flex items-center gap-4">
        {m.photo ? (
          <img src={m.photo} alt={m.name} loading="lazy" className={`${compact ? "h-11 w-11" : "h-14 w-14"} shrink-0 rounded-full object-cover`} />
        ) : (
          <span
            aria-hidden="true"
            className={`${compact ? "h-11 w-11 text-sm" : "h-14 w-14 text-base"} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-gradient font-semibold text-white`}
          >
            {initials(m.name)}
          </span>
        )}
        <div className="min-w-0">
          <h4 className="truncate text-[16.5px] font-semibold tracking-[-0.01em] text-slate-900 dark:text-white">{m.name}</h4>
          <p className="text-sm text-brand-700 dark:text-brand-300">{m.role}</p>
          {m.engagement && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{m.engagement}</p>}
        </div>
      </div>
      {!compact && m.bio && <p className="mt-4 text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300">{m.bio}</p>}
      {m.linkedin && (
        <a
          href={m.linkedin}
          target="_blank"
          rel="noreferrer"
          className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200 dark:hover:text-brand-300"
          aria-label={`${m.name} on LinkedIn`}
        >
          <ExternalLink size={14} aria-hidden="true" /> LinkedIn
        </a>
      )}
    </article>
  );
}

function TeamSection() {
  const groups = groupTeam(team, "website");
  const teamVideos = publishedVideos().filter((v) => v.category === "Team");
  if (!groups.length && !teamVideos.length) return null;
  return (
    <div id="team" className="scroll-mt-28 px-5 sm:px-6">
      <div className="mx-auto w-full max-w-7xl">
        <Reveal>
          <h2 className="text-[clamp(28px,3.2vw,40px)] font-semibold leading-[1.05] tracking-[-0.03em] text-slate-900 dark:text-white">Our team</h2>
          <p className="mt-4 max-w-[60ch] text-[15.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            The people who design, build and support RTL&apos;s products.
          </p>
        </Reveal>
        <div className="mt-10 space-y-10">
          {groups.map(({ group, title, members }) => (
            <section key={group} aria-label={title}>
              {groups.length > 1 && <h3 className="mb-4 text-sm text-slate-500 dark:text-slate-400">{title}</h3>}
              <div className={`grid gap-4 sm:grid-cols-2 ${group === "Interns" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                {members.map((m, i) => (
                  <Reveal key={`${m.name}-${i}`} delay={Math.min(i, 5) * 0.05}>
                    <MemberCard m={m} compact={group === "Interns"} />
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </div>
        {teamVideos.length > 0 && (
          <div className="mt-14">
            <h3 className="mb-6 text-sm text-slate-500 dark:text-slate-400">Meet the team</h3>
            <VideoGrid items={teamVideos} />
          </div>
        )}
      </div>
    </div>
  );
}

export default TeamSection;
