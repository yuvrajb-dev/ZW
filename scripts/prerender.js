// Build-time static prerender / SEO snapshotting.
//
// This app is a client-rendered React + Vite SPA, so a crawler that does not
// execute JS would otherwise see only an empty <div id="root"> with the generic
// "zerowings" title. This script runs AFTER `vite build` and, for every public
// route, writes a static <route>/index.html whose <head> already contains the
// correct title, meta description, canonical URL, Open Graph/Twitter tags, and
// JSON-LD structured data — so Google sees all of it immediately, without
// waiting for hydration.
//
// The injected tags carry data-rh="true" (react-helmet-async's ownership
// marker) so that once the app hydrates, Helmet reconciles them in place
// instead of appending duplicates.
//
// All SEO copy/schema comes from src/seo/routes.js — the same module the React
// components use — so prerendered and runtime <head>s cannot drift.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SITE,
  STATIC_ROUTES,
  ORG_SCHEMA,
  WEBSITE_SCHEMA,
  buildProductSchema,
  buildBreadcrumbSchema,
  buildJobPostingSchema,
} from '../src/seo/routes.js';
import { products, productIds } from '../src/data/products.js';
import { jobData } from '../src/utils/jobData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');
const RH = 'data-rh="true"';

function escapeAttr(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// JSON-LD inside HTML: escape "<" so a "</script>" in the data can't break out.
function jsonLdScript(payload) {
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `    <script type="application/ld+json" ${RH}>${json}</script>`;
}

function headTags({ title, description, canonicalPath, ogType = 'website', schemas }) {
  const canonical = `${SITE.url}${canonicalPath}`;
  const ogImage = SITE.ogImage;
  const desc = escapeAttr(description);
  const ogTitle = escapeAttr(title);
  const lines = [
    `    <meta name="description" content="${desc}" ${RH}>`,
    `    <link rel="canonical" href="${canonical}" ${RH}>`,
    `    <meta property="og:type" content="${ogType}" ${RH}>`,
    `    <meta property="og:title" content="${ogTitle}" ${RH}>`,
    `    <meta property="og:description" content="${desc}" ${RH}>`,
    `    <meta property="og:url" content="${canonical}" ${RH}>`,
    `    <meta property="og:image" content="${ogImage}" ${RH}>`,
    `    <meta property="og:image:width" content="1200" ${RH}>`,
    `    <meta property="og:image:height" content="630" ${RH}>`,
    `    <meta property="og:site_name" content="${escapeAttr(SITE.name)}" ${RH}>`,
    `    <meta name="twitter:card" content="summary_large_image" ${RH}>`,
    `    <meta name="twitter:title" content="${ogTitle}" ${RH}>`,
    `    <meta name="twitter:description" content="${desc}" ${RH}>`,
    `    <meta name="twitter:image" content="${ogImage}" ${RH}>`,
    ...schemas.map(jsonLdScript),
  ];
  return lines.join('\n');
}

// Build the full list of routes to snapshot from the shared SEO config.
function collectRoutes() {
  const routes = STATIC_ROUTES.map((r) => {
    const schemas = [ORG_SCHEMA];
    if (r.path === '/') schemas.push(WEBSITE_SCHEMA);
    if (r.path === '/careers' && jobData.length) schemas.push(buildJobPostingSchema(jobData));
    return {
      path: r.path,
      title: r.title,
      description: r.description,
      schemas,
    };
  });

  for (const id of productIds) {
    const product = products[id];
    routes.push({
      path: `/product/${id}`,
      title: product.title,
      description: product.subtitle,
      schemas: [ORG_SCHEMA, [buildProductSchema(product), buildBreadcrumbSchema(id, product)]],
    });
  }

  return routes;
}

function renderRoute(shell, route) {
  const fullTitle = route.title ? `${route.title} | ${SITE.name}` : SITE.name;

  let html = shell.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title ${RH}>${escapeText(fullTitle)}</title>`,
  );

  const injected = headTags({
    title: fullTitle,
    description: route.description,
    canonicalPath: route.path,
    ogType: route.path.startsWith('/product/') ? 'product' : 'website',
    schemas: route.schemas,
  });

  html = html.replace('</head>', `${injected}\n  </head>`);
  return html;
}

function outputPath(routePath) {
  if (routePath === '/') return join(DIST, 'index.html');
  return join(DIST, routePath.replace(/^\//, ''), 'index.html');
}

function main() {
  const shellPath = join(DIST, 'index.html');
  let shell;
  try {
    shell = readFileSync(shellPath, 'utf8');
  } catch {
    console.error(`[prerender] Cannot read ${shellPath}. Run \`vite build\` first.`);
    process.exit(1);
  }

  const routes = collectRoutes();
  for (const route of routes) {
    const html = renderRoute(shell, route);
    const dest = outputPath(route.path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, html, 'utf8');
    console.log(`[prerender] ${route.path} -> ${dest.replace(DIST, 'dist')}`);
  }
  console.log(`[prerender] Wrote ${routes.length} static route snapshot(s).`);
}

main();
