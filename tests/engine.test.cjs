const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
const start=(hero="vela",seed=42)=>{const s=D.createRun(hero,seed);assert.ok(D.enter(s,"0-0"));return s};
test("six champions, 39 cards, solo start and two unique contracts",()=>{
 assert.equal(D.HEROES.length,6);assert.equal(Object.keys(D.CARDS).length,39);assert.equal(D.ENEMIES.length,6);assert.equal(D.QUESTS.length,12);assert.equal(D.EVENTS.length,18);
 for(const h of D.HEROES){const s=D.createRun(h.id,42);assert.equal(s.hp,h.hp);assert.equal(s.deck.length,13);assert.ok(D.validSave(s));assert.equal(s.map.length,16);assert.equal(s.allies.length,0);assert.equal(s.quests.length,2);assert.notEqual(D.questDef(s.quests[0]).ally,D.questDef(s.quests[1]).ally);}
});
test("1000 seeds: three opening battles, irregular connected DAG, all room types and only one Loom",()=>{
 let count=new Set(),topology=new Set(),quests=new Set();
 for(let seed=0;seed<1000;seed++){const s=D.createRun("vela",seed,seed^0x9e3779b9);
 assert.equal(s.map[0].length,3);assert.ok(s.map[0].every(n=>n.type==="battle"));assert.equal(s.map.at(-1).length,1);assert.equal(s.map.at(-1)[0].type,"boss");assert.equal(s.map.flat().filter(x=>x.type==="loom").length,1);
 for(const t of Object.keys(D.TYPES))assert.ok(s.map.flat().some(n=>n.type===t),seed+" "+t);
 for(let i=0;i<s.map.length-1;i++){const x=s.map[i],y=s.map[i+1];for(const n of x){assert.ok(n.next.length);assert.equal(new Set(n.next).size,n.next.length);assert.ok(n.next.every(id=>y.some(m=>m.id===id)));assert.ok(n.x>=7&&n.x<=93)}for(const n of y)assert.ok(x.some(m=>m.next.includes(n.id)));}
 count.add(s.map.flat().length);topology.add(JSON.stringify(s.map.map(r=>r.map(x=>x.next))));quests.add(s.quests.map(q=>q.id).join());
 }
 assert.ok(count.size>15);assert.ok(topology.size>900);assert.ok(quests.size>30);
});
test("seed reproducibility (named and numeric), route and opening encounter",()=>{
 const a=D.createRun("vela","emberfall",1234),b=D.createRun("vela","emberfall",1234);assert.deepEqual(a,b);assert.equal(D.seedValue("emberfall"),a.seed);
 D.enter(a,"0-0");D.enter(b,"0-0");assert.deepEqual(a.battle,b.battle);assert.notDeepEqual(a.map,D.createRun("vela",11).map);
});
test("strict explicit targets, damage, guard, end turn, action trace",()=>{
 const s=start(),b=s.battle;
 b.hand=[{id:"cleave",uid:100,up:false},{id:"ward",uid:101,up:false},{id:"dawn",uid:102,up:false}];
 const e=b.enemies[0],hp=e.hp,before=JSON.stringify(s);
 assert.equal(D.play(s,100),false);assert.equal(D.play(s,100,"hero"),false);assert.equal(JSON.stringify(s),before);
 assert.equal(D.play(s,100,e.uid),true);assert.equal(e.hp,hp-7);assert.equal(b.energy,2);assert.equal(b.discard.at(-1).uid,100);assert.ok(b.fx.some(f=>f.source==="hero"&&f.target===e.uid&&f.amount===7));
 assert.equal(D.play(s,101,"hero"),true);assert.equal(b.block,11);assert.equal(b.energy,1);
 assert.equal(D.play(s,102,e.uid),false);assert.equal(D.selectTarget(s,"bogus"),false);assert.equal(D.endTurn(s),true);assert.equal(b.turn,2);assert.equal(b.energy,3);assert.ok(b.hand.length<=5);assert.ok(b.fx.length);
});
test("hero passives, poison and focus correctly applied",()=>{
 for(const h of D.HEROES){const s=start(h.id,1),b=s.battle;assert.equal(b.block,h.bonus.block||0);assert.equal(b.energy,3+(h.bonus.energy||0));assert.equal(b.focus,h.bonus.focus||0);assert.equal(b.might,h.bonus.might||0);assert.equal(b.enemies[0].poison,h.bonus.poison||0);}
 const s=start("nymm",2),b=s.battle;b.hand=[{id:"briar",uid:100,up:false}];const e=b.enemies[0];assert.equal(D.play(s,100,e.uid),true);assert.equal(e.poison,6);D.endTurn(s);assert.equal(e.poison,5);
});
test("combat reward, room routing and boss completion",()=>{
 const s=start("vela",7);assert.equal(D.enter(s,"2-0"),false);s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:200,up:false}];D.play(s,200,"e0");assert.equal(s.phase,"reward");const card=s.reward.cards[0],size=s.deck.length,next=s.room.next;
 assert.equal(D.reward(s,"notcard"),false);assert.equal(D.reward(s,card),true);assert.equal(s.deck.length,size+1);assert.equal(s.floor,1);assert.deepEqual(D.available(s).map(x=>x.id).sort(),[...next].sort());
 s.floor=15;s.phase="map";s.path.push(s.map[14][0].id);assert.ok(D.enter(s,"15-0"));assert.equal(s.battle.enemies[0].id,"monarch");assert.ok(s.battle.enemies[0].maxHp>=190);s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:300,up:false}];D.play(s,300,"e0");D.reward(s);assert.equal(s.phase,"victory");
});
test("dedicated elite monsters are stronger, unique, and never found in ordinary chambers",()=>{
 const s=start();const e=s.battle.enemies[0],base=D.ENEMIES.find(x=>x.id===e.id);assert.ok(e.maxHp>base.hp);assert.ok(e.pattern[0][1]>base.patterns[0][1]||e.pattern[0][0]==="hex");
 const seen=new Set(),normalIds=new Set(D.ENEMIES.map(e=>e.id));assert.equal(D.ELITES.length,3);
 for(let seed=0;seed<100;seed++){const a=D.createRun("vela",seed),node=a.map.flat().find(n=>n.type==="elite");a.floor=node.row;a.path=[a.map[node.row-1].find(n=>n.next.includes(node.id)).id];assert.ok(D.enter(a,node.id));assert.equal(a.battle.enemies.length,1);const elite=a.battle.enemies[0];seen.add(elite.id);assert.ok(!normalIds.has(elite.id));assert.ok(elite.maxHp>D.ELITES.find(n=>n.id===elite.id).hp);assert.ok(elite.art>=16);}
 assert.equal(seen.size,3);
});
test("sanctum healing, upgrades, attune, purge and shop",()=>{
 const s=D.createRun("selka",5);s.phase="camp";s.room={type:"camp"};s.hp=10;D.rest(s);assert.equal(s.hp,25);
 for(const id of Object.keys(D.CARDS))assert.notDeepEqual(D.cardData({id,up:true}).effects,D.CARDS[id].effects,id);
 s.phase="camp";s.room={type:"camp"};assert.ok(D.upgrade(s,s.deck[0].uid));assert.ok(s.deck[0].up);
 s.phase="camp";s.room={type:"camp"};let m=s.maxHp;assert.ok(D.attune(s));assert.equal(s.maxHp,m+3);
 s.phase="camp";s.room={type:"camp"};s.gold=50;let len=s.deck.length;assert.ok(D.purge(s,s.deck[0].uid));assert.equal(s.deck.length,len-1);assert.equal(s.gold,20);
 s.phase="shop";s.room={type:"shop"};s.shop=["ward"];s.gold=50;assert.ok(D.buy(s,"ward"));assert.equal(s.gold,5);assert.equal(D.buy(s,"ward"),false);D.exitShop(s);
 s.phase="cache";s.room={type:"cache"};s.cache="amber";m=s.maxHp;D.claim(s);assert.equal(s.maxHp,m+5);assert.ok(s.relics.includes("amber"));
});
test("all 18 events and all four Loom choices work, are deterministic, and preserve state validity",()=>{
 for(const e of [...D.EVENTS,D.LOOM])for(let i=0;i<e.choices.length;i++){
  const a=D.createRun("vela",66);a.gold=100;a.hp=50;a.phase=e.id==="loom"?"loom":"event";a.event=e.id;a.room={type:a.phase};const b=JSON.parse(JSON.stringify(a));
  assert.ok(D.canChoose(a,i),e.id+" "+i);assert.ok(D.chooseEvent(a,i));assert.ok(D.chooseEvent(b,i));assert.deepEqual(a,b);assert.ok(D.validSave(a));assert.equal(a.floor,1);assert.ok(a.eventResult.changes.length);assert.equal(D.chooseEvent(a,i),false);
 }
 const s=D.createRun("vela",13);s.phase="loom";s.event="loom";s.room={type:"loom"};let hp=s.maxHp;assert.ok(D.chooseEvent(s,0));assert.ok(s.relics.includes("eclipse"));assert.equal(s.maxHp,hp-8);
});
test("quest completion in battle queues the companion; only the next battle activates it",()=>{
 const s=start("vela",42),b=s.battle;s.quests=[{id:"bulwark",progress:0,done:false},{id:"collector",progress:0,done:false}];
 b.hand=[{id:"bond",uid:91},{id:"bond",uid:92},{id:"ward",uid:93}];assert.equal(s.allies.length,0);
 assert.ok(D.play(s,91,"hero"));assert.equal(s.quests[0].progress,11);assert.ok(D.play(s,92,"hero"));assert.ok(D.play(s,93,"hero"));assert.ok(s.quests[0].done);assert.deepEqual(s.pendingAllies,["sentinel"]);assert.equal(s.allies.length,0);assert.equal(s.boons.length,0);
 b.hand=[{id:"ward",uid:99}];assert.ok(!D.legalTargets(s,99).includes("ally-sentinel"));assert.ok(D.endTurn(s));assert.equal(s.allies.length,0);assert.ok(!b.fx.some(f=>f.source==="ally-sentinel"));
 b.energy=3;b.enemies[0].hp=1;b.hand=[{id:"cleave",uid:95}];assert.ok(D.play(s,95,"e0"));assert.ok(D.reward(s));assert.equal(s.allies.length,0);
 const next=D.available(s)[0];next.type="battle";assert.ok(D.enter(s,next.id));assert.equal(s.allies[0].id,"sentinel");assert.deepEqual(s.pendingAllies,[]);assert.equal(s.boons[0],"Cinder Sentinel");assert.equal(s.allies[0].hp,28);
 s.battle.hand=[{id:"ward",uid:100}];assert.ok(D.play(s,100,"ally-sentinel"));assert.equal(s.allies[0].block,6);
});
test("quest exploration and event reward; invalid paid choice does not consume resources",()=>{
 const s=D.createRun("vela",5);s.quests=[{id:"curious",progress:3,done:false},{id:"collector",progress:5,done:false}];s.phase="event";s.event="moth";s.room={type:"event"};assert.ok(D.chooseEvent(s,0));assert.ok(s.quests.every(q=>q.done));assert.equal(s.allies.length,0);assert.deepEqual(s.pendingAllies.sort(),["dryad","moth"]);assert.equal(s.eventResult.items.length,1);assert.equal(s.eventResult.items[0].kind,"card");assert.ok(s.deck.some(c=>c.uid===s.eventResult.items[0].card.uid));
 const a=D.createRun("vela",66);a.phase="event";a.room={type:"event"};a.event="wishing";a.gold=0;const copy=JSON.stringify(a);assert.equal(D.chooseEvent(a,0),false);assert.equal(JSON.stringify(a),copy);
 const r=D.createRun("vela",13);r.phase="event";r.room={type:"event"};r.event="altar";assert.ok(D.chooseEvent(r,0));assert.equal(r.eventResult.items[0].kind,"relic");assert.ok(r.relics.includes(r.eventResult.items[0].id));
});
test("fallen pets never revive and surviving HP carries to the next battle",()=>{
 const s=D.createRun("vela",42);s.allies=D.makeParty(["fox","sentinel"]);s.allies[0].hp=9;s.allies[1].hp=7;s.hp=49;D.enter(s,"0-0");assert.equal(s.hp,49);assert.equal(s.allies[0].hp,9);assert.equal(s.allies[1].hp,7);
 const b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.pattern=[["attack",50]];e.step=1;
 assert.equal(D.intentTarget(s,e),"ally-sentinel");assert.ok(D.endTurn(s));assert.deepEqual(s.fallenAllies,["sentinel"]);assert.equal(s.allies.length,1);assert.ok(b.fx.some(f=>f.kind==="fallen"&&f.target==="ally-sentinel"));
 assert.equal(s.allies[0].hp,9);assert.equal(s.hp,49);
 b.energy=3;e.hp=1;b.hand=[{id:"cleave",uid:90}];D.play(s,90,"e0");D.reward(s);
 const n=D.available(s)[0];n.type="battle";assert.ok(D.enter(s,n.id));assert.equal(s.hp,49);assert.equal(s.allies[0].hp,9);assert.equal(s.allies.length,1);
 s.phase="camp";s.room={type:"camp"};D.rest(s);assert.ok(s.allies[0].hp>9);assert.ok(!s.allies.some(a=>a.id==="sentinel"));assert.deepEqual(s.fallenAllies,["sentinel"]);
});
test("companion preview uses the same action and target as resolution",()=>{
 const s=D.createRun("vela",42);s.allies=D.makeParty(["dryad","sentinel"]);s.hp=40;D.enter(s,"0-0");const b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.pattern=[["guard",1]];
 const healer=D.allyIntent(s,s.allies[0]);assert.deepEqual(healer,{kind:"heal",target:"hero",amount:4,guard:0});
 const sentinel=D.allyIntent(s,s.allies[1]);assert.equal(sentinel.target,e.uid);assert.equal(sentinel.guard,2);D.endTurn(s);
 assert.ok(b.fx.some(f=>f.source==="ally-dryad"&&f.target==="hero"&&f.amount===healer.amount));
 assert.ok(b.fx.some(f=>f.source==="ally-sentinel"&&f.kind==="guard"&&f.amount===2));
});
test("migration retires zero-HP companions without resetting living ones",()=>{
 const a=D.createRun("vela",42);a.version="0.3.1";a.allies=D.makeParty(["fox","moth"]);a.allies[0].hp=0;a.allies[1].hp=8;delete a.fallenAllies;delete a.pendingAllies;
 D.migrateSave(a);assert.deepEqual(a.fallenAllies,["fox"]);assert.equal(a.allies.length,1);assert.equal(a.allies[0].hp,8);assert.ok(D.enter(a,"0-0"));assert.equal(a.allies[0].hp,8);
});
test("companions take turns and enemy intent resolves against predicted ally",()=>{
 const s=D.createRun("vela",42);s.allies=D.makeParty(["fox","moth"]);D.enter(s,"0-0");const b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.pattern=[["attack",9]];e.step=1;
 const uid=D.intentTarget(s,e),a=s.allies.find(x=>x.uid===uid);assert.ok(a);const oldHp=a.hp,heroHp=s.hp;D.endTurn(s);assert.equal(e.hp,89);assert.equal(a.hp,oldHp-9);assert.equal(s.hp,heroHp);assert.ok(b.fx.some(f=>f.source===a.uid));
});
test("defeat persists, invalid inputs never mutate",()=>{
 const s=start("orren",8),before=JSON.stringify(s);assert.equal(D.play(s,-1,"e0"),false);assert.equal(JSON.stringify(s),before);
 s.hp=1;s.battle.block=0;s.battle.enemies[0].pattern=[["attack",20]];D.endTurn(s);assert.equal(s.phase,"defeat");assert.equal(s.hp,0);assert.ok(D.validSave(s));assert.equal(D.endTurn(s),false);
});
test("old expedition migration keeps path, cards and earned companions",()=>{
 const s=D.createRun("orren",8);s.version="0.2.1";s.map=s.map.slice(0,8);s.allies=D.makeParty(["fox","dryad"]);for(const n of s.map.flat()){delete n.x;delete n.next;}delete s.quests;
 assert.ok(D.validSave(s));assert.equal(D.migrateSave(s).version,D.VERSION);assert.equal(s.map.length,8);assert.equal(s.allies.length,2);assert.ok(D.enter(s,"0-0"));
});

test("new quests are randomized independently of the world and persist on migration",()=>{
 const a=D.createRun("nymm",3,1234),pairs=new Set();
 for(let seed=0;seed<64;seed++){
  const b=D.createRun("nymm",3,seed);assert.deepEqual(a.map,b.map);assert.equal(a.rng,b.rng);pairs.add(b.quests.map(q=>q.id).join());
 }
 assert.ok(pairs.size>20);
 const prior=structuredClone(a);prior.version="0.3.0";D.enter(prior,"0-0");prior.quests[0].progress=1;
 const expected=structuredClone(prior);expected.version=D.VERSION;
 assert.deepEqual(D.migrateSave(prior),expected);
});
