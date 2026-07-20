// Central SEO source of truth.
//
// Pure data + pure functions only (no React, no asset/CSS imports) so this
// module can be imported by:
//   • the React app     — pages read titles/descriptions/canonicals from here
//   • scripts/prerender.js (Node) — to bake the same tags into static HTML
// Keeping both consumers on one module guarantees the runtime <head>, the
// prerendered <head>, and the sitemap can never drift apart.

export const SITE = {
  url: 'https://zerowingsaero.com',
  name: 'Zerowings Aerospace',
  // Square, transparent mark — what schema.org Organization.logo expects.
  logo: 'https://zerowingsaero.com/logo.png',
  // 1200x630 card for og:image/twitter:image. The square logo gets badly
  // cropped by summary_large_image, so social previews get their own asset.
  ogImage: 'https://zerowingsaero.com/og-image.png',
  linkedIn: 'https://in.linkedin.com/company/zerowingsaero',
  // Names people actually search for. Google reads WebSite.alternateName when
  // deciding what to print above the URL in a result, so the lowercase
  // one-word form resolves to the full brand instead of becoming the label.
  alternateNames: ['Zerowings', 'Zero Wings Aerospace', 'Zerowings Aero'],
};

// Every crawlable static page. `title` is the page-specific segment; the SEO
// component (and the prerender script) append " | Zerowings Aerospace".
// `changefreq`/`priority` feed the sitemap.
export const STATIC_ROUTES = [
  {
    path: '/',
    title: 'Futuristic Aerospace & Drone Innovation',
    description:
      'Zerowings Aerospace is a leading Indian drone startup specializing in smart surveillance drones, futuristic aerospace technology, and AI-driven drone solutions.',
    changefreq: 'weekly',
    priority: 1.0,
  },
  {
    path: '/aboutus',
    title: 'About Us',
    description:
      'Learn about Zerowings Aerospace — our mission, vision, and the team building autonomous unmanned aerial systems for industrial and defence missions.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: '/products',
    title: 'Drone Products',
    description:
      'Explore the Zerowings Aerospace drone range: facade cleaning, maritime VTOL, thermal inspection, autonomous drone-in-a-box docking, and solar panel cleaning systems.',
    changefreq: 'monthly',
    priority: 0.9,
  },
  {
    path: '/services',
    title: 'Drone Services',
    description:
      'Professional drone services from Zerowings Aerospace: facade and solar cleaning, wind turbine maintenance, surveillance and monitoring, and STEM drone education programs.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: '/gallery',
    title: 'Gallery',
    description:
      'A visual gallery of Zerowings Aerospace drones in action across surveillance, inspection, and industrial cleaning operations.',
    changefreq: 'monthly',
    priority: 0.6,
  },
  {
    path: '/careers',
    title: 'Careers',
    description:
      'Join our world class engineering team to build the future of autonomous unmanned aerial systems at Zerowings Aerospace.',
    changefreq: 'weekly',
    priority: 0.7,
  },
  {
    path: '/contact',
    title: 'Contact Us',
    description:
      'Get in touch with Zerowings Aerospace. Reach our team at NIT Trichy for drone products, services, partnerships, and support.',
    changefreq: 'yearly',
    priority: 0.5,
  },
];

// Fast lookup by path, e.g. ROUTE_META['/products'].
export const ROUTE_META = Object.fromEntries(
  STATIC_ROUTES.map((r) => [r.path, r]),
);

// --- Structured data (JSON-LD) builders --------------------------------------

export const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zerowings Aerospace',
  alternateName: SITE.alternateNames,
  url: SITE.url,
  logo: SITE.logo,
  description:
    'Futuristic AI-driven aerospace innovation company and Indian drone startup specializing in smart surveillance drones.',
  sameAs: [SITE.linkedIn],
};

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE.name,
  alternateName: SITE.alternateNames,
  url: SITE.url,
  publisher: {
    '@type': 'Organization',
    name: SITE.name,
    logo: SITE.logo,
  },
};

export function buildProductSchema(product) {
  return {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.title,
    description: product.overviewText || product.subtitle,
    brand: {
      '@type': 'Brand',
      name: SITE.name,
    },
  };
}

export function buildBreadcrumbSchema(id, product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE.url}/products` },
      { '@type': 'ListItem', position: 3, name: product.title, item: `${SITE.url}/product/${id}` },
    ],
  };
}

const EMPLOYMENT_TYPE_MAP = {
  Internship: 'INTERN',
  'Full-time': 'FULL_TIME',
  'Full Time': 'FULL_TIME',
  'Part-time': 'PART_TIME',
  Contract: 'CONTRACTOR',
};

// Builds one JobPosting per open role. Returns an array (valid JSON-LD).
// datePosted/validThrough are read from each job record — keep them accurate
// in src/utils/jobData.js for Google Job rich-result eligibility.
export function buildJobPostingSchema(jobs) {
  return jobs.map((job) => ({
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    employmentType: EMPLOYMENT_TYPE_MAP[job.employmentType] || 'OTHER',
    ...(job.datePosted ? { datePosted: job.datePosted } : {}),
    ...(job.validThrough ? { validThrough: job.validThrough } : {}),
    hiringOrganization: {
      '@type': 'Organization',
      name: SITE.name,
      sameAs: SITE.url,
      logo: SITE.logo,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: (job.location || '').trim() || 'NIT Trichy',
        addressRegion: 'Tamil Nadu',
        addressCountry: 'IN',
      },
    },
    directApply: true,
    ...(job.googleFormLink ? { url: job.googleFormLink } : {}),
  }));
}
