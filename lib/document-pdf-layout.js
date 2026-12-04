// Server-only branded A4 renderer. Existing accepted-contract archive renderer
// stays unchanged; this module changes presentation, never an archived record.
import {readFile} from "node:fs/promises";
import {deflateSync} from "node:zlib";
import {fontReader} from "./test-contract-pdf.js";
export const PDF_TEMPLATE_VERSION="warboost-documents-fr-2026-12-04-design-v1";
const palette={ink:"0.04 0.10 0.16",muted:"0.28 0.36 0.41",aqua:"0.10 0.52 0.49",line:"0.80 0.86 0.88"};
export function frenchDate(value,{time=true}={}){
 if(!value||!Number.isFinite(Date.parse(value)))return "Non renseignée dans l’archive";
 return new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",dateStyle:"long",...(time?{timeStyle:"short"}:{})})
  .format(new Date(value))+(time?" (heure de Paris)":"");
}
export async function brandedPdf({title,subtitle="",attachment,attachmentName="snapshot-original.json",digest="",footer="Rendu amélioré TEST — archive source inchangée"}){
 const font=await readFile(new URL("../server-assets/fonts/DejaVuSans.ttf",import.meta.url));
 const logo=await readFile(new URL("../assets/warboost-document-mark.jpg",import.meta.url));
 const f=fontReader(font),chars=new Map(),glyphs=[],widths=[],pages=[];
 let current;
 const width=(t,size=10)=>[...String(t)].reduce((a,ch)=>a+f.width(f.glyph(ch.codePointAt(0)))*size/1000,0);
 function encode(t){let s="";for(const ch of String(t)){
  if(!chars.has(ch)){
   const g=f.glyph(ch.codePointAt(0));if(!g)throw Object.assign(Error("DOCUMENT_GLYPH_UNSUPPORTED"),{status:409});
   const n=chars.size+1;chars.set(ch,n);glyphs[n]=g;widths[n]=f.width(g);
  }s+=chars.get(ch).toString(16).padStart(4,"0");
 }return s}
 function lines(t,size,maxWidth){
  const out=[];
  for(const paragraph of String(t).split("\n")){
   let line="";
   for(const token of paragraph.split(/(\s+)/u)){
    if(line&&width(line+token,size)>maxWidth){out.push(line);line=""}
    for(const ch of token){
     if(line&&width(line+ch,size)>maxWidth){out.push(line);line=""}
     line+=ch;
    }
   }out.push(line);
  }return out;
 }
 function text(t,x,y,{size=10,maxWidth=511,color="ink",leading=size*1.48}={}){
  const rows=lines(t,size,maxWidth);
  current.push(`BT /F1 ${size} Tf ${palette[color]||color} rg\n`+
   rows.map((v,i)=>`1 0 0 1 ${x} ${842-y-size-i*leading} Tm <${encode(v)}> Tj`).join("\n")+"\nET");
  return y+rows.length*leading;
 }
 function rect(x,y,w,h,color="line"){current.push(`${palette[color]||color} rg ${x} ${842-y-h} ${w} ${h} re f`)}
 function page(){
  current=[];pages.push(current);
  rect(0,0,595,94,"0.025 0.065 0.11");
  current.push("q 137 0 0 57 40 766 cm /Logo Do Q");
  text("DOCUMENT TEST",398,24,{size:12,maxWidth:160,color:"0.40 0.94 0.86"});
  text("Sandbox — aucune vente LIVE",355,45,{size:9,maxWidth:200,color:"0.85 0.93 0.96"});
 }
 page();
 let y=text(title,42,114,{size:23});
 if(subtitle)y=text(subtitle,42,y+5,{size:10,color:"muted"});
 y+=20;
 function flow(t,{size=10,color="ink",gap=9,heading=false}={}){
  if(heading&&y>680){page();y=116}
  const rows=lines(t,size,511),leading=size*1.48;
  for(const row of rows){
   if(y+leading>735){page();y=116}
   text(row,42,y,{size,color,maxWidth:511,leading});y+=leading;
  }y+=gap;return y;
 }
 const result={
  text,rect,width,flow,page,
  height(t,{size=10,maxWidth=511}={}){return lines(t,size,maxWidth).length*size*1.48},
  get y(){return y},set y(v){y=v},
  ensure(h){if(y+h>735){page();y=116}},
  async finish(){
   for(let i=0;i<pages.length;i++){
    current=pages[i];rect(42,757,511,1);
    text(footer,42,768,{size:7.5,maxWidth:440,color:"muted"});
    text(`${i+1} / ${pages.length}`,507,768,{size:8,maxWidth:46,color:"muted"});
    text("TEST — NON CONTRACTUEL · "+PDF_TEMPLATE_VERSION,42,786,{size:7,maxWidth:511,color:"muted"});
   }
   const objects=[null],add=b=>{objects.push(Buffer.isBuffer(b)?b:Buffer.from(b));return objects.length-1};
   const stream=(data,extra="")=>{const z=deflateSync(Buffer.from(data));return Buffer.concat([
    Buffer.from(`<< /Length ${z.length} /Filter /FlateDecode ${extra} >>\nstream\n`),z,Buffer.from("\nendstream")])};
   const catalog=add(""),pageTree=add(""),fontFile=add(stream(font,`/Length1 ${font.length}`));
   const desc=add(`<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox [-1021 -463 1793 1233] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 ${fontFile} 0 R >>`);
   const cm=Buffer.alloc((chars.size+1)*2);for(let i=1;i<=chars.size;i++)cm.writeUInt16BE(glyphs[i],i*2);
   const cidmap=add(stream(cm)),cidfont=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /CIDToGIDMap ${cidmap} 0 R /DW 1000 /W [1 [${widths.slice(1).join(" ")}]] >>`);
   const pairs=[...chars].map(([ch,n])=>{const b=Buffer.from(ch,"utf16le");b.swap16();return `<${n.toString(16).padStart(4,"0")}> <${b.toString("hex")}>`});
   let cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /WBUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n";
   for(let i=0;i<pairs.length;i+=100)cmap+=`${Math.min(100,pairs.length-i)} beginbfchar\n${pairs.slice(i,i+100).join("\n")}\nendbfchar\n`;
   cmap+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
   const unicode=add(stream(cmap)),type0=add(`<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts [${cidfont} 0 R] /ToUnicode ${unicode} 0 R >>`);
   const logoObject=add(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 435 /Height 182 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.length} >>\nstream\n`),logo,Buffer.from("\nendstream")]));
   const children=pages.map(p=>{const content=add(stream(p.join("\n")));return add(`<< /Type /Page /Parent ${pageTree} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${type0} 0 R >> /XObject << /Logo ${logoObject} 0 R >> >> /Contents ${content} 0 R >>`)});
   let embedded="";
   if(attachment!==undefined){
    if(!/^[a-z0-9.-]+$/.test(attachmentName))throw Error("DOCUMENT_ATTACHMENT_NAME_INVALID");
    const bytes=Buffer.from(attachment),file=add(stream(bytes,"/Type /EmbeddedFile"));
    const spec=add(`<< /Type /Filespec /F (${attachmentName}) /EF << /F ${file} 0 R >> >>`);
    embedded=` /Names << /EmbeddedFiles << /Names [(${attachmentName}) ${spec} 0 R] >> >>`;
   }
   const info=add(`<< /Title <FEFF${Buffer.from(title,"utf16le").swap16().toString("hex")}> /Subject (${PDF_TEMPLATE_VERSION}) /Keywords (${digest}) >>`);
   objects[catalog]=Buffer.from(`<< /Type /Catalog /Pages ${pageTree} 0 R /Lang (fr-FR)${embedded} >>`);
   objects[pageTree]=Buffer.from(`<< /Type /Pages /Count ${children.length} /Kids [${children.map(x=>`${x} 0 R`).join(" ")}] >>`);
   const chunks=[Buffer.from("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n","binary")],offsets=[0];let length=chunks[0].length;
   for(let i=1;i<objects.length;i++){offsets[i]=length;const b=Buffer.concat([Buffer.from(`${i} 0 obj\n`),objects[i],Buffer.from("\nendobj\n")]);chunks.push(b);length+=b.length}
   chunks.push(Buffer.from(`xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(n=>`${String(n).padStart(10,"0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${length}\n%%EOF\n`));
   return Buffer.concat(chunks);
  }
 };
 return result;
}
