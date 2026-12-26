import fs from 'node:fs';
import path from 'node:path';

const API_BASE = (process.env.SNAPSHOT_API_URL || 'https://ahmed-abdeltwab-backend.vercel.app').replace(/\/+$/, '');
const DIST_CANDIDATES = [
  path.resolve('dist/ahmed-abdeltwab-website/browser/index.html'),
  path.resolve('dist/ahmed-abdeltwab-website/index.html')
];

const indexPath = DIST_CANDIDATES.find((p) => fs.existsSync(p));
if (!indexPath) {
  console.warn('[inject-snapshot] Built index.html not found, skipping snapshot injection.');
  process.exit(0);
}

const fetchJson = async (endpoint) => {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) {
    throw new Error(`${endpoint} returned HTTP ${res.status}`);
  }
  return res.json();
};

const optimizeImg = (url, transforms = 'f_auto,q_auto') => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url || '';
  if (url.includes('/f_auto') || url.includes('/f_png')) return url;
  return url.replace('/image/upload/', `/image/upload/${transforms}/`);
};

try {
  const [data, socials, projects] = await Promise.all([
    fetchJson('/data/getData?fresh=1'),
    fetchJson('/socials/getSocials?fresh=1'),
    fetchJson('/projects/getProjects?fresh=1')
  ]);

  if (!data?.data) {
    console.warn('[inject-snapshot] Empty site data payload, skipping snapshot injection.');
    process.exit(0);
  }

  let html = fs.readFileSync(indexPath, 'utf8');
  const snapshot = { data, socials, projects, builtAt: new Date().toISOString() };
  const safeJson = JSON.stringify(snapshot).replace(/<\//g, '<\\/');

  const preloadTags = [];
  const snapshotScript = `<script>window.__STATIC_SNAPSHOT__=${safeJson};</script>`;
  if (html.includes('<script>')) {
    html = html.replace('<script>', `${snapshotScript}\n  <script>`);
  } else {
    preloadTags.unshift(snapshotScript);
  }

  const heroUrl = optimizeImg(data.data.homeImage, 'f_auto,q_auto');
  if (heroUrl) {
    preloadTags.push(`<link rel="preload" as="image" href="${heroUrl}" fetchpriority="high">`);
  }

  const navLogoUrl = optimizeImg(data.data.logo, 'f_auto,q_auto,w_128,c_limit');
  if (navLogoUrl) {
    preloadTags.push(`<link rel="preload" as="image" href="${navLogoUrl}" fetchpriority="high">`);
  }

  const favicon64 = optimizeImg(data.data.logo, 'f_png,q_auto,w_64,c_limit');
  const favicon180 = optimizeImg(data.data.logo, 'f_png,q_auto,w_180,c_limit');
  if (favicon64) {
    html = html.replace(
      /<link id="app-favicon"[^>]*>/,
      `<link id="app-favicon" rel="icon" type="image/png" href="${favicon64}">`
    );
  }
  if (favicon180) {
    html = html.replace(
      /<link id="app-apple-icon"[^>]*>/,
      `<link id="app-apple-icon" rel="apple-touch-icon" href="${favicon180}">`
    );
  }

  if (preloadTags.length) {
    html = html.replace('</head>', `  ${preloadTags.join('\n  ')}\n</head>`);
  }
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log(`[inject-snapshot] Embedded static snapshot into ${path.relative(process.cwd(), indexPath)}`);
} catch (err) {
  console.warn(`[inject-snapshot] Skipped (${err?.message || err}). Runtime API fallback remains active.`);
}
