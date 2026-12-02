/**
 * Field definitions for every editable section. The admin forms are generated from these,
 * and each section also has an "Advanced (JSON)" mode so any field can still be changed.
 */
import { VIDEO_CATEGORIES } from "../data/videos";
import { REVENUE_STREAMS } from "../data/pitch";
const STATUS_OPTIONS = ["Live", "Development", "Internal", "Archived", "Planned"];

export const mobileAppFields = [
  { key: "name", label: "App name", type: "text", required: true },
  { key: "fullName", label: "Full store name", type: "text", help: "Optional, e.g. “Price Alerts – Smart Shopping”." },
  { key: "id", label: "ID (folder / URL key)", type: "text", help: "Lowercase, no spaces. Filled from the name if left empty." },
  { key: "category", label: "Category", type: "text" },
  { key: "release", label: "Release", type: "select", options: [["published", "Published (live on Google Play)"], ["testing", "In testing"]] },
  { key: "packageName", label: "Package name", type: "text" },
  { key: "updated", label: "Last updated", type: "text", help: "e.g. 10 Oct 2026" },
  { key: "summary", label: "Summary", type: "textarea", required: true },
  { key: "highlights", label: "Highlights", type: "tags", help: "One per line." },
  { key: "tint", label: "Accent colour", type: "color" },
  { key: "icon", label: "Icon", type: "image" },
  { key: "screens", label: "Screenshots", type: "images", required: true, help: "Phone screenshots, in order. The first three are used in the PDF profile." },
  { key: "links", label: "Store & web links", type: "links", keys: [["android", "Google Play URL"], ["ios", "App Store URL"], ["web", "Website URL"]] },
];

export const webPlatformFields = [
  { key: "name", label: "Platform name", type: "text", required: true },
  { key: "id", label: "ID", type: "text", help: "Filled from the name if left empty." },
  { key: "category", label: "Category", type: "text" },
  { key: "summary", label: "Summary", type: "textarea", required: true },
  { key: "url", label: "Website URL", type: "url", required: true },
  { key: "domain", label: "Domain shown", type: "text", help: "e.g. meeto360.com" },
  { key: "image", label: "Homepage screenshot", type: "image", required: true, help: "Best at 1280 × 800." },
  { key: "tint", label: "Accent colour", type: "color" },
];

export const portfolioAppFields = [
  { key: "name", label: "Product name", type: "text", required: true },
  { key: "id", label: "ID", type: "text", help: "Filled from the name if left empty." },
  { key: "category", label: "Category", type: "text" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS.map((s) => [s, s]) },
  { key: "href", label: "Main link", type: "url" },
  { key: "deployments", label: "Where it is available", type: "links", keys: [["web", "Web URL"], ["android", "Google Play URL"], ["ios", "App Store URL"]], help: "Leave empty to use the main link as the web version." },
  { key: "featured", label: "Featured", type: "checkbox" },
  { key: "sdgs", label: "SDGs", type: "tags", help: "e.g. SDG 9" },
  { key: "tech", label: "Technologies", type: "tags" },
  { key: "icon", label: "Icon name", type: "text", help: "Lucide icon name, e.g. TrainFront, Droplets, Globe." },
  { key: "folderName", label: "Folder name", type: "text" },
];

export const domainFields = [
  { key: "name", label: "Domain name", type: "text", required: true },
  { key: "id", label: "ID", type: "text" },
  { key: "slug", label: "Slug", type: "text" },
  { key: "shortName", label: "Short name", type: "text" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "icon", label: "Icon name", type: "text" },
  { key: "applications", label: "Products in this domain", type: "list", fields: portfolioAppFields, itemTitle: "name", template: { name: "New product", status: "Live", sdgs: [], tech: [], icon: "Globe" } },
];

export const comingSoonFields = [
  { key: "name", label: "Name", type: "text", required: true },
  { key: "id", label: "ID", type: "text" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "targetDomain", label: "Target domain ID", type: "text" },
  { key: "sdgs", label: "SDGs", type: "tags" },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS.map((s) => [s, s]) },
];

export const companyFields = [
  {
    key: "contact",
    label: "Contact details",
    type: "object",
    fields: [
      { key: "email", label: "Email", type: "text" },
      { key: "emailHref", label: "Email link", type: "url", help: "e.g. mailto:you@domain.com" },
      { key: "phone", label: "Phone", type: "text" },
      { key: "phoneHref", label: "Phone link", type: "text", help: "e.g. tel:+923403318127" },
      { key: "founderLinkedIn", label: "Founder LinkedIn", type: "url" },
      { key: "companyLinkedIn", label: "Company LinkedIn", type: "url" },
      { key: "github", label: "GitHub", type: "url" },
      { key: "instagram", label: "Instagram", type: "url" },
    ],
  },
  { key: "corporateFacts", label: "Corporate facts", type: "list", itemTitle: "label", fields: [{ key: "label", label: "Label", type: "text" }, { key: "value", label: "Value", type: "text" }], template: { label: "New fact", value: "" } },
  { key: "capabilities", label: "Capabilities", type: "tags", help: "One per line. Shown in the scrolling band and the profile." },

];

export const profileFields = [
  { key: "title", label: "Profile title", type: "text" },
  { key: "tagline", label: "Tagline", type: "text" },
  { key: "intro", label: "About paragraph", type: "textarea" },
  { key: "founderNote", label: "Second paragraph", type: "textarea" },
  { key: "contactEmail", label: "Contact email in the profile", type: "text" },
  { key: "website", label: "Website shown", type: "text" },
  { key: "includePlannedProducts", label: "Include planned products (roadmap) in the PDF", type: "checkbox" },
];

export const TEAM_GROUPS = ["Leadership", "Team", "Advisors", "Interns"];

export const POSITION_SUGGESTIONS = [
  "Founder & Chief Executive Officer",
  "Chief Executive Officer",
  "Co-Founder",
  "Chief Technology Officer",
  "Chief Operating Officer",
  "Director",
  "Project Manager",
  "Product Manager",
  "Software Engineer",
  "Full-Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "Mobile App Developer",
  "AI / Machine Learning Engineer",
  "Data Analyst",
  "UI/UX Designer",
  "Graphic Designer",
  "Structural Engineer",
  "Civil Engineer",
  "GIS Specialist",
  "Research Associate",
  "Research Assistant",
  "Social Media Manager",
  "Marketing Manager",
  "Business Development Manager",
  "Content Writer",
  "Video Editor",
  "Software Development Intern",
  "AI Intern",
  "Marketing Intern",
  "Research Intern",
];

export const teamFields = [
  { key: "name", label: "Full name", type: "text", required: true },
  { key: "role", label: "Position", type: "suggest", options: POSITION_SUGGESTIONS, required: true, help: "Pick from the list or type any title." },
  { key: "group", label: "Group", type: "select", options: TEAM_GROUPS.map((g) => [g, g]), help: "Leadership appears first; Interns are listed separately." },
  { key: "engagement", label: "Engagement", type: "select", options: [["Full-time", "Full-time"], ["Part-time", "Part-time"], ["Remote", "Remote"], ["Advisor", "Advisor"], ["Consultant", "Consultant"], ["Internship", "Internship"]] },
  { key: "bio", label: "Short bio", type: "textarea", help: "One or two factual sentences." },
  { key: "photo", label: "Photo (optional)", type: "image", help: "PNG, JPG, WebP, HEIC or PDF (first page is used). Square photos work best; initials are shown if empty." },
  { key: "linkedin", label: "LinkedIn URL (optional)", type: "url" },
  {
    key: "visibility",
    label: "Where to show",
    type: "select",
    options: [["both", "Website and company profile"], ["website", "Website only"], ["profile", "Company profile only"], ["hidden", "Hidden (keep but don't show)"]],
  },
];

export const videoFields = [
  { key: "title", label: "Title", type: "text", required: true },
  { key: "source", label: "Video", type: "video", required: true, help: "Upload an MP4, WebM or MOV file (stored on Cloudflare R2), or paste a YouTube or Vimeo link." },
  { key: "category", label: "Category", type: "select", options: VIDEO_CATEGORIES.map((c) => [c, c]), help: "“Team” videos also appear in the Our team section." },
  { key: "description", label: "Description", type: "textarea" },
  { key: "poster", label: "Thumbnail (optional)", type: "image", help: "YouTube thumbnails are used automatically. Recommended 1280 × 720." },
  { key: "duration", label: "Duration (optional)", type: "text", help: "e.g. 2:45" },
  { key: "date", label: "Date (optional)", type: "text", help: "e.g. December 2026" },
  { key: "featured", label: "Feature this video (shown first on the Videos page and home page)", type: "checkbox" },
  { key: "published", label: "Published (untick to keep as a draft)", type: "checkbox" },
  { key: "id", label: "ID", type: "text", help: "Filled from the title if left empty." },
];

export const pitchFields = [
  { key: "title", label: "Deck title", type: "text" },
  { key: "tagline", label: "Tagline on the cover", type: "text" },
  { key: "confidentiality", label: "Confidentiality note", type: "text" },
  { key: "problem", label: "The problem (one point per line)", type: "tags" },
  { key: "solution", label: "Our solution", type: "textarea" },
  { key: "flagship", label: "Flagship products (names, one per line)", type: "tags", help: "Up to three products featured with screenshots. Use the names shown on the website." },
  {
    key: "businessModels",
    label: "Business model by product",
    type: "list",
    itemTitle: "product",
    fields: [
      { key: "product", label: "Product", type: "text", required: true },
      { key: "stream", label: "Revenue stream", type: "select", options: REVENUE_STREAMS.map((s) => [s, s]) },
      { key: "detail", label: "How it earns", type: "textarea" },
      { key: "status", label: "Status", type: "select", options: [["In place", "In place"], ["Planned", "Planned"], ["Not monetised", "Not monetised"]] },
    ],
    template: { product: "", stream: "Advertising", detail: "", status: "Planned" },
  },
  {
    key: "metrics",
    label: "Key metrics (real figures only)",
    type: "list",
    itemTitle: "label",
    help: "e.g. downloads, monthly active users, paying subscribers, revenue. Shown on the Traction slide.",
    fields: [
      { key: "label", label: "Metric", type: "text", required: true },
      { key: "value", label: "Value", type: "text", required: true },
      { key: "note", label: "Note (e.g. as of Dec 2026)", type: "text" },
    ],
    template: { label: "", value: "", note: "" },
  },
  {
    key: "market",
    label: "Market opportunity (with sources)",
    type: "list",
    itemTitle: "label",
    help: "The Market slide only appears when you add figures here.",
    fields: [
      { key: "value", label: "Figure", type: "text", required: true },
      { key: "label", label: "What it measures", type: "text", required: true },
      { key: "source", label: "Source", type: "text" },
    ],
    template: { value: "", label: "", source: "" },
  },
  { key: "goToMarket", label: "Go-to-market (one point per line)", type: "tags" },
  { key: "advantages", label: "Competitive advantage (one point per line)", type: "tags" },
  {
    key: "roadmap",
    label: "Roadmap",
    type: "list",
    itemTitle: "milestone",
    fields: [
      { key: "period", label: "When", type: "text" },
      { key: "milestone", label: "Milestone", type: "textarea", required: true },
    ],
    template: { period: "", milestone: "" },
  },
  { key: "askAmount", label: "Funding ask (e.g. PKR 25 million)", type: "text", help: "Leave empty to leave out \"The ask\" slide." },
  { key: "askInstrument", label: "Terms (e.g. seed round, equity)", type: "text" },
  { key: "askMilestones", label: "What this round achieves (one per line)", type: "tags" },
  {
    key: "useOfFunds",
    label: "Use of funds",
    type: "list",
    itemTitle: "label",
    fields: [
      { key: "label", label: "Use", type: "text", required: true },
      { key: "percent", label: "Share (%)", type: "text" },
    ],
    template: { label: "", percent: "" },
  },
];

export const SECTIONS = [
  { key: "mobileApps", title: "Mobile apps", kind: "list", fields: mobileAppFields, itemTitle: "name", template: { name: "New app", release: "published", highlights: [], screens: [], links: {} } },
  { key: "webPlatforms", title: "Web platforms", kind: "list", fields: webPlatformFields, itemTitle: "name", template: { name: "New platform", summary: "", url: "https://" } },
  { key: "portfolioDomains", title: "Portfolio domains", kind: "list", fields: domainFields, itemTitle: "name", template: { name: "New domain", applications: [] } },
  { key: "comingSoonProducts", title: "Planned products", kind: "list", fields: comingSoonFields, itemTitle: "name", template: { name: "New planned product", status: "Planned", sdgs: [] } },
  { key: "videos", title: "Videos", kind: "list", fields: videoFields, itemTitle: "title", template: { title: "", source: "", category: "Product", description: "", poster: null, featured: false, published: true } },
  { key: "team", title: "Team", kind: "list", fields: teamFields, itemTitle: "name", template: { name: "", role: "", group: "Team", engagement: "Part-time", bio: "", photo: null, linkedin: "", visibility: "both" } },
  { key: "company", title: "Company & contact", kind: "object", fields: companyFields },
  { key: "pitch", title: "Investor deck", kind: "object", fields: pitchFields },
  { key: "profile", title: "Profile PDF", kind: "object", fields: profileFields },
];
