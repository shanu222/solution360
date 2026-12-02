/**
 * Field definitions for every editable section. The admin forms are generated from these,
 * and each section also has an "Advanced (JSON)" mode so any field can still be changed.
 */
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
  {
    key: "team",
    label: "Team members (shown in the company profile)",
    type: "list",
    itemTitle: "name",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "role", label: "Role / title", type: "text" },
      { key: "engagement", label: "Engagement", type: "select", options: [["Full-time", "Full-time"], ["Part-time", "Part-time"], ["Advisor", "Advisor"], ["Consultant", "Consultant"], ["Intern", "Intern"]] },
      { key: "bio", label: "Short bio", type: "textarea", help: "One or two factual sentences." },
      { key: "photo", label: "Photo (optional)", type: "image", help: "Square photo works best. Initials are shown if empty." },
      { key: "linkedin", label: "LinkedIn URL (optional)", type: "url" },
    ],
    template: { name: "", role: "", engagement: "Part-time", bio: "", photo: null, linkedin: "" },
  },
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

export const SECTIONS = [
  { key: "mobileApps", title: "Mobile apps", kind: "list", fields: mobileAppFields, itemTitle: "name", template: { name: "New app", release: "published", highlights: [], screens: [], links: {} } },
  { key: "webPlatforms", title: "Web platforms", kind: "list", fields: webPlatformFields, itemTitle: "name", template: { name: "New platform", summary: "", url: "https://" } },
  { key: "portfolioDomains", title: "Portfolio domains", kind: "list", fields: domainFields, itemTitle: "name", template: { name: "New domain", applications: [] } },
  { key: "comingSoonProducts", title: "Planned products", kind: "list", fields: comingSoonFields, itemTitle: "name", template: { name: "New planned product", status: "Planned", sdgs: [] } },
  { key: "company", title: "Company & contact", kind: "object", fields: companyFields },
  { key: "profile", title: "Profile PDF", kind: "object", fields: profileFields },
];
