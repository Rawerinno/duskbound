const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../game.js");
const fresh=D.RELICS.slice(-50);
const equip=(s,...ids)=>{s.relics=ids.map(id=>"relic-"+id);return s;};
const setup=(ids,cards=[],two=false)=>{
 const s=equip(D.createRun("vela",181,42),...ids);
 assert.ok(D.enter(s,"0-0"));const b=s.battle;
 if(two)b.enemies.push({...b.enemies[0],uid:"e1"});for(const e of b.enemies)Object.assign(e,{hp:1000,maxHp:1000,pattern:[["guard",1]],frenzy:null,rank:"battle"});
 b.energy=50;b.hand=cards.map((id,i)=>({id,uid:900+i}));b.draw=Array.from({length:20},(_,i)=>({id:"ward",uid:2000+i}));b.discard=[];
 return s;
};
test("exactly fifty new original relics, 25 distinct synergy families and 23 rare twists",()=>{
 assert.equal(D.RELICS.length,174);
 assert.equal(new Set(fresh.map(r=>r.id)).size,50);
 assert.equal(new Set(fresh.map(r=>r.kind)).size,25);
 assert.equal(fresh.filter(r=>r.rarity==="rare"&&r.text.trim().split(". ").length>1).length,23);
 assert.equal(fresh[0].id,"relic-razor-buckler");assert.equal(fresh.at(-1).id,"relic-champions-trophy");
});
test("first damaging card grants Guard, draw, Venom, Scorch and rare status/area bonuses once per turn",()=>{
 const s=setup(fresh.slice(0,8).map(r=>r.id.slice(6)),["pulse","cleave"],true),b=s.battle;
 const guard=b.block,energy=b.energy;
 assert.ok(D.play(s,900,"e0"));assert.equal(b.block,guard+8);assert.equal(b.energy,energy-D.CARDS.pulse.cost+1);assert.equal(b.hand.length,4);
 for(const e of b.enemies){assert.equal(e.poison,6);assert.equal(e.burn,6);assert.equal(e.weak,1);assert.equal(e.vulnerable,1);assert.equal(e.mark,2);}
 assert.ok(D.play(s,901,"e0"));assert.equal(b.block,guard+8);assert.equal(b.enemies[0].poison,6);
 assert.ok(D.endTurn(s));b.hand=[{id:"pulse",uid:33}];const next=b.block;assert.ok(D.play(s,33,"e0"));assert.equal(b.block,next+8);
});
test("Skill, Guard and hostile status relics independently proc on first matching card, including allies and multi-target bonuses",()=>{
 const s=setup(fresh.slice(8,22).map(r=>r.id.slice(6)),["bloom","bloom","ward","ward"],true),b=s.battle;s.allies=D.makeParty(["moth"]);const a=s.allies[0];s.hp-=10;a.hp-=8;
 const hp=s.hp,allyHp=a.hp,might=b.might,guard=b.block,aegis=b.aegis,energy=b.energy;
 assert.ok(D.play(s,900,"e0"));assert.equal(b.might,might+3);assert.equal(b.block,guard+8+8);assert.equal(b.aegis,aegis+1);assert.equal(b.energy,energy-2+1);assert.equal(a.block,2);assert.equal(b.hand.length,7);
 assert.ok(D.play(s,901,"e0"));assert.equal(b.might,might+3);assert.equal(b.block,guard+16);assert.equal(b.aegis,aegis+1);
 assert.ok(D.play(s,902,a.uid));assert.equal(b.might,might+6);assert.equal(s.hp,hp+3);assert.equal(a.hp,allyHp+2);assert.equal(a.aegis,1);assert.equal(a.might,1);assert.equal(b.hand.length,8);
 assert.ok(D.play(s,903,a.uid));assert.equal(s.hp,hp+3);assert.equal(a.aegis,1);
});
test("fourth and sixth card thresholds have distinct resource, party and survival bonuses",()=>{
 const s=setup(fresh.slice(22,30).map(r=>r.id.slice(6)),Array(7).fill("ward")),b=s.battle;s.hp-=20;s.allies=D.makeParty(["moth"]);const a=s.allies[0],hp=s.hp,guard=b.block,might=b.might;
 for(let i=0;i<3;i++)assert.ok(D.play(s,900+i,"hero"));
 assert.equal(b.energy,47);assert.equal(b.block,guard+18);assert.equal(b.aegis,0);
 assert.ok(D.play(s,903,"hero"));assert.equal(b.energy,49);assert.equal(b.block,guard+24+12);assert.equal(b.might,might+3);assert.equal(a.might,1);assert.equal(b.hand.length,4);assert.equal(b.aegis,1);
 assert.ok(D.play(s,904,"hero"));assert.ok(D.play(s,905,"hero"));assert.equal(b.aegis,4);assert.equal(s.hp,hp+4);assert.ok(D.play(s,906,"hero"));assert.equal(b.aegis,4);
});
test("turn two and five relics match energy capacity, with turn-transition Guard, Aegis, Renewal and draw",()=>{
 const s=setup(fresh.slice(30,40).map(r=>r.id.slice(6))),b=s.battle;
 const might=b.might,guard=b.block;assert.ok(D.endTurn(s));assert.equal(b.turn,2);assert.equal(b.energy,6);assert.equal(D.energyCapacity(s),6);assert.equal(b.might,might+5);assert.equal(b.block,4);assert.equal(b.aegis,3);assert.equal(b.regen,2);assert.equal(b.hand.length,8);
 assert.ok(D.endTurn(s));assert.equal(b.turn,3);assert.equal(b.energy,3);assert.equal(b.regen,1);assert.equal(b.might,might+5);assert.ok(D.endTurn(s));assert.ok(D.endTurn(s));assert.equal(b.turn,5);assert.equal(b.energy,5);assert.equal(D.energyCapacity(s),5);assert.equal(b.might,might+11);
});
test("potions grant independent relic benefits and one-time slot consumption",()=>{
 const s=setup(fresh.slice(40,46).map(r=>r.id.slice(6))),b=s.battle;s.potions[0]="aether";s.hp-=10;s.allies=D.makeParty(["moth"]);
 const hp=s.hp,energy=b.energy,might=b.might;assert.ok(D.usePotion(s,0,"hero"));assert.equal(s.hp,hp+2);assert.equal(b.energy,energy+2);assert.equal(b.might,might+3);assert.equal(b.aegis,3);assert.equal(b.hand.length,4);assert.equal(b.enemies[0].burn,1);assert.equal(s.allies[0].block,3);assert.equal(D.usePotion(s,0,"hero"),false);
});
test("clutch victory recovery and elite bounty trigger only under advertised conditions",()=>{
 const s=setup(fresh.slice(46).map(r=>r.id.slice(6)),["cleave"]),b=s.battle;s.room.type="elite";s.hp=Math.floor(s.maxHp/2);s.allies=D.makeParty(["moth"]);const a=s.allies[0];a.hp-=10;
 const hp=s.hp,allyHp=a.hp;b.enemies[0].hp=1;
 // Prevent unrelated immediate acquisition HP/coin bonuses from this elite's free relic.
 s.relics.push(...D.RELICS.filter(r=>["gainGold","maxHP"].includes(r.kind)).map(r=>r.id));
 assert.ok(D.play(s,900,"e0"));assert.equal(s.reward.gold,50+48);assert.equal(s.hp,hp+9+4+(D.hero(s).bonus.victoryHeal||0));assert.equal(a.hp,allyHp+4);
 const normal=setup(fresh.slice(46).map(r=>r.id.slice(6)),["cleave"]);normal.battle.enemies[0].hp=1;assert.ok(D.play(normal,900,"e0"));assert.equal(normal.reward.gold,normal.room.type==="battle"?28:120);assert.equal(normal.hp,normal.maxHp);
});
test("Relic Rush grants a single seeded starter without altering the map stream and boosts ordinary relic drops",()=>{
 const a=D.createRun("vela",21,31),b=D.createRun("vela",21,32);const world=a.rng;
 assert.equal(D.enableRelicRush(a),a);D.enableRelicRush(b);assert.equal(a.relicRush,true);assert.equal(a.relics.length,1);assert.deepEqual(a.relics,b.relics);assert.equal(a.rng,world);assert.ok(fresh.some(r=>r.id===a.relics[0]));D.enableRelicRush(a);assert.equal(a.relics.length,1);
 let basicDrops=0,rushDrops=0;
 for(let i=0;i<120;i++){
  for(const rush of [false,true]){
   const s=D.createRun("vela",i,42);if(rush)D.enableRelicRush(s);assert.ok(D.enter(s,"0-0"));if(s.room.type!=="battle")continue;
   s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:900}];assert.ok(D.play(s,900,"e0"));if(s.reward.relic){if(rush)rushDrops++;else basicDrops++;}
  }
 }
 assert.ok(rushDrops>basicDrops+8,[basicDrops,rushDrops]);
 const started=D.createRun("vela",18,2);D.enter(started,"0-0");D.enableRelicRush(started);assert.equal(started.relicRush,undefined);
});
