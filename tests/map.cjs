const assert=require("node:assert/strict");const m=require("../public/map-data");
function inside([x,y],p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
assert.equal(m.width,606);assert.equal(m.height,606);assert.equal(m.areas.length,14);
assert.equal(new Set(m.areas.map(a=>a.id)).size,14);
for(const a of m.areas){assert(a.points.length>=3);assert(a.points.every(([x,y])=>x>=0&&x<=606&&y>=0&&y<=606));assert(inside(a.center,a.points),a.id)}
assert(m.areas.find(a=>a.id==="stolczyn"));
console.log("PASS: all 14 playable district hotspots, centers inside, image bounds correct");
