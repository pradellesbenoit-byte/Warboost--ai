import sharp from "sharp";
import {writeFile} from "node:fs/promises";

// WarBoost crown-W identity: silver W, gold crown, cyan orbital ring, night-blue field.
// Vector-only (no text/fonts) so every PNG is rendered from the same high-resolution source.
const defs=`<defs>
  <radialGradient id="wbField" cx="50%" cy="42%" r="62%">
    <stop offset="0" stop-color="#1b3466"/><stop offset=".62" stop-color="#0b1736"/><stop offset="1" stop-color="#050a1a"/>
  </radialGradient>
  <linearGradient id="wbSilver" x1="0" y1="330" x2="0" y2="760" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".34" stop-color="#dfe6ee"/><stop offset=".5" stop-color="#6f7c8f"/>
    <stop offset=".56" stop-color="#c4cdd9"/><stop offset=".82" stop-color="#f3f6fa"/><stop offset="1" stop-color="#97a2b2"/>
  </linearGradient>
  <linearGradient id="wbShine" x1="0" y1="330" x2="0" y2="560" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="wbGold" x1="0" y1="140" x2="0" y2="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff4b8"/><stop offset=".45" stop-color="#f6c544"/><stop offset=".78" stop-color="#c98d16"/><stop offset="1" stop-color="#8a5a08"/>
  </linearGradient>
  <filter id="wbGlow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="13" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="wbSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34"/></filter>
  <clipPath id="wbFront"><rect x="-200" y="540" width="1424" height="700" transform="rotate(-18 512 540)"/></clipPath>
</defs>`;
const ring=`<ellipse cx="512" cy="540" rx="392" ry="118" transform="rotate(-18 512 540)" fill="none"`;
const W="M220 330H350L420 600L478 410H546L604 600L674 330H804L676 760H560L512 600L464 760H348Z";
const emblem=`<ellipse cx="512" cy="520" rx="300" ry="250" fill="#2bd9ff" opacity=".16" filter="url(#wbSoft)"/>
<g filter="url(#wbGlow)" opacity=".85">${ring} stroke="#22d3ee" stroke-width="22"/>${ring} stroke="#c9fbff" stroke-width="6"/></g>
<path d="${W}" fill="url(#wbSilver)" stroke="#0a1430" stroke-width="14" stroke-linejoin="round" paint-order="stroke"/>
<path d="${W}" fill="url(#wbShine)"/>
<path d="${W}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linejoin="round"/>
<g clip-path="url(#wbFront)"><g filter="url(#wbGlow)">${ring} stroke="#22d3ee" stroke-width="22"/>${ring} stroke="#e6fdff" stroke-width="7"/></g></g>
<g stroke="#3a2400" stroke-width="6" stroke-linejoin="round" transform="translate(512 290) scale(1.18) translate(-512 -290)">
  <path d="M392 274L366 178L448 228L512 140L576 228L658 178L632 274Z" fill="url(#wbGold)"/>
  <rect x="388" y="266" width="248" height="38" rx="10" fill="url(#wbGold)"/>
  <circle cx="366" cy="178" r="15" fill="#ffe27a"/><circle cx="512" cy="140" r="17" fill="#ffe27a"/><circle cx="658" cy="178" r="15" fill="#ffe27a"/>
  <path d="M512 270L527 285L512 300L497 285Z" fill="#5ee7ff" stroke="#0a3a4a" stroke-width="4"/>
</g>`;
const scaled=s=>`<g transform="translate(512 512) scale(${s}) translate(-512 -512)">${emblem}</g>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}${body}</svg>`;

// "any": round badge with transparent corners, like the approved preview.
const round=svg(`<circle cx="512" cy="512" r="508" fill="url(#wbField)"/><circle cx="512" cy="512" r="494" fill="none" stroke="#2bd9ff" stroke-opacity=".35" stroke-width="8"/>${scaled(.9)}`);
// Full-bleed square: maskable keeps everything inside the 40% safe-zone radius; iOS rounds corners itself.
const square=s=>svg(`<rect width="1024" height="1024" fill="url(#wbField)"/>${scaled(s)}`);
const maskable=square(.78),apple=square(.86);

const png=(source,size,flatten)=>{let img=sharp(Buffer.from(source),{density:144}).resize(size,size);if(flatten)img=img.flatten({background:"#050a1a"});return img.png({compressionLevel:9}).toBuffer()};
const outputs=[
  ["warboost-icon-192.png",round,192],["warboost-icon-512.png",round,512],
  ["warboost-icon-maskable-192.png",maskable,192,true],["warboost-icon-maskable-512.png",maskable,512,true],
  ["warboost-apple-touch-icon.png",apple,180,true],["warboost-favicon-32.png",round,32],
  ["assets/warboost-icon-192.png",round,192],["assets/warboost-icon-512.png",round,512],["assets/warboost-apple-touch-icon.png",apple,180,true]
];
for(const [file,source,size,flat] of outputs)await writeFile(file,await png(source,size,flat));
await writeFile("assets/warboost-logo.svg",round+"\n");

// favicon.ico with embedded PNG images (16, 32, 48).
const images=await Promise.all([16,32,48].map(async size=>({size,data:await png(round,size)})));
const header=Buffer.alloc(6+16*images.length);header.writeUInt16LE(0,0);header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
let offset=header.length;
images.forEach(({size,data},i)=>{const at=6+16*i;header.writeUInt8(size,at);header.writeUInt8(size,at+1);header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(data.length,at+8);header.writeUInt32LE(offset,at+12);offset+=data.length});
await writeFile("favicon.ico",Buffer.concat([header,...images.map(i=>i.data)]));
console.log(`PASS crown-W PWA icons generated: ${outputs.length} PNG, favicon.ico, assets/warboost-logo.svg`);
