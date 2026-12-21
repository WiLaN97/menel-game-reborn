const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),Z=require("./premium82.cjs"),X=require("./expansion-55.cjs");
test("premium catalogue identifiers are unique and prices valid",()=>{
 assert.equal(Z.furniture.length,5);assert.equal(Z.personal.length,10);
 const all=[...Z.furniture,...Z.personal,...Z.gang,...Z.service];assert.equal(new Set(all.map(x=>x.id)).size,all.length);
 for(const x of all)assert(Number.isSafeInteger(x.zkPrice||x.price)&&(x.zkPrice||x.price)>0);
});
test("owned equipment grants only one item per slot, including new bonus types",()=>{
 const p={personal_owned55:["zk-ring","zk-chain","zk-watch","zk-thermos"],personal_equipped55:{jewelry:"zk-chain",watch:"zk-watch",accessory:"zk-thermos",bag:"zk-pack"}};
 assert.equal(X.equipmentBonus(p).donation,20);assert.equal(X.equipmentBonus(p).study,5);assert.equal(X.equipmentBonus(p).regen,10);assert.equal(X.equipmentBonus(p).collection,0);
 p.personal_equipped55.jewelry="zk-ring";assert.equal(X.equipmentBonus(p).donation,10);
});
test("gang costs increase and cap at ten; capacities are server-defined",()=>{
 const g={level:2,premium82_levels:{base:3,vault:2,warehouse:1,attack:10}};
 assert.equal(Z.gangCapacity(g),27);assert.equal(Z.treasuryCap(g),65000000);
 assert.equal(Z.gangPrice(g,Z.gang.find(x=>x.id==="base")),489);
 assert.equal(Z.gangPrice(g,Z.gang.find(x=>x.id==="attack")),null);
});
test("speed quote rejects expired, arbitrary and wasteful purchases; finish prices scale",()=>{
 assert.equal(Z.speedQuote(0,"finish"),null);assert.equal(Z.speedQuote(1e8,17),null);
 assert.equal(Z.speedQuote(1000,15),null);assert.deepEqual(Z.speedQuote(3600000,15),{price:2,ms:900000});
 assert.equal(Z.finishPrice(86400000),100);assert.equal(Z.finishPrice(1),1);
});
test("every catalogue entry has real existing local fallback or credited Commons image",()=>{
 for(const item of [...Z.furniture,...Z.personal,...Z.gang,...Z.service]){
 const img=item.image||item.photo;
 assert(img);
 assert(img.startsWith("https://upload.wikimedia.org/")?fs.existsSync("public"+item.fallback):fs.existsSync("public"+img),item.id);
 }
 assert(Z.capPhoto.startsWith("https://upload.wikimedia.org/"));assert(fs.existsSync("public/premium82-photo-credits.html"));
});
test("routes require auth and transaction and reject premium items in ordinary cash shops",()=>{
 const src=fs.readFileSync("server.js","utf8");
 assert(src.includes('app.post("/api/premium82/use",auth,(req,res)=>withPlayer'));
 assert(src.includes("premium81_balance >= $1"));assert(src.includes("g.role!==\"leader\"")||src.includes('requireGang48(c,p,action!=="contribute")'));
 assert(src.includes("t.endsAt!==b.endsAt"));assert(src.includes("if(item.zkPrice)throw new GameError"));assert(src.includes("item.zkPrice||owned.includes(item.id)"));
});
test("premium 83 upgrade limits expire safely and inventory retains old counts",()=>{
 const future=new Date(Date.now()+86400000),past=new Date(0);
 assert.equal(Z.queueLimit({premium83_study_until:future}),2);
 assert.equal(Z.queueLimit({premium83_study_until:past}),1);
 assert.equal(Z.petLimit({premium83_pet_until:future}),2);
 assert.equal(Z.petLimit({}),1);
 assert.equal(Z.inventoryCapacity({}),500);
 assert.equal(Z.inventoryCapacity({premium83_inventory_level:2}),700);
 assert.equal(Z.inventoryCapacity({premium83_inventory_level:100}),2500);
 assert.equal(Z.inventoryUsed({collectibles:{a:600,b:2}}),602);
});
test("test grant only targets the existing verified owner and records credit atomically",async()=>{
 const sql=[];await Z.migrate({query:async text=>{sql.push(text);return {rowCount:0,rows:[]}}});
 assert.match(sql[1],/JOIN admin_owner65/);assert.match(sql[1],/p.login_name='wilan'/);
 assert.match(sql[1],/10000/);assert.match(sql[1],/ON CONFLICT\(grant_key\) DO NOTHING/);
 assert.match(sql[1],/premium81_balance=p.premium81_balance\+c.amount/);assert.match(sql[1],/INSERT INTO premium82_ledger/);
});
