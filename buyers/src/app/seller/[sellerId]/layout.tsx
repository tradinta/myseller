import { Metadata } from 'next';

interface Props {
  params: Promise<{
    sellerId: string;
  }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: { params: Promise<{ sellerId: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const sellerId = resolvedParams.sellerId;

  try {
    const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;

    const res = await fetch(`${API_URL}/organizations/details/${sellerId}`);
    if (!res.ok) {
      return {
        title: 'Storefront | MySeller',
        description: 'Discover handcrafted and authentic local goods.',
      };
    }

    const org = await res.json();
    let metadata: any = {};
    if (typeof org.metadata === 'string') {
      metadata = JSON.parse(org.metadata);
    } else if (org.metadata) {
      metadata = org.metadata;
    }

    const storeName = org.name || 'Store';
    const status = metadata.status || 'active';
    let title = `${storeName} Storefront | MySeller`;
    let bio = metadata.bio || `Explore unique products and authentic listings from ${storeName} on MySeller.`;

    if (status === 'suspended') {
      title = `${storeName} (Suspended) | MySeller`;
      bio = `This storefront has been suspended due to a violation of our marketplace policies.`;
    } else if (status === 'offline') {
      title = `${storeName} (Offline) | MySeller`;
      bio = `${storeName} is currently updating their workspace and is not accepting new orders at this moment.`;
    }

    const logoUrl = org.logo || '';

    return {
      title,
      description: bio,
      openGraph: {
        title,
        description: bio,
        images: logoUrl ? [{ url: logoUrl }] : [],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description: bio,
        images: logoUrl ? [logoUrl] : [],
      },
    };
  } catch (err) {
    console.error('Failed to generate seller metadata:', err);
    return {
      title: 'Storefront | MySeller',
      description: 'Discover handcrafted and authentic local goods.',
    };
  }
}

export default async function SellerLayout(props: Props) {
  const resolvedParams = await props.params;
  const sellerId = resolvedParams.sellerId;

  let org: any = null;
  let productsList: any[] = [];
  let metadata: any = {};

  try {
    const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;

    const res = await fetch(`${API_URL}/organizations/details/${sellerId}`);
    if (res.ok) {
      org = await res.json();
      if (typeof org.metadata === 'string') {
        metadata = JSON.parse(org.metadata);
      } else if (org.metadata) {
        metadata = org.metadata;
      }
    }

    const pRes = await fetch(`${API_URL}/products?organizationId=${sellerId}`);
    if (pRes.ok) {
      const pData = await pRes.json();
      productsList = Array.isArray(pData) ? pData : (pData.items || []);
    }
  } catch (e) {
    console.error('Failed to pre-fetch details for SEO:', e);
  }

  const storeName = org?.name || 'Local Store';
  const bio = metadata.bio || `Explore unique products and authentic listings from ${storeName} on MySeller.`;
  const logoUrl = org?.logo || '';
  const avgRating = org?.avgRating || 5.0;
  const reviewCount = org?.reviewCount || 0;
  const county = metadata.county || 'Nairobi';

  // Build sameAs array for social media
  const sameAs: string[] = [];
  if (metadata.websiteUrl) sameAs.push(metadata.websiteUrl);
  if (metadata.instagramHandle) {
    sameAs.push(`https://instagram.com/${metadata.instagramHandle.replace(/^@/, '')}`);
  }
  if (Array.isArray(metadata.socialLinks)) {
    metadata.socialLinks.forEach((s: any) => {
      if (s.username && s.platform) {
        const plat = s.platform.toLowerCase();
        if (plat === 'instagram') sameAs.push(`https://instagram.com/${s.username}`);
        if (plat === 'tiktok') sameAs.push(`https://tiktok.com/@${s.username}`);
        if (plat === 'x') sameAs.push(`https://x.com/${s.username}`);
        if (plat === 'youtube') sameAs.push(`https://youtube.com/@${s.username}`);
      }
    });
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "Store",
    "name": storeName,
    "description": bio,
    "image": logoUrl,
    "url": `http://localhost:3000/seller/${sellerId}`,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": county,
      "addressCountry": "KE"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": avgRating,
      "reviewCount": reviewCount || 1,
      "bestRating": "5",
      "worstRating": "1"
    },
    "sameAs": sameAs,
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": `${storeName} Product Catalog`,
      "itemListElement": productsList.map((p: any, idx: number) => ({
        "@type": "OfferCatalogItem",
        "item": {
          "@type": "Product",
          "name": p.title,
          "description": p.description,
          "sku": p.sku,
          "image": p.media && p.media.length > 0 ? p.media[0] : undefined,
          "offers": {
            "@type": "Offer",
            "price": p.price,
            "priceCurrency": "KES",
            "availability": p.quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
          }
        }
      }))
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <div className="sr-only opacity-0 h-0 overflow-hidden" aria-hidden="true" style={{ display: 'none' }}>
        <h1>{storeName} - Local Seller on MySeller</h1>
        <p>{bio}</p>
        <p>Location: {county}, Kenya</p>
        <p>Average Rating: {avgRating} out of 5 ({reviewCount} reviews)</p>
        <h2>Items on Sale</h2>
        <ul>
          {productsList.map((p: any, idx: number) => (
            <li key={idx}>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <span>Price: KES {p.price}</span>
            </li>
          ))}
        </ul>
      </div>
      {props.children}
    </>
  );
}
