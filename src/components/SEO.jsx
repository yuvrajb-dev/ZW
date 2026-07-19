import React from 'react';
import { Helmet } from 'react-helmet-async';

export default function SEO({
  title,
  description,
  name = "Zerowings Aerospace",
  type = "website",
  url,
  image,
  schema,
  noindex = false
}) {
  const siteUrl = "https://zerowingsaero.com";
  // Only emit a canonical when the page declares its own path. This keeps the
  // canonical self-referencing per page and prevents non-home pages from
  // inheriting/duplicating the homepage canonical.
  const canonicalUrl = url ? `${siteUrl}${url}` : null;

  // Default SEO Image if none provided (you can replace this with a real logo path later)
  const ogImage = image || `${siteUrl}/logo.png`;

  return (
    <Helmet>
      {/* Standard metadata tags */}
      <title>{title ? `${title} | ${name}` : name}</title>
      <meta name='description' content={description} />

      {/* Keep internal / utility pages out of the search index */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Canonical Link */}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {/* OpenGraph tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title || name} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl || siteUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content={name} />

      {/* Twitter tags */}
      <meta name="twitter:creator" content={name} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title || name} />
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
