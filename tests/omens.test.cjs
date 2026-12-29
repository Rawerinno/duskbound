const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
function atEvent(id,choice=0){
 const s=D.createRun("vela",48,42);s.phase=D.LOOMS.some(x=>x.id===id)?"loom":"event";s.event=id;s.room={type:s.phase};s.gold=100;s.hp=40;
 assert.ok(D.chooseEvent(s,choice));return s;
}
test("every event has immediate real consequences; no option queues battle effects",()=>{
 assert.equal(D.EVENTS.length,50);
 for(const event of [...D.EVENTS,...D.LOOMS])for(const [i,c] of event.choices.entries()){
  const s=D.createRun("vela",32,7);s.phase=D.LOOMS.includes(event)?"loom":"event";s.event=event.id;s.room={type:s.phase};s.hp=40;s.gold=100;
  assert.ok(c.detail.length>0);assert.ok(!JSON.stringify(c.effects).includes('"omen"'));assert.ok(D.canChoose(s,i),event.id+" "+i);
  assert.ok(D.chooseEvent(s,i));assert.ok(!s.omens?.length);assert.ok(s.eventResult.changes.length>0);assert.equal(s.phase,"map");assert.ok(s.deck.length>=8);
 }
});
test("legacy pending battle pacts are retired without changing the saved deck or health",()=>{
 const s=D.createRun("vela",42,7);s.version="0.11.0";s.omens=[{id:"glass-blood",remaining:3}];const deck=structuredClone(s.deck),hp=s.hp;D.migrateSave(s);assert.equal(s.omens,undefined);assert.deepEqual(s.deck,deck);assert.equal(s.hp,hp);
 s.demonRng=1234;s.map[0][0].type="battle";assert.ok(D.enter(s,"0-0"));assert.ok(!s.battle.omenNames);assert.equal(s.battle.might,0);assert.ok(s.battle.enemies.every(e=>e.aegis===0));
});
test("new events trade, transform, copy and burden the permanent deck",()=>{
 const a=atEvent("waxlibrary",0);assert.equal(a.deck.length,13);assert.equal(a.eventResult.items.length,3);assert.ok(a.eventResult.items.every(c=>c.kind==="card"&&D.CARDS[c.card.id].rarity==="uncommon"&&c.card.up));
 const b=atEvent("waxlibrary",1);assert.equal(b.deck.length,14);assert.ok(b.deck.some(c=>c.id==="blackseal"));assert.equal(b.eventResult.items.filter(c=>c.kind==="card"&&c.card.up).length,2);
 const c=atEvent("masktailor",1);assert.equal(c.deck.length,17);assert.ok(c.deck.some(x=>x.id==="clingecho"));assert.equal(new Set(c.deck.map(x=>x.uid)).size,c.deck.length);
 const d=atEvent("glasswhale",0);assert.equal(d.relics.length,2);assert.equal(d.deck.filter(c=>c.id==="blackseal").length,2);
});
test("elite relic is immediately secured, and survives skipping the card and migration",()=>{
 for(let seed=1;seed<20;seed++){
  const s=D.createRun("vela",seed,1);s.demonRng=1234;s.map[0][0].type="elite";assert.ok(D.enter(s,"0-0"));s.battle.enemies[0].hp=1;s.battle.enemies[0].block=0;s.battle.hand=[{id:"cleave",uid:999}];assert.ok(D.play(s,999,"e0"));
  const id=s.reward.relic;assert.ok(id&&s.reward.relicClaimed&&s.relics.includes(id));assert.equal(s.eventResult.items[0].id,id);const n=s.relics.length;
  assert.ok(D.migrateSave(s));assert.ok(D.reward(s));assert.equal(s.relics.length,n);assert.ok(s.relics.includes(id));
 }
});

test("Every event has a persistent exact receipt; a temper-only choice names modified cards",()=>{
 const s=atEvent("garden",0);assert.equal(s.eventResult.items.length,0);assert.equal(s.eventResult.modified.length,2);
 for(const d of s.eventResult.details.filter(d=>d.label==="Card modified")){assert.match(d.after,/ \+$/);assert.match(d.description,/→/);}
 const restored=D.migrateSave(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored.eventResult,s.eventResult);
 const shop=D.createRun("vela",20);shop.phase="shop";shop.gold=200;shop.shop=["cleave"];assert.ok(D.buy(shop,"cleave"));assert.deepEqual(shop.eventResult.details.find(d=>d.label==="Embers"),{label:"Embers",before:"200",after:"155"});assert.equal(shop.eventResult.items[0].card.id,"cleave");
});
