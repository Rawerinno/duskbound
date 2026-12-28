/* Duskbound: Citadel of Embers — original deterministic deckbuilder engine. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Duskbound=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION="0.4.0", MAX_ENERGY=3, FLOORS=16, LANES=5;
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
function makeParty(ids=[]){
 return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>ALLIES.some(a=>a.id===id)).slice(0,2).map(id=>{const a=ALLIES.find(x=>x.id===id);return {id,uid:"ally-"+id,hp:a.hp,maxHp:a.hp,block:0,might:0,focus:0};});
}
const ENEMIES=[
{id:"thorn",name:"Bramble Revenant",art:6,hp:31,patterns:[["attack",8],["guard",7],["attack",12]],desc:"An ancient hedge bound by a curse."},
{id:"crab",name:"Azure Shellback",art:7,hp:34,patterns:[["guard",9],["attack",10],["attack",13]],desc:"A subterranean beast with cobalt armor."},
{id:"ferry",name:"Pale Ferryman",art:8,hp:39,patterns:[["attack",9],["hex",2],["attack",14]],desc:"Collects the memories of lost travelers."},
{id:"wyrm",name:"Cinder Wyvern",art:9,hp:48,patterns:[["attack",13],["guard",10],["attack",17]],desc:"A predator born in molten glass."},
{id:"serpent",name:"Astral Serpent",art:10,hp:42,patterns:[["attack",11],["hex",2],["attack",15]],desc:"Slides between fractured constellations."},
{id:"monarch",name:"The Sunless Regent",art:11,hp:112,patterns:[["attack",17],["guard",15],["hex",3],["attack",24]],desc:"The crowned hollow at the heart of the citadel."}];
// Dedicated enemies: none of these monsters can appear in a standard Chamber.
const ELITES=[
 {id:"justiciar",name:"Ashen Justiciar",art:16,hp:79,patterns:[["attack",17],["guard",19],["attack",25],["attack",13]],desc:"An executioner forged from the last ashes of the citadel."},
 {id:"matriarch",name:"Veil Matriarch",art:17,hp:71,patterns:[["hex",7],["attack",20],["guard",15],["attack",24]],desc:"A spectral weaver that feeds on forgotten souls."},
 {id:"colossus",name:"Obsidian Colossus",art:18,hp:91,patterns:[["guard",22],["attack",23],["attack",14],["attack",28]],desc:"An ancient beast whose obsidian shell hides a restless heart."}
];
const TYPES={battle:{name:"Chamber",icon:"⚔"},event:{name:"Event",icon:"?"},elite:{name:"Elite",icon:"✦"},camp:{name:"Sanctum",icon:"♨"},shop:{name:"Bazaar",icon:"◈"},cache:{name:"Relic vault",icon:"◇"},loom:{name:"Eclipse Loom",icon:"☾"},boss:{name:"Regent",icon:"♛"}};
const RELICS=[
{id:"amber",name:"Amber Heart",text:"+5 maximum HP and heal 5.",kind:"maxHP",amount:5},
{id:"lantern",name:"Ghost Lantern",text:"Gain 3 guard at each battle’s start.",kind:"guard",amount:3},
{id:"talisman",name:"Sunstone Talisman",text:"Gain 1 Might at each battle’s start.",kind:"might",amount:1},
{id:"ink",name:"Oracle Ink",text:"Draw 1 additional card on the first turn.",kind:"draw",amount:1},
{id:"mirror",name:"Broken Halo",text:"Start each battle with 1 Focus.",kind:"focus",amount:1},
{id:"bastion",name:"Last Bastion",text:"Gain 2 Guard at the start of every round.",kind:"roundGuard",amount:2},
{id:"coin",name:"Hollow Coin",text:"+8 embers after each victory.",kind:"gold",amount:8},
{id:"seed",name:"Nightseed",text:"Heal 2 HP after every victory.",kind:"heal",amount:2},
{id:"eclipse",name:"Eclipse Sigil",text:"From the Loom: +1 Aether on the first turn of every battle.",kind:"energy",amount:1}
];
const QUESTS=[
{id:"bulwark",ally:"sentinel",name:"Hold the Last Gate",goal:"Generate 26 Guard in a single turn.",metric:"roundGuard",target:26,mode:"max"},
{id:"flawless",ally:"sentinel",name:"Untouched Oath",goal:"Win three battles without losing any hero HP.",metric:"flawless",target:3},
{id:"warder",ally:"sentinel",name:"Shield of the Lost",goal:"Absorb 90 incoming damage with Guard.",metric:"blocked",target:90},
{id:"cascade",ally:"moth",name:"Spellweaver's Trial",goal:"Play four cards in one turn on four occasions.",metric:"chainRounds",target:4},
{id:"hexer",ally:"moth",name:"The Violet Constellation",goal:"Apply 40 total Venom, Scorch or Frailty.",metric:"afflict",target:40},
{id:"collector",ally:"moth",name:"Fragments of a Dream",goal:"Obtain six new cards.",metric:"cards",target:6},
{id:"burst",ally:"fox",name:"Ember Pursuit",goal:"Deal 40 actual damage in one turn.",metric:"roundDamage",target:40,mode:"max"},
{id:"swift",ally:"fox",name:"Strike Before Dawn",goal:"Win four encounters within three rounds each.",metric:"swift",target:4},
{id:"elitehunt",ally:"fox",name:"Hunter of Crowns",goal:"Defeat two elite encounters.",metric:"elites",target:2},
{id:"wander",ally:"dryad",name:"Roots of the Forgotten",goal:"Visit all five non-combat room types.",metric:"explore",target:5,mode:"max"},
{id:"mercy",ally:"dryad",name:"Life from Ashes",goal:"Restore 55 actual HP (cards, rooms or relics).",metric:"healed",target:55},
{id:"curious",ally:"dryad",name:"Secrets Beneath the Stone",goal:"Resolve four mysterious events.",metric:"events",target:4}
];
const E=(id,name,art,desc,choices)=>({id,name,art,desc,choices});
const O=(name,detail,effects)=>({name,detail,effects});
const EVENTS=[
E("wishing","The Wishing Well","lumen","A whisper rises from a well filled with fallen stars.",[O("Offer 18 embers","Heal 15 HP",{cost:18,heal:15}),O("Reach into the void","50%: relic; otherwise lose 8 HP",{chance:.5,win:{relic:true},lose:{hp:-8}}),O("Pass in silence","Nothing changes",{})]),
E("smith","The Blind Smith","hammer","A smith listens to your deck like a ringing anvil.",[O("Pay the smith","25 embers · upgrade a random card",{cost:25,upgrade:1}),O("Gift your blood","Lose 7 HP · gain a rare card",{hp:-7,rare:true}),O("Leave","",{})]),
E("mirror","Hall of Unwritten Faces","mirror","One reflection offers a life you never lived.",[O("Accept the reflection","Lose 4 max HP · upgrade 2 cards",{maxHp:-4,upgrade:2}),O("Shatter the glass","Gain 30 embers",{gold:30}),O("Walk away","",{})]),
E("caravan","The Lost Caravan","rally","A stranded merchant offers a wager on the next road.",[O("Deliver the satchel","50%: +60 embers; otherwise lose 15",{chance:.5,win:{gold:60},lose:{gold:-15}}),O("Buy provisions","20 embers · heal 20 HP",{cost:20,heal:20}),O("Decline","",{})]),
E("moth","A Thousand Paper Wings","shroud","A paper moth lands on your wrist, carrying a hidden prophecy.",[O("Read the wings","Gain an uncommon card",{uncommon:true}),O("Burn the prophecy","Lose 5 HP · gain 40 embers",{hp:-5,gold:40}),O("Release the moth","Heal 5 HP",{heal:5})]),
E("crypt","The Sleeping Crypt","omen","Something moves beneath a coffin etched with gold.",[O("Open the coffin","55%: relic; otherwise lose 12 HP",{chance:.55,win:{relic:true},lose:{hp:-12}}),O("Seal it with embers","15 embers · heal 12 HP",{cost:15,heal:12}),O("Leave the dead","",{})]),
E("garden","Garden of Glass","root","Flowers grow through a shattered glass roof.",[O("Harvest the petals","Heal 12 HP",{heal:12}),O("Plant a memory","Lose 6 HP · +6 max HP",{hp:-6,maxHp:6}),O("Prune your deck","Remove one random basic card",{remove:1})]),
E("altar","The Hungry Altar","sacrifice","The altar asks for a piece of your future.",[O("Accept the bargain","Lose 10 HP · gain a relic",{hp:-10,relic:true}),O("Offer a card","Remove one random card · gain 25 embers",{remove:1,gold:25}),O("Refuse","",{})]),
E("oracle","The Oracle of Smoke","prism","Two futures shimmer in the smoke, neither certain.",[O("Follow the golden future","60%: rare card; otherwise lose 6 HP",{chance:.6,win:{rare:true},lose:{hp:-6}}),O("Seek a safer future","Gain 15 embers and heal 6",{gold:15,heal:6}),O("Choose your own path","",{})]),
E("vault","The Misplaced Key","bond","A strange key glows under a cracked statue.",[O("Unlock the secret","30 embers · gain a relic",{cost:30,relic:true}),O("Sell the key","Gain 35 embers",{gold:35}),O("Keep walking","",{})]),
E("fire","Ashen Pilgrim","flare","A pilgrim asks you to share your flame.",[O("Share your vitality","Lose 5 HP · upgrade a random card",{hp:-5,upgrade:1}),O("Offer embers","20 embers · +5 max HP",{cost:20,maxHp:5}),O("Listen to the prayer","Heal 5 HP",{heal:5})]),
E("echo","The Echo Market","echo","The market trades memories, not money.",[O("Trade a memory","Remove a random basic card · +20 embers",{remove:1,gold:20}),O("Buy an echo","25 embers · gain two uncommon cards",{cost:25,uncommon:2}),O("Do not trade","",{})]),
E("storm","The Lightning Stair","spark","The stairs crackle with living lightning.",[O("Sprint through","70%: upgrade two cards; otherwise lose 10 HP",{chance:.7,win:{upgrade:2},lose:{hp:-10}}),O("Ground the current","15 embers · gain a rare card",{cost:15,rare:true}),O("Wait for it to pass","",{})]),
E("beast","The Caged Beast","molten","A wounded creature watches you from a cage.",[O("Break its chains","Lose 7 HP · receive a relic",{hp:-7,relic:true}),O("Treat its wounds","15 embers · heal 10 HP and gain 12 embers",{cost:15,heal:10,gold:12}),O("Leave it","",{})]),
E("clock","Clockwork Chapel","quicksilver","A clock counts backwards with every heartbeat.",[O("Wind the clock","Upgrade a card, lose 5 HP",{upgrade:1,hp:-5}),O("Sell the mechanism","Gain 25 embers",{gold:25}),O("Turn it off","Heal 8 HP",{heal:8})]),
E("river","The Black River","requiem","A ferryman offers a passage across a river of memories.",[O("Pay the ferryman","20 embers · gain a rare card",{cost:20,rare:true}),O("Cross alone","50%: 45 embers; otherwise lose 8 HP",{chance:.5,win:{gold:45},lose:{hp:-8}}),O("Remain on this shore","",{})]),
E("statue","The Kneeling Colossus","plate","A stone giant offers its last breath.",[O("Receive the breath","Gain 4 max HP and heal 8",{maxHp:4,heal:8}),O("Take its crown","Lose 6 HP · gain 45 embers",{hp:-6,gold:45}),O("Kneel in return","Upgrade one random card",{upgrade:1})]),
E("fate","The Thread of Fate","resonance","A strand of your future hangs across the passage.",[O("Cut the thread","Remove a random basic card and heal 5",{remove:1,heal:5}),O("Tie a knot","Lose 5 max HP · gain two rare cards",{maxHp:-5,rare:2}),O("Leave fate untouched","",{})])
];
const LOOM=E("loom","The Eclipse Loom","fracture","A living eclipse spins lost futures into silver threads. Choose one destiny; the Loom will never reopen.",[
O("Weave the Eclipse Sigil","Lose 8 maximum HP · permanent +1 opening Aether",{maxHp:-8,eclipse:true}),
O("Unravel the past","Remove 2 basic cards · upgrade 3 random cards",{remove:2,upgrade:3}),
O("Bargain with tomorrow","Lose 12 HP · gain 2 rare cards and 50 embers",{hp:-12,rare:2,gold:50}),
O("Let the moon heal you","Restore 40% max HP · +4 maximum HP",{healFraction:.4,maxHp:4})
]);
const POOL=Object.keys(CARDS);
function rng(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function pick(s,a){return a[Math.floor(rng(s)*a.length)];}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function seedValue(value){if(value===undefined||value===null||String(value).trim()==="")return Date.now()>>>0;if(/^\d+$/.test(String(value)))return Number(value)>>>0;let h=2166136261;for(const c of String(value)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function makeMap(s){
 const rows=[];
 const weighted=["battle","battle","battle","battle","event","event","camp","shop","cache","elite"];
 for(let r=0;r<FLOORS;r++){
  const n=r===0?3:r===FLOORS-1?1:r===FLOORS-2?2+Math.floor(rng(s)*3):1+Math.floor(rng(s)*5);
  const count=r>0&&r<FLOORS-2&&n===1&&rng(s)<.72?2+Math.floor(rng(s)*3):n;
  const span=count===1?0:Math.min(83,48+count*6+rng(s)*12), center=50+(rng(s)-.5)*(94-span)*.65;
  const row=Array.from({length:count},(_,j)=>{
   const x=count===1?50+(rng(s)-.5)*22:center-span/2+j*span/(count-1)+(rng(s)-.5)*Math.min(9,span/(count-1)*.35);
   const options=r<3?weighted.filter(t=>t!=="elite"):weighted;
   return {id:r+"-"+j,row:r,col:j,type:r===0?"battle":r===FLOORS-1?"boss":r===FLOORS-2&&j===0?"camp":pick(s,options),x:Math.max(7,Math.min(93,x)),y:r===0||r===FLOORS-1?0:(rng(s)-.5)*.37,next:[]};
  });
  rows.push(row);
 }
 rows.at(-1)[0].x=50;
 // Force variety without a fixed template; reserve one rare Loom per map.
 const inner=rows.slice(2,-2).flat(),used=new Set();
 for(const kind of ["event","elite","camp","shop","cache","loom"]){
  const pool=inner.filter(x=>!used.has(x.id)&&(kind!=="loom"||x.row>=5&&x.row<=12));
  const node=pick(s,pool);node.type=kind;used.add(node.id);
 }
 for(let r=0;r<rows.length-1;r++){
  const from=rows[r],to=rows[r+1];
  // Every chamber has an exit, every chamber has an entrance. Most links stay local, a few diverge.
  for(const node of from){
   const ranked=[...to].sort((a,b)=>Math.abs(a.x-node.x)-Math.abs(b.x-node.x));
   const first=ranked.length>1&&rng(s)<.22?ranked[1]:ranked[0];node.next.push(first.id);
   if(ranked.length>1&&rng(s)<.38){const second=ranked.find(x=>x.id!==first.id);node.next.push(second.id);}
  }
  for(const node of to)if(!from.some(a=>a.next.includes(node.id))){const candidates=[...from].sort((a,b)=>Math.abs(a.x-node.x)-Math.abs(b.x-node.x));candidates[0].next.push(node.id);}
 }
 return rows;
}
function makeQuests(s){
 // Two distinct companions and randomized contracts from an independent contract stream.
 const allies=shuffle(s,ALLIES.map(a=>a.id)).slice(0,2);
 return allies.map(id=>{const q=pick(s,QUESTS.filter(x=>x.ally===id));return {id:q.id,progress:0,done:false};});
}
function questDef(q){return QUESTS.find(x=>x.id===q.id);}
function advance(s,metric,amount=1){
 if(!(amount>0)||!s.quests)return;
 for(const q of s.quests){const d=questDef(q);if(!d||q.done||d.metric!==metric)continue;q.progress=Math.min(d.target,d.mode==="max"?Math.max(q.progress,amount):q.progress+amount);
  if(q.progress>=d.target){q.done=true;const ally=ALLIES.find(a=>a.id===d.ally),pending=s.pendingAllies??=[];
   if(!s.allies.some(a=>a.id===d.ally)&&!pending.includes(d.ally)&&!(s.fallenAllies??=[]).includes(d.ally)&&s.allies.length+pending.length<2){
    pending.push(d.ally);s.history.push(ally.name+" answers the contract and will join at the next battle.");
    if(s.phase==="battle"&&s.battle)note(s,ally.name+" will join at the next battle.");
   }}
 }
}
function freshContractSeed(){return globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296)>>>0;}
function createRun(id,seed=Date.now(),contractSeed=freshContractSeed()){
 const hero=HEROES.find(h=>h.id===id);if(!hero)throw Error("Unknown hero");
 const numeric=seedValue(seed);
 const s={version:VERSION,heroId:id,seed:numeric,rng:numeric,hp:hero.hp,maxHp:hero.hp,gold:45,deck:[...hero.deck,"bond","rally","lumen"].map((id,i)=>({id,uid:i+1,up:false})),nextUid:hero.deck.length+4,relics:[],allies:[],pendingAllies:[],fallenAllies:[],quests:[],boons:[],eventHistory:[],explored:[],floor:0,path:[],map:[],phase:"map",battle:null,reward:null,room:null,history:[],victories:0};
 s.map=makeMap(s);s.quests=makeQuests({rng:seedValue(contractSeed)});
 // Keep the 0.3.0 world RNG sequence (five historical contract draws), independently of the fresh contracts.
 for(let i=0;i<5;i++)rng(s);return s;
}
function hero(s){return HEROES.find(h=>h.id===s.heroId);}
function canEnter(s,node){if(s.phase!=="map"||node.row!==s.floor)return false;const prev=s.path.at(-1);return !prev||!!s.map[s.floor-1]?.find(n=>n.id===prev)?.next?.includes(node.id);}
function relicSum(s,kind){return s.relics.map(id=>RELICS.find(r=>r.id===id)).filter(r=>r?.kind===kind).reduce((a,r)=>a+r.amount,0);}
function available(s){return s.map[s.floor]?.filter(n=>canEnter(s,n))||[];}
function regularRelics(s){return RELICS.filter(r=>r.id!=="eclipse"&&!s.relics.includes(r.id));}
function enter(s,id){
 const node=s.map.flat().find(n=>n.id===id);if(!node||!canEnter(s,node))return false;
 s.path.push(id);s.room=node;s.history.push(TYPES[node.type].name+" · chamber "+(s.floor+1));
 if(["battle","elite","boss"].includes(node.type)){beginBattle(s,node.type);return true;}
 if(!s.explored.includes(node.type))s.explored.push(node.type);advance(s,"explore",s.explored.length);
 if(node.type==="camp")s.phase="camp";
 if(node.type==="shop"){s.phase="shop";s.shopPurged=false;s.shop=shuffle(s,[...POOL]).slice(0,4);}
 if(node.type==="cache"){s.phase="cache";s.cache=pick(s,regularRelics(s))?.id||null;}
 if(node.type==="event"){s.phase="event";const fresh=EVENTS.filter(x=>!s.eventHistory.includes(x.id));s.event=pick(s,fresh.length?fresh:EVENTS).id;s.eventHistory.push(s.event);}
 if(node.type==="loom"){s.phase="loom";s.event="loom";}
 return true;
}
function retireFallen(s){
 const fallen=s.fallenAllies??=[];
 for(const a of s.allies.filter(x=>x.hp<=0))if(!fallen.includes(a.id)){fallen.push(a.id);s.history.push(displayName(s,a.uid)+" fell in combat and will not return.");}
 s.allies=s.allies.filter(a=>a.hp>0&&!fallen.includes(a.id));
 s.pendingAllies=(s.pendingAllies||[]).filter(id=>!fallen.includes(id));
}
function beginBattle(s,type){
 retireFallen(s);
 for(const id of s.pendingAllies.splice(0)){
  if(s.allies.length>=2||s.allies.some(a=>a.id===id)||s.fallenAllies.includes(id))continue;
  const [a]=makeParty([id]);if(a){s.allies.push(a);(s.boons??=[]).push(ALLIES.find(x=>x.id===id).name);s.history.push(ALLIES.find(x=>x.id===id).name+" joins the party.");}
 }
 const h=hero(s),tier=s.floor,scale=7+Math.floor(tier/2)*4;
 for(const a of s.allies){a.block=0;a.might=0;a.focus=0;}
 let foes=type==="boss"?[ENEMIES[5]]:type==="elite"?[pick(s,ELITES)]:tier>=4&&rng(s)<.58?[pick(s,ENEMIES.slice(0,5)),pick(s,ENEMIES.slice(0,3))]:[pick(s,ENEMIES.slice(0,tier<3?3:5))];
 const enemies=foes.map((e,i)=>{const hp=e.hp+(type==="boss"?118:scale+(type==="elite"?5:0)),power=1+Math.floor(tier/3)+(type==="elite"?2:type==="boss"?5:0);
  return {id:e.id,uid:"e"+i,name:e.name,art:e.art,rank:type,hp,maxHp:hp,block:0,poison:h.bonus.poison||0,burn:0,weak:0,pattern:e.patterns.map(([k,v])=>[k,v+(k==="hex"?Math.floor(power/2):power)]),step:0};
 });
 s.battle={enemies,turn:1,energy:MAX_ENERGY+(h.bonus.energy||0)+relicSum(s,"energy"),block:(h.bonus.block||0)+relicSum(s,"guard")+relicSum(s,"roundGuard"),might:(h.bonus.might||0)+relicSum(s,"might"),focus:(h.bonus.focus||0)+relicSum(s,"focus"),draw:shuffle(s,s.deck.map(c=>({...c}))),discard:[],hand:[],target:enemies[0].uid,log:["The chamber stirs. Your move."],fx:[],roundDamage:0,roundGuard:0,roundCards:0,lostHP:0};s.phase="battle";draw(s,5+relicSum(s,"draw"));
}
function draw(s,n){const b=s.battle;for(let i=0;i<n;i++){if(b.hand.length>=10)break;if(!b.draw.length){if(!b.discard.length)break;b.draw=shuffle(s,b.discard.splice(0));}b.hand.push(b.draw.pop());}}
function cardData(card){const base=CARDS[card.id];if(!card.up)return base;const e={...base.effects};for(const key of ["damage","block"])if(e[key])e[key]+=3;for(const key of ["poison","burn","heal"])if(e[key])e[key]+=2;if(!["damage","block","poison","burn","heal"].some(k=>e[k])){if(e.draw)e.draw++;else if(e.energy)e.energy++;else if(e.might)e.might++;else if(e.focus)e.focus++;}return {...base,name:base.name+" +",effects:e,text:describe(e)};}
function describe(e){return [e.damage&&"Deal "+e.damage+" damage"+(e.all?" to all":""),e.block&&"Gain "+e.block+" guard",e.poison&&"Apply "+e.poison+" Venom"+(e.all?" to all":""),e.burn&&"Apply "+e.burn+" Scorch"+(e.all?" to all":""),e.weak&&"Apply "+e.weak+" Frailty",e.heal&&"Heal "+e.heal+" HP",e.draw&&"Draw "+e.draw,e.energy&&"Gain "+e.energy+" Aether",e.might&&"Gain "+e.might+" Might",e.focus&&"Gain "+e.focus+" Focus",e.self&&"Lose "+e.self+" HP"].filter(Boolean).join(". ")+ ".";}
function alive(b){return b.enemies.filter(e=>e.hp>0);}
function damage(e,n){const before=e.hp,blocked=Math.min(e.block,n);e.block-=blocked;e.hp=Math.max(0,e.hp-(n-blocked));return before-e.hp;}
function note(s,msg){s.battle.log.unshift(msg);s.battle.log=s.battle.log.slice(0,18);}
function intent(e){const [kind,power]=e.pattern[e.step%e.pattern.length];const rage=Math.floor(e.step/3)*(e.rank==="boss"?3:e.rank==="elite"?2:1);return [kind,power+(kind==="attack"?rage:kind==="hex"?Math.floor(rage/3):0)];}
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
function healHero(s,amount){const before=s.hp;s.hp=Math.min(s.maxHp,s.hp+Math.max(0,amount));advance(s,"healed",s.hp-before);return s.hp-before;}
function fx(s,source,target,kind,amount=0){if(s.battle)(s.battle.fx??=[]).push({source,target,kind,amount});}
function dealt(s,n){const b=s.battle;b.roundDamage+=n;advance(s,"roundDamage",b.roundDamage);}
function play(s,uid,targetId){
 if(s.phase!=="battle")return false;const b=s.battle,index=b.hand.findIndex(c=>c.uid===uid);if(index<0)return false;const c=b.hand[index],data=cardData(c),e=data.effects,kind=targetKind(c);
 const allowed=legalTargets(s,uid);if(!allowed.includes(targetId))return false;
 const targets=kind==="enemy"?(e.all?alive(b):alive(b).filter(x=>x.uid===targetId)):[];
 const recipient=kind==="party"?partyUnit(s,targetId):null;
 b.fx=[];b.energy-=data.cost;b.hand.splice(index,1);b.roundCards++;if(b.roundCards===4)advance(s,"chainRounds");
 if(e.block){if(recipient)recipient.block+=e.block;else b.block+=e.block;b.roundGuard+=e.block;advance(s,"roundGuard",b.roundGuard);fx(s,"hero",recipient?.uid||"hero","guard",e.block);}
 if(e.heal){let actual;if(recipient){const old=recipient.hp;recipient.hp=Math.min(recipient.maxHp,recipient.hp+e.heal);actual=recipient.hp-old;advance(s,"healed",actual);}else actual=healHero(s,e.heal);fx(s,"hero",recipient?.uid||"hero","heal",actual);}
 if(e.self){s.hp=Math.max(0,s.hp-e.self);b.lostHP+=e.self;fx(s,"hero","hero","damage",e.self);}
 if(e.energy)b.energy+=e.energy;
 for(const t of targets){if(e.damage){const bonus=data.type==="Spell"?b.focus:b.might,hit=damage(t,e.damage+bonus);dealt(s,hit);fx(s,"hero",t.uid,data.type==="Spell"?"spell":"strike",hit);}t.poison+=e.poison||0;t.burn+=e.burn||0;t.weak+=e.weak||0;advance(s,"afflict",(e.poison||0)+(e.burn||0)+(e.weak||0));if(e.poison)fx(s,"hero",t.uid,"venom",e.poison);if(e.burn)fx(s,"hero",t.uid,"scorch",e.burn);if(e.weak)fx(s,"hero",t.uid,"frailty",e.weak);}
 if(e.focus){if(recipient)recipient.focus+=e.focus;else b.focus+=e.focus;}
 if(e.might){if(recipient)recipient.might+=e.might;else b.might+=e.might;}
 if(e.focus||e.might||(!e.block&&!e.heal&&!targets.length&&!e.self))fx(s,"hero",recipient?.uid||"hero","buff",e.focus||e.might||e.energy||0);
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
function allyIntent(s,a){
 const b=s.battle,def=ALLIES.find(x=>x.id===a.id);if(!b||!def||a.hp<=0||!alive(b).length)return null;
 if(a.id==="dryad"){
  const candidates=[{uid:"hero",hp:s.hp,maxHp:s.maxHp},...s.allies.filter(x=>x.hp>0)].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp);
  const target=candidates[0];if(target&&target.maxHp-target.hp>=5)return {kind:"heal",target:target.uid,amount:Math.min(target.maxHp-target.hp,4+Math.min(a.focus,3)),guard:0};
 }
 const target=alive(b).find(e=>e.uid===b.target)||alive(b)[0];
 return {kind:def.type==="Spell"?"spell":"strike",target:target.uid,amount:def.attack+(def.type==="Spell"?a.focus:a.might),guard:a.id==="sentinel"?2:0};
}
function allyAction(s,a){
 const plan=allyIntent(s,a),def=ALLIES.find(x=>x.id===a.id);if(!plan)return;
 if(plan.kind==="heal"){
  let v;if(plan.target==="hero")v=healHero(s,plan.amount);else{const unit=partyUnit(s,plan.target),old=unit.hp;unit.hp=Math.min(unit.maxHp,unit.hp+plan.amount);v=unit.hp-old;advance(s,"healed",v);}
  fx(s,a.uid,plan.target,"heal",v);note(s,def.name+" restores "+displayName(s,plan.target)+".");return;
 }
 const target=alive(s.battle).find(e=>e.uid===plan.target),hit=damage(target,plan.amount);
 fx(s,a.uid,target.uid,plan.kind,hit);dealt(s,hit);
 if(plan.guard){a.block+=plan.guard;fx(s,a.uid,a.uid,"guard",plan.guard);}
 note(s,def.name+" hits "+target.name+" · "+hit);
}
function check(s){
 retireFallen(s);
 if(s.hp<=0){s.hp=0;s.phase="defeat";return;}
 if(!alive(s.battle).length){
  s.victories++;if(s.battle.lostHP===0)advance(s,"flawless");if(s.battle.turn<=3)advance(s,"swift");if(s.room.type==="elite")advance(s,"elites");
  const award=(s.room.type==="boss"?80:s.room.type==="elite"?46:26)+relicSum(s,"gold");s.gold+=award;healHero(s,(hero(s).bonus.victoryHeal||0)+relicSum(s,"heal"));s.reward={gold:award,cards:shuffle(s,[...POOL]).slice(0,3),relic:s.room.type==="elite"?pick(s,regularRelics(s))?.id:null};s.phase="reward";
 }
}
function endTurn(s){
 if(s.phase!=="battle")return false;const b=s.battle;b.fx=[];b.discard.push(...b.hand.splice(0));
 const intentions=new Map(alive(b).map(e=>[e.uid,intentTarget(s,e)]));
 for(const a of [...s.allies])allyAction(s,a);
 for(const e of alive(b)){
  e.block=0;
  if(e.poison){const before=e.hp;e.hp=Math.max(0,e.hp-e.poison);dealt(s,before-e.hp);fx(s,e.uid,e.uid,"poison",before-e.hp);note(s,e.name+" suffers "+e.poison+" Venom.");e.poison--;}
  if(e.burn&&e.hp>0){const before=e.hp;e.hp=Math.max(0,e.hp-e.burn);dealt(s,before-e.hp);fx(s,e.uid,e.uid,"burn",before-e.hp);note(s,e.name+" suffers "+e.burn+" Scorch.");e.burn=Math.max(0,e.burn-2);}
  if(e.hp===0)continue;
  const [kind,power]=intent(e),targetId=intentions.get(e.uid)||"hero",a=partyUnit(s,targetId),target=a?a.uid:"hero",name=a?displayName(s,targetId):hero(s).name;
  if(kind==="attack"){const hit=e.weak?Math.floor(power*.75):power,block=a?a.block:b.block,blocked=Math.min(block,hit),lost=hit-blocked;if(a){a.block-=blocked;a.hp=Math.max(0,a.hp-lost);}else{b.block-=blocked;s.hp=Math.max(0,s.hp-lost);b.lostHP+=lost;}advance(s,"blocked",blocked);fx(s,e.uid,target,lost?"enemyAttack":"guard",lost||blocked);note(s,e.name+" → "+name+" · "+lost+" HP");}
  if(kind==="guard"){e.block+=power;fx(s,e.uid,e.uid,"guard",power);note(s,e.name+" gains "+power+" guard.");}
  if(kind==="hex"){if(a)a.hp=Math.max(0,a.hp-power);else{s.hp=Math.max(0,s.hp-power);b.lostHP+=power;}fx(s,e.uid,target,"spell",power);note(s,e.name+" drains "+name+" · "+power+" HP");}
  if(a&&a.hp===0){fx(s,e.uid,a.uid,"fallen",0);note(s,displayName(s,a.uid)+" has fallen permanently.");}
  if(e.weak)e.weak--;e.step++;
  if(s.hp===0)break;
 }
 check(s);if(s.phase!=="battle")return true;
 b.turn++;b.energy=MAX_ENERGY;b.block=relicSum(s,"roundGuard");b.roundCards=0;b.roundGuard=0;b.roundDamage=0;for(const a of s.allies)a.block=0;draw(s,5);if(!alive(b).some(e=>e.uid===b.target))b.target=alive(b)[0]?.uid||null;note(s,"Round "+b.turn+" · your move.");return true;
}
function addCard(s,id){if(!CARDS[id])return false;s.deck.push({id,uid:s.nextUid++,up:false});advance(s,"cards");return true;}
function grantRelic(s,id){const r=RELICS.find(r=>r.id===id);if(!r||s.relics.includes(id))return false;s.relics.push(id);if(r.kind==="maxHP"){s.maxHp+=r.amount;healHero(s,r.amount);}return true;}
function leave(s){const was=s.room?.type;s.floor++;s.room=null;s.battle=null;s.reward=null;s.event=null;s.phase=s.hp<=0?"defeat":was==="boss"?"victory":"map";return true;}
function reward(s,id=null){if(s.phase!=="reward")return false;if(id&&!s.reward.cards.includes(id))return false;if(id)addCard(s,id);if(s.reward.relic)grantRelic(s,s.reward.relic);return leave(s);}
function rest(s){if(s.phase!=="camp")return false;healHero(s,Math.ceil(s.maxHp*.25));for(const a of s.allies.filter(a=>a.hp>0)){const old=a.hp;a.hp=Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.5));advance(s,"healed",a.hp-old);}return leave(s);}
function upgrade(s,uid){if(s.phase!=="camp")return false;const c=s.deck.find(c=>c.uid===uid&&!c.up);if(!c)return false;c.up=true;return leave(s);}
function purge(s,uid){if(!["camp","shop"].includes(s.phase)||s.gold<30||s.deck.length<=8||(s.phase==="shop"&&s.shopPurged))return false;const i=s.deck.findIndex(c=>c.uid===uid);if(i<0)return false;s.gold-=30;s.deck.splice(i,1);if(s.phase==="camp")return leave(s);s.shopPurged=true;return true;}
function attune(s){if(s.phase!=="camp")return false;s.maxHp+=3;healHero(s,3);return leave(s);}
function buy(s,id){if(s.phase!=="shop"||!s.shop.includes(id)||s.gold<45)return false;s.gold-=45;addCard(s,id);s.shop=s.shop.filter(x=>x!==id);return true;}
function claim(s){if(s.phase!=="cache")return false;if(s.cache)grantRelic(s,s.cache);else s.gold+=30;return leave(s);}
function exitShop(s){if(s.phase!=="shop")return false;return leave(s);}
function eventData(s){return s.event==="loom"?LOOM:EVENTS.find(e=>e.id===s.event);}
function canChoose(s,i){const choice=eventData(s)?.choices[i];if(!["event","loom"].includes(s.phase)||!choice)return false;const e=choice.effects;return s.gold>=(e.cost||0)&&s.hp>Math.abs(Math.min(0,e.hp||0))&&s.maxHp+Math.min(0,e.maxHp||0)>=15;}
function applyEffects(s,e,changes){
 if(e.chance!==undefined){const win=rng(s)<e.chance;changes.push(win?"Fortune smiles.":"Fortune turns.");return applyEffects(s,win?e.win:e.lose,changes);}
 if(e.cost){s.gold-=e.cost;changes.push("−"+e.cost+" embers");}
 if(e.gold){const old=s.gold;s.gold=Math.max(0,s.gold+e.gold);changes.push((s.gold-old>=0?"+":"")+(s.gold-old)+" embers");}
 if(e.maxHp){s.maxHp=Math.max(15,s.maxHp+e.maxHp);s.hp=Math.min(s.hp,s.maxHp);changes.push((e.maxHp>0?"+":"")+e.maxHp+" max HP");}
 if(e.hp){s.hp=Math.max(0,s.hp+e.hp);changes.push(e.hp+" HP");}
 if(e.heal||e.healFraction){const actual=healHero(s,e.heal||Math.ceil(s.maxHp*e.healFraction));changes.push("+"+actual+" HP");}
 for(const rarity of ["rare","uncommon"])if(e[rarity])for(let n=0;n<Number(e[rarity]);n++){const id=pick(s,POOL.filter(id=>CARDS[id].rarity===rarity));addCard(s,id);changes.push("+"+CARDS[id].name);}
 if(e.upgrade)for(let n=0;n<e.upgrade;n++){const c=pick(s,s.deck.filter(x=>!x.up));if(c){c.up=true;changes.push("Tempered "+CARDS[c.id].name);}}
 if(e.remove)for(let n=0;n<e.remove&&s.deck.length>8;n++){const basics=s.deck.filter(x=>CARDS[x.id].rarity==="common");const c=pick(s,basics.length?basics:s.deck);if(c){s.deck=s.deck.filter(x=>x.uid!==c.uid);changes.push("Removed "+CARDS[c.id].name);}}
 if(e.relic||e.eclipse){const id=e.eclipse?"eclipse":pick(s,regularRelics(s))?.id;if(id&&grantRelic(s,id))changes.push("Relic: "+RELICS.find(r=>r.id===id).name);else{s.gold+=25;changes.push("+25 embers");}}
}
function chooseEvent(s,i){if(!canChoose(s,i))return false;const event=eventData(s),choice=event.choices[i],changes=[],oldCards=new Set(s.deck.map(c=>c.uid)),oldRelics=new Set(s.relics);applyEffects(s,choice.effects,changes);if(s.phase==="event")advance(s,"events");s.history.push(event.name+" — "+choice.name+(changes.length?": "+changes.join(" · "):""));s.eventResult={name:event.name,choice:choice.name,changes:changes.length?changes:["No change."],items:[...s.deck.filter(c=>!oldCards.has(c.uid)).map(c=>({kind:"card",card:{...c}})),...s.relics.filter(id=>!oldRelics.has(id)).map(id=>({kind:"relic",id}))]};return leave(s);}
function validSave(s){return !!(s&&[VERSION,"0.3.1","0.3.0","0.2.1","0.2.0","0.1.0"].includes(s.version)&&HEROES.some(h=>h.id===s.heroId)&&Array.isArray(s.deck)&&s.deck.every(c=>CARDS[c.id])&&Array.isArray(s.map)&&Array.isArray(s.path)&&["map","battle","reward","camp","shop","cache","event","loom","victory","defeat"].includes(s.phase)&&Number.isFinite(s.hp)&&s.hp>=0);}
function migrateSave(s){
 if(!validSave(s))return null;
 if(!Array.isArray(s.allies))s.allies=[];
 if(![VERSION,"0.3.1","0.3.0"].includes(s.version)){
  for(let i=0;i<s.map.length;i++)for(const n of s.map[i]){n.x=s.map[i].length===1?50:9+(n.col/(s.map[i].length-1))*82;n.y=0;n.next=(s.map[i+1]||[]).filter(m=>m.type==="boss"||Math.abs(n.col-m.col)<=1).map(m=>m.id);}
  s.quests=s.allies.length?[]:makeQuests(s);s.boons=[];s.eventHistory=[];s.explored=[];
  if(s.battle){Object.assign(s.battle,{fx:[],roundCards:0,roundGuard:0,roundDamage:0,lostHP:0});}
 }
 s.pendingAllies??=[];s.fallenAllies??=[];retireFallen(s);
 s.version=VERSION;return s;
}
return {VERSION,FLOORS,LANES,CARDS,HEROES,ALLIES,ENEMIES,ELITES,TYPES,RELICS,QUESTS,EVENTS,LOOM,createRun,seedValue,makeParty,hero,available,canEnter,enter,cardData,describe,play,selectTarget,intent,intentTarget,allyIntent,displayName,targetKind,legalTargets,endTurn,reward,rest,upgrade,purge,attune,buy,claim,exitShop,eventData,canChoose,chooseEvent,questDef,validSave,migrateSave};
});
