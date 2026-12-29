(()=>{
"use strict";
const S=window.DuskSound||{play(){},enabled(){return false},setEnabled(){}},D=Duskbound, $=id=>document.getElementById(id), app=$("app");
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const button=(text,cls,fn)=>{const n=el("button",cls,text);n.type="button";n.onclick=fn;return n};
let selected=0,run=null,view="select",upgradeMode=false,flashTimer=null,animating=false,mapObserver=null,drag=null,suppressClickUntil=0,seedDraft="",relicRushDraft=false;
const saved=()=>{try{const s=JSON.parse(localStorage.getItem("duskbound-run"));return D.migrateSave(s)}catch(_){return null}};
const save=()=>{try{if(run)localStorage.setItem("duskbound-run",JSON.stringify(run));}catch(_){}};
const art=(index,cls="")=>{let n=el("div","art "+cls);n.style.setProperty("--ax",((index%4)*100/3)+"%");n.style.setProperty("--ay",(Math.floor(index/4)*100/3)+"%");n.dataset.art=index;if(window.DUSK_ART?.tiles?.[index]){n.style.backgroundImage="url("+window.DUSK_ART.tiles[index]+")";n.style.backgroundSize="cover";n.style.backgroundPosition="center"}return n};
if(window.DUSK_ART?.atlas)document.documentElement.style.setProperty("--atlas","url("+window.DUSK_ART.atlas+")");
if(window.DUSK_ART?.scene)document.documentElement.style.setProperty("--scene","url("+window.DUSK_ART.scene+")");
const cardArt=(id,fallback,cls="")=>{const n=art(fallback,cls);const uri=window.DUSK_CARD_ART?.[id]||window.DUSK_CARD_ART?.[D.CARDS[id]?.artRef];if(uri){n.style.backgroundImage="url("+uri+")";n.style.backgroundSize="cover";n.style.backgroundPosition="center"}return n};
const sprite=(index,cls="")=>{const src=window.DUSK_SPRITES?.[index];const n=src?el("img","combat-sprite "+cls):art(index,"combat-sprite "+cls);if(src){n.src=src;n.alt="";n.draggable=false;}return n};
const relicColors={common:"#b5c2b9",uncommon:"#8cd1c3",rare:"#c5b1ff",legendary:"#f1cb7f"};
const relicTier=r=>r?.regent?"legendary":r?.rarity||"common";
const relicArt=(id,cls="")=>{
 const r=D.RELICS.find(x=>x.id===id),original=window.DUSK_RELIC_ART?.[id],hash=[...id].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,2166136261);
 const category=r?.kind||"",groups=[[/maxhp|health/i,[0,16]],[/heal|regen|renewal|rest/i,[1,19,21]],[/might|damage|strike|attack/i,[2,17,18]],[/guard|block/i,[3,22,18]],[/aegis/i,[4,16]],[/thorn/i,[5,17]],[/energy|turn|round/i,[6,14,23]],[/draw|card/i,[7,13,23]],[/poison|venom/i,[8,19]],[/burn|scorch/i,[9,14]],[/chill|frail|weak/i,[10,18]],[/mark|expos|vulner/i,[11,23]],[/gold|coin|shop/i,[12,20,13]],[/potion/i,[14,1]],[/companion|ally|party/i,[15,21,19]]];
 const tiles=groups.find(([pattern])=>pattern.test(category))?.[1],tile=tiles?tiles[hash%tiles.length]:hash%24,src=original||window.DUSK_EXPANSION_RELIC_ART?.[tile];
 if(!src){const n=el("span","relic-art relic-glyph "+cls,r?.icon||"◇");n.style.color=relicColors[relicTier(r)];return n}
 const n=el("img","relic-art "+cls);n.src=src;n.alt="";n.draggable=false;
 if(!original)n.style.setProperty("--relic-hue",(hash%9-4)*9+"deg"),n.classList.add("expansion-relic-art");return n;
};
function notify(text){const n=$("toast");n.textContent=text;n.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>n.hidden=true,2300);}
function renderTopbar(){
 const active=!!run&&view!=="select";
 ["nav-journey","nav-deck","nav-journal","nav-quests"].forEach(id=>$(id).hidden=!active);
 const stats=$("run-stats");stats.replaceChildren();
 if(active){for(const [icon,label,value] of [["♥","Vitality",run.hp+"/"+run.maxHp],["◈","Embers",run.gold],["♛","Act",(run.act+1)+"/5"],["⌁","Chamber",Math.min(run.floor+1,run.map.length)+"/"+run.map.length]]){const n=el("div","stat stat-"+label.toLowerCase());n.append(el("span","stat-icon",icon),el("span","stat-label",label),el("strong","",String(value)));stats.append(n);}}
}
const romans=["I","II","III","IV","V"];
function actTrail(){
 const t=el("div","act-trail");t.setAttribute("aria-label","Campaign progress");
 D.ACTS.forEach((act,i)=>{const done=run.regentsDefeated?.includes(act.regent.id),n=el("span","act-pip"+(done?" conquered":i===run.act?" current":""),done?"✓":romans[i]);n.title=act.name+" · "+act.regent.name+(done?" defeated":i===run.act?" · Current act":"");n.style.setProperty("--act-color",act.color);t.append(n);});return t;
}
const relicRailState=new WeakMap();
function relicState(){
 let state=relicRailState.get(run);if(!state){state={ids:new Set(run.relics),offset:0,fresh:new Map()};relicRailState.set(run,state);}
 for(const id of run.relics)if(!state.ids.has(id)){state.ids.add(id);state.fresh.set(id,performance.now()+5000);}
 for(const [id,expires] of state.fresh)if(expires<performance.now())state.fresh.delete(id);
 return state;
}
const relicTierLabel=r=>{const tier=relicTier(r);return tier.charAt(0).toUpperCase()+tier.slice(1);};
function showRelicDetail(id){
 if(animating)return;hideTip();const r=D.RELICS.find(x=>x.id===id);if(!r)return;
 const wrap=el("div","relic-inspect "+relicTier(r)),owned=run.relics.includes(id);
 wrap.append(relicArt(id,"relic-inspect-art"),el("span","relic-tier-tag",relicTierLabel(r)+(owned?" · Collected":" · Not yet collected")),el("h3","",r.name),el("p","",r.text));
 wrap.append(button("Browse relics","ghost relic-back",showRelics));
 openModal(r.name,wrap);
}
function showRelics(){
 if(animating)return;hideTip();
 let mode="collected",rarity="all",query="",current=0;
 const wrap=el("div","relic-browser"),tools=el("div","relic-browser-tools"),scope=el("div","relic-scopes"),search=el("input","relic-search"),tiers=el("select","relic-rarity-filter"),results=el("div","relic-browser-results");
 const collected=button("Collected · "+run.relics.length,"ghost relic-collection-toggle",()=>{mode="collected";current=0;draw()}),almanac=button("Almanac · "+D.RELICS.length,"ghost relic-almanac-toggle",()=>{mode="all";current=0;draw()});
 scope.append(collected,almanac);search.type="search";search.placeholder="Search name or effect";search.setAttribute("aria-label","Search relics");search.addEventListener("input",()=>{query=search.value.trim().toLowerCase();current=0;draw()});
 tiers.setAttribute("aria-label","Filter relic rarity");for(const [id,label] of [["all","All rarities"],["common","Common"],["uncommon","Uncommon"],["rare","Rare"],["legendary","Legendary"]]){const opt=el("option","",label);opt.value=id;tiers.append(opt);}tiers.addEventListener("change",()=>{rarity=tiers.value;current=0;draw()});
 tools.append(scope,search,tiers);wrap.append(tools,results);
 function draw(){
  collected.setAttribute("aria-pressed",String(mode==="collected"));almanac.setAttribute("aria-pressed",String(mode==="all"));
  const owned=new Set(run.relics),source=mode==="collected"?run.relics.map(id=>D.RELICS.find(r=>r.id===id)).filter(Boolean):D.RELICS;
  const items=source.filter(r=>(rarity==="all"||relicTier(r)===rarity)&&(!query||(r.name+" "+r.text).toLowerCase().includes(query)));
  const size=pageSize(),pages=Math.max(1,Math.ceil(items.length/size));current=Math.min(current,pages-1);const grid=el("div","relic-library");
  for(const r of items.slice(current*size,(current+1)*size)){
   const tile=button("","relic-detail "+relicTier(r),()=>showRelicDetail(r.id));tile.dataset.relic=r.id;tile.setAttribute("aria-label",r.name+" — "+r.text+(owned.has(r.id)?" · Collected":" · Not collected"));
   tile.append(relicArt(r.id,"relic-detail-art"),el("span","relic-tier-tag",relicTierLabel(r)+(mode==="all"&&owned.has(r.id)?" · ✓":"")),el("h3","",r.name),el("p","",r.text));grid.append(tile);
  }
  if(!items.length)grid.append(el("p","muted relic-empty",mode==="collected"&&!run.relics.length?"No relics collected yet.":"No relics match these filters."));
  results.replaceChildren(grid);
  if(pages>1){const pager=el("div","pagination"),prev=button("‹","ghost",()=>{current--;draw()}),next=button("›","ghost",()=>{current++;draw()});prev.disabled=current===0;next.disabled=current===pages-1;pager.append(prev,el("span","",String(current+1)+" / "+pages+" · "+items.length+" relics"),next);results.append(pager);}
 }
 draw();openModal("Relics · "+run.relics.length,wrap);
}
function relicRail(){
 const state=relicState(),rail=el("div","relic-rail"),open=button("◇ "+run.relics.length,"relic-open",showRelics);open.title="View all collected relics";open.setAttribute("aria-label","View all "+run.relics.length+" relics");
 const track=el("div","relic-track"),list=el("div","relic-rail-items");list.tabIndex=0;list.setAttribute("aria-label","Collected relics; scroll to see more");
 const prev=button("‹","relic-nav relic-prev",()=>list.scrollBy({left:-Math.max(90,list.clientWidth*.75),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})),next=button("›","relic-nav relic-next",()=>list.scrollBy({left:Math.max(90,list.clientWidth*.75),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
 prev.setAttribute("aria-label","Scroll relics left");next.setAttribute("aria-label","Scroll relics right");
 for(const id of run.relics){const r=D.RELICS.find(x=>x.id===id);if(!r)continue;const n=button("","rail-relic "+relicTier(r),()=>showRelicDetail(id));n.dataset.tip=r.name+" · "+relicTierLabel(r)+"\n"+r.text;n.setAttribute("aria-label",n.dataset.tip);n.dataset.relic=id;n.append(relicArt(id,"rail-relic-art"));
  if(state.fresh.has(id)){n.classList.add("relic-fresh");n.dataset.tip+="\nNewly acquired";setTimeout(()=>n.classList.remove("relic-fresh"),Math.max(0,state.fresh.get(id)-performance.now()));}
  list.append(n);
 }
 const syncNav=()=>{const overflow=list.scrollWidth>list.clientWidth+2;track.classList.toggle("overflowing",overflow);prev.disabled=list.scrollLeft<2;next.disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-2;};
 list.addEventListener("scroll",()=>{state.offset=list.scrollLeft;syncNav();},{passive:true});
 list.addEventListener("wheel",e=>{if(list.scrollWidth>list.clientWidth+2&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();list.scrollLeft+=e.deltaY;}},{passive:false});
 list.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();list.scrollLeft+=e.key==="ArrowLeft"?-80:80;}});
 track.append(list,prev,next);rail.append(open,track);
 requestAnimationFrame(()=>{if(!rail.isConnected)return;list.scrollLeft=state.offset;syncNav();});
 track._syncNav=syncNav;
 return rail;
}
window.addEventListener("resize",()=>document.querySelectorAll(".relic-track").forEach(track=>track._syncNav?.()));
function potionArt(id,cls=""){
 const img=el("img","potion-art "+cls);const uri=window.DUSK_POTION_ART?.[id];
 if(uri){img.src=uri;img.alt="";img.draggable=false;return img;}
 const symbol=el("span","potion-fallback "+cls,"⚗");symbol.style.color=D.POTIONS[id]?.color||"#d6b989";return symbol;
}
function potionBelt(){
 const belt=el("div","potion-belt");belt.setAttribute("aria-label","Potion belt");belt.append(el("span","belt-label","ALCHEMY"));
 for(let i=0;i<D.POTION_SLOTS;i++){
  const id=run.potions[i],p=D.POTIONS[id],slot=button("","potion-slot"+(p?" filled":" empty"),()=>openPotion(i));
  slot.dataset.slot=i;slot.disabled=!p;slot.dataset.tip=p?p.name+" — "+p.text:"Empty potion slot";slot.setAttribute("aria-label",p?p.name+" · potion slot "+(i+1):"Empty potion slot "+(i+1));
  if(p){slot.style.setProperty("--potion-color",p.color);slot.append(potionArt(id));}else slot.append(potionArt("crimson","empty-vial"));
  belt.append(slot);
 }
 if(run.phase==="battle"&&D.potionChance(run)>0){const odds=el("span","potion-odds",Math.round(D.potionChance(run)*100)+"%");odds.dataset.tip="Chance to discover a potion after winning this encounter.";belt.append(odds);}
 return belt;
}
function openPotion(slot){
 if(animating||!run)return;
 const id=run.potions[slot],p=D.POTIONS[id];if(!p)return;
 const content=el("div","potion-dialog"),head=el("div","potion-dialog-head");
 head.append(potionArt(id,"potion-large"),el("p","",p.text));content.append(head);
 if(run.phase==="battle"){
  const choices=el("div","potion-targets");
  for(const uid of D.potionTargets(run,slot)){
   const title=uid==="all"?"Throw at all foes":uid==="hero"?"Use on "+D.hero(run).name:"Use on "+D.displayName(run,uid);
   const target=button(title,"primary potion-target",()=>{if(animating)return;$("modal").close();activatePotion(slot,uid)});
   choices.append(target);
  }content.append(choices);
 }else content.append(el("p","muted","Potions can be used during combat."));
 const discard=button("Discard potion","ghost discard-potion",()=>{
  const confirm=el("div","potion-confirm");confirm.append(el("p","","Discard "+p.name+" permanently?"),button("Discard","primary",()=>{if(D.discardPotion(run,slot)){$("modal").close();update();}}),button("Keep potion","ghost",()=>openPotion(slot)));openModal("Discard potion?",confirm);
 });content.append(discard);openModal(p.name,content);
}
async function activatePotion(slot,uid){
 if(animating||!D.usePotion(run,slot,uid))return;
 animating=true;clearDrag();save();S.play("card");document.body.classList.add("resolving");syncBattleHand();await resolveFx(run.battle.fx||[],150);document.body.classList.remove("resolving");finishAction();
}
function potionSpoil(){
 const drop=run.reward?.potion,box=el("div","potion-spoil");
 if(!drop){const chance=Math.round(D.potionChance(run)*100);box.append(el("span","potion-spoil-empty","⚗"),el("span","","No potion found · "+chance+"% drop chance"));return box;}
 const p=D.POTIONS[drop.id];
 box.style.setProperty("--potion-color",p.color);box.append(potionArt(drop.id,"spoil-art"));
 const text=el("div","spoil-text");text.append(el("strong","",p.name),el("small","",drop.claimed?"Added to your belt · "+p.text:"Belt full — replace a potion or leave it behind."));box.append(text);
 if(!drop.claimed){
  const swaps=el("div","potion-swaps");for(let i=0;i<D.POTION_SLOTS;i++){
   const old=run.potions[i],btn=button("","potion-swap",()=>{if(D.claimPotion(run,i)){S.play("reward");update();}});
   btn.dataset.tip=old?"Replace "+D.POTIONS[old].name:"Store in empty slot";btn.setAttribute("aria-label",btn.dataset.tip);btn.append(old?potionArt(old):el("span","","＋"));swaps.append(btn);
  }box.append(swaps);
 }
 return box;
}
function update(){
 const boons=run?.boons?.splice(0)||[];save();render();
 if(boons.length){S.play("recruit");notify(boons.join(" & ")+" joined your party!");}
}
// Transactions are already committed and saved. Receipts acknowledge the exact outcome.
function revealEventItem(){
 const result=run?.eventResult,item=result?.items?.[0];if(!result||view!=="run"||$("modal").open)return;
 const wrap=el("div","event-reveal"),dismiss=()=>{$("modal").close()};
 wrap.append(el("p","reveal-event-name",result.name+" · "+result.choice));
 if(item?.kind==="card"){
  const card=renderCard(item.card,dismiss,true);card.classList.add("reveal-card");card.setAttribute("aria-label","Acquired "+D.cardData(item.card).name+" — click to dismiss");wrap.append(card);
 }else if(item?.kind==="relic"){
  const r=D.RELICS.find(x=>x.id===item.id),n=button("","reveal-relic",dismiss);n.setAttribute("aria-label","Acquired "+r.name+" — click to dismiss");n.append(relicArt(r.id,"relic-reveal-art"),el("h3","",r.name),el("p","",r.text));wrap.append(n);
 }else if(result.modified?.length===1){
  const m=result.modified[0],card=renderCard(m.card,dismiss,true);card.classList.add("reveal-card");card.setAttribute("aria-label",m.change+" "+D.cardData(m.card).name+" — click to dismiss");wrap.append(card);
 }
 const receipt=el("div","event-receipt");receipt.setAttribute("aria-label","What changed");
 if(result.details?.length){
  for(const d of result.details){const row=el("div","receipt-row"),copy=el("div","receipt-values");copy.append(el("span","receipt-before",d.before),el("span","receipt-arrow","→"),el("strong","receipt-after",d.after));row.append(el("span","receipt-label",d.label),copy);if(d.description)row.append(el("p","receipt-description",d.description));receipt.append(row);}
  for(const c of result.changes||[])if(/^Fortune |^Nothing to alter/.test(c))receipt.append(el("p","receipt-note",c));
 }else for(const c of result.changes||[])receipt.append(el("p","receipt-note",c));
 if(!receipt.childElementCount)receipt.append(el("p","receipt-note","No remaining changes."));
 wrap.append(receipt,button((result.items?.length||0)>1?"Continue · "+(result.items.length-1)+" more":"Continue","primary reveal-dismiss",dismiss));
 $("modal").dataset.eventReveal="true";openModal(item?.kind==="card"?"Card acquired":item?.kind==="relic"?"Relic acquired":"Choice resolved",wrap);
}
$("modal").addEventListener("close",()=>{
 if($("modal").dataset.eventReveal!=="true")return;delete $("modal").dataset.eventReveal;
 const result=run?.eventResult;if(!result)return;
 if(result.items?.length)result.items.shift();if(result.items?.length){save();revealEventItem();}else{run.eventResult=null;save();}
});
function openModal(title,content){$("modal-title").textContent=title;$("modal-body").replaceChildren(content);if(!$("modal").open)$("modal").showModal();}
$("close").onclick=()=>$("modal").close();
$("settings").onclick=()=>{
 const body=el("div","help");
 for(const [title,desc] of [["Answer the contracts","Complete both objectives of either difficult randomized contract. Companions join at the next battle and keep their health between encounters. If they fall, choose Rekindle at a Sanctum to restore one companion at half health instead of resting."],["Explore the citadel","Ascend five distinct maps. Defeat each Regent, claim a legendary reward, and proceed to the next act."],["Drag to play","Drag a card onto a glowing target. Attacks target enemies; healing and buffs target your party. Cards never play on click or keyboard input."],["Demonic rifts","Every non-Regent chamber has a 3% chance to be replaced by Vharak, a super elite. Win to recover 18% maximum HP, receive 120+ embers, a rare relic if available, a potion and a choice of upgraded rare cards."],["Alchemy","Three potion slots. Find potions after 35% of normal fights, 65% of elite fights, and every super elite or non-final Regent. Click a potion to use or discard it; potions cost no Aether."],["Survive","Guard absorbs ordinary damage until your next turn. Venom and Scorch tick at the enemy turn; Frailty reduces attack damage. Might boosts every attack, whether from your hero or companion. Guard and Aegis protect against all direct enemy attacks."],["Keyboard","Space ends the turn when no button is focused. Escape closes dialogs."]]){const box=el("section");box.append(el("h3","",title),el("p","",desc));body.append(box);}
 const audio=el("section","audio-settings"),volume=el("input");volume.type="range";volume.min="0";volume.max="100";volume.value=Math.round((S.getVolume?.()??.25)*100);volume.setAttribute("aria-label","Sound volume");const label=el("label","","Sound volume");label.append(volume);volume.addEventListener("input",()=>S.volume?.(Number(volume.value)/100));audio.append(label);body.append(audio);openModal("Field guide",body);
};
$("home").onclick=e=>{e.preventDefault();if(animating)return;view="select";render()};
$("nav-journey").onclick=()=>{if(animating)return;view="run";render()};
$("nav-deck").onclick=()=>{if(!animating)showDeck()};
$("nav-journal").onclick=()=>{if(animating)return;const entries=[...run.history.map(x=>x),...run.relics.map(id=>{const r=D.RELICS.find(x=>x.id===id);return "◇ "+r.name+" — "+r.text;})];pagedList("Expedition journal",entries,8,line=>el("p","",line),"journal");};
$("nav-quests").onclick=()=>{if(!animating&&run)openModal("Companion contracts",questPanel(true))};
function soundButton(){const b=$("sound-toggle");b.textContent=S.enabled()?"♪":"⊘";b.setAttribute("aria-label",S.enabled()?"Mute sound effects":"Unmute sound effects");b.setAttribute("aria-pressed",String(S.enabled()));}
$("sound-toggle").onclick=()=>{S.setEnabled(!S.enabled());soundButton()};soundButton();
function pageSize(){return innerWidth<560?6:innerHeight<680?6:8;}
function pagedList(title,items,size,build,cls="card-grid"){
 let current=0;const section=el("div","paged-modal");
 function draw(){section.replaceChildren();const grid=el("div",cls);if(!items.length)grid.append(el("p","","Nothing here yet."));for(const item of items.slice(current*size,(current+1)*size))grid.append(build(item));section.append(grid);
 if(items.length>size){const pager=el("div","pagination"),prev=button("‹","ghost",()=>{current--;draw()}),next=button("›","ghost",()=>{current++;draw()});prev.disabled=current===0;next.disabled=(current+1)*size>=items.length;pager.append(prev,el("span","",String(current+1)+" / "+Math.ceil(items.length/size)),next);section.append(pager);}}
 draw();openModal(title,section);
}
function showDeck(){pagedList("Your deck · "+run.deck.length,run.deck,pageSize(),c=>renderCard(c,null,true))}
function renderSelect(){
 app.className="selection";
 const h=D.HEROES[selected], page=el("section","selection-page");
 const heading=el("div","selection-heading");heading.append(el("h1","","Choose your champion"),el("p","","Defeat five Regents to reclaim the world."));page.append(heading);
 const board=el("div","selection-body"),stage=el("div","champion-stage");stage.style.setProperty("--hero",h.color);
 const big=art(h.art,"champion-portrait");stage.append(big);const plaque=el("div","champion-plaque");plaque.append(el("span","eyebrow",h.tag.toUpperCase()),el("h2","",h.name),el("div","champion-title",h.title));stage.append(plaque);
 const right=el("div","champion-control");const tabs=el("div","roster");
 D.HEROES.forEach((v,i)=>{const b=button("","hero-tile"+(i===selected?" chosen":""),()=>{selected=i;render()});b.style.setProperty("--hero",v.color);b.setAttribute("aria-label",v.name+" — "+v.title);b.setAttribute("aria-pressed",i===selected);b.append(art(v.art,"roster-art"),el("strong","",v.name),el("small","",v.tag));tabs.append(b);});right.append(tabs);
 const detail=el("div","champion-detail");detail.style.setProperty("--hero",h.color);const dl=el("div","trait-row");
 const health=el("div","trait");health.append(el("span","","♥ VITALITY"),el("strong","",String(h.hp)));const deck=el("div","trait");deck.append(el("span","","▥ STARTER DECK"),el("strong","",String(h.deck.length+3)));dl.append(health,deck);
 detail.append(dl,el("p","passive",h.passive));
 const previews=el("div","signature-cards");for(const id of [...new Set(h.deck)].slice(-3)){const c=D.CARDS[id],n=el("div","signature-card");n.append(cardArt(id,c.art),el("span","",c.name));previews.append(n);}detail.append(previews);
 const seedBox=el("div","seed-panel"),seedLabel=el("label","","WORLD SEED");seedLabel.htmlFor="seed-input";const seed=el("input","seed-input");seed.id="seed-input";seed.placeholder="Random world";seed.maxLength=32;seed.value=seedDraft;seed.setAttribute("aria-label","World seed");seed.addEventListener("input",()=>seedDraft=seed.value);const random=button("⟳","ghost seed-random",()=>{seedDraft=String(crypto.getRandomValues(new Uint32Array(1))[0]);seed.value=seedDraft;S.play("select")});random.title="Generate new seed";seedBox.append(seedLabel,seed,random);detail.append(seedBox);
 const pledge=el("label","solo-pledge relic-rush-option"),rush=el("input");rush.type="checkbox";rush.id="relic-rush";rush.checked=relicRushDraft;rush.setAttribute("aria-label","Relic Rush");rush.addEventListener("change",()=>{relicRushDraft=rush.checked;S.play("select")});pledge.append(rush,el("strong","","Relic Rush"),el("small","","Starter relic · 35% chamber drops"));pledge.title="Optional mode: begin with one new relic. Normal chambers have a 35% relic drop chance instead of 12%.";detail.append(pledge);
 const start=button("BEGIN EXPEDITION  ↗","primary start",()=>{const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat"){const b=el("div","confirm");b.append(el("p","","A saved expedition exists. Starting over replaces it."),button("Start a new expedition","primary",()=>{$("modal").addEventListener("close",()=>begin(h.id),{once:true});$("modal").close()}));openModal("Begin anew?",b);}else begin(h.id)});detail.append(start);
 const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat")detail.append(button("Continue saved expedition · "+D.hero(old).name,"ghost continue",()=>{run=old;view="run";render()}));right.append(detail);board.append(stage,right);page.append(board);app.append(page);
}
function begin(id){
 run=D.createRun(id,seedDraft.trim()||crypto.getRandomValues(new Uint32Array(1))[0],crypto.getRandomValues(new Uint32Array(1))[0]);relicState();
 if(relicRushDraft&&D.enableRelicRush){D.enableRelicRush(run);const granted=run.relics.at(-1),r=D.RELICS.find(x=>x.id===granted);if(r)run.eventResult={name:"Relic Rush",choice:"Expedition blessing",items:[{kind:"relic",id:granted}],details:[{label:"Relic acquired",before:"—",after:r.name}],changes:[]};}
 S.play("room");view="run";upgradeMode=false;update()
}
function heading(kicker,title,sub){const x=el("div","screen-heading");x.append(el("span","eyebrow",kicker),el("h1","",title),el("p","",sub));return x;}
function questPanel(modal=false){
 const wrap=el("div","quest-panel"+(modal?" quest-modal":""));if(!modal)wrap.append(el("h3","","Companion contracts"));
 if(!run?.quests?.length){wrap.append(el("p","muted","Your existing companions are bound to this expedition."));return wrap;}
 for(const q of run.quests){const d=D.questDef(q),a=D.ALLIES.find(x=>x.id===d?.ally);if(!d||!a)continue;const n=el("div","quest-card"+(q.done?" complete":""));n.style.setProperty("--quest-color",a.color);
  const title=el("div","quest-copy");title.append(el("strong","",d.name));const award=el("div","quest-award"),fallen=run.fallenAllies?.includes(a.id),pending=run.pendingAllies?.includes(a.id);award.append(sprite(a.art,"quest-sprite"),el("span","",fallen?"† "+a.name+" · Fallen":pending?a.name+" · Next battle":q.done?"✓ "+a.name:a.name));if(fallen)n.classList.add("fallen-contract");if(pending)n.classList.add("pending-contract");
  const tasks=el("div","quest-objectives");for(const step of D.QUEST_PROGRESS(q)){const line=el("div","quest-objective"+(step.progress>=step.target?" completed":""));line.append(el("small","",step.label));const progress=el("div","quest-progress");progress.append(meter(step.progress,step.target,"quest-meter"),el("span","",step.progress+" / "+step.target));line.append(progress);tasks.append(line);}n.append(title,award,tasks);wrap.append(n);
 }
 return wrap;
}
function renderMap(){
 app.className="map-screen ascent-screen";
 const top=el("div","map-header"),left=el("div");left.className="realm-heading";left.append(el("h1","",D.actData(run).name),actTrail());left.title="World seed "+run.seed;
 const legend=el("div","map-legend");for(const [type,t] of Object.entries(D.TYPES).filter(([type])=>type!=="demon")){const n=el("span","legend-token "+type);n.title=t.name;n.append(el("b","",t.icon),el("span","",t.name));legend.append(n)}top.append(left,legend);app.append(top);
 const layout=el("div","ascent-layout"),frame=el("section","map-scroll-frame"),nav=el("div","map-navigator"),scroll=el("div","map-scroll"),map=el("div","route-board ascent-map"),lines=el("canvas","route-lines");
 scroll.tabIndex=0;scroll.setAttribute("role","region");scroll.setAttribute("aria-label","Scrollable expedition map");
 map.style.setProperty("--floor-count",run.map.length);lines.setAttribute("aria-hidden","true");map.append(lines);scroll.append(map);
 let follow=true;
 const focusFloor=(row,smooth=false)=>{const label=map.querySelector('[data-floor="'+row+'"]');if(!label)return;const y=label.offsetTop-scroll.clientHeight*.65;scroll.scrollTo({top:Math.max(0,Math.min(y,scroll.scrollHeight-scroll.clientHeight)),behavior:smooth&&!matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"auto"})};
 const now=button("◎  Current chamber","map-nav-btn",()=>{follow=true;focusFloor(run.floor,true)}),summit=button("♛  Regent","map-nav-btn",()=>{follow=false;scroll.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})});
 now.title="Return to your current chamber";summit.title="View "+D.actData(run).regent.name;nav.append(now,summit);frame.append(nav,scroll);
 for(const key of ["wheel","touchstart","pointerdown","keydown"])scroll.addEventListener(key,()=>{follow=false},{passive:true});
 const available=new Set(D.available(run).map(n=>n.id)),nodes=run.map.flat(),lookup=new Map(nodes.map(n=>[n.id,n]));
 for(const row of run.map){
   const label=el("div","ascent-number",String(row[0].row+1).padStart(2,"0"));label.dataset.floor=String(row[0].row);label.style.setProperty("--level",run.map.length-1-row[0].row);map.append(label);
   for(const node of row){const p=run.path.includes(node.id),kind=p&&node.demon?"demon":node.type,t=D.TYPES[kind],valid=available.has(node.id);const b=button("","route-node "+kind+(p?" visited":"")+(valid?" reachable":""),()=>{if(D.enter(run,node.id)){S.play(run.room?.type==="demon"?"demon":node.type==="loom"?"loom":node.type==="event"?"event":"room");upgradeMode=false;update();if(run.room?.type==="demon")riftArrival()}});
    b.disabled=!valid;b.dataset.node=node.id;b.style.left=(10+(node.x??50)*.8)+"%";b.style.setProperty("--level",run.map.length-1-node.row-(node.y||0));b.title=node.type==="boss"?D.actData(run).regent.name:t.name;b.setAttribute("aria-label","Chamber "+(node.row+1)+", "+t.name+(p?", visited":""));b.append(el("span","route-glyph",t.icon));if(p)b.append(el("span","check","✓"));map.append(b);
   }
 }
 const enter=el("div","ascent-gate","↑");enter.title="Ascend";map.append(enter);layout.append(frame,questPanel());app.append(layout);
 const bar=el("div","map-footer");const roster=el("div","map-roster");for(const a of run.allies){const def=D.ALLIES.find(x=>x.id===a.id);const n=el("span","map-ally");n.append(sprite(def.art,"mini-sprite"),el("span","",a.hp+"/"+a.maxHp));n.title=def.name;roster.append(n)}
 bar.append(roster,potionBelt(),relicRail());app.append(bar);
 const drawRoutes=()=>{if(!lines.isConnected)return;const rect=map.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);lines.width=Math.round(rect.width*dpr);lines.height=Math.round(rect.height*dpr);const ctx=lines.getContext("2d");ctx.scale(dpr,dpr);const anchor=node=>{const a=map.querySelector('[data-node="'+node.id+'"]').getBoundingClientRect();return [a.left-rect.left+a.width/2,a.top-rect.top+a.height/2]};
   for(const a of nodes)for(const id of a.next||[]){const b=lookup.get(id);if(!b)continue;const [x,y]=anchor(a),[u,v]=anchor(b),walked=run.path.includes(a.id)&&run.path.includes(b.id),active=run.path.includes(a.id)&&available.has(b.id);
    ctx.beginPath();ctx.moveTo(x,y);const middle=(y+v)/2;ctx.bezierCurveTo(x,middle,u,middle,u,v);ctx.lineCap="round";ctx.lineJoin="round";
    ctx.strokeStyle="#091318b0";ctx.lineWidth=active||walked?6:5;ctx.stroke();
    ctx.strokeStyle=active?"#ffe09b":walked?"#8fe0bc":"#a0bdb8c9";ctx.lineWidth=active||walked?3.5:2.5;ctx.shadowColor=active?"#ffcf70":"transparent";ctx.shadowBlur=active?7:0;ctx.stroke();ctx.shadowBlur=0;}
 };
 requestAnimationFrame(()=>{drawRoutes();focusFloor(run.floor)});if(typeof ResizeObserver!=="undefined"){mapObserver=new ResizeObserver(()=>{drawRoutes();if(follow)focusFloor(run.floor)});mapObserver.observe(map);mapObserver.observe(scroll);}
}
function meter(value,max,cls=""){const p=el("progress",cls);p.value=value;p.max=max;return p;}
const effectInfo={damage:["⚔","Damage"],block:["⛨","Guard"],heal:["♥","Heal"],poison:["☠","Venom"],burn:["♨","Scorch"],weak:["▼","Frailty"],draw:["▥","Draw"],energy:["ϟ","Aether"],might:["✦","Might"],self:["−♥","Self hit"],vulnerable:["◈","Exposed"],mark:["◎","Mark"],chill:["❄","Chill"],thorns:["✹","Thorns"],regen:["✚","Renewal"],aegis:["⬡","Aegis"],drain:["◉","Drain"],shatter:["⛨","Shatter"],brand:["◎","Brand"],disarm:["⚒","Disarm"],corrupt:["▥","Curse"],crush:["⬡","Crush"],howl:["✦","Howl"]};
const effectHelp={
 damage:"Damage reduces HP after Guard absorbs it.",block:"Guard absorbs ordinary damage. It expires at the start of your next turn (or the enemy's next action).",heal:"Restores actual HP up to maximum. Fallen companions can only return by choosing Rekindle at a Sanctum.",
 poison:"Venom deals its current stack count as damage ignoring Guard before the enemy acts. Then it loses 1 stack.",burn:"Scorch deals its current stack count as damage ignoring Guard before the enemy acts. Then it loses 2 stacks.",weak:"Frailty reduces the next enemy attack by 25% while active; loses 1 stack after each enemy action.",
 draw:"Draw cards into your hand, up to 10.",energy:"Aether pays card costs. Normally replenishes to 3 each turn.",might:"Each stack adds 1 damage to every attack by this party member for this battle.",self:"Lose HP directly, ignoring Guard.",
 vulnerable:"Exposed increases incoming ordinary hit damage by 25% while active. Loses one stack after the affected side acts.",mark:"The next ordinary hit adds this much damage, then consumes the Mark. An Aegis-negated hit does not consume an enemy Mark.",chill:"Reduces the next ordinary attack by this amount, then expires. Does not reduce damage from status effects or direct HP loss.",thorns:"Return this much damage to an attacker whenever struck, ignoring Guard. Persists for the entire battle.",regen:"Restore HP equal to the current Renewal stacks at the start of your turn, then lose one stack.",aegis:"Negates one ordinary attack per stack, before Guard is used. Damage from status effects and direct HP loss ignore it.",drain:"After this attack, heal your hero up to this amount, limited by actual HP damage dealt."
};
function descriptionFor(k,value){return (effectInfo[k]?.[1]||k)+" "+value+" — "+(effectHelp[k]||"");}
const statusTip=el("div","status-tooltip");statusTip.id="status-tooltip";statusTip.setAttribute("role","tooltip");statusTip.hidden=true;document.body.append(statusTip);
let tipOwner=null;
function hideTip(){statusTip.hidden=true;tipOwner=null;}
function showTip(owner){
 tipOwner=owner;statusTip.textContent=owner.dataset.tip;statusTip.hidden=false;
 const r=owner.getBoundingClientRect(),t=statusTip.getBoundingClientRect();
 statusTip.style.left=Math.max(8,Math.min(innerWidth-t.width-8,r.left+r.width/2-t.width/2))+"px";
 statusTip.style.top=(r.top>=t.height+12?r.top-t.height-8:Math.min(innerHeight-t.height-8,r.bottom+8))+"px";
}
const hoverTip=e=>{const owner=e.target.closest?.("[data-tip]");if(owner&&owner!==tipOwner)showTip(owner);};
document.addEventListener("pointerover",hoverTip,true);document.addEventListener("pointermove",hoverTip,true);
document.addEventListener("pointerout",e=>{if(tipOwner&&!tipOwner.contains(e.relatedTarget))hideTip()});
document.addEventListener("focusin",e=>{const owner=e.target.closest?.("[data-tip]");if(owner)showTip(owner)});document.addEventListener("focusout",hideTip);window.addEventListener("resize",hideTip);document.addEventListener("scroll",hideTip,true);
function effectBadge(k,value,cls="effect",showLabel=false,tooltip=""){
 const [glyph,label]=effectInfo[k]||["✧",k],n=el("span",cls+" "+k),icon=el("span","effect-icon",glyph);
 icon.setAttribute("aria-hidden","true");n.append(icon,el("strong","effect-value",String(value)));if(showLabel)n.append(el("small","effect-label",label));n.dataset.tip=descriptionFor(k,value);n.setAttribute("aria-label",(tooltip||label+" "+value)+". "+(effectHelp[k]||""));if(cls==="status"){n.tabIndex=0;n.setAttribute("aria-describedby","status-tooltip");n.addEventListener("pointerenter",()=>showTip(n));}return n;
}
function combatCardPreview(c,data){
 const b=run?.battle,e=data.effects;if(!b)return null;
 const discard=(e.perDiscard||0)*b.discard.length,guard=e.block?e.block+discard:0;
 const remaining=Math.max(0,b.hand.length-(b.hand.some(x=>x.uid===c.uid)?1:0));
 let extra=(e.perHand||0)*remaining+(e.block?0:discard)+(e.perFoe||0)*b.enemies.filter(x=>x.hp>0).length+(e.perMissing||0)*Math.floor((run.maxHp-run.hp)/10)+(b.growth?.[c.uid]||0);
 if(e.guardStrike)extra+=(b.block+guard)*e.guardStrike;
 if(e.spendEnergy)extra+=Math.max(0,b.energy-data.cost+(e.energy||0))*e.spendEnergy;
 const later=e.damage?Math.max(0,e.damage+extra+(b.might||0)):0,damage=Math.max(0,later-(b.chill||0));
 const lines=[];if(e.damage){
  lines.push("Current damage: "+damage+((e.hits||1)>1?(damage===later?" × "+e.hits:" first hit, "+later+" × "+(e.hits-1)+" later"):"")+" before target modifiers."+(e.all?" All enemies.":""));
  if(extra||b.might||b.chill)lines.push("Base "+e.damage+(extra?" "+(extra>0?"+":"")+extra+" scaling":"")+(b.might?" +"+b.might+" Might":"")+(b.chill?" −"+b.chill+" Chill":"")+".");
 }
 if(e.block)lines.push("Current Guard: "+guard+".");
 return {damage,guard,lines};
}
function renderCard(c,onClick,preview=false){
 const id=typeof c==="string"?c:c.id,data=typeof c==="string"?D.CARDS[c]:D.cardData(c),n=el(onClick?"button":"article","card "+data.type.toLowerCase()+" "+data.rarity+(preview?" preview":""));
 if(onClick){n.type="button";n.onclick=onClick;}
 const live=run?.phase==="battle"&&typeof c!=="string"&&onClick&&!preview,values=live?combatCardPreview(c,data):null,notes=values?.lines.join("\n")||"";
 n.title=data.name+" — "+data.text+(data.hero?" · "+D.HEROES.find(h=>h.id===data.hero)?.name+" exclusive":"")+(notes?"\n"+notes:"");n.setAttribute("aria-label",data.name+", "+data.cost+" Aether. "+data.text+(notes?" "+notes:""));
 const top=el("div","card-top");top.append(el("span","cost",String(data.cost)),el("span","card-rarity",(data.hero?"◆ ":"")+data.rarity.toUpperCase()),el("span","card-kind",data.type==="Strike"?"⚔":data.type==="Guard"?"⛨":"◇"));n.append(top,cardArt(id,data.art,"card-art"),el("h3","",data.name));
 const effects=el("div","card-effects");for(const [k,[icon,label]] of Object.entries(effectInfo))if(data.effects[k]){
  const amount=values&&k==="damage"?values.damage:values&&k==="block"?values.guard:data.effects[k],badge=effectBadge(k,amount,"effect",true,label+" "+amount+(data.effects.all&&["damage","poison","burn","weak","vulnerable","mark","chill"].includes(k)?" · all enemies":""));
  if(values&&["damage","block"].includes(k)){
   if(amount!==data.effects[k])badge.classList.add(amount>data.effects[k]?"live-boosted":"live-weakened");badge.dataset.tip+="\n"+notes;
  }effects.append(badge);
 }n.append(effects);
 if(data.wild){
  n.classList.add("wild-card");const e=data.effects,shorts=[
   e.all&&"ALL FOES",e.hits&&"×"+e.hits+" hits",e.pierce&&"Pierce",e.execute&&"Finish ≤"+e.execute+"%",e.harvest&&"Harvest ×"+e.harvest,
   e.growth&&"Grow +"+e.growth,e.guardStrike&&"Guard ×"+e.guardStrike,e.perHand&&"+"+e.perHand+"/hand",e.perDiscard&&"+"+e.perDiscard+"/discard",
   e.perFoe&&"+"+e.perFoe+"/foe",e.perMissing&&"+"+e.perMissing+"/10 wounds",e.gold&&"+"+e.gold+" ◈",e.loseGold&&"−"+e.loseGold+" ◈",
   e.redraw&&"Redraw "+e.redraw,e.bankEnergy&&((e.bankEnergy>0?"+":"")+e.bankEnergy+"ϟ next"),e.bankGuard&&"+"+e.bankGuard+" guard next",
   e.spendEnergy&&"+"+e.spendEnergy+"/ϟ spent",e.retain&&"Retain",e.exhaust&&"Exhaust"
  ].filter(Boolean);
  for(const label of shorts){const badge=el("span","wild-key",label);badge.dataset.tip=data.text;effects.append(badge);}
  n.dataset.tip=data.text;
 }if(preview)n.append(el("p","card-text",data.text));const kind=D.targetKind(c);const target=el("span","card-type target-"+kind);target.append(el("span","target-symbol",kind==="enemy"?"◎":kind==="party"?"✚":"◇"),el("span","",kind==="enemy"?(data.effects.all?"ALL FOES":"ENEMY"):kind==="party"?"PARTY":"SELF"));n.append(target);return n;
}
// Keep the combat hand keyed by card UID. Only the cards actually entering the
// hand are dealt; surviving cards retain their buttons, artwork and listeners.
function handStats(c){const values=combatCardPreview(c,D.cardData(c));return [c.id,!!c.up,values?.damage,values?.guard,values?.lines.join(";")].join("|");}
function createHandSlot(c,i){
 const card=renderCard(c,()=>{});card.classList.add("hand-card","hand-entering");card.style.setProperty("--card-order",i);
 card.querySelector(".card-rarity")?.remove();card.querySelector(".card-kind")?.remove();card.querySelector(".card-type")?.remove();
 card.dataset.tip=card.title;
 card.insertBefore(card.querySelector("h3"),card.querySelector(".card-art"));card.dataset.cardUid=c.uid;card.dataset.targetKind=D.targetKind(c);card._handStats=handStats(c);
 card.addEventListener("pointerdown",e=>initiateDrag(e,card,c));card.addEventListener("pointermove",moveDrag);card.addEventListener("pointerup",e=>finishDrag(e));card.addEventListener("pointercancel",e=>finishDrag(e,true));
 // Reduced-motion and aborted entrance animations need no special lifecycle.
 const settled=()=>card.classList.remove("hand-entering");card.addEventListener("animationend",settled,{once:true});setTimeout(settled,650);
 const slot=el("div","hand-slot");slot.append(card);return slot;
}
function syncBattleHand(hand=app.querySelector(".battle-shelf .hand")){
 if(!hand||!run?.battle)return;
 const b=run.battle,slots=[...hand.querySelectorAll(".hand-slot")],previous=new Map(slots.map(slot=>[slot.firstElementChild.dataset.cardUid,slot]));
 const desired=b.hand.map(c=>String(c.uid)),layoutChanged=desired.length!==slots.length||desired.some((uid,i)=>uid!==slots[i]?.firstElementChild.dataset.cardUid);
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,first=new Map();
 // FLIP the outer slot instead of the card itself, so fan tilt and hover stay independent.
 if(layoutChanged){for(const [uid,slot] of previous){first.set(uid,slot.getBoundingClientRect());slot._handReflow?.cancel();slot._handReflow=null;}}
 hand.style.setProperty("--hand-count",Math.max(1,b.hand.length));
 hand.setAttribute("aria-busy",String(animating));
 const remaining=new Set(desired);for(const [uid,slot] of previous)if(!remaining.has(uid))slot.remove();
 if(b.hand.length)hand.querySelector(".empty-hand")?.remove();
 for(const [i,c] of b.hand.entries()){
  const uid=String(c.uid),existing=previous.get(uid),slot=existing||createHandSlot(c,i),card=slot.firstElementChild;
  // Update live effects without replacing the card, its art, or its drag listeners.
  const signature=handStats(c);
  if(card._handStats!==signature){
   const fresh=renderCard(c,()=>{});card.querySelector(".card-effects").replaceWith(fresh.querySelector(".card-effects"));
   card.title=fresh.title;card.dataset.tip=fresh.title;card.setAttribute("aria-label",fresh.getAttribute("aria-label"));card._handStats=signature;
  }
  if(existing&&layoutChanged)card.classList.remove("hand-entering");
  card.disabled=D.cardData(c).cost>b.energy;
  if(!existing)card.style.setProperty("--card-order",i);
  const offset=(i-(b.hand.length-1)/2)*Math.min(1,5/b.hand.length);
  slot.style.setProperty("--fan-r",(offset*3.1)+"deg");slot.style.setProperty("--fan-y",(Math.abs(offset)*Math.abs(offset)*1.5)+"px");
  if(hand.children[i]!==slot)hand.insertBefore(slot,hand.children[i]||null);
 }
 if(!b.hand.length&&!hand.querySelector(".empty-hand"))hand.append(el("div","empty-hand","End your turn"));
 if(!layoutChanged||reduced||!hand.isConnected)return;
 for(const [uid,slot] of previous){
  if(!remaining.has(uid)||!slot.isConnected)continue;
  const before=first.get(uid),after=slot.getBoundingClientRect();if(!before?.width||!before.height||!after.width||!after.height)continue;
  const dx=before.x+before.width/2-after.x-after.width/2,dy=before.y+before.height/2-after.y-after.height/2,sx=before.width/after.width,sy=before.height/after.height;
  if(Math.abs(dx)+Math.abs(dy)<.5&&Math.abs(sx-1)+Math.abs(sy-1)<.01)continue;
  slot._handReflow=slot.animate([{transform:"translate("+dx+"px,"+dy+"px) scale("+sx+","+sy+")"},{transform:"translate(0,0) scale(1,1)"}],{duration:280,easing:"cubic-bezier(.2,.8,.2,1)"});
 }
}
function clearDrag(){
 if(!drag)return;drag.ghost?.remove();drag.tether?.remove();drag.card?.classList.remove("drag-source");document.querySelectorAll(".drop-valid,.drop-hot").forEach(n=>n.classList.remove("drop-valid","drop-hot"));document.body.classList.remove("card-dragging");drag=null;
}
function initiateDrag(e,card,c){
 if(e.button!==0||!e.isPrimary||card.disabled||animating||run?.phase!=="battle")return;
 clearDrag();drag={uid:c.uid,card,ptr:e.pointerId,x:e.clientX,y:e.clientY,moved:false,valid:new Set(D.legalTargets(run,c.uid)),ghost:null};
 try{card.setPointerCapture(e.pointerId)}catch(_){}
}
function moveDrag(e){
 if(!drag||drag.ptr!==e.pointerId)return;
 if(!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
 e.preventDefault();
 if(!drag.moved){
  drag.moved=true;S.play("card");const ghost=drag.card.cloneNode(true),r=drag.card.getBoundingClientRect();ghost.disabled=false;ghost.classList.add("drag-ghost");ghost.style.width=r.width+"px";ghost.style.height=r.height+"px";document.body.append(ghost);drag.ghost=ghost;
  const tether=el("canvas","drag-tether");tether.width=innerWidth*devicePixelRatio;tether.height=innerHeight*devicePixelRatio;document.body.append(tether);drag.tether=tether;
  drag.card.classList.add("drag-source");document.body.classList.add("card-dragging");
  for(const n of document.querySelectorAll("[data-drop-target]"))if(drag.valid.has(n.dataset.dropTarget))n.classList.add("drop-valid");
 }
 drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";
 document.querySelectorAll(".drop-hot").forEach(n=>n.classList.remove("drop-hot"));
 const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-drop-target]");if(hit&&drag.valid.has(hit.dataset.dropTarget))hit.classList.add("drop-hot");
 if(drag.tether){const ctx=drag.tether.getContext("2d"),dpr=devicePixelRatio,valid=hit&&drag.valid.has(hit.dataset.dropTarget);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
  const x=drag.x,y=drag.y,ex=e.clientX,ey=e.clientY,midY=Math.min(y,ey)-Math.min(120,Math.abs(y-ey)*.35+40);
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+ex)/2,midY,ex,ey);ctx.strokeStyle=valid?"#a8e8c3":"#ebc781";ctx.lineWidth=3;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=10;ctx.setLineDash([9,7]);ctx.stroke();
 }
}
function finishDrag(e,cancel=false){
 if(!drag||drag.ptr!==e.pointerId)return;
 const d=drag,hit=!cancel&&d.moved?document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-drop-target]"):null,id=hit?.dataset.dropTarget;
 clearDrag();try{if(d.card.hasPointerCapture(e.pointerId))d.card.releasePointerCapture(e.pointerId)}catch(_){}
 if(d.moved){suppressClickUntil=performance.now()+280;if(!cancel&&id&&d.valid.has(id))play(d.uid,id);else if(!cancel){S.play("invalid");notify("No valid target — card returned");}}
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function elementFor(uid){return [...document.querySelectorAll("[data-unit]")].find(x=>x.dataset.unit===uid);}
const FX_COLORS={damage:"#ff8e83",block:"#7cd5ff",heal:"#8ae8a6",poison:"#b9eb88",burn:"#ffc17b",weak:"#d7bbff",might:"#ffe3a2",mark:"#f9c38b",chill:"#a2e8ff",vulnerable:"#ffa59c",regen:"#a6f2bb",thorns:"#dfc384",aegis:"#bce9ff",drain:"#c9b5ff",shatter:"#ffaf8a",corrupt:"#ce9bff",disarm:"#f4c989",crush:"#f8ad83"};
function spriteCenter(unit){const r=(unit?.querySelector(".combat-sprite")||unit)?.getBoundingClientRect();return r&&{x:r.x+r.width*.5,y:r.y+r.height*.46};}
function settleVitals(unit,v){
 if(!unit||!v)return;const read=unit.querySelector(".hp-readout");if(!read)return;
 const meter=read.querySelector(".health");meter.value=v.hp;
 read.style.setProperty("--hp-ratio",Math.max(0,Math.min(1,v.hp/v.max))*100+"%");
 read.classList.toggle("shielded",v.guard>0);read.classList.toggle("critical",v.hp>0&&v.hp/v.max<=.25);
 const number=read.querySelector(".hp-current");if(number)number.textContent=v.hp;
 const maximum=read.querySelector(".hp-max");if(maximum)maximum.textContent=v.max;
 let badge=read.querySelector(".guard-indicator");
 if(v.guard>0){if(!badge){badge=effectBadge("block",v.guard,"status guard-indicator");read.querySelector(".vital-line").append(badge);}else badge.querySelector(".effect-value").textContent=v.guard;badge.dataset.tip=descriptionFor("block",v.guard);badge.setAttribute("aria-label",badge.dataset.tip);}
 else badge?.remove();
 if(v.hp<=0){unit.classList.add("fx-fallen");}
}
function actionTrail(source,target,color){
 const a=spriteCenter(source),z=spriteCenter(target);if(!a||!z||source===target)return;
 const dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy),trail=el("span","combat-trail");
 trail.style.cssText="left:"+a.x+"px;top:"+a.y+"px;width:"+len+"px;--trail-angle:"+Math.atan2(dy,dx)+"rad;--fx-color:"+color;
 document.body.append(trail);setTimeout(()=>trail.remove(),420);
}
function riftArrival(){
 const arena=document.querySelector(".arena");if(!arena)return;
 arena.classList.add("rift-arrival");const notice=el("div","rift-announcement");notice.append(el("span","rift-sigil","⛧"),el("strong","","DEMONIC RIFT"),el("small","","VHARAK HAS DESCENDED"));notice.setAttribute("role","status");arena.append(notice);
 setTimeout(()=>{notice.remove();arena.classList.remove("rift-arrival");},1500);
}
function animateFx(f){
 const source=elementFor(f.source),target=elementFor(f.target),strike=["strike","enemyAttack","spell","damage","thorns"].includes(f.kind),tick=["poison","burn"].includes(f.kind);
 const absorbed=f.negated||f.absorbed||(strike&&!f.amount&&f.blocked>0),damage=(strike||tick)&&!absorbed;
 const kindIcon=absorbed?(f.negated?"aegis":"block"):({strike:"damage",enemyAttack:"damage",spell:"damage",damage:"damage",poison:"poison",burn:"burn",guard:"block",heal:"heal",buff:"might",venom:"poison",scorch:"burn",frailty:"weak",fallen:"damage",mark:"mark",chill:"chill",vulnerable:"vulnerable",regen:"regen",thorns:"thorns",aegis:"aegis",drain:"drain",shatter:"shatter",corrupt:"corrupt",disarm:"disarm",crush:"crush"}[f.kind]||"might");
 const color=FX_COLORS[kindIcon]||"#f3d9ae",reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,body=source?.querySelector(".combat-sprite");
 const cue=document.querySelector(".action-cue");if(cue){cue.replaceChildren(effectBadge(kindIcon,absorbed?(f.blocked||f.amount):f.amount,"action-badge"),el("span","action-source",D.displayName(run,f.source)+" → "+D.displayName(run,f.target)));cue.classList.add("shown");}
 S.play(absorbed?"guard":({corrupt:"mark",disarm:"chill",crush:"shatter"}[f.kind]||f.kind));
 if(!reduced&&body&&(source!==target||["charge","summon","buff","heal","guard"].includes(f.kind))){
  const a=spriteCenter(source),z=spriteCenter(target),dx=a&&z?Math.max(-62,Math.min(62,(z.x-a.x)*.18)):0,dy=a&&z?Math.max(-22,Math.min(22,(z.y-a.y)*.14)):0;
  body.getAnimations().filter(x=>x.id==="action-sprite").forEach(x=>x.cancel());
  const frames=strike||absorbed?[{transform:"translate(0,0) scale(1)"},{transform:"translate("+(-dx*.25)+"px,2px) scale(.96,1.02)",offset:.2},{transform:"translate("+dx+"px,"+dy+"px) scale(1.09,.98)",offset:.46},{transform:"translate(0,0) scale(1)"}]:[{transform:"translateY(0) scale(1)"},{transform:"translateY(-13px) scale(1.04)",offset:.4},{transform:"translateY(0) scale(1)"}];
  const move=body.animate(frames,{duration:370,easing:"cubic-bezier(.15,.55,.3,1)"});move.id="action-sprite";
  if(strike||absorbed)actionTrail(source,target,color);
 }
 if(target){
  settleVitals(target,f.vitals);
  const x=target.querySelector(".combat-sprite");
  if(!reduced&&x&&(strike||tick||absorbed)&&source!==target){const drift=source?.classList.contains("enemy")?-1:1;const recoil=x.animate([{transform:"translateX(0)",filter:"brightness(1)"},{transform:"translateX("+(drift*7)+"px)",filter:"brightness(1.32)",offset:.33},{transform:"translateX(0)",filter:"brightness(1)"}],{duration:280,easing:"ease-out"});recoil.id="action-recoil";}
  const spark=el("span","impact-ring "+f.kind+(absorbed?" shield-impact":"")+(damage?" damage-impact":""));spark.style.setProperty("--fx-color",color);spark.setAttribute("aria-hidden","true");target.append(spark);
  if(!reduced){for(let i=0;i<6;i++){const bit=el("i","impact-particle");const angle=i*Math.PI/3;bit.style.cssText="--dx:"+Math.cos(angle)*42+"px;--dy:"+Math.sin(angle)*35+"px;--fx-color:"+color+";--particle-delay:"+(i*9)+"ms";spark.append(bit);}}
  const label=f.kind==="fallen"?"FALLEN":f.negated?"AEGIS":absorbed?"BLOCK":damage?"DMG":f.kind==="heal"?"HEAL":f.kind==="guard"?"GUARD":f.kind==="charge"?"WIND-UP":f.kind==="summon"?"SUMMON":f.kind==="drain"?"AETHER":f.kind==="shatter"?"GUARD BROKEN":f.kind==="corrupt"?"ASHEN DEBT":f.kind==="disarm"?"MIGHT LOST":f.kind==="crush"?"AEGIS BROKEN":effectInfo[kindIcon]?.[1]?.toUpperCase()||"BUFF";
  const amount=f.kind==="fallen"||f.negated||f.kind==="charge"?"":absorbed?String(f.blocked||f.amount):damage?"−"+f.amount:["drain","shatter","disarm","crush"].includes(f.kind)?"−"+f.amount:"+"+f.amount;
  const floating=el("span","floating-effect "+kindIcon+" combat-number"+(damage&&f.amount>=20?" heavy":""));floating.style.setProperty("--fx-color",color);floating.style.setProperty("--float-offset",(target.querySelectorAll(".combat-number").length%3-1)*21+"px");
  const content=el("span","number-content");content.append(el("small","number-label",label),el("strong","number-amount",amount));floating.append(el("span","floating-icon",effectInfo[kindIcon]?.[0]||"✧"),content);if(damage&&f.blocked)floating.append(el("small","mitigated-number","⛨ "+f.blocked));target.append(floating);
  setTimeout(()=>{spark.remove();floating.remove();},760);
 }
}
async function resolveFx(trace,delay){
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const step=reduced?15:Math.min(Math.max(100,Math.round(1600/Math.max(1,trace.length))),Math.max(220,delay));
 for(const f of trace){animateFx(f);await pause(step);}
 if(trace.length)await pause(reduced?30:300);
}
function finishAction(previous){
 animating=false;
 if(["reward","regent","victory"].includes(run.phase))S.play("victory");else if(run.phase==="defeat")S.play("defeat");
 update();
}
async function play(uid,target){
 if(animating||run?.phase!=="battle"||!target)return;
 if(!D.play(run,uid,target)){S.play("invalid");notify("Not enough Aether, or no valid target.");return;}
 animating=true;save();document.body.classList.add("resolving");syncBattleHand();const trace=run.battle.fx||[];
 await resolveFx(trace,150);document.body.classList.remove("resolving");finishAction();
}
async function endTurn(){
 if(animating||run?.phase!=="battle")return;animating=true;S.play("turn");clearDrag();document.body.classList.add("resolving");document.querySelector(".arena")?.classList.add("enemy-phase");D.endTurn(run);save();await resolveFx(run.battle.fx||[],220);await pause(100);document.body.classList.remove("resolving");finishAction();
}
function unitStatuses(values){const n=el("div","statuses");for(const [k,v] of Object.entries(values))if(v)n.append(effectBadge(k,v,"status"));return n;}
function healthReadout(hp,max,guard,kind=""){
 const n=el("div","hp-readout"+(guard>0?" shielded":"")+(hp>0&&hp/max<=.25?" critical":"")),bar=meter(hp,max,"health "+kind);
 n.style.setProperty("--hp-ratio",Math.max(0,Math.min(1,hp/max))*100+"%");
 const gauge=el("div","vital-gauge");gauge.append(bar,el("span","vital-fill"));
 const line=el("div","vital-line"),number=el("strong","hp-numbers");number.append(el("span","hp-current",String(hp)),el("span","hp-slash"," / "),el("span","hp-max",String(max)));line.append(number);
 if(guard>0){const badge=effectBadge("block",guard,"status guard-indicator");badge.tabIndex=0;badge.setAttribute("aria-label",descriptionFor("block",guard));line.append(badge);}
 n.append(gauge,line);return n;
}
function intentionBadge(kind,amount,target,extra=""){
 const meta={guard:["⛨","Guard"],heal:["♥","Heal"],expose:["◈","Expose"],chill:["❄","Chill"],aegis:["⬡","Aegis"],thorn:["✹","Thorns"],summon:["☄","Summon"],rally:["✦","Rally"],sweep:["⚔","Sweep"],drain:["ϟ","Aether tax"],charge:["◴","Wind-up"],flurry:["⚔","Flurry"],rend:["✷","Rend"],siphon:["♥","Siphon"],shatter:["⛨","Shatter"],ward:["⬡","Ward"],brand:["◎","Brand"],disarm:["⚒","Disarm"],corrupt:["▥","Curse"],crush:["⬡","Crush"],howl:["✦","Howl"],fury:["✦","Fury"]}[kind]||["⚔","Attack"];
 const n=el("div","intent "+kind),symbol=el("span","intent-symbol",meta[0]),copy=el("span","intent-copy"),line=el("span","intent-line");line.append(el("strong","intent-value",String(amount)),el("span","intent-label",meta[1]));copy.append(line,el("span","intent-target",target));if(extra)copy.append(el("span","intent-extra",extra));n.append(symbol,copy);
 n.title=meta[1]+" "+amount+" · "+target+(extra?" · "+extra:"");n.dataset.tip=n.title;n.setAttribute("aria-label",n.title);return n;
}
function enemyIntent(e){
 const [kind,power]=D.intent(e),targetId=D.intentTarget(run,e),targetName=D.displayName(run,targetId),defender=targetId==="hero"?run.battle:run.allies.find(a=>a.uid===targetId);
 const damaging=["attack","flurry","rend","siphon","shatter","crush"].includes(kind),first=D.attackPower(e,defender,power),hits=kind==="flurry"?2:kind==="rend"?3:1;
 const later=D.attackPower({...e,chill:0},{...defender,mark:0},power),amount=hits>1?(first===later?first+"×"+hits:first+"+"+later+"×"+(hits-1)):damaging?first:kind==="sweep"?D.attackPower(e,run.battle,power):kind==="summon"?Math.min(power,Math.max(0,6-run.battle.enemies.filter(x=>x.hp>0).length)):kind==="corrupt"?Math.min(power,Math.max(0,4-[...run.battle.hand,...run.battle.draw,...run.battle.discard].filter(c=>c.id==="ashendebt"&&c.temporary).length)):power;
 const self=["guard","heal","aegis","thorn","charge","fury"].includes(kind);
 const special={flurry:"2 hits",rend:"3 hits",shatter:"Breaks all Guard first",siphon:"Heals HP damage dealt",ward:"All living foes gain Guard",brand:"Mark + 1 Exposed",disarm:"Removes Might + adds Chill",corrupt:"Adds temporary Ashen Debt",crush:"Breaks all Aegis first",howl:"All foes gain Might; hero Exposed",fury:"Increases own attack power"}[kind];
 const extra=[special,D.enraged(e)?"ENRAGED":damaging&&kind!=="crush"&&defender?.aegis>0?"Aegis negates one hit":damaging&&(e.weak||e.chill)?"Reduced":""].filter(Boolean).join(" · ");
 return intentionBadge(kind,amount,kind==="sweep"?"ALL PARTY":kind==="summon"?"Reinforcements":kind==="rally"?"Other foes":["ward","howl"].includes(kind)?"All foes":kind==="corrupt"?"Battle deck":kind==="drain"?"Next turn":kind==="charge"?"Sweep soon":self?"Self":"→ "+targetName,extra);
}
function companionIntent(a){
 const plan=D.allyIntent(run,a);if(!plan)return el("div","intent defeated","Fallen");
 return intentionBadge(plan.kind,plan.amount,"→ "+D.displayName(run,plan.target),plan.guard?"+"+plan.guard+" Guard":"");
}
function renderBattle(){
 app.className="battle-screen";const b=run.battle,h=D.hero(run),oldShelf=app.querySelector(".battle-shelf"),reuse=oldShelf?._battle===b;
 const isDemon=run.room?.type==="demon";if(isDemon)app.classList.add("rift-battle");const intro=el("div","battle-top");const cue=el("div","action-cue");cue.setAttribute("aria-live","polite");const top=el("div","battle-topline");top.append(el("div","eyebrow"+(isDemon?" rift-label":""),(isDemon?"⛧ RIFT INVASION":"ACT "+romans[run.act]+" · "+D.TYPES[run.room.type].name.toUpperCase()+" "+(run.floor+1))),cue,el("div","round","ROUND "+b.turn+" · YOUR MOVE"));const loadout=el("div","battle-loadout");loadout.append(potionBelt(),relicRail());intro.append(top,loadout);
 const arena=el("section","arena"),party=el("div","party-group");party.style.setProperty("--party-count",1+run.allies.length);arena.dataset.party=String(1+run.allies.length);arena.dataset.foes=String(b.enemies.length);if(isDemon){arena.classList.add("rift-arena");const portal=el("div","rift-portal");portal.setAttribute("aria-hidden","true");arena.append(portal);}if(b.enemies.length>=4)arena.classList.add("swarm-arena");
 const player=el("div","combatant player");player.style.setProperty("--hero",h.color);player.dataset.dropTarget="hero";player.dataset.unit="hero";player.setAttribute("aria-label",h.name+" · party target");
 const plabel=el("div","fighter-label");plabel.append(el("h2","",h.name));player.append(sprite(h.art,"player-art"),plabel);
 player.append(healthReadout(run.hp,run.maxHp,b.block),unitStatuses({might:b.might,thorns:b.thorns,aegis:b.aegis,regen:b.regen,chill:b.chill,vulnerable:b.vulnerable,mark:b.mark}));party.append(player);
 for(const a of run.allies){
  const def=D.ALLIES.find(x=>x.id===a.id),f=el("div","combatant ally"+(a.hp===0?" down":""));f.style.setProperty("--hero",def.color);f.dataset.unit=a.uid;if(a.hp>0)f.dataset.dropTarget=a.uid;f.setAttribute("aria-label",def.name+" · "+a.hp+" HP");
  f.append(companionIntent(a),sprite(def.art,"ally-art"),el("h2","ally-name",def.name),healthReadout(a.hp,a.maxHp,a.block,"ally-health"),unitStatuses({might:a.might,thorns:a.thorns,aegis:a.aegis,regen:a.regen,chill:a.chill,vulnerable:a.vulnerable,mark:a.mark}));party.append(f);
 }
 arena.append(party);
 const center=el("div","arena-center");arena.append(center);
 const foes=el("div","foe-group");
 for(const e of b.enemies){
  const dead=e.hp===0;const f=button("","combatant enemy"+(e.uid===b.target?" targeted":"")+(dead?" slain":""),()=>{if(!animating&&D.selectTarget(run,e.uid)){S.play("select");save();render()}});f.disabled=dead;f.dataset.unit=e.uid;f.style.setProperty("--foe-idle",(3.4+(e.art%5)*.49)+"s");f.style.setProperty("--foe-phase",(-e.art%7*.37)+"s");if(e.rank==="minion")f.classList.add("minion-foe");if(e.rank==="elite")f.classList.add("elite-foe");if(e.rank==="demon"){f.classList.add("demon-foe","regent-foe");if(D.enraged(e))f.classList.add("enraged-foe");}if(e.rank==="boss"){f.classList.add("regent-foe");if(D.enraged(e))f.classList.add("enraged-foe");}if(!dead)f.dataset.dropTarget=e.uid;f.setAttribute("aria-pressed",String(e.uid===b.target));f.setAttribute("aria-label",e.name+" "+e.hp+" HP");if(e.desc)f.title=e.desc;
  const intent=dead?el("div","intent defeated","Defeated"):enemyIntent(e);
  f.append(intent,sprite(e.art,"enemy-art"),el("h2","",e.name));
  f.append(healthReadout(e.hp,e.maxHp,e.block,"enemy-health"),unitStatuses({poison:e.poison,burn:e.burn,weak:e.weak,vulnerable:e.vulnerable,mark:e.mark,chill:e.chill,thorns:e.thorns,aegis:e.aegis,might:e.rally}));if(e.uid===b.target&&!dead)f.append(el("span","target-caption","◎"));foes.append(f);
 }
 arena.append(foes);
 const shelf=reuse?oldShelf:el("section","battle-shelf"),tools=el("div","combat-tools"),aether=el("div","aether");const orb=el("div","aether-orb"),main=el("span","aether-current",String(b.energy)),cap=el("small","aether-cap","/"+D.energyCapacity(run));orb.append(main,cap);aether.append(orb,el("div","aether-label","AETHER"));orb.classList.toggle("empty",b.energy<=0);const counts=el("div","pile-counts");counts.append(button("▤ "+b.draw.length,"pile",()=>{openPile("Draw pile",b.draw)}),button("▱ "+b.discard.length,"pile",()=>{openPile("Discard pile",b.discard)}));if(b.exhaust?.length)counts.append(button("✕ "+b.exhaust.length,"pile",()=>openPile("Exhausted this battle",b.exhaust)));tools.append(aether,counts);shelf._battle=b;
 const hand=reuse?shelf.querySelector(".hand"):el("div","hand"),actions=el("div","battle-actions");actions.append(button("END TURN  »","primary end-turn",()=>endTurn()));
 const info=el("div","battle-info");info.append(el("span","","Drag cards onto a valid target"),el("span","",b.log[0]||""));
 if(reuse){
  app.querySelector(".battle-top").replaceWith(intro);app.querySelector(".arena").replaceWith(arena);shelf.querySelector(".combat-tools").replaceWith(tools);shelf.querySelector(".battle-actions").replaceWith(actions);app.querySelector(".battle-info").replaceWith(info);
 }else{ shelf.append(tools,hand,actions);app.replaceChildren(intro,arena,shelf,info); }
 syncBattleHand(hand);
}
function openPile(title,pile){pagedList(title,pile,pageSize(),c=>renderCard(c,null,true))}
function renderReward(){const r=run.reward;app.className="room-screen"+(r.demon?" rift-reward":"");app.append(heading(r.demon?"RIFT SEALED":"ENCOUNTER CLEARED",r.demon?"Vharak’s hoard":"Victory spoils",r.demon?"Claim one upgraded rare card. The rift also releases a potion and its treasure.":"Choose one card to enrich your deck, or continue without one."));const summary=el("div","reward-summary");summary.append(el("strong","","◈ +"+r.gold+" embers"));if(r.demon)summary.append(el("strong","rift-heal","♥ +"+r.recovery+" HP"));if(r.relic){const relic=D.RELICS.find(x=>x.id===r.relic),item=el("div","reward-relic "+relicTier(relic));item.dataset.tip=relic.name+" — "+relic.text;item.append(relicArt(relic.id,"reward-relic-art"),el("span","",relic.name+(r.relicClaimed?" · Secured":"")));summary.append(item);}app.append(summary,potionSpoil());const list=el("div","reward-grid");for(const id of r.cards)list.append(renderCard(r.upgraded?{id,up:true}:id,()=>{D.reward(run,id);S.play("reward");update()}));app.append(list,button("Skip reward  →","ghost centered",()=>{D.reward(run);update()}));}
function renderRegent(){
 app.className="room-screen regent-screen";const realm=D.actData(run),next=D.ACTS[run.act+1];
 const throne=el("div","regent-heading");throne.append(el("span","eyebrow","REGENT VANQUISHED · ACT "+romans[run.act]),el("h1","",realm.regent.name),actTrail(),el("p","","Choose one legendary inheritance. Each also restores 30% of hero maximum HP and 40% of surviving companion maximum HP."));app.append(throne);
 const grid=el("div","regent-reward-grid");
 for(const id of run.reward.blessings){const r=D.RELICS.find(x=>x.id===id);const card=button("","regent-reward",()=>{if(D.chooseRegent(run,id)){S.play("reward");update();}});card.append(relicArt(id,"regent-reward-art"),el("h2","",r.name),el("p","",r.text),el("span","claim-blessing","Claim inheritance"));grid.append(card);}
 const bottom=el("div","regent-bottom");bottom.append(potionSpoil(),el("div","next-realm","NEXT  ·  "+next.name+"  →"));app.append(grid,bottom);
}
const campTitles={rest:"Rest complete",temper:"Card tempered",attune:"Vitality attuned",purge:"Card purged",rekindle:"Companion rekindled"};
function campSnapshot(){
 return {heroId:run.heroId,hp:run.hp,maxHp:run.maxHp,gold:run.gold,deckCount:run.deck.length,allies:run.allies.filter(a=>a.hp>0).map(a=>({id:a.id,hp:a.hp,maxHp:a.maxHp}))};
}
function completeCampRite(rite,action,target=null){
 const before=campSnapshot(),cardBefore=target&&["temper","purge"].includes(rite)?{...target}:null;
 if(!action())return;
 const after=campSnapshot(),cardAfter=rite==="temper"?{...run.deck.find(c=>c.uid===cardBefore.uid)}:null,allyId=rite==="rekindle"?target:null;
 run.campResult={rite,before,after,cardBefore,cardAfter,allyId};S.play({rest:"heal",temper:"spell",attune:"buff",purge:"spell",rekindle:"heal"}[rite]);
 update();revealCampResult(true);
}
function revealCampResult(replacePicker=false){
 const r=run?.campResult,modal=$("modal");if(!r||view!=="run"||!campTitles[r.rite]||modal.dataset.campReveal==="true"||(modal.open&&!replacePicker))return;
 const {rite,before,after}=r,hero=D.HEROES.find(h=>h.id===after.heroId),wrap=el("div","camp-result"),copy=el("div","camp-result-copy"),vitals=el("div","camp-result-vitals"),dismiss=()=>modal.close();
 wrap.dataset.rite=rite;wrap.append(el("p","eyebrow","SANCTUM RITE COMPLETE"));
 const row=(label,oldValue,newValue,change,portrait=null)=>{
  const item=el("div","camp-result-row");if(portrait)item.append(portrait);const text=el("div","camp-result-row-copy");text.append(el("strong","",label),el("span","",oldValue+" → "+newValue));item.append(text,el("b","camp-result-gain",change));vitals.append(item);
 };
 const hp=(old,now,name,portrait)=>row(name,old.hp+"/"+old.maxHp+" HP",now.hp+"/"+now.maxHp+" HP","+"+(now.hp-old.hp)+" HP",portrait);
 if(rite==="rest"){
  wrap.append(sprite(hero.art,"camp-result-portrait"));
  copy.append(el("h3","","Vitality restored"),el("p","","Rest heals only up to each living party member's maximum health."));
  hp(before,after,hero.name,sprite(hero.art,"mini-sprite"));
  for(const a of after.allies){const old=before.allies.find(x=>x.id===a.id),def=D.ALLIES.find(x=>x.id===a.id);if(old&&def)hp(old,a,def.name,sprite(def.art,"mini-sprite"));}
 }else if(rite==="attune"){
  wrap.append(sprite(hero.art,"camp-result-portrait"));copy.append(el("h3","","Vitality strengthened"));
  row("Maximum HP",String(before.maxHp),String(after.maxHp),"+"+(after.maxHp-before.maxHp)+" max HP");
  hp(before,after,hero.name);
 }else if(rite==="temper"||rite==="purge"){
  const shown=rite==="temper"?r.cardAfter:r.cardBefore,card=renderCard(shown,dismiss,true);card.classList.add("camp-result-card","reveal-card");card.setAttribute("aria-label",(rite==="temper"?"Tempered ":"Purged ")+D.cardData(shown).name+" — click to dismiss");wrap.append(card);
  if(rite==="temper"){
   copy.append(el("h3","",D.cardData(shown).name+" is tempered"),el("p","",D.cardData(r.cardBefore).text+" → "+D.cardData(shown).text));
   row("Deck count",String(before.deckCount),String(after.deckCount),"Upgraded");
  }else{
   copy.append(el("h3","",D.cardData(shown).name+" removed"),el("p","","This card is no longer in your expedition deck."));
   row("Embers",String(before.gold),String(after.gold),"−"+(before.gold-after.gold));row("Deck count",String(before.deckCount),String(after.deckCount),"−"+(before.deckCount-after.deckCount)+" card");
  }
 }else{
  const a=after.allies.find(x=>x.id===r.allyId),def=D.ALLIES.find(x=>x.id===r.allyId);
  if(a&&def){wrap.append(sprite(def.art,"camp-result-portrait"));copy.append(el("h3","",def.name+" returns"),el("p","","Your companion is restored to the party."));hp({hp:0,maxHp:a.maxHp},a,def.name);}
 }
 copy.append(vitals);wrap.append(copy,button("Continue","primary camp-result-dismiss",dismiss));modal.dataset.campReveal="true";openModal(campTitles[rite],wrap);
}
$("modal").addEventListener("close",()=>{
 const modal=$("modal");if(modal.dataset.campReveal!=="true")return;delete modal.dataset.campReveal;if(run?.campResult){run.campResult=null;save();}
});
function renderCamp(){
 app.className="room-screen camp-screen";app.append(heading("SANCTUM","The Last Refuge","Choose one rite."));
 const grid=el("div","room-options camp-options");
 function option(rite,icon,title,desc,artId,fn,disabled=false){const n=button("","room-option camp-rite",fn);n.dataset.rite=rite;n.disabled=disabled;n.append(cardArt(artId,D.CARDS[artId]?.art||14,"camp-rite-art"));const copy=el("div","camp-rite-copy");copy.append(el("span","room-icon",icon),el("h2","",title),el("p","",desc));n.append(copy);grid.append(n);return n;}
 const restGain=Math.min(run.maxHp-run.hp,Math.ceil(run.maxHp*.25));
 option("rest","♨","Rest","+"+restGain+" HP · heal living companions","lumen",()=>completeCampRite("rest",()=>D.rest(run)));
 option("temper","⚒","Temper","Upgrade a card permanently","prismforge",()=>{pagedList("Temper a card",run.deck.filter(x=>!x.up),pageSize(),c=>renderCard({...c,up:true},()=>completeCampRite("temper",()=>D.upgrade(run,c.uid),c),true))},!run.deck.some(x=>!x.up));
 option("attune","☀","Attune","+3 max HP and heal 3","starward",()=>completeCampRite("attune",()=>D.attune(run)));
 option("purge","◇","Purge","30 embers · remove a card","soulreap",()=>{pagedList("Purge a card",run.deck,pageSize(),c=>renderCard(c,()=>completeCampRite("purge",()=>D.purge(run,c.uid),c),true))},run.gold<30||run.deck.length<=8);
 if(run.fallenAllies?.length){
  const fallen=D.revivableAllies(run);
  const rite=option("rekindle","✧","Rekindle",fallen.length?"Revive one fallen companion · half HP":"Your party has no free companion slot","phoenix",()=>{
   const choices=el("div","confirm");choices.append(el("p","","Choose a companion to revive with half of their maximum HP. This uses the Sanctum's rite."));
   for(const a of D.revivableAllies(run)){
    const pick=button("Revive "+a.name+" · "+Math.ceil(a.hp*.5)+"/"+a.hp+" HP","primary",()=>completeCampRite("rekindle",()=>D.revive(run,a.id),a.id));choices.append(pick);
   }openModal("Rekindle the fallen",choices);
  },!fallen.length);rite.style.gridColumn="1 / -1";
 }
 app.append(grid);
}
function renderEvent(){
 const event=D.eventData(run);if(!event)return;
 app.className="room-screen event-screen"+(run.phase==="loom"?" loom-screen":"");
 const panel=el("section","event-panel"),illustration=cardArt(event.art,D.CARDS[event.art]?.art||14,"event-illustration"),content=el("div","event-content");
 content.append(el("span","eyebrow",run.phase==="loom"?"☾ ONE OF A KIND":"? DISCOVERY"),el("h1","",event.name),el("p","event-desc",event.desc));
 const options=el("div","event-options");event.choices.forEach((choice,i)=>{const b=button("","event-choice",()=>{if(D.chooseEvent(run,i)){S.play("event");update()}});b.disabled=!D.canChoose(run,i);b.append(el("strong","",choice.name),el("span","",choice.detail));b.setAttribute("aria-label",choice.name+" — "+choice.detail);options.append(b);});content.append(options);panel.append(illustration,content);app.append(panel);
}
function renderShop(){
 app.className="room-screen shop-screen";app.append(heading("THE BAZAAR","The traveling collector","◈ "+run.gold+" embers"));
 const list=el("div","reward-grid");for(const id of run.shop){const c=renderCard(id,()=>{if(D.buy(run,id)){S.play("shop");update();}else notify("Not enough embers.");});c.disabled=run.gold<45;c.append(el("span","price","◈ 45"));list.append(c);}app.append(list);
 const market=el("div","relic-market"),stock=el("div","relic-market-stock");market.append(el("h3","","Relics"));
 for(const id of run.shopRelics||[]){const r=D.RELICS.find(x=>x.id===id);if(!r)continue;const price=D.relicPrice(id),tile=button("","market-relic "+relicTier(r),()=>{if(D.buyRelic(run,id)){S.play("shop");update()}});
  tile.disabled=run.gold<price;tile.dataset.relic=id;tile.dataset.tip=r.name+" — "+r.text;tile.setAttribute("aria-label",r.name+" · "+price+" embers");const copy=el("div","market-copy");copy.append(el("strong","",r.name),el("small","",r.text));tile.append(relicArt(id,"market-art"),copy,el("span","market-price","◈ "+price));stock.append(tile);
 }
 if(!stock.childElementCount)stock.append(el("p","muted","Sold out"));market.append(stock);app.append(market,button("Leave bazaar  →","primary centered",()=>{D.exitShop(run);update()}));
}
function renderCache(){app.className="room-screen";const r=D.RELICS.find(r=>r.id===run.cache);app.append(heading("RELIC VAULT","Something lost returns","Ancient power stirs in the chamber."));const n=el("div","relic-panel");n.append(r?relicArt(r.id,"vault-relic-art"):el("span","relic-icon","◇"),el("h2","",r?.name||"Ember reserve"),el("p","",r?.text||"+30 embers."),button("Claim treasure","primary",()=>{D.claim(run);S.play("reward");update()}));app.append(n);}
function renderEnd(){app.className="room-screen";const won=run.phase==="victory";app.append(heading(won?"THE DAWN RETURNS":"THE DARKNESS CLAIMS YOU",won?"The five thrones are yours":"Your flame fades",won?"You defeated all five Regents.":"Regents defeated: "+(run.regentsDefeated?.length||0)+" / 5"));const n=el("div","relic-panel");n.append(art(D.hero(run).art,"end-portrait"),el("h2","",D.hero(run).name),actTrail(),el("p","",run.victories+" encounters won · "+run.deck.length+" cards · "+run.relics.length+" relics"),button("Choose another champion","primary",()=>{view="select";render()}));app.append(n);}
function render(){hideTip();clearDrag();document.body.dataset.phase=view==="select"?"select":run?.phase||"select";document.documentElement.style.setProperty("--act-color",run&&view!=="select"?D.actData(run).color:"#e5b583");if(mapObserver){mapObserver.disconnect();mapObserver=null;}renderTopbar();if(view==="run"&&run)relicState();if(view!=="run"||run?.phase!=="battle"||app.querySelector(".battle-shelf")?._battle!==run.battle)app.replaceChildren();if(view==="select"||!run){document.documentElement.style.removeProperty("--room-scene");renderSelect();return;}const screens={map:renderMap,battle:renderBattle,reward:renderReward,regent:renderRegent,camp:renderCamp,shop:renderShop,cache:renderCache,event:renderEvent,loom:renderEvent,victory:renderEnd,defeat:renderEnd};screens[run.phase]?.();if(window.DUSK_ROOM_ART){const room=run.phase==="map"?"map":run.phase==="battle"?run.room?.type:run.phase;const actScene=window.DUSK_ACT_ART?.[D.actData(run).id],uri=room==="event"||room==="loom"?window.DUSK_CARD_ART?.[D.eventData(run)?.art]||actScene||window.DUSK_WORLD_ART:actScene||(["battle","elite","boss","regent"].includes(room)?window.DUSK_WORLD_ART||window.DUSK_ROOM_ART[room]:window.DUSK_ROOM_ART[room]);if(uri)document.documentElement.style.setProperty("--room-scene","url("+uri+")");else document.documentElement.style.removeProperty("--room-scene");}revealEventItem();revealCampResult();}
document.addEventListener("keydown",e=>{if(view!=="run"||run?.phase!=="battle"||$("modal").open||e.repeat||["INPUT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.code==="Space"){if(document.activeElement?.tagName==="BUTTON")return;e.preventDefault();endTurn();}});
render();

})();
