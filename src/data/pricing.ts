// Single source of truth for every number on the site. Text (names, feature
// lists, row labels) lives in messages/*.json under "Pricing"; change a price
// here and it updates in every language, the JSON-LD and /llms.txt.
// One price for everyone, in every country and language.

export const CURRENCY = "USD";

export type PackageKey = "launch" | "business";
export type CareKey = "care" | "carePlus";

// No monthly plans: a package is paid 50% upfront and 50% at launch, or in
// INSTALLMENTS equal parts with 0% interest (1/3 at the start, 1/3 on design
// approval, 1/3 at launch or 30 days after design approval, whichever first).
export const INSTALLMENTS = 3;
export const installment = (price: number) => Math.ceil(price / INSTALLMENTS);

export const PACKAGES: { key: PackageKey; price: number; featured?: boolean }[] = [
  { key: "launch", price: 1190 },
  { key: "business", price: 2490, featured: true },
];

// Google Listing Fix: a one-time clean-up of the client's Google Business
// Profile. Included in both packages; sold on its own to businesses that
// already have a site (paid upfront in full).
export const GOOGLE_FIX = 290;

// Google Care: the monthly Google work on its own, for Google-only clients.
// Care+ = Care + Google Care, so it is never shown next to the Care plans.
export const GOOGLE_CARE = 99;

// Shops, portals and integrations: quoted individually, never a card.
export const CUSTOM_FROM = 4990;

export const packageByKey = (key: PackageKey) => PACKAGES.find((p) => p.key === key)!;

// Yearly billing = 10 months (2 months free)
export const YEARLY_MONTHS = 10;

export const CARE_PLANS: { key: CareKey; monthly: number; featured?: boolean }[] = [
  { key: "care", monthly: 59 },
  { key: "carePlus", monthly: 149, featured: true },
];

// A comparison cell: true = included, false = not included, a plain string is
// shown as is ("12", "2-3"), "@key" is looked up in Pricing.values.
export type Cell = boolean | string;

export const PACKAGE_ROWS: { key: string; cells: [Cell, Cell] }[] = [
  { key: "pages", cells: ["5", "12"] },
  { key: "languages", cells: ["1", "2-3"] },
  { key: "copy", cells: [true, true] },
  { key: "delivery", cells: ["@weeks2to3", "@weeks3to4"] },
  { key: "revisions", cells: ["2", "3"] },
  { key: "contact", cells: [true, true] },
  { key: "seo", cells: ["@basic", "@advanced"] },
  { key: "googleFix", cells: [true, true] },
  { key: "cms", cells: [false, true] },
  { key: "booking", cells: ["@addon", true] },
  { key: "analytics", cells: [false, true] },
  { key: "support", cells: ["@days30", "@days60"] },
];

export const CARE_ROWS: { key: string; cells: [Cell, Cell] }[] = [
  { key: "hosting", cells: [true, true] },
  { key: "ssl", cells: [true, true] },
  { key: "backups", cells: [true, true] },
  { key: "updates", cells: [true, true] },
  { key: "uptime", cells: [true, true] },
  { key: "forms", cells: [true, true] },
  { key: "dns", cells: [true, true] },
  { key: "fixes", cells: [true, true] },
  { key: "edits", cells: [false, "@hours2"] },
  { key: "report", cells: [false, true] },
  { key: "googleCare", cells: [false, true] },
  { key: "mapScan", cells: [false, true] },
  { key: "seoCheck", cells: [false, "@quarterly"] },
  { key: "response", cells: ["@bd2", "@bd1"] },
];

export type AddonUnit = "flat" | "from" | "perPage";

// The add-ons shown on /pricing. Anything else is quoted individually.
export const ADDONS: { key: string; price: number; unit: AddonUnit }[] = [
  { key: "extraPage", price: 120, unit: "flat" },
  { key: "language", price: 250, unit: "flat" },
  { key: "translation", price: 40, unit: "perPage" },
  { key: "booking", price: 250, unit: "flat" },
  { key: "payments", price: 350, unit: "flat" },
  { key: "shop", price: 1200, unit: "from" },
  { key: "logo", price: 350, unit: "from" },
  { key: "googleFix", price: GOOGLE_FIX, unit: "flat" },
  { key: "listings", price: 190, unit: "flat" },
];

// Small work outside packages and plans
export const HOURLY = 54;

// On-time guarantee: if we are late for reasons on our side, the client gets
// LATE_STEP % off for every full late week, up to LATE_CAP %.
export const LATE_STEP = 5;
export const LATE_CAP = 25;

export const pad2 = (n: number) => String(n).padStart(2, "0");

// Always "$2,490", in every language: it's the form international buyers
// expect, and a fixed format can't differ between the server's and the
// browser's Intl data (which would cause hydration mismatches).
export function formatUsd(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

// Values for {launch} {business} {parts} {part} {businessPart} {care}
// in copy outside /pricing (hero note, home FAQ, nav), so no old price can
// linger in a message file.
export function priceParams() {
  const launch = packageByKey("launch");
  const business = packageByKey("business");
  return {
    launch: formatUsd(launch.price),
    business: formatUsd(business.price),
    parts: INSTALLMENTS,
    part: formatUsd(installment(launch.price)),
    businessPart: formatUsd(installment(business.price)),
    care: formatUsd(CARE_PLANS[0].monthly),
  };
}

const addonPriceOf = (key: string) => ADDONS.find((a) => a.key === key)?.price ?? 0;

// Home "Services": the lowest real price behind each service, derived from the
// packages and add-ons above so the section can never show a stale price.
export function servicePrices() {
  return {
    website: packageByKey("launch").price,
    shop: packageByKey("business").price + addonPriceOf("shop"),
    google: GOOGLE_FIX,
    care: CARE_PLANS[0].monthly,
  };
}

// Map & Directory Listings add-on: the fixed listings every client gets (no
// Google work: that is the Google Listing Fix). Brand names, so not
// translated; 3-5 more are picked per country and industry (see
// Pricing.addons.listingsInfo).
export const DIRECTORY_LISTINGS = [
  "Apple Business Connect (Apple Maps)",
  "Bing Places",
  "Facebook",
  "Foursquare",
  "Yelp",
];
