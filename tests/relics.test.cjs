const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../game.js");
const extra=D.RELICS.filter(r=>r.id.startsWith("relic-"));
const kind=k=>extra.find(r=>r.kind===k);
const equip=(s,...kinds)=>{s.relics=kinds.map(k=>kind(k).id);return s;};
const battle=(...kinds)=>{const s=equip(D.createRun("vela",181,42),...kinds);assert.ok(D.enter(s,"0-0"));return s;};
test("124 distinct functional relics: all new items collectible and acquisition bonuses applied once",()=>{
 assert.ok(D.RELICS.length>=100);assert.equal(new Set(D.RELICS.map(r=>r.id)).size,D.RELICS.length);
 assert.equal(new Set(D.RELICS.map(r=>r.name)).size,D.RELICS.length);
 assert.ok(new Set(D.RELICS.map(r=>r.kind)).size>=40);
 for(const r of extra){
  assert.ok(r.text&&r.icon&&r.rarity&&r.amount>0);
  const s=D.createRun("vela",1,2),hp=s.maxHp,coins=s.gold;
  s.phase="cache";s.room={type:"cache"};s.cache=r.id;
  assert.ok(D.claim(s));assert.ok(s.relics.includes(r.id));assert.equal(s.relics.length,1);
  assert.equal(s.maxHp,hp+(r.kind==="maxHP"?r.amount:0));
  assert.equal(s.gold,coins+(r.kind==="gainGold"?r.amount:0));
  assert.equal(D.claim(s),false);
 }
});
test("opening relics grant stats, status stacks and bonuses to companions",()=>{
 const s=equip(D.createRun("vela",7,8),"startRegen","openingVenom","openingScorch","openingMark","openingChill","openingFrailty","openingExposed","allyGuard","allyMight","allyRegen","allyAegis");
 s.allies=D.makeParty(["moth"]);assert.ok(D.enter(s,"0-0"));
 const b=s.battle,a=s.allies[0],e=b.enemies[0];
 assert.equal(b.regen,kind("startRegen").amount);
 for(const [k,stat] of [["openingVenom","poison"],["openingScorch","burn"],["openingMark","mark"],["openingChill","chill"],["openingFrailty","weak"],["openingExposed","vulnerable"]])assert.equal(e[stat],kind(k).amount);
 for(const [k,stat] of [["allyGuard","block"],["allyMight","might"],["allyRegen","regen"],["allyAegis","aegis"]])assert.equal(a[stat],kind(k).amount);
});
test("first and third card relics trigger once per turn and third turn relics affect resources",()=>{
 const s=battle("firstCardGuard","firstCardDraw","firstCardHeal","thirdCardGuard","thirdCardDraw","thirdCardEnergy","thirdCardMight","thirdCardHeal","thirdRoundDraw","thirdRoundEnergy","thirdRoundGuard","thirdRoundMight","roundHeal");
 const b=s.battle;s.hp-=20;b.energy=10;b.hand=[1,2,3].map(uid=>({id:"ward",uid:990+uid}));
 const initialHp=s.hp,initialBlock=b.block,initialMight=b.might,ward=D.CARDS.ward.effects.block;
 assert.ok(D.play(s,991,"hero"));assert.equal(b.block,initialBlock+ward+kind("firstCardGuard").amount);assert.equal(b.hand.length,2+kind("firstCardDraw").amount);
 assert.ok(D.play(s,992,"hero"));assert.ok(D.play(s,993,"hero"));
 assert.equal(b.block,initialBlock+3*ward+kind("firstCardGuard").amount+kind("thirdCardGuard").amount);
 assert.equal(s.hp,initialHp+kind("firstCardHeal").amount+kind("thirdCardHeal").amount);
 assert.equal(b.energy,10-3*D.CARDS.ward.cost+kind("thirdCardEnergy").amount);
 assert.equal(b.might,initialMight+kind("thirdCardMight").amount);
 b.turn=2;for(const e of b.enemies)e.pattern=[["guard",1]];
 const hp=s.hp;D.endTurn(s);assert.equal(b.turn,3);assert.equal(b.energy,3+kind("thirdRoundEnergy").amount);assert.equal(D.energyCapacity(s),b.energy);
 assert.equal(b.block,kind("thirdRoundGuard").amount);assert.equal(b.might,initialMight+kind("thirdCardMight").amount+kind("thirdRoundMight").amount);assert.equal(s.hp,hp+kind("roundHeal").amount);
});
test("potion relics and flawless-victory bonuses are applied",()=>{
 const s=battle("potionEnergy","potionHeal","potionGuard","flawlessGold","quickGold","victoryAllyHeal");const b=s.battle;s.hp-=10;s.allies=D.makeParty(["moth"]);s.allies[0].hp-=8;s.potions[0]="aether";
 const hp=s.hp,gold=s.gold,energy=b.energy,block=b.block,allyHp=s.allies[0].hp;
 assert.ok(D.usePotion(s,0,"hero"));assert.equal(s.hp,hp+kind("potionHeal").amount);assert.equal(b.energy,energy+D.POTIONS.aether.effects.energy+kind("potionEnergy").amount);assert.equal(b.block,block+kind("potionGuard").amount);
 b.enemies[0].hp=1;b.hand=[{id:"cleave",uid:998}];assert.ok(D.play(s,998,"e0"));assert.equal(s.phase,"reward");
 assert.equal(s.gold,gold+28+kind("flawlessGold").amount+kind("quickGold").amount);
 assert.equal(s.allies[0].hp,allyHp+kind("victoryAllyHeal").amount);
});
test("Bazaar offers three unowned relics; prices, funds, repeat purchases and old shop saves are safe",()=>{
 const s=D.createRun("vela",18,2);s.relics=[kind("gold").id];s.map[0][0].type="shop";assert.ok(D.enter(s,"0-0"));
 assert.equal(s.shopRelics.length,3);assert.equal(new Set(s.shopRelics).size,3);
 assert.ok(s.shopRelics.every(id=>!s.relics.includes(id)&&Number.isFinite(D.relicPrice(id))));
 const id=s.shopRelics[0],r=D.RELICS.find(r=>r.id===id),price=D.relicPrice(id);s.gold=price-1;assert.equal(D.buyRelic(s,id),false);
 s.gold=price;assert.ok(D.buyRelic(s,id));assert.ok(s.relics.includes(id));assert.equal(s.gold,r.kind==="gainGold"?r.amount:0);assert.ok(!s.shopRelics.includes(id));assert.equal(D.buyRelic(s,id),false);
 delete s.shopRelics;assert.ok(D.migrateSave(s));assert.equal(s.shopRelics.length,3);assert.ok(s.shopRelics.every(id=>!s.relics.includes(id)));
});
test("normal battles can drop regular relics; elites cannot drop owned or legendary relics",()=>{
 let count=0;const ids=new Set();
 for(let seed=0;seed<200;seed++){
  const s=D.createRun("vela",seed,1);s.relics=[extra[0].id];assert.ok(D.enter(s,"0-0"));s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:998}];assert.ok(D.play(s,998,"e0"));if(s.reward.relic){count++;ids.add(s.reward.relic);assert.ok(!s.relics.includes(s.reward.relic));}
 }
 assert.ok(count>=8&&count<=60,count);assert.ok(ids.size>5);
 const s=D.createRun("vela",1,1);s.relics=D.RELICS.filter(r=>!r.regent&&r.id!=="eclipse").map(r=>r.id);s.map[0][0].type="elite";assert.ok(D.enter(s,"0-0"));s.battle.enemies[0].hp=1;s.battle.enemies[0].block=0;s.battle.hand=[{id:"cleave",uid:998}];assert.ok(D.play(s,998,"e0"));assert.equal(s.hp>0,true);assert.equal(s.reward.relic,null);
});
