const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
const start=(hero="vela",seed=42)=>{const s=D.createRun(hero,seed);assert.ok(D.enter(s,"0-0"));return s};
test("six champions, 200 cards, solo start and two unique contracts",()=>{
 assert.equal(D.HEROES.length,6);assert.equal(Object.keys(D.CARDS).length,200);assert.equal(D.ENEMIES.length,6);assert.equal(D.QUESTS.length,12);assert.equal(D.EVENTS.length,40);
 for(const h of D.HEROES){const s=D.createRun(h.id,42);assert.equal(s.hp,h.hp);assert.equal(s.deck.length,13);assert.ok(D.validSave(s));assert.equal(s.map.length,16);assert.equal(s.allies.length,0);assert.equal(s.quests.length,2);assert.notEqual(D.questDef(s.quests[0]).ally,D.questDef(s.quests[1]).ally);}
});
test("1000 seeds: three opening battles, irregular connected DAG, all room types and only one Loom",()=>{
 let count=new Set(),topology=new Set(),quests=new Set();
 for(let seed=0;seed<1000;seed++){const s=D.createRun("vela",seed,seed^0x9e3779b9);
 assert.equal(s.map[0].length,3);assert.ok(s.map[0].every(n=>n.type==="battle"));assert.equal(s.map.at(-1).length,1);assert.equal(s.map.at(-1)[0].type,"boss");assert.equal(s.map.flat().filter(x=>x.type==="loom").length,1);
 for(const t of Object.keys(D.TYPES).filter(t=>t!=="demon"))assert.ok(s.map.flat().some(n=>n.type===t),seed+" "+t);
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
test("hero passives, poison and unified Might correctly applied",()=>{
 for(const h of D.HEROES){const s=start(h.id,1),b=s.battle;assert.equal(b.block,h.bonus.block||0);assert.equal(b.energy,3+(h.bonus.energy||0));assert.equal(b.focus,undefined);assert.equal(b.might,h.bonus.might||0);assert.equal(b.enemies[0].poison,h.bonus.poison||0);}
 const s=start("nymm",2),b=s.battle;b.hand=[{id:"briar",uid:100,up:false}];const e=b.enemies[0];assert.equal(D.play(s,100,e.uid),true);assert.equal(e.poison,6);D.endTurn(s);assert.equal(e.poison,5);
});
test("combat reward, room routing and boss completion",()=>{
 const s=start("vela",7);assert.equal(D.enter(s,"2-0"),false);s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:200,up:false}];D.play(s,200,"e0");assert.equal(s.phase,"reward");const card=s.reward.cards[0],size=s.deck.length,next=s.room.next;
 assert.equal(D.reward(s,"notcard"),false);assert.equal(D.reward(s,card),true);assert.equal(s.deck.length,size+1);assert.equal(s.floor,1);assert.deepEqual(D.available(s).map(x=>x.id).sort(),[...next].sort());
 s.floor=15;s.phase="map";s.path.push(s.map[14][0].id);assert.ok(D.enter(s,"15-0"));assert.equal(s.battle.enemies[0].id,"monarch");assert.ok(s.battle.enemies[0].maxHp>=160);s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:300,up:false}];D.play(s,300,"e0");assert.equal(s.phase,"regent");assert.equal(s.reward.blessings.length,3);const offer=s.reward.blessings[0];assert.equal(D.chooseRegent(s,"not-a-reward"),false);assert.ok(D.chooseRegent(s,offer));assert.equal(s.phase,"map");assert.equal(s.act,1);assert.equal(s.floor,0);assert.ok(s.relics.includes(offer));
});
test("dedicated elite monsters are stronger, unique, and never found in ordinary chambers",()=>{
 const s=start();const e=s.battle.enemies[0],base=D.ACTS[0].normal.find(x=>x.id===e.id);assert.ok(e.maxHp>base.hp);assert.ok(e.pattern[0][1]>base.patterns[0][1]);
 const seen=new Set(),normalIds=new Set(D.ACTS[0].normal.map(e=>e.id));assert.equal(D.ELITES.length,4);
 for(let seed=0;seed<100;seed++){const a=D.createRun("vela",seed),node=a.map.flat().find(n=>n.type==="elite");a.floor=node.row;a.path=[a.map[node.row-1].find(n=>n.next.includes(node.id)).id];a.demonRng=1234;assert.ok(D.enter(a,node.id));assert.equal(a.battle.enemies.length,1);const elite=a.battle.enemies[0];seen.add(elite.id);assert.ok(!normalIds.has(elite.id));assert.ok(elite.maxHp>D.ELITES.find(n=>n.id===elite.id).hp);assert.ok(elite.art>=16);}
 assert.equal(seen.size,4);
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
test("all 40 events and all five rare chamber choices work, are deterministic, and preserve state validity",()=>{
 for(const e of [...D.EVENTS,...D.LOOMS])for(let i=0;i<e.choices.length;i++){
  const a=D.createRun("vela",66);a.gold=100;a.hp=50;a.phase=D.LOOMS.some(x=>x.id===e.id)?"loom":"event";a.event=e.id;a.room={type:a.phase};const b=JSON.parse(JSON.stringify(a));
  assert.ok(D.canChoose(a,i),e.id+" "+i);assert.ok(D.chooseEvent(a,i));assert.ok(D.chooseEvent(b,i));assert.deepEqual(a,b);assert.ok(D.validSave(a));assert.equal(a.floor,1);assert.ok(a.eventResult.changes.length);assert.equal(D.chooseEvent(a,i),false);
 }
 const s=D.createRun("vela",13);s.phase="loom";s.event="loom";s.room={type:"loom"};let hp=s.maxHp;assert.ok(D.chooseEvent(s,0));assert.ok(s.relics.includes("eclipse"));assert.equal(s.maxHp,hp-8);
});
test("quest completion in battle queues the companion; only the next battle activates it",()=>{
 const s=start("vela",42),b=s.battle;s.quests=[{id:"bulwark",progress:0,steps:[0,150],done:false},{id:"collector",progress:0,done:false}];
 b.hand=[{id:"bond",uid:91,up:true},{id:"bond",uid:92},{id:"bond",uid:93}];assert.equal(s.allies.length,0);
 assert.ok(D.play(s,91,"hero"));assert.equal(s.quests[0].progress,14);assert.ok(D.play(s,92,"hero"));assert.ok(D.play(s,93,"hero"));assert.equal(s.quests[0].progress,34);assert.ok(!s.quests[0].done);assert.deepEqual(s.pendingAllies,[]);assert.equal(s.allies.length,0);assert.equal(s.boons.length,0);
 b.hand=[{id:"ward",uid:99}];b.enemies[0].pattern=[["attack",10]];b.enemies[0].step=0;assert.ok(!D.legalTargets(s,99).includes("ally-sentinel"));assert.ok(D.endTurn(s));assert.ok(s.quests[0].done);assert.deepEqual(s.pendingAllies,["sentinel"]);assert.equal(s.allies.length,0);assert.ok(!b.fx.some(f=>f.source==="ally-sentinel"));
 b.energy=3;b.enemies[0].hp=1;b.hand=[{id:"cleave",uid:95}];assert.ok(D.play(s,95,"e0"));assert.ok(D.reward(s));assert.equal(s.allies.length,0);
 const next=D.available(s)[0];next.type="battle";assert.ok(D.enter(s,next.id));assert.equal(s.allies[0].id,"sentinel");assert.deepEqual(s.pendingAllies,[]);assert.equal(s.boons[0],"Cinder Sentinel");assert.equal(s.allies[0].hp,28);
 s.battle.hand=[{id:"ward",uid:100}];assert.ok(D.play(s,100,"ally-sentinel"));assert.equal(s.allies[0].block,6);
});
test("quest exploration and event reward; invalid paid choice does not consume resources",()=>{
 const s=D.createRun("vela",5);s.quests=[{id:"curious",progress:7,steps:[7,3],done:false},{id:"collector",progress:9,steps:[9,5],done:false}];s.phase="event";s.event="moth";s.room={type:"event"};assert.ok(D.chooseEvent(s,0));assert.ok(s.quests.every(q=>q.done));assert.equal(s.allies.length,0);assert.deepEqual(s.pendingAllies.sort(),["dryad","moth"]);assert.equal(s.eventResult.items.length,1);assert.equal(s.eventResult.items[0].kind,"card");assert.ok(s.deck.some(c=>c.uid===s.eventResult.items[0].card.uid));
 const a=D.createRun("vela",66);a.phase="event";a.room={type:"event"};a.event="wishing";a.gold=0;const copy=JSON.stringify(a);assert.equal(D.chooseEvent(a,0),false);assert.equal(JSON.stringify(a),copy);
 const r=D.createRun("vela",13);r.phase="event";r.room={type:"event"};r.event="altar";assert.ok(D.chooseEvent(r,0));assert.equal(r.eventResult.items[0].kind,"relic");assert.ok(r.relics.includes(r.eventResult.items[0].id));
});
test("fallen pets stay down until Rekindle and surviving HP carries to the next battle",()=>{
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

test("five acts are distinct, with eight exclusive events, dedicated enemies and five rare chambers",()=>{
 assert.equal(D.ACTS.length,5);assert.equal(D.ALL_ENEMIES.length,57);assert.equal(new Set(D.ALL_ENEMIES.map(e=>e.id)).size,57);assert.equal(new Set(D.ACTS.flatMap(a=>a.events)).size,40);assert.equal(D.LOOMS.length,5);
 for(let act=0;act<5;act++){const realm=D.ACTS[act],s=D.createRun("vela",act,5);s.act=act;const seen=new Set();
  for(let n=0;n<realm.normal.length;n++){const node=s.map[0][0];s.path=[];s.floor=0;s.phase="map";node.type="battle";s.demonRng=1234;assert.ok(D.enter(s,node.id));seen.add(s.battle.enemies[0].id);assert.ok(realm.normal.some(e=>e.id===s.battle.enemies[0].id));}
  assert.equal(seen.size,realm.normal.length);
  for(let n=0;n<realm.events.length;n++){const node=s.map[0][0];s.path=[];s.floor=0;s.phase="map";node.type="event";s.demonRng=1234;assert.ok(D.enter(s,node.id));assert.ok(realm.events.includes(s.event));}
  assert.equal(s.eventHistory.length,realm.events.length);assert.equal(new Set(s.eventHistory).size,realm.events.length);
 }
});
test("full five-act 80-chamber route, one exclusive inheritance per Regent, victory only after all five",()=>{
 const s=D.createRun("vela",773,12),defeated=[],claimed=[];let visited=0;
 for(let act=0;act<5;act++){assert.equal(s.act,act);assert.equal(s.floor,0);const map=s.map;assert.equal(map.length,16);assert.equal(map.flat().filter(n=>n.type==="loom").length,1);
  while(s.phase==="map"){const next=D.available(s)[0];assert.ok(next);visited++;assert.ok(D.enter(s,next.id));
   if(s.phase==="battle"){const b=s.battle;for(const e of b.enemies){e.hp=1;e.block=0;e.aegis=0;e.thorns=0;}b.hand=[{id:"pulse",uid:888}];b.energy=3;assert.ok(D.play(s,888,b.enemies[0].uid));if(s.phase==="reward")assert.ok(D.reward(s));}
   else if(s.phase==="event"||s.phase==="loom"){const event=D.eventData(s);const safe=event.choices.findIndex((c,i)=>D.canChoose(s,i)&&!c.effects.hp&&!c.effects.maxHp&&!c.effects.chance);assert.ok(D.chooseEvent(s,safe>=0?safe:event.choices.findIndex((c,i)=>D.canChoose(s,i))));s.eventResult=null;}
   else if(s.phase==="camp")assert.ok(D.rest(s));else if(s.phase==="cache")assert.ok(D.claim(s));else if(s.phase==="shop")assert.ok(D.exitShop(s));
  }
  defeated.push(D.ACTS[act].regent.id);assert.deepEqual(s.regentsDefeated,defeated);
  if(act===4){assert.equal(s.phase,"victory");break;}
  assert.equal(s.phase,"regent");assert.deepEqual(s.reward.blessings,D.REGENT_REWARDS[act].map(r=>r.id));
  const owned=s.relics.length,id=s.reward.blessings[act%3];assert.ok(D.chooseRegent(s,id));claimed.push(id);assert.equal(s.relics.length,owned+1);assert.deepEqual(s.actRewards,claimed);assert.equal(D.chooseRegent(s,id),false);assert.notEqual(s.map,map);assert.equal(s.act,act+1);assert.equal(s.floor,0);assert.ok(D.validSave(s));
 }
 assert.equal(visited,80);assert.equal(s.regentsDefeated.length,5);
});
test("all twelve Regent inheritances can be claimed once and produce their promised permanent effects",()=>{
 for(let act=0;act<4;act++)for(const r of D.REGENT_REWARDS[act]){
  const s=D.createRun("vela",12,5);s.act=act;s.floor=15;s.path=[s.map[14][0].id];assert.ok(D.enter(s,"15-0"));let e=s.battle.enemies[0];e.hp=1;s.battle.hand=[{id:"cleave",uid:999}];assert.ok(D.play(s,999,e.uid));assert.equal(s.phase,"regent");
  const hp=s.maxHp,deck=s.deck.length;assert.ok(D.chooseRegent(s,r.id));assert.ok(s.relics.includes(r.id));assert.equal(s.maxHp,hp+(r.kind==="maxHP"?r.amount:0)+(r.bonusMax||0));assert.equal(s.deck.length,deck+(r.rare||0));assert.equal(D.chooseRegent(s,r.id),false);
  assert.ok(D.enter(s,"0-0"));if(r.kind==="roundEnergy")assert.equal(s.battle.energy,4);if(r.kind==="aegis")assert.equal(s.battle.aegis,r.amount);if(r.kind==="thorns")assert.equal(s.battle.thorns,r.amount);if(r.kind==="roundDraw")assert.equal(s.battle.hand.length,6);
 }
});
test("new combat effects: Mark, Exposed, Chill, Aegis, Thorns, Renewal and Drain",()=>{
 const s=start("vela",8),b=s.battle,e=b.enemies[0];e.hp=e.maxHp=200;e.block=0;e.pattern=[["attack",20]];b.energy=20;b.hand=[{id:"corrosion",uid:900},{id:"unmask",uid:901},{id:"frostlance",uid:902},{id:"stillmirror",uid:903},{id:"thornwall",uid:904},{id:"starward",uid:905},{id:"bloodbrand",uid:906}];
 assert.ok(D.play(s,900,"e0"));assert.equal(e.hp,192);assert.equal(e.mark,5);
 assert.ok(D.play(s,901,"e0"));assert.equal(e.vulnerable,2);
 assert.ok(D.play(s,902,"e0"));assert.equal(e.hp,177);assert.equal(e.mark,0);assert.equal(e.chill,5);assert.equal(D.attackPower(e,b),15);
 assert.ok(D.play(s,903,"hero"));assert.equal(b.aegis,1);
 assert.ok(D.play(s,904,"hero"));assert.equal(b.thorns,3);s.hp=40;
 assert.ok(D.play(s,905,"hero"));assert.equal(b.regen,4);
 assert.ok(D.play(s,906,"e0"));assert.equal(s.hp,48);
 const hp=s.hp,foeHP=e.hp;assert.ok(D.endTurn(s));assert.equal(b.aegis,0);assert.equal(b.regen,3);assert.equal(s.hp,hp+4);assert.equal(e.chill,0);assert.equal(e.hp,foeHP-3);
});
test("every Regent has a dangerous second-phase pattern, first four cannot end the run",()=>{
 for(const realm of D.ACTS){const e={...realm.regent,rank:"boss",pattern:realm.regent.patterns,hp:realm.regent.hp,maxHp:realm.regent.hp,step:0};assert.ok(!D.enraged(e));const before=D.intent(e);e.hp=Math.floor(e.maxHp/2);assert.ok(D.enraged(e));assert.notDeepEqual(D.intent(e),before);}
});

test("alchemy is seeded independently, and observed drop rates match 35%/65%/100%",()=>{
 assert.deepEqual(D.POTION_CHANCES,{battle:.35,elite:.65,boss:1,demon:1});
 assert.equal(Object.keys(D.POTIONS).length,8);
 const rates={battle:0,elite:0,boss:0},kinds=new Set();
 for(const type of Object.keys(rates))for(let i=0;i<600;i++){
  const s=start("vela",i);s.room.type=type;
  s.battle.enemies[0].hp=1;s.battle.enemies[0].block=0;s.battle.hand=[{id:"cleave",uid:999}];s.battle.energy=3;
  D.play(s,999,"e0");const p=s.reward?.potion;
  if(p){rates[type]++;kinds.add(p.id);assert.equal(p.claimed,true);assert.equal(s.potions[p.slot],p.id);}
  else assert.deepEqual(s.potions,[null,null,null]);
 }
 assert.ok(Math.abs(rates.battle/600-.35)<.07,JSON.stringify(rates));assert.ok(Math.abs(rates.elite/600-.65)<.07,JSON.stringify(rates));
 assert.equal(rates.boss,600);assert.equal(kinds.size,8);
 const a=start("vela",41),b=structuredClone(a);b.potionRng=12345;
 for(const s of [a,b]){s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:999}];D.play(s,999,"e0");}
 assert.equal(a.rng,b.rng);assert.deepEqual(a.reward.cards,b.reward.cards);
});
test("potions use legal explicit targets, persist across fights, and cost no Aether",()=>{
 const s=start(),b=s.battle;s.allies=D.makeParty(["fox"]);const ally=s.allies[0];ally.hp=5;
 s.hp=20;s.potions=["crimson","bastion","emberblood"];const before=JSON.stringify(s);
 assert.equal(D.usePotion(s,0,"e0"),false);assert.equal(D.usePotion(s,-1,"hero"),false);assert.equal(JSON.stringify(s),before);
 assert.deepEqual(D.potionTargets(s,0),["hero",ally.uid]);assert.ok(D.usePotion(s,0,ally.uid));assert.equal(ally.hp,Math.min(ally.maxHp,21));assert.equal(s.potions[0],null);
 assert.ok(D.usePotion(s,1,"hero"));assert.equal(b.block,14+(D.hero(s).bonus.block||0));
 assert.ok(D.usePotion(s,2,ally.uid));assert.equal(ally.might,3);assert.equal(ally.focus,undefined);assert.equal(b.energy,3);
 s.potions=["aether","serpent","frost"];const hand=b.hand.length;assert.ok(D.usePotion(s,0,"hero"));assert.equal(b.energy,5);assert.equal(b.hand.length,hand+1);
 assert.ok(D.usePotion(s,1,"e0"));assert.equal(b.enemies[0].poison,9);
 assert.ok(D.usePotion(s,2,"e0"));assert.equal(b.enemies[0].chill,8);assert.equal(b.enemies[0].weak,2);
 s.potions=["renewal","sunburst",null];assert.ok(D.usePotion(s,0,"hero"));assert.equal(b.regen,6);assert.equal(b.aegis,1);
 b.enemies[0].hp=1;b.enemies[0].block=0;s.potionRng=0;assert.ok(D.usePotion(s,1,"all"));assert.equal(s.phase,"reward");assert.ok(s.reward.potion);assert.ok(D.reward(s));assert.equal(s.phase,"map");
 const saved=D.migrateSave(JSON.parse(JSON.stringify(s)));assert.deepEqual(saved.potions,s.potions);assert.equal(D.usePotion(saved,0,"hero"),false);
});
test("full belt offers a one-time replacement; declining doesn't change carried potions",()=>{
 for(const claim of [true,false]){
  const s=start();s.potionRng=0;s.potions=["crimson","bastion","aether"];const initial=s.potions.slice();
  s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:99}];D.play(s,99,"e0");assert.equal(s.phase,"reward");const p=s.reward.potion;assert.ok(p&&!p.claimed);assert.deepEqual(s.potions,initial);
  assert.equal(D.claimPotion(s,3),false);assert.equal(D.claimPotion(s,"0"),false);
  if(claim){assert.ok(D.claimPotion(s,1));assert.equal(s.potions[1],p.id);assert.equal(D.claimPotion(s,2),false);}
  else assert.deepEqual(s.potions,initial);
  const kept=s.potions.slice();assert.ok(D.reward(s));assert.deepEqual(s.potions,kept);assert.ok(D.discardPotion(s,0));assert.equal(s.potions[0],null);assert.equal(D.discardPotion(s,0),false);
 }
});
test("0.5.0 save migration preserves later act, current battle, map and relics with new empty belt",()=>{
 const s=start();s.version="0.5.0";s.act=2;s.regentsDefeated=D.ACTS.slice(0,2).map(a=>a.regent.id);s.relics=["embercrown","mireheart"];delete s.potions;delete s.potionRng;
 const prior=structuredClone(s),m=D.migrateSave(s);assert.equal(m.version,D.VERSION);assert.equal(m.act,2);assert.deepEqual(m.battle,prior.battle);assert.deepEqual(m.relics,prior.relics);assert.deepEqual(m.map,prior.map);assert.deepEqual(m.potions,[null,null,null]);
});

test("every direct card attack shares Might, Guard and Aegis; no separate spell class or Focus",()=>{
 assert.ok(Object.values(D.CARDS).every(c=>c.type!=="Spell"&&c.effects.focus===undefined&&!/\bFocus\b/.test(c.text)));
 assert.ok(Object.values(D.POTIONS).every(p=>p.effects.focus===undefined));
 assert.ok(D.RELICS.every(r=>r.kind!=="focus"&&r.kind!=="dualPower"&&!/\bFocus\b/.test(r.text)));
 assert.ok(D.ALL_ENEMIES.every(e=>[...e.patterns,...(e.frenzy||[])].every(([kind])=>kind!=="hex")));
 const s=start("orren",7),b=s.battle,e=b.enemies[0];b.energy=8;b.might=4;e.hp=e.maxHp=100;e.block=3;
 b.hand=[{id:"cleave",uid:801},{id:"flare",uid:802},{id:"prism",uid:803},{id:"resonance",uid:804}];
 assert.equal(D.CARDS.flare.type,"Strike");assert.equal(D.CARDS.resonance.type,"Skill");
 assert.ok(D.play(s,801,e.uid));assert.equal(e.hp,92);assert.equal(e.block,0);
 assert.ok(D.play(s,802,e.uid));assert.equal(e.hp,83);assert.equal(e.burn,2);
 e.aegis=1;assert.ok(D.play(s,803,e.uid));assert.equal(e.hp,83);assert.equal(e.aegis,0);assert.equal(b.might,5);
 assert.ok(D.play(s,804,"hero"));assert.equal(b.might,8);
});
test("former magical companions benefit from Might like every other attacker",()=>{
 const s=D.createRun("vela",42);s.allies=D.makeParty(["moth","fox"]);D.enter(s,"0-0");const b=s.battle,e=b.enemies[0];e.hp=e.maxHp=100;e.pattern=[["guard",1]];
 for(const a of s.allies)a.might=3;
 assert.deepEqual(s.allies.map(a=>D.allyIntent(s,a).kind),["strike","strike"]);
 assert.deepEqual(s.allies.map(a=>D.allyIntent(s,a).amount),[8,9]);
 D.endTurn(s);assert.equal(e.hp,83);
});
test("legacy Focus and Hex migrate without losing equipment, health or current encounter",()=>{
 const s=start("orren",18);s.version="0.6.0";s.battle.might=2;s.battle.focus=6;s.battle.enemies[0].pattern=[["hex",7]];s.battle.enemies[0].frenzy=[["hex",9]];s.allies=D.makeParty(["moth"]);s.allies[0].focus=4;s.allies[0].might=1;s.potions=["aether",null,"crimson"];s.relics=["mirror","talisman"];
 const prior=structuredClone(s),m=D.migrateSave(s);assert.equal(m.version,D.VERSION);assert.equal(m.battle.might,6);assert.equal(m.battle.focus,undefined);assert.equal(m.allies[0].might,4);assert.equal(m.allies[0].focus,undefined);assert.deepEqual(m.potions,prior.potions);assert.deepEqual(m.relics,prior.relics);assert.deepEqual(m.deck,prior.deck);assert.equal(m.battle.enemies[0].hp,prior.battle.enemies[0].hp);assert.deepEqual(m.battle.enemies[0].pattern,[["attack",12]]);assert.deepEqual(m.battle.enemies[0].frenzy,[["attack",14]]);
 const b=m.battle,e=b.enemies[0];m.allies=[];e.hp=e.maxHp=100;b.block=40;const hp=m.hp;D.endTurn(m);assert.equal(m.hp,hp);
 b.aegis=1;b.block=0;D.endTurn(m);assert.equal(m.hp,hp);assert.equal(b.aegis,0);assert.deepEqual(m,D.migrateSave(structuredClone(m)));
});
