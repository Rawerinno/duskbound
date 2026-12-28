/* Duskbound: Citadel of Embers — original deterministic deckbuilder engine. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Duskbound=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION="0.2.1", MAX_ENERGY=3, FLOORS=16, LANES=5;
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
  echo:C("Unbroken Echo",0,"Skill","Gain 4 guard. Draw 1.",{block:4,draw:1},13,"uncommon"),
  bond:C("Oath of Two",1,"Guard","Grant 11 guard to a party member.",{block:11},13,"uncommon"),
  rally:C("Rallying Spear",1,"Skill","Grant 3 Might.",{might:3},12,"uncommon"),
  lumen:C("Lumen Mend",1,"Skill","Restore 8 HP.",{heal:8},15,"uncommon"),
  haven:C("Aegis Thread",1,"Guard","Grant 7 guard and 1 Focus.",{block:7,focus:1},13,"uncommon"),
  resonance:C("Resonance",1,"Spell","Grant 3 Focus. Draw 1.",{focus:3,draw:1},14,"rare"),
  wing:C("Sheltering Wing",0,"Guard","Grant 4 guard.",{block:4},13,"common"),
  emberlink:C("Emberlink",2,"Skill","Grant 2 Might, 2 Focus and 6 guard.",{might:2,focus:2,block:6},14,"rare"),
  veil:C("Mending Veil",1,"Skill","Restore 4 HP and grant 6 guard.",{heal:4,block:6},15,"uncommon")
};
const HEROES=[
{id:"vela",name:"Vela",title:"The Brasswarden",tag:"Vanguard",art:0,color:"#e4a95c",hp:76,passive:"At each battle’s start, gain 5 guard.",bonus:{block:5},desc:"An oathbound knight carrying the last spark of a fallen sun. Protect the flame. Break the darkness.",deck:["cleave","cleave","cleave","ward","ward","ward","flare","flare","dawn","resolve"]},
{id:"orren",name:"Orren",title:"The Glass Oracle",tag:"Arcane",art:1,color:"#73cfef",hp:62,passive:"Start each battle with 1 Focus.",bonus:{focus:1},desc:"A scholar who sees tomorrow through a thousand splintered reflections. Bend the laws of light.",deck:["prism","prism","prism","mirror","mirror","ward","flare","fracture","refraction","refraction"]},
{id:"nymm",name:"Nymm",title:"The Thornspeaker",tag:"Venom",art:2,color:"#99c98f",hp:66,passive:"Start each opponent with 2 Venom.",bonus:{poison:2},desc:"The wild remembers every wound. Her thorn magic turns time itself into a weapon.",deck:["briar","briar","briar","root","root","root","ward","bloom","remedy","remedy"]},
{id:"irix",name:"Irix",title:"The Moth Saint",tag:"Sustain",art:3,color:"#c4a0f4",hp:64,passive:"Heal 3 HP after each victory.",bonus:{victoryHeal:3},desc:"A silent pilgrim guided by the pale lights between worlds. Sacrifice now to survive the long night.",deck:["omen","omen","omen","shroud","shroud","shroud","requiem","sacrifice","sacrifice","ward"]},
{id:"brann",name:"Brann",title:"The Iron Kiln",tag:"Power",art:4,color:"#e98c69",hp:84,passive:"Start with 1 Might.",bonus:{might:1},desc:"A walking forge containing an ancient fire. Hits hard, withstands punishment, and never cools.",deck:["hammer","hammer","hammer","plate","plate","plate","temper","temper","molten","ward"]},
{id:"selka",name:"Selka",title:"The Red Apothecary",tag:"Combo",art:5,color:"#ec8ba3",hp:60,passive:"Gain 1 extra Aether on the first turn.",bonus:{energy:1},desc:"A quick-fingered chemist with a dangerous curiosity. Chain small experiments into spectacular reactions.",deck:["spark","spark","spark","vial","vial","ward","quicksilver","quicksilver","catalyst","vial"]}];
const ALLIES=[
 {id:"sentinel",name:"Cinder Sentinel",role:"Vanguard",art:12,hp:28,attack:4,type:"Strike",color:"#79d0d1",skill:"Strikes and gains 2 guard."},
 {id:"moth",name:"Violet Wisp",role:"Arcanist",art:13,hp:21,attack:5,type:"Spell",color:"#bca0ed",skill:"Deals spell damage."},
 {id:"fox",name:"Ember Fox",role:"Skirmisher",art:14,hp:22,attack:6,type:"Strike",color:"#f0b066",skill:"Fast precision strikes."},
 {id:"dryad",name:"Verdant Shade",role:"Healer",art:15,hp:24,attack:3,type:"Spell",color:"#a4d6aa",skill:"Heals wounded allies or strikes."}
];
const DEFAULT_PARTY=["sentinel","moth"];
function makeParty(ids=DEFAULT_PARTY){
 const good=[...new Set(Array.isArray(ids)?ids:[])].filter(id=>ALLIES.some(a=>a.id===id)).slice(0,2);
 for(const id of DEFAULT_PARTY.concat(ALLIES.map(a=>a.id)))if(good.length<2&&!good.includes(id))good.push(id);
 return good.map(id=>{const a=ALLIES.find(x=>x.id===id);return {id,uid:"ally-"+id,hp:a.hp,maxHp:a.hp,block:0,might:0,focus:0};});
}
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
 const rows=[
 ["battle","battle","battle","battle","battle"],
 ["battle","cache","battle","shop","battle"],
 ["camp","battle","shop","battle","camp"],
 ["elite","battle","cache","battle","elite"],
 ["battle","camp","shop","camp","battle"],
 ["elite","battle","battle","battle","elite"],
 ["cache","shop","camp","battle","cache"],
 ["battle","elite","battle","elite","battle"],
 ["camp","cache","shop","camp","shop"],
 ["elite","battle","battle","battle","elite"],
 ["battle","shop","cache","camp","battle"],
 ["elite","battle","elite","battle","elite"],
 ["camp","shop","battle","cache","camp"],
 ["elite","battle","elite","battle","elite"],
 ["camp","camp","camp","camp","camp"],
 ["boss"]];
 return rows.map((row,i)=>shuffle(s,[...row]).map((type,j)=>({id:i+"-"+j,row:i,col:j,type,offset:Math.round(rng(s)*10)-5})));
}
function createRun(id,seed=Date.now(),party=DEFAULT_PARTY){
 const hero=HEROES.find(h=>h.id===id);if(!hero)throw Error("Unknown hero");
 const s={version:VERSION,heroId:id,seed:seed>>>0,rng:seed>>>0,hp:hero.hp,maxHp:hero.hp,gold:45,deck:[...hero.deck,"bond","rally","lumen"].map((id,i)=>({id,uid:i+1,up:false})),nextUid:hero.deck.length+4,relics:[],allies:makeParty(party),floor:0,path:[],map:[],phase:"map",battle:null,reward:null,room:null,history:[],victories:0};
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
 const h=hero(s),tier=s.floor,scale=Math.floor(tier/2)*2;
 for(const a of s.allies){a.block=0;a.might=0;a.focus=0;}
 let foes=type==="boss"?[ENEMIES[5]]:type==="elite"?[pick(s,ENEMIES.slice(3,5)),pick(s,ENEMIES.slice(0,3))]:tier>=4&&rng(s)>.45?[pick(s,ENEMIES.slice(0,5)),pick(s,ENEMIES.slice(0,3))]:[pick(s,ENEMIES.slice(0,tier<2?3:5))];
 const enemies=foes.map((e,i)=>({id:e.id,uid:"e"+i,name:e.name,art:e.art,hp:e.hp+(type==="boss"?48:scale),maxHp:e.hp+(type==="boss"?48:scale),block:0,poison:h.bonus.poison||0,burn:0,weak:0,pattern:e.patterns,step:0}));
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
function hostile(e){return !!(e.damage||e.poison||e.burn||e.weak);}
function supportive(e){return !!(e.block||e.heal||e.might||e.focus);}
function targetKind(card){const data=typeof card==="string"?CARDS[card]:cardData(card);if(!data)return null;return hostile(data.effects)?"enemy":supportive(data.effects)?"party":"self";}
function legalTargets(s,uid){
 if(s.phase!=="battle")return [];
 const b=s.battle,c=b.hand.find(x=>x.uid===uid);if(!c||b.energy<cardData(c).cost)return [];
 const kind=targetKind(c);
 return kind==="enemy"?alive(b).map(x=>x.uid):kind==="party"?["hero",...s.allies.filter(a=>a.hp>0).map(a=>a.uid)]:["hero"];
}
function partyUnit(s,uid){return uid==="hero"?null:s.allies.find(a=>a.uid===uid&&a.hp>0);}
function displayName(s,uid){return uid==="hero"?hero(s).name:ALLIES.find(a=>"ally-"+a.id===uid)?.name||s.battle.enemies.find(e=>e.uid===uid)?.name||"Unknown";}
function play(s,uid,targetId){
 if(s.phase!=="battle")return false;const b=s.battle,index=b.hand.findIndex(c=>c.uid===uid);if(index<0)return false;const c=b.hand[index],data=cardData(c),e=data.effects,kind=targetKind(c);
 const allowed=legalTargets(s,uid);if(targetId===undefined)targetId=kind==="enemy"?b.target:"hero";
 if(!allowed.includes(targetId))return false;
 const targets=kind==="enemy"?(e.all?alive(b):alive(b).filter(x=>x.uid===targetId)):[];
 const recipient=kind==="party"?partyUnit(s,targetId):null;
 b.energy-=data.cost;b.hand.splice(index,1);
 if(e.block){if(recipient)recipient.block+=e.block;else b.block+=e.block;}
 if(e.heal){if(recipient)recipient.hp=Math.min(recipient.maxHp,recipient.hp+e.heal);else s.hp=Math.min(s.maxHp,s.hp+e.heal);}
 if(e.self)s.hp=Math.max(0,s.hp-e.self);
 if(e.energy)b.energy+=e.energy;
 for(const t of targets){if(e.damage){const bonus=data.type==="Spell"?b.focus:b.might;damage(t,e.damage+bonus);}t.poison+=e.poison||0;t.burn+=e.burn||0;t.weak+=e.weak||0;}
 if(e.focus){if(recipient)recipient.focus+=e.focus;else b.focus+=e.focus;}
 if(e.might){if(recipient)recipient.might+=e.might;else b.might+=e.might;}
 if(e.draw)draw(s,e.draw);
 b.discard.push(c);
 if(kind==="enemy"&&alive(b).some(t=>t.uid===targetId))b.target=targetId;
 note(s,data.name+" → "+(e.all?"All enemies":displayName(s,targetId))+" · "+describe(e));
 if(!alive(b).some(t=>t.uid===b.target))b.target=alive(b)[0]?.uid||null;
 check(s);return true;
}
function intentTarget(s,e){
 const allies=s.allies.filter(a=>a.hp>0);
 const index=s.battle.enemies.indexOf(e);
 // Deterministic target selection, shared by preview and resolution.
 if(allies.length && (e.step+index+s.floor)%3===1)return allies[(e.step+index)%allies.length].uid;
 return "hero";
}
function allyAction(s,a){
 const b=s.battle,def=ALLIES.find(x=>x.id===a.id);if(!def||a.hp<=0||!alive(b).length)return;
 if(a.id==="dryad"){
   const candidates=[{uid:"hero",hp:s.hp,maxHp:s.maxHp},...s.allies.filter(x=>x.hp>0)].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp);
   const target=candidates[0];if(target&&target.maxHp-target.hp>=5){if(target.uid==="hero")s.hp=Math.min(s.maxHp,s.hp+5+a.focus);else {const unit=partyUnit(s,target.uid);unit.hp=Math.min(unit.maxHp,unit.hp+5+a.focus);}
     note(s,def.name+" restores "+displayName(s,target.uid)+".");return;}
 }
 const target=alive(b).find(e=>e.uid===b.target)||alive(b)[0];
 const hit=damage(target,def.attack+(def.type==="Spell"?a.focus:a.might));if(a.id==="sentinel")a.block+=2;
 note(s,def.name+" hits "+target.name+" · "+hit);
}
function check(s){
 if(s.hp<=0){s.hp=0;s.phase="defeat";return;}
 if(!alive(s.battle).length){s.victories++;const award=s.room.type==="boss"?80:s.room.type==="elite"?42:24;s.gold+=award;s.hp=Math.min(s.maxHp,s.hp+(hero(s).bonus.victoryHeal||0));s.reward={gold:award,cards:shuffle(s,[...POOL]).slice(0,3),relic:s.room.type==="elite"?pick(s,RELICS.filter(r=>!s.relics.includes(r.id)))?.id:null};s.phase="reward";}
}
function endTurn(s){
 if(s.phase!=="battle")return false;const b=s.battle;b.discard.push(...b.hand.splice(0));
 const intentions=new Map(alive(b).map(e=>[e.uid,intentTarget(s,e)]));
 for(const a of s.allies)allyAction(s,a);
 for(const e of alive(b)){
  e.block=0;
  if(e.poison){e.hp=Math.max(0,e.hp-e.poison);note(s,e.name+" suffers "+e.poison+" Venom.");e.poison--;}
  if(e.burn){e.hp=Math.max(0,e.hp-e.burn);note(s,e.name+" suffers "+e.burn+" Scorch.");e.burn=Math.max(0,e.burn-2);}
  if(e.hp===0)continue;
  const [kind,power]=intent(e),targetId=intentions.get(e.uid)||"hero",a=partyUnit(s,targetId),name=a?displayName(s,targetId):hero(s).name;
  if(kind==="attack"){const hit=e.weak?Math.floor(power*.75):power,block=a?a.block:b.block,blocked=Math.min(block,hit),lost=hit-blocked;if(a){a.block-=blocked;a.hp=Math.max(0,a.hp-lost);}else{b.block-=blocked;s.hp=Math.max(0,s.hp-lost);}note(s,e.name+" → "+name+" · "+lost+" HP");}
  if(kind==="guard"){e.block+=power;note(s,e.name+" gains "+power+" guard.");}
  if(kind==="hex"){if(a)a.hp=Math.max(0,a.hp-power);else s.hp=Math.max(0,s.hp-power);note(s,e.name+" drains "+name+" · "+power+" HP");}
  if(e.weak)e.weak--;e.step++;
 }
 check(s);if(s.phase!=="battle")return true;
 b.turn++;b.energy=MAX_ENERGY;b.block=0;for(const a of s.allies)a.block=0;draw(s,5);if(!alive(b).some(e=>e.uid===b.target))b.target=alive(b)[0]?.uid||null;note(s,"Round "+b.turn+" · your move.");return true;
}
function addCard(s,id){if(!CARDS[id])return false;s.deck.push({id,uid:s.nextUid++,up:false});return true;}
function grantRelic(s,id){const r=RELICS.find(r=>r.id===id);if(!r||s.relics.includes(id))return false;s.relics.push(id);if(r.kind==="maxHP"){s.maxHp+=r.amount;s.hp+=r.amount;}return true;}
function leave(s){const was=s.room?.type;s.floor++;s.room=null;s.battle=null;s.reward=null;s.phase=was==="boss"?"victory":"map";return true;}
function reward(s,id=null){if(s.phase!=="reward")return false;if(id&&!s.reward.cards.includes(id))return false;if(id)addCard(s,id);if(s.reward.relic)grantRelic(s,s.reward.relic);return leave(s);}
function rest(s){if(s.phase!=="camp")return false;s.hp=Math.min(s.maxHp,s.hp+Math.ceil(s.maxHp*.30));for(const a of s.allies)a.hp=Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.5));return leave(s);}
function upgrade(s,uid){if(s.phase!=="camp")return false;const c=s.deck.find(c=>c.uid===uid&&!c.up);if(!c)return false;c.up=true;return leave(s);}
function buy(s,id){if(s.phase!=="shop"||!s.shop.includes(id)||s.gold<45)return false;s.gold-=45;addCard(s,id);s.shop=s.shop.filter(x=>x!==id);return true;}
function claim(s){if(s.phase!=="cache")return false;if(s.cache)grantRelic(s,s.cache);else s.gold+=30;return leave(s);}
function exitShop(s){if(s.phase!=="shop")return false;return leave(s);}
function validSave(s){return !!(s&&[VERSION,"0.2.0","0.1.0"].includes(s.version)&&HEROES.some(h=>h.id===s.heroId)&&Array.isArray(s.deck)&&s.deck.every(c=>CARDS[c.id])&&Array.isArray(s.map)&&Array.isArray(s.path)&&["map","battle","reward","camp","shop","cache","victory","defeat"].includes(s.phase)&&Number.isFinite(s.hp)&&s.hp>=0);}
function migrateSave(s){
 if(!validSave(s))return null;
 if(!Array.isArray(s.allies)||s.allies.length!==2)s.allies=makeParty();
 s.version=VERSION;return s;
}
return {VERSION,FLOORS,LANES,CARDS,HEROES,ALLIES,ENEMIES,TYPES,RELICS,createRun,makeParty,hero,available,canEnter,enter,cardData,describe,play,selectTarget,intent,intentTarget,displayName,targetKind,legalTargets,endTurn,reward,rest,upgrade,buy,claim,exitShop,validSave,migrateSave};
});
