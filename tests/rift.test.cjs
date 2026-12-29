const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
function forced(type="battle",act=0,floor=0){
 const s=D.createRun("vela",44,42);s.act=act;s.floor=floor;if(floor)s.path=[s.map[floor-1].find(n=>n.next.includes(s.map[floor][0].id)).id];
 const node=s.map[floor][0];node.type=type;s.demonRng=1972;assert.ok(D.enter(s,node.id));return s;
}
test("a 3% independent seeded rift roll replaces any non-Regent room without modifying map topology",()=>{
 assert.equal(D.DEMON_CHANCE,.03);for(const t of Object.keys(D.TYPES).filter(t=>!["boss","demon"].includes(t))){const s=forced(t);assert.equal(s.room.type,"demon");assert.equal(s.room.originalType,t);assert.equal(s.map[0][0].type,t);assert.equal(s.map[0][0].demon,true);assert.equal(s.phase,"battle");assert.equal(s.battle.enemies[0].id,D.DEMON.id);}
 const boss=forced("boss",0,15);assert.equal(boss.room.type,"boss");assert.equal(boss.demonRng,1972);assert.equal(boss.battle.enemies[0].rank,"boss");
 let sampled=0;for(let i=0;i<5000;i++){const s=D.createRun("vela",i,42);D.enter(s,"0-0");if(s.room.type==="demon")sampled++;}assert.ok(sampled/5000>=.02&&sampled/5000<=.04,"Observed rate "+sampled/5000);
 const a=D.createRun("vela","rift-seed",42),b=D.createRun("vela","rift-seed",42);D.enter(a,"0-0");D.enter(b,"0-0");assert.deepEqual(a,b);
});
test("Vharak scales through the five acts, has two phases and resists instant execution",()=>{
 const a=forced(),b=forced("battle",4,10),e=a.battle.enemies[0];assert.ok(b.battle.enemies[0].maxHp>2*e.maxHp);
 assert.equal(D.intent(e)[0],"charge");assert.ok(!D.enraged(e));e.hp=Math.floor(e.maxHp/2);assert.ok(D.enraged(e));assert.equal(D.intent(e)[0],"aegis");
 e.hp=20;e.maxHp=100;a.battle.hand=[{id:"slowknife",uid:987}];assert.ok(D.play(a,987,"e0"));assert.equal(e.hp,15);assert.equal(a.phase,"battle");
 const stored=JSON.parse(JSON.stringify(a));assert.deepEqual(D.migrateSave(stored).battle,a.battle);
});
test("demon reward gives actual healing, guaranteed potion, rare relic and upgraded rare card once",()=>{
 const s=forced("shop",2);s.hp=20;const startGold=s.gold,b=s.battle,e=b.enemies[0];e.hp=1;b.hand=[{id:"cleave",uid:99}];assert.ok(D.play(s,99,"e0"));assert.equal(s.phase,"reward");assert.ok(s.reward.demon&&s.reward.upgraded);assert.equal(s.demonVictories,1);assert.ok(s.gold>=startGold+120);assert.equal(s.hp,20+Math.ceil(s.maxHp*.18));
 assert.ok(s.reward.cards.every(id=>D.CARDS[id].rarity==="rare"&&(!D.CARDS[id].hero||D.CARDS[id].hero==="vela")));assert.equal(s.reward.cards.length,3);assert.ok(s.reward.potion&&s.reward.potion.claimed);assert.equal(D.RELICS.find(r=>r.id===s.reward.relic).rarity,"rare");
 const card=s.reward.cards[0],relic=s.reward.relic;assert.ok(D.reward(s,card));assert.equal(s.deck.at(-1).id,card);assert.equal(s.deck.at(-1).up,true);assert.ok(s.relics.includes(relic));assert.equal(s.floor,1);assert.equal(s.phase,"map");assert.equal(D.reward(s,card),false);assert.equal(s.map[0][0].demon,true);
});
test("combat trace provides live HP and Guard snapshots for partial blocks, Aegis and real damage",()=>{
 const s=forced(),b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.block=3;b.hand=[{id:"cleave",uid:99}];assert.ok(D.play(s,99,"e0"));let f=b.fx.find(x=>x.kind==="strike");assert.equal(f.amount,4);assert.equal(f.blocked,3);assert.deepEqual(f.vitals,{hp:96,max:100,guard:0});
 e.aegis=1;b.hand=[{id:"cleave",uid:100}];assert.ok(D.play(s,100,"e0"));f=b.fx.find(x=>x.kind==="strike");assert.equal(f.amount,0);assert.equal(f.negated,true);assert.equal(f.vitals.hp,96);
 const old=D.createRun("vela",42,42);old.version="0.8.0";delete old.demonRng;delete old.demonVictories;assert.equal(D.migrateSave(old).version,D.VERSION);assert.equal(typeof old.demonRng,"number");assert.equal(old.demonVictories,0);
});
