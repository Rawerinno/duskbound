(()=>{
"use strict";
const D=Duskbound, $=id=>document.getElementById(id), app=$("app");
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const button=(text,cls,fn)=>{const n=el("button",cls,text);n.type="button";n.onclick=fn;return n};
let selected=0,run=null,view="select",upgradeMode=false,flashTimer=null,animating=false,mapObserver=null,partySelection=["sentinel","moth"],drag=null,suppressClickUntil=0;
const saved=()=>{try{const s=JSON.parse(localStorage.getItem("duskbound-run"));return D.migrateSave(s)}catch(_){return null}};
const save=()=>{try{if(run)localStorage.setItem("duskbound-run",JSON.stringify(run));}catch(_){}};
const art=(index,cls="")=>{let n=el("div","art "+cls);n.style.setProperty("--ax",((index%4)*100/3)+"%");n.style.setProperty("--ay",(Math.floor(index/4)*100/3)+"%");n.dataset.art=index;if(window.DUSK_ART?.tiles?.[index]){n.style.backgroundImage="url("+window.DUSK_ART.tiles[index]+")";n.style.backgroundSize="cover";n.style.backgroundPosition="center"}return n};
if(window.DUSK_ART?.atlas)document.documentElement.style.setProperty("--atlas","url("+window.DUSK_ART.atlas+")");
if(window.DUSK_ART?.scene)document.documentElement.style.setProperty("--scene","url("+window.DUSK_ART.scene+")");
const cardArt=(id,fallback,cls="")=>{const n=art(fallback,cls);const uri=window.DUSK_CARD_ART?.[id];if(uri){n.style.backgroundImage="url("+uri+")";n.style.backgroundSize="cover";n.style.backgroundPosition="center"}return n};
const sprite=(index,cls="")=>{const src=window.DUSK_SPRITES?.[index];const n=src?el("img","combat-sprite "+cls):art(index,"combat-sprite "+cls);if(src){n.src=src;n.alt="";n.draggable=false;}return n};
function notify(text){const n=$("toast");n.textContent=text;n.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>n.hidden=true,2300);}
function renderTopbar(){
 const active=!!run&&view!=="select";
 ["nav-journey","nav-deck","nav-journal"].forEach(id=>$(id).hidden=!active);
 const stats=$("run-stats");stats.replaceChildren();
 if(active){for(const [icon,label,value] of [["♥","Vitality",run.hp+"/"+run.maxHp],["◈","Embers",run.gold],["⌁","Chamber",Math.min(run.floor+1,run.map.length)+"/"+run.map.length]]){const n=el("div","stat");n.append(el("span","stat-icon",icon),el("span","stat-label",label),el("strong","",String(value)));stats.append(n);}}
}
function update(){save();render();}
function openModal(title,content){$("modal-title").textContent=title;$("modal-body").replaceChildren(content);if(!$("modal").open)$("modal").showModal();}
$("close").onclick=()=>$("modal").close();
$("settings").onclick=()=>{
 const body=el("div","help");
 for(const [title,desc] of [["Choose your party","Select a champion and two companions."],["Explore the citadel","Choose a connected chamber. Fight enemies, discover relics, rest, or buy new cards."],["Drag to cast","Drag a card onto a glowing target. Attacks target enemies; healing and buffs target your party. Click or use number keys as a fallback."],["Survive","Guard absorbs ordinary damage until your next turn. Venom and Scorch tick at the enemy turn; Frailty reduces attack damage. Focus boosts spells, Might boosts strikes."],["Keyboard","1–0 play corresponding hand cards. Space ends the turn. Escape closes dialogs."]]){const box=el("section");box.append(el("h3","",title),el("p","",desc));body.append(box);}
 openModal("Field guide",body);
};
$("home").onclick=e=>{e.preventDefault();view="select";render()};
$("nav-journey").onclick=()=>{view="run";render()};
$("nav-deck").onclick=()=>showDeck();
$("nav-journal").onclick=()=>{const entries=[...run.history.map(x=>x),...run.relics.map(id=>{const r=D.RELICS.find(x=>x.id===id);return "◇ "+r.name+" — "+r.text;})];pagedList("Expedition journal",entries,8,line=>el("p","",line),"journal");};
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
 const heading=el("div","selection-heading");heading.append(el("h1","","Choose your champion"),el("p","","Choose a champion and two allies."));page.append(heading);
 const board=el("div","selection-body"),stage=el("div","champion-stage");stage.style.setProperty("--hero",h.color);
 const big=art(h.art,"champion-portrait");stage.append(big);const plaque=el("div","champion-plaque");plaque.append(el("span","eyebrow",h.tag.toUpperCase()),el("h2","",h.name),el("div","champion-title",h.title));stage.append(plaque);
 const right=el("div","champion-control");const tabs=el("div","roster");
 D.HEROES.forEach((v,i)=>{const b=button("","hero-tile"+(i===selected?" chosen":""),()=>{selected=i;render()});b.style.setProperty("--hero",v.color);b.setAttribute("aria-label",v.name+" — "+v.title);b.setAttribute("aria-pressed",i===selected);b.append(art(v.art,"roster-art"),el("strong","",v.name),el("small","",v.tag));tabs.append(b);});right.append(tabs);
 const detail=el("div","champion-detail");detail.style.setProperty("--hero",h.color);const dl=el("div","trait-row");
 const health=el("div","trait");health.append(el("span","","♥ VITALITY"),el("strong","",String(h.hp)));const deck=el("div","trait");deck.append(el("span","","▥ STARTER DECK"),el("strong","",String(h.deck.length+3)));dl.append(health,deck);
 detail.append(dl,el("p","passive",h.passive));
 const previews=el("div","signature-cards");for(const id of [...new Set(h.deck)].slice(-3)){const c=D.CARDS[id],n=el("div","signature-card");n.append(cardArt(id,c.art),el("span","",c.name));previews.append(n);}detail.append(previews);
 const party=el("div","party-picker");for(const a of D.ALLIES){const chosen=partySelection.includes(a.id);const tile=button("","ally-choice"+(chosen?" chosen":""),()=>{if(chosen){partySelection=partySelection.filter(x=>x!==a.id)}else{if(partySelection.length===2)partySelection.shift();partySelection.push(a.id)}render()});tile.style.setProperty("--ally",a.color);tile.setAttribute("aria-label",a.name+" · "+a.role);tile.setAttribute("aria-pressed",String(chosen));tile.title=a.skill;tile.append(sprite(a.art,"ally-picker-sprite"),el("span","",a.name));party.append(tile);}
 const partybar=el("div","party-pick-label");partybar.append(el("span","","✧ ALLIES"),el("span","",partySelection.length+"/2"));detail.append(partybar,party);
 const start=button("BEGIN EXPEDITION  ↗","primary start",()=>{const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat"){const b=el("div","confirm");b.append(el("p","","A saved expedition exists. Starting over replaces it."),button("Start a new expedition","primary",()=>{$("modal").close();begin(h.id)}));openModal("Begin anew?",b);}else begin(h.id)});start.disabled=partySelection.length!==2;detail.append(start);
 const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat")detail.append(button("Continue saved expedition · "+D.hero(old).name,"ghost continue",()=>{run=old;view="run";render()}));right.append(detail);board.append(stage,right);page.append(board);app.append(page);
}
function begin(id){run=D.createRun(id,Date.now(),partySelection);view="run";upgradeMode=false;update()}
function heading(kicker,title,sub){const x=el("div","screen-heading");x.append(el("span","eyebrow",kicker),el("h1","",title),el("p","",sub));return x;}
function renderMap(){
 app.className="map-screen";
 const top=el("div","map-header"),left=el("div");left.append(el("h1","","The Ember Citadel"),el("p","map-sub","Chamber "+(run.floor+1)+" / "+run.map.length+" · choose a glowing route"));
 const legend=el("div","map-legend");for(const [type,t] of Object.entries(D.TYPES)){const n=el("span","legend-token "+type);n.append(el("b","",t.icon),el("span","",t.name));legend.append(n)}top.append(left,legend);app.append(top);
 const map=el("div","route-board wide-map"),lines=el("canvas","route-lines");lines.setAttribute("aria-hidden","true");map.append(lines);
 map.style.setProperty("--floors",run.map.length);map.style.setProperty("--lanes",Math.max(...run.map.map(r=>r.length)));
 const available=new Set(D.available(run).map(n=>n.id));
 for(const row of run.map){
   const lane=el("div","route-row");lane.append(el("div","chamber-number",String(row[0].row+1).padStart(2,"0")));
   for(const node of row){const t=D.TYPES[node.type],p=run.path.includes(node.id),valid=available.has(node.id);const b=button("","route-node "+node.type+(p?" visited":"")+(valid?" reachable":""),()=>{if(D.enter(run,node.id)){upgradeMode=false;update()}});b.disabled=!valid;b.dataset.node=node.id;b.title=t.name;b.setAttribute("aria-label","Chamber "+(node.row+1)+", "+t.name+(p?", visited":""));const icon=el("span","route-glyph",t.icon);b.append(icon);if(p)b.append(el("span","check","✓"));lane.append(b);}
   if(row.length===1)lane.classList.add("final-row");map.append(lane);
 }
 app.append(map);
 const bar=el("div","map-footer");const roster=el("div","map-roster");roster.append(el("span","","♥ "+run.hp+"/"+run.maxHp));for(const a of run.allies){const def=D.ALLIES.find(x=>x.id===a.id);const n=el("span","map-ally");n.append(sprite(def.art,"mini-sprite"),el("span","",a.hp+"/"+a.maxHp));n.title=def.name;roster.append(n)}
 const relics=el("div","map-relics");for(const id of run.relics){const r=D.RELICS.find(x=>x.id===id);const n=el("span","relic-token","◇");n.title=r.name+" — "+r.text;relics.append(n)}bar.append(roster,relics,el("span","",run.victories+" victories"));app.append(bar);
 const drawRoutes=()=>{if(!lines.isConnected)return;const rect=map.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);lines.width=Math.round(rect.width*dpr);lines.height=Math.round(rect.height*dpr);const ctx=lines.getContext("2d");ctx.scale(dpr,dpr);const anchor=node=>{const a=map.querySelector('[data-node="'+node.id+'"]').getBoundingClientRect();return [a.left-rect.left+a.width/2,a.top-rect.top+a.height/2]};for(let i=0;i<run.map.length-1;i++)for(const a of run.map[i])for(const b of run.map[i+1])if(b.type==="boss"||Math.abs(a.col-b.col)<=1){const [x,y]=anchor(a),[u,v]=anchor(b);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=run.path.includes(a.id)&&available.has(b.id)?"#eac88ad0":run.path.includes(a.id)&&run.path.includes(b.id)?"#90c9a9":"#aebbbb32";ctx.lineWidth=run.path.includes(a.id)?1.8:1;ctx.stroke();}};
 requestAnimationFrame(drawRoutes);if(typeof ResizeObserver!=="undefined"){mapObserver=new ResizeObserver(drawRoutes);mapObserver.observe(map);}
}
function meter(value,max,cls=""){const p=el("progress",cls);p.value=value;p.max=max;return p;}
const effectInfo={damage:["⚔","Damage"],block:["⛨","Guard"],heal:["♥","Heal"],poison:["☠","Venom"],burn:["♨","Scorch"],weak:["▼","Frailty"],draw:["▥","Draw"],energy:["ϟ","Aether"],might:["✦","Might"],focus:["✧","Focus"],self:["−♥","Self damage"]};
function renderCard(c,onClick,preview=false){
 const id=typeof c==="string"?c:c.id,data=typeof c==="string"?D.CARDS[c]:D.cardData(c),n=el(onClick?"button":"article","card "+data.type.toLowerCase()+" "+data.rarity+(preview?" preview":""));
 if(onClick){n.type="button";n.onclick=onClick;}
 n.title=data.name+" — "+data.text;n.setAttribute("aria-label",data.name+", "+data.cost+" Aether. "+data.text);
 const top=el("div","card-top");top.append(el("span","cost",String(data.cost)),el("span","card-rarity",data.rarity.toUpperCase()),el("span","card-kind",data.type==="Strike"?"⚔":data.type==="Guard"?"⛨":data.type==="Spell"?"✧":"◇"));n.append(top,cardArt(id,data.art,"card-art"),el("h3","",data.name));
 const effects=el("div","card-effects");for(const [k,[icon,label]] of Object.entries(effectInfo))if(data.effects[k]){const e=el("span","effect "+k,icon+" "+data.effects[k]);e.title=label+(data.effects.all&&["damage","poison","burn","weak"].includes(k)?" (all enemies)":"");effects.append(e)}n.append(effects);
 if(preview)n.append(el("p","card-text",data.text));const kind=D.targetKind(c);n.append(el("span","card-type",kind==="enemy"?(data.effects.all?"ALL ENEMIES":"ENEMY"):kind==="party"?"PARTY":"SELF"));return n;
}
function clearDrag(){
 if(!drag)return;drag.ghost?.remove();drag.card?.classList.remove("drag-source");document.querySelectorAll(".drop-valid,.drop-hot").forEach(n=>n.classList.remove("drop-valid","drop-hot"));document.body.classList.remove("card-dragging");drag=null;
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
  drag.moved=true;const ghost=drag.card.cloneNode(true),r=drag.card.getBoundingClientRect();ghost.disabled=false;ghost.classList.add("drag-ghost");ghost.style.width=r.width+"px";ghost.style.height=r.height+"px";document.body.append(ghost);drag.ghost=ghost;drag.card.classList.add("drag-source");document.body.classList.add("card-dragging");
  for(const n of document.querySelectorAll("[data-drop-target]"))if(drag.valid.has(n.dataset.dropTarget))n.classList.add("drop-valid");
 }
 drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";
 document.querySelectorAll(".drop-hot").forEach(n=>n.classList.remove("drop-hot"));
 const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-drop-target]");if(hit&&drag.valid.has(hit.dataset.dropTarget))hit.classList.add("drop-hot");
}
function finishDrag(e,cancel=false){
 if(!drag||drag.ptr!==e.pointerId)return;
 const d=drag,hit=!cancel&&d.moved?document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-drop-target]"):null,id=hit?.dataset.dropTarget;
 clearDrag();try{if(d.card.hasPointerCapture(e.pointerId))d.card.releasePointerCapture(e.pointerId)}catch(_){}
 if(d.moved){suppressClickUntil=performance.now()+280;if(!cancel&&id&&d.valid.has(id))play(d.uid,id);else if(!cancel)notify("No valid target — card returned");}
}
function play(uid,target){
 if(animating||run?.phase!=="battle")return;
 const c=run.battle.hand.find(x=>x.uid===uid),data=c&&D.cardData(c),actual=target??(data&&D.targetKind(c)==="enemy"?run.battle.target:"hero");
 if(!D.play(run,uid,target)){notify("Not enough Aether, or no valid target.");return;}
 save();render();
 if(run.phase==="battle"){
  const n=[...document.querySelectorAll("[data-drop-target]")].find(x=>x.dataset.dropTarget===actual);
  if(n){n.classList.add(D.targetKind(c)==="enemy"?"hit-effect":"buff-effect");const f=el("span","floating-effect",D.targetKind(c)==="enemy"?(data.effects.damage?"−"+data.effects.damage:"✧"):"✧");n.append(f);setTimeout(()=>{n.classList.remove("hit-effect","buff-effect");f.remove()},650);}
 }
 if(data)notify(data.name);
}
function endTurn(){if(animating||run?.phase!=="battle")return;animating=true;document.querySelector(".arena")?.classList.add("enemy-phase");setTimeout(()=>{D.endTurn(run);animating=false;update();},260);}
function unitStatuses(values){const n=el("div","statuses");for(const [k,v] of Object.entries(values))if(v){const [icon,label]=effectInfo[k]||["✧",k];const item=el("span","status "+k,icon+" "+v);item.title=label;n.append(item)}return n;}
function renderBattle(){
 app.className="battle-screen";const b=run.battle,h=D.hero(run);
 const intro=el("div","battle-top");intro.append(el("div","eyebrow","CHAMBER "+(run.floor+1)+" · "+D.TYPES[run.room.type].name.toUpperCase()),el("div","round","ROUND "+b.turn+" · YOUR MOVE"));app.append(intro);
 const arena=el("section","arena"),party=el("div","party-group");
 const player=el("div","combatant player");player.style.setProperty("--hero",h.color);player.dataset.dropTarget="hero";player.setAttribute("aria-label",h.name+" · party target");
 const plabel=el("div","fighter-label");plabel.append(el("h2","",h.name));player.append(plabel,sprite(h.art,"player-art"));
 const hp=el("div","hp-readout");hp.append(meter(run.hp,run.maxHp,"health"),el("strong","",run.hp+" / "+run.maxHp));player.append(hp,unitStatuses({block:b.block,might:b.might,focus:b.focus}));party.append(player);
 for(const a of run.allies){
  const def=D.ALLIES.find(x=>x.id===a.id),f=el("div","combatant ally"+(a.hp===0?" down":""));f.style.setProperty("--hero",def.color);if(a.hp>0)f.dataset.dropTarget=a.uid;f.setAttribute("aria-label",def.name+" · "+a.hp+" HP");
  f.append(el("h2","ally-name",def.name),sprite(def.art,"ally-art"));
  const hp=el("div","hp-readout");hp.append(meter(a.hp,a.maxHp,"health ally-health"),el("strong","",a.hp+" / "+a.maxHp));f.append(hp,unitStatuses({block:a.block,might:a.might,focus:a.focus}));const intent=el("span","ally-intent",a.hp===0?"FALLEN":"✦ "+def.role.toUpperCase());intent.title=def.skill;f.append(intent);party.append(f);
 }
 arena.append(party);
 const center=el("div","arena-center");center.append(el("div","versus","✧"));arena.append(center);
 const foes=el("div","foe-group");
 for(const e of b.enemies){
  const dead=e.hp===0;const f=button("","combatant enemy"+(e.uid===b.target?" targeted":"")+(dead?" slain":""),()=>{if(D.selectTarget(run,e.uid)){save();render()}});f.disabled=dead;if(!dead)f.dataset.dropTarget=e.uid;f.setAttribute("aria-pressed",String(e.uid===b.target));f.setAttribute("aria-label",e.name+" "+e.hp+" HP");
  const [kind,power]=D.intent(e),targetName=D.displayName(run,D.intentTarget(run,e)),intent=el("div","intent "+kind,(kind==="attack"?"⚔ ":kind==="guard"?"⛨ ":"✧ ")+power+(kind==="guard"?"":" → "+targetName));intent.title=kind+" "+power+(kind==="guard"?"":" targeting "+targetName);
  f.append(intent,sprite(e.art,"enemy-art"),el("h2","",e.name));
  const ep=el("div","hp-readout");ep.append(meter(e.hp,e.maxHp,"health enemy-health"),el("strong","",e.hp+" / "+e.maxHp));f.append(ep,unitStatuses({block:e.block,poison:e.poison,burn:e.burn,weak:e.weak}));if(e.uid===b.target&&!dead)f.append(el("span","target-caption","◎"));foes.append(f);
 }
 arena.append(foes);app.append(arena);
 const shelf=el("section","battle-shelf"),tools=el("div","combat-tools"),aether=el("div","aether");aether.append(el("div","aether-orb",String(b.energy)),el("div","", "AETHER"));const counts=el("div","pile-counts");counts.append(button("▤ "+b.draw.length,"pile",()=>{openPile("Draw pile",b.draw)}),button("▱ "+b.discard.length,"pile",()=>{openPile("Discard pile",b.discard)}));tools.append(aether,counts);shelf.append(tools);
 const hand=el("div","hand");hand.style.setProperty("--hand-count",Math.max(1,b.hand.length));
 b.hand.forEach((c,i)=>{const card=renderCard(c,()=>{if(performance.now()>=suppressClickUntil)play(c.uid)});card.disabled=D.cardData(c).cost>b.energy||animating;card.dataset.cardUid=c.uid;card.dataset.targetKind=D.targetKind(c);card.append(el("span","shortcut",String((i+1)%10)));card.addEventListener("pointerdown",e=>initiateDrag(e,card,c));card.addEventListener("pointermove",moveDrag);card.addEventListener("pointerup",e=>finishDrag(e));card.addEventListener("pointercancel",e=>finishDrag(e,true));hand.append(card)});
 if(!b.hand.length)hand.append(el("div","empty-hand","End your turn"));shelf.append(hand);
 const actions=el("div","battle-actions");actions.append(button("END TURN  »","primary end-turn",()=>endTurn()),button("Log","ghost",()=>{pagedList("Battle log",b.log,7,m=>el("p","",m),"journal")}));shelf.append(actions);app.append(shelf);
 const info=el("div","battle-info");info.append(el("span","","Drag cards onto targets · 1–0 quick cast"),el("span","",b.log[0]||""));app.append(info);
}
function openPile(title,pile){pagedList(title,pile,pageSize(),c=>renderCard(c,null,true))}
function renderReward(){app.className="room-screen";app.append(heading("ENCOUNTER CLEARED","Victory spoils","Choose one card to enrich your deck, or continue without one."));const r=run.reward,summary=el("div","reward-summary");summary.append(el("strong","","◈ +"+r.gold+" embers"),el("span","",r.relic?"Relic earned: "+D.RELICS.find(x=>x.id===r.relic).name:""));app.append(summary);const list=el("div","reward-grid");for(const id of r.cards)list.append(renderCard(id,()=>{D.reward(run,id);update()}));app.append(list,button("Skip reward  →","ghost centered",()=>{D.reward(run);update()}));}
function renderCamp(){app.className="room-screen";app.append(heading("SANCTUM","Rest or temper","Restore your party or improve a card."));const grid=el("div","room-options");const rest=button("","room-option",()=>{D.rest(run);update()});rest.append(el("span","room-icon","♨"),el("h2","","Rest"),el("p","","+"+Math.ceil(run.maxHp*.3)+" HP · restore allies"));const up=button("","room-option",()=>{pagedList("Temper a card",run.deck.filter(x=>!x.up),pageSize(),c=>renderCard({...c,up:true},()=>{if(D.upgrade(run,c.uid)){$("modal").close();update()}},true))});up.append(el("span","room-icon","⚒"),el("h2","","Temper"),el("p","","Upgrade one card"));grid.append(rest,up);app.append(grid);}
function renderShop(){app.className="room-screen";app.append(heading("THE BAZAAR","The traveling collector","Trade 45 embers for a card. You have "+run.gold+" embers."));const list=el("div","reward-grid");for(const id of run.shop){const c=renderCard(id,()=>{if(D.buy(run,id))update();else notify("Not enough embers.");});c.disabled=run.gold<45;c.append(el("span","price","◈ 45"));list.append(c);}app.append(list,button("Leave bazaar  →","primary centered",()=>{D.exitShop(run);update()}));}
function renderCache(){app.className="room-screen";const r=D.RELICS.find(r=>r.id===run.cache);app.append(heading("RELIC VAULT","Something lost returns","Ancient power stirs in the chamber."));const n=el("div","relic-panel");n.append(el("span","relic-icon","◇"),el("h2","",r?.name||"Ember reserve"),el("p","",r?.text||"+30 embers."),button("Claim treasure","primary",()=>{D.claim(run);update()}));app.append(n);}
function renderEnd(){app.className="room-screen";const won=run.phase==="victory";app.append(heading(won?"THE DAWN RETURNS":"THE DARKNESS CLAIMS YOU",won?"Citadel reclaimed":"Your flame fades",won?"You defeated the Sunless Regent.":"Every lost flame teaches the next."));const n=el("div","relic-panel");n.append(art(D.hero(run).art,"end-portrait"),el("h2","",D.hero(run).name),el("p","",run.victories+" encounters won · "+run.deck.length+" cards · "+run.relics.length+" relics"),button("Choose another champion","primary",()=>{view="select";render()}));app.append(n);}
function render(){clearDrag();document.body.dataset.phase=view==="select"?"select":run?.phase||"select";if(mapObserver){mapObserver.disconnect();mapObserver=null;}renderTopbar();app.replaceChildren();if(view==="select"||!run){document.documentElement.style.removeProperty("--room-scene");renderSelect();return;}const screens={map:renderMap,battle:renderBattle,reward:renderReward,camp:renderCamp,shop:renderShop,cache:renderCache,victory:renderEnd,defeat:renderEnd};screens[run.phase]?.();if(window.DUSK_ROOM_ART){const room=run.phase==="map"?"map":run.phase==="battle"?run.room?.type:run.phase;const uri=window.DUSK_ROOM_ART[room];if(uri)document.documentElement.style.setProperty("--room-scene","url("+uri+")");else document.documentElement.style.removeProperty("--room-scene");}}
document.addEventListener("keydown",e=>{if(view!=="run"||run?.phase!=="battle"||$("modal").open||e.repeat||["INPUT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.code==="Space"){if(document.activeElement?.tagName==="BUTTON")return;e.preventDefault();endTurn();}else if(/^[0-9]$/.test(e.key)){const i=(Number(e.key)+9)%10;const c=run.battle.hand[i];if(c)play(c.uid);}});
render();

})();
