import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {DOMParser} from "@xmldom/xmldom";

const read=path=>readFile(path,"utf8");
const attr=(tag,name)=>{
  const match=tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,"i"));
  return match?.[1]??match?.[2]??match?.[3]??null;
};
const tags=(html,name)=>[...html.matchAll(new RegExp(`<${name}\\b[^>]*>`,"gi"))].map(match=>match[0]);
function oneMeta(html,key,value){
  const matches=tags(html,"meta").filter(tag=>attr(tag,key)?.toLowerCase()===value.toLowerCase());
  assert.equal(matches.length,1,`expected one meta ${key}=${value}`);
  return attr(matches[0],"content");
}
function robotsDirectives(html){
  return oneMeta(html,"name","robots").toLowerCase().split(",").map(value=>value.trim());
}

const expectedDescription="Outil compagnon indépendant : scans de progression, conseils IA d’escouade et de technologie, outils d’organisation d’alliance R4/R5.";
const expectedTitle="WarBoost – Coach IA et outils pour les joueurs";
const expectedUrls=[
  "https://warboost.fr/",
  "https://warboost.fr/security.html",
  "https://warboost.fr/privacy.html"
];

const source=await read("index.html");
const output=await read("web-dist/index.html");
for(const html of [source,output]){
  const title=[...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  assert.equal(title.length,1);
  assert.equal(title[0][1],expectedTitle);
  assert.equal(oneMeta(html,"name","description"),expectedDescription);
  assert.doesNotMatch(title[0][1],/Last War|FUNFLY/i);
  assert.doesNotMatch(expectedDescription,/Last War|FUNFLY/i);
  const canonical=tags(html,"link").filter(tag=>attr(tag,"rel")?.toLowerCase()==="canonical");
  assert.equal(canonical.length,1);
  assert.equal(attr(canonical[0],"href"),"https://warboost.fr/");
  assert.equal(oneMeta(html,"property","og:title"),expectedTitle);
  assert.equal(oneMeta(html,"property","og:description"),expectedDescription);
  assert.equal(oneMeta(html,"property","og:site_name"),"WarBoost");
  assert.equal(oneMeta(html,"property","og:type"),"website");
  assert.equal(oneMeta(html,"property","og:url"),"https://warboost.fr/");
  assert.equal(oneMeta(html,"property","og:image"),"https://warboost.fr/warboost-icon-512.png");
  assert.equal(oneMeta(html,"name","twitter:card"),"summary");
  assert.equal(oneMeta(html,"name","twitter:title"),expectedTitle);
  assert.equal(oneMeta(html,"name","twitter:description"),expectedDescription);
  assert.equal(oneMeta(html,"name","twitter:image"),"https://warboost.fr/warboost-icon-512.png");
  assert.doesNotMatch(html,/<link\b[^>]*\bhreflang\s*=/i);
  const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(jsonLd.length,1);
  const website=JSON.parse(jsonLd[0][1]);
  assert.deepEqual(website,{
    "@context":"https://schema.org",
    "@type":"WebSite",
    name:"WarBoost",
    url:"https://warboost.fr/",
    description:expectedDescription
  });
  assert.doesNotMatch(website.description,/Last War|FUNFLY/i);
  assert.match(html,/data-i18n="independent_disclaimer"[^>]*>WarBoost est un outil compagnon indépendant pour les joueurs de Last War: Survival\./);
  assert.match(html,/<meta name="warboost-build" content="2\.5\.32-HF8\.6\.34-shop-observations-r2"/);
  assert.match(html,/<link rel="manifest" href="\/manifest\.webmanifest"/);
}

const robots=await read("robots.txt");
assert.deepEqual(robots.trim().split(/\r?\n/),[
  "User-agent: *",
  "Allow: /",
  "Sitemap: https://warboost.fr/sitemap.xml"
]);
assert.doesNotMatch(robots,/^\s*Disallow:/im);
assert.equal(await read("web-dist/robots.txt"),robots);

const sitemap=await read("sitemap.xml");
const parserErrors=[];
const document=new DOMParser({onError:(level,message)=>parserErrors.push(`${level}: ${message}`)}).parseFromString(sitemap,"application/xml");
assert.deepEqual(parserErrors,[],"sitemap XML must parse without warnings or errors");
assert.equal(document.documentElement.localName,"urlset");
assert.equal(document.documentElement.namespaceURI,"http://www.sitemaps.org/schemas/sitemap/0.9");
const sitemapUrls=[...document.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9","loc")].map(node=>node.textContent);
assert.deepEqual(sitemapUrls,expectedUrls);
assert.equal(new Set(sitemapUrls).size,sitemapUrls.length);
for(const forbidden of ["/legal.html","/delete-account.html","/reset-password.html","/offline.html","/support-admin.html","/api/","/fr/","/en/"]){
  assert.equal(sitemap.includes(forbidden),false,`sitemap must not include ${forbidden}`);
}
assert.equal(await read("web-dist/sitemap.xml"),sitemap);

for(const [page,requireFollow] of [
  ["reset-password.html",true],
  ["offline.html",true],
  ["delete-account.html",true],
  ["support-admin.html",false]
]){
  const html=await read(page),built=await read(`web-dist/${page}`);
  for(const candidate of [html,built]){
    const directives=robotsDirectives(candidate);
    assert.ok(directives.includes("noindex"),`${page} must remain noindex`);
    if(requireFollow)assert.ok(directives.includes("follow"),`${page} must remain crawlable enough to read noindex`);
  }
}

for(const page of ["privacy.html","security.html"]){
  const html=await read(`web-dist/${page}`);
  assert.match(html,/<title>WarBoost — (Politique de confidentialité|Sécurité &amp; confidentialité|Sécurité & confidentialité)<\/title>/);
}

await access("web-dist/warboost-icon-512.png");
for(const privatePath of ["api","server.mjs",".env","package.json",".git","node_modules","scripts","supabase"]){
  await assert.rejects(access(`web-dist/${privatePath}`),{code:"ENOENT"},`${privatePath} must not be copied into the public web build`);
}
console.log("PASS SEO integrity: head metadata, JSON-LD, public disclaimer, robots, XML sitemap, noindex pages, public-only build and exclusions.");
