const assert=require("node:assert/strict");const m=require("../public/map-data");
assert.equal(m.names.length,37);
assert.equal(m.key("Golęcino – Gocław"),m.key("Golęcino-Gocław"));
const raw={osm3s:{timestamp_osm_base:"2026-12-19T00:00:00Z"},elements:m.names.map((name,i)=>({type:"relation",id:i+1,tags:{name},members:[{type:"way",role:"outer",geometry:[{lon:14+i/100,lat:53},{lon:14.005+i/100,lat:53},{lon:14.005+i/100,lat:53.005}]},{type:"way",role:"outer",geometry:[{lon:14+i/100,lat:53},{lon:14+i/100,lat:53.005},{lon:14.005+i/100,lat:53.005}]}]}))};
const parsed=m.parse(raw);assert.equal(parsed.features.length,37);for(const d of parsed.features){assert.equal(d.outer.length,1);assert.deepEqual(d.outer[0][0],d.outer[0].at(-1))}
assert.throws(()=>m.parse({elements:[]}));
console.log("PASS: names, relation-way merging, 37 closed test polygons, empty source rejected");
