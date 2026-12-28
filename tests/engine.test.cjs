const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
test("six champions, original readable cards and valid starting decks",()=>{
 assert.equal(D.HEROES.length,6);assert.equal(Object.keys(D.CARDS).length,39);assert.equal(D.ENEMIES.length,6);
 for(const h of D.HEROES){const s=D.createRun(h.id,42);assert.equal(s.hp,h.hp);assert.equal(s.deck.length,13);assert.ok(D.validSave(s));assert.equal(s.map.length,16);assert.equal(s.map.flat().length,76);assert.equal(s.allies.length,2);assert.ok(s.deck.every(c=>D.CARDS[c.id]));}
});
test("same seed reproduces map and opening enemy",()=>{
 const a=D.createRun("vela",42),b=D.createRun("vela",42);assert.deepEqual(a.map,b.map);
 D.enter(a,"0-0");D.enter(b,"0-0");assert.deepEqual(a.battle,b.battle);
 assert.notDeepEqual(a.map,D.createRun("vela",11).map);
});
test("energy, targeting, attack damage, card movement and round reset",()=>{
 const s=D.createRun("vela",42);D.enter(s,"0-0");const b=s.battle;
 b.hand=[{id:"cleave",uid:100,up:false},{id:"ward",uid:101,up:false},{id:"dawn",uid:102,up:false}];
 const e=b.enemies[0],hp=e.hp;
 assert.equal(D.play(s,100),true);assert.equal(e.hp,hp-7);assert.equal(b.energy,2);assert.equal(b.discard.at(-1).uid,100);
 assert.equal(D.play(s,101),true);assert.equal(b.block,11);assert.equal(b.energy,1);
 assert.equal(D.play(s,102),false);assert.equal(D.selectTarget(s,"bogus"),false);assert.equal(D.endTurn(s),true);assert.equal(b.turn,2);assert.equal(b.energy,3);assert.ok(b.hand.length<=5);
});
test("hero passives, poison and focus correctly applied",()=>{
 for(const id of ["vela","orren","nymm","irix","brann","selka"]){const s=D.createRun(id,1);D.enter(s,"0-0");const b=s.battle;
 const h=D.hero(s);assert.equal(b.block,h.bonus.block||0);assert.equal(b.energy,3+(h.bonus.energy||0));assert.equal(b.focus,h.bonus.focus||0);assert.equal(b.might,h.bonus.might||0);assert.equal(b.enemies[0].poison,h.bonus.poison||0);}
 const s=D.createRun("nymm",2);D.enter(s,"0-0");let b=s.battle;b.hand=[{id:"briar",uid:100,up:false}];const e=b.enemies[0];assert.equal(D.play(s,100),true);assert.equal(e.poison,6);D.endTurn(s);assert.equal(e.poison,5);
});
test("combat reward, room routing and boss completion",()=>{
 const s=D.createRun("vela",7);assert.equal(D.enter(s,"2-0"),false);D.enter(s,"0-0");s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:200,up:false}];D.play(s,200);assert.equal(s.phase,"reward");const card=s.reward.cards[0],size=s.deck.length;assert.equal(D.reward(s,"notcard"),false);assert.equal(D.reward(s,card),true);assert.equal(s.deck.length,size+1);assert.equal(s.floor,1);assert.ok(D.available(s).every(n=>n.col<=1));assert.ok(!D.enter(s,"1-2"));
 s.floor=15;s.phase="map";s.path.push("14-2");assert.ok(D.enter(s,"15-0"));assert.equal(s.battle.enemies[0].id,"monarch");s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:300,up:false}];D.play(s,300);D.reward(s);assert.equal(s.phase,"victory");
});
test("camp healing, every upgrade improves a card, shop and relic vault",()=>{
 const s=D.createRun("selka",5);s.phase="camp";s.room={type:"camp"};s.hp=10;D.rest(s);assert.equal(s.hp,28);
 for(const id of Object.keys(D.CARDS)){assert.notDeepEqual(D.cardData({id,up:true}).effects,D.CARDS[id].effects,id);}
 s.phase="camp";s.room={type:"camp"};assert.ok(D.upgrade(s,s.deck[0].uid));assert.ok(s.deck[0].up);
 s.phase="shop";s.room={type:"shop"};s.shop=["ward"];s.gold=50;assert.ok(D.buy(s,"ward"));assert.equal(s.gold,5);assert.equal(D.buy(s,"ward"),false);D.exitShop(s);
 s.phase="cache";s.room={type:"cache"};s.cache="amber";let hp=s.maxHp;D.claim(s);assert.equal(s.maxHp,hp+5);assert.ok(s.relics.includes("amber"));
});
test("defeat persists, invalid inputs do not mutate state",()=>{
 const s=D.createRun("orren",8);D.enter(s,"0-0");const before=JSON.stringify(s);assert.equal(D.play(s,-1),false);assert.equal(JSON.stringify(s),before);
 s.hp=1;s.battle.block=0;s.battle.enemies[0].pattern=[["attack",20]];D.endTurn(s);assert.equal(s.phase,"defeat");assert.equal(s.hp,0);assert.ok(D.validSave(s));assert.equal(D.endTurn(s),false);
});
test("drag targeting: support ally, mixed attacks self-buff, invalid drops free",()=>{
 const s=D.createRun("vela",42,["fox","dryad"]);D.enter(s,"0-0");const b=s.battle,a=s.allies[0],e=b.enemies[0];
 assert.equal(a.id,"fox"); assert.equal(s.allies[1].id,"dryad");
 b.hand=[{id:"ward",uid:91},{id:"cleave",uid:92},{id:"lumen",uid:93}];
 assert.deepEqual(D.legalTargets(s,91),["hero",...s.allies.map(x=>x.uid)]);
 assert.deepEqual(D.legalTargets(s,92),[e.uid]); const before=JSON.stringify(s);
 assert.equal(D.play(s,92,a.uid),false);assert.equal(JSON.stringify(s),before);
 assert.equal(D.play(s,91,a.uid),true);assert.equal(a.block,6);assert.equal(b.block,5);
 a.hp=5;assert.equal(D.play(s,93,a.uid),true);assert.ok(a.hp>5);
 assert.equal(D.play(s,92,e.uid),true);assert.ok(e.hp<e.maxHp);
});
test("companions take turns and enemy intent resolves against predicted ally",()=>{
 const s=D.createRun("vela",42,["fox","moth"]);D.enter(s,"0-0");const b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.pattern=[["attack",9]];e.step=1;
 const uid=D.intentTarget(s,e),a=s.allies.find(x=>x.uid===uid);assert.ok(a);const oldHp=a.hp,heroHp=s.hp;D.endTurn(s);
 assert.equal(e.hp,89);assert.equal(a.hp,oldHp-9);assert.equal(s.hp,heroHp);
});
test("previous expedition migration preserves progress and adds companions",()=>{
 const s=D.createRun("orren",8);s.version="0.1.0";s.map=s.map.slice(0,8);delete s.allies;
 assert.ok(D.validSave(s));assert.equal(D.migrateSave(s).version,D.VERSION);assert.equal(s.map.length,8);assert.equal(s.allies.length,2);assert.ok(D.enter(s,"0-0"));
});
