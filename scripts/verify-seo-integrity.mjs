import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {DOMParser} from "@xmldom/xmldom";
import {INTL_SEO_PAGES,INTL_SEO_CODES,INTL_PUBLIC_TRUST_COPY,SITE_ORIGIN,pageCanonicalUrl,renderSitemapXml} from "../lib/intl-seo-pages.js";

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
function hreflangMap(html){
  const links=tags(html,"link").filter(tag=>attr(tag,"rel")?.toLowerCase()==="alternate"&&attr(tag,"hreflang"));
  const map=new Map();
  for(const tag of links){
    const code=attr(tag,"hreflang");
    const href=attr(tag,"href");
    assert.equal(map.has(code),false,`duplicate hreflang ${code}`);
    map.set(code,href);
  }
  return map;
}

assert.equal(INTL_SEO_PAGES.length,22,"expected 22 international presentation pages");
const expectedHreflangs=new Map([
  ["x-default",`${SITE_ORIGIN}/`],
  ...INTL_SEO_CODES.map(code=>[code,pageCanonicalUrl(code)])
]);

const expectedDescription="Outil compagnon indépendant : scans gratuits par captures d’écran, conseils IA et outils d’alliance. Aucun accès direct au compte de jeu ni automatisation.";
const expectedTitle="WarBoost – Scans gratuits et coach IA pour les joueurs";
const expectedUrls=[
  `${SITE_ORIGIN}/`,
  ...INTL_SEO_CODES.map(code=>pageCanonicalUrl(code)),
  `${SITE_ORIGIN}/security.html`,
  `${SITE_ORIGIN}/privacy.html`,
  `${SITE_ORIGIN}/legal.html`,
  `${SITE_ORIGIN}/cgv.html`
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
  assert.equal(attr(canonical[0],"href"),`${SITE_ORIGIN}/`);
  assert.deepEqual([...hreflangMap(html).entries()],[...expectedHreflangs.entries()],"home page must carry complete reciprocal hreflang set");
  assert.equal(oneMeta(html,"property","og:title"),expectedTitle);
  assert.equal(oneMeta(html,"property","og:description"),expectedDescription);
  assert.equal(oneMeta(html,"property","og:site_name"),"WarBoost");
  assert.equal(oneMeta(html,"property","og:type"),"website");
  assert.equal(oneMeta(html,"property","og:locale"),"fr_FR");
  assert.equal(oneMeta(html,"property","og:url"),`${SITE_ORIGIN}/`);
  assert.equal(robotsDirectives(html).join(","),"index,follow");
  assert.equal(tags(html,"meta").some(tag=>attr(tag,"property")?.toLowerCase()==="og:image"),false,
    "omit an OG image until a true 1200x630 share image is available");
  assert.equal(oneMeta(html,"name","twitter:card"),"summary");
  assert.equal(oneMeta(html,"name","twitter:title"),expectedTitle);
  assert.equal(oneMeta(html,"name","twitter:description"),expectedDescription);
  assert.equal(tags(html,"meta").some(tag=>attr(tag,"name")?.toLowerCase()==="twitter:image"),false,
    "do not advertise the square app icon as a share card");
  const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(jsonLd.length,1);
  const website=JSON.parse(jsonLd[0][1]);
  assert.deepEqual(website,{
    "@context":"https://schema.org",
    "@type":"WebSite",
    name:"WarBoost",
    url:`${SITE_ORIGIN}/`,
    description:expectedDescription
  });
  assert.doesNotMatch(website.description,/Last War|FUNFLY/i);
  assert.match(html,/data-i18n="independent_disclaimer"[^>]*>WarBoost est un outil compagnon indépendant pour les joueurs de Last War: Survival\./);
  assert.match(html,/class="publicTrust"/);
  const pricingSection=html.match(/<section class="publicPricingCard"[^>]*>/);
  assert.ok(pricingSection,"public offer must be present in the initial HTML");
  assert.doesNotMatch(pricingSection[0],/\bhidden\b|aria-hidden=["']true["']|display:\s*none/i,
    "public offer must not be hidden before sign-in");
  assert.match(html,/href="\/security\.html"[^>]*data-i18n="public_security_nav"/);
  assert.match(html,/href="\/legal\.html"[^>]*data-i18n="legal_notice"/);
  assert.match(html,/<meta name="warboost-build" content="2\.5\.32-HF8\.6\.34-shop-observations-r2"/);
  assert.match(html,/<link rel="manifest" href="\/manifest\.webmanifest"/);
}

const seenTitles=new Set(),seenDescriptions=new Set();
for(const page of INTL_SEO_PAGES){
  const html=await read(`web-dist/${page.code}/index.html`);
  assert.match(html,new RegExp(`<html lang="${page.code}" dir="${page.dir}">`));
  const titleMatch=[...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  assert.equal(titleMatch.length,1,`${page.code}: one title`);
  const titleText=titleMatch[0][1],descText=oneMeta(html,"name","description");
  const cjk=/^(?:zh|ja|ko)$/.test(page.code);
  assert.ok(titleText.length>=(cjk?18:25)&&titleText.length<=85,`${page.code}: title length ${titleText.length}`);
  assert.ok(descText.length>=(cjk?40:70)&&descText.length<=180,`${page.code}: description length ${descText.length}`);
  assert.equal(seenTitles.has(titleText),false,`${page.code}: duplicate title`);
  assert.equal(seenDescriptions.has(descText),false,`${page.code}: duplicate description`);
  seenTitles.add(titleText);seenDescriptions.add(descText);
  assert.doesNotMatch(titleText,/Last War|FUNFLY/i,`${page.code}: no trademark in title`);
  assert.doesNotMatch(descText,/Last War|FUNFLY/i,`${page.code}: no trademark in description`);
  assert.deepEqual(robotsDirectives(html),["index","follow"],`${page.code}: should be indexable`);
  const canonical=tags(html,"link").filter(tag=>attr(tag,"rel")?.toLowerCase()==="canonical");
  assert.equal(canonical.length,1,`${page.code}: one canonical`);
  assert.equal(attr(canonical[0],"href"),pageCanonicalUrl(page.code),`${page.code}: self canonical`);
  assert.deepEqual([...hreflangMap(html).entries()],[...expectedHreflangs.entries()],`${page.code}: reciprocal hreflang matrix`);
  assert.equal(oneMeta(html,"property","og:url"),pageCanonicalUrl(page.code));
  assert.equal(oneMeta(html,"property","og:locale"),page.ogLocale);
  const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(jsonLd.length,1,`${page.code}: one JSON-LD block`);
  const parsed=JSON.parse(jsonLd[0][1]);
  assert.equal(parsed["@type"],"WebPage");
  assert.equal(parsed.url,pageCanonicalUrl(page.code));
  assert.equal(parsed.inLanguage,page.code);
  assert.match(html,/Last War: Survival/i,`${page.code}: must clearly mention independence from Last War: Survival`);
  assert.match(html,/FUNFLY/i,`${page.code}: must clearly mention independence from FUNFLY`);
  assert.ok(INTL_PUBLIC_TRUST_COPY[page.code]?.summary.includes("WarBoost"),`${page.code}: localized trust summary`);
  assert.ok(INTL_PUBLIC_TRUST_COPY[page.code]?.payment,`${page.code}: localized payment availability`);
  assert.ok(html.includes(INTL_PUBLIC_TRUST_COPY[page.code].summary),`${page.code}: trust facts are visible in initial HTML`);
  assert.ok(html.includes(INTL_PUBLIC_TRUST_COPY[page.code].payment),`${page.code}: payment terms are visible in initial HTML`);
  assert.ok(html.includes('href="/security.html"')&&html.includes('href="/legal.html"'),`${page.code}: visible trust links`);
  assert.match(html,new RegExp(`href="/\\?lang=${page.appLang.replace("-","\\-")}"`),`${page.code}: CTA must launch app in matching language`);
  for(const target of INTL_SEO_CODES){
    assert.ok(html.includes(`href="/${target}"`),`${page.code}: language switcher missing /${target}`);
  }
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
assert.equal(sitemap,renderSitemapXml(),"sitemap.xml must stay synchronized with lib/intl-seo-pages.js");
const parserErrors=[];
const document=new DOMParser({onError:(level,message)=>parserErrors.push(`${level}: ${message}`)}).parseFromString(sitemap,"application/xml");
assert.deepEqual(parserErrors,[],"sitemap XML must parse without warnings or errors");
assert.equal(document.documentElement.localName,"urlset");
assert.equal(document.documentElement.namespaceURI,"http://www.sitemaps.org/schemas/sitemap/0.9");
const sitemapUrls=[...document.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9","loc")].map(node=>node.textContent);
assert.deepEqual(sitemapUrls,expectedUrls);
assert.equal(new Set(sitemapUrls).size,sitemapUrls.length);
const xhtmlLinks=[...document.getElementsByTagNameNS("http://www.w3.org/1999/xhtml","link")];
assert.equal(xhtmlLinks.length,23*23,"expected 23 reciprocal xhtml:link alternates on each of the 23 cluster URLs");
for(const forbidden of ["/delete-account.html","/reset-password.html","/offline.html","/support-admin.html","/admin-analytics.html","/api/"]){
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

const staticDescriptions=new Set();
for(const [page,canonicalUrl,titlePattern] of [
  ["privacy.html","https://warboost.fr/privacy.html",/<title>WarBoost — Politique de confidentialité<\/title>/],
  ["security.html","https://warboost.fr/security.html",/<title>WarBoost — Sécurité (?:&amp;|&) confidentialité<\/title>/],
  ["legal.html","https://warboost.fr/legal.html",/<title>WarBoost — Mentions légales<\/title>/],
  ["cgv.html","https://warboost.fr/cgv.html",/<title>WarBoost — Conditions générales de vente<\/title>/]
]){
  const html=await read(`web-dist/${page}`);
  assert.match(html,titlePattern);
  const title=html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
  const description=oneMeta(html,"name","description");
  assert.ok(description.length>50,`${page}: descriptive summary`);
  assert.equal(staticDescriptions.has(description),false,`${page}: distinct description`);
  staticDescriptions.add(description);
  assert.deepEqual(robotsDirectives(html),["index","follow"],`${page}: public page remains indexable`);
  const canonicalTags=tags(html,"link").filter(tag=>attr(tag,"rel")?.toLowerCase()==="canonical");
  assert.equal(canonicalTags.length,1,`${page}: exactly one canonical`);
  assert.equal(attr(canonicalTags[0],"href"),canonicalUrl,`${page}: self-canonical`);
  assert.equal(oneMeta(html,"property","og:title"),title,`${page}: OG title matches page`);
  assert.equal(oneMeta(html,"property","og:description"),description,`${page}: OG description matches page`);
  assert.equal(oneMeta(html,"property","og:type"),"website");
  assert.equal(oneMeta(html,"property","og:site_name"),"WarBoost");
  assert.equal(oneMeta(html,"property","og:locale"),"fr_FR");
  assert.equal(oneMeta(html,"property","og:url"),canonicalUrl,`${page}: OG URL matches canonical`);
  assert.equal(oneMeta(html,"name","twitter:card"),"summary");
  assert.equal(oneMeta(html,"name","twitter:title"),title);
  assert.equal(oneMeta(html,"name","twitter:description"),description);
  const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(jsonLd.length,1,`${page}: one factual JSON-LD block`);
  const data=JSON.parse(jsonLd[0][1]);
  assert.equal(data["@type"],"WebPage");assert.equal(data.url,canonicalUrl);assert.equal(data.inLanguage,"fr");
  assert.match(html,/<h1\b/);
}

await access("web-dist/warboost-icon-512.png");
for(const privatePath of ["api","server.mjs",".env","package.json",".git","node_modules","scripts","supabase"]){
  await assert.rejects(access(`web-dist/${privatePath}`),{code:"ENOENT"},`${privatePath} must not be copied into the public web build`);
}
console.log("PASS SEO integrity: 22 international pages, reciprocal hreflang matrix, head metadata, JSON-LD, public disclaimer, robots, XML sitemap, noindex pages, public-only build and exclusions.");
