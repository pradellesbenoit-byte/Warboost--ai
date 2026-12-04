// Reproducible crop of the EXISTING crowned WarBoost wordmark. No invented logo.
// Do not use private uploads. Source remains the tracked, approved loading art.
import sharp from "sharp";
const source="assets/warboost-loading-scene.webp",m=await sharp(source).metadata();
await sharp(source).extract({left:Math.round(72*m.width/576),top:Math.round(116*m.height/1024),
 width:Math.round(435*m.width/576),height:Math.round(182*m.height/1024)})
 .resize(435,182).removeAlpha().jpeg({quality:94,chromaSubsampling:"4:4:4"}).toFile("assets/warboost-document-mark.jpg");
