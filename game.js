/* Duskbound: Citadel of Embers — original deterministic deckbuilder engine. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Duskbound=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION="0.1.0", MAX_ENERGY=3;
const C=(name,cost,type,text,effects,art=12,rarity="common")=>({name,cost,type,text,effects,art,rarity});
const CARDS={
  cleave:C("Sundering Arc",1,"Strike","Deal 7 damage.",{damage:7}),
  ward:C("Ivory Ward",1,"Guard","Gain 6 guard.",{block:6},13),
  flare:C("Solar Brand",1,"Spell","Deal 5 damage. Apply 2 Scorch.",{damage:5,burn:2},14),
  dawn:C("Dawnbreaker",2,"Strike","Deal 17 damage.",{damage:17},12,"rare"),
  resolve:C("Lion's Resolve",1,"Guard","Gain 9 guard. Draw 1.",{block:9,draw:1},13,"uncommon"),
  prism:C("Prism Lash",1,"Spell","Deal 6 damage. Gain 1 Focus.",{damage:6,focus:1},14),
  mirror:C("Mirror Shell",1,"Guard","Gain 5 guard. Draw 1.",{block:5,draw:1},13),
  fracture:C("Fracture Reality",2,"Spell","Deal 11 damage to all enemies.",{damage:11,all:true},14,"rare"),
  refraction:C("Refraction",0,"Skill","Draw 2. Lose 2 HP.",{draw:2,self:2},14,"uncommon"),
  briar:C("Briar Needle",1,"Strike","Deal 4 damage. Apply 4 Venom.",{damage:4,poison:4},12),
  root:C("Rootbound",1,"Guard","Gain 7 guard. Apply 1 Venom.",{block:7,poison:1},13),
  bloom:C("Midnight Bloom",2,"Spell","Apply 7 Venom to all enemies.",{poison:7,all:true},14,"rare"),
  remedy:C("Wild Remedy",1,"Skill","Heal 5 HP. Gain 3 guard.",{heal:5,block:3},15,"uncommon"),
  omen:C("Pale Omen",1,"Spell","Deal 6 damage. Apply 1 Frailty.",{damage:6,weak:1},14),
  shroud:C("Moth Shroud",1,"Guard","Gain 7 guard.",{block:7},13),
  requiem:C("Ashen Requiem",2,"Spell","Deal 13 damage. Heal 4 HP.",{damage:13,heal:4},14,"rare"),
  sacrifice:C("Candle Pact",0,"Skill","Lose 3 HP. Gain 1 Aether and draw 1.",{self:3,energy:1,draw:1},15,"uncommon"),
  hammer:C("Anvil Fall",1,"Strike","Deal 9 damage.",{damage:9}),
  plate:C("Forgeplate",1,"Guard","Gain 8 guard.",{block:8},13),
  molten:C("Molten Verdict",2,"Strike","Deal 16 damage. Apply 3 Scorch.",{damage:16,burn:3},12,"rare"),
  temper:C("Temper Steel",1,"Skill","Gain 2 Might. Gain 3 guard.",{might:2,block:3},13,"uncommon"),
  spark:C("Crimson Flash",1,"Strike","Deal 7 damage. Draw 1.",{damage:7,draw:1}),
  vial:C("Distilled Mist",1,"Skill","Gain 5 guard. Gain 1 Focus.",{block:5,focus:1},15),
  catalyst:C("Catalyst Burst",2,"Spell","Deal 12 damage to all. Apply 2 Venom.",{damage:12,all:true,poison:2},14,"rare"),
  quicksilver:C("Quicksilver",0,"Skill","Gain 1 Aether. Draw 1.",{energy:1,draw:1},15,"uncommon"),
  pulse:C("Astral Pulse",1,"Spell","Deal 8 damage to all enemies.",{damage:8,all:true},14,"uncommon"),
  riposte:C("Silver Riposte",1,"Strike","Deal 10 damage. Gain 3 guard.",{damage:10,block:3},12,"uncommon"),
  sanctuary:C("Star Sanctuary",2,"Guard","Gain 18 guard. Heal 3 HP.",{block:18,heal:3},13,"rare"),
  hallow:C("Hallowed Ember",1,"Spell","Apply 4 Scorch. Draw 1.",{burn:4,draw:1},14,"uncommon"),
  draught:C("Ember Draught",1,"Skill","Heal 6 HP. Draw 1.",{heal:6,draw:1},15,"uncommon"),
  echo:C("Unbroken Echo",0,"Skill","Gain 4 guard. Draw 1.",{block:4,draw:1},13,"uncommon")
};
const HEROES=[
{id:"vela",name:"Vela",title:"The Brasswarden",tag:"Vanguard",art:0,color:"#e4a95c",hp:76,passive:"At each battle’s start, gain 5 guard.",bonus:{block:5},desc:"An oathbound knight carrying the last spark of a fallen sun. Protect the flame. Break the darkness.",deck:["cleave","cleave","cleave","ward","ward","ward","flare","flare","dawn","resolve"]},
{id:"orren",name:"Orren",title:"The Glass Oracle",tag:"Arcane",art:1,color:"#73cfef",hp:62,passive:"Start each battle with 1 Focus.",bonus:{focus:1},desc:"A scholar who sees tomorrow through a thousand splintered reflections. Bend the laws of light.",deck:["prism","prism","prism","mirror","mirror","ward","flare","fracture","refraction","refraction"]},
{id:"nymm",name:"Nymm",title:"The Thornspeaker",tag:"Venom",art:2,color:"#99c98f",hp:66,passive:"Start each opponent with 2 Venom.",bonus:{poison:2},desc:"The wild remembers every wound. Her thorn magic turns time itself into a weapon.",deck:["briar","briar","briar","root","root","root","ward","bloom","remedy","remedy"]},
{id:"irix",name:"Irix",title:"The Moth Saint",tag:"Sustain",art:3,color:"#c4a0f4",hp:64,passive:"Heal 3 HP after each victory.",bonus:{victoryHeal:3},desc:"A silent pilgrim guided by the pale lights between worlds. Sacrifice now to survive the long night.",deck:["omen","omen","omen","shroud","shroud","shroud","requiem","sacrifice","sacrifice","ward"]},
{id:"brann",name:"Brann",title:"The Iron Kiln",tag:"Power",art:4,color:"#e98c69",hp:84,passive:"Start with 1 Might.",bonus:{might:1},desc:"A walking forge containing an ancient fire. Hits hard, withstands punishment, and never cools.",deck:["hammer","hammer","hammer","plate","plate","plate","temper","temper","molten","ward"]},
{id:"selka",name:"Selka",title:"The Red Apothecary",tag:"Combo",art:5,color:"#ec8ba3",hp:60,passive:"Gain 1 extra Aether on the first turn.",bonus:{energy:1},desc:"A quick-fingered chemist with a dangerous curiosity. Chain small experiments into spectacular reactions.",deck:["spark","spark","spark","vial","vial","ward","quicksilver","quicksilver","catalyst","vial"]}];
const ENEMIES=[
{id:"thorn",name:"Bramble Revenant",art:6,hp:31,patterns:[["attack",8],["guard",7],["attack",12]],desc:"An ancient hedge bound by a curse."},
{id:"crab",name:"Azure Shellback",art:7,hp:34,patterns:[["guard",9],["attack",10],["attack",13]],desc:"A subterranean beast with cobalt armor."},
{id:"ferry",name:"Pale Ferryman",art:8,hp:39,patterns:[["attack",9],["hex",2],["attack",14]],desc:"Collects the memories of lost travelers."},
{id:"wyrm",name:"Cinder Wyvern",art:9,hp:48,patterns:[["attack",13],["guard",10],["attack",17]],desc:"A predator born in molten glass."},
{id:"serpent",name:"Astral Serpent",art:10,hp:42,patterns:[["attack",11],["hex",2],["attack",15]],desc:"Slides between fractured constellations."},
{id:"monarch",name:"The Sunless Regent",art:11,hp:112,patterns:[["attack",17],["guard",15],["hex",3],["attack",24]],desc:"The crowned hollow at the heart of the citadel."}];
const TYPES={battle:{name:"Skirmish",icon:"⚔"},elite:{name:"Elite",icon:"✦"},camp:{name:"Sanctum",icon:"♨"},shop:{name:"Bazaar",icon:"◈"},cache:{name:"Relic vault",icon:"◇"},boss:{name:"Regent",icon:"♛"}};
const RELICS=[{id:"amber",name:"Amber Heart",text:"+5 maximum HP and heal 5.",kind:"maxHP",amount:5},{id:"lantern",name:"Ghost Lantern",text:"Gain 3 guard at each battle’s start.",kind:"guard",amount:3},{id:"talisman",name:"Sunstone Talisman",text:"Gain 1 Might at each battle’s start.",kind:"might",amount:1},{id:"ink",name:"Oracle Ink",text:"Draw 1 additional card on the first turn.",kind:"draw",amount:1}];
const POOL=Object.keys(CARDS);
function rng(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function pick(s,a){return a[Math.floor(rng(s)*a.length)];}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeMap(s){
 const rows=[["battle","battle","battle"],["battle","cache","battle"],["camp","battle","shop"],["elite","battle","elite"],["cache","camp","shop"],["battle","elite","battle"],["camp","camp","camp"],["boss"]];
 return rows.map((row,i)=>shuffle(s,[...row]).map((type,j)=>({id:i+"-"+j,row:i,col:j,type,offset:Math.round(rng(s)*10)-5})));
}
function createRun(id,seed=Date.now()){
 const hero=HEROES.find(h=>h.id===id);if(!hero)throw Error("Unknown hero");
 const s={version:VERSION,heroId:id,seed:seed>>>0,rng:seed>>>0,hp:hero.hp,maxHp:hero.hp,gold:45,deck:hero.deck.map((id,i)=>({id,uid:i+1,up:false})),nextUid:hero.deck.length+1,relics:[],floor:0,path:[],map:[],phase:"map",battle:null,reward:null,room:null,history:[],victories:0};
 s.map=makeMap(s);return s;
}
function hero(s){return HEROES.find(h=>h.id===s.heroId);}
function canEnter(s,node){if(s.phase!=="map"||node.row!==s.floor)return false;const prev=s.path.at(-1);return !prev||node.type==="boss"||Math.abs(node.col-Number(prev.split("-")[1]))<=1;}
function relicSum(s,kind){return s.relics.map(id=>RELICS.find(r=>r.id===id)).filter(r=>r?.kind===kind).reduce((a,r)=>a+r.amount,0);}
function available(s){return s.map[s.floor]?.filter(n=>canEnter(s,n))||[];}
function enter(s,id){
 const node=s.map.flat().find(n=>n.id===id);if(!node||!canEnter(s,node))return false;
 s.path.push(id);s.room=node;s.history.push(TYPES[node.type].name+" · chamber "+(s.floor+1));
 if(["battle","elite","boss"].includes(node.type)){beginBattle(s,node.type);return true;}
 if(node.type==="camp")s.phase="camp";
 if(node.type==="shop"){s.phase="shop";s.shop=shuffle(s,[...POOL]).slice(0,4);}
 if(node.type==="cache"){s.phase="cache";s.cache=pick(s,RELICS.filter(r=>!s.relics.includes(r.id)))?.id||null;}
 return true;
}
function beginBattle(s,type){
 const h=hero(s),tier=s.floor;
 let foes=type==="boss"?[ENEMIES[5]]:type==="elite"?[pick(s,ENEMIES.slice(3,5)),pick(s,ENEMIES.slice(0,3))]:tier>=3&&rng(s)>.52?[pick(s,ENEMIES.slice(0,5)),pick(s,ENEMIES.slice(0,3))]:[pick(s,ENEMIES.slice(0,tier<2?3:5))];
 const enemies=foes.map((e,i)=>({id:e.id,uid:"e"+i,name:e.name,art:e.art,hp:e.hp+(type==="boss"?0:tier*2),maxHp:e.hp+(type==="boss"?0:tier*2),block:0,poison:h.bonus.poison||0,burn:0,weak:0,pattern:e.patterns,step:0}));
 s.battle={enemies,turn:1,energy:MAX_ENERGY+(h.bonus.energy||0),block:(h.bonus.block||0)+relicSum(s,"guard"),might:(h.bonus.might||0)+relicSum(s,"might"),focus:h.bonus.focus||0,draw:shuffle(s,s.deck.map(c=>({...c}))),discard:[],hand:[],target:enemies[0].uid,log:["The chamber stirs. Your move."]};s.phase="battle";draw(s,5+relicSum(s,"draw"));
}
function draw(s,n){const b=s.battle;for(let i=0;i<n;i++){if(b.hand.length>=10)break;if(!b.draw.length){if(!b.discard.length)break;b.draw=shuffle(s,b.discard.splice(0));}b.hand.push(b.draw.pop());}}
function cardData(card){const base=CARDS[card.id];if(!card.up)return base;const e={...base.effects};for(const key of ["damage","block"])if(e[key])e[key]+=3;for(const key of ["poison","burn","heal"])if(e[key])e[key]+=2;if(!["damage","block","poison","burn","heal"].some(k=>e[k])){if(e.draw)e.draw++;else if(e.energy)e.energy++;else if(e.might)e.might++;else if(e.focus)e.focus++;}return {...base,name:base.name+" +",effects:e,text:describe(e)};}
function describe(e){return [e.damage&&"Deal "+e.damage+" damage"+(e.all?" to all":""),e.block&&"Gain "+e.block+" guard",e.poison&&"Apply "+e.poison+" Venom"+(e.all?" to all":""),e.burn&&"Apply "+e.burn+" Scorch"+(e.all?" to all":""),e.weak&&"Apply "+e.weak+" Frailty",e.heal&&"Heal "+e.heal+" HP",e.draw&&"Draw "+e.draw,e.energy&&"Gain "+e.energy+" Aether",e.might&&"Gain "+e.might+" Might",e.focus&&"Gain "+e.focus+" Focus",e.self&&"Lose "+e.self+" HP"].filter(Boolean).join(". ")+ ".";}
function alive(b){return b.enemies.filter(e=>e.hp>0);}
function damage(e,n){const blocked=Math.min(e.block,n);e.block-=blocked;e.hp=Math.max(0,e.hp-(n-blocked));return n-blocked;}
function note(s,msg){s.battle.log.unshift(msg);s.battle.log=s.battle.log.slice(0,18);}
function intent(e){return e.pattern[e.step%e.pattern.length];}
function selectTarget(s,uid){if(s.phase!=="battle"||!alive(s.battle).some(e=>e.uid===uid))return false;s.battle.target=uid;return true;}
function play(s,uid,targetId=s.battle?.target){
 if(s.phase!=="battle")return false;const b=s.battle,index=b.hand.findIndex(c=>c.uid===uid);if(index<0)return false;const c=b.hand[index],data=cardData(c),e=data.effects;if(b.energy<data.cost)return false;
 const targets=e.all?alive(b):alive(b).filter(x=>x.uid===targetId);
 if((e.damage||e.poison||e.burn||e.weak)&&!targets.length)return false;
 b.energy-=data.cost;b.hand.splice(index,1); // played card enters discard after draw so cannot instantly redraw itself
 if(e.block)b.block+=e.block;if(e.heal)s.hp=Math.min(s.maxHp,s.hp+e.heal);if(e.self)s.hp=Math.max(0,s.hp-e.self);
 if(e.energy)b.energy+=e.energy;
 for(const t of targets){if(e.damage){const bonus=data.type==="Spell"?b.focus:b.might;damage(t,e.damage+bonus);}t.poison+=e.poison||0;t.burn+=e.burn||0;t.weak+=e.weak||0;}
 if(e.focus)b.focus+=e.focus;if(e.might)b.might+=e.might;if(e.draw)draw(s,e.draw);b.discard.push(c);note(s,data.name+" · "+describe(e));
 if(!alive(b).some(t=>t.uid===b.target))b.target=alive(b)[0]?.uid||null;
 check(s);return true;
}
function check(s){
 if(s.hp<=0){s.hp=0;s.phase="defeat";return;}
 if(!alive(s.battle).length){s.victories++;const award=s.room.type==="boss"?80:s.room.type==="elite"?42:24;s.gold+=award;s.hp=Math.min(s.maxHp,s.hp+(hero(s).bonus.victoryHeal||0));s.reward={gold:award,cards:shuffle(s,[...POOL]).slice(0,3),relic:s.room.type==="elite"?pick(s,RELICS.filter(r=>!s.relics.includes(r.id)))?.id:null};s.phase="reward";}
}
function endTurn(s){
 if(s.phase!=="battle")return false;const b=s.battle;b.discard.push(...b.hand.splice(0));
 for(const e of alive(b)){
  e.block=0;
  if(e.poison){e.hp=Math.max(0,e.hp-e.poison);note(s,e.name+" suffers "+e.poison+" Venom.");e.poison--;}
  if(e.burn){e.hp=Math.max(0,e.hp-e.burn);note(s,e.name+" suffers "+e.burn+" Scorch.");e.burn=Math.max(0,e.burn-2);}
  if(e.hp===0)continue;
  const [kind,power]=intent(e);if(kind==="attack"){const hit=e.weak?Math.floor(power*.75):power,blocked=Math.min(b.block,hit);b.block-=blocked;s.hp=Math.max(0,s.hp-(hit-blocked));note(s,e.name+" strikes for "+(hit-blocked)+" HP.");}
  if(kind==="guard"){e.block+=power;note(s,e.name+" gains "+power+" guard.");}
  if(kind==="hex"){s.hp=Math.max(0,s.hp-power);note(s,e.name+" siphons "+power+" HP through guard.");}
  if(e.weak)e.weak--;e.step++;
 }
 check(s);if(s.phase!=="battle")return true;
 b.turn++;b.energy=MAX_ENERGY;b.block=0;draw(s,5);if(!alive(b).some(e=>e.uid===b.target))b.target=alive(b)[0]?.uid||null;note(s,"Round "+b.turn+" · your move.");return true;
}
function addCard(s,id){if(!CARDS[id])return false;s.deck.push({id,uid:s.nextUid++,up:false});return true;}
function grantRelic(s,id){const r=RELICS.find(r=>r.id===id);if(!r||s.relics.includes(id))return false;s.relics.push(id);if(r.kind==="maxHP"){s.maxHp+=r.amount;s.hp+=r.amount;}return true;}
function leave(s){const was=s.room?.type;s.floor++;s.room=null;s.battle=null;s.reward=null;s.phase=was==="boss"?"victory":"map";return true;}
function reward(s,id=null){if(s.phase!=="reward")return false;if(id&&!s.reward.cards.includes(id))return false;if(id)addCard(s,id);if(s.reward.relic)grantRelic(s,s.reward.relic);return leave(s);}
function rest(s){if(s.phase!=="camp")return false;s.hp=Math.min(s.maxHp,s.hp+Math.ceil(s.maxHp*.30));return leave(s);}
function upgrade(s,uid){if(s.phase!=="camp")return false;const c=s.deck.find(c=>c.uid===uid&&!c.up);if(!c)return false;c.up=true;return leave(s);}
function buy(s,id){if(s.phase!=="shop"||!s.shop.includes(id)||s.gold<45)return false;s.gold-=45;addCard(s,id);s.shop=s.shop.filter(x=>x!==id);return true;}
function claim(s){if(s.phase!=="cache")return false;if(s.cache)grantRelic(s,s.cache);else s.gold+=30;return leave(s);}
function exitShop(s){if(s.phase!=="shop")return false;return leave(s);}
function validSave(s){return !!(s&&s.version===VERSION&&HEROES.some(h=>h.id===s.heroId)&&Array.isArray(s.deck)&&s.deck.every(c=>CARDS[c.id])&&Array.isArray(s.map)&&Array.isArray(s.path)&&["map","battle","reward","camp","shop","cache","victory","defeat"].includes(s.phase)&&Number.isFinite(s.hp)&&s.hp>=0);}
return {VERSION,CARDS,HEROES,ENEMIES,TYPES,RELICS,createRun,hero,available,canEnter,enter,cardData,describe,play,selectTarget,intent,endTurn,reward,rest,upgrade,buy,claim,exitShop,validSave};
});
