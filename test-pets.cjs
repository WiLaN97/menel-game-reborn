const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PETS}=require('./pets.cjs');
test('30 pets in approved order, exact prices and combat and donation stats',()=>{
 assert.equal(PETS.length,30);
 assert.equal(new Set(PETS.map(x=>x.id)).size,30);
 assert.deepEqual(PETS.map(x=>x.priceCents),[1,100,150,380,500,750,1500,2250,7500,8500,8800,9500,10000,20000,22000,30000,60000,100000,147000,200000,250000,300000,350000,480000,500000,600000,700000,2500000,6900000,15000000]);
 assert.deepEqual(PETS.map(x=>[x.attack,x.defense,x.donationBonus]),[[0,0,0],[1,1,1],[2,3,7],[5,4,12],[7,5,16],[8,3,1],[10,5,0],[13,10,17],[18,15,19],[25,20,32],[27,25,22],[44,38,10],[36,40,21],[28,29,62],[43,37,253],[39,41,38],[55,45,43],[65,59,1],[59,40,56],[32,28,133],[62,69,80],[71,82,98],[74,89,34],[95,75,30],[136,46,69],[52,43,230],[100,95,39],[110,101,42],[138,87,64],[138,87,67]]);
 assert(PETS.every(p=>p.minXP===0&&p.description));
});
test('existing pet IDs remain recognized',()=>{
 for(const id of ['roach','goldfish','mouse','hamster','budgie','pigeon','rat','rabbit','ferret','cat','falcon','snake','goat','dog','eagle','crocodile'])assert(PETS.some(x=>x.id===id));
});
