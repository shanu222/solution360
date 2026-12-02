/**
 * Investor pitch deck content that is not on the public website.
 * Everything here is editable in Admin → Investor deck. Slides whose fields are empty
 * (for example market size or the funding ask) are left out of the deck rather than
 * filled with invented figures.
 */
export const REVENUE_STREAMS = [
  "Subscriptions",
  "Advertising",
  "Freemium (Premium tier)",
  "Institutional licensing (B2G / B2B)",
  "SaaS",
  "Services",
  "Grants and R&D partnerships",
  "Not yet monetised",
];

export const pitch = {
  title: "Investor Presentation",
  tagline: "Practical AI and software for a more resilient Pakistan",
  confidentiality: "Confidential. Prepared for prospective investors and partners.",
  problem: [
    "Pakistan faces recurring floods, heatwaves and earthquakes, yet infrastructure risk is still assessed mostly through manual inspection.",
    "Students, women and job seekers have few affordable digital tools designed around local needs.",
    "Engineering knowledge and public data rarely reach the people who make day-to-day decisions.",
  ],
  solution:
    "RTL builds focused, low-cost software products, from AI tools for infrastructure and disaster resilience to education and everyday consumer apps, on one shared technology platform. Each product is designed, built and published by our own team.",
  // Real figures only: downloads, active users, revenue, partners. Add downloads and revenue when available.
  metrics: [
    { label: "NET360 rating on Google Play", value: "4.7 / 5", note: "December 2026" },
    { label: "Total development spend to date, self-funded", value: "~PKR 0.5M", note: "capital efficient" },
    { label: "RAILGUARD AI, Ignite SPARK 2026 grant", value: "Shortlisted", note: "full-proposal stage" },
    { label: "Registrations", value: "SECP · PSEB · D-U-N-S", note: "" },
  ],
  // Market size or opportunity figures, each with its source. Leave empty to omit the slide.
  market: [],
  goToMarket: [
    "Organic growth through Google Play, web search and social media.",
    "Pilots with academic and public-sector partners, starting with RAILGUARD AI.",
    "Cross-promotion across RTL's own apps and websites.",
    "Custom development work for clients, which funds product development.",
  ],
  advantages: [
    "Founder combines structural-engineering experience with full-stack and AI development.",
    "Products ship in weeks on a shared platform, keeping build and running costs low.",
    "Own organisation accounts on Google Play and the Apple App Store.",
    "Products span public-sector, education and consumer markets, spreading risk.",
  ],
  roadmap: [
    { period: "Q4 2026", milestone: "Submit the RAILGUARD AI full proposal (Ignite SPARK 2026)." },
    { period: "Q1 2027", milestone: "Open an office at NSTP, NUST (planned)." },
    { period: "2027", milestone: "Release more of our apps on the Apple App Store." },
    { period: "2027", milestone: "Grow paid subscriptions and in-app revenue across the portfolio." },
  ],
  // The funding ask. Leave the amount empty to omit "The ask" slide.
  askAmount: "PKR 20 million",
  askInstrument: "Pre-seed round (about USD 70,000), equity or SAFE, for 18 months of runway",
  useOfFunds: [
    { label: "Team: two developers and a growth lead", percent: "35" },
    { label: "Marketing and user acquisition", percent: "25" },
    { label: "Product development, cloud and app-store costs", percent: "20" },
    { label: "Office at NSTP, NUST", percent: "15" },
    { label: "Legal, compliance and contingency", percent: "5" },
  ],
  // What the round achieves (shown on "The ask" slide).
  askMilestones: [
    "Launch paid tiers in Price Alerts, RWH Planner and JobRadar PK alongside NET360 subscriptions.",
    "Complete the RAILGUARD AI pilot and move to a first paid deployment.",
    "Publish our main apps on the Apple App Store.",
    "Reach steady monthly recurring revenue across the portfolio.",
  ],
  // Products to feature with screenshots (names as shown on the website). Empty = first three apps.
  flagship: ["NET360 Preparation", "RAILGUARD AI", "She360 – Women Empowerment"],
  // Business model per product. "status": "In place" or "Planned".
  businessModels: [
    { product: "NET360 Preparation", stream: "Subscriptions", detail: "Paid six-month plans for video lectures, tests and study material, plus live classes.", status: "In place" },
    { product: "Price Alerts – Smart Shopping", stream: "Freemium (Premium tier)", detail: "Free price tracking; a Premium tier adds advanced monitoring. In-app ads.", status: "In place" },
    { product: "AI Phone Doctor", stream: "Advertising", detail: "Free app with in-app advertising (Google AdMob).", status: "In place" },
    { product: "Park Spot", stream: "Advertising", detail: "Free app with in-app advertising (Google AdMob).", status: "In place" },
    { product: "DailyMe", stream: "Advertising", detail: "Free app with in-app advertising (Google AdMob).", status: "In place" },
    { product: "Wisdom Quest", stream: "Advertising", detail: "Free app with in-app advertising (Google AdMob).", status: "In place" },
    { product: "Neon Rush", stream: "Advertising", detail: "Free game with in-app advertising, on Google Play and FreeArcadeHub.", status: "In place" },
    { product: "Color Match Rush", stream: "Advertising", detail: "Free game with in-app advertising, on Google Play and FreeArcadeHub.", status: "In place" },
    { product: "Neon Drift", stream: "Advertising", detail: "Free game with in-app advertising.", status: "In place" },
    { product: "Climate Resilience Challenge", stream: "Advertising", detail: "Free learning game with advertising; school and NGO partnerships planned.", status: "In place" },
    { product: "She360 – Women Empowerment", stream: "Not yet monetised", detail: "Free for users; partnerships and sponsorships with organisations working for women are planned.", status: "Planned" },
    { product: "Infra Resilience360", stream: "Not yet monetised", detail: "Free public-good tool that showcases RTL's disaster-engineering capability and leads to custom and research projects.", status: "Not monetised" },
    { product: "RAILGUARD AI", stream: "Grants and R&D partnerships", detail: "Grant-funded research and pilot (Ignite SPARK 2026 shortlist); licensing to rail operators afterwards.", status: "Planned" },
    { product: "RWH Planner", stream: "Freemium (Premium tier)", detail: "Free sizing tool; paid detailed design reports for engineers and builders.", status: "Planned" },
    { product: "Meeto360", stream: "SaaS", detail: "Free tier for small classes; paid plans for schools and organisations.", status: "Planned" },
    { product: "JobRadar PK", stream: "Freemium (Premium tier)", detail: "Free job search; paid CV matching and alerts.", status: "Planned" },
    { product: "ShopWalk 360", stream: "SaaS", detail: "3D storefronts offered to retailers.", status: "Planned" },
    { product: "FreeArcadeHub", stream: "Advertising", detail: "Browser games site monetised with display advertising.", status: "In place" },
    { product: "Custom software development", stream: "Services", detail: "Web, mobile and AI projects for clients through Fiverr, Upwork and direct contracts.", status: "In place" },
  ],
};
