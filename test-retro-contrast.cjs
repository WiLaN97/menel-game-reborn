const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs");
const css=fs.readFileSync("public/style.css","utf8");
const pass=css.split("/* 0.44.1 — contrast pass")[1];
const luminance=hex=>{const [r,g,b]=hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test("scrap quote cards use legible dark surfaces and highlighted current district",()=>{
 for(const sel of ["#game .remote-price-grid>div","#game .remote-price-grid>div:nth-child(even)","#game .remote-price-grid>div.current-price","#game .remote-price-grid>div b"]){assert(pass.includes(sel+"{"),sel)}
 for(const bg of ["#303030","#404040","#494239"])for(const fg of ["#f0f0f0","#bde2a5"])assert(ratio(fg,bg)>=4.5,[fg,bg].join(" "));
});
test("shared retro colors meet normal-text contrast target",()=>{
 for(const [fg,bg] of [["#d1d1d1","#393939"],["#f7f7f7","#555555"],["#211d17","#bca786"],["#b5b5b5","#383838"],["#f0f0f0","#252525"],["#cecece","#414141"],["#ffb5a5","#303030"],["#f0d7a4","#393939"]])assert(ratio(fg,bg)>=4.5,[fg,bg].join(" "));
 for(const sel of [".scrap-sale-popup",".shop-item",".mail-list",".skill-training",".inventory-item",".city-district-entry",".career-grid article.current-spot",".gang-dashboard",".fight-overview>div",".hygiene-overview small"])assert(pass.includes(sel),sel);
});
