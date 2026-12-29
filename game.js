/* Duskbound: Citadel of Embers — original deterministic deckbuilder engine. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Duskbound=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION="0.14.0", MAX_ENERGY=3, FLOORS=16, LANES=5;
const DEMON_CHANCE=.03;
const POTION_SLOTS=3,POTION_CHANCES=Object.freeze({battle:.35,elite:.65,boss:1,demon:1});
const POTIONS=Object.freeze({
 crimson:{name:"Crimson Draught",color:"#ee777c",target:"party",text:"Restore 16 HP to a living party member.",effects:{heal:16}},
 bastion:{name:"Bastion Tonic",color:"#88c7f7",target:"party",text:"Grant 14 Guard to a living party member.",effects:{block:14}},
 emberblood:{name:"Emberblood",color:"#efad68",target:"party",text:"Grant 3 Might for this battle.",effects:{might:3}},
 aether:{name:"Aether Distillate",color:"#9de9ed",target:"hero",text:"Gain 2 Aether and draw 1 card.",effects:{energy:2,draw:1}},
 serpent:{name:"Serpent Extract",color:"#b2e68e",target:"enemy",text:"Apply 9 Venom to one enemy.",effects:{poison:9}},
 frost:{name:"Winterglass",color:"#c8b7f7",target:"enemy",text:"Apply 8 Chill and 2 Frailty to one enemy.",effects:{chill:8,weak:2}},
 renewal:{name:"Moonwell Essence",color:"#f5f1cb",target:"party",text:"Grant 6 Renewal and 1 Aegis to a living party member.",effects:{regen:6,aegis:1}},
 sunburst:{name:"Sunburst Flask",color:"#f8cf78",target:"all",text:"Deal 16 damage to every living enemy.",effects:{damage:16}}
});
const C=(name,cost,type,text,effects,art=12,rarity="common")=>({name,cost,type,text,effects,art,rarity});
const CARDS={
  cleave:C("Sundering Arc",1,"Strike","Deal 7 damage.",{damage:7}),
  ward:C("Ivory Ward",1,"Guard","Gain 6 guard.",{block:6},13),
  flare:C("Solar Brand",1,"Strike","Deal 5 damage. Apply 2 Scorch.",{damage:5,burn:2},14),
  dawn:C("Dawnbreaker",2,"Strike","Deal 17 damage.",{damage:17},12,"rare"),
  resolve:C("Lion's Resolve",1,"Guard","Gain 9 guard. Draw 1.",{block:9,draw:1},13,"uncommon"),
  prism:C("Prism Lash",1,"Strike","Deal 6 damage. Gain 1 Might.",{damage:6,might:1},14),
  mirror:C("Mirror Shell",1,"Guard","Gain 5 guard. Draw 1.",{block:5,draw:1},13),
  fracture:C("Fracture Reality",2,"Strike","Deal 11 damage to all enemies.",{damage:11,all:true},14,"rare"),
  refraction:C("Refraction",0,"Skill","Draw 2. Lose 2 HP.",{draw:2,self:2},14,"uncommon"),
  briar:C("Briar Needle",1,"Strike","Deal 4 damage. Apply 4 Venom.",{damage:4,poison:4},12),
  root:C("Rootbound",1,"Guard","Gain 7 guard. Apply 1 Venom.",{block:7,poison:1},13),
  bloom:C("Midnight Bloom",2,"Skill","Apply 7 Venom to all enemies.",{poison:7,all:true},14,"rare"),
  remedy:C("Wild Remedy",1,"Skill","Heal 5 HP. Gain 3 guard.",{heal:5,block:3},15,"uncommon"),
  omen:C("Pale Omen",1,"Strike","Deal 6 damage. Apply 1 Frailty.",{damage:6,weak:1},14),
  shroud:C("Moth Shroud",1,"Guard","Gain 7 guard.",{block:7},13),
  requiem:C("Ashen Requiem",2,"Strike","Deal 13 damage. Heal 4 HP.",{damage:13,heal:4},14,"rare"),
  sacrifice:C("Candle Pact",0,"Skill","Lose 3 HP. Gain 1 Aether and draw 1.",{self:3,energy:1,draw:1},15,"uncommon"),
  hammer:C("Anvil Fall",1,"Strike","Deal 9 damage.",{damage:9}),
  plate:C("Forgeplate",1,"Guard","Gain 8 guard.",{block:8},13),
  molten:C("Molten Verdict",2,"Strike","Deal 16 damage. Apply 3 Scorch.",{damage:16,burn:3},12,"rare"),
  temper:C("Temper Steel",1,"Skill","Gain 2 Might. Gain 3 guard.",{might:2,block:3},13,"uncommon"),
  spark:C("Crimson Flash",1,"Strike","Deal 7 damage. Draw 1.",{damage:7,draw:1}),
  vial:C("Distilled Mist",1,"Skill","Gain 5 guard. Gain 1 Might.",{block:5,might:1},15),
  catalyst:C("Catalyst Burst",2,"Strike","Deal 12 damage to all. Apply 2 Venom.",{damage:12,all:true,poison:2},14,"rare"),
  quicksilver:C("Quicksilver",0,"Skill","Gain 1 Aether. Draw 1.",{energy:1,draw:1},15,"uncommon"),
  pulse:C("Astral Pulse",1,"Strike","Deal 8 damage to all enemies.",{damage:8,all:true},14,"uncommon"),
  riposte:C("Silver Riposte",1,"Strike","Deal 10 damage. Gain 3 guard.",{damage:10,block:3},12,"uncommon"),
  sanctuary:C("Star Sanctuary",2,"Guard","Gain 18 guard. Heal 3 HP.",{block:18,heal:3},13,"rare"),
  hallow:C("Hallowed Ember",1,"Skill","Apply 4 Scorch. Draw 1.",{burn:4,draw:1},14,"uncommon"),
  draught:C("Ember Draught",1,"Skill","Heal 6 HP. Draw 1.",{heal:6,draw:1},15,"uncommon"),
  echo:C("Unbroken Echo",0,"Skill","Gain 4 guard. Draw 1.",{block:4,draw:1},13,"uncommon"),
  bond:C("Oath of Two",1,"Guard","Grant 11 guard to a party member.",{block:11},13,"uncommon"),
  rally:C("Rallying Spear",1,"Skill","Grant 3 Might.",{might:3},12,"uncommon"),
  lumen:C("Lumen Mend",1,"Skill","Restore 8 HP.",{heal:8},15,"uncommon"),
  haven:C("Aegis Thread",1,"Guard","Grant 7 guard and 1 Might.",{block:7,might:1},13,"uncommon"),
  resonance:C("Resonance",1,"Skill","Grant 3 Might. Draw 1.",{might:3,draw:1},14,"rare"),
  wing:C("Sheltering Wing",0,"Guard","Grant 4 guard.",{block:4},13,"common"),
  emberlink:C("Emberlink",2,"Skill","Grant 2 Might and 6 guard.",{might:2,block:6},14,"rare"),
  veil:C("Mending Veil",1,"Skill","Restore 4 HP and grant 6 guard.",{heal:4,block:6},15,"uncommon"),
  thornwall:C("Crown of Thorns",1,"Guard","Gain 6 Guard and 3 Thorns.",{block:6,thorns:3},13,"uncommon"),
  corrosion:C("Corrosive Edge",1,"Strike","Deal 8 damage. Apply 5 Mark.",{damage:8,mark:5},12,"uncommon"),
  frostlance:C("Winter Lance",1,"Strike","Deal 7 damage. Apply 5 Chill.",{damage:7,chill:5},14,"common"),
  unmask:C("Unmask the Hollow",0,"Skill","Apply 2 Exposed. Draw 1.",{vulnerable:2,draw:1},14,"uncommon"),
  bloodbrand:C("Bloodbrand",1,"Strike","Deal 9 damage. Drain up to 5 HP.",{damage:9,drain:5},12,"uncommon"),
  stillmirror:C("Still Mirror",1,"Guard","Gain 4 Guard and 1 Aegis.",{block:4,aegis:1},13,"rare"),
  starward:C("Starlit Sutures",1,"Skill","Heal 3 HP. Gain 4 Renewal.",{heal:3,regen:4},15,"rare"),
  hourglass:C("Borrowed Hour",0,"Skill","Lose 4 HP. Draw 3. Gain 1 Aether.",{self:4,draw:3,energy:1},15,"rare"),
  stormsplit:C("Stormsplit",2,"Strike","Deal 10 damage and apply 4 Mark to all enemies.",{damage:10,mark:4,all:true},14,"rare"),
  thornbloom:C("Wicked Blossom",1,"Skill","Apply 5 Venom and 2 Exposed.",{poison:5,vulnerable:2},14,"uncommon"),
  soulreap:C("Soul Reaper",2,"Strike","Deal 19 damage. Drain up to 9 HP.",{damage:19,drain:9},12,"rare"),
  phoenix:C("Phoenix Rite",2,"Skill","Heal 7 HP. Gain 5 Renewal.",{heal:7,regen:5},15,"rare"),
  voidpierce:C("Zenith Spear",2,"Strike","Deal 22 damage. Apply 2 Exposed.",{damage:22,vulnerable:2},12,"rare"),
  frostgrip:C("Stillness Grasp",1,"Skill","Apply 2 Frailty and 7 Chill.",{weak:2,chill:7},14,"uncommon"),
  prismforge:C("Prismforge",1,"Skill","Gain 2 Might.",{might:2},14,"uncommon"),
  crownward:C("Crownward",2,"Guard","Gain 14 Guard and 1 Aegis.",{block:14,aegis:1},13,"rare")
};

// Champion-exclusive discoveries. Effects use the unified combat engine, not special-case card scripts.
// Each tuple: id, title, cost, effects, rarity (c/u/r), illustration reference.
const HERO_CARD_SETS={
 vela:[
  ["bulwarkblade","Rampart Cut",1,{damage:7,block:4},"c","riposte"],
  ["gildedbrace","Gilded Brace",1,{block:9},"c","plate"],
  ["watchfire","Watchfire",1,{damage:5,burn:3},"c","flare"],
  ["defiantbanner","Defiant Banner",1,{block:5,might:1},"c","haven"],
  ["dawnguard","Dawn Guard",0,{block:3},"c","wing"],
  ["lioncrest","Lioncrest",1,{block:7,draw:1},"u","resolve"],
  ["palisade","Living Palisade",1,{block:5,thorns:3},"u","thornwall"],
  ["blazewall","Blazing Wall",1,{damage:6,block:7,burn:1},"u","molten"],
  ["laststand","Last Stand",2,{block:15,might:2},"u","bond"],
  ["judgmentbrand","Judgment Brand",1,{damage:8,mark:4},"u","corrosion"],
  ["bannerbearer","Banner of the Host",1,{block:6,regen:2},"u","starward"],
  ["citadelcrown","Crown of the Citadel",2,{block:16,aegis:1},"r","crownward"],
  ["goldenverdict","Golden Verdict",2,{damage:16,block:8},"r","dawn"],
  ["sunshards","Sunshard Volley",2,{damage:12,burn:2,all:true},"r","stormsplit"],
  ["unbrokenvow","Unbroken Vow",2,{block:10,heal:7,regen:3},"r","sanctuary"]
 ],
 orren:[
  ["glassfang","Glass Fang",1,{damage:7,mark:2},"c","prism"],
  ["shardstep","Shardstep",1,{block:5,draw:1},"c","mirror"],
  ["glacialreflex","Glacial Reflex",1,{chill:6,weak:1},"c","frostgrip"],
  ["reflection","Reflected Light",1,{damage:6,might:1},"c","prism"],
  ["timechip","Time Chip",0,{draw:1,self:1},"c","refraction"],
  ["glassrain","Glass Rain",1,{damage:7,all:true},"u","pulse"],
  ["secondvision","Second Vision",1,{draw:3},"u","echo"],
  ["brokenhour","Broken Hour",1,{chill:7,mark:4},"u","frostlance"],
  ["shatteredtruth","Shattered Truth",1,{damage:5,vulnerable:2},"u","unmask"],
  ["mirrorbastion","Mirror Bastion",1,{block:7,aegis:1},"u","stillmirror"],
  ["prismblade","Prism Blade",1,{damage:9,draw:1},"u","prismforge"],
  ["crystaltempest","Crystal Tempest",2,{damage:13,mark:3,all:true},"r","stormsplit"],
  ["frozenmirror","Frozen Mirror",2,{chill:10,weak:2,all:true},"r","frostgrip"],
  ["lensofages","Lens of Ages",1,{might:3,draw:2},"r","resonance"],
  ["sundertime","Sunder Time",3,{damage:22,mark:6,vulnerable:2,all:true},"r","fracture"]
 ],
 nymm:[
  ["needlefall","Needlefall",1,{damage:5,poison:3},"c","briar"],
  ["mossguard","Moss Guard",1,{block:7,heal:2},"c","root"],
  ["sporebind","Sporebind",1,{poison:5,weak:1},"c","thornbloom"],
  ["ivyresolve","Ivy Resolve",1,{block:5,regen:2},"c","remedy"],
  ["thornseed","Thornseed",0,{poison:2},"c","briar"],
  ["vipercoil","Viper Coil",1,{damage:7,poison:5},"u","briar"],
  ["bloomshell","Bloom Shell",1,{block:7,thorns:3},"u","thornwall"],
  ["wildswarm","Wild Swarm",1,{poison:4,all:true},"u","bloom"],
  ["rootbreaker","Rootbreaker",1,{damage:7,poison:2,vulnerable:1},"u","corrosion"],
  ["forestbounty","Forest Bounty",1,{heal:5,regen:3},"u","draught"],
  ["thorncage","Thorn Cage",2,{block:13,thorns:5},"u","thornwall"],
  ["nightgarden","Night Garden",2,{poison:8,weak:1,all:true},"r","bloom"],
  ["heartwood","Heartwood",2,{block:8,heal:6,regen:5},"r","phoenix"],
  ["greenabyss","Green Abyss",2,{damage:14,poison:7,drain:5},"r","soulreap"],
  ["brambleking","Bramble Sovereign",3,{poison:11,chill:5,all:true},"r","thornbloom"]
 ],
 irix:[
  ["palehook","Pale Hook",1,{damage:7,drain:2},"c","bloodbrand"],
  ["candleveil","Candle Veil",1,{block:7,regen:1},"c","shroud"],
  ["mothbites","Moth Bites",1,{damage:5,weak:1,heal:2},"c","omen"],
  ["brokenprayer","Broken Prayer",0,{self:3,draw:1,energy:1},"c","sacrifice"],
  ["sanctify","Sanctify",1,{heal:5},"c","lumen"],
  ["bloodlit","Bloodlit Offering",1,{self:3,might:3},"u","bloodbrand"],
  ["palechorus","Pale Chorus",1,{damage:6,weak:1,all:true},"u","pulse"],
  ["saintsrefusal","Saint's Refusal",1,{block:5,aegis:1},"u","stillmirror"],
  ["quietrite","Quiet Rite",1,{heal:4,regen:4},"u","starward"],
  ["vesperlash","Vesper Lash",1,{damage:10,drain:4,self:2},"u","requiem"],
  ["silencebargain","Silence Bargain",0,{self:4,draw:2},"u","hourglass"],
  ["ashenmercy","Ashen Mercy",2,{damage:18,drain:8},"r","soulreap"],
  ["lighthouse","Lighthouse of the Lost",2,{heal:7,regen:6},"r","phoenix"],
  ["soulchorus","Soul Chorus",2,{damage:13,drain:6,all:true},"r","requiem"],
  ["finalcandle","The Final Candle",1,{self:5,might:4,draw:2},"r","sacrifice"]
 ],
 brann:[
  ["coalstrike","Coal Strike",1,{damage:9,burn:1},"c","hammer"],
  ["anvilguard","Anvil Guard",1,{block:9},"c","plate"],
  ["hammerfall","Hammerfall",1,{damage:11},"c","hammer"],
  ["hotiron","Hot Iron",1,{damage:7,mark:3},"c","corrosion"],
  ["heatup","Heat Up",1,{might:2},"c","temper"],
  ["blastfurnace","Blast Furnace",2,{damage:16,burn:5},"u","molten"],
  ["steelstorm","Steel Storm",2,{damage:12,all:true},"u","stormsplit"],
  ["emberplate","Emberplate",1,{block:8,thorns:2},"u","thornwall"],
  ["ironresolve","Iron Resolve",1,{might:2,block:5},"u","temper"],
  ["hammerbreak","Hammer Break",1,{damage:10,vulnerable:1},"u","corrosion"],
  ["forgeheart","Forgeheart",1,{block:6,draw:1},"u","resolve"],
  ["kinganvil","King's Anvil",3,{damage:32,mark:4},"r","voidpierce"],
  ["pyreengine","Pyre Engine",2,{damage:12,burn:4,all:true},"r","molten"],
  ["titanbrace","Titan Brace",2,{block:21,might:1},"r","crownward"],
  ["loadbearing","Load-Bearing",2,{might:5,block:5},"r","temper"]
 ],
 selka:[
  ["quicksting","Quick Sting",0,{damage:4},"c","spark"],
  ["serum","Crystalline Serum",1,{block:6,draw:1},"c","vial"],
  ["fizzingmix","Fizzing Mix",1,{damage:6,poison:2},"c","catalyst"],
  ["elixirjab","Elixir Jab",1,{damage:6,draw:1},"c","spark"],
  ["steamburst","Steam Burst",1,{damage:5,burn:2,chill:2},"c","frostlance"],
  ["bottlevolley","Bottle Volley",1,{damage:5,poison:2,all:true},"u","catalyst"],
  ["acidproof","Acidproof Coat",1,{block:8,regen:2},"u","vial"],
  ["reactantcoin","Reactant Coin",0,{energy:1,self:2},"u","quicksilver"],
  ["reagentpack","Reagent Pack",1,{draw:2,energy:1,self:1},"u","hourglass"],
  ["acidflare","Acid Flare",1,{poison:4,burn:3},"u","hallow"],
  ["volatiletonic","Volatile Tonic",1,{might:2,draw:1},"u","prismforge"],
  ["volatileflask","Volatile Flask",2,{damage:12,poison:3,burn:3,all:true},"r","catalyst"],
  ["perfectdistill","Perfect Distillation",2,{heal:6,block:10,draw:1},"r","draught"],
  ["chainreactor","Chain Reactor",1,{energy:2,draw:2,self:4},"r","quicksilver"],
  ["labyrinthbrew","Labyrinth Brew",2,{poison:5,mark:4,chill:5,all:true},"r","thornbloom"]
 ]
};
for(const [hero,rows] of Object.entries(HERO_CARD_SETS))for(const [id,name,cost,effects,rarity,artRef] of rows){
 const type=effects.damage?"Strike":effects.block?"Guard":"Skill";
 CARDS[id]={...C(name,cost,type,describe(effects),effects,CARDS[artRef]?.art||12,{c:"common",u:"uncommon",r:"rare"}[rarity]),hero,artRef};
}
// Universal discoveries: all six champions can draft them. Tradeoffs are explicit.
const WILD_CARDS=[
 ["needlechoir","Choir of Needles",1,{damage:3,hits:4},"c","briar"],
 ["shardrain","Rain of Rust",1,{damage:3,hits:2,all:true},"c","spark"],
 ["wallbreaker","Wallbreaker",1,{damage:9,pierce:1},"c","hammer"],
 ["pocketsteel","Pocket Fortress",1,{block:5,bankGuard:5},"c","ward"],
 ["lastcoin","Last Coin",0,{gold:4,exhaust:1},"c","sacrifice"],
 ["crowdcrush","Crowd Crush",1,{damage:4,perFoe:3,all:true},"c","stormsplit"],
 ["redledger","Red Ledger",0,{self:5,draw:2,might:1},"c","bloodbrand"],
 ["dregs","Dregs of Tomorrow",1,{damage:6,bankEnergy:1},"c","quicksilver"],
 ["cursedclub","Cursed Club",1,{damage:17,self:5},"c","hammer"],
 ["kindling","Kindling Debt",0,{burn:5,self:3},"c","hallow"],
 ["slowknife","Slow Knife",1,{damage:5,execute:15},"c","corrosion"],
 ["miser","Miser's Armor",1,{block:9,loseGold:5},"c","plate"],
 ["tinderhand","Tinder Hand",1,{damage:5,perHand:2},"c","flare"],
 ["coinblade","Coin Blade",1,{damage:7,gold:3},"c","riposte"],
 ["raggedpact","Ragged Pact",0,{heal:4,loseGold:6,exhaust:1},"c","remedy"],
 ["rottenfeast","Rotten Feast",1,{damage:6,harvest:1},"u","thornbloom"],
 ["ironreversal","Iron Reversal",1,{damage:5,guardStrike:1},"u","riposte"],
 ["overtime","Overtime",0,{bankEnergy:2,self:4,exhaust:1},"u","hourglass"],
 ["twinexecution","Twin Execution",2,{damage:11,hits:2,execute:20},"u","voidpierce"],
 ["deadcircuit","Dead Circuit",0,{damage:1,growth:3},"u","spark"],
 ["sleeper","The Sleeper",1,{block:12,retain:1},"u","sanctuary"],
 ["ghosttax","Ghost Tax",1,{damage:11,gold:8,self:3},"u","soulreap"],
 ["blindauction","Blind Auction",0,{redraw:4,loseGold:8},"u","quicksilver"],
 ["shatterloop","Shatter Loop",1,{damage:6,hits:3,exhaust:1},"u","prism"],
 ["graveinterest","Grave Interest",1,{block:5,perDiscard:2},"u","stillmirror"],
 ["lastbreath","Last Breath",1,{damage:20,self:9,drain:4},"u","bloodbrand"],
 ["woundengine","Wound Engine",1,{damage:5,perMissing:3},"u","molten"],
 ["glassfeet","Feet of Glass",0,{block:13,self:6},"u","mirror"],
 ["blackmarket","Black Market Blood",0,{energy:2,loseGold:15,exhaust:1},"u","vial"],
 ["acidwill","Acid Will",1,{poison:5,harvest:1},"u","catalyst"],
 ["scorchedharvest","Scorched Harvest",2,{damage:6,harvest:2,all:true},"u","molten"],
 ["phantomhand","Phantom Hand",1,{redraw:6,bankEnergy:1},"u","refraction"],
 ["povertycurse","Poverty Curse",0,{loseGold:12,draw:3},"u","sacrifice"],
 ["copperdawn","Copper Dawn",1,{block:7,bankGuard:13},"u","crownward"],
 ["soulglass","Soulglass",1,{aegis:2,self:7},"u","stillmirror"],
 ["balladofaxes","Ballad of Axes",2,{damage:5,hits:5},"r","cleave"],
 ["earthspine","Earthspine",2,{damage:8,guardStrike:2,all:true},"r","fracture"],
 ["gamblerking","Gambler King's Wager",0,{self:12,energy:3,draw:4,exhaust:1},"r","hourglass"],
 ["eclipseeater","Eclipse Eater",2,{damage:15,harvest:3,all:true},"r","soulreap"],
 ["crowneater","Crowneater",3,{damage:33,pierce:1,execute:35},"r","voidpierce"],
 ["bloodparliament","Blood Parliament",1,{self:12,might:9,draw:2},"r","rally"],
 ["deathspiral","Death Spiral",1,{damage:4,growth:6,hits:2},"r","stormsplit"],
 ["endlesswinter","Endless Winter",2,{chill:22,weak:3,all:true},"r","frostgrip"],
 ["crownofdebt","Crown of Debt",0,{block:24,loseGold:30,exhaust:1},"r","crownward"],
 ["borrowedtomorrow","Borrow Tomorrow",0,{energy:4,bankEnergy:-3,exhaust:1},"r","hourglass"],
 ["ratapocalypse","Rat Apocalypse",2,{damage:6,perFoe:6,all:true},"r","catalyst"],
 ["blackmirror","Black Mirror",1,{damage:5,perDiscard:3,pierce:1},"r","prism"],
 ["nihilblade","Nihil Blade",0,{damage:45,self:22,exhaust:1},"r","soulreap"],
 ["devourlight","Devour the Light",3,{damage:15,spendEnergy:12,all:true},"r","fracture"],
 ["immortalhour","Immortal Hour",2,{aegis:5,bankEnergy:-1,exhaust:1},"r","phoenix"],
 ["hungeringpage","The Hungering Page",1,{damage:8,redraw:5,growth:4},"r","prism"],
 ["pawnthrone","Pawn the Throne",1,{loseGold:25,bankGuard:24,bankEnergy:2},"r","plate"],
 ["fleshauction","Flesh Auction",0,{self:16,gold:35,exhaust:1},"r","sacrifice"],
 ["desperateprayer","Desperate Prayer",2,{heal:22,self:8,retain:1},"r","lumen"],
 ["unendingblade","Unending Blade",2,{damage:12,perMissing:5,hits:2},"r","voidpierce"]
];
for(const [id,name,cost,effects,rarity,artRef] of WILD_CARDS){
 const type=effects.damage||effects.harvest||effects.execute?"Strike":effects.block||effects.bankGuard?"Guard":"Skill";
 CARDS[id]={...C(name,cost,type,describe(effects),effects,CARDS[artRef]?.art||12,{c:"common",u:"uncommon",r:"rare"}[rarity]),artRef,wild:true};
}
// New champion discoveries: playstyle-specific engines and risky payoffs.
const NIGHTFALL_CARDS={
 vela:[
 ["shieldchoir","Shield Choir",1,{block:6,bankGuard:6},"c","ward"],
 ["sunneedle","Sun Needle",1,{damage:5,guardStrike:1},"c","riposte"],
 ["brassmercy","Brass Mercy",1,{block:5,heal:2},"c","sanctuary"],
 ["dawnshield","Dawnshield",0,{block:4,retain:1},"c","crownward"],
 ["wallofthorns","Wall of Thorns",1,{block:10,thorns:3},"u","thornwall"],
 ["vowofiron","Vow of Iron",1,{block:7,might:2,bankGuard:5},"u","plate"],
 ["bulwarkfall","Bulwark Fall",2,{damage:7,guardStrike:2,all:true},"u","fracture"],
 ["lastwall","The Last Wall",1,{block:8,perDiscard:2},"u","crownward"],
 ["paladinwake","Paladin's Wake",2,{heal:7,block:14,regen:2},"u","lumen"],
 ["citadelcoronation","Citadel Coronation",2,{aegis:2,bankGuard:24},"r","crownward"],
 ["sunfallverdict","Sunfall Verdict",3,{damage:22,guardStrike:3,all:true},"r","dawn"],
 ["towereternal","The Eternal Tower",1,{block:16,bankGuard:18,exhaust:1},"r","plate"]
 ],
 orren:[
 ["prismneedle","Prism Needle",1,{damage:5,hits:2,mark:2},"c","prism"],
 ["secondglass","Second Glass",0,{draw:1,bankEnergy:1,self:2},"c","refraction"],
 ["winterreflection","Winter Reflection",1,{block:6,chill:4},"c","mirror"],
 ["sharddebt","Shard Debt",0,{damage:6,perHand:1,self:3},"c","fracture"],
 ["tomorrowshard","Tomorrow's Shard",1,{draw:2,bankEnergy:2},"u","hourglass"],
 ["timefracture","Time Fracture",1,{damage:5,growth:4,hits:2},"u","prism"],
 ["prismcollapse","Prism Collapse",2,{damage:5,perDiscard:2,all:true},"u","stormsplit"],
 ["whitehorizon","White Horizon",1,{chill:8,mark:6},"u","frostlance"],
 ["glassoracle","Oracle's Paradox",0,{redraw:5,self:5},"u","refraction"],
 ["eventhorizon","Event Horizon",2,{damage:11,spendEnergy:8,all:true},"r","fracture"],
 ["shatteredfuture","Shattered Future",0,{energy:3,bankEnergy:-2,draw:3,exhaust:1},"r","hourglass"],
 ["glassinfinity","Glass Infinity",2,{damage:6,hits:4,perHand:2},"r","prism"]
 ],
 nymm:[
 ["bitterseed","Bitter Seed",1,{poison:5,mark:1},"c","briar"],
 ["nettlelash","Nettle Lash",1,{damage:5,hits:2,poison:2},"c","thornbloom"],
 ["mossbed","Moss Bed",1,{block:6,regen:2},"c","root"],
 ["rootsnare","Root Snare",0,{chill:3,weak:1},"c","frostgrip"],
 ["venombloom","Venom Bloom",1,{damage:4,poison:5,harvest:1},"u","thornbloom"],
 ["carrionorchard","Carrion Orchard",2,{poison:7,harvest:1,all:true},"u","bloom"],
 ["hollowivy","Hollow Ivy",1,{block:9,thorns:3,retain:1},"u","root"],
 ["wintervine","Winter Vine",1,{chill:9,poison:3},"u","frostgrip"],
 ["seedofruin","Seed of Ruin",0,{poison:4,self:3,draw:1},"u","catalyst"],
 ["rottengod","Rotten God",2,{poison:12,harvest:2,all:true},"r","thornbloom"],
 ["worldroot","Worldroot",2,{block:18,regen:5,thorns:5},"r","root"],
 ["gardenofthedead","Garden of the Dead",3,{damage:10,harvest:4,all:true},"r","bloom"]
 ],
 irix:[
 ["candlebite","Candle Bite",1,{damage:8,drain:2},"c","omen"],
 ["martyrswick","Martyr's Wick",0,{self:3,might:2},"c","sacrifice"],
 ["mothembrace","Moth Embrace",1,{heal:3,block:5},"c","shroud"],
 ["bloodpilgrim","Blood Pilgrim",1,{damage:4,perMissing:2},"c","bloodbrand"],
 ["bonecommunion","Bone Communion",1,{self:5,draw:3,energy:1},"u","requiem"],
 ["woundprayer","Wound Prayer",1,{heal:6,regen:2,self:2},"u","lumen"],
 ["saintsprice","Saint's Price",0,{self:8,aegis:2,exhaust:1},"u","shroud"],
 ["paleharvest","Pale Harvest",2,{damage:12,drain:5,all:true},"u","soulreap"],
 ["mothfuneral","Moth Funeral",1,{damage:6,execute:20,drain:3},"u","omen"],
 ["heartofthevoid","Heart of the Void",1,{damage:5,perMissing:5,hits:2},"r","bloodbrand"],
 ["blackresurrection","Black Resurrection",2,{heal:18,aegis:2,exhaust:1},"r","phoenix"],
 ["saintofruin","Saint of Ruin",0,{self:15,might:8,energy:2,exhaust:1},"r","sacrifice"]
 ],
 brann:[
 ["slagfist","Slag Fist",1,{damage:6,hits:2,burn:2},"c","hammer"],
 ["moltenrivet","Molten Rivet",0,{damage:4,burn:2},"c","molten"],
 ["hotshield","Hot Shield",1,{block:7,thorns:2},"c","plate"],
 ["furnacefeed","Furnace Feed",1,{might:2,bankEnergy:1},"c","temper"],
 ["warforged","Warforged",1,{block:8,might:3,self:2},"u","temper"],
 ["rivetrain","Rivet Rain",2,{damage:4,hits:3,all:true},"u","stormsplit"],
 ["boilerpressure","Boiler Pressure",1,{damage:5,growth:5,burn:3},"u","molten"],
 ["ironcrusher","Iron Crusher",2,{damage:24,pierce:1},"u","hammer"],
 ["heatsink","Heat Sink",1,{block:11,bankGuard:9},"u","plate"],
 ["tenfoldhammer","Tenfold Hammer",3,{damage:5,hits:7},"r","hammer"],
 ["livingfurnace","Living Furnace",2,{damage:18,burn:10,all:true},"r","molten"],
 ["kilnheart","Kiln Heart",1,{might:7,self:8,block:14},"r","temper"]
 ],
 selka:[
 ["wickedpipette","Wicked Pipette",0,{damage:3,poison:2},"c","spark"],
 ["flashmix","Flash Mix",0,{draw:1,damage:4},"c","catalyst"],
 ["frostflask","Frost Flask",1,{chill:5,burn:3},"c","frostlance"],
 ["pocketsolvent","Pocket Solvent",1,{damage:5,pierce:1,draw:1},"c","vial"],
 ["freakreaction","Freak Reaction",0,{energy:2,self:5,exhaust:1},"u","quicksilver"],
 ["unstablemixture","Unstable Mixture",1,{damage:4,perHand:3},"u","catalyst"],
 ["acidcasino","Acid Casino",0,{redraw:4,loseGold:5},"u","refraction"],
 ["redreagent","Red Reagent",1,{poison:5,mark:5,burn:3},"u","hallow"],
 ["aftershockbrew","Aftershock Brew",1,{block:6,bankEnergy:1,draw:2},"u","vial"],
 ["chemicalsun","Chemical Sun",2,{damage:7,hits:3,poison:4,burn:4,all:true},"r","catalyst"],
 ["illegalformula","Illegal Formula",0,{energy:4,self:11,draw:3,exhaust:1},"r","quicksilver"],
 ["bottledapocalypse","Bottled Apocalypse",2,{damage:8,perDiscard:3,all:true},"r","stormsplit"]
 ]
};
for(const [hero,rows] of Object.entries(NIGHTFALL_CARDS))for(const [id,name,cost,effects,rarity,artRef] of rows){
 const type=effects.damage||effects.harvest||effects.execute?"Strike":effects.block||effects.bankGuard?"Guard":"Skill";
 CARDS[id]={...C(name,cost,type,describe(effects),effects,CARDS[artRef]?.art||12,{c:"common",u:"uncommon",r:"rare"}[rarity]),hero,artRef,wild:true};
}
// Event-only burdens clutter the deck until purged. Tempering makes them less costly.
for(const [id,name,cost,effects,artRef] of [
 ["ashendebt","Ashen Debt",1,{exhaust:1},"sacrifice"],
 ["blackseal","Black Seal",2,{exhaust:1},"stillmirror"],
 ["clingecho","Clinging Echo",1,{retain:1},"echo"]
])CARDS[id]={...C(name,cost,"Skill",describe(effects),effects,CARDS[artRef].art,"common"),eventOnly:true,wild:true,artRef};
const HEROES=[
{id:"vela",name:"Vela",title:"The Brasswarden",tag:"Vanguard",art:0,color:"#e4a95c",hp:76,passive:"At each battle’s start, gain 5 guard.",bonus:{block:5},desc:"An oathbound knight carrying the last spark of a fallen sun. Protect the flame. Break the darkness.",deck:["cleave","cleave","cleave","ward","ward","ward","flare","flare","dawn","resolve"]},
{id:"orren",name:"Orren",title:"The Glass Oracle",tag:"Arcane",art:1,color:"#73cfef",hp:62,passive:"Start each battle with 1 Might.",bonus:{might:1},desc:"A scholar who sees tomorrow through a thousand splintered reflections. Bend the laws of light.",deck:["prism","prism","prism","mirror","mirror","ward","flare","fracture","refraction","refraction"]},
{id:"nymm",name:"Nymm",title:"The Thornspeaker",tag:"Venom",art:2,color:"#99c98f",hp:66,passive:"Start each opponent with 2 Venom.",bonus:{poison:2},desc:"The wild remembers every wound. Her thorn magic turns time itself into a weapon.",deck:["briar","briar","briar","root","root","root","ward","bloom","remedy","remedy"]},
{id:"irix",name:"Irix",title:"The Moth Saint",tag:"Sustain",art:3,color:"#c4a0f4",hp:64,passive:"Heal 3 HP after each victory.",bonus:{victoryHeal:3},desc:"A silent pilgrim guided by the pale lights between worlds. Sacrifice now to survive the long night.",deck:["omen","omen","omen","shroud","shroud","shroud","requiem","sacrifice","sacrifice","ward"]},
{id:"brann",name:"Brann",title:"The Iron Kiln",tag:"Power",art:4,color:"#e98c69",hp:84,passive:"Start with 1 Might.",bonus:{might:1},desc:"A walking forge containing an ancient fire. Hits hard, withstands punishment, and never cools.",deck:["hammer","hammer","hammer","plate","plate","plate","temper","temper","molten","ward"]},
{id:"selka",name:"Selka",title:"The Red Apothecary",tag:"Combo",art:5,color:"#ec8ba3",hp:60,passive:"Gain 1 extra Aether on the first turn.",bonus:{energy:1},desc:"A quick-fingered chemist with a dangerous curiosity. Chain small experiments into spectacular reactions.",deck:["spark","spark","spark","vial","vial","ward","quicksilver","quicksilver","catalyst","vial"]}];
const ALLIES=[
 {id:"sentinel",name:"Cinder Sentinel",role:"Vanguard",art:12,hp:28,attack:4,type:"Strike",color:"#79d0d1",skill:"Strikes and gains 2 guard."},
 {id:"moth",name:"Violet Wisp",role:"Arcanist",art:13,hp:21,attack:5,type:"Strike",color:"#bca0ed",skill:"Deals damage with precision."},
 {id:"fox",name:"Ember Fox",role:"Skirmisher",art:14,hp:22,attack:6,type:"Strike",color:"#f0b066",skill:"Fast precision strikes."},
 {id:"dryad",name:"Verdant Shade",role:"Healer",art:15,hp:24,attack:3,type:"Strike",color:"#a4d6aa",skill:"Heals wounded allies or strikes."}
];
function makeParty(ids=[]){
 return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>ALLIES.some(a=>a.id===id)).slice(0,2).map(id=>{const a=ALLIES.find(x=>x.id===id);return {id,uid:"ally-"+id,hp:a.hp,maxHp:a.hp,block:0,might:0};});
}
const ENEMIES=[
{id:"thorn",name:"Bramble Revenant",art:6,hp:31,patterns:[["attack",8],["guard",7],["attack",12]],desc:"An ancient hedge bound by a curse."},
{id:"crab",name:"Azure Shellback",art:7,hp:34,patterns:[["guard",9],["attack",10],["attack",13]],desc:"A subterranean beast with cobalt armor."},
{id:"ferry",name:"Pale Ferryman",art:8,hp:39,patterns:[["attack",9],["attack",6],["attack",14]],desc:"Collects the memories of lost travelers."},
{id:"wyrm",name:"Cinder Wyvern",art:9,hp:48,patterns:[["attack",13],["guard",10],["attack",17]],desc:"A predator born in molten glass."},
{id:"serpent",name:"Astral Serpent",art:10,hp:42,patterns:[["attack",11],["attack",6],["attack",15]],desc:"Slides between fractured constellations."},
{id:"monarch",name:"The Sunless Regent",art:11,hp:112,patterns:[["attack",17],["guard",15],["attack",7],["attack",24]],desc:"The crowned hollow at the heart of the citadel."}];
// Dedicated enemies: none of these monsters can appear in a standard Chamber.
const ELITES=[
 {id:"justiciar",name:"Ashen Justiciar",art:16,hp:79,patterns:[["attack",17],["guard",19],["attack",25],["attack",13]],desc:"An executioner forged from the last ashes of the citadel."},
 {id:"matriarch",name:"Veil Matriarch",art:17,hp:71,patterns:[["attack",11],["attack",20],["guard",15],["attack",24]],desc:"A spectral weaver that feeds on forgotten souls."},
 {id:"colossus",name:"Obsidian Colossus",art:18,hp:91,patterns:[["guard",22],["attack",23],["attack",14],["attack",28]],desc:"An ancient beast whose obsidian shell hides a restless heart."}
];
const monster=(id,name,art,hp,patterns,desc,frenzy)=>({id,name,art,hp,patterns,desc,frenzy});
const ACTS=[
 {id:"citadel",name:"The Ember Citadel",short:"Ember Citadel",color:"#e5b583",normal:ENEMIES.slice(0,5),elites:ELITES,regent:{...ENEMIES[5],hp:160,frenzy:[["attack",23],["expose",2],["attack",28],["guard",18]]},events:["wishing","smith","mirror","caravan","moth","crypt"]},
 {id:"mire",name:"The Mire of Glass",short:"Mire of Glass",color:"#8cddaa",normal:[
  monster("reedlurker","Reedglass Lurker",20,42,[["attack",10],["chill",3],["attack",15]],"A glass-skinned thing that stalks the reeds."),
  monster("mirewraith","Mire Wraith",21,38,[["attack",8],["expose",1],["attack",13]],"A drowned memory twisted by glass."),
  monster("leech","Sable Leech",22,47,[["attack",13],["heal",7],["attack",14]],"A blood-hungry mire predator.")],elites:[
  monster("spine","The Thousand-Spined",23,92,[["thorn",3],["attack",21],["expose",2],["attack",24]],"A monstrous centipede armored in bones."),
  monster("jaw","Gravejaw",24,106,[["guard",19],["attack",24],["chill",5],["attack",27]],"A colossal reptile wearing the swords of its victims.")],
  regent:monster("mirequeen","The Root-Crowned Queen",25,183,[["expose",2],["attack",19],["heal",11],["attack",24]],"A queen of crystal, roots and the drowned.",[["thorn",4],["attack",24],["attack",11],["attack",27]]),events:["garden","altar","river","reedcoven","hollowboat","glassroots"]},
 {id:"foundry",name:"The Hollow Foundry",short:"Hollow Foundry",color:"#ffad73",normal:[
  monster("imp","Furnace Imp",26,45,[["attack",12],["expose",1],["attack",18]],"A mischievous ember engine."),
  monster("hound","Iron Hound",27,53,[["attack",17],["guard",11],["attack",15]],"Hunts to the rhythm of iron chains."),
  monster("anvil","Anvil Husk",28,59,[["guard",15],["attack",17],["attack",19]],"A broken foundry worker animated by fire.")],elites:[
  monster("crucible","Crucible Weaver",29,106,[["thorn",4],["attack",11],["attack",25],["guard",16]],"A molten engine with six blades."),
  monster("slag","Slag Titan",30,119,[["guard",23],["attack",29],["expose",2],["attack",26]],"An abandoned titan, still burning.")],
  regent:monster("furnacesovereign","The Furnace Sovereign",31,207,[["guard",19],["attack",25],["thorn",3],["attack",30]],"The terrible lord of the entire furnace.",[["attack",32],["aegis",1],["attack",29],["expose",2]]),events:["fire","beast","storm","slagpool","forgebell","brassauction"]},
 {id:"ossuary",name:"The Astral Ossuary",short:"Astral Ossuary",color:"#ccadff",normal:[
  monster("starmoth","Starbone Moth",32,50,[["attack",15],["chill",4],["attack",9]],"A luminous carrion eater of dead stars."),
  monster("stargazer","Hollow Stargazer",33,54,[["attack",10],["aegis",1],["attack",17]],"An astronomer with empty constellations for eyes."),
  monster("mantis","Astral Mantis",34,60,[["attack",19],["expose",1],["attack",20]],"A many-eyed predator in the space between worlds.")],elites:[
  monster("chimera","Ossuary Chimera",35,117,[["aegis",1],["attack",26],["attack",13],["attack",29]],"A winged crystal skull stitched from fallen constellations."),
  monster("scorpion","The Constellation Scourge",36,124,[["guard",22],["expose",2],["attack",31],["chill",8]],"A stellar scorpion whose armor holds galaxies.")],
  regent:monster("lichregent","The Starless Empress",37,234,[["aegis",1],["attack",13],["attack",28],["chill",8]],"The empress of a dead galaxy.",[["attack",33],["expose",3],["attack",16],["attack",35]]),events:["oracle","clock","fate","starwell","moonarchive","bonecomet"]},
 {id:"zenith",name:"The Black Zenith",short:"Black Zenith",color:"#f29a9b",normal:[
  monster("voidwolf","Voidfang",38,60,[["attack",20],["chill",5],["attack",23]],"A hunter born in the eclipse."),
  monster("faceless","Faceless Headsman",39,66,[["expose",2],["attack",22],["guard",14]],"Silence given a blade."),
  monster("crawler","Nightwing Crawler",40,57,[["attack",11],["attack",20],["aegis",1]],"A living shadow with a thousand eyes.")],elites:[
  monster("gryphon","Blackwing Harrow",41,135,[["attack",28],["aegis",1],["chill",9],["attack",33]],"The nightmare that watches the last gate."),
  monster("abyssknight","Abyssal Oathbreaker",42,147,[["thorn",5],["attack",34],["guard",26],["attack",30]],"An unholy knight bound to the void.")],
  regent:monster("voidking","The King Beyond the Eclipse",43,273,[["attack",31],["aegis",1],["expose",3],["attack",16],["attack",34]],"The ancient ruler of the Black Zenith.",[["attack",39],["thorn",5],["attack",18],["attack",41],["expose",3]]),events:["vault","echo","statue","voidgate","lastbell","eclipsecourt"]}
];
// The invasion: distinctive formations and telegraphed battle plans, not just larger health bars.
const SUMMONS={
 rat:monster("rat","Grave Rat",45,10,[["attack",3],["guard",2],["attack",5]],"Bites in a pack."),
 kilnling:monster("kilnling","Kilnling",49,19,[["attack",7],["guard",5],["attack",9]],"A disposable living furnace.")
};
const duchess={...monster("ratduchess","The Rat Duchess",44,108,[["summon",2],["rally",3],["sweep",11],["heal",14]],"Five rats attend her; replace the fallen and empower her brood."),summon:"rat",escort:5};
const bellfounder={...monster("bellfounder","The Bellfounder",46,122,[["summon",2],["guard",18],["rally",4],["sweep",18]],"Every bell toll calls fresh metal into battle."),summon:"kilnling",escort:1};
const conductor=monster("boneconductor","The Bone Conductor",47,145,[["drain",1],["sweep",16],["charge",1],["sweep",29]],"Steals your next turn's Aether before conducting a catastrophic strike.");
ACTS[1].elites.push(duchess);
ACTS[2].elites.push(bellfounder);
ACTS[3].elites.push(conductor);
ACTS[4].regent.art=48;
ACTS[4].regent.name="The Ten-Metre King";
ACTS[4].regent.desc="His colossal eclipse blade cleaves the whole party; exploit the turns when he raises it.";
ACTS[4].regent.patterns=[["charge",1],["sweep",32],["guard",25],["attack",30],["drain",1]];
ACTS[4].regent.frenzy=[["sweep",43],["charge",1],["sweep",39],["attack",35]];
ACTS[1].regent.patterns=[["expose",2],["sweep",17],["heal",11],["attack",24]];
ACTS[2].regent.summon="kilnling";
ACTS[2].regent.patterns=[["summon",2],["attack",25],["rally",4],["sweep",23]];
ACTS[2].regent.frenzy=[["sweep",27],["summon",1],["attack",29],["expose",2]];
ACTS[3].regent.patterns=[["drain",1],["attack",13],["sweep",23],["chill",8]];
ACTS[3].regent.frenzy=[["sweep",28],["expose",3],["drain",2],["attack",35]];
// Menagerie: each realm gains two ordinary foes and a dedicated elite.
const BESTIARY=[
 [
  {...monster("waxknight","Candlecrypt Knight",51,35,[["shatter",6],["guard",8],["flurry",5],["summon",1],["attack",13]],"Cracks Guard, then calls a wax revenant."),summon:"waxskull"},
  monster("mothhound","Gloam Hound",52,30,[["flurry",5],["chill",3],["siphon",9],["attack",13]],"A winged hound that feeds on unguarded wounds."),
  monster("carrionlion","The Carrion Crown",53,90,[["fury",2],["flurry",9],["shatter",12],["guard",18],["rend",7]],"Its chain flail batters Guard and strikes repeatedly.")
 ],[
  monster("boghag","The Fen Widow",54,44,[["brand",4],["expose",1],["siphon",12],["ward",9],["attack",15]],"Marks prey and shields her kin."),
  monster("mirrorleech","Mirror Lamprey",55,45,[["siphon",12],["flurry",6],["heal",8],["attack",16]],"Drinks the life it tears from its victims."),
  monster("marshblade","The Mire Executioner",56,102,[["shatter",12],["guard",16],["flurry",10],["fury",2],["sweep",18]],"The swamp's executioner destroys Guard before its killing sequence.")
 ],[
  {...monster("furnacepriest","Censer Priest",57,47,[["summon",1],["ward",10],["brand",4],["siphon",14],["attack",18]],"Summons clockwork vermin and shields the congregation."),summon:"clockmite"},
  monster("chainbeast","Iron Chainbeast",58,56,[["flurry",7],["shatter",10],["guard",13],["rend",6]],"A many-legged engine of chained blades."),
  {...monster("siegeclock","The Siege Clock",59,118,[["summon",2],["ward",12],["rend",8],["charge",1],["sweep",24],["fury",2]],"Deploys clockwork mites before its siege hammers descend."),summon:"clockmite"}
 ],[
  monster("glassdragon","Astral Bone Drake",60,58,[["sweep",11],["chill",5],["flurry",8],["aegis",1],["attack",21]],"A glass-boned dragon that freezes its prey."),
  monster("bellsiren","Gravebell Siren",61,53,[["corrupt",2],["siphon",14],["ward",10],["expose",2],["attack",17]],"Her funeral song fills your hand with curses."),
  monster("orbitalwarden","The Orbital Warden",62,126,[["aegis",1],["rend",9],["shatter",16],["ward",15],["fury",3],["sweep",22]],"Orbiting blades hammer through defenses.")
 ],[
  monster("voidbutcher","Void Butcher",63,68,[["shatter",15],["siphon",17],["flurry",10],["fury",2],["attack",24]],"Rips away Guard and feasts on the resulting wounds."),
  {...monster("eclipseharvester","Eclipse Harvester",64,60,[["summon",1],["corrupt",2],["siphon",19],["ward",13],["attack",23]],"Harvests memories, summoning larvae from the dark."),summon:"voidlarva"},
  {...monster("abyssalemperor","The Abyssal Emperor",65,148,[["summon",2],["fury",3],["rend",11],["drain",1],["shatter",18],["sweep",27]],"A six-armed sovereign who calls void larvae and grows more furious."),summon:"voidlarva"}
 ]
];
Object.assign(SUMMONS,{
 waxskull:monster("waxskull","Wax Revenant",66,15,[["guard",3],["flurry",3],["attack",6]],"A restless skull held together by wax."),
 clockmite:monster("clockmite","Clockwork Mite",67,17,[["flurry",4],["ward",3],["attack",7]],"A small clockwork predator."),
 voidlarva:monster("voidlarva","Void Larva",68,22,[["chill",3],["siphon",7],["attack",9]],"A young parasite from beyond the eclipse.")
});
for(const [i,newFoes] of BESTIARY.entries()){
 ACTS[i].normal.push(...newFoes.slice(0,2));ACTS[i].elites.push(newFoes[2]);
}
// Nightfall encounters; distinct opening moves make their tactics immediately visible.
const NIGHTFALL_FOES=[
 [
  {...monster("waxgargoyle","The Candle Gargoyle",69,36,[["brand",4],["flurry",5],["aegis",1],["attack",14],["disarm",2]],"A melting grotesque that brands its prey with burning wax."),rank:"normal"},
  monster("grinningchest","The Grinning Chest",70,42,[["corrupt",1],["crush",10],["heal",7],["siphon",12],["guard",8]],"The treasure bites back."),
  {...monster("cathedralspider","Mother of the Cathedral",71,93,[["summon",2],["brand",6],["rend",7],["howl",3],["crush",18]],"A stained-glass spider that calls her restless wax children."),summon:"waxskull",rank:"elite"}
 ],
 [
  monster("drownedpuppet","Drowned Marionette",72,44,[["disarm",3],["rend",5],["brand",4],["siphon",12],["ward",7]],"The swamp pulls its strings."),
  monster("mossjaw","Grandfather Mossjaw",73,58,[["crush",14],["heal",8],["attack",17],["brand",5],["sweep",11]],"An ancient crocodile with a mouth full of mushrooms."),
  {...monster("swampchoir","The Swamp Choir",74,106,[["corrupt",2],["howl",3],["sweep",14],["rend",8],["ward",12],["crush",21]],"Three throats sing a hymn that poisons your deck."),rank:"elite"}
 ],
 [
  monster("guillotine","The Walking Guillotine",75,61,[["crush",15],["brand",6],["attack",21],["disarm",3],["rend",8]],"Its executioner's blade refuses to stay still."),
  {...monster("boilerfiend","The Boiler Fiend",77,128,[["disarm",4],["crush",24],["sweep",20],["fury",4],["corrupt",2],["rend",11]],"A walking furnace whose belly screams with stolen souls."),rank:"elite"}
 ],
 [
  {...monster("brassbrood","Astral Brass Broodmother",76,56,[["summon",2],["howl",2],["flurry",7],["ward",10],["crush",16]],"A star-forged war machine that hatches clockwork mites."),summon:"clockmite"},
  {...monster("crystalbishop","Bishop of Shattered Stars",79,137,[["brand",9],["corrupt",2],["aegis",2],["crush",25],["howl",4],["rend",12]],"A halo of broken stars conceals a terrible face."),rank:"elite"}
 ],
 [
  monster("moonmedusa","Moon Medusa",78,64,[["corrupt",1],["chill",6],["flurry",9],["brand",7],["siphon",18]],"Gossamer tentacles steal the light."),
  {...monster("eclipsehydra","The Eclipse Hydra",80,167,[["summon",2],["howl",4],["rend",13],["corrupt",2],["crush",30],["sweep",27]],"Three voracious heads call larvae from the dark."),summon:"voidlarva",rank:"elite"}
 ]
];
for(let i=0;i<ACTS.length;i++)for(const foe of NIGHTFALL_FOES[i]){
 (foe.rank==="elite"?ACTS[i].elites:ACTS[i].normal).push(foe);
}
// Extend older enemies' identities without replacing their opening moves.
const EXTRA_MOVES={
 thorn:[["thorn",2],["flurry",5]],crab:[["crush",7],["guard",12]],ferry:[["siphon",9],["brand",4]],wyrm:[["sweep",10],["fury",2]],serpent:[["rend",4],["chill",3]],
 justiciar:[["shatter",13],["flurry",9]],matriarch:[["brand",4],["siphon",13]],colossus:[["fury",3],["shatter",15]],
 reedlurker:[["flurry",6],["ward",7]],mirewraith:[["disarm",3],["siphon",10]],leech:[["siphon",12],["rend",4]],spine:[["rend",7],["ward",8]],jaw:[["shatter",14],["fury",2]],
 imp:[["flurry",6],["fury",1]],hound:[["rend",5],["shatter",9]],anvil:[["ward",10],["shatter",10]],crucible:[["rend",8],["fury",2]],slag:[["shatter",16],["sweep",22]],
 starmoth:[["brand",4],["flurry",7]],stargazer:[["ward",10],["corrupt",1]],mantis:[["rend",6],["shatter",12]],chimera:[["siphon",17],["flurry",11]],scorpion:[["rend",8],["shatter",15]],
 voidwolf:[["flurry",9],["siphon",17]],faceless:[["shatter",15],["brand",4]],crawler:[["rend",6],["ward",12]],gryphon:[["sweep",23],["fury",3]],abyssknight:[["shatter",19],["rend",10]],
 ratduchess:[["ward",8],["howl",2]],bellfounder:[["ward",12],["shatter",14]],boneconductor:[["corrupt",2],["rend",9]],
 monarch:[["shatter",12],["flurry",10]],mirequeen:[["siphon",18],["brand",4]],furnacesovereign:[["ward",14],["rend",9]],lichregent:[["corrupt",2],["rend",10]],voidking:[["shatter",20],["rend",12]]
};
for(const realm of ACTS)for(const e of [...realm.normal,...realm.elites,realm.regent])if(EXTRA_MOVES[e.id])e.patterns.push(...EXTRA_MOVES[e.id]);
for(const realm of ACTS)realm.regent.frenzy.push(["fury",2]);
const DAMAGE_MOVES=["attack","sweep","flurry","rend","siphon","shatter","crush"];
const SCALED_MOVES=[...DAMAGE_MOVES,"guard","ward"];
const MULTI_HITS={flurry:2,rend:3};
// Later chambers are progressively more dangerous, not retroactively changed in old saves.
const ACT_HP_SCALE=[1,1.10,1.20,1.32,1.45],ACT_POWER_SCALE=[1,1.08,1.16,1.25,1.35];
// Vharak invades an otherwise ordinary route chamber. Early manifestations are weaker;
 // later appearances outclass the elites of that act.
const DEMON={...monster("rift-tyrant","Vharak, the Rift Tyrant",50,126,[["charge",1],["sweep",19],["drain",1],["attack",23],["guard",18]],"The gate bows inward. Vharak taxes Aether, sweeps the party and sheds its seals at half vitality.",[["aegis",1],["sweep",26],["attack",25],["drain",1],["charge",1],["sweep",29]])};
const actData=s=>ACTS[Math.max(0,Math.min(ACTS.length-1,s.act||0))];
const ALL_ENEMIES=[...ACTS.flatMap(a=>[...a.normal,...a.elites,a.regent]),...Object.values(SUMMONS),DEMON];
const TYPES={battle:{name:"Chamber",icon:"⚔"},event:{name:"Event",icon:"?"},elite:{name:"Elite",icon:"✦"},camp:{name:"Sanctum",icon:"♨"},shop:{name:"Bazaar",icon:"◈"},cache:{name:"Relic vault",icon:"◇"},loom:{name:"Rare chamber",icon:"☾"},boss:{name:"Regent",icon:"♛"},demon:{name:"Super Elite",icon:"⛧"}};
const RELICS=[
{id:"amber",name:"Amber Heart",text:"+5 maximum HP and heal 5.",kind:"maxHP",amount:5},
{id:"lantern",name:"Ghost Lantern",text:"Gain 3 guard at each battle’s start.",kind:"guard",amount:3},
{id:"talisman",name:"Sunstone Talisman",text:"Gain 1 Might at each battle’s start.",kind:"might",amount:1},
{id:"ink",name:"Oracle Ink",text:"Draw 1 additional card on the first turn.",kind:"draw",amount:1},
{id:"mirror",name:"Broken Halo",text:"Start each battle with 1 Might.",kind:"might",amount:1},
{id:"bastion",name:"Last Bastion",text:"Gain 2 Guard at the start of every round.",kind:"roundGuard",amount:2},
{id:"coin",name:"Hollow Coin",text:"+8 embers after each victory.",kind:"gold",amount:8},
{id:"seed",name:"Nightseed",text:"Heal 2 HP after every victory.",kind:"heal",amount:2},
{id:"eclipse",name:"Eclipse Sigil",text:"From the Loom: +1 Aether on the first turn of every battle.",kind:"energy",amount:1}
];
const REGENT_REWARDS=[
 [{id:"embercrown",name:"Crown of the First Flame",text:"+1 Aether every turn.",kind:"roundEnergy",amount:1},
  {id:"sunoath",name:"Oath of the Fallen Sun",text:"+24 maximum HP immediately. Heal 24 HP.",kind:"maxHP",amount:24},
  {id:"echoscepter",name:"Scepter of Endless Echoes",text:"Draw 1 additional card every turn.",kind:"roundDraw",amount:1}],
 [{id:"mireheart",name:"Heart of the Glass Mire",text:"Heal 7 HP after every victory. Gain 10 maximum HP now.",kind:"heal",amount:7,bonusMax:10},
  {id:"glassthrone",name:"Throne of Living Glass",text:"Begin every battle with 5 Thorns.",kind:"thorns",amount:5},
  {id:"verdanteye",name:"The Verdant Eye",text:"Begin each battle with 3 Might.",kind:"might",amount:3}],
 [{id:"forgesoul",name:"Soul of the Great Furnace",text:"Gain 6 Guard at the start of every turn. Gain 12 maximum HP now.",kind:"roundGuard",amount:6,bonusMax:12},
  {id:"forgecrown",name:"Crown of the Furnace Sovereign",text:"+2 opening Aether. Immediately receive two rare cards and temper three cards.",kind:"energy",amount:2,rare:2,upgrade:3},
  {id:"forgegold",name:"Treasury of Burning Gold",text:"+20 embers after each victory. Receive 120 embers and temper four cards.",kind:"gold",amount:20,gold:120,upgrade:4}],
 [{id:"astralclock",name:"The Eternal Astral Clock",text:"Draw 1 additional card each turn. Gain 1 Might at battle start.",kind:"roundDraw",amount:1,bonusMight:1},
  {id:"astralaegis",name:"Aegis of the Dead Stars",text:"Begin every battle with 2 Aegis. Gain 15 maximum HP now.",kind:"aegis",amount:2,bonusMax:15},
  {id:"astralcomet",name:"Comet of the Starless Throne",text:"Begin each battle with 5 Might.",kind:"might",amount:5}]
].map(row=>row.map(r=>({...r,regent:true})));
RELICS.push(...REGENT_REWARDS.flat());
for(const r of RELICS)r.rarity=r.regent||r.id==="eclipse"?"legendary":r.kind==="energy"||r.kind==="roundGuard"?"rare":"common";
// Named expedition relics. Every entry is backed by an engine trigger, not a cosmetic-only bonus.
const RELIC_FAMILIES=[
 ["maxHP","✚",n=>"+"+n+" maximum HP; heal "+n+".",[["Heart of the Red Oak",4],["Gilded Morrow",7],["Bloodstone Reliquary",10]]],
 ["guard","⬟",n=>"Gain "+n+" Guard when a battle begins.",[["Copper Vambrace",2],["Palisade Shard",4],["Fortress Keystone",6]]],
 ["might","⚔",n=>"Gain "+n+" Might when a battle begins.",[["Whetstone of Dawn",1],["Briar Warhorn",2]]],
 ["draw","▤",n=>"Draw "+n+" additional cards on the first turn.",[["White Quill",1],["Cartographer’s Eye",2]]],
 ["roundGuard","⬟",n=>"Gain "+n+" Guard at the start of every turn.",[["Watchman’s Buckle",1],["Ivory Rampart",3],["Halo of Stone",4]]],
 ["gold","◈",n=>"Gain "+n+" embers after each victory.",[["Copper Beetle",5],["Lion’s Purse",10],["Merchant’s Seal",14]]],
 ["heal","✚",n=>"Restore "+n+" HP after each victory.",[["Silverbloom",1],["Amber Bandage",3],["Pilgrim’s Chalice",4]]],
 ["energy","✦",n=>"Gain "+n+" additional Aether on the first turn.",[["Glass Capacitor",1],["Heart of the Dynamo",2]]],
 ["aegis","◇",n=>"Gain "+n+" Aegis when a battle starts.",[["Veiled Pearl",1],["Mirror of Kings",2]]],
 ["thorns","⚜",n=>"Gain "+n+" Thorns when a battle starts.",[["Thorn Circlet",2],["Bramble Collar",3],["Crown of Barbs",4]]],
 ["startRegen","✚",n=>"Start each battle with "+n+" Renewal.",[["Verdant Bell",2],["Sap Vessel",3],["Evergreen Heart",4]]],
 ["openingVenom","☠",n=>"Inflict "+n+" Venom on all enemies when a battle starts.",[["Adder Fang",2],["Mire Perfume",3],["Viper Reliquary",4]]],
 ["openingScorch","♨",n=>"Inflict "+n+" Scorch on all enemies when a battle starts.",[["Cinder Pin",2],["Salamander Scale",3],["Furnace Ember",5]]],
 ["openingMark","◎",n=>"Mark all enemies for "+n+" at the start of battle.",[["Hunter’s Eye",2],["Crimson Compass",4],["Executioner’s Stamp",6]]],
 ["openingChill","❄",n=>"Inflict "+n+" Chill on all enemies when a battle starts.",[["Winter Pebble",2],["Frozen Tear",4],["Hailstone Crown",6]]],
 ["openingFrailty","▼",n=>"Inflict "+n+" Frailty on all enemies when a battle starts.",[["Withered Bone",1],["Silver Manacle",2]]],
 ["openingExposed","◎",n=>"Inflict "+n+" Exposed on all enemies when a battle starts.",[["Fractured Mask",1],["Splintered Visor",2]]],
 ["allyGuard","⬟",n=>"All companions gain "+n+" Guard at the start of battle.",[["Bonded Pennant",3],["Guardian’s Leash",5],["Pack Bulwark",7]]],
 ["allyMight","⚔",n=>"All companions gain "+n+" Might at the start of battle.",[["Onyx Whistle",1],["Warband Standard",2]]],
 ["allyRegen","✚",n=>"All companions gain "+n+" Renewal at the start of battle.",[["Wildsong Reed",2],["Warden’s Seed",3],["Lantern of Nesting",4]]],
 ["allyAegis","◇",n=>"All companions gain "+n+" Aegis at the start of battle.",[["Feathered Shield",1],["Twin Moon Charm",2]]],
 ["roundHeal","✚",n=>"Heal "+n+" HP at the start of each turn after the first.",[["Ivory Stitch",1],["Mending Hourglass",2]]],
 ["thirdRoundMight","⚔",n=>"Gain "+n+" Might every third turn.",[["Triune Blade",1],["Tempered Metronome",2]]],
 ["thirdRoundEnergy","✦",n=>"Gain "+n+" Aether every third turn.",[["Silver Escapement",1],["Astral Pendulum",2]]],
 ["thirdRoundDraw","▤",n=>"Draw "+n+" extra cards every third turn.",[["Raven Ledger",1],["Scribe’s Hourglass",2]]],
 ["thirdRoundGuard","⬟",n=>"Gain "+n+" Guard every third turn.",[["Hollow Watch",4],["Guardian’s Dial",6],["Fortress Clock",8]]],
 ["firstCardGuard","⬟",n=>"Gain "+n+" Guard after playing the first card each turn.",[["Linen Wrap",2],["Caldera Shield",3],["Bastion Rune",4]]],
 ["firstCardDraw","▤",n=>"Draw "+n+" additional card after the first card each turn.",[["Pages of Echoes",1]]],
 ["firstCardHeal","✚",n=>"Restore "+n+" HP after the first card each turn.",[["Pearl Suture",1],["Moon Thread",2]]],
 ["thirdCardGuard","⬟",n=>"Gain "+n+" Guard after playing the third card each turn.",[["Third Seal",4],["Triskelion Plate",6],["Knight’s Knot",8]]],
 ["thirdCardDraw","▤",n=>"Draw "+n+" additional cards after the third card each turn.",[["Triple Bookmark",1],["Scriptorium Key",2]]],
 ["thirdCardEnergy","✦",n=>"Gain "+n+" Aether after playing the third card each turn.",[["Chain Capacitor",1]]],
 ["thirdCardMight","⚔",n=>"Gain "+n+" Might after playing the third card each turn.",[["Dancing Sabre",1],["Waltz of Ash",2]]],
 ["thirdCardHeal","✚",n=>"Heal "+n+" HP after playing the third card each turn.",[["Healer’s Chime",2],["Clover Locket",3],["Mercy Bell",4]]],
 ["potionEnergy","✦",n=>"Gain "+n+" Aether whenever you drink or throw a potion.",[["Alchemist’s Coil",1],["Effervescent Crucible",2]]],
 ["potionHeal","✚",n=>"Heal "+n+" HP whenever you use a potion.",[["Mossglass Dropper",2],["Amber Distiller",4],["Necklace of Vials",6]]],
 ["potionGuard","⬟",n=>"Gain "+n+" Guard whenever you use a potion.",[["Medic’s Flask",4],["Iron Alembic",6],["Crystal Carafe",8]]],
 ["victoryAllyHeal","✚",n=>"Heal all living companions by "+n+" HP after a victory.",[["Pack Ration",2],["Nest of Embers",4],["Song of Return",6]]],
 ["flawlessGold","◈",n=>"Gain "+n+" extra embers after a flawless victory.",[["Untarnished Coin",12],["Golden Oath",20],["Perfect Crown",30]]],
 ["quickGold","◈",n=>"Gain "+n+" extra embers after winning within three turns.",[["Courier’s Token",10],["Swiftstep Medal",16],["Thunder Purse",24]]],
 ["gainGold","◈",n=>"Gain "+n+" embers immediately on collecting this relic.",[["Buried Satchel",30],["Gem Cache",50],["Royal Signet",70]]]
];
for(const [kind,icon,desc,entries] of RELIC_FAMILIES)for(const [i,[name,amount]] of entries.entries()){
 const id="relic-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,"");
 RELICS.push({id,name,kind,amount,icon,rarity:entries.length===1?"rare":i===entries.length-1?"rare":i===0?"common":"uncommon",text:desc(amount)});
}


// Expedition synergies: newly unlocked relics reward different deck strategies.
const SYNERGY_RELICS=[
 ["firstStrikeGuard","⬟",n=>"Gain "+n+" Guard after the first damaging card each turn.",[["Razor Buckler",3],["Swordbreakers Crest",5]]],
 ["firstStrikeDraw","▤",n=>"Draw "+n+" additional card"+(n===1?"":"s")+" after the first damaging card each turn.",[["Gamblers Strop",1],["Duelists Codex",2]]],
 ["firstStrikeVenom","☠",n=>"Apply "+n+" Venom to each surviving target of your first damaging card each turn.",[["Blackadder Tooth",2],["Ninefang Idol",4]]],
 ["firstStrikeScorch","♨",n=>"Apply "+n+" Scorch to each surviving target of your first damaging card each turn.",[["Cinder Lash",2],["Pyre Hunters Totem",4]]],
 ["firstSkillMight","⚔",n=>"Gain "+n+" Might after the first Skill card each turn.",[["Tacticians Tally",1],["Strategists Crown",2]]],
 ["firstSkillGuard","⬟",n=>"Gain "+n+" Guard after the first Skill card each turn.",[["Hidden Scabbard",3],["Shield Scriptorium",5]]],
 ["firstGuardMight","⚔",n=>"Gain "+n+" Might after the first Guard card each turn.",[["Iron Psalm",1],["Vigilant Blade",2]]],
 ["firstGuardHeal","✚",n=>"Heal "+n+" HP after the first Guard card each turn.",[["Hearth Buckle",1],["Amber Sutra",2]]],
 ["firstGuardDraw","▤",n=>"Draw "+n+" additional card"+(n===1?"":"s")+" after the first Guard card each turn.",[["Defenders Ledger",1],["Archivists Ward",2]]],
 ["firstStatusGuard","⬟",n=>"Gain "+n+" Guard after the first card that inflicts a hostile status each turn.",[["Sealed Hex Jar",3],["Witch Lantern",5]]],
 ["firstStatusDraw","▤",n=>"Draw "+n+" additional card"+(n===1?"":"s")+" after the first card that inflicts a hostile status each turn.",[["Apothecarys Notes",1],["Viper Manuscript",2]]],
 ["fourthCardEnergy","✦",n=>"Gain "+n+" Aether after playing the fourth card each turn.",[["Clockwork Knot",1],["Fourth Bell",2]]],
 ["fourthCardGuard","⬟",n=>"Gain "+n+" Guard after playing the fourth card each turn.",[["Knot of Four",4],["Citadel Tessera",8]]],
 ["fourthCardMight","⚔",n=>"Gain "+n+" Might after playing the fourth card each turn.",[["Rhythm Stone",1],["Marching Drum",2]]],
 ["sixthCardAegis","◇",n=>"Gain "+n+" Aegis after playing the sixth card each turn.",[["Sixfold Seal",1],["Fortunes Sextant",2]]],
 ["secondRoundEnergy","✦",n=>"Gain "+n+" additional Aether at the start of turn two.",[["Mornings Echo",1],["Dawn Engine",2]]],
 ["secondRoundMight","⚔",n=>"Gain "+n+" Might at the start of turn two.",[["Sleepers Claw",2],["Waking Colossus",3]]],
 ["secondRoundDraw","▤",n=>"Draw "+n+" additional card"+(n===1?"":"s")+" at the start of turn two.",[["Twilight Index",1],["Second Chapter",2]]],
 ["secondRoundAegis","◇",n=>"Gain "+n+" Aegis at the start of turn two.",[["Second Vigil",1],["Pearl of Tomorrow",2]]],
 ["fifthRoundMight","⚔",n=>"Gain "+n+" Might every fifth turn.",[["Siege Ticker",2],["Hour of Reckoning",4]]],
 ["potionMight","⚔",n=>"Gain "+n+" Might whenever you use a potion.",[["Bottled Fury",1],["Crucibles Fang",2]]],
 ["potionDraw","▤",n=>"Draw "+n+" additional card"+(n===1?"":"s")+" whenever you use a potion.",[["Distillers Folio",1],["Transmuters Glass",2]]],
 ["potionAegis","◇",n=>"Gain "+n+" Aegis whenever you use a potion.",[["Vial Ward",1],["Phial of Shelter",2]]],
 ["victoryBelowHalfHeal","✚",n=>"Restore "+n+" extra HP when you win a battle at half HP or less.",[["Undying Candle",3],["Phoenixs Breath",6]]],
 ["eliteGold","◈",n=>"Gain "+n+" extra embers when defeating an elite or demon.",[["Hunters Crest",18],["Champions Trophy",30]]]
];
const NEW_RELICS=SYNERGY_RELICS.flatMap(([kind,icon,desc,entries])=>entries.map(([name,amount],i)=>({
 id:"relic-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,""),name,kind,amount,icon,rarity:i?"rare":"uncommon",text:desc(amount)
})));
// Rare cousins provide additional mechanics so these are not just scaled duplicates.
const RELIC_TWISTS={
 "relic-swordbreakers-crest":"Also inflict 1 Frailty on surviving targets.",
 "relic-duelists-codex":"If the damaging card targeted multiple enemies, gain 1 Aether.",
 "relic-ninefang-idol":"Also apply 2 Mark to surviving targets.",
 "relic-pyre-hunters-totem":"Also inflict 1 Exposed on surviving targets.",
 "relic-strategists-crown":"Draw 1 if that Skill costs at least 2 Aether.",
 "relic-shield-scriptorium":"Living companions also gain 2 Guard.",
 "relic-vigilant-blade":"Living companions also gain 1 Might.",
 "relic-amber-sutra":"Living companions also heal 2 HP.",
 "relic-archivists-ward":"If the Guard card targets a companion, give them 1 Aegis.",
 "relic-witch-lantern":"If the card inflicts statuses on multiple enemies, also gain 1 Aegis.",
 "relic-viper-manuscript":"If the card inflicts statuses on multiple enemies, also gain 1 Aether.",
 "relic-fourth-bell":"Also draw 1 card.",
 "relic-citadel-tessera":"Also gain 1 Aegis.",
 "relic-marching-drum":"Living companions also gain 1 Might.",
 "relic-fortunes-sextant":"Also restore 4 HP.",
 "relic-waking-colossus":"Also gain 4 Guard.",
 "relic-pearl-of-tomorrow":"Also gain 2 Renewal.",
 "relic-hour-of-reckoning":"Also gain 2 Aether.",
 "relic-crucibles-fang":"Also inflict 1 Scorch on all enemies.",
 "relic-transmuters-glass":"Also restore 2 HP.",
 "relic-phial-of-shelter":"Living companions also gain 3 Guard.",
 "relic-phoenixs-breath":"Living companions also heal 4 HP.",
 "relic-champions-trophy":"Also restore 4 HP."
};
for(const relic of NEW_RELICS)if(RELIC_TWISTS[relic.id])relic.text+=" "+RELIC_TWISTS[relic.id];
RELICS.push(...NEW_RELICS);

const Q=(id,ally,name,first,second)=>({id,ally,name,goal:first.label,metric:first.metric,target:first.target,mode:first.mode,steps:[first,second]});
const task=(metric,target,label,mode="sum")=>({metric,target,label,mode});
const QUESTS=[
 Q("bulwark","sentinel","Hold the Last Gate",task("roundGuard",34,"Generate 34 Guard in one turn","max"),task("blocked",160,"Absorb 160 damage with Guard")),
 Q("flawless","sentinel","Untouched Oath",task("flawless",5,"Win 5 flawless battles"),task("regents",1,"Defeat a Regent")),
 Q("warder","sentinel","Shield of the Lost",task("blocked",180,"Absorb 180 damage with Guard"),task("elites",2,"Defeat 2 elite monsters")),
 Q("cascade","moth","Spellweaver's Trial",task("chainRounds",7,"Play 4 cards in a turn, 7 times"),task("elites",2,"Defeat 2 elite monsters")),
 Q("hexer","moth","The Violet Constellation",task("afflict",80,"Apply 80 hostile status stacks"),task("regents",1,"Defeat a Regent")),
 Q("collector","moth","Fragments of a Dream",task("cards",10,"Obtain 10 new cards"),task("upgrades",5,"Temper 5 cards")),
 Q("burst","fox","Ember Pursuit",task("roundDamage",55,"Deal 55 actual damage in one turn","max"),task("elites",2,"Defeat 2 elite monsters")),
 Q("swift","fox","Strike Before Dawn",task("swift",6,"Win 6 battles within 3 rounds"),task("regents",1,"Defeat a Regent")),
 Q("elitehunt","fox","Hunter of Crowns",task("elites",4,"Defeat 4 elite monsters"),task("damageTotal",550,"Deal 550 actual damage")),
 Q("wander","dryad","Roots of the Forgotten",task("explore",5,"Visit all 5 non-combat room types","max"),task("events",8,"Resolve 8 events")),
 Q("mercy","dryad","Life from Ashes",task("healed",110,"Restore 110 actual HP"),task("regents",1,"Defeat a Regent")),
 Q("curious","dryad","Secrets Beneath the Stone",task("events",8,"Resolve 8 mysterious events"),task("relics",3,"Acquire 3 relics"))
];
const E=(id,name,art,desc,choices)=>({id,name,art,desc,choices});
const O=(name,detail,effects)=>({name,detail,effects});
const EVENTS=[
 E("wishing","The Wishing Well","lumen","The well spits back your own reflection, holding a crown of drowned stars. It will not let you leave empty-handed.",[
 O("Buy the drowned crown","12 embers · random relic and exchange a random card for another of its rarity",{cost:12,relic:true,mirrorSwap:1}),O("Speak a forbidden wish","60%: two rare cards + gain one upgraded random uncommon; 40%: add two Black Seals to your deck + one rare card",{chance:.6,win:{rare:2,giftTempered:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Drink the reflected sky","Transform 2 cards into random uncommons · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{transform:2,sacrificeCard:1})]),
 E("smith","The Blind Smith","hammer","A blind smith hears the history of every card. Your deck screams as he raises the hammer.",[
 O("Break and remake","Transform 3 cards into random uncommons · temper one additional random card",{transform:3,temperExtra:1}),O("Temper a living weapon","Upgrade 3 cards · reforge one card into an upgraded uncommon",{upgrade:3,forge:1}),O("Forge your own echo","Duplicate 2 random cards · downgrade one upgraded card or add Ashen Debt",{duplicate:2,downgrade:1})]),
 E("mirror","Hall of Unwritten Faces","mirror","Three reflections climb out of the glass, each wielding a different version of your deck.",[
 O("Choose the beautiful liar","Gain 2 rare cards · exchange a random card for another of its rarity",{rare:2,mirrorSwap:1}),O("Shatter the broken you","Remove 2 basics · add two Black Seals to your deck",{remove:2,burden:'blackseal',burdenCount:2}),O("Let your twin lead","Duplicate 2 cards · copy one existing card",{duplicate:2,echoCopy:1})]),
 E("caravan","The Lost Caravan","rally","A caravan of headless traders pulls a wagon full of sleeping weapons; the road behind you folds shut.",[
 O("Take the cursed cargo","Gain a relic and random potion · add Clinging Echo to your deck",{relic:true,potions:1,burden:'clingecho'}),O("Drive the nightmare wagon","Transform 2 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{transform:2,downgrade:2}),O("Trade your stories","Upgrade 2 cards · copy one existing card",{upgrade:2,echoCopy:1})]),
 E("moth","A Thousand Paper Wings","shroud","A paper moth lands on your wrist, then a thousand others unfold into possible lives.",[
 O("Read the wings","Gain an uncommon card",{uncommon:1}),O("Burn the prophecy","Gain a rare card · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:1,sacrificeCard:1}),O("Become the swarm","Duplicate 2 cards · add Clinging Echo to your deck",{duplicate:2,burden:'clingecho'})]),
 E("crypt","The Sleeping Crypt","omen","A coffin cracks and a skeletal hand deals you three cards made from its own bones.",[
 O("Take the first bone","Gain a random relic · add two Black Seals to your deck",{relic:true,burden:'blackseal',burdenCount:2}),O("Take the second bone","Remove 2 basics · exchange one random card for an upgraded rare",{remove:2,rareForge:1}),O("Take the third bone","Gain two uncommons · reforge one card into an upgraded uncommon",{uncommon:2,forge:1})]),
 E("garden","Garden of Glass","root","The glass flowers sing with a thousand crystal tongues. You must harvest, graft or cut the living garden.",[
 O("Harvest the petals","Upgrade 2 cards",{upgrade:2}),O("Graft the glassvine","Transform 2 cards · brew a Serpent Extract (replaces a potion if full)",{transform:2,brew:'serpent'}),O("Prune the living garden","Remove 2 basics · downgrade one upgraded card or add Ashen Debt",{remove:2,downgrade:1})]),
 E("altar","The Hungry Altar","sacrifice","The altar opens a mouth and declares that it eats possibilities, not flesh.",[
 O("Accept the bargain","Random relic · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{relic:true,sacrificeCard:1}),O("Feed it a forgotten technique","Remove 2 basics · exchange a random card for another of its rarity",{remove:2,mirrorSwap:1}),O("Teach it an impossible secret","Gain 2 rare cards · add two Black Seals to your deck",{rare:2,burden:'blackseal',burdenCount:2})]),
 E("oracle","The Oracle of Smoke","prism","An oracle shows three futures. In one you carry a god's blade; in another, its shadow carries you.",[
 O("Follow the golden future","60%: 3 rare cards + gain one upgraded random uncommon; 40%: 1 rare card + add two Black Seals to your deck",{chance:.6,win:{rare:3,giftTempered:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Speak the dark prophecy","Transform 3 cards · exchange a rare or uncommon for a random common",{transform:3,commonForge:1}),O("Refuse to be predicted","Upgrade 3 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{upgrade:3,downgrade:2})]),
 E("vault","The Misplaced Key","bond","A key inside a statue turns by itself and opens three doors into impossible chambers.",[
 O("Door of teeth","Gain 2 rare cards · add Clinging Echo to your deck",{rare:2,burden:'clingecho'}),O("Door of mirrors","Duplicate 2 cards · exchange a random card for another of its rarity",{duplicate:2,mirrorSwap:1}),O("Door of silence","Remove 3 basics · downgrade one upgraded card or add Ashen Debt",{remove:3,downgrade:1})]),
 E("fire","Ashen Pilgrim","flare","A pilgrim made entirely of fire asks which of your memories should survive the coming blaze.",[
 O("Carry his ember","Gain a relic · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{relic:true,sacrificeCard:1}),O("Burn your old techniques","Transform 3 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{transform:3,downgrade:2}),O("Learn the flame dance","Gain 2 rare cards · temper one additional random card",{rare:2,temperExtra:1})]),
 E("echo","The Echo Market","echo","The market trades memories, not money. Two versions of your future insist you buy them.",[
 O("Trade a memory","Remove 2 basics · exchange a rare or uncommon for a random common",{remove:2,commonForge:1}),O("Buy an echo","Gain two uncommon cards",{uncommon:2}),O("Sell your reflection","Duplicate 2 cards · exchange a random card for another of its rarity",{duplicate:2,mirrorSwap:1})]),
 E("storm","The Lightning Stair","spark","The stairs coil like a lightning serpent. Every step melts one of your memories into a new form.",[
 O("Sprint through","70%: upgrade 4 cards + gain an upgraded random uncommon; 30%: add two Black Seals to your deck + rare card",{chance:.7,win:{upgrade:4,giftTempered:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Bottle the thunder","Refill 2 random potion slots · lose two upgrades; each missing upgrade adds Ashen Debt",{potions:2,downgrade:2}),O("Let lightning possess you","Gain 2 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:2,sacrificeCard:1})]),
 E("beast","The Caged Beast","molten","A living siege beast bargains with its jailer. It has memorised the weaknesses of every creature in the Foundry.",[
 O("Break its chains","Random relic · add Clinging Echo to your deck",{relic:true,burden:'clingecho'}),O("Learn its hunting rhythm","Upgrade 3 cards · brew a Serpent Extract (replaces a potion if full)",{upgrade:3,brew:'serpent'}),O("Swap your cages","Transform 3 cards · reforge one card into an upgraded uncommon",{transform:3,forge:1})]),
 E("clock","Clockwork Chapel","quicksilver","A clock counts backwards; your future cards fall out through its broken face.",[
 O("Wind the clock","Upgrade 3 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{upgrade:3,downgrade:2}),O("Jam the mechanism","Remove 2 basics · downgrade one upgraded card or add Ashen Debt",{remove:2,downgrade:1}),O("Borrow a century","Gain 3 rare cards · add two Black Seals to your deck",{rare:3,burden:'blackseal',burdenCount:2})]),
 E("river","The Black River","requiem","The ferryman wears your face. His boat is made of the cards you never played.",[
 O("Offer your memories","Transform 2 cards · exchange a random card for another of its rarity",{transform:2,mirrorSwap:1}),O("Let the current choose","50%: relic + exchange one random card for an upgraded rare; 50%: rare card + add two Black Seals to your deck",{chance:.5,win:{relic:true,rareForge:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Become the ferryman","Remove 2 basics · brew a Serpent Extract (replaces a potion if full)",{remove:2,brew:'serpent'})]),
 E("statue","The Kneeling Colossus","plate","A stone giant rises from its knees and offers to teach you the weight of an empire.",[
 O("Wear its broken crown","Random relic · reforge one card into an upgraded uncommon",{relic:true,forge:1}),O("Accept its ancient burden","Upgrade 3 cards · downgrade one upgraded card or add Ashen Debt",{upgrade:3,downgrade:1}),O("Take the giant's shadow","Gain 2 rare cards · temper one additional random card",{rare:2,temperExtra:1})]),
 E("fate","The Thread of Fate","resonance","A strand of your future wraps around your throat. You must cut it, weave it, or let it become a weapon.",[
 O("Cut the thread","Remove 3 basics · lose two upgrades; each missing upgrade adds Ashen Debt",{remove:3,downgrade:2}),O("Tie a knot","Duplicate 3 cards · downgrade one upgraded card or add Ashen Debt",{duplicate:3,downgrade:1}),O("Weave the weapon","Gain 2 rare cards · exchange one random card for an upgraded rare",{rare:2,rareForge:1})]),
 E("reedcoven","Coven of the Hollow Reeds","thornbloom","A dozen witches stitch your memories into a frightening patchwork of cards.",[
 O("Accept the covenant","Gain 2 uncommons · brew a Serpent Extract (replaces a potion if full)",{uncommon:2,brew:'serpent'}),O("Steal the coven's familiar","Random relic · add Clinging Echo to your deck",{relic:true,burden:'clingecho'}),O("Rewrite the covenant","Transform 3 cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{transform:3,sacrificeCard:1})]),
 E("hollowboat","The Boat Without a Shore","frostlance","A glass canoe floats against the current carrying a cargo of impossible futures.",[
 O("Board the canoe","50%: relic + gain an upgraded random uncommon; 50%: rare card + add two Black Seals to your deck",{chance:.5,win:{relic:true,giftTempered:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Steal its ghost oar","Upgrade 3 cards · exchange a random card for another of its rarity",{upgrade:3,mirrorSwap:1}),O("Break the hull","Remove 2 basics · brew a Serpent Extract (replaces a potion if full)",{remove:2,brew:'serpent'})]),
 E("glassroots","Roots of the Drowned Tree","starward","Roots thread through your cards and sprout their forgotten counterparts.",[
 O("Grow new branches","Duplicate 3 cards · copy one existing card",{duplicate:3,echoCopy:1}),O("Graft a root","Upgrade 3 cards · temper one additional random card",{upgrade:3,temperExtra:1}),O("Cut the mother-root","Remove 3 basics · add Clinging Echo to your deck",{remove:3,burden:'clingecho'})]),
 E("slagpool","The Crucible's Pool","bloodbrand","Living metal folds into a weapon that recognises you as its unfinished maker.",[
 O("Reach into the furnace","Gain 2 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:2,sacrificeCard:1}),O("Pour the alloy over your deck","Transform 3 cards · reforge one card into an upgraded uncommon",{transform:3,forge:1}),O("Cast a second self","Duplicate 2 cards · copy one existing card",{duplicate:2,echoCopy:1})]),
 E("forgebell","The Furnace Bell","crownward","Each toll of this bell summons a memory of the Foundry's last war.",[
 O("Strike the bell three times","60%: relic + gain one upgraded random uncommon; 40%: add two Black Seals to your deck + rare card",{chance:.6,win:{relic:true,giftTempered:1},lose:{rare:1,burden:'blackseal',burdenCount:2}}),O("Temper your shield","Upgrade 3 cards · reforge one card into an upgraded uncommon",{upgrade:3,forge:1}),O("Steal the clapper","Gain 2 rare cards · lose two upgrades; each missing upgrade adds Ashen Debt",{rare:2,downgrade:2})]),
 E("brassauction","The Brass Auction","corrosion","A gavel made of living brass demands you wager the structure of your deck, not your gold.",[
 O("Auction three old tricks","Remove 3 basics · exchange one random card for an upgraded rare",{remove:3,rareForge:1}),O("Bid your future","Gain a relic and 1 rare card · add two Black Seals to your deck",{relic:true,rare:1,burden:'blackseal',burdenCount:2}),O("Rig the auction","Transform 3 cards · downgrade one upgraded card or add Ashen Debt",{transform:3,downgrade:1})]),
 E("starwell","Well of Dead Stars","stormsplit","A fragment of the sky comes to rest in your palm; its constellations beg to enter your hand.",[
 O("Swallow the starlight","Gain 3 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:3,sacrificeCard:1}),O("Gather the sparks","Refill all 3 potion slots · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{potions:3,sacrificeCard:1}),O("Break the constellation","Transform 3 cards · exchange one random card for an upgraded rare",{transform:3,rareForge:1})]),
 E("moonarchive","The Moon Archive","hourglass","Empty pages describe your own future, including every terrible choice you are about to make.",[
 O("Rewrite the pages","Upgrade 4 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{upgrade:4,downgrade:2}),O("Erase a memory","Remove 3 basics · exchange a random card for another of its rarity",{remove:3,mirrorSwap:1}),O("Copy an unwritten spell","Duplicate 3 cards · downgrade one upgraded card or add Ashen Debt",{duplicate:3,downgrade:1})]),
 E("bonecomet","The Bone Comet","prismforge","A comet made of skulls unrolls across the sky like an invitation to war.",[
 O("Gather its core","Random relic · add Clinging Echo to your deck",{relic:true,burden:'clingecho'}),O("Gather its sharp fragments","Gain 3 rare cards · reforge one card into an upgraded uncommon",{rare:3,forge:1}),O("Redirect its fall","Transform 3 cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{transform:3,sacrificeCard:1})]),
 E("voidgate","The Gate of Unmaking","voidpierce","The gate offers a trade: it will erase part of who you are, then reconstruct you from the void.",[
 O("Unmake your first self","Transform 4 cards into random uncommons · add two Black Seals to your deck",{transform:4,burden:'blackseal',burdenCount:2}),O("Take the forbidden weapon","Gain 3 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:3,sacrificeCard:1}),O("Unmake your chains","Remove 3 basics · downgrade one upgraded card or add Ashen Debt",{remove:3,downgrade:1})]),
 E("lastbell","The Last Toll","soulreap","The bell remembers every creature that ever died here. They are listening to your answer.",[
 O("Toll the bell","Upgrade 4 cards · add Clinging Echo to your deck",{upgrade:4,burden:'clingecho'}),O("Hear the fallen","Gain a relic · exchange one random card for an upgraded rare",{relic:true,rareForge:1}),O("Become the final voice","Gain 3 rare cards · exchange a rare or uncommon for a random common",{rare:3,commonForge:1})]),
 E("eclipsecourt","The Empty Court","phoenix","The five empty thrones argue over which impossible debt you should inherit.",[
 O("Claim the crown of mirrors","Gain a relic · exchange a random card for another of its rarity",{relic:true,mirrorSwap:1}),O("Claim the nightmare throne","Gain 3 rare cards · add two Black Seals to your deck",{rare:3,burden:'blackseal',burdenCount:2}),O("Claim the thief's throne","Remove 3 basics · exchange one random card for an upgraded rare",{remove:3,rareForge:1})]),
 // Two exclusive additions in each act.
 E("waxfeast","Banquet of Wax","lumen","Hundreds of wax guests applaud as a living candle declares you the guest of honour. The feast is your deck.",[
 O("Eat the painted banquet","Gain 2 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:2,sacrificeCard:1}),O("Offer your table manners","Transform 3 cards · copy one existing card",{transform:3,echoCopy:1}),O("Wear the candle crown","Random relic · add Clinging Echo to your deck",{relic:true,burden:'clingecho'})]),
 E("duelfaces","The Duel of a Hundred Faces","cleave","A masked swordsman demands a duel with the part of you that has not yet been born.",[
 O("Fight as a stranger","Transform 3 cards · temper one additional random card",{transform:3,temperExtra:1}),O("Split your identity","Duplicate 3 cards · exchange a random card for another of its rarity",{duplicate:3,mirrorSwap:1}),O("Steal his technique","Gain a rare card and upgrade 2 · add two Black Seals to your deck",{rare:1,upgrade:2,burden:'blackseal',burdenCount:2})]),
 E("tadpolecourt","The Tadpole Tribunal","briar","A parliament of colossal tadpoles prosecutes you for crimes committed by your future self.",[
 O("Plead glorious guilt","Remove 3 basics · add Clinging Echo to your deck",{remove:3,burden:'clingecho'}),O("Represent the swamp","Gain a relic · brew a Serpent Extract (replaces a potion if full)",{relic:true,brew:'serpent'}),O("Become your own witness","Duplicate 2 cards · exchange a random card for another of its rarity",{duplicate:2,mirrorSwap:1})]),
 E("gutterdream","The Dream in the Gutter","shroud","A living dream begs to borrow your weapons; it promises to return something that has never existed.",[
 O("Lend three techniques","Transform 3 cards · exchange one random card for an upgraded rare",{transform:3,rareForge:1}),O("Invite the dream into battle","Gain 2 rare cards · exchange a rare or uncommon for a random common",{rare:2,commonForge:1}),O("Unravel its nightmare","Upgrade 3 cards · downgrade one upgraded card or add Ashen Debt",{upgrade:3,downgrade:1})]),
 E("livingassembly","The Living Assembly Line","hammer","A thousand mechanical hands reach for your deck while a brass foreman announces a new production run.",[
 O("Mass-produce yourself","Duplicate 4 cards · copy one existing card",{duplicate:4,echoCopy:1}),O("Scrap obsolete ideas","Remove 3 basics · reforge one card into an upgraded uncommon",{remove:3,forge:1}),O("Authorize the forbidden prototype","Gain a relic and 2 rare cards · add two Black Seals to your deck",{relic:true,rare:2,burden:'blackseal',burdenCount:2})]),
 E("furnaceheart","The Furnace's Second Heart","molten","A mechanical heart beats three times, each beat a different set of rules.",[
 O("Steal its first beat","Gain 2 rare cards · lose two upgrades; each missing upgrade adds Ashen Debt",{rare:2,downgrade:2}),O("Wear the beating heart","Gain a relic · gain one upgraded random uncommon",{relic:true,giftTempered:1}),O("Restart the engine","Transform 4 cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{transform:4,sacrificeCard:1})]),
 E("starjury","The Jury of Dead Stars","prism","Twelve dying stars judge your past. Their verdict changes the battlefield itself.",[
 O("Accept the supernova verdict","Gain 3 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:3,sacrificeCard:1}),O("Prosecute the stars","Upgrade 4 cards · exchange a random card for another of its rarity",{upgrade:4,mirrorSwap:1}),O("Steal the verdict","Remove 3 basics · exchange one random card for an upgraded rare",{remove:3,rareForge:1})]),
 E("orphanorbit","The Orphaned Orbit","hourglass","A moon without a planet orbits your hands, searching for a reason to exist.",[
 O("Give it your old orbit","Transform 4 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{transform:4,downgrade:2}),O("Make it your companion shadow","Random relic · add Clinging Echo to your deck",{relic:true,burden:'clingecho'}),O("Collapse the orbit","Duplicate 3 cards · downgrade one upgraded card or add Ashen Debt",{duplicate:3,downgrade:1})]),
 E("eclipseopera","Opera of the Last Eclipse","soulreap","The stage is filled with every possible ending of your campaign. The conductor requires one final performance.",[
 O("Sing the forbidden ending","Gain 3 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:3,sacrificeCard:1}),O("Burn the score","Remove 3 basics · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{remove:3,sacrificeCard:1}),O("Steal the conductor's baton","Gain a relic and upgrade 2 cards · add two Black Seals to your deck",{relic:true,upgrade:2,burden:'blackseal',burdenCount:2})]),
 E("kinglessrealm","The Kingdom Without a King","crownward","A city of shadows kneels before you, demanding that you choose the laws of your next kingdom.",[
 O("Rule by impossible strength","Gain 3 rare cards · temper one additional random card",{rare:3,temperExtra:1}),O("Rule by endless time","Duplicate 3 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{duplicate:3,downgrade:2}),O("Rule by sacrifice of memory","Remove 4 basics · gain one upgraded random uncommon",{remove:4,giftTempered:1})])
];
for(const [i,ids] of [["waxfeast","duelfaces"],["tadpolecourt","gutterdream"],["livingassembly","furnaceheart"],["starjury","orphanorbit"],["eclipseopera","kinglessrealm"]].entries())ACTS[i].events.push(...ids);
EVENTS.push(
 E("waxlibrary","The Library of Living Wax","lumen","A librarian melts your cards into blank wax tablets. Three moulds remain.",[
 O("Cast the gilded mould","Exchange three random cards for three upgraded uncommons.",{forge:3}),
 O("Cast the forbidden mould","Exchange two random cards for two upgraded rares; add one Black Seal.",{rareForge:2,burden:"blackseal"}),
 O("Cast the empty mould","Remove two random basic cards; add a random potion.",{remove:2,potions:1})]),
 E("masktailor","The Faceless Tailor","mirror","A tailor stitches a second silhouette out of your strongest memories.",[
 O("Trade the silhouette","Sacrifice one highest-rarity card; gain two upgraded uncommons.",{sacrificeCard:1,giftTempered:2}),
 O("Keep both masks","Duplicate three cards, including their upgrades; add Clinging Echo.",{duplicate:3,burden:"clingecho"}),
 O("Unpick the stitches","Lose one upgrade (or gain Ashen Debt); replace two cards with rares.",{downgrade:1,rareForge:2})]),
 E("funguscourt","The Fungal Parliament","bloom","A parliament of mushrooms trades memories by swallowing them whole.",[
 O("Plant the old memories","Exchange three cards for random uncommons.",{transform:3}),
 O("Spore harvest","Gain a rare card and a Serpent Extract; add Ashen Debt.",{rare:1,brew:"serpent",burden:"ashendebt"}),
 O("Cull the colony","Remove two basics and upgrade two remaining cards.",{remove:2,upgrade:2})]),
 E("glasswhale","The Glass Whale","prism","Inside a transparent whale, priceless objects circulate through shimmering organs.",[
 O("Extract its heart","Gain two relics and add two Black Seals.",{relic:2,burden:"blackseal",burdenCount:2}),
 O("Swallow the pearl","Replace a random card with an upgraded rare.",{rareForge:1}),
 O("Collect the tears","Replace up to three potion slots with random potions; upgrade a card.",{potions:3,upgrade:1})]),
 E("gearcarver","The Gear Carver","hammer","A brass insect carves your deck into the teeth of a giant gear.",[
 O("Machine the teeth","Exchange four cards for upgraded uncommons.",{forge:4}),
 O("Salvage the mechanism","Sacrifice one highest-rarity card; gain two relics.",{sacrificeCard:1,relic:2}),
 O("Make a spare","Duplicate two of your highest-rarity cards; add Ashen Debt.",{copyStrong:2,burden:"ashendebt"})]),
 E("moltenchoir","The Molten Choir","flare","A choir of liquid iron chants each card's true name until the metal changes shape.",[
 O("Sing the forgotten verse","Trade two highest-rarity cards for two upgraded rare cards.",{strongForge:2}),
 O("Sing in discord","Gain three uncommon cards, add two Black Seals.",{uncommon:3,burden:"blackseal",burdenCount:2}),
 O("Conduct the choir","Upgrade four cards; brew an Emberblood potion.",{upgrade:4,brew:"emberblood"})]),
 E("starstamp","The Astral Postmaster","hourglass","A postal clerk made of nebulae stamps parcels addressed to lives you never lived.",[
 O("Open the golden parcel","Gain two upgraded rare cards, add Clinging Echo.",{giftRare:2,burden:"clingecho"}),
 O("Return to sender","Remove three basics and gain a relic.",{remove:3,relic:1}),
 O("Swap the addresses","Exchange three cards for others of their rarity.",{mirrorSwap:3})]),
 E("twinplanet","The Twin Planet","fracture","A planet splits into two worlds, each containing a copy of your deck.",[
 O("Merge the worlds","Copy three highest-rarity cards; add two Ashen Debts.",{copyStrong:3,burden:"ashendebt",burdenCount:2}),
 O("Destroy the smaller world","Sacrifice two highest-rarity cards; gain three rare cards.",{sacrificeCard:2,rare:3}),
 O("Rewrite its history","Exchange four cards for upgraded uncommons.",{forge:4})]),
 E("eclipsemask","The Mask of the Final King","crownward","The king's mask offers to rewrite the name of every weapon you carry.",[
 O("Erase the old king","Trade three highest-rarity cards for upgraded rares.",{strongForge:3}),
 O("Wear the mask","Gain two relics and add two Black Seals.",{relic:2,burden:"blackseal",burdenCount:2}),
 O("Smash the mask","Remove three basics; upgrade four remaining cards.",{remove:3,upgrade:4})]),
 E("voidvault","The Impossible Vault","voidpierce","A vault opens into a museum of every object you might have collected.",[
 O("Take the forbidden exhibit","Gain three relics; add two Clinging Echoes.",{relic:3,burden:"clingecho",burdenCount:2}),
 O("Replace your collection","Exchange four random cards for upgraded rares.",{rareForge:4}),
 O("Seal the counterfeit","Sacrifice one highest-rarity card and duplicate two highest-rarity remaining cards.",{sacrificeCard:1,copyStrong:2})])
);
for(const [i,ids] of [["waxlibrary","masktailor"],["funguscourt","glasswhale"],["gearcarver","moltenchoir"],["starstamp","twinplanet"],["eclipsemask","voidvault"]].entries())ACTS[i].events.push(...ids);
const LOOM=E("loom","The Eclipse Loom","fracture","A living eclipse spins lost futures into silver threads. Choose one destiny; the Loom will never reopen.",[
 O("Weave the Eclipse Sigil","Lose 8 maximum HP · permanent +1 opening Aether",{maxHp:-8,eclipse:true}),
 O("Unravel the past","Remove 3 basics · upgrade 3 cards · gain one upgraded random uncommon",{remove:3,upgrade:3,giftTempered:1}),
 O("Bargain with tomorrow","Gain 3 rare cards and a relic · add two Black Seals to your deck",{rare:3,relic:true,burden:'blackseal',burdenCount:2}),
 O("Steal the living thread","Duplicate 4 cards · lose two upgrades; each missing upgrade adds Ashen Debt",{duplicate:4,downgrade:2})
]);
const LOOMS=[LOOM,
 E("mireloom","The Weeping Chalice","starward","A living spring speaks in the voices of the drowned.",[O("Drink the spring","Upgrade 4 cards · brew a Serpent Extract (replaces a potion if full)",{upgrade:4,brew:'serpent'}),O("Bind the covenant","Gain a relic and 2 rare cards · add Clinging Echo to your deck",{relic:true,rare:2,burden:'clingecho'}),O("Let the waters take your past","Remove 3 basics · transform 2 cards · temper one additional random card",{remove:3,transform:2,temperExtra:1})]),
 E("forgeloom","Heart of the Ancient Forge","bloodbrand","The first furnace still beats.",[O("Forge your legend","Upgrade 5 cards · reforge one card into an upgraded uncommon",{upgrade:5,forge:1}),O("Take molten treasure","Gain a relic and 3 rare cards · add two Black Seals to your deck",{relic:true,rare:3,burden:'blackseal',burdenCount:2}),O("Rekindle the flame","Refill 3 potion slots and duplicate 3 cards · gain one upgraded random uncommon",{potions:3,duplicate:3,giftTempered:1})]),
 E("starloom","The Celestial Orrery","hourglass","The mechanism turns a hundred dying stars.",[O("Turn the heavens","Gain 4 rare cards · sacrifice one of your highest-rarity cards (or add Ashen Debt at minimum deck size)",{rare:4,sacrificeCard:1}),O("Steal a constellation","Gain a relic · upgrade 4 cards · exchange one random card for an upgraded rare",{relic:true,upgrade:4,rareForge:1}),O("Rewrite the stars","Transform 5 cards · downgrade one upgraded card or add Ashen Debt",{transform:5,downgrade:1})]),
 E("voidloom","The Last Eclipse","crownward","Everything is silent before the final ascent.",[O("Accept the final pact","Gain 4 rare cards and temper 2 · add two Black Seals to your deck",{rare:4,upgrade:2,burden:'blackseal',burdenCount:2}),O("Claim the lost crown","Gain 2 relics · add Clinging Echo to your deck",{relic:2,burden:'clingecho'}),O("Erase your past","Remove 4 basics · upgrade 4 cards · gain one upgraded random uncommon",{remove:4,upgrade:4,giftTempered:1})])
];
const POOL=Object.keys(CARDS).filter(id=>!CARDS[id].eventOnly);
function rng(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function pick(s,a){return a[Math.floor(rng(s)*a.length)];}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function cardPool(s,rarity){return POOL.filter(id=>(!CARDS[id].hero||CARDS[id].hero===s.heroId)&&(!rarity||CARDS[id].rarity===rarity));}
function cardOffer(s,n=3,rarity){const pool=cardPool(s,rarity);if(n<=0||pool.length===0)return [];const featured=pick(s,pool.filter(id=>CARDS[id].hero===s.heroId));const chosen=featured?[featured]:[];return shuffle(s,[...chosen,...shuffle(s,pool.filter(id=>id!==featured)).slice(0,n-chosen.length)]);}
function rareCard(s,rarity){const pool=cardPool(s,rarity),exclusive=pool.filter(id=>CARDS[id].hero===s.heroId);return pick(s,rng(s)<.5&&exclusive.length?exclusive:pool);}
function encounter(s,pool,key,exclude=[]){
 const bags=s.encounterBags??={},valid=new Set(pool.map(x=>x.id));let bag=(bags[key]||[]).filter(id=>valid.has(id));
 let i=bag.findIndex(id=>!exclude.includes(id));if(i<0){bag=shuffle(s,[...valid]);if(bag.length>1&&bag[0]===s.lastEncounter?.[key])bag.push(bag.shift());i=bag.findIndex(id=>!exclude.includes(id));}
 if(i<0)i=0;const [id]=bag.splice(i,1);bags[key]=bag;(s.lastEncounter??={})[key]=id;return pool.find(x=>x.id===id);
}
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
 return allies.map(id=>{const q=pick(s,QUESTS.filter(x=>x.ally===id));return {id:q.id,progress:0,steps:q.steps.map(()=>0),done:false};});
}
function questDef(q){return QUESTS.find(x=>x.id===q.id);}
function questProgress(q){const d=questDef(q);return d.steps.map((step,i)=>({...step,progress:q.done?step.target:Math.min(step.target,q.steps?.[i]??(i===0?q.progress||0:0))}));}
function advance(s,metric,amount=1){
 if(!(amount>0)||!s.quests)return;
 for(const q of s.quests){const d=questDef(q);if(!d||q.done)continue;
  q.steps??=d.steps.map((step,i)=>i===0?Math.min(step.target,q.progress||0):0);
  d.steps.forEach((step,i)=>{if(step.metric===metric)q.steps[i]=Math.min(step.target,step.mode==="max"?Math.max(q.steps[i],amount):q.steps[i]+amount);});
  q.progress=q.steps[0];
  if(d.steps.every((step,i)=>q.steps[i]>=step.target)){
   q.done=true;const ally=ALLIES.find(a=>a.id===d.ally),pending=s.pendingAllies??=[];
   if(!s.allies.some(a=>a.id===d.ally)&&!pending.includes(d.ally)&&!(s.fallenAllies??=[]).includes(d.ally)&&s.allies.length+pending.length<2){
    pending.push(d.ally);s.history.push(ally.name+" answers the contract and will join at the next battle.");
    if(s.phase==="battle"&&s.battle)note(s,ally.name+" will join at the next battle.");
   }
  }
 }
}
function freshContractSeed(){return globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296)>>>0;}
function riftSeed(seed){let n=seedValue("rift:"+seed);n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return (n^(n>>>15))>>>0;}
function riftRoll(s){const stream={rng:s.demonRng??riftSeed(s.seed)};const roll=rng(stream);s.demonRng=stream.rng;return roll;}
function createRun(id,seed=Date.now(),contractSeed=freshContractSeed()){
 const hero=HEROES.find(h=>h.id===id);if(!hero)throw Error("Unknown hero");
 const numeric=seedValue(seed);
 const s={version:VERSION,heroId:id,seed:numeric,rng:numeric,act:0,regentsDefeated:[],actRewards:[],encounterBags:{},lastEncounter:{},hp:hero.hp,maxHp:hero.hp,gold:45,deck:[...hero.deck,"bond","rally","lumen"].map((id,i)=>({id,uid:i+1,up:false})),nextUid:hero.deck.length+4,relics:[],potions:Array(POTION_SLOTS).fill(null),potionRng:seedValue("alchemy:"+numeric),demonRng:riftSeed(numeric),demonVictories:0,allies:[],pendingAllies:[],fallenAllies:[],quests:[],boons:[],eventHistory:[],explored:[],floor:0,path:[],map:[],phase:"map",battle:null,reward:null,room:null,history:[],victories:0};
 s.map=makeMap(s);s.quests=makeQuests({rng:seedValue(contractSeed)});
 // Keep the 0.3.0 world RNG sequence (five historical contract draws), independently of the fresh contracts.
 for(let i=0;i<5;i++)rng(s);return s;
}
// Optional expedition mode; independent stream preserves the regular map/encounter sequence.
function enableRelicRush(s){
 if(s.phase!=="map"||s.floor!==0||s.path.length||s.victories||s.act||s.relicRush)return s;
 s.relicRush=true;const stream={rng:seedValue("relic-rush:"+s.seed)};
 const relic=pick(stream,NEW_RELICS.filter(r=>!s.relics.includes(r.id)));
 if(relic){grantRelic(s,relic.id);s.history.push("Relic Rush · "+relic.name+" granted.");}
 return s;
}
function hero(s){return HEROES.find(h=>h.id===s.heroId);}
function canEnter(s,node){if(s.phase!=="map"||node.row!==s.floor)return false;const prev=s.path.at(-1);return !prev||!!s.map[s.floor-1]?.find(n=>n.id===prev)?.next?.includes(node.id);}
function relicSum(s,kind){return s.relics.map(id=>RELICS.find(r=>r.id===id)).filter(r=>r?.kind===kind).reduce((a,r)=>a+r.amount,0);}
function available(s){return s.map[s.floor]?.filter(n=>canEnter(s,n))||[];}
function regularRelics(s){return RELICS.filter(r=>r.id!=="eclipse"&&!r.regent&&!s.relics.includes(r.id));}
function shopRelicStock(s){return shuffle(s,regularRelics(s)).slice(0,3).map(r=>r.id);}
function relicPrice(id){const r=RELICS.find(r=>r.id===id);return r&&!r.regent&&r.id!=="eclipse"?({common:55,uncommon:80,rare:110}[r.rarity]||55):Infinity;}
function enter(s,id){
 const node=s.map.flat().find(n=>n.id===id);if(!node||!canEnter(s,node))return false;
 s.path.push(id);s.room=node;
 if(node.type!=="boss"&&riftRoll(s)<DEMON_CHANCE){
   node.demon=true;s.room={...node,originalType:node.type,type:"demon"};s.history.push("A demonic rift tears open in chamber "+(s.floor+1)+". Vharak descends.");beginBattle(s,"demon");return true;
 }
 s.history.push("Act "+((s.act||0)+1)+" · "+TYPES[node.type].name+" · chamber "+(s.floor+1));
 if(["battle","elite","boss"].includes(node.type)){beginBattle(s,node.type);return true;}
 if(!s.explored.includes(node.type))s.explored.push(node.type);advance(s,"explore",s.explored.length);
 if(node.type==="camp")s.phase="camp";
 if(node.type==="shop"){s.phase="shop";s.shopPurged=false;s.shop=cardOffer(s,4);s.shopRelics=shopRelicStock(s);}
 if(node.type==="cache"){s.phase="cache";s.cache=pick(s,regularRelics(s))?.id||null;}
 if(node.type==="event"){s.phase="event";const pool=EVENTS.filter(x=>actData(s).events.includes(x.id)),fresh=pool.filter(x=>!s.eventHistory.includes(x.id));s.event=pick(s,fresh.length?fresh:pool).id;s.eventHistory.push(s.event);}
 if(node.type==="loom"){s.phase="loom";s.event=LOOMS[s.act||0].id;}
 return true;
}
function retireFallen(s){
 const fallen=s.fallenAllies??=[];
 for(const a of s.allies.filter(x=>x.hp<=0))if(!fallen.includes(a.id)){fallen.push(a.id);s.history.push(displayName(s,a.uid)+" fell in combat. A Sanctum can restore them.");}
 s.allies=s.allies.filter(a=>a.hp>0&&!fallen.includes(a.id));
 s.pendingAllies=(s.pendingAllies||[]).filter(id=>!fallen.includes(id));
}
function beginBattle(s,type){
 retireFallen(s);
 for(const id of s.pendingAllies.splice(0)){
  if(s.allies.length>=2||s.allies.some(a=>a.id===id)||s.fallenAllies.includes(id))continue;
  const [a]=makeParty([id]);if(a){s.allies.push(a);(s.boons??=[]).push(ALLIES.find(x=>x.id===id).name);s.history.push(ALLIES.find(x=>x.id===id).name+" joins the party.");}
 }
 const h=hero(s),tier=s.floor,act=s.act||0,realm=actData(s);
 for(const a of s.allies){Object.assign(a,{block:relicSum(s,"allyGuard"),might:relicSum(s,"allyMight"),vulnerable:0,mark:0,chill:0,thorns:0,regen:relicSum(s,"allyRegen"),aegis:relicSum(s,"allyAegis")});}
 let foes;
 if(type==="demon")foes=[DEMON];
 else if(type==="boss")foes=[realm.regent];
 else if(type==="elite")foes=[encounter(s,realm.elites,realm.id+"-elite")];
 else {const first=encounter(s,realm.normal,realm.id+"-lead");foes=[first];if(tier>=5&&rng(s)<.37+act*.035)foes.push(encounter(s,realm.normal,realm.id+"-support",[first.id]));}
 const enemies=foes.map((e,i)=>makeEnemy(s,e,type,"e"+i));
 for(const leader of foes)if(leader.escort)for(let i=0;i<leader.escort;i++)enemies.push(makeEnemy(s,SUMMONS[leader.summon],"minion","e"+enemies.length));
 s.battle={enemies,turn:1,energy:MAX_ENERGY+(h.bonus.energy||0)+relicSum(s,"energy")+relicSum(s,"roundEnergy"),block:(h.bonus.block||0)+relicSum(s,"guard")+relicSum(s,"roundGuard"),might:(h.bonus.might||0)+relicSum(s,"might")+s.relics.reduce((n,id)=>n+(RELICS.find(r=>r.id===id)?.bonusMight||0),0),aegis:relicSum(s,"aegis"),thorns:relicSum(s,"thorns"),regen:relicSum(s,"startRegen"),vulnerable:0,chill:0,mark:0,draw:shuffle(s,s.deck.map(c=>({...c}))),discard:[],hand:[],target:enemies[0].uid,log:["The chamber stirs. Your move."],fx:[],roundDamage:0,roundGuard:0,roundCards:0,lostHP:0};s.phase="battle";draw(s,5+relicSum(s,"draw")+relicSum(s,"roundDraw"));
}
function makeEnemy(s,e,rank,uid){
 const act=s.act||0,tier=s.floor,scale=7+Math.floor(tier/3)*3+act*5,minion=rank==="minion",power=1+Math.floor(tier/4)+act+(["elite","boss","demon"].includes(rank)?2:0),h=hero(s);
 const hp=Math.round((e.hp+(minion?Math.floor(act*1.5):rank==="boss"?act*5:scale+(rank==="elite"?5:0)))*ACT_HP_SCALE[act]);
 if(rank==="demon"){
  // A floor-zero invasion is still formidable but does not have late-game stats.
  const severity=Math.min(1,.52+act*.21+tier*.045),demonHp=Math.round(hp*severity);
  return {id:e.id,uid,name:e.name,art:e.art,rank,hp:demonHp,maxHp:demonHp,block:0,poison:(h.bonus.poison||0)+relicSum(s,"openingVenom"),burn:relicSum(s,"openingScorch"),weak:relicSum(s,"openingFrailty"),vulnerable:relicSum(s,"openingExposed"),mark:relicSum(s,"openingMark"),chill:relicSum(s,"openingChill"),thorns:0,aegis:0,regen:0,pattern:e.patterns.map(([k,v])=>[k,["attack","guard","sweep"].includes(k)?Math.max(1,Math.round((v+power)*ACT_POWER_SCALE[act]*severity)):v]),frenzy:e.frenzy.map(([k,v])=>[k,["attack","guard","sweep"].includes(k)?Math.max(1,Math.round((v+power)*ACT_POWER_SCALE[act]*severity)):v]),step:0,desc:e.desc};
 }
 const scaled=p=>p.map(([k,v])=>[k,SCALED_MOVES.includes(k)?Math.round((v+(minion?0:MULTI_HITS[k]?Math.ceil(power/MULTI_HITS[k]):power))*ACT_POWER_SCALE[act]):v]);
 return {id:e.id,uid,name:e.name,art:e.art,rank,hp,maxHp:hp,block:0,poison:(h.bonus.poison||0)+relicSum(s,"openingVenom"),burn:relicSum(s,"openingScorch"),weak:relicSum(s,"openingFrailty"),vulnerable:relicSum(s,"openingExposed"),mark:relicSum(s,"openingMark"),chill:relicSum(s,"openingChill"),thorns:0,aegis:0,regen:0,pattern:scaled(e.patterns),frenzy:e.frenzy?scaled(e.frenzy):null,step:0,...(e.summon?{summon:e.summon}:{}),...(e.desc?{desc:e.desc}:{})};
}
function summonEnemies(s,e,count){
 const b=s.battle,def=SUMMONS[e.summon];if(!def)return;
 // Keep the battlefield bounded; new creatures do not act until the next enemy phase.
 b.enemies=b.enemies.filter(x=>x.hp>0||x.rank==="boss"||x.uid==="e0");
 b.summonSerial??=1;
 const n=Math.min(count,Math.max(0,6-alive(b).length));
 for(let i=0;i<n;i++){
  const uid="e-summon-"+b.summonSerial++,minion=makeEnemy(s,def,"minion",uid);
  // Opening relics apply once at the beginning of combat, not to mid-battle recruits.
  for(const key of ["poison","burn","weak","vulnerable","mark","chill"])minion[key]=0;
  b.enemies.push(minion);
 }
 if(n){fx(s,e.uid,e.uid,"summon",n);note(s,e.name+" summons "+n+" "+def.name+(n===1?"":"s")+".");}
}
function draw(s,n){const b=s.battle;for(let i=0;i<n;i++){if(b.hand.length>=10)break;if(!b.draw.length){if(!b.discard.length)break;b.draw=shuffle(s,b.discard.splice(0));}b.hand.push(b.draw.pop());}}
function cardData(card){const base=CARDS[card.id];if(!card.up)return base;const e={...base.effects};if(base.eventOnly){e.draw=1;return {...base,cost:Math.max(0,base.cost-1),name:base.name+" +",effects:e,text:describe(e)};}for(const key of ["damage","block"])if(e[key])e[key]+=3;for(const key of ["poison","burn","heal","mark","chill","regen","thorns","drain"])if(e[key])e[key]+=2;for(const key of ["weak","vulnerable"])if(e[key])e[key]++;if(!["damage","block","poison","burn","heal","mark","chill","regen","thorns","drain","weak","vulnerable"].some(k=>e[k])){if(e.draw)e.draw++;else if(e.energy)e.energy++;else if(e.might)e.might++;else if(e.aegis)e.aegis++;else if(e.bankEnergy)e.bankEnergy++;else if(e.bankGuard)e.bankGuard+=3;else if(e.gold)e.gold+=2;else if(e.redraw)e.redraw++;}return {...base,name:base.name+" +",effects:e,text:describe(e)};}
function describe(e){const all=e.all?" to all":"";return [e.damage&&"Deal "+e.damage+" damage"+all,e.block&&"Gain "+e.block+" Guard",e.poison&&"Apply "+e.poison+" Venom"+all,e.burn&&"Apply "+e.burn+" Scorch"+all,e.weak&&"Apply "+e.weak+" Frailty"+all,e.vulnerable&&"Apply "+e.vulnerable+" Exposed"+all,e.mark&&"Apply "+e.mark+" Mark"+all,e.chill&&"Apply "+e.chill+" Chill"+all,e.thorns&&"Gain "+e.thorns+" Thorns",e.aegis&&"Gain "+e.aegis+" Aegis",e.regen&&"Gain "+e.regen+" Renewal",e.drain&&"Drain up to "+e.drain+" HP",e.heal&&"Heal "+e.heal+" HP",e.draw&&"Draw "+e.draw,e.energy&&"Gain "+e.energy+" Aether",e.might&&"Gain "+e.might+" Might",e.self&&"Lose "+e.self+" HP",e.hits&&"Hits "+e.hits+" times",e.pierce&&"Ignores Guard",e.execute&&"Finish ordinary foes/elites at ≤"+e.execute+"% HP",e.harvest&&"Consume Venom and Scorch for "+e.harvest+"× direct damage",e.growth&&"+"+e.growth+" damage each time played this battle",e.guardStrike&&"Add "+e.guardStrike+"× your Guard to damage, then lose it",e.perHand&&"+"+e.perHand+" damage per other card in hand",e.perDiscard&&"+"+e.perDiscard+(e.block?" Guard":" damage")+" per discarded card",e.perFoe&&"+"+e.perFoe+" damage per living enemy",e.perMissing&&"+"+e.perMissing+" damage per 10 missing HP",e.gold&&"Gain "+e.gold+" embers",e.loseGold&&"Lose up to "+e.loseGold+" embers",e.redraw&&"Discard your hand; draw "+e.redraw,e.bankEnergy&&((e.bankEnergy>0?"+":"")+e.bankEnergy+" Aether next turn"),e.bankGuard&&"Hero gains "+e.bankGuard+" Guard next turn",e.spendEnergy&&"Spend remaining Aether for +"+e.spendEnergy+" damage each",e.retain&&"Retain if unplayed",e.exhaust&&"Exhaust for this battle"].filter(Boolean).join(". ")+ ".";}
function alive(b){return b.enemies.filter(e=>e.hp>0);}
function hitPower(target,n){n=Math.max(0,n);if(!n)return 0;return Math.floor((n+(target.mark||0))*(target.vulnerable>0?1.25:1));}
function damage(e,n,pierce=false){if(n<=0)return 0;if(e.aegis>0){e.aegis--;return 0;}const before=e.hp,impact=hitPower(e,n);e.mark=0;const blocked=pierce?0:Math.min(e.block,impact);e.block-=blocked;e.hp=Math.max(0,e.hp-(impact-blocked));return before-e.hp;}
function note(s,msg){s.battle.log.unshift(msg);s.battle.log=s.battle.log.slice(0,18);}
function enraged(e){return ["boss","demon"].includes(e.rank)&&e.frenzy?.length&&e.hp*2<=e.maxHp;}
function intent(e){const pattern=enraged(e)?e.frenzy:e.pattern,[kind,power]=pattern[e.step%pattern.length];const rage=Math.floor(e.step/3)*(e.rank==="demon"?3:e.rank==="boss"?2:e.rank==="elite"?2:1);return [kind,power+(DAMAGE_MOVES.includes(kind)?Math.ceil((rage+(e.rally||0))/(MULTI_HITS[kind]||1)):0)];}
function attackPower(e,defender,power=intent(e)[1]){return hitPower(defender||{},Math.max(0,Math.floor(power*(e.weak ? .75 : 1))-(e.chill||0)));}
function selectTarget(s,uid){if(s.phase!=="battle"||!alive(s.battle).some(e=>e.uid===uid))return false;s.battle.target=uid;return true;}
function hostile(e){return !!(e.damage||e.poison||e.burn||e.weak||e.vulnerable||e.mark||e.chill||e.harvest||e.execute);}
function supportive(e){return !!(e.block||e.heal||e.might||e.thorns||e.aegis||e.regen);}
function targetKind(card){const data=typeof card==="string"?CARDS[card]:cardData(card);if(!data)return null;return hostile(data.effects)?"enemy":supportive(data.effects)?"party":"self";}
function legalTargets(s,uid){
 if(s.phase!=="battle")return [];
 const b=s.battle,c=b.hand.find(x=>x.uid===uid);if(!c||b.energy<cardData(c).cost)return [];
 const kind=targetKind(c);
 return kind==="enemy"?alive(b).map(x=>x.uid):kind==="party"?["hero",...s.allies.filter(a=>a.hp>0).map(a=>a.uid)]:["hero"];
}
function partyUnit(s,uid){return uid==="hero"?null:s.allies.find(a=>a.uid===uid&&a.hp>0);}
function displayName(s,uid){return uid==="hero"?hero(s).name:ALLIES.find(a=>"ally-"+a.id===uid)?.name||s.battle?.enemies.find(e=>e.uid===uid)?.name||"Unknown";}
function healHero(s,amount){const before=s.hp;s.hp=Math.min(s.maxHp,s.hp+Math.max(0,amount));advance(s,"healed",s.hp-before);return s.hp-before;}
function fx(s,source,target,kind,amount=0,detail={}){
 const b=s.battle;if(!b)return;
 const u=target==="hero"?b:s.allies.find(a=>a.uid===target)||b.enemies.find(e=>e.uid===target);
 const vitals=u?{hp:target==="hero"?s.hp:u.hp,max:target==="hero"?s.maxHp:u.maxHp,guard:u.block||0}:null;
 (b.fx??=[]).push({source,target,kind,amount,...detail,...(vitals?{vitals}:{})});
}
function strikeEnemy(s,t,n,source="hero",pierce=false){
 const beforeGuard=t.block||0,beforeAegis=t.aegis||0;
 const hit=damage(t,n,pierce),blocked=beforeGuard-(t.block||0),negated=beforeAegis>(t.aegis||0);
 fx(s,source,t.uid,"strike",hit,{blocked,negated});return hit;
}
function dealt(s,n){const b=s.battle;b.roundDamage+=n;advance(s,"roundDamage",b.roundDamage);advance(s,"damageTotal",n);}
function hurtParty(s,uid,amount,source,kind="enemyAttack",ignoreGuard=false){
 const b=s.battle,a=partyUnit(s,uid),unit=a||b;let impact=Math.max(0,amount),blocked=0;
 if(!ignoreGuard){if(impact>0&&unit.aegis>0){unit.aegis--;fx(s,source,uid,"aegis",impact,{negated:true});return 0;}blocked=Math.min(unit.block,impact);unit.block-=blocked;advance(s,"blocked",blocked);}
 const before=a?a.hp:s.hp,lost=Math.min(before,impact-blocked);if(a)a.hp=Math.max(0,a.hp-lost);else{s.hp=Math.max(0,s.hp-lost);b.lostHP+=lost;}
 fx(s,source,uid,lost?kind:"guard",lost||blocked,{blocked,absorbed:!lost&&blocked>0});if(a&&a.hp===0){fx(s,source,uid,"fallen",0);note(s,displayName(s,uid)+" has fallen. Restore them at a Sanctum.");}
 return lost;
}
function reflectToEnemy(s,e,uid,value){if(!value||e.hp<=0)return;const before=e.hp;e.hp=Math.max(0,e.hp-value);dealt(s,before-e.hp);fx(s,uid,e.uid,"thorns",before-e.hp);}
function healUnit(s,uid,value){if(uid==="hero")return healHero(s,value);const a=partyUnit(s,uid);if(!a)return 0;const before=a.hp;a.hp=Math.min(a.maxHp,a.hp+value);advance(s,"healed",a.hp-before);return a.hp-before;}
function relicGuard(s,n){if(n>0){const b=s.battle;b.block+=n;b.roundGuard+=n;advance(s,"roundGuard",b.roundGuard);fx(s,"hero","hero","guard",n);}}
function relicHeal(s,n){if(n>0&&s.hp>0){const healed=healHero(s,n);if(healed)fx(s,"hero","hero","heal",healed);}}
function relicBuff(s,stat,n){
 if(n>0){const b=s.battle;b[stat]=(b[stat]||0)+n;fx(s,"hero","hero",stat==="aegis"||stat==="regen"?stat:"buff",n);}
}
function hasRelic(s,id){return s.relics.includes("relic-"+id);}
function relicAfflict(s,targets,key,trace,amount){
 if(amount>0)for(const t of targets.filter(x=>x.hp>0)){t[key]=(t[key]||0)+amount;advance(s,"afflict",amount);fx(s,"hero",t.uid,trace,amount);}
}
function relicPartyBonus(s,stat,n){
 for(const a of s.allies.filter(x=>x.hp>0)){
  if(stat==="heal"){const healed=healUnit(s,a.uid,n);if(healed)fx(s,"hero",a.uid,"heal",healed);}
  else{a[stat]=(a[stat]||0)+n;fx(s,"hero",a.uid,stat==="might"?"buff":stat==="block"?"guard":stat,n);}
 }
}
function relicCardTrigger(s,data,targets,appliedStatus,targetId){
 const b=s.battle;if(s.hp<=0)return;
 const e=data.effects,turn=b.relicTurn??={};
 if(b.roundCards===1){relicGuard(s,relicSum(s,"firstCardGuard"));relicHeal(s,relicSum(s,"firstCardHeal"));draw(s,relicSum(s,"firstCardDraw"));}
 if(b.roundCards===3){
  relicGuard(s,relicSum(s,"thirdCardGuard"));relicHeal(s,relicSum(s,"thirdCardHeal"));
  draw(s,relicSum(s,"thirdCardDraw"));relicBuff(s,"energy",relicSum(s,"thirdCardEnergy"));relicBuff(s,"might",relicSum(s,"thirdCardMight"));
 }
 if(b.roundCards===4){
  relicBuff(s,"energy",relicSum(s,"fourthCardEnergy"));relicGuard(s,relicSum(s,"fourthCardGuard"));relicBuff(s,"might",relicSum(s,"fourthCardMight"));
  if(hasRelic(s,"fourth-bell"))draw(s,1);if(hasRelic(s,"citadel-tessera"))relicBuff(s,"aegis",1);if(hasRelic(s,"marching-drum"))relicPartyBonus(s,"might",1);
 }
 if(b.roundCards===6){relicBuff(s,"aegis",relicSum(s,"sixthCardAegis"));if(hasRelic(s,"fortunes-sextant"))relicHeal(s,4);}
 if((e.damage||e.harvest||e.execute)&&!turn.strike){
  turn.strike=true;relicGuard(s,relicSum(s,"firstStrikeGuard"));draw(s,relicSum(s,"firstStrikeDraw"));
  relicAfflict(s,targets,"poison","venom",relicSum(s,"firstStrikeVenom"));relicAfflict(s,targets,"burn","scorch",relicSum(s,"firstStrikeScorch"));
  if(hasRelic(s,"swordbreakers-crest"))relicAfflict(s,targets,"weak","frailty",1);
  if(hasRelic(s,"duelists-codex")&&targets.length>1)relicBuff(s,"energy",1);
  if(hasRelic(s,"ninefang-idol"))relicAfflict(s,targets,"mark","mark",2);
  if(hasRelic(s,"pyre-hunters-totem"))relicAfflict(s,targets,"vulnerable","vulnerable",1);
 }
 if(data.type==="Skill"&&!turn.skill){
  turn.skill=true;relicBuff(s,"might",relicSum(s,"firstSkillMight"));relicGuard(s,relicSum(s,"firstSkillGuard"));
  if(hasRelic(s,"strategists-crown")&&data.cost>=2)draw(s,1);if(hasRelic(s,"shield-scriptorium"))relicPartyBonus(s,"block",2);
 }
 if(data.type==="Guard"&&!turn.guard){
  turn.guard=true;relicBuff(s,"might",relicSum(s,"firstGuardMight"));relicHeal(s,relicSum(s,"firstGuardHeal"));draw(s,relicSum(s,"firstGuardDraw"));
  if(hasRelic(s,"vigilant-blade"))relicPartyBonus(s,"might",1);if(hasRelic(s,"amber-sutra"))relicPartyBonus(s,"heal",2);
  if(hasRelic(s,"archivists-ward")&&targetId!=="hero"){const a=partyUnit(s,targetId);if(a){a.aegis=(a.aegis||0)+1;fx(s,"hero",a.uid,"aegis",1);}}
 }
 if(appliedStatus.size&&!turn.status){
  turn.status=true;relicGuard(s,relicSum(s,"firstStatusGuard"));draw(s,relicSum(s,"firstStatusDraw"));
  if(appliedStatus.size>1){if(hasRelic(s,"witch-lantern"))relicBuff(s,"aegis",1);if(hasRelic(s,"viper-manuscript"))relicBuff(s,"energy",1);}
 }
}
function play(s,uid,targetId){
 if(s.phase!=="battle")return false;const b=s.battle,index=b.hand.findIndex(c=>c.uid===uid);if(index<0)return false;const c=b.hand[index],data=cardData(c),e=data.effects,kind=targetKind(c);
 const allowed=legalTargets(s,uid);if(!allowed.includes(targetId))return false;
 const targets=kind==="enemy"?(e.all?alive(b):alive(b).filter(x=>x.uid===targetId)):[];
 const recipient=kind==="party"?partyUnit(s,targetId):null;
 b.fx=[];b.energy-=data.cost;b.hand.splice(index,1);b.roundCards++;if(b.roundCards===4)advance(s,"chainRounds");
 const bonusDiscard=(e.perDiscard||0)*b.discard.length;
 const block=e.block?e.block+bonusDiscard:0;
 if(block){if(recipient)recipient.block+=block;else b.block+=block;b.roundGuard+=block;advance(s,"roundGuard",b.roundGuard);fx(s,"hero",recipient?.uid||"hero","guard",block);}
 if(e.heal){let actual;if(recipient){const old=recipient.hp;recipient.hp=Math.min(recipient.maxHp,recipient.hp+e.heal);actual=recipient.hp-old;advance(s,"healed",actual);}else actual=healHero(s,e.heal);fx(s,"hero",recipient?.uid||"hero","heal",actual);}
 if(e.self){const lost=Math.min(s.hp,e.self);s.hp-=lost;b.lostHP+=lost;fx(s,"hero","hero","damage",lost);}
 if(e.energy)b.energy+=e.energy;
 if(e.bankEnergy)b.bankEnergy=(b.bankEnergy||0)+e.bankEnergy;
 if(e.bankGuard)b.bankGuard=(b.bankGuard||0)+e.bankGuard;
 if(e.gold)s.gold+=e.gold;if(e.loseGold)s.gold=Math.max(0,s.gold-e.loseGold);
 let extra=(e.perHand||0)*b.hand.length+(e.block?0:bonusDiscard)+(e.perFoe||0)*alive(b).length+(e.perMissing||0)*Math.floor((s.maxHp-s.hp)/10)+(b.growth?.[c.uid]||0);
 if(e.guardStrike){extra+=b.block*e.guardStrike;b.block=0;}
 if(e.spendEnergy){extra+=b.energy*e.spendEnergy;b.energy=0;}
 if(e.growth){(b.growth??={})[c.uid]=(b.growth?.[c.uid]||0)+e.growth;}
 let drained=0;const appliedStatus=new Set();const chill=e.damage?b.chill||0:0;if(e.damage)b.chill=0;
 for(const t of targets){
  if(e.damage)for(let i=0;i<(e.hits||1)&&t.hp>0&&s.hp>0;i++){const hit=strikeEnemy(s,t,Math.max(0,e.damage+extra+(b.might||0)-(i===0?chill:0)),"hero",!!e.pierce);dealt(s,hit);drained+=hit;if(t.thorns>0&&s.hp>0)hurtParty(s,"hero",t.thorns,t.uid,"thorns",true);}
  if(e.harvest&&t.hp>0&&s.hp>0){const hit=Math.min(t.hp,((t.poison||0)+(t.burn||0))*e.harvest);t.poison=0;t.burn=0;t.hp-=hit;dealt(s,hit);fx(s,"hero",t.uid,"strike",hit);}
  if(e.execute&&!["boss","demon"].includes(t.rank)&&t.hp>0&&t.hp*100<=t.maxHp*e.execute&&s.hp>0){const hit=t.hp;t.hp=0;dealt(s,hit);fx(s,"hero",t.uid,"strike",hit);}
  for(const [key,trace] of [["poison","venom"],["burn","scorch"],["weak","frailty"],["vulnerable","vulnerable"],["mark","mark"],["chill","chill"]])if(e[key]&&t.hp>0){appliedStatus.add(t.uid);t[key]=(t[key]||0)+e[key];advance(s,"afflict",e[key]);fx(s,"hero",t.uid,trace,e[key]);}
 }
 if(e.drain&&s.hp>0&&drained){const healed=healHero(s,Math.min(e.drain,drained));fx(s,"hero","hero","heal",healed);}
 for(const key of ["thorns","regen","aegis"])if(e[key]){const unit=recipient||b;unit[key]=(unit[key]||0)+e[key];fx(s,"hero",recipient?.uid||"hero",key,e[key]);}
 if(e.might){if(recipient)recipient.might+=e.might;else b.might+=e.might;}
 if(e.might||(!e.block&&!e.heal&&!e.aegis&&!e.regen&&!e.thorns&&!targets.length&&!e.self))fx(s,"hero",recipient?.uid||"hero","buff",e.might||e.energy||0);
 if(e.redraw){b.discard.push(...b.hand.splice(0));draw(s,e.redraw);}
 if(e.draw)draw(s,e.draw);
 if(e.exhaust)(b.exhaust??=[]).push(c);else b.discard.push(c);relicCardTrigger(s,data,targets,appliedStatus,targetId);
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
  const target=candidates[0];if(target&&target.maxHp-target.hp>=5)return {kind:"heal",target:target.uid,amount:Math.min(target.maxHp-target.hp,4),guard:0};
 }
 const target=alive(b).find(e=>e.uid===b.target)||alive(b)[0];
 return {kind:"strike",target:target.uid,amount:Math.max(0,def.attack+(a.might||0)-(a.chill||0)),guard:a.id==="sentinel"?2:0};
}
function allyAction(s,a){
 const plan=allyIntent(s,a),def=ALLIES.find(x=>x.id===a.id);if(!plan)return;
 if(plan.kind==="heal"){
  let v;if(plan.target==="hero")v=healHero(s,plan.amount);else{const unit=partyUnit(s,plan.target),old=unit.hp;unit.hp=Math.min(unit.maxHp,unit.hp+plan.amount);v=unit.hp-old;advance(s,"healed",v);}
  fx(s,a.uid,plan.target,"heal",v);note(s,def.name+" restores "+displayName(s,plan.target)+".");return;
 }
 const target=alive(s.battle).find(e=>e.uid===plan.target),hit=strikeEnemy(s,target,plan.amount,a.uid);
dealt(s,hit);a.chill=0;if(target.thorns>0)hurtParty(s,a.uid,target.thorns,target.uid,"thorns",true);
 if(plan.guard&&a.hp>0){a.block+=plan.guard;fx(s,a.uid,a.uid,"guard",plan.guard);}
 note(s,def.name+" hits "+target.name+" · "+hit);
}
function potionChance(s){return s.room?.type==="boss"&&s.act===ACTS.length-1?0:POTION_CHANCES[s.room?.type]||0;}
function potionRandom(s){const state={rng:s.potionRng??seedValue("alchemy:"+s.seed)};const value=rng(state);s.potionRng=state.rng;return value;}
function rollPotion(s){
 const chance=potionChance(s);
 if(!chance||potionRandom(s)>=chance)return null;
 const ids=Object.keys(POTIONS),id=ids[Math.floor(potionRandom(s)*ids.length)];
 const slot=s.potions.indexOf(null);
 if(slot>=0){s.potions[slot]=id;return {id,claimed:true,slot};}
 return {id,claimed:false,slot:null};
}
function claimPotion(s,slot){
 const p=s.reward?.potion;
 if(!["reward","regent"].includes(s.phase)||!p||p.claimed||!POTIONS[p.id]||!Number.isInteger(slot)||slot<0||slot>=POTION_SLOTS)return false;
 const before=receiptSnapshot(s);s.potions[slot]=p.id;p.claimed=true;p.slot=slot;s.eventResult=receipt(s,before,"Victory spoils","Potion secured");return true;
}
function discardPotion(s,slot){
 if(!["map","battle","reward","regent","camp","shop","cache","event","loom"].includes(s.phase)||!Number.isInteger(slot)||slot<0||slot>=POTION_SLOTS||!POTIONS[s.potions?.[slot]])return false;
 s.potions[slot]=null;return true;
}
function potionTargets(s,slot){
 if(s.phase!=="battle"||!Number.isInteger(slot)||slot<0||slot>=POTION_SLOTS)return [];
 const p=POTIONS[s.potions?.[slot]];if(!p)return [];
 return p.target==="enemy"?alive(s.battle).map(e=>e.uid):p.target==="party"?["hero",...s.allies.filter(a=>a.hp>0).map(a=>a.uid)]:p.target==="all"?["all"]:["hero"];
}
function usePotion(s,slot,target){
 const allowed=potionTargets(s,slot);if(!allowed.includes(target))return false;
 const id=s.potions[slot],p=POTIONS[id],e=p.effects,b=s.battle;
 // Only consume once a legal target has been selected; never spend Aether.
 s.potions[slot]=null;b.fx=[];
 const member=target==="hero"?b:partyUnit(s,target);
 if(p.target==="party"||p.target==="hero"){
  if(e.heal)fx(s,"hero",target,"heal",healUnit(s,target,e.heal));
  if(e.block){member.block+=e.block;b.roundGuard+=e.block;advance(s,"roundGuard",b.roundGuard);fx(s,"hero",target,"guard",e.block);}
  for(const key of ["might","regen","aegis"])if(e[key]){member[key]=(member[key]||0)+e[key];fx(s,"hero",target,key==="might"?"buff":key,e[key]);}
  if(e.energy){b.energy+=e.energy;fx(s,"hero","hero","buff",e.energy);}
  if(e.draw)draw(s,e.draw);
 }else{
  const targets=target==="all"?alive(b):alive(b).filter(x=>x.uid===target);
  for(const t of targets){
   if(e.damage){const hit=strikeEnemy(s,t,e.damage);dealt(s,hit);}
   for(const [key,trace] of [["poison","venom"],["chill","chill"],["weak","frailty"]])if(e[key]&&t.hp>0){t[key]=(t[key]||0)+e[key];advance(s,"afflict",e[key]);fx(s,"hero",t.uid,trace,e[key]);}
  }
 }
 if(s.hp>0){const bonus=relicSum(s,"potionEnergy");if(bonus){b.energy+=bonus;fx(s,"hero","hero","buff",bonus);}relicHeal(s,relicSum(s,"potionHeal"));relicGuard(s,relicSum(s,"potionGuard"));relicBuff(s,"might",relicSum(s,"potionMight"));draw(s,relicSum(s,"potionDraw"));relicBuff(s,"aegis",relicSum(s,"potionAegis"));if(hasRelic(s,"crucibles-fang"))relicAfflict(s,alive(b),"burn","scorch",1);if(hasRelic(s,"transmuters-glass"))relicHeal(s,2);if(hasRelic(s,"phial-of-shelter"))relicPartyBonus(s,"block",3);}
 note(s,p.name+" used · "+(target==="all"?"All enemies":displayName(s,target)));
 if(!alive(b).some(t=>t.uid===b.target))b.target=alive(b)[0]?.uid||null;
 check(s);return true;
}
function energyCapacity(s){return Math.max(0,MAX_ENERGY+relicSum(s,"roundEnergy")+(s.battle?.turn===1?(hero(s).bonus.energy||0)+relicSum(s,"energy"):0)+(s.battle?.turn%3===0?relicSum(s,"thirdRoundEnergy"):0)+(s.battle?.turn===2?relicSum(s,"secondRoundEnergy"):0)+(s.battle?.turn%5===0&&hasRelic(s,"hour-of-reckoning")?2:0));}
function recordRegent(s){
 const act=s.act||0,regent=actData(s).regent;
 if(!(s.regentsDefeated??=[]).includes(regent.id)){s.regentsDefeated.push(regent.id);advance(s,"regents");s.history.push(regent.name+" defeated.");}
 if(act>=ACTS.length-1){s.reward=null;s.floor=s.map.length;s.phase="victory";return;}
 s.reward={blessings:REGENT_REWARDS[act].map(r=>r.id),gold:0};s.phase="regent";
}
function check(s){
 retireFallen(s);
 if(s.hp<=0){s.hp=0;s.phase="defeat";return;}
 if(!alive(s.battle).length){
  s.victories++;if(s.battle.lostHP===0)advance(s,"flawless");if(s.battle.turn<=3)advance(s,"swift");if(["elite","demon"].includes(s.room.type))advance(s,"elites");
  const award=(s.room.type==="demon"?120:s.room.type==="boss"?90:s.room.type==="elite"?50:28)+(s.act||0)*6+relicSum(s,"gold")+(s.battle.lostHP===0?relicSum(s,"flawlessGold"):0)+(s.battle.turn<=3?relicSum(s,"quickGold"):0)+(["elite","demon"].includes(s.room.type)?relicSum(s,"eliteGold"):0);s.gold+=award;const lowHp=s.hp*2<=s.maxHp,elite=["elite","demon"].includes(s.room.type);healHero(s,(hero(s).bonus.victoryHeal||0)+relicSum(s,"heal")+(lowHp?relicSum(s,"victoryBelowHalfHeal"):0)+(elite&&hasRelic(s,"champions-trophy")?4:0));if(lowHp&&hasRelic(s,"phoenixs-breath"))relicPartyBonus(s,"heal",4);
  const allyHeal=relicSum(s,"victoryAllyHeal");if(allyHeal)for(const a of s.allies)if(a.hp>0)healUnit(s,a.uid,allyHeal);
  if(s.room.type==="boss"){recordRegent(s);if(s.reward){s.reward.gold=award;s.reward.potion=rollPotion(s);}return;}
  if(s.room.type==="demon"){
   s.demonVictories=(s.demonVictories||0)+1;
   const relics=regularRelics(s),rareRelics=relics.filter(r=>r.rarity==="rare");
   const recovery=healHero(s,Math.ceil(s.maxHp*.18));
   const cards=cardOffer(s,3,"rare");
   s.reward={demon:true,gold:award,cards,relic:pick(s,rareRelics.length?rareRelics:relics)?.id||null,potion:rollPotion(s),recovery,upgraded:true};
   s.history.push("Vharak banished. The rift releases its hoard.");s.phase="reward";return;
  }
  s.reward={gold:award,cards:cardOffer(s),relic:s.room.type==="elite"||rng(s)<(s.relicRush ? .35 : .12)?(pick(s,regularRelics(s))?.id||null):null,potion:rollPotion(s)};s.phase="reward";
  if(s.room.type==="elite")secureEliteRelic(s);
 }
}
function secureEliteRelic(s){
 const r=s.reward;if(!r||!r.relic||r.relicClaimed)return;
 const relic=RELICS.find(x=>x.id===r.relic),before=receiptSnapshot(s);if(!relic||!grantRelic(s,relic.id))return;
 r.relicClaimed=true;s.eventResult=receipt(s,before,"Elite defeated","Relic secured");
}
function chooseRegent(s,id){
 const act=s.act||0,r=REGENT_REWARDS[act]?.find(x=>x.id===id);
 if(s.phase!=="regent"||!r||!s.reward?.blessings?.includes(id)||s.relics.includes(id)||!(s.regentsDefeated||[]).includes(actData(s).regent.id))return false;
 const before=receiptSnapshot(s);if(!grantRelic(s,id))return false;
 const changes=[];applyEffects(s,{maxHp:r.bonusMax||0,heal:r.bonusMax||0,gold:r.gold||0,rare:r.rare||0,upgrade:r.upgrade||0},changes);
 // All Regents grant a clearly advertised respite. No fallen companions return.
 healHero(s,Math.ceil(s.maxHp*.30));for(const a of s.allies.filter(a=>a.hp>0))healUnit(s,a.uid,Math.ceil(a.maxHp*.40));
 (s.actRewards??=[]).push(id);s.eventResult=receipt(s,before,actData(s).regent.name,r.name,changes);s.history.push(r.name+" claimed. The next realm opens.");
 s.act=act+1;s.floor=0;s.path=[];s.map=makeMap(s);s.room=null;s.battle=null;s.reward=null;s.event=null;s.phase="map";
 return true;
}
function endTurn(s){
 if(s.phase!=="battle")return false;const b=s.battle;b.fx=[];const retained=b.hand.filter(c=>cardData(c).effects.retain);b.discard.push(...b.hand.filter(c=>!cardData(c).effects.retain));b.hand=retained;
 const intentions=new Map(alive(b).map(e=>[e.uid,intentTarget(s,e)])),priorExposure=new Map([b,...s.allies].map(u=>[u,u.vulnerable||0]));
 for(const a of [...s.allies])allyAction(s,a);
 for(const e of alive(b)){
  e.block=0;
  if(e.poison){const before=e.hp;e.hp=Math.max(0,e.hp-e.poison);dealt(s,before-e.hp);fx(s,e.uid,e.uid,"poison",before-e.hp);note(s,e.name+" suffers "+e.poison+" Venom.");e.poison--;}
  if(e.burn&&e.hp>0){const before=e.hp;e.hp=Math.max(0,e.hp-e.burn);dealt(s,before-e.hp);fx(s,e.uid,e.uid,"burn",before-e.hp);note(s,e.name+" suffers "+e.burn+" Scorch.");e.burn=Math.max(0,e.burn-2);}
  if(e.hp===0)continue;
  const [kind,power]=intent(e),targetId=intentions.get(e.uid)||"hero",a=partyUnit(s,targetId),target=a?a.uid:"hero",name=a?displayName(s,targetId):hero(s).name,unit=a||b;
  if(["attack","flurry","rend","siphon","shatter","crush"].includes(kind)){
   if(kind==="crush"&&unit.aegis>0){const removed=unit.aegis;unit.aegis=0;fx(s,e.uid,target,"crush",removed);note(s,e.name+" crushes "+removed+" Aegis.");}
   if(kind==="shatter"&&unit.block>0){const removed=unit.block;unit.block=0;fx(s,e.uid,target,"shatter",removed);note(s,e.name+" shatters "+removed+" Guard on "+name+".");}
   let total=0;
   for(let i=0;i<(MULTI_HITS[kind]||1);i++){
    if(s.hp<=0||e.hp<=0||(a&&a.hp<=0))break;
    const hit=attackPower(e,unit,power);unit.mark=0;e.chill=0;total+=hurtParty(s,target,hit,e.uid);if(hit>0)reflectToEnemy(s,e,target,unit.thorns||0);
   }
   if(kind==="siphon"&&total>0&&e.hp>0){const before=e.hp;e.hp=Math.min(e.maxHp,e.hp+total);fx(s,e.uid,e.uid,"heal",e.hp-before);}
   note(s,e.name+" → "+name+" · "+total+" HP"+(kind==="flurry"||kind==="rend"?" (combo)":""));
  }
  if(kind==="sweep"){
   const chill=e.chill||0;
   for(const [uid,u] of [["hero",b],...s.allies.filter(x=>x.hp>0).map(x=>[x.uid,x])]){
    e.chill=chill;const hit=attackPower(e,u,power);u.mark=0;hurtParty(s,uid,hit,e.uid);if(hit>0)reflectToEnemy(s,e,uid,u.thorns||0);
    if(s.hp<=0||e.hp<=0)break;
   }
   e.chill=0;note(s,e.name+" sweeps across the party!");
  }
  if(kind==="summon")summonEnemies(s,e,power);
  if(kind==="fury"){e.rally=(e.rally||0)+power;fx(s,e.uid,e.uid,"buff",power);note(s,e.name+" grows furious.");}
  if(kind==="brand"){unit.mark=(unit.mark||0)+power;unit.vulnerable=(unit.vulnerable||0)+1;fx(s,e.uid,target,"mark",power);fx(s,e.uid,target,"vulnerable",1);note(s,e.name+" brands "+name+" with Mark and Exposed.");}
  if(kind==="disarm"){const lost=Math.min(unit.might||0,power);unit.might=(unit.might||0)-lost;unit.chill=(unit.chill||0)+power;fx(s,e.uid,target,"disarm",lost);fx(s,e.uid,target,"chill",power);note(s,e.name+" disarms "+name+" and inflicts Chill.");}
  if(kind==="corrupt"){const current=[...b.hand,...b.draw,...b.discard].filter(c=>c.id==="ashendebt"&&c.temporary).length;const count=Math.min(power,Math.max(0,4-current));for(let i=0;i<count;i++)b.draw.push({id:"ashendebt",uid:s.nextUid++,up:false,temporary:true});if(count)fx(s,e.uid,"hero","corrupt",count);note(s,e.name+" curses your battle deck with "+count+" Ashen Debt.");}
  if(kind==="howl"){for(const other of alive(b)){other.rally=(other.rally||0)+power;fx(s,e.uid,other.uid,"buff",power);}b.vulnerable=(b.vulnerable||0)+1;fx(s,e.uid,"hero","vulnerable",1);note(s,e.name+" empowers every living foe and Exposes the hero.");}
  if(kind==="ward"){for(const other of alive(b))other.wardBank=(other.wardBank||0)+power;note(s,e.name+" wards every foe.");}
  if(kind==="rally"){for(const other of alive(b))if(other.uid!==e.uid){other.rally=(other.rally||0)+power;fx(s,e.uid,other.uid,"buff",power);}note(s,e.name+" empowers its legion.");}
  if(kind==="drain"){b.bankEnergy=(b.bankEnergy||0)-power;fx(s,e.uid,"hero","drain",power);note(s,e.name+" steals "+power+" Aether from next turn.");}
  if(kind==="charge"){fx(s,e.uid,e.uid,"charge",power);note(s,e.name+" raises its weapon. A devastating sweep is coming.");}
  if(kind==="guard"){e.block+=power;fx(s,e.uid,e.uid,"guard",power);note(s,e.name+" gains "+power+" Guard.");}
  if(kind==="expose"||kind==="chill"){const key=kind==="expose"?"vulnerable":"chill";unit[key]=(unit[key]||0)+power;fx(s,e.uid,target,key,power);note(s,e.name+" inflicts "+kind+" on "+name+".");}
  if(kind==="aegis"||kind==="thorn"){const key=kind==="thorn"?"thorns":"aegis";e[key]=(e[key]||0)+power;fx(s,e.uid,e.uid,key,power);}
  if(kind==="heal"){const before=e.hp;e.hp=Math.min(e.maxHp,e.hp+power);fx(s,e.uid,e.uid,"heal",e.hp-before);}
  if(e.weak)e.weak--;if(e.vulnerable)e.vulnerable--;e.step++;
  if(s.hp===0)break;
 }
 for(const e of alive(b))if(e.wardBank){e.block+=e.wardBank;fx(s,e.uid,e.uid,"guard",e.wardBank);e.wardBank=0;}
 // Exposed on the party lasts until an enemy phase has been survived; Chill persists until an attack.
 for(const unit of [b,...s.allies])if(priorExposure.get(unit)>0&&unit.vulnerable>0)unit.vulnerable--;
 check(s);if(s.phase!=="battle")return true;
 b.turn++;b.relicTurn={};b.roundCards=0;b.roundGuard=0;b.roundDamage=0;const third=b.turn%3===0,second=b.turn===2;b.energy=Math.max(0,MAX_ENERGY+relicSum(s,"roundEnergy")+(third?relicSum(s,"thirdRoundEnergy"):0)+(second?relicSum(s,"secondRoundEnergy"):0)+(b.bankEnergy||0));b.bankEnergy=0;b.block=relicSum(s,"roundGuard")+(third?relicSum(s,"thirdRoundGuard"):0)+(b.bankGuard||0);b.bankGuard=0;if(third)b.might+=relicSum(s,"thirdRoundMight");if(second){relicBuff(s,"might",relicSum(s,"secondRoundMight"));relicBuff(s,"aegis",relicSum(s,"secondRoundAegis"));if(hasRelic(s,"waking-colossus"))relicGuard(s,4);}if(b.turn%5===0){relicBuff(s,"might",relicSum(s,"fifthRoundMight"));if(hasRelic(s,"hour-of-reckoning"))relicBuff(s,"energy",2);}relicHeal(s,relicSum(s,"roundHeal"));for(const a of s.allies)a.block=0;for(const [uid,u] of [["hero",b],...s.allies.map(a=>[a.uid,a])])if(u.regen>0){const healed=healUnit(s,uid,u.regen);u.regen--;if(healed)fx(s,uid,uid,"heal",healed);}if(second&&hasRelic(s,"pearl-of-tomorrow"))relicBuff(s,"regen",2);draw(s,Math.max(0,5-b.hand.length)+relicSum(s,"roundDraw")+(third?relicSum(s,"thirdRoundDraw"):0)+(second?relicSum(s,"secondRoundDraw"):0));if(!alive(b).some(e=>e.uid===b.target))b.target=alive(b)[0]?.uid||null;note(s,"Round "+b.turn+" · your move.");return true;
}
// Persist transaction receipts, including changes to existing cards and actual (capped) HP.
function receiptSnapshot(s){return {deck:s.deck.map(c=>({...c})),relics:[...s.relics],hp:s.hp,maxHp:s.maxHp,gold:s.gold,potions:[...s.potions],allies:s.allies.map(a=>({...a}))};}
function receipt(s,before,name,choice,changes=[]){
 const details=[],items=[],old=new Map(before.deck.map(c=>[c.uid,c])),after=new Map(s.deck.map(c=>[c.uid,c])),modified=[];
 const line=(label,a,b)=>{if(a!==b)details.push({label,before:String(a),after:String(b)});};
 line("Vitality",before.hp+"/"+before.maxHp+" HP",s.hp+"/"+s.maxHp+" HP");line("Embers",before.gold,s.gold);
 for(const a of s.allies){const b=before.allies.find(x=>x.id===a.id);if(b)line(displayName(s,a.uid),b.hp+"/"+b.maxHp+" HP",a.hp+"/"+a.maxHp+" HP");}
 for(const c of s.deck){const a=old.get(c.uid);if(!a){items.push({kind:"card",card:{...c}});details.push({label:"Card acquired",before:"—",after:cardData(c).name});}else if(a.id!==c.id||!!a.up!==!!c.up){const from=cardData(a),to=cardData(c);details.push({label:"Card modified",before:from.name,after:to.name,description:from.text+" → "+to.text});modified.push({card:{...c},change:"Card modified"});}}
 for(const c of before.deck)if(!after.has(c.uid)){details.push({label:"Card removed",before:cardData(c).name,after:"Removed"});modified.push({card:{...c},change:"Card removed"});}
 for(const id of s.relics.filter(id=>!before.relics.includes(id))){items.push({kind:"relic",id});details.push({label:"Relic acquired",before:"—",after:RELICS.find(r=>r.id===id).name});}
 for(let i=0;i<s.potions.length;i++)if(before.potions[i]!==s.potions[i])line("Potion "+(i+1),POTIONS[before.potions[i]]?.name||"Empty",POTIONS[s.potions[i]]?.name||"Empty");
 return {name,choice,changes:changes.length?changes:details.map(d=>d.label+": "+d.after),details,modified,items};
}
function addCard(s,id){if(!CARDS[id])return false;s.deck.push({id,uid:s.nextUid++,up:false});advance(s,"cards");return true;}
function grantRelic(s,id){const r=RELICS.find(r=>r.id===id);if(!r||s.relics.includes(id))return false;s.relics.push(id);advance(s,"relics");if(r.kind==="maxHP"){s.maxHp+=r.amount;healHero(s,r.amount);}if(r.kind==="gainGold")s.gold+=r.amount;return true;}
function leave(s){const was=s.room?.type;s.floor++;s.room=null;s.battle=null;s.reward=null;s.event=null;s.phase=s.hp<=0?"defeat":was==="boss"?"victory":"map";return true;}
function reward(s,id=null){if(s.phase!=="reward")return false;if(id&&!s.reward.cards.includes(id))return false;const before=receiptSnapshot(s);if(id){addCard(s,id);if(s.reward.upgraded)s.deck.at(-1).up=true;}if(s.reward.relic&&!s.reward.relicClaimed)grantRelic(s,s.reward.relic);const result=receipt(s,before,"Victory spoils",id?"Card chosen":"Rewards secured");if(result.items.length||result.details.length)s.eventResult=result;if(s.room?.type==="boss"){recordRegent(s);return true;}return leave(s);}
function rest(s){if(s.phase!=="camp")return false;healHero(s,Math.ceil(s.maxHp*.25));for(const a of s.allies.filter(a=>a.hp>0)){const old=a.hp;a.hp=Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.5));advance(s,"healed",a.hp-old);}return leave(s);}
function revivableAllies(s){
 if(s.phase!=="camp"||s.hp<=0)return [];
 const occupied=new Set([...s.allies.filter(a=>a.hp>0).map(a=>a.id),...(s.pendingAllies||[])]);
 if(occupied.size>=2)return [];
 return ALLIES.filter(a=>(s.fallenAllies||[]).includes(a.id)&&!occupied.has(a.id));
}
function revive(s,id){
 if(!revivableAllies(s).some(a=>a.id===id))return false;
 const [ally]=makeParty([id]);ally.hp=Math.ceil(ally.maxHp*.5);
 s.fallenAllies=s.fallenAllies.filter(x=>x!==id);s.pendingAllies=(s.pendingAllies||[]).filter(x=>x!==id);
 s.allies=s.allies.filter(a=>a.hp>0&&a.id!==id);s.allies.push(ally);
 s.history.push(displayName(s,ally.uid)+" restored at a Sanctum ("+ally.hp+"/"+ally.maxHp+" HP).");
 return leave(s);
}
function upgrade(s,uid){if(s.phase!=="camp")return false;const c=s.deck.find(c=>c.uid===uid&&!c.up);if(!c)return false;c.up=true;advance(s,"upgrades");return leave(s);}
function purge(s,uid){if(!["camp","shop"].includes(s.phase)||s.gold<30||s.deck.length<=8||(s.phase==="shop"&&s.shopPurged))return false;const i=s.deck.findIndex(c=>c.uid===uid);if(i<0)return false;s.gold-=30;s.deck.splice(i,1);if(s.phase==="camp")return leave(s);s.shopPurged=true;return true;}
function attune(s){if(s.phase!=="camp")return false;s.maxHp+=3;healHero(s,3);return leave(s);}
function buy(s,id){if(s.phase!=="shop"||!s.shop.includes(id)||s.gold<45)return false;const before=receiptSnapshot(s);s.gold-=45;addCard(s,id);s.shop=s.shop.filter(x=>x!==id);s.eventResult=receipt(s,before,"The Bazaar","Card purchased");return true;}
function buyRelic(s,id){
 const stock=s.shopRelics||[],price=relicPrice(id);
 if(s.phase!=="shop"||!stock.includes(id)||s.relics.includes(id)||!Number.isFinite(price)||s.gold<price)return false;
 const before=receiptSnapshot(s);s.gold-=price;grantRelic(s,id);s.shopRelics=stock.filter(x=>x!==id);s.eventResult=receipt(s,before,"The Bazaar","Relic purchased");return true;
}
function claim(s){if(s.phase!=="cache")return false;const before=receiptSnapshot(s);if(s.cache)grantRelic(s,s.cache);else s.gold+=30;s.eventResult=receipt(s,before,"Relic Vault","Treasure claimed");return leave(s);}
function exitShop(s){if(s.phase!=="shop")return false;return leave(s);}
function eventData(s){return LOOMS.find(e=>e.id===s.event)||EVENTS.find(e=>e.id===s.event);}
function canChoose(s,i){const choice=eventData(s)?.choices[i];if(!["event","loom"].includes(s.phase)||!choice)return false;const e=choice.effects;return s.gold>=(e.cost||0)&&s.hp>Math.abs(Math.min(0,e.hp||0))&&s.maxHp+Math.min(0,e.maxHp||0)>=15;}
function applyEffects(s,e,changes){
 if(e.chance!==undefined){const win=rng(s)<e.chance;changes.push(win?"Fortune smiles.":"Fortune turns.");return applyEffects(s,win?e.win:e.lose,changes);}
 const rarityRank=c=>({common:0,uncommon:1,rare:2}[CARDS[c.id].rarity]||0)+(c.up?.25:0);
 const deckPick=(strong=false)=>pick(s,strong?shuffle(s,[...s.deck]).sort((a,b)=>rarityRank(b)-rarityRank(a)).slice(0,1):s.deck);
 const addBurden=id=>{addCard(s,id);changes.push("Burden: "+CARDS[id].name);};
 const addTempered=(id)=>{if(!id)return;addCard(s,id);s.deck.at(-1).up=true;advance(s,"upgrades");changes.push("Tempered "+CARDS[id].name);};
 const swap=(count,rarity,strong=false,tempered=false,same=false)=>{const cs=shuffle(s,[...s.deck]);if(strong)cs.sort((a,b)=>rarityRank(b)-rarityRank(a));for(const c of cs.slice(0,count)){const pool=cardPool(s,same?CARDS[c.id].rarity:rarity).filter(id=>id!==c.id);const id=pick(s,pool.length?pool:cardPool(s,rarity));if(!id)continue;s.deck=s.deck.filter(x=>x.uid!==c.uid);addCard(s,id);s.deck.at(-1).up=tempered||(same&&!!c.up);if(s.deck.at(-1).up)advance(s,"upgrades");changes.push(CARDS[c.id].name+" → "+CARDS[id].name+(s.deck.at(-1).up?" +":""));}};
 for(let n=0;n<(e.sacrificeCard||0);n++){if(s.deck.length<=8){addBurden("ashendebt");continue;}const c=deckPick(true);s.deck=s.deck.filter(x=>x.uid!==c.uid);changes.push("Sacrificed "+CARDS[c.id].name);}
 for(let n=0;n<(e.downgrade||0);n++){const c=pick(s,s.deck.filter(x=>x.up));if(c){c.up=false;changes.push("Lost upgrade: "+CARDS[c.id].name);}else addBurden("ashendebt");}
 if(e.mirrorSwap)swap(e.mirrorSwap,"common",false,false,true);
 if(e.forge)swap(e.forge,"uncommon",false,true);
 if(e.rareForge)swap(e.rareForge,"rare",false,true);
 if(e.strongForge)swap(e.strongForge,"rare",true,true);
 if(e.commonForge)swap(e.commonForge,"common",true);
 if(e.cost){s.gold-=e.cost;changes.push("−"+e.cost+" embers");}
 if(e.gold){const old=s.gold;s.gold=Math.max(0,s.gold+e.gold);changes.push((s.gold-old>=0?"+":"")+(s.gold-old)+" embers");}
 if(e.maxHp){s.maxHp=Math.max(15,s.maxHp+e.maxHp);s.hp=Math.min(s.hp,s.maxHp);changes.push((e.maxHp>0?"+":"")+e.maxHp+" max HP");}
 if(e.hp){s.hp=Math.max(0,s.hp+e.hp);changes.push(e.hp+" HP");}
 if(e.heal||e.healFraction){const actual=healHero(s,e.heal||Math.ceil(s.maxHp*e.healFraction));changes.push("+"+actual+" HP");}
 for(const rarity of ["rare","uncommon"])if(e[rarity])for(let n=0;n<Number(e[rarity]);n++){const id=rareCard(s,rarity);addCard(s,id);changes.push("+"+CARDS[id].name);}
 if(e.upgrade||e.temperExtra)for(let n=0;n<(e.upgrade||0)+(e.temperExtra||0);n++){const c=pick(s,s.deck.filter(x=>!x.up));if(c){c.up=true;advance(s,"upgrades");changes.push("Tempered "+CARDS[c.id].name);}}
 if(e.remove)for(let n=0;n<e.remove&&s.deck.length>8;n++){const basics=s.deck.filter(x=>CARDS[x.id].rarity==="common");const c=pick(s,basics.length?basics:s.deck);if(c){s.deck=s.deck.filter(x=>x.uid!==c.uid);changes.push("Removed "+CARDS[c.id].name);}}
 if(e.transform){const candidates=shuffle(s,[...s.deck]).sort((a,b)=>Number(CARDS[a.id].rarity!=="common")-Number(CARDS[b.id].rarity!=="common")).slice(0,e.transform);for(const c of candidates){const id=rareCard(s,"uncommon");if(!id)continue;s.deck=s.deck.filter(x=>x.uid!==c.uid);addCard(s,id);changes.push(CARDS[c.id].name+" → "+CARDS[id].name);}}
 if(e.duplicate||e.echoCopy||e.copyStrong){const choices=shuffle(s,[...s.deck]);if(e.copyStrong)choices.sort((a,b)=>rarityRank(b)-rarityRank(a));const chosen=choices.slice(0,(e.duplicate||0)+(e.echoCopy||0)+(e.copyStrong||0));for(const c of chosen){addCard(s,c.id);s.deck.at(-1).up=!!c.up;changes.push("Echo: "+CARDS[c.id].name+(c.up?" +":""));}}
 if(e.potions){const slots=Array.from({length:POTION_SLOTS},(_,i)=>i).sort((a,b)=>Number(!!s.potions[a])-Number(!!s.potions[b])).slice(0,e.potions);for(const slot of slots){const id=pick(s,Object.keys(POTIONS));s.potions[slot]=id;changes.push("Potion: "+POTIONS[id].name);}}
 if(e.relic||e.eclipse)for(let n=0;n<(e.eclipse?1:Number(e.relic));n++){const id=e.eclipse?"eclipse":pick(s,regularRelics(s))?.id;if(id&&grantRelic(s,id))changes.push("Relic: "+RELICS.find(r=>r.id===id).name);else{const card=rareCard(s,"rare");if(card){addCard(s,card);changes.push("+"+CARDS[card].name);}}}
 if(e.burden)for(let n=0;n<(e.burdenCount||1);n++)addBurden(e.burden);
 if(e.giftTempered)for(let n=0;n<e.giftTempered;n++)addTempered(rareCard(s,"uncommon"));
 if(e.giftRare)for(let n=0;n<e.giftRare;n++)addTempered(rareCard(s,"rare"));
 if(e.brew){let slot=s.potions.indexOf(null);if(slot<0)slot=Math.floor(rng(s)*POTION_SLOTS);s.potions[slot]=e.brew;changes.push("Potion: "+POTIONS[e.brew].name);}


}
function chooseEvent(s,i){if(!canChoose(s,i))return false;const event=eventData(s),choice=event.choices[i],changes=[],before=receiptSnapshot(s);applyEffects(s,choice.effects,changes);if(!changes.length){const id=rareCard(s,"uncommon");if(id){addCard(s,id);changes.push("Nothing to alter; the room leaves "+CARDS[id].name+".");}}if(s.phase==="event")advance(s,"events");s.history.push(event.name+" — "+choice.name+(changes.length?": "+changes.join(" · "):""));s.eventResult=receipt(s,before,event.name,choice.name,changes);return leave(s);}
function validSave(s){return !!(s&&[VERSION,"0.13.0","0.12.0","0.11.0","0.10.0","0.9.0","0.8.0","0.7.0","0.6.1","0.6.0","0.5.0","0.4.0","0.3.1","0.3.0","0.2.1","0.2.0","0.1.0"].includes(s.version)&&HEROES.some(h=>h.id===s.heroId)&&Array.isArray(s.deck)&&s.deck.every(c=>CARDS[c.id])&&Array.isArray(s.map)&&Array.isArray(s.path)&&["map","battle","reward","regent","camp","shop","cache","event","loom","victory","defeat"].includes(s.phase)&&Number.isFinite(s.hp)&&s.hp>=0);}
function migrateSave(s){
 if(!validSave(s))return null;
 if(!Array.isArray(s.allies))s.allies=[];
 if(![VERSION,"0.13.0","0.12.0","0.11.0","0.10.0","0.9.0","0.8.0","0.7.0","0.6.1","0.6.0","0.5.0","0.4.0","0.3.1","0.3.0"].includes(s.version)){
  for(let i=0;i<s.map.length;i++)for(const n of s.map[i]){n.x=s.map[i].length===1?50:9+(n.col/(s.map[i].length-1))*82;n.y=0;n.next=(s.map[i+1]||[]).filter(m=>m.type==="boss"||Math.abs(n.col-m.col)<=1).map(m=>m.id);}
  s.quests=s.allies.length?[]:makeQuests(s);s.boons=[];s.eventHistory=[];s.explored=[];
  if(s.battle){Object.assign(s.battle,{fx:[],roundCards:0,roundGuard:0,roundDamage:0,lostHP:0});}
 }
 // Cancel queued legacy event pacts; do not rewrite already resolved combat HP or hand.
 delete s.omens;
 if(s.battle)for(const key of ["omenNames","omenStartEnergy","omenStartDraw","omenRoundDraw","omenRoundEnergy","omenTemporary"])delete s.battle[key];
 s.potions=Array.from({length:POTION_SLOTS},(_,i)=>POTIONS[s.potions?.[i]]?s.potions[i]:null);
 s.potionRng??=seedValue("alchemy:"+s.seed);s.demonRng??=riftSeed(s.seed);s.demonVictories??=0;
 if(s.reward?.potion&&!POTIONS[s.reward.potion.id])s.reward.potion=null;
 s.pendingAllies??=[];s.fallenAllies??=[];s.act??=0;s.regentsDefeated??=[];s.actRewards??=[];s.encounterBags??={};s.lastEncounter??={};
 for(const q of s.quests||[]){const d=questDef(q);if(d)q.steps??=d.steps.map((step,i)=>q.done?step.target:i===0?Math.min(step.target,q.progress||0):0);}
 if(s.battle){for(const u of [s.battle,...s.battle.enemies,...s.allies])for(const k of ["mark","vulnerable","chill","aegis","thorns","regen"])u[k]??=0;}
 // Convert in-progress combat power, not by adding two formerly exclusive values.
 for(const unit of [s.battle,...s.allies].filter(Boolean)){
  if(Object.hasOwn(unit,"focus")){unit.might=Math.max(unit.might||0,unit.focus||0);delete unit.focus;}
 }
 // Migrate old saved attack plans without recreating opponents or changing their HP.
 if(s.battle){
  delete s.battle.drawDebt;
  const rank=s.room?.type,scale=1+Math.floor(s.floor/4)+(s.act||0)+(["elite","boss"].includes(rank)?2:0);
  for(const enemy of s.battle.enemies){
   for(const key of ["pattern","frenzy"])if(Array.isArray(enemy[key])){
    enemy[key]=enemy[key].map(([kind,power])=>kind==="hex"?["attack",power+4+scale-Math.floor(scale/3)]:["veil","vex"].includes(kind)?["brand",power*2+2]:[kind,power]);
   }
  }
  for(const action of s.battle.fx||[])if(action.kind==="spell")action.kind="strike";
 }
 if(s.phase==="shop"&&!Array.isArray(s.shopRelics))s.shopRelics=shopRelicStock(s);
 if(s.phase==="reward"&&s.room?.type==="elite")secureEliteRelic(s);
 retireFallen(s);
 s.version=VERSION;return s;
}
return {VERSION,FLOORS,LANES,DEMON,DEMON_CHANCE,POTIONS,POTION_SLOTS,POTION_CHANCES,potionChance,potionTargets,usePotion,discardPotion,claimPotion,energyCapacity,CARDS,HEROES,ALLIES,ENEMIES,ELITES,ALL_ENEMIES,ACTS,actData,REGENT_REWARDS,TYPES,RELICS,QUESTS,QUEST_PROGRESS:questProgress,EVENTS,LOOM,LOOMS,createRun,enableRelicRush,seedValue,makeParty,hero,available,canEnter,enter,cardData,describe,play,selectTarget,intent,enraged,attackPower,intentTarget,allyIntent,displayName,targetKind,legalTargets,endTurn,reward,chooseRegent,rest,revivableAllies,revive,upgrade,purge,attune,buy,buyRelic,relicPrice,claim,exitShop,eventData,canChoose,chooseEvent,questDef,validSave,migrateSave};
});
