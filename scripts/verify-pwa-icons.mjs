import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {access,readFile} from "node:fs/promises";
import sharp from "sharp";

// Contract for the installable WarBoost identity (crown-W logo) on Android/iOS web installs.
const read=file=>readFile(file,"utf8");
const pngSize=buffer=>{
  assert.equal(buffer.subarray(0,8).toString("hex"),"89504e470d0a1a0a","PNG signature");
  return {width:buffer.readUInt32BE(16),height:buffer.readUInt32BE(20)};
};
async function pixels(file){
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {data,size:info.width,at:(x,y)=>{const i=(y*info.width+x)*4;return [data[i],data[i+1],data[i+2],data[i+3]]}};
}
async function verifyPng(file,size){
  const buffer=await readFile(file.replace(/^\//,""));
  assert.deepEqual(pngSize(buffer),{width:size,height:size},`${file} must be ${size}x${size}`);
  return buffer;
}

// 1. Manifest validity and display name.
const manifest=JSON.parse(await read("manifest.webmanifest"));
assert.equal(manifest.name,"WarBoost");
assert.equal(manifest.short_name,"WarBoost");
for(const field of ["name","short_name"])assert.doesNotMatch(manifest[field],/\d|beta|b[êe]ta|HF|V2/i,`${field} must not carry version or beta wording`);
assert.equal(manifest.id,"/");assert.equal(manifest.start_url,"/");assert.equal(manifest.scope,"/");
assert.equal(manifest.display,"standalone");
assert.match(manifest.background_color,/^#[0-9a-f]{6}$/i);assert.match(manifest.theme_color,/^#[0-9a-f]{6}$/i);
const icons=manifest.icons.map(icon=>`${icon.purpose}:${icon.sizes}:${icon.src}`).sort();
assert.deepEqual(icons,[
  "any:192x192:/warboost-icon-192.png","any:512x512:/warboost-icon-512.png",
  "maskable:192x192:/warboost-icon-maskable-192.png","maskable:512x512:/warboost-icon-maskable-512.png"
]);
for(const icon of manifest.icons){
  assert.equal(icon.type,"image/png");
  await verifyPng(icon.src,Number(icon.sizes.split("x")[0]));
}

// 2. Round "any" icons keep transparent corners; maskable/apple icons are opaque.
for(const file of ["warboost-icon-192.png","warboost-icon-512.png","warboost-favicon-32.png"]){
  const img=await pixels(file);
  assert.equal(img.at(0,0)[3],0,`${file} corners must be transparent (round badge)`);
  const centre=img.at(img.size>>1,img.size>>1);assert.equal(centre[3],255,`${file} centre must be opaque`);
}
for(const [file,size] of [["warboost-icon-maskable-192.png",192],["warboost-icon-maskable-512.png",512],["warboost-apple-touch-icon.png",180]]){
  await verifyPng(file,size);
  const img=await pixels(file);
  for(let i=3;i<img.data.length;i+=4)assert.equal(img.data[i],255,`${file} must be fully opaque`);
}

// 3. Maskable safe zone: only the night-blue field may sit outside the 40% radius circle.
for(const file of ["warboost-icon-maskable-192.png","warboost-icon-maskable-512.png"]){
  const img=await pixels(file),c=(img.size-1)/2,limit=img.size*.4;
  let outsideMax=0,insideBright=0;
  for(let y=0;y<img.size;y++)for(let x=0;x<img.size;x++){
    const [r,g,b]=img.at(x,y),peak=Math.max(r,g,b);
    if(Math.hypot(x-c,y-c)>limit)outsideMax=Math.max(outsideMax,peak);else if(peak>200)insideBright++;
  }
  assert.ok(outsideMax<120,`${file}: emblem leaks outside the maskable safe zone (peak ${outsideMax})`);
  assert.ok(insideBright>img.size*img.size*.03,`${file}: emblem must be visible inside the safe zone`);
}

// 4. Palette signature: silver W, gold crown, cyan ring on night blue (512 icon).
{
  const img=await pixels("warboost-icon-512.png");let gold=0,cyan=0,silver=0;
  for(let i=0;i<img.data.length;i+=4){
    const [r,g,b,a]=img.data.subarray(i,i+4);if(a<255)continue;
    if(r>200&&g>140&&b<110)gold++;
    if(b>200&&g>190&&r<140)cyan++;
    if(r>200&&g>200&&b>200&&Math.abs(r-b)<25)silver++;
  }
  assert.ok(gold>1500,`gold crown missing (${gold})`);assert.ok(cyan>1500,`cyan ring missing (${cyan})`);assert.ok(silver>8000,`silver W missing (${silver})`);
}

// 5. favicon.ico embeds PNG 16/32/48.
{
  const ico=await readFile("favicon.ico");
  assert.equal(ico.readUInt16LE(0),0);assert.equal(ico.readUInt16LE(2),1);
  const sizes=[];
  for(let i=0;i<ico.readUInt16LE(4);i++){
    const at=6+16*i,size=ico.readUInt8(at),length=ico.readUInt32LE(at+8),offset=ico.readUInt32LE(at+12);
    assert.deepEqual(pngSize(ico.subarray(offset,offset+length)),{width:size,height:size});sizes.push(size);
  }
  assert.deepEqual(sizes,[16,32,48]);
}

// 6. HTML references, iOS display name, service-worker shell and cache version.
const html=await read("index.html"),sw=await read("sw.js");
const head=html.slice(0,html.indexOf("</head>"));
assert.match(head,/<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
assert.match(head,/<link rel="icon" href="\/favicon\.ico" sizes="any" \/>/);
assert.match(head,/<link rel="icon" type="image\/png" sizes="32x32" href="\/warboost-favicon-32\.png" \/>/);
assert.match(head,/<link rel="apple-touch-icon" sizes="180x180" href="\/warboost-apple-touch-icon\.png" \/>/);
assert.match(head,/<meta name="apple-mobile-web-app-title" content="WarBoost" \/>/);
const refs=[...head.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
for(const ref of refs)await access(ref.replace(/^\//,""));
const shellFiles=["/manifest.webmanifest","/favicon.ico","/warboost-favicon-32.png","/warboost-icon-192.png","/warboost-icon-512.png","/warboost-icon-maskable-192.png","/warboost-icon-maskable-512.png","/warboost-apple-touch-icon.png"];
const shell=JSON.parse(sw.match(/const SHELL=(\[[^\]]*\]);/)[1]);
for(const file of shellFiles)assert.ok(shell.includes(file),`sw SHELL must precache ${file}`);
assert.match(sw,/const ACCOUNT_SYNC_CACHE=CACHE\+"[^"]*-crown-w-icon-r1";/);
for(const file of ["assets/warboost-icon-192.png","assets/warboost-icon-512.png","assets/warboost-apple-touch-icon.png"]){
  assert.ok((await readFile(file)).equals(await readFile(file.replace("assets/",""))),`${file} must match the published root icon`);
}

// 7. The web build publishes every icon resource unchanged.
execFileSync(process.execPath,["scripts/build-web.mjs"],{stdio:"pipe"});
for(const file of shellFiles){
  const name=file.slice(1);
  assert.ok((await readFile(`web-dist/${name}`)).equals(await readFile(name)),`web-dist/${name} must match source`);
}
assert.equal(await read("web-dist/index.html"),html);
console.log("PASS PWA icons: crown-W manifest (WarBoost), any/maskable 192+512, apple 180, favicon, safe zone, SW shell and web build.");
