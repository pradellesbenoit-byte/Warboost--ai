// Server-only PDF 1.7, embedded TrueType font and explicit Unicode mapping.
// No browser print dialog, remote font, transliteration or replacement text.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {deflateSync} from "node:zlib";
import {billingError} from "./billing-store.js";

const fail=()=>{throw billingError("TEST_PDF_DOCUMENT_INVALID","Document PDF TEST non vérifiable.",409)};
const hex=n=>n.toString(16).padStart(4,"0");
export function fontReader(b){
  const tables={};
  for(let i=0;i<b.readUInt16BE(4);i++){
    const p=12+i*16;tables[b.toString("ascii",p,p+4)]=b.readUInt32BE(p+8);
  }
  const head=tables.head,hhea=tables.hhea,hmtx=tables.hmtx,cmap=tables.cmap;
  const units=b.readUInt16BE(head+18),metrics=b.readUInt16BE(hhea+34);
  let map;
  for(let i=0;i<b.readUInt16BE(cmap+2);i++){
    const p=cmap+4+i*8,offset=cmap+b.readUInt32BE(p+4);
    if(b.readUInt16BE(offset)===12){map={offset,format:12};break}
    if(b.readUInt16BE(offset)===4)map={offset,format:4};
  }
  if(!map)fail();
  function glyph(code){
    const p=map.offset;
    if(map.format===12){
      let lo=0,hi=b.readUInt32BE(p+12)-1;
      while(lo<=hi){
        const m=(lo+hi)>>1,q=p+16+12*m,start=b.readUInt32BE(q),end=b.readUInt32BE(q+4);
        if(code<start)hi=m-1;else if(code>end)lo=m+1;
        else return b.readUInt32BE(q+8)+code-start;
      }
    }else{
      const n=b.readUInt16BE(p+6)/2,end=p+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;
      for(let i=0;i<n;i++){
        if(code>b.readUInt16BE(end+2*i))continue;
        if(code<b.readUInt16BE(start+2*i))return 0;
        const d=b.readInt16BE(delta+2*i),r=b.readUInt16BE(range+2*i);
        if(!r)return (code+d)&65535;
        const g=b.readUInt16BE(range+2*i+r+2*(code-b.readUInt16BE(start+2*i)));
        return g?(g+d)&65535:0;
      }
    }
    return 0;
  }
  return {glyph,width:g=>Math.round(b.readUInt16BE(hmtx+4*Math.min(g,metrics-1))*1000/units)};
}
export async function acceptedContractPdf(document,{heading="NON CONTRACTUEL / TEST\nWarBoost — document accepté"}={}){
  const c=document?.contract;
  if(typeof c?.terms_content!=="string"||c.terms_content.length<100||c.terms_content.length>200000||
    createHash("sha256").update(c.terms_content,"utf8").digest("hex")!==c.terms_sha256||
    typeof c.terms_version!=="string"||typeof c.locale!=="string"||
    !Number.isFinite(Date.parse(c.accepted_at)))fail();
  // Only the immutable French synthetic protocol is currently approved. Do not
  // pretend that one font provides shaping or glyph coverage for all 23 locales.
  if(c.locale!=="fr")throw billingError("TEST_PDF_LOCALE_NOT_APPROVED","PDF non approuvé pour cette langue.",409);
  const font=await readFile(new URL("../server-assets/fonts/DejaVuSans.ttf",import.meta.url));
  const f=fontReader(font),chars=new Map(),widths=[],glyphs=[];
  function encode(text){
    let result="";
    for(const ch of text){
      if(!chars.has(ch)){
        const g=f.glyph(ch.codePointAt(0));
        if(!g)throw billingError("TEST_PDF_GLYPH_UNSUPPORTED","Le document contient un caractère non pris en charge.",409);
        const cid=chars.size+1;chars.set(ch,cid);glyphs[cid]=g;widths[cid]=f.width(g);
      }
      result+=hex(chars.get(ch));
    }
    return result;
  }
  const lines=[];
  function wrap(text){
    for(const paragraph of text.split("\n")){
      if(!paragraph){lines.push("");continue}
      let line="",w=0;
      // Retain every original character; wrapping only adds visual line breaks.
      for(const token of paragraph.split(/(\s+)/u)){
        const tokenWidth=[...token].reduce((sum,ch)=>sum+f.width(f.glyph(ch.codePointAt(0)))*10/1000,0);
        if(w+tokenWidth>491&&line){lines.push(line);line="";w=0}
        for(const ch of token){
          const next=f.width(f.glyph(ch.codePointAt(0)))*10/1000;
          if(w+next>491&&line){lines.push(line);line="";w=0}
          line+=ch;w+=next;
        }
      }
      lines.push(line);
    }
  }
  wrap(heading+"\n"+
    `Version : ${c.terms_version}\nLangue : ${c.locale}\nAccepté : ${c.accepted_at}\n`+
    "Copie fidèle du texte accepté. Les capacités décrites sont celles du texte original.\n\n");
  wrap(c.terms_content);
  const pageStreams=[];
  for(let i=0;i<lines.length;i+=45){
    pageStreams.push("BT /F1 10 Tf 14 TL 52 790 Td\n"+
      lines.slice(i,i+45).map((line,j)=>(j?"T*\n":"")+`<${encode(line)}> Tj`).join("\n")+"\nET");
  }
  const objects=[null],add=body=>{objects.push(Buffer.isBuffer(body)?body:Buffer.from(body));return objects.length-1};
  const stream=(data,extra="")=>{
    const z=deflateSync(Buffer.from(data));
    return Buffer.concat([Buffer.from(`<< /Length ${z.length} /Filter /FlateDecode ${extra} >>\nstream\n`),z,Buffer.from("\nendstream")]);
  };
  const catalog=add(""),pages=add("");
  const file=add(stream(font,`/Length1 ${font.length}`));
  const descriptor=add(`<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox [-1021 -463 1793 1233] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 ${file} 0 R >>`);
  const cidmap=Buffer.alloc((chars.size+1)*2);
  for(let i=1;i<=chars.size;i++)cidmap.writeUInt16BE(glyphs[i],i*2);
  const mapping=add(stream(cidmap));
  const cidfont=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /CIDToGIDMap ${mapping} 0 R /DW 1000 /W [1 [${widths.slice(1).join(" ")}]] >>`);
  const pairs=[...chars].map(([ch,cid])=>{
    const utf16=Buffer.from(ch,"utf16le");utf16.swap16();
    return `<${hex(cid)}> <${utf16.toString("hex")}>`;
  });
  let cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /WarBoostUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n";
  for(let i=0;i<pairs.length;i+=100)cmap+=`${Math.min(100,pairs.length-i)} beginbfchar\n${pairs.slice(i,i+100).join("\n")}\nendbfchar\n`;
  cmap+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
  const unicode=add(stream(cmap));
  const type0=add(`<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts [${cidfont} 0 R] /ToUnicode ${unicode} 0 R >>`);
  const children=pageStreams.map(s=>{
    const content=add(stream(s));
    return add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${type0} 0 R >> >> /Contents ${content} 0 R >>`);
  });
  objects[catalog]=Buffer.from(`<< /Type /Catalog /Pages ${pages} 0 R /Lang (fr) >>`);
  objects[pages]=Buffer.from(`<< /Type /Pages /Count ${children.length} /Kids [${children.map(id=>`${id} 0 R`).join(" ")}] >>`);
  const chunks=[Buffer.from("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n","binary")],offsets=[0];let length=chunks[0].length;
  for(let i=1;i<objects.length;i++){
    offsets[i]=length;
    const data=Buffer.concat([Buffer.from(`${i} 0 obj\n`),objects[i],Buffer.from("\nendobj\n")]);
    chunks.push(data);length+=data.length;
  }
  chunks.push(Buffer.from(`xref\n0 ${objects.length}\n0000000000 65535 f \n`+
    offsets.slice(1).map(n=>`${String(n).padStart(10,"0")} 00000 n \n`).join("")+
    `trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${length}\n%%EOF\n`));
  return Buffer.concat(chunks);
}
