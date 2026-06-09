// One-off icon generator. Run with: node scripts/generate-icons.mjs
// Renders the brand "sparkle" mark on the app's blue→indigo gradient into the
// PNG/SVG sizes needed for browser favicons, iOS home-screen, and Android PWA.
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const OUT = new URL("../public/", import.meta.url);

// Four-point sparkle path centered in a 512 box.
function sparkle(cx, cy, r, waist) {
  const d = waist * Math.SQRT1_2;
  const N = `${cx} ${cy - r}`;
  const E = `${cx + r} ${cy}`;
  const S = `${cx} ${cy + r}`;
  const W = `${cx - r} ${cy}`;
  const ne = `${cx + d} ${cy - d}`;
  const se = `${cx + d} ${cy + d}`;
  const sw = `${cx - d} ${cy + d}`;
  const nw = `${cx - d} ${cy - d}`;
  return `M ${N} Q ${ne} ${E} Q ${se} ${S} Q ${sw} ${W} Q ${nw} ${N} Z`;
}

function buildSVG({ rounded = true, contentScale = 1, accent = true } = {}) {
  const r = 190 * contentScale;
  const waist = 56 * contentScale;
  const main = sparkle(256, 256, r, waist);
  const accentMark = accent
    ? `<path d="${sparkle(392, 132, 34, 10)}" fill="#ffffff" opacity="0.92"/>`
    : "";
  const bg = rounded
    ? `<rect x="0" y="0" width="512" height="512" rx="112" fill="url(#g)"/>
       <rect x="0" y="0" width="512" height="512" rx="112" fill="url(#hl)"/>`
    : `<rect x="0" y="0" width="512" height="512" fill="url(#g)"/>
       <rect x="0" y="0" width="512" height="512" fill="url(#hl)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#3b82f6"/>
      <stop offset="1" stop-color="#4f46e5"/>
    </linearGradient>
    <radialGradient id="hl" cx="30%" cy="24%" r="80%">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.20"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${bg}
  <path d="${main}" fill="#0b1220" opacity="0.18" transform="translate(0,7)"/>
  <path d="${main}" fill="#ffffff"/>
  ${accentMark}
</svg>`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();

const targets = [
  { file: "favicon-16.png", svg: buildSVG({ rounded: true }), size: 16 },
  { file: "favicon-32.png", svg: buildSVG({ rounded: true }), size: 32 },
  { file: "apple-touch-icon.png", svg: buildSVG({ rounded: false }), size: 180 },
  { file: "icon-192.png", svg: buildSVG({ rounded: true }), size: 192 },
  { file: "icon-512.png", svg: buildSVG({ rounded: true }), size: 512 },
  // Maskable: full-bleed, content pulled into the safe zone, no edge accent.
  { file: "icon-maskable-512.png", svg: buildSVG({ rounded: false, contentScale: 0.82, accent: false }), size: 512 },
];

for (const t of targets) {
  await writeFile(new URL(t.file, OUT), await png(t.svg, t.size));
  console.log("wrote", t.file, `(${t.size}px)`);
}

// Vector favicon for modern browsers.
await writeFile(new URL("favicon.svg", OUT), buildSVG({ rounded: true }));
console.log("wrote favicon.svg");
