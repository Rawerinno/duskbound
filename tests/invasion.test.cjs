const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
function battle(hero="vela",act=0,type="battle",id=null){
 const s=D.createRun(hero,21,31);s.act=act;s.map[0][0].type=type;
 if(id)s.encounterBags={[D.ACTS[act].id+(type==="elite"?"-elite":"-lead")]:[id]};
 assert.ok(D.enter(s,"0-0"));return s;
}
function cast(s,id,target="e0"){s.battle.hand.push({id,uid:999,up:false});s.battle.energy=Math.max(s.battle.energy,3);assert.ok(D.play(s,999,target),id);}
test("55 new universal cards are accessible to all champions, fully described and upgradeable",()=>{
 const wild=Object.entries(D.CARDS).filter(([,c])=>c.wild&&!c.eventOnly&&!c.hero);assert.equal(wild.length,55);
 for(const h of D.HEROES)for(const [id,c] of wild){
  assert.ok(!c.hero);assert.ok(c.text.length>5);assert.notDeepEqual(D.cardData({id,up:true}).effects,c.effects);
  const s=battle(h.id);s.battle.enemies[0].hp=s.battle.enemies[0].maxHp=1000;s.battle.hand=[{id,uid:999}];s.battle.energy=20;
  const targets=D.legalTargets(s,999);assert.ok(targets.length,id);assert.ok(D.play(s,999,targets[0]),id);assert.ok(Number.isFinite(s.hp)&&Number.isFinite(s.battle.energy));assert.equal(s.battle.hand.some(c=>c.uid===999),false);
  assert.ok((c.effects.exhaust?s.battle.exhaust:s.battle.discard).some(c=>c.uid===999));
 }
});
test("multihit consumes Aegis per hit; piercing bypasses guard; combat growth persists for that copy",()=>{
 const s=battle(),b=s.battle,e=b.enemies[0];e.hp=e.maxHp=300;e.block=3;e.aegis=1;b.hand=[];
 cast(s,"needlechoir");assert.equal(e.hp,294);assert.equal(e.aegis,0);assert.equal(e.block,0);
 e.block=30;cast(s,"wallbreaker");assert.equal(e.hp,285);assert.equal(e.block,30);
 e.block=0;cast(s,"deadcircuit");assert.equal(e.hp,284);cast(s,"deadcircuit");assert.equal(e.hp,280);assert.equal(b.growth[999],6);
});
test("execute cannot instantly kill a Regent, harvest consumes statuses, and Guard conversion spends hero Guard",()=>{
 const s=battle(),b=s.battle,e=b.enemies[0];e.hp=20;e.maxHp=100;e.block=0;b.hand=[];
 cast(s,"slowknife");assert.equal(e.hp,0);assert.equal(s.phase,"reward");
 const boss=battle("vela",0,"boss"),be=boss.battle.enemies[0];be.hp=20;be.maxHp=100;be.aegis=0;boss.battle.hand=[];
 cast(boss,"slowknife");assert.equal(be.hp,15);assert.equal(boss.phase,"battle");
 const t=battle(),tb=t.battle,te=tb.enemies[0];te.hp=te.maxHp=200;te.poison=5;te.burn=4;te.block=0;
 tb.hand=[];cast(t,"rottenfeast");assert.equal(te.hp,185);assert.equal(te.poison+te.burn,0);
 tb.block=20;cast(t,"ironreversal");assert.equal(te.hp,160);assert.equal(tb.block,0);
});
test("Aether debt and guard reservations last exactly one turn, Retain keeps unplayed cards, Exhaust stays removed",()=>{
 const s=battle(),b=s.battle,e=b.enemies[0];e.pattern=[["guard",1]];b.hand=[];b.energy=3;
 cast(s,"borrowedtomorrow","hero");assert.equal(b.energy,7);assert.equal(b.bankEnergy,-3);assert.equal(b.exhaust[0].id,"borrowedtomorrow");
 b.hand=[{id:"sleeper",uid:100}];cast(s,"pocketsteel","hero");assert.equal(b.bankGuard,5);
 D.endTurn(s);assert.equal(b.energy,0);assert.equal(b.block,5);assert.ok(b.hand.some(c=>c.uid===100));assert.equal(b.bankEnergy,0);assert.equal(b.bankGuard,0);
 D.endTurn(s);assert.equal(b.energy,3);assert.equal(b.block,0);assert.ok(![...b.hand,...b.draw,...b.discard].some(c=>c.id==="borrowedtomorrow"));
});
test("Rat Duchess enters with five separate minions, replenishes up to six living foes; summoned rats do not act instantly",()=>{
 const s=battle("vela",1,"elite","ratduchess"),b=s.battle,leader=b.enemies[0];assert.equal(b.enemies.length,6);assert.equal(leader.id,"ratduchess");assert.ok(b.enemies.slice(1).every(e=>e.id==="rat"));
 for(const rat of b.enemies.slice(1))rat.hp=0;leader.pattern=[["summon",2]];
 assert.ok(D.endTurn(s));assert.equal(b.enemies.length,3);assert.ok(b.enemies.slice(1).every(e=>e.step===0));assert.equal(b.fx.some(f=>f.source.startsWith("e-summon-")&&f.kind==="enemyAttack"),false);
 D.endTurn(s);assert.equal(b.enemies.filter(e=>e.hp>0).length,5);
 assert.equal(new Set(b.enemies.map(e=>e.uid)).size,b.enemies.length);
});
test("Bellfounder and Furnace Sovereign spawn constructs; final King's sweep hits the entire party",()=>{
 for(const [type,id] of [["elite","bellfounder"],["boss","furnacesovereign"]]){
  const s=battle("vela",2,type,id),b=s.battle,leader=b.enemies[0];assert.equal(leader.id,id);const n=b.enemies.length;assert.equal(D.intent(leader)[0],"summon");D.endTurn(s);assert.equal(b.enemies.length,n+2);
 }
 const s=battle("vela",4,"boss"),b=s.battle,e=b.enemies[0];assert.equal(e.name,"The Ten-Metre King");assert.equal(D.intent(e)[0],"charge");
 s.allies=D.makeParty(["fox","moth"]);e.pattern=[["sweep",7]];b.block=0;const hp=s.hp;D.endTurn(s);
 assert.equal(s.hp,hp-7);assert.ok(s.allies.every(a=>a.hp===a.maxHp-7));assert.equal(b.fx.filter(f=>f.source===e.uid&&f.kind==="enemyAttack").length,3);
});
test("drain and rally cause persistent, visible intent changes; act scaling and old saves are preserved",()=>{
 const s=battle("vela",3,"elite","boneconductor"),b=s.battle;assert.equal(D.intent(b.enemies[0])[0],"drain");D.endTurn(s);assert.equal(b.energy,2);
 const r=battle("vela",1,"elite","ratduchess"),rb=r.battle;rb.enemies[0].pattern=[["rally",3]];D.endTurn(r);assert.ok(rb.enemies.slice(1).every(e=>e.rally===3));
 const final=battle("vela",4,"boss");const first=battle("vela",0,"boss");assert.ok(final.battle.enemies[0].maxHp>first.battle.enemies[0].maxHp*2);
 const copy=structuredClone(r);copy.version="0.7.0";assert.deepEqual(D.migrateSave(copy).battle,r.battle);
});
