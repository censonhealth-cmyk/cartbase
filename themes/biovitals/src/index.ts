import { createTheme, type ThemeManifest } from "@cartbase/theme-sdk";

const color = (key: string, label: string, value: string) =>
  ({ key, label, type: "color" as const, default: value, group: "Colors" });

const manifest: ThemeManifest = {
  id: "biovitals",
  name: "BioVitals",
  version: "1.0.0",
  previewImage: "/static/themes/previews/default.webp",
  description: "Calm wellness storefront with a split hero, clear product cards and pill buttons.",
  supportedPages: ["home", "product", "collection", "search", "cart", "checkout", "page", "404"],
  supportedBlocks: ["announcement-bar", "hero", "image-banner", "product-grid", "featured-collection", "category-grid", "image-with-text", "rich-text", "video-embed", "testimonials", "faq", "trust-badges", "logo-list", "spacer", "divider", "newsletter", "custom-html"],
  designTokens: [
    color("accent", "Accent", "#1f6f5b"),
    color("accentContrast", "Accent text", "#ffffff"),
    color("background", "Background", "#ffffff"),
    color("text", "Text", "#17231f"),
    color("muted", "Muted", "#56655f"),
    color("surface", "Surface", "#f2f7f4"),
    color("border", "Border", "#dbe6e0"),
    { key: "headingFont", label: "Heading font", type: "font", default: "Manrope, system-ui, sans-serif", group: "Typography" },
    { key: "radius", label: "Radius", type: "length", default: "12px", group: "Layout" },
    { key: "container", label: "Container", type: "length", default: "1180px", group: "Layout" },
  ],
};

const css = `
.tk-header { border-bottom: 1px solid var(--t-border); }
.tk-btn { border-radius: 999px; font-weight: 700; }
.tk-hero--split { background: var(--t-surface); }
.tk-hero--split .tk-hero-copy h1 { font-size: clamp(2.3rem, 5vw, 4rem); line-height: 1.08; }
.tk-section-heading h2 { font-weight: 700; }
.tk-card-media, .tk-pdp-media-main, .tk-category-card, .tk-testimonial, .tk-newsletter, .tk-summary { border-radius: var(--t-radius); }
.tk-category-card, .tk-newsletter { background: var(--t-surface); border-color: var(--t-border); }
.tk-hero--split:has(.tk-hero-copy h1:empty) { display: block; min-height: 0; }
.tk-hero--split:has(.tk-hero-copy h1:empty) .tk-hero-copy { display: none; }
.tk-hero--split:has(.tk-hero-copy h1:empty) .tk-hero-media { min-height: 0; aspect-ratio: auto; background: none; }
.tk-hero--split:has(.tk-hero-copy h1:empty) .tk-hero-media img { position: static; display: block; width: 100%; height: auto; }
.tk-card-price { color: var(--t-accent); font-weight: 700; }
.tk-header .tk-brand img + span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.tk-footer-bottom a { text-decoration: underline; }
.bv-disclaimer { max-width: 80ch; margin: 24px auto 0; text-align: center; font-size: .8rem; line-height: 1.6; color: var(--t-muted); }
.tk-footer { background: var(--t-surface); border-top: 1px solid var(--t-border); }
`;

const base = createTheme({
  manifest, css,
  header: "split", hero: "split", card: "portrait", columns: 3,
  productLayout: "split", collectionLayout: "toolbar", footer: "columns",
});

const disclaimer =
  "BioVitals is a wellness marketplace. Product information is provided for general informational purposes and is not medical advice. Products are not intended to diagnose, treat, cure, or prevent any disease. Individual suitability and results vary. Consult a qualified healthcare professional before using supplements, particularly if you have a medical condition, take medication, or are pregnant or breastfeeding.";

const tagline =
  "BioVitals is part of the RAVCARE wellness ecosystem. Our goal is to make it easier to discover products and information that complement your personal wellness goals.";

const withDisclaimer = (html: string) =>
  html
    .replace("<span>Powered by CartBase</span>", "")
    .replace(/(<span>© \d{4} )RAVCARE(<\/span>)/, '$1<a href="https://ravcare.com">RAVCARE</a>$2')
    .replace("Thoughtfully selected, delivered with care.", tagline).replace("</footer>", `<div class="tk-container"><p class="bv-disclaimer">${disclaimer}</p></div></footer>`);

export const theme: typeof base = {
  ...base,
  renderHome: (ctx, data) => withDisclaimer(base.renderHome(ctx, data)),
  renderProduct: (ctx, data) => withDisclaimer(base.renderProduct(ctx, data)),
  renderCollection: (ctx, data) => withDisclaimer(base.renderCollection(ctx, data)),
  renderCart: (ctx, data) => withDisclaimer(base.renderCart(ctx, data)),
  renderCheckout: (ctx, data) => withDisclaimer(base.renderCheckout(ctx, data)),
  renderContent: (ctx, data) => withDisclaimer(base.renderContent(ctx, data)),
  ...(base.renderNotFound && { renderNotFound: (ctx) => withDisclaimer(base.renderNotFound!(ctx)) }),
};

export default theme;
