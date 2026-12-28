(()=>{
"use strict";
const D=Duskbound, $=id=>document.getElementById(id), app=$("app");
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const button=(text,cls,fn)=>{const n=el("button",cls,text);n.type="button";n.onclick=fn;return n};
let selected=0,run=null,view="select",upgradeMode=false,flashTimer=null,animating=false,mapObserver=null;
const saved=()=>{try{const s=JSON.parse(localStorage.getItem("duskbound-run"));return D.validSave(s)?s:null}catch(_){return null}};
const save=()=>{try{if(run)localStorage.setItem("duskbound-run",JSON.stringify(run));}catch(_){}};
const art=(index,cls="")=>{let n=el("div","art "+cls);n.style.setProperty("--ax",((index%4)*100/3)+"%");n.style.setProperty("--ay",(Math.floor(index/4)*100/3)+"%");n.dataset.art=index;if(window.DUSK_ART?.tiles?.[index]){n.style.backgroundImage="url("+window.DUSK_ART.tiles[index]+")";n.style.backgroundSize="cover";n.style.backgroundPosition="center"}return n};
if(window.DUSK_ART?.atlas)document.documentElement.style.setProperty("--atlas","url("+window.DUSK_ART.atlas+")");
if(window.DUSK_ART?.scene)document.documentElement.style.setProperty("--scene","url("+window.DUSK_ART.scene+")");
function notify(text){const n=$("toast");n.textContent=text;n.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>n.hidden=true,2300);}
function renderTopbar(){
 const active=!!run&&view!=="select";
 ["nav-journey","nav-deck","nav-journal"].forEach(id=>$(id).hidden=!active);
 const stats=$("run-stats");stats.replaceChildren();
 if(active){for(const [icon,label,value] of [["♥","Vitality",run.hp+"/"+run.maxHp],["◈","Embers",run.gold],["⌁","Chamber",Math.min(run.floor+1,8)+"/8"]]){const n=el("div","stat");n.append(el("span","stat-icon",icon),el("span","stat-label",label),el("strong","",String(value)));stats.append(n);}}
}
function update(){save();render();}
function openModal(title,content){$("modal-title").textContent=title;$("modal-body").replaceChildren(content);if(!$("modal").open)$("modal").showModal();}
$("close").onclick=()=>$("modal").close();
$("settings").onclick=()=>{
 const body=el("div","help");
 for(const [title,desc] of [["Choose a champion","Each of the six champions has a special passive and a unique ten-card starter deck."],["Explore the citadel","Choose a connected chamber. Fight enemies, discover relics, rest, or buy new cards."],["Play your hand","Cards consume Aether; attack and debuff cards use the selected enemy. Select targets directly. Draw five cards each turn. The next enemy action is visible above it."],["Survive","Guard absorbs ordinary damage until your next turn. Venom and Scorch tick at the enemy turn; Frailty reduces attack damage. Focus boosts spells, Might boosts strikes."],["Keyboard","1–0 play corresponding hand cards. Space ends the turn. Escape closes dialogs."]]){const box=el("section");box.append(el("h3","",title),el("p","",desc));body.append(box);}
 openModal("Field guide",body);
};
$("home").onclick=e=>{e.preventDefault();view="select";render()};
$("nav-journey").onclick=()=>{view="run";render()};
$("nav-deck").onclick=()=>showDeck();
$("nav-journal").onclick=()=>{const x=el("div","journal");if(!run.history.length)x.append(el("p","","Your journey has not yet begun."));for(const line of run.history)x.append(el("p","",line));if(run.relics.length){x.append(el("h3","","Relics"));for(const id of run.relics){const r=D.RELICS.find(x=>x.id===id);x.append(el("p","",r.name+" — "+r.text));}}openModal("Expedition journal",x)};
function showDeck(){const grid=el("div","card-grid");for(const c of run.deck)grid.append(renderCard(c,null,true));openModal("Your deck · "+run.deck.length+" cards",grid)}
function renderSelect(){
 app.className="selection";
 const h=D.HEROES[selected], page=el("section","selection-page");
 const heading=el("div","selection-heading");heading.append(el("div","eyebrow","THE EIGHT CHAMBERS"),el("h1","","Choose your champion"),el("p","","Six souls. One dying citadel. Craft a deck capable of reclaiming the light."));page.append(heading);
 const board=el("div","selection-body"),stage=el("div","champion-stage");stage.style.setProperty("--hero",h.color);
 const big=art(h.art,"champion-portrait");stage.append(big);const plaque=el("div","champion-plaque");plaque.append(el("span","eyebrow",h.tag.toUpperCase()+" ARCHETYPE"),el("h2","",h.name),el("div","champion-title",h.title),el("p","",h.desc));stage.append(plaque);
 const right=el("div","champion-control");const tabs=el("div","roster");
 D.HEROES.forEach((v,i)=>{const b=button("","hero-tile"+(i===selected?" chosen":""),()=>{selected=i;render()});b.style.setProperty("--hero",v.color);b.setAttribute("aria-label",v.name+" — "+v.title);b.setAttribute("aria-pressed",i===selected);b.append(art(v.art,"roster-art"),el("strong","",v.name),el("small","",v.tag));tabs.append(b);});right.append(tabs);
 const detail=el("div","champion-detail");detail.style.setProperty("--hero",h.color);const dl=el("div","trait-row");
 const health=el("div","trait");health.append(el("span","","♥ VITALITY"),el("strong","",String(h.hp)));const deck=el("div","trait");deck.append(el("span","","▥ STARTER DECK"),el("strong","","10"));dl.append(health,deck);
 detail.append(dl,el("div","passive-label","✧ SIGNATURE TRAIT"),el("p","passive",h.passive));
 const previews=el("div","signature-cards");for(const id of [...new Set(h.deck)].slice(-3)){const c=D.CARDS[id],n=el("div","signature-card");n.append(art(c.art),el("span","",c.name));previews.append(n);}detail.append(previews);
 const start=button("BEGIN EXPEDITION  ↗","primary start",()=>{const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat"){const b=el("div","confirm");b.append(el("p","","A saved expedition exists. Starting over replaces it."),button("Start a new expedition","primary",()=>{$("modal").close();begin(h.id)}));openModal("Begin anew?",b);}else begin(h.id)});detail.append(start);
 const old=saved();if(old&&old.phase!=="victory"&&old.phase!=="defeat")detail.append(button("Continue saved expedition · "+D.hero(old).name,"ghost continue",()=>{run=old;view="run";render()}));right.append(detail);board.append(stage,right);page.append(board);app.append(page);
}
function begin(id){run=D.createRun(id);view="run";upgradeMode=false;update()}
function heading(kicker,title,sub){const x=el("div","screen-heading");x.append(el("span","eyebrow",kicker),el("h1","",title),el("p","",sub));return x;}
function renderMap(){
 app.className="map-screen";app.append(heading("EXPEDITION ROUTE","The Ember Citadel","Select a connected chamber. The deeper you go, the more dangerous the guardians."));
 const wrap=el("div","route-layout"),map=el("div","route-board"),lines=el("canvas","route-lines");lines.setAttribute("aria-hidden","true");map.append(lines);
 const classes={battle:"",elite:"elite",camp:"camp",shop:"shop",cache:"cache",boss:"boss"};
 const available=new Set(D.available(run).map(n=>n.id));
 // Lines use CSS grid cells and visible connections; connections are a data-driven HTML network, not copied art.
 for(const row of run.map){
   const lane=el("div","route-row");lane.append(el("div","chamber-number",String(row[0].row+1).padStart(2,"0")));
   for(const node of row){const t=D.TYPES[node.type],p=run.path.includes(node.id),valid=available.has(node.id);const b=button("","route-node "+classes[node.type]+(p?" visited":"")+(valid?" reachable":""),()=>{if(D.enter(run,node.id)){upgradeMode=false;update()}});b.disabled=!valid;b.dataset.node=node.id;b.title=t.name;b.setAttribute("aria-label","Chamber "+(node.row+1)+", "+t.name+(p?", visited":""));b.append(el("span","route-glyph",t.icon),el("span","route-name",t.name));if(p)b.append(el("span","check","✓"));lane.append(b);}
   if(row.length===1)lane.classList.add("final-row");map.append(lane);
 }
 const sidebar=el("aside","map-guide");const h=D.hero(run);sidebar.append(art(h.art,"map-portrait"),el("h2","",h.name),el("p","muted",h.title));
 const hbar=el("progress","health");hbar.value=run.hp;hbar.max=run.maxHp;sidebar.append(hbar,el("p","map-hp",run.hp+" / "+run.maxHp+" HP"),el("h3","","Chamber guide"));
 Object.entries(D.TYPES).forEach(([type,t])=>{const n=el("div","guide-item");n.append(el("span","guide-icon "+type,t.icon),el("span","",t.name));sidebar.append(n);});
 if(run.relics.length){sidebar.append(el("h3","","Relics"));for(const id of run.relics){const r=D.RELICS.find(x=>x.id===id);const n=el("div","guide-item");n.append(el("span","guide-icon","◇"),el("span","",r.name));n.title=r.text;sidebar.append(n)}}sidebar.append(el("p","muted","Your expedition is saved locally as you play."));wrap.append(map,sidebar);app.append(wrap);
 const drawRoutes=()=>{if(!lines.isConnected)return;const rect=map.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);lines.width=Math.round(rect.width*dpr);lines.height=Math.round(rect.height*dpr);const ctx=lines.getContext("2d");ctx.scale(dpr,dpr);const anchor=(node,end)=>{const a=map.querySelector('[data-node="'+node.id+'"]').getBoundingClientRect();return [a.left-rect.left+a.width/2,(end?a.bottom:a.top)-rect.top]};for(let i=0;i<run.map.length-1;i++)for(const a of run.map[i])for(const b of run.map[i+1])if(b.type==="boss"||Math.abs(a.col-b.col)<=1){const [x,y]=anchor(a,true),[u,v]=anchor(b,false);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=run.path.includes(a.id)&&available.has(b.id)?"#eac88aa0":run.path.includes(a.id)&&run.path.includes(b.id)?"#90c9a9":"#aebbbb3a";ctx.lineWidth=run.path.includes(a.id)?1.8:1;ctx.stroke();}};
 requestAnimationFrame(drawRoutes);if(typeof ResizeObserver!=="undefined"){mapObserver=new ResizeObserver(drawRoutes);mapObserver.observe(map);}

}
function meter(value,max,cls=""){const p=el("progress",cls);p.value=value;p.max=max;return p;}
function renderCard(c,onClick,preview=false){
 const data=typeof c==="string"?D.CARDS[c]:D.cardData(c),n=el(onClick?"button":"article","card "+data.type.toLowerCase()+" "+data.rarity+(preview?" preview":""));
 if(onClick){n.type="button";n.onclick=onClick;}
 const top=el("div","card-top");top.append(el("span","cost",String(data.cost)),el("span","card-rarity",data.rarity.toUpperCase()),el("span","card-kind",data.type==="Strike"?"⚔":data.type==="Guard"?"⛨":data.type==="Spell"?"✧":"◇"));n.append(top,art(data.art,"card-art"),el("h3","",data.name),el("p","card-text",data.text),el("span","card-type",data.type));return n;
}
function play(uid){if(animating||run?.phase!=="battle")return;const c=run.battle.hand.find(x=>x.uid===uid),data=c&&D.cardData(c);if(!D.play(run,uid)){notify("Not enough Aether, or no valid target.");return;}const target=run.battle?.target;save();render();if(run.phase==="battle"){const arena=document.querySelector(".arena");arena?.classList.add("impact");setTimeout(()=>arena?.classList.remove("impact"),400);}if(data)notify(data.name);}
function endTurn(){if(animating||run?.phase!=="battle")return;animating=true;document.querySelector(".arena")?.classList.add("enemy-phase");setTimeout(()=>{D.endTurn(run);animating=false;update();},260);}
function renderBattle(){
 app.className="battle-screen";const b=run.battle,h=D.hero(run);
 const intro=el("div","battle-top");intro.append(el("div","eyebrow","CHAMBER "+(run.floor+1)+"  /  "+D.TYPES[run.room.type].name.toUpperCase()),el("div","round","ROUND "+b.turn+" · YOUR MOVE"));app.append(intro);
 const arena=el("section","arena"),player=el("div","combatant player");player.style.setProperty("--hero",h.color);
 const plabel=el("div","fighter-label");plabel.append(el("span","eyebrow",h.title.toUpperCase()),el("h2","",h.name));player.append(plabel,art(h.art,"fighter-art player-art"));
 const hp=el("div","hp-readout");hp.append(meter(run.hp,run.maxHp,"health"),el("strong","",run.hp+" / "+run.maxHp+" HP"));player.append(hp);
 const buffs=el("div","statuses");for(const [name,n] of [["Guard",b.block],["Might",b.might],["Focus",b.focus]])if(n)buffs.append(el("span","status",name+" "+n));player.append(buffs);arena.append(player);
 const center=el("div","arena-center");center.append(el("div","versus","✧"),el("span","eyebrow","THE ECLIPSE"));arena.append(center);
 const foes=el("div","foe-group");
 for(const e of b.enemies){const dead=e.hp===0;const f=button("","combatant enemy"+(e.uid===b.target?" targeted":"")+(dead?" slain":""),()=>{if(D.selectTarget(run,e.uid)){save();render()}});f.disabled=dead;f.setAttribute("aria-pressed",String(e.uid===b.target));f.setAttribute("aria-label",e.name+" "+e.hp+" HP");const [kind,power]=D.intent(e);const intent=el("div","intent "+kind,(kind==="attack"?"⚔ "+power:kind==="guard"?"⛨ "+power:"✧ "+power)+" "+(kind==="attack"?"ATTACK":kind==="guard"?"GUARD":"DRAIN"));f.append(intent,art(e.art,"fighter-art"),el("h2","",e.name));
 const ep=el("div","hp-readout");ep.append(meter(e.hp,e.maxHp,"health enemy-health"),el("strong","",e.hp+" / "+e.maxHp+" HP"));f.append(ep);
 const statuses=el("div","statuses");for(const [name,value] of [["Guard",e.block],["Venom",e.poison],["Scorch",e.burn],["Frailty",e.weak]])if(value)statuses.append(el("span","status",name+" "+value));f.append(statuses);if(e.uid===b.target&&!dead)f.append(el("span","target-caption","◎ TARGETED"));foes.append(f);}
 arena.append(foes);app.append(arena);
 const shelf=el("section","battle-shelf"),tools=el("div","combat-tools"),aether=el("div","aether");aether.append(el("div","aether-orb",String(b.energy)),el("div","", "AETHER"));const counts=el("div","pile-counts");counts.append(button("▤  DRAW "+b.draw.length,"pile",()=>{openPile("Draw pile",b.draw)}),button("▱  DISCARD "+b.discard.length,"pile",()=>{openPile("Discard pile",b.discard)}));tools.append(aether,counts);shelf.append(tools);
 const hand=el("div","hand");b.hand.forEach((c,i)=>{const card=renderCard(c,()=>play(c.uid));card.disabled=D.cardData(c).cost>b.energy||animating;card.append(el("span","shortcut",String((i+1)%10)));hand.append(card)});if(!b.hand.length)hand.append(el("div","empty-hand","No cards remaining. End your turn."));shelf.append(hand);
 const actions=el("div","battle-actions");actions.append(button("END TURN  »","primary end-turn",()=>endTurn()),button("Battle log","ghost",()=>{const l=el("div","journal");b.log.forEach(m=>l.append(el("p","",m)));openModal("Battle log",l)}));shelf.append(actions);app.append(shelf);
 const info=el("div","battle-info");info.append(el("span","","Select an enemy to target · 1–0 to play cards"),el("span","",b.log[0]||""));app.append(info);
}
function openPile(title,pile){const l=el("div","card-grid");if(!pile.length)l.append(el("p","","Empty"));for(const c of pile)l.append(renderCard(c,null,true));openModal(title,l);}
function renderReward(){app.className="room-screen";app.append(heading("ENCOUNTER CLEARED","Victory spoils","Choose one card to enrich your deck, or continue without one."));const r=run.reward,summary=el("div","reward-summary");summary.append(el("strong","","◈ +"+r.gold+" embers"),el("span","",r.relic?"Relic earned: "+D.RELICS.find(x=>x.id===r.relic).name:""));app.append(summary);const list=el("div","reward-grid");for(const id of r.cards)list.append(renderCard(id,()=>{D.reward(run,id);update()}));app.append(list,button("Skip reward  →","ghost centered",()=>{D.reward(run);update()}));}
function renderCamp(){app.className="room-screen";app.append(heading("SANCTUM","A breath in the dark","Rest by the embers, or temper one card for the road ahead."));const grid=el("div","room-options");const rest=button("","room-option",()=>{D.rest(run);update()});rest.append(el("span","room-icon","♨"),el("h2","","Rest"),el("p","","Recover "+Math.ceil(run.maxHp*.3)+" HP."));const up=button("","room-option",()=>{upgradeMode=!upgradeMode;render()});up.append(el("span","room-icon","⚒"),el("h2","","Temper"),el("p","","Permanently improve a card."));grid.append(rest,up);app.append(grid);if(upgradeMode){const cards=el("div","card-grid");for(const c of run.deck.filter(x=>!x.up)){cards.append(renderCard({...c,up:true},()=>{D.upgrade(run,c.uid);upgradeMode=false;update()}));}app.append(cards);}}
function renderShop(){app.className="room-screen";app.append(heading("THE BAZAAR","The traveling collector","Trade 45 embers for a card. You have "+run.gold+" embers."));const list=el("div","reward-grid");for(const id of run.shop){const c=renderCard(id,()=>{if(D.buy(run,id))update();else notify("Not enough embers.");});c.disabled=run.gold<45;c.append(el("span","price","◈ 45"));list.append(c);}app.append(list,button("Leave bazaar  →","primary centered",()=>{D.exitShop(run);update()}));}
function renderCache(){app.className="room-screen";const r=D.RELICS.find(r=>r.id===run.cache);app.append(heading("RELIC VAULT","Something lost returns","Ancient power stirs in the chamber."));const n=el("div","relic-panel");n.append(el("span","relic-icon","◇"),el("h2","",r?.name||"Ember reserve"),el("p","",r?.text||"+30 embers."),button("Claim treasure","primary",()=>{D.claim(run);update()}));app.append(n);}
function renderEnd(){app.className="room-screen";const won=run.phase==="victory";app.append(heading(won?"THE DAWN RETURNS":"THE DARKNESS CLAIMS YOU",won?"Citadel reclaimed":"Your flame fades",won?"You defeated the Sunless Regent.":"Every lost flame teaches the next."));const n=el("div","relic-panel");n.append(art(D.hero(run).art,"end-portrait"),el("h2","",D.hero(run).name),el("p","",run.victories+" encounters won · "+run.deck.length+" cards · "+run.relics.length+" relics"),button("Choose another champion","primary",()=>{view="select";render()}));app.append(n);}
function render(){if(mapObserver){mapObserver.disconnect();mapObserver=null;}renderTopbar();app.replaceChildren();if(view==="select"||!run){renderSelect();return;}const screens={map:renderMap,battle:renderBattle,reward:renderReward,camp:renderCamp,shop:renderShop,cache:renderCache,victory:renderEnd,defeat:renderEnd};screens[run.phase]?.();}
document.addEventListener("keydown",e=>{if(view!=="run"||run?.phase!=="battle"||$("modal").open||e.repeat||["INPUT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.code==="Space"){if(document.activeElement?.tagName==="BUTTON")return;e.preventDefault();endTurn();}else if(/^[0-9]$/.test(e.key)){const i=(Number(e.key)+9)%10;const c=run.battle.hand[i];if(c)play(c.uid);}});
render();

})();
