const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
function battle(move,id="waxknight"){
 const s=D.createRun("vela",32,42);s.demonRng=1234;s.encounterBags={"citadel-lead":[id]};D.enter(s,"0-0");
 const b=s.battle,e=b.enemies[0];b.block=0;b.hand=[];e.pattern=[move];e.step=0;return {s,b,e};
}
test("18 new enemies have unique artwork and each realm gains three distinct enemies",()=>{
 const additions=D.ALL_ENEMIES.filter(e=>e.art>=51&&e.art<=68);assert.equal(additions.length,18);
 assert.equal(new Set(additions.map(e=>e.art)).size,18);
 for(const a of D.ACTS){assert.equal(a.normal.filter(e=>e.art>=51&&e.art<=68).length,2);assert.equal(a.elites.filter(e=>e.art>=51&&e.art<=68).length,1);}
 assert.ok(D.ALL_ENEMIES.filter(e=>e.rank!=="minion"&&e.art<44).every(e=>e.patterns.length>=4));
});
test("Flurry and Rend hit independently; one Aegis prevents only one hit",()=>{
 for(const [kind,hits] of [["flurry",2],["rend",3]]){const {s,b,e}=battle([kind,6]);const hp=s.hp;b.aegis=1;e.chill=2;D.endTurn(s);assert.equal(s.hp,hp-6*(hits-1));assert.equal(b.aegis,0);assert.equal(b.fx.filter(f=>f.source===e.uid&&f.target==="hero").length,hits);}
});
test("Shatter destroys Guard before damage, Siphon heals only unblocked damage",()=>{
 let {s,b,e}=battle(["shatter",7]);b.block=30;const hp=s.hp;D.endTurn(s);assert.equal(s.hp,hp-7);assert.equal(b.fx.find(f=>f.kind==="shatter").amount,30);
 ({s,b,e}=battle(["siphon",10]));e.hp=10;b.block=6;D.endTurn(s);assert.equal(e.hp,14);
});
test("Ward applies after enemy actions, Fury raises damage, Brand applies Mark and Exposed without reducing the hand",()=>{
 let {s,b,e}=battle(["ward",8]);const mate={...structuredClone(e),uid:"e1",pattern:[["guard",2]]};b.enemies.push(mate);D.endTurn(s);assert.equal(e.block,8);assert.equal(mate.block,10);
 ({s,b,e}=battle(["fury",3]));e.pattern.push(["attack",10]);D.endTurn(s);assert.equal(e.rally,3);assert.deepEqual(D.intent(e),["attack",13]);
 ({s,b,e}=battle(["brand",4]));D.endTurn(s);assert.equal(b.hand.length,5);assert.equal(b.mark,4);assert.equal(b.vulnerable,1);
});
test("new summoner recruits Wax Revenants with distinct art, no immediate attacks",()=>{
 const {s,b,e}=battle(["summon",2]);D.endTurn(s);assert.equal(b.enemies.length,3);assert.ok(b.enemies.slice(1).every(x=>x.id==="waxskull"&&x.art===66&&x.step===0));
});
test("0.9.0 save migration preserves battle and route",()=>{
 const {s,b,e}=battle(["guard",3]);s.version="0.9.0";const before=structuredClone(s);const loaded=D.migrateSave(s);assert.equal(loaded.version,D.VERSION);assert.deepEqual(loaded.path,before.path);assert.deepEqual(loaded.battle.enemies,before.battle.enemies);
});

test("0.10.0 migration preserves the entire combat hand, battle plan and companions",()=>{
 const {s,b,e}=battle(["flurry",5]);s.version="0.10.0";s.allies=D.makeParty(["fox"]);const before=structuredClone(s);
 const loaded=D.migrateSave(s);assert.equal(loaded.version,D.VERSION);assert.deepEqual(loaded.battle.hand,before.battle.hand);assert.deepEqual(loaded.battle.enemies,before.battle.enemies);assert.deepEqual(loaded.deck,before.deck);assert.deepEqual(loaded.path,before.path);assert.equal(loaded.allies[0].hp,before.allies[0].hp);
});

test("Nightfall foes have 12 unique sprites, no obsolete Vex/Veil plans",()=>{
 const additions=D.ALL_ENEMIES.filter(e=>e.art>=69);assert.equal(additions.length,12);assert.equal(new Set(additions.map(e=>e.art)).size,12);
 assert.ok(D.ALL_ENEMIES.every(e=>[...e.patterns,...(e.frenzy||[])].every(([kind])=>!["vex","veil"].includes(kind))));
});
test("Disarm, curse, Crush and Howl are meaningful tactical threats",()=>{
 let {s,b,e}=battle(["disarm",3]);b.might=5;D.endTurn(s);assert.equal(b.might,2);assert.equal(b.chill,3);
 ({s,b,e}=battle(["corrupt",2]));D.endTurn(s);assert.equal(b.hand.length,5);assert.equal(b.hand.filter(c=>c.id==="ashendebt"&&c.temporary).length,2);assert.ok(!s.deck.some(c=>c.id==="ashendebt"));const curse=b.hand.find(c=>c.id==="ashendebt");assert.ok(D.play(s,curse.uid,"hero"));assert.ok(b.exhaust.some(c=>c.uid===curse.uid));
 ({s,b,e}=battle(["crush",9]));b.aegis=2;b.block=3;let hp=s.hp;D.endTurn(s);assert.equal(b.aegis,0);assert.equal(s.hp,hp-6);
 ({s,b,e}=battle(["howl",3]));const mate={...structuredClone(e),uid:"e1",pattern:[["guard",0]]};b.enemies.push(mate);D.endTurn(s);assert.equal(e.rally,3);assert.equal(mate.rally,3);assert.equal(b.vulnerable,1);
});
test("older Vex/Veil battle saves retain their hands and use Brand",()=>{
 const {s,b,e}=battle(["veil",2]);s.version="0.12.0";b.drawDebt=2;const hand=structuredClone(b.hand);D.migrateSave(s);assert.deepEqual(e.pattern,[["brand",6]]);assert.deepEqual(b.hand,hand);assert.equal(b.drawDebt,undefined);
});
