/**
 * Company numbers shown on the website, always calculated from the current product data
 * (built-in data plus admin edits), so they never go out of date.
 */
import { team } from "../data/company";
import { mobileApps } from "../data/mobileApps";
import { domains, getDeployments, STATUS } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function getCompanyStats() {
  const liveDomains = domains
    .map((d) => ({ ...d, live: (d.applications || []).filter((a) => a.status === STATUS.LIVE) }))
    .filter((d) => d.live.length);
  const liveApps = liveDomains.flatMap((d) => d.live);

  const published = mobileApps.filter((a) => a.release !== "testing");
  const testing = mobileApps.filter((a) => a.release === "testing");

  const web = new Set([...liveApps.filter((a) => getDeployments(a).web).map((a) => norm(a.name)), ...webPlatforms.map((w) => norm(w.name))]);
  const ios = new Set(liveApps.filter((a) => getDeployments(a).ios).map((a) => norm(a.name)));

  // Unique products across the portfolio, the Google Play apps and the web platforms.
  const products = new Set([
    ...liveApps.map((a) => norm(a.name)),
    ...published.map((a) => norm(a.name)),
    ...webPlatforms.map((w) => norm(w.name)),
  ]);

  const teamOnWebsite = team.filter((m) => {
    const v = m?.visibility || (m?.showOnWebsite === false ? "hidden" : "both");
    return m && String(m.name || "").trim() && (v === "both" || v === "website");
  });

  return {
    liveProducts: products.size,
    androidPublished: published.length,
    androidTesting: testing.length,
    webPlatforms: web.size,
    iosApps: ios.size,
    productAreas: liveDomains.length,
    areas: liveDomains.map((d) => ({ name: d.shortName || d.name, count: d.live.length })),
    teamMembers: teamOnWebsite.length,
  };
}
