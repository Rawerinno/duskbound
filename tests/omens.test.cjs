const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
function atEvent(id,choice=0){
 const s=D.createRun("vela",48,42);s.phase=D.LOOMS.some(x=>x.id===id)?"loom":"event";s.event=id;s.room={type:s.phase};s.gold=100;s.hp=40;
 assert.ok(D.chooseEvent(s,choice));return s;
}
function battle(s){
 s.phase="map";s.floor=0;s.path=[];s.room=null;s.event=null;s.map[0][0].type="battle";s.demonRng=1234;s.encounterBags={"citadel-lead":["thorn"]};
 assert.ok(D.enter(s,"0-0"));return s.battle;
}
test("every ordinary event requires a consequential choice, even with no health or currency to spare",()=>{
 assert.equal(D.EVENTS.length,40);assert.equal(D.OMENS.length,15);
 for(const event of D.EVENTS){
  const s=D.createRun("vela",32,7);s.phase="event";s.event=event.id;s.room={type:"event"};s.hp=1;s.gold=0;s.deck=s.deck.slice(0,8);
  assert.ok(event.choices.some((_,i)=>D.canChoose(s,i)),event.id);
  for(const [i,c] of event.choices.entries()){
   assert.ok(c.detail.length>0);assert.ok(c.effects.omen||(c.effects.win?.omen&&c.effects.lose?.omen),event.id+" "+i);
   if(!D.canChoose(s,i))continue;
   const a=structuredClone(s);assert.ok(D.chooseEvent(a,i));assert.ok(a.omens.length>0);assert.equal(a.phase,"map");assert.ok(a.deck.length>=8);assert.ok(a.hp>0);
  }
 }
});
test("Garden pact opens with actual Might and enemy Aegis, expires after three entered battles",()=>{
 const s=atEvent("garden");assert.equal(s.hp,40);assert.equal(s.deck.filter(c=>c.up).length,2);assert.deepEqual(s.omens,[{id:"glass-blood",remaining:3}]);
 for(let i=0;i<3;i++){const b=battle(s);assert.equal(b.might,4);assert.ok(b.enemies.every(e=>e.aegis===1));assert.deepEqual(b.omenNames,["glass-blood"]);assert.equal(s.omens[0]?.remaining??0,2-i);}
 const b=battle(s);assert.equal(b.might,0);assert.ok(b.enemies.every(e=>e.aegis===0));assert.deepEqual(b.omenNames,[]);
});
test("Omens alter the real hand, energy, enemy statuses, minion encounters and temporary cards",()=>{
 let s=D.createRun("vela",42,7);s.omens=[{id:"hollow-hand",remaining:2}];let b=battle(s);assert.equal(b.energy,4);assert.equal(D.energyCapacity(s),4);assert.equal(b.hand.length,3);b.enemies[0].pattern=[["guard",1]];D.endTurn(s);assert.equal(b.hand.length,3);assert.equal(b.energy,4);
 s=D.createRun("vela",42,7);s.omens=[{id:"worm-crown",remaining:1},{id:"ash-fever",remaining:1}];b=battle(s);assert.equal(b.enemies.length,2);assert.equal(b.enemies[1].rank,"minion");assert.equal(b.might,2);assert.equal(b.energy,5);assert.equal(b.chill,5);assert.ok(b.enemies.every(e=>e.burn===8));
 s=D.createRun("vela",42,7);s.omens=[{id:"star-thief",remaining:2},{id:"broken-clock",remaining:2}];const deck=structuredClone(s.deck);b=battle(s);assert.equal(b.hand.filter(c=>c.temporary).length,2);assert.deepEqual(s.deck,deck);assert.equal(b.energy,6);b.enemies[0].pattern=[["guard",1]];D.endTurn(s);assert.equal(b.energy,2);
});
test("deck transformation, duplication, potion exchange and pact persistence are real",()=>{
 const s=atEvent("smith",0);assert.equal(s.deck.length,13);assert.equal(s.eventResult.items.length,3);assert.ok(s.eventResult.items.every(c=>c.kind==="card"&&D.CARDS[c.card.id].rarity==="uncommon"));
 const clone=atEvent("smith",2);assert.equal(clone.deck.length,15);assert.equal(clone.eventResult.items.length,2);assert.equal(new Set(clone.deck.map(c=>c.uid)).size,15);
 const pot=atEvent("storm",1);assert.equal(pot.potions.filter(Boolean).length,2);
 const b=battle(clone);const saved=structuredClone(clone),m=D.migrateSave(saved);assert.deepEqual(m.omens,clone.omens);assert.deepEqual(m.battle.omenNames,b.omenNames);
});
