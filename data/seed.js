// Seed script — run with: npm run seed
// Inserts the 20 original WhatsApp field reports for demo purposes.
// Reports that never had a URL (voice notes, image-only) are seeded with url: null,
// matching the current schema — they represent the pre-fix failure state.

const { getDb } = require('../lib/db');

const reports = [
  // REPORTS WITH URLS (13 actionable)
  {
    url: 'https://lazada.com.ph/products/brand-sneakers-authentic-i.98234.1239847234',
    description: 'Lazada PH — [Brand] sneakers, seller "authentic_kicks_ph". 400+ units sold. Price is 78% below authorized retail. Needs removal.',
    severity: 'high',
    platform: 'Lazada',
    country: 'Philippines',
    analyst_name: 'Raj P.',
    created_at: '2026-06-12 11:04:00',
  },
  {
    url: 'https://amazon.com.br/dp/B09XLMK4R2',
    description: 'Amazon BR — counterfeit bolsas [Brand]. Seller "bolsas_prime_br". Price R$189 (authentic: R$1,450). Seller rating 4.6★ (312 reviews). Not sure if high or medium.',
    severity: 'medium',
    platform: 'Amazon',
    country: 'Brazil',
    analyst_name: 'Lucas M.',
    created_at: '2026-06-13 09:17:00',
    status: 'pending',
    note: 'No severity tag submitted — coordinator had to decide.',
  },
  {
    url: 'https://olx.com.co/item/relojes-marca-lote-mayorista-ID78234',
    description: 'OLX CO — guy selling [Brand] watches in bulk. Looks like a distribution operation, not a single reseller. 12 listings from same account.',
    severity: 'high',
    platform: 'OLX',
    country: 'Colombia',
    analyst_name: 'Maria G.',
    created_at: '2026-06-14 10:02:00',
  },
  {
    url: 'https://shopee.ph/Brand-Genuine-Charger-USB-C-i.123456.9876543',
    description: 'Shopee PH — [Brand] electronics accessories (chargers + cables). Seller "gadgets_ph_legit". Low volume for now (~12 units), marking medium. Worth watching.',
    severity: 'medium',
    platform: 'Shopee',
    country: 'Philippines',
    analyst_name: 'Raj P.',
    created_at: '2026-06-16 13:15:00',
  },
  {
    url: 'https://articulo.mercadolibre.com.co/MCO-123456789-perfume-brand',
    description: 'MercadoLibre CO — [Brand] perfume, seller "perfumes_exclusivos_co". Bottle shape and label are clearly off. 300+ reviews but cross-checked with 5 confirmed legit listings — definitely fake. Price 82% below retail.',
    severity: 'critical',
    platform: 'MercadoLibre',
    country: 'Colombia',
    analyst_name: 'Maria G.',
    created_at: '2026-06-18 09:45:00',
    status: 'pending',
    note: 'Re-escalated on June 24 — no coordinator response after 6 days.',
  },
  {
    url: 'https://articulo.mercadolibre.com.co/MCO-123456789-perfume-brand',
    description: 'Merca Libre colombia — perfume [Brand]. Looks fake to me. Price too low. Medium I think? Not totally sure. [DUPLICATE of Report #04 — same URL, different severity assessment]',
    severity: 'medium',
    platform: 'MercadoLibre',
    country: 'Colombia',
    analyst_name: 'Diego R.',
    created_at: '2026-06-19 16:07:00',
    status: 'pending',
    note: 'Duplicate URL — conflicting severity (Critical vs Medium). Highlights severity inconsistency problem.',
  },
  {
    url: 'https://tokopedia.com/toko-elektronik-murah/brand-charger-usb-c-original-murah',
    description: 'Tokopedia ID — [Brand] electronics (chargers + cables). Same product line as Raj\'s Shopee PH report? Different platform, different country but same SKUs. Volume is WAY higher here — 340 units sold. Likely same supplier network.',
    severity: 'high',
    platform: 'Tokopedia',
    country: 'Indonesia',
    analyst_name: 'Chen W.',
    created_at: '2026-06-20 11:34:00',
    status: 'pending',
    note: 'Related to Report #08 (Shopee PH). Potential cross-platform supplier network.',
  },
  {
    url: 'https://tiktok.com/shop/@perfumes_mx_baratos/product/brand-perfume-original-7891234',
    description: 'lol found a crazy one — [Brand] perfumes on TikTok Shop MX. Flash sale going on, 200+ units moved in the last 24 hours. Price definitely too good to be true. [HIGHEST VOLUME EVENT — no severity tag submitted]',
    severity: 'critical',
    platform: 'TikTok Shop',
    country: 'Mexico',
    analyst_name: 'Fatima A.',
    created_at: '2026-06-21 15:41:00',
    status: 'pending',
    note: 'Casual tone masked urgency. 200+ units in 24h = highest volume in entire dump. Should have been Critical.',
  },
  {
    url: 'https://olx.com.br/vi/fone-brand-original-lacrado-ID9923847',
    description: 'OLX BR — seller "eletronicos_brasil_top". [Brand] headphones. 89 sold. R$120 (authentic: R$890). Needs removal ASAP.',
    severity: 'high',
    platform: 'OLX',
    country: 'Brazil',
    analyst_name: 'Lucas M.',
    created_at: '2026-06-22 08:55:00',
  },
  {
    url: 'https://amazon.com.br/s?seller=MegaDistrib_BR&brand=Brand',
    description: 'Amazon BR — [Brand] products, seller "MegaDistrib_BR". Prices 65% below retail. Multiple SKUs. [POTENTIAL FALSE POSITIVE: Seller listing footer reads "Distribuidor Oficial Autorizado — Certif. 2024-BR-07421". Cross-referencing brand distributor page confirms MegaDistrib_BR is an authorized regional distributor.]',
    severity: 'high',
    platform: 'Amazon',
    country: 'Brazil',
    analyst_name: 'Lucas M.',
    created_at: '2026-06-21 09:08:00',
    status: 'pending',
    note: 'Potential false positive — requires investigation before takedown.',
  },
  {
    url: 'https://lazada.com.ph/products/brand-certified-accessories-i.67821.4521098',
    description: 'CONFIRMED HIGH — Lazada PH, different seller from June 12 report. Same brand, same product category. Seller "brand_certified_ph" — suspicious name for a counterfeit operation but listings don\'t match any authorized retailer list. 50 sold. 4.9★ (suspicious for this price point).',
    severity: 'high',
    platform: 'Lazada',
    country: 'Philippines',
    analyst_name: 'Raj P.',
    created_at: '2026-06-23 10:47:00',
  },
  {
    url: 'https://shopee.co.id/brand-luxury-bag-authentic-import-i.778899.1122334',
    description: 'Shopee ID — new seller, only 5 listings, all [Brand] luxury items at 90% discount. No reviews yet — just launched. Low sold count (3) for now but same pattern as sellers that scale fast. Monitoring.',
    severity: 'medium',
    platform: 'Shopee',
    country: 'Indonesia',
    analyst_name: 'Chen W.',
    created_at: '2026-06-23 19:28:00',
  },
  {
    url: 'https://shopee.com.br/vendedor/perfume-brand-original-importado-i.334455.8877665',
    description: 'Shopee Brasil — vendedor de [Brand] perfumes por R$85 (preço real: R$780). 45 unidades vendidas nos últimos 3 dias. Parece ser importação ilegal ou falsificação. [Submitted as "URGENTE" — non-standard severity label in Portuguese]',
    severity: 'high',
    platform: 'Shopee',
    country: 'Brazil',
    analyst_name: 'Lucas M.',
    created_at: '2026-06-24 08:14:00',
    status: 'pending',
    note: '"URGENTE" not in standard vocabulary. Coordinator may have struggled to interpret priority.',
  },

  // REPORTS WITHOUT URLS (7 — saved as evidence of the intake problem)
  {
    url: null,
    description: '[VOICE NOTE] Fatima A.: "Found something on Shopify I think. Store selling [Brand] watches, super cheap, like 80% off. Looked really fake. I took screenshots. Will send the link later when I\'m back at my desk." — NO URL EVER SENT. No follow-up.',
    severity: 'medium',
    platform: 'Shopify',
    country: 'Unknown',
    analyst_name: 'Fatima A.',
    created_at: '2026-06-13 14:45:00',
    status: 'pending',
    note: 'Example of voice note with zero actionable data.',
  },
  {
    url: null,
    description: '[IMAGE ONLY] Chen W. — Shopee Indonesia listing screenshot. Product: [Brand] luxury handbag. Price: IDR 350,000 (~$22 USD). Authentic retail: ~$2,400. Seller: "tokobagus_murah". 127 units sold. 4.8★ rating. NO URL, no severity, no description text.',
    severity: 'high',
    platform: 'Shopee',
    country: 'Indonesia',
    analyst_name: 'Chen W.',
    created_at: '2026-06-15 15:30:00',
    status: 'pending',
    note: 'Image-only report. No URL included. Severity inferred from content.',
  },
  {
    url: null,
    description: '[VOICE NOTE] Diego R.: "Yeah so I was looking at some stuff on... uh... you know... one of those sites and I think I found something. I\'ll look into it more and send you guys the details. It might be nothing actually." — NO PLATFORM, NO PRODUCT, NO URL, NO SEVERITY.',
    severity: 'low',
    platform: 'Unknown',
    country: 'Unknown',
    analyst_name: 'Diego R.',
    created_at: '2026-06-19 10:22:00',
    status: 'pending',
    note: 'Zero actionable information. Cannot be processed.',
  },
  {
    url: null,
    description: 'Fatima A. — Found a weird TikTok Shop seller in Mexico selling [Brand] skincare. 5,000 followers, pushing 3 SKUs that look very off. "Going to report but don\'t have the link right now — will send tomorrow for sure." — NO LINK EVER SENT.',
    severity: 'medium',
    platform: 'TikTok Shop',
    country: 'Mexico',
    analyst_name: 'Fatima A.',
    created_at: '2026-06-19 18:53:00',
    status: 'pending',
    note: 'Promised URL never delivered. No follow-up.',
  },
  {
    url: null,
    description: 'Maria G. — [Brand] items showing up on Facebook Marketplace Colombia. Multiple sellers, seems coordinated — prices all exactly the same (65% below retail). Might be same source. Cannot extract URLs from the app easily. [COORDINATED MULTI-SELLER PATTERN — potentially high-volume distribution network]',
    severity: 'high',
    platform: 'Facebook Marketplace',
    country: 'Colombia',
    analyst_name: 'Maria G.',
    created_at: '2026-06-22 14:19:00',
    status: 'pending',
    note: 'No URL due to platform limitation. High-value intelligence buried without severity tag.',
  },
  {
    url: null,
    description: '[VOICE NOTE] Diego R.: "Hey so I was just going to say that I looked at that thing and it seems like it could be something but I\'m still not sure. I\'ll check again later and let everyone know. Sorry for the confusion." — Possible follow-up to Report #05. NO ACTIONABLE INFORMATION.',
    severity: 'low',
    platform: 'Unknown',
    country: 'Unknown',
    analyst_name: 'Diego R.',
    created_at: '2026-06-23 17:02:00',
    status: 'pending',
    note: 'Follow-up to Report #05. Still zero actionable data.',
  },
  {
    url: null,
    description: '[SIN SEVERIDAD] Fatima A. (Spanish): "Encontré algo en Wish México. Venden artículos de [Brand] a precios ridiculamente bajos, tipo 70% de descuento. No pude sacar el link porque la app no lo muestra fácil pero el vendedor se llama productos_premium_mx. Creo que es alto pero no estoy segura."',
    severity: 'medium',
    platform: 'Wish',
    country: 'Mexico',
    analyst_name: 'Fatima A.',
    created_at: '2026-06-24 09:33:00',
    status: 'pending',
    note: 'Written in Spanish. No URL. Uncertain severity ("creo que es alto"). No follow-up.',
  },
];

function seed() {
  const db = getDb();

  const existing = db.prepare('SELECT COUNT(*) as count FROM reports').get();
  if (existing.count > 0) {
    console.log(`Database already has ${existing.count} reports. Skipping seed.`);
    console.log('To re-seed, delete data/reports.db and run again.');
    return;
  }

  const insert = db.prepare(`
    INSERT INTO reports (url, description, severity, platform, country, analyst_name, status, created_at)
    VALUES (@url, @description, @severity, @platform, @country, @analyst_name, @status, @created_at)
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insert.run({
        url: row.url,
        description: row.description,
        severity: row.severity,
        platform: row.platform || '',
        country: row.country || '',
        analyst_name: row.analyst_name || 'Anonymous',
        status: row.status || 'pending',
        created_at: row.created_at,
      });
    }
  });

  insertMany(reports);
  console.log(`Seeded ${reports.length} field reports into the database.`);
  console.log(`  - ${reports.filter(r => r.url).length} reports with URLs`);
  console.log(`  - ${reports.filter(r => !r.url).length} reports without URLs (evidence of the original intake failure — predate the URL-or-image rule)`);
  console.log(`  - ${reports.filter(r => r.severity === 'critical').length} Critical, ${reports.filter(r => r.severity === 'high').length} High, ${reports.filter(r => r.severity === 'medium').length} Medium, ${reports.filter(r => r.severity === 'low').length} Low`);
}

seed();
