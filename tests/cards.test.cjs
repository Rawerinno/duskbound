const test=require("node:test"),assert=require("node:assert/strict"),D=require("../game.js");
test("275 cards include 27 discoveries per champion, all unique and with playable effects",()=>{
 assert.equal(Object.keys(D.CARDS).length,275);
 const exclusive=Object.entries(D.CARDS).filter(([,c])=>c.hero);assert.equal(exclusive.length,162);
 assert.equal(new Set(Object.values(D.CARDS).map(c=>c.name)).size,275);
 const keys=new Set(["damage","block","heal","poison","burn","weak","draw","energy","might","self","vulnerable","mark","chill","thorns","regen","aegis","drain","all","hits","pierce","execute","harvest","growth","guardStrike","perHand","perDiscard","perFoe","perMissing","gold","loseGold","redraw","bankEnergy","bankGuard","spendEnergy","retain","exhaust"]);
 for(const h of D.HEROES){const cards=exclusive.filter(([,c])=>c.hero===h.id);assert.equal(cards.length,27);assert.deepEqual(cards.reduce((a,[,c])=>(a[c.rarity]++,a),{common:0,uncommon:0,rare:0}),{common:9,uncommon:11,rare:7});
  for(const [id,c] of cards){
   assert.ok(c.text&&c.artRef&&D.CARDS[c.artRef]);assert.ok(c.cost>=0&&c.cost<=3);assert.ok(Object.keys(c.effects).every(k=>keys.has(k)));assert.notDeepEqual(D.cardData({id,up:true}).effects,c.effects);
   const s=D.createRun(h.id,297);D.enter(s,"0-0");s.battle.enemies[0].hp=s.battle.enemies[0].maxHp=200;s.battle.hand=[{id,uid:999,up:false}];s.battle.energy=20;const targets=D.legalTargets(s,999);assert.ok(targets.length,id);assert.ok(D.play(s,999,targets[0]),id);assert.ok((c.effects.exhaust?s.battle.exhaust:s.battle.discard).some(x=>x.uid===999),id);assert.ok(Number.isFinite(s.hp));
  }
 }
});
test("chamber rewards and shop offers always feature one exclusive and never offer rival exclusives",()=>{
 for(const h of D.HEROES)for(let seed=1;seed<8;seed++){
  const a=D.createRun(h.id,seed,44);D.enter(a,"0-0");a.battle.enemies[0].hp=1;a.battle.energy=3;a.battle.hand=[{id:"cleave",uid:999}];assert.ok(D.play(a,999,a.battle.enemies[0].uid));
  assert.equal(a.phase,"reward");
  for(const list of [a.reward.cards]){
   assert.equal(new Set(list).size,list.length);assert.equal(list.length,3);assert.ok(list.some(id=>D.CARDS[id].hero===h.id));assert.ok(list.every(id=>!D.CARDS[id].hero||D.CARDS[id].hero===h.id));
  }
  const b=D.createRun(h.id,seed,44);b.map[0][0].type="shop";b.demonRng=1234;assert.ok(D.enter(b,"0-0"));assert.equal(b.shop.length,4);assert.equal(new Set(b.shop).size,4);assert.ok(b.shop.some(id=>D.CARDS[id].hero===h.id));assert.ok(b.shop.every(id=>!D.CARDS[id].hero||D.CARDS[id].hero===h.id));
 }
});
test("event and rare site card gains respect champion and rarity",()=>{
 for(const h of D.HEROES)for(const e of [...D.EVENTS,...D.LOOMS])for(let i=0;i<e.choices.length;i++){
  const s=D.createRun(h.id,112,3);s.phase=D.LOOMS.some(x=>x.id===e.id)?"loom":"event";s.event=e.id;s.room={type:s.phase};s.gold=999;s.hp=s.maxHp;
  if(!D.canChoose(s,i))continue;
  const before=new Set(s.deck.map(c=>c.uid));assert.ok(D.chooseEvent(s,i));
  for(const c of s.deck.filter(c=>!before.has(c.uid)))assert.ok(!D.CARDS[c.id].hero||D.CARDS[c.id].hero===h.id);
 }
});
