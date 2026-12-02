/**
 * Live content layer.
 *
 * The website ships with its content in src/data/*. When the admin API is configured
 * (VITE_API_URL), sections edited in the admin panel are fetched and applied over the
 * built-in data IN PLACE, so every existing component that imports those arrays and
 * objects keeps working unchanged. If the API is unreachable, the built-in data is used,
 * so the public site can never break because of the backend.
 */
import { capabilities, contact, corporateFacts, team } from "../data/company";
import { mobileApps } from "../data/mobileApps";
import { allDomains, comingSoonProducts, domains, futureDomains } from "../data/portfolio";
import { webPlatforms } from "../data/webPlatforms";
import { videos } from "../data/videos";
import { pitch } from "../data/pitch";

export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const CACHE_KEY = "rtl-live-content-v1";

const clone = (v) => JSON.parse(JSON.stringify(v));

/** Pristine copies of the built-in content, used as defaults in the admin panel and for resets. */
export const defaults = {
  mobileApps: clone(mobileApps),
  webPlatforms: clone(webPlatforms),
  portfolioDomains: clone(domains),
  futureDomains: clone(futureDomains),
  comingSoonProducts: clone(comingSoonProducts),
  company: { contact: clone(contact), corporateFacts: clone(corporateFacts), capabilities: clone(capabilities) },
  team: clone(team),
  videos: clone(videos),
  pitch: clone(pitch),
  profile: {
    title: "Company & Product Portfolio",
    tagline: "Engineering AI for climate, infrastructure and community resilience",
    intro:
      "Resilience Technologies Labs (RTL) is a technology company based in Islamabad, incorporated with the SECP in June 2026. We build software for disaster resilience, infrastructure, water and climate, alongside education, social-impact and everyday consumer products.",
    founderNote:
      "RTL was founded by Shahnawaz, a NUST civil engineer who writes much of the company's software himself. That engineering background shapes how we work: our products start from how infrastructure and people behave in practice, and every app and platform in this profile was designed, developed and published by our own team.",
    contactEmail: "shahnawaz@sustainablesolution360.com",
    website: "www.sustainablesolution360.com",
    includePlannedProducts: false,
  },
};

const replaceArray = (target, next) => {
  if (!Array.isArray(next)) return;
  target.splice(0, target.length, ...clone(next));
};
const replaceObject = (target, next) => {
  if (!next || typeof next !== "object" || Array.isArray(next)) return;
  Object.keys(target).forEach((k) => delete target[k]);
  Object.assign(target, clone(next));
};

/** Profile settings are not used by components directly, so they live here. */
export const profileSettings = clone(defaults.profile);

export function applyContent(content) {
  if (!content || typeof content !== "object") return;
  try {
    replaceArray(mobileApps, content.mobileApps || defaults.mobileApps);
    replaceArray(webPlatforms, content.webPlatforms || defaults.webPlatforms);
    replaceArray(domains, content.portfolioDomains || defaults.portfolioDomains);
    replaceArray(futureDomains, content.futureDomains || defaults.futureDomains);
    replaceArray(allDomains, [...domains, ...futureDomains]);
    replaceArray(comingSoonProducts, content.comingSoonProducts || defaults.comingSoonProducts);
    const company = content.company || {};
    replaceObject(contact, { ...defaults.company.contact, ...(company.contact || {}) });
    replaceArray(corporateFacts, company.corporateFacts || defaults.company.corporateFacts);
    replaceArray(capabilities, company.capabilities || defaults.company.capabilities);
    // Team has its own section; older saves kept it inside "company".
    replaceArray(team, content.team || company.team || defaults.team);
    replaceArray(videos, content.videos || defaults.videos);
    replaceObject(pitch, { ...defaults.pitch, ...(content.pitch || {}) });
    replaceObject(profileSettings, { ...defaults.profile, ...(content.profile || {}) });
  } catch (err) {
    console.warn("[content] Could not apply live content, using built-in data.", err);
  }
}

export function applyCachedContent() {
  if (!API_URL) return;
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (cached) applyContent(cached);
  } catch {
    /* storage unavailable */
  }
}

export async function fetchLiveContent() {
  if (!API_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // Always revalidate so admin changes show on the next page load.
    const res = await fetch(`${API_URL}/api/content`, { signal: controller.signal, cache: "no-cache" });
    if (!res.ok) return null;
    const { content } = await res.json();
    const next = JSON.stringify(content || {});
    let previous = null;
    try {
      previous = localStorage.getItem(CACHE_KEY);
      localStorage.setItem(CACHE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    // Nothing new since the cached copy that was applied at start-up: no re-render needed.
    if (previous === next || (previous === null && next === "{}")) return null;
    return content || {};
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
