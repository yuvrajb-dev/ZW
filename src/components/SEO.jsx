import React from 'react';
import { Helmet } from 'react-helmet-async';

import { SITE } from '../seo/routes';

export default function SEO({
  title,
  description,
  name = SITE.name,
  type = "website",
  url,
  image,
  schema,
  noindex = false
}) {
  const siteUrl = SITE.url;
  // Only emit a canonical when the page declares its own path. This keeps the
  // canonical self-referencing per page and prevents non-home pages from
  // inheriting/duplicating the homepage canonical.
  const canonicalUrl = url ? `${siteUrl}${url}` : null;

  // 1200x630 social card. Must stay identical to the value scripts/prerender.js
  // bakes in, or the tag visibly changes the moment Helmet hydrates.
  const ogImage = image || SITE.ogImage;

  // og:title/twitter:title carry the same full string as <title> so a crawler
  // that never runs JS and one that does end up with the same headline.
  const fullTitle = title ? `${title} | ${name}` : name;

  return (
    <Helmet>
      {/* Standard metadata tags */}
      <title>{fullTitle}</title>
      <meta name='description' content={description} />

      {/* Keep internal / utility pages out of the search index */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Canonical Link */}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {/* OpenGraph tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl || siteUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content={name} />

      {/* Twitter tags */}
      <meta name="twitter:creator" content={name} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* JSON-LD Schema injection for GEO */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}
    </Helmet>
  );
}
