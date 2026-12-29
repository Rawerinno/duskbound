const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {spawn}=require("node:child_process"),os=require("node:os");
const root=path.resolve(__dirname,".."),directory=fs.mkdtempSync(path.join(os.tmpdir(),"duskbound-browser-"));
const server=spawn(process.env.PYTHON||"python",["launch.py","--no-browser","--port","0","--data-dir",directory],{cwd:root,stdio:"inherit"});
async function ready(){
 for(let n=0;n<100;n++){try{const info=JSON.parse(fs.readFileSync(path.join(directory,"launcher.json"),"utf8"));const url="http://127.0.0.1:"+info.port;const r=await fetch(url+"/api/launcher-health");if(r.ok&&(await r.json()).token===info.token)return url;}catch(_){}if(server.exitCode!==null)throw Error("Launcher exited early.");await new Promise(r=>setTimeout(r,100));}
 throw Error("Launcher did not start.");
}
const sizes=[{width:1440,height:900},{width:1366,height:768},{width:1280,height:720},{width:390,height:844}];
async function fits(page,selector,checkArtwork=false){
 if(checkArtwork)await page.mouse.move(20,65);
 for(const size of sizes){
  await page.setViewportSize(size);await page.waitForTimeout(100);
  const issue=await page.evaluate(({selector,checkArtwork})=>{
   const w=innerWidth,h=innerHeight,root=document.documentElement;
   if(root.scrollWidth>w+1||root.scrollHeight>h+1)return "document overflow "+root.scrollWidth+"x"+root.scrollHeight;
   for(const node of document.querySelectorAll(selector)){const r=node.getBoundingClientRect();if(r.width<1||r.height<1||r.top< -1||r.left< -1||r.bottom>h+1||r.right>w+1)return node.className+" outside viewport: "+JSON.stringify(r.toJSON());}
   if(checkArtwork){
    // Artwork is deliberately larger than its layout box; only interaction and HUD must stay inside the viewport.
    for(const sprite of document.querySelectorAll(".combatant:not(.slain):not(.down) .combat-sprite")){
     if(!sprite.offsetHeight||sprite.getBoundingClientRect().height/sprite.offsetHeight<1.12)return "combat artwork did not visibly expand: "+sprite.className;
     if(getComputedStyle(sprite).pointerEvents!=="none")return "oversized artwork intercepts input: "+sprite.className;
    }
    for(const control of document.querySelectorAll(".combatant[data-drop-target],.combatant[data-drop-target] .intent,.combatant[data-drop-target] .vital-gauge,.hand .card:not(:disabled),.end-turn")){
     const r=control.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y),expected=control.closest("[data-drop-target]")||control;
     if(!hit||!expected.contains(hit))return "combat target/controls obscured: "+control.className+" at "+x+","+y+" by "+hit?.className;
    }
   }
   return null;
  },{selector,checkArtwork});assert.equal(issue,null,`${size.width}x${size.height}: ${issue}`);
 }
 await page.setViewportSize(sizes[1]);
}
async function until(page,predicate,arg){
 for(let i=0;i<100;i++){if(await page.evaluate(predicate,arg))return;await page.waitForTimeout(100);}
 throw Error("Condition not reached: "+predicate.toString());
}
async function drag(page,card,target,valid){
 const c=await card.boundingBox(),t=await target.boundingBox();assert.ok(c&&t);
 await page.mouse.move(c.x+c.width/2,c.y+c.height/2);await page.mouse.down();
 await page.mouse.move(t.x+t.width/2,t.y+t.height/2,{steps:12});
 await page.locator(".drag-ghost").waitFor();
 assert.equal(await target.evaluate(n=>n.classList.contains("drop-hot")),valid);
 await page.mouse.up();await page.waitForTimeout(350);await until(page,()=>!document.body.classList.contains("resolving"));
 assert.equal(await page.locator(".drag-ghost").count(),0);
}
// A frame-by-frame observer catches both the historical wholesale rerender and a hidden hand.
async function watchHand(page,survivors){
 await page.evaluate(ids=>{
  const cards=ids.map(uid=>document.querySelector('.hand [data-card-uid="'+uid+'"]'));
  if(cards.some(x=>!x))throw Error("Hand regression fixture missing card");
  const centers=()=>cards.map(c=>{const r=c.closest(".hand-slot").getBoundingClientRect();return r.left+r.width/2});
  const watch={cards,ids,start:centers(),positions:[],failure:null,resolving:false,frames:0,active:true};
  const frame=()=>{
   if(!watch.active)return;
   watch.frames++;watch.resolving||=document.body.classList.contains("resolving");
   for(const [i,card] of cards.entries()){
    if(!card.isConnected||document.querySelector('.hand [data-card-uid="'+ids[i]+'"]')!==card){watch.failure??="surviving card node removed/recreated: "+ids[i];continue;}
    let opacity=1,visible=true;
    for(let n=card;n&&n!==document.body;n=n.parentElement){const css=getComputedStyle(n);opacity*=Number(css.opacity);if(css.visibility!=="visible"||css.display==="none")visible=false;}
    if(!visible||opacity<.45||!card.getBoundingClientRect().height)watch.failure??="surviving card disappeared: "+ids[i]+" (opacity "+opacity+")";
   }
   if(!watch.failure)watch.positions.push(centers());requestAnimationFrame(frame);
  };
  window.handWatch=watch;requestAnimationFrame(frame);
 },survivors);
}
async function inspectWatchedHand(page,{moves=false}={}){
 await page.waitForTimeout(400);
 const result=await page.evaluate(()=>{
  const watch=window.handWatch;watch.active=false;
  const hand=document.querySelector(".hand"),r=hand.getBoundingClientRect(),slots=[...hand.querySelectorAll(".hand-slot")].map(x=>x.getBoundingClientRect());
  return {failure:watch.failure,resolving:watch.resolving,frames:watch.frames,start:watch.start,positions:watch.positions,
    final:watch.cards.map(c=>{const b=c.closest(".hand-slot").getBoundingClientRect();return b.left+b.width/2}),
    centering:Math.abs((slots[0].left+slots.at(-1).right)/2-(r.left+r.right)/2)};
 });
 assert.equal(result.failure,null);assert.ok(result.resolving&&result.frames>=3,"observed the hand during actual combat animation");
 assert.ok(result.centering<5,"surviving hand is centered: "+result.centering);
 if(moves){
  const first=result.start[0],last=result.final[0];assert.ok(Math.abs(last-first)>25,"playing a card genuinely shifted the remaining cards");
  assert.ok(result.positions.some(row=>row[0]>Math.min(first,last)+4&&row[0]<Math.max(first,last)-4),"remaining cards slide through intermediate positions instead of instantly jumping");
 }
}
(async()=>{let browser,page;try{
 const url=await ready();browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});page=await browser.newPage({viewport:sizes[1]});const errors=[];page.on("pageerror",err=>{errors.push(String(err));console.error("PAGE ERROR:",err)});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("duskbound-run")));
 async function dismissReceipts(){for(let i=0;i<15&&(await state()).eventResult;i++){const previous=(await state()).eventResult.items?.length||0;await page.locator(".reveal-dismiss").click();await until(page,n=>{const r=JSON.parse(localStorage.getItem("duskbound-run")).eventResult;return !r||(r.items?.length||0)<n},previous);}assert.ok(!(await state()).eventResult);}

 async function resume(mutator){if(mutator)await page.evaluate(mutator);await page.reload();await page.getByRole("button",{name:/Continue saved expedition/}).click();}
 await page.addInitScript(()=>{window.soundPlays=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.soundPlays.push({src:this.src.slice(0,30),volume:this.volume,rate:this.playbackRate});return play.call(this);}});
 await page.goto(url);assert.deepEqual(errors,[]);await page.locator(".hero-tile").first().waitFor({timeout:10000});assert.equal(await page.locator(".hero-tile").count(),6);
 assert.match(await page.locator(".champion-portrait").evaluate(x=>getComputedStyle(x).backgroundImage),/data:image\/webp/);
 assert.equal(await page.locator(".ally-choice").count(),0);assert.equal(await page.locator(".quest-card").count(),0);assert.equal(await page.locator("#nav-quests").isVisible(),false);
 await fits(page,".hero-tile,.start,.champion-stage,.seed-input");fs.mkdirSync(path.join(root,"test-artifacts"),{recursive:true});await page.screenshot({path:path.join(root,"test-artifacts","champions-desktop.png")});
 await page.getByRole("button",{name:"Nymm — The Thornspeaker"}).click();assert.equal(await page.locator(".champion-plaque h2").textContent(),"Nymm");await page.locator("#seed-input").fill("3");
 await page.getByRole("button",{name:/BEGIN EXPEDITION/}).click();assert.equal(await page.locator(".route-node.reachable").count(),3);
 const initial=await state();assert.equal(initial.seed,3);assert.equal(initial.allies.length,0);assert.equal(Boolean(initial.relicRush),false);assert.equal(initial.relics.length,0);assert.equal(await page.locator(".route-node").count(),initial.map.flat().length);assert.equal(await page.locator(".route-node.loom").count(),1);assert.equal(await page.locator(".quest-card").count(),2);
 const scroll=page.locator(".map-scroll");
 await until(page,()=>document.querySelector(".map-scroll").scrollTop>0);
 assert.ok(await scroll.evaluate(n=>n.scrollHeight>n.clientHeight*2));
 assert.ok(await page.evaluate(()=>document.querySelector('[data-floor="0"]').offsetTop-document.querySelector('[data-floor="1"]').offsetTop>=100));
 const bottom=await scroll.evaluate(n=>n.scrollTop);
 await scroll.hover();await page.mouse.wheel(0,-400);await until(page,y=>document.querySelector(".map-scroll").scrollTop<y-20,bottom);
 await page.getByRole("button",{name:/Regent$/,exact:false}).first().click();await until(page,()=>document.querySelector(".map-scroll").scrollTop<=3);await page.screenshot({path:path.join(root,"test-artifacts","route-summit.png")});
 await fits(page,".map-scroll,.map-navigator,.map-footer");
 await page.getByRole("button",{name:/Current chamber/}).click();await until(page,()=>{const n=document.querySelector(".map-scroll"),r=n.getBoundingClientRect();return [...n.querySelectorAll(".route-node.reachable")].every(x=>{const b=x.getBoundingClientRect();return b.top>=r.top&&b.bottom<=r.bottom})});
 await page.screenshot({path:path.join(root,"test-artifacts","route-desktop.png")});
 await page.locator("#nav-quests").click();assert.equal(await page.locator("#modal .quest-card").count(),2);await page.locator("#close").click();
 await page.locator(".route-node.reachable").first().click();await page.locator(".hand .card").first().waitFor();assert.equal(await page.getByRole("button",{name:"Log",exact:true}).count(),0);assert.equal(await page.locator(".intent-value").count(),1);assert.equal(await page.locator(".intent-label").count(),1);assert.equal(await page.locator(".intent-target").count(),1);assert.ok(await page.locator(".hand .effect-icon").count()>0);assert.equal(await page.locator(".hand .card").count(),5);assert.equal(await page.locator(".enemy").count(),1);assert.equal(await page.locator(".ally").count(),0);
 assert.equal(await page.locator(".hand .card-rarity,.hand .card-kind,.hand .card-type").count(),0);assert.ok(await page.locator(".hand .effect-value").first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=19));
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await page.screenshot({path:path.join(root,"test-artifacts","first-battle-layout.png")});await page.locator(".enemy .status.poison").hover();await page.locator("#status-tooltip").waitFor({timeout:4000});assert.match(await page.locator("#status-tooltip").textContent(),/ignoring Guard/);assert.ok(await page.locator("#status-tooltip").isVisible());await page.mouse.move(20,65);
 await fits(page,".combatant,.hand .card,.end-turn,.aether-orb",true);await page.screenshot({path:path.join(root,"test-artifacts","battle-desktop.png")});
 const before=await state(),attack=page.locator(".hand [data-target-kind=enemy]:enabled").first();
 await attack.click();await page.keyboard.press("1");assert.deepEqual(await state(),before,"click and keyboard must not cast");
 await drag(page,attack,page.locator('[data-drop-target="hero"]'),false);assert.deepEqual(await state(),before);
 await drag(page,attack,page.locator('[data-drop-target="e0"]'),true);let after=await state();assert.equal(after.battle.energy,before.battle.energy-1);assert.ok(after.battle.enemies[0].poison>before.battle.enemies[0].poison);assert.ok(await page.evaluate(()=>window.soundPlays.length>0&&window.soundPlays.every(x=>x.volume<=0.21&&x.rate===1&&x.src.startsWith("data:audio/wav"))));
 // Controlled near-completion fixture: the actual guard action below earns the sentinel.
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.quests=[{id:"warder",progress:175,steps:[175,2],done:false},{id:"collector",progress:0,done:false}];s.battle.enemies[0].pattern=[["attack",10]];s.battle.enemies[0].step=0;s.battle.hand=[{id:"bond",uid:990,up:false},...s.battle.hand.slice(0,3)];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 const ward=page.locator('.hand [data-card-uid="990"]');assert.equal(await ward.count(),1);
 await drag(page,ward,page.locator('[data-drop-target="hero"]'),true);after=await state();assert.equal(after.battle.block,11);assert.equal(await page.locator(".player .hp-readout.shielded").count(),1);assert.equal(await page.locator(".player .guard-indicator .effect-value").textContent(),"11");
 await page.getByRole("button",{name:/END TURN/}).click();await page.locator(".round").filter({hasText:"ROUND 2"}).waitFor();assert.deepEqual((await state()).pendingAllies,["sentinel"]);assert.equal((await state()).allies.length,0);assert.equal(await page.locator(".ally").count(),0);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:998,up:false}];s.battle.energy=3;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('.hand [data-card-uid="998"]'),page.locator('[data-drop-target="e0"]'),true);await page.getByRole("button",{name:/Skip reward/}).click();await dismissReceipts();
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));Duskbound.available(s)[0].type="battle";localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.locator(".route-node.reachable").first().click();await page.locator(".ally .intent-value").waitFor();assert.equal((await state()).allies[0].id,"sentinel");assert.equal((await state()).pendingAllies.length,0);assert.match(await page.locator(".ally .intent-extra").textContent(),/2 Guard/);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.hand=[{id:"ward",uid:999,up:false},...s.battle.hand.slice(0,4)];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 const support=page.locator('.hand [data-card-uid="999"]');await drag(page,support,page.locator('[data-drop-target="ally-sentinel"]'),true);assert.equal((await state()).allies[0].block,6);assert.equal(await page.locator(".ally .hp-readout.shielded").count(),1);await fits(page,".combatant,.hand .card,.end-turn,.vital-gauge",true);
 await page.locator("#nav-deck").click();assert.equal(await page.locator("#modal .card").count(),8);await page.locator(".pagination button").last().click();assert.equal(await page.locator("#modal .card").count(),5);await page.locator("#close").click();
 await page.locator("#sound-toggle").click();assert.equal(await page.evaluate(()=>DuskSound.enabled()),false);await page.locator("#sound-toggle").click();assert.equal(await page.evaluate(()=>DuskSound.enabled()),true);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,"test-artifacts","battle-mobile.png")});await resume();assert.match(await page.locator(".round").textContent(),/ROUND 1/);
 // One unique elite sprite, plus the blue enemy guard bar and readable status.
 await page.setViewportSize(sizes[1]);await resume(()=>{const s=Duskbound.createRun("vela",5);const n=s.map.flat().find(x=>x.type==="elite");s.floor=n.row;s.path=[s.map[n.row-1].find(x=>x.next.includes(n.id)).id];Duskbound.enter(s,n.id);s.battle.enemies[0].block=18;s.battle.enemies[0].burn=3;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".elite-foe").count(),1);assert.equal(await page.locator(".enemy").count(),1);assert.equal(await page.locator(".enemy .hp-readout.shielded").count(),1);
 await page.locator(".enemy .status.burn").hover();assert.match(await page.locator("#status-tooltip").textContent(),/loses 2 stacks/);await page.screenshot({path:path.join(root,"test-artifacts","elite-status.png")});await page.mouse.move(20,65);
 // Elites secure a relic immediately, even if the card choice is skipped.
 await resume(()=>{const s=Duskbound.createRun("vela",17);s.demonRng=1234;s.map[0][0].type="elite";s.encounterBags={"citadel-elite":["justiciar"]};Duskbound.enter(s,"0-0");s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:981}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('[data-card-uid="981"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".reveal-relic").waitFor();const eliteReward=await state();assert.ok(eliteReward.reward.relicClaimed&&eliteReward.relics.includes(eliteReward.reward.relic));await page.locator(".reveal-relic").click();await page.getByRole("button",{name:/Skip reward/}).click();await dismissReceipts();assert.ok((await state()).relics.includes(eliteReward.reward.relic));
 // Seeded event and rare room fixtures still go through the public choice engine.
 await resume(()=>{const s=Duskbound.createRun("vela",5);s.act=1;s.demonRng=1234;const node=Duskbound.available(s)[0];node.type="event";Duskbound.enter(s,node.id);s.event="garden";s.hp=40;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.match(await page.locator(".event-content h1").textContent(),/Garden of Glass/);await fits(page,".event-choice,.event-panel");await page.screenshot({path:path.join(root,"test-artifacts","event-desktop.png")});
 await page.getByRole("button",{name:/Harvest the petals/}).click();let garden=await state();assert.equal(garden.hp,40);assert.equal(garden.phase,"map");assert.equal(garden.deck.filter(c=>c.up).length,2);assert.ok(!garden.omens?.length);assert.equal(await page.locator(".omen-open").count(),0);await page.locator(".event-receipt").waitFor();assert.equal(await page.locator(".receipt-row").filter({hasText:"Card modified"}).count(),2);await page.locator(".reveal-dismiss").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.demonRng=1234;Duskbound.available(s)[0].type="battle";localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.locator(".route-node.reachable").first().click();const encounter=await state();assert.ok(!encounter.battle.omenNames?.length);assert.equal(encounter.battle.might,0);assert.ok(encounter.battle.enemies.every(e=>e.aegis===0));assert.equal(await page.locator(".omen-open").count(),0);
 await resume(()=>{let s=Duskbound.createRun("vela",5);s.phase="loom";s.event="loom";s.room={type:"loom"};localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await fits(page,".event-choice,.event-panel");await page.screenshot({path:path.join(root,"test-artifacts","loom-desktop.png")});await page.getByRole("button",{name:/Weave the Eclipse Sigil/}).click();assert.ok((await state()).relics.includes("eclipse"));assert.equal((await state()).maxHp,68);await page.locator(".reveal-relic").waitFor();assert.match(await page.locator(".reveal-relic h3").textContent(),/Eclipse Sigil/);await page.screenshot({path:path.join(root,"test-artifacts","relic-reveal.png")});await page.locator(".reveal-relic").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);
 await resume(()=>{let s=Duskbound.createRun("vela",7);s.phase="event";s.event="echo";s.room={type:"event"};s.gold=50;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.getByRole("button",{name:/Buy an echo/}).click();await page.locator(".reveal-card").waitFor();assert.equal((await state()).deck.length,15);assert.equal((await state()).eventResult.items.length,2);assert.equal((await state()).gold,50);assert.ok(!(await state()).omens?.length);
 await page.screenshot({path:path.join(root,"test-artifacts","card-reveal.png")});await page.locator(".reveal-card").click();await until(page,()=>JSON.parse(localStorage.getItem("duskbound-run")).eventResult?.items?.length===1);
 await resume();await page.locator(".reveal-card").waitFor();await page.getByRole("button",{name:"Continue",exact:true}).click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);assert.equal((await state()).deck.length,15);
 // Alchemy belt and card fan: exercise real targeting and a full-belt victory.
 await page.setViewportSize(sizes[1]);await resume(()=>{const s=Duskbound.createRun("vela",13);Duskbound.enter(s,"0-0");s.potions=["crimson","aether","sunburst"];s.hp=30;s.battle.hand=[{id:"cleave",uid:801},{id:"ward",uid:802},{id:"flare",uid:803},{id:"resolve",uid:804},{id:"rally",uid:805}];s.battle.enemies[0].hp=50;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".potion-belt .potion-slot.filled").count(),3);
 await until(page,()=>[...document.querySelectorAll(".potion-slot img")].every(x=>x.complete&&x.naturalWidth>0));
 await page.locator('.potion-slot[data-slot="0"]').hover();assert.match(await page.locator("#status-tooltip").textContent(),/Crimson Draught/);
 await page.mouse.move(20,65);await fits(page,".combatant,.hand .card,.end-turn,.potion-belt,.relic-rail");
 const card=page.locator('.hand [data-card-uid="803"]');const rest=await card.boundingBox();await card.hover();await page.waitForTimeout(300);const raised=await card.boundingBox();assert.ok(raised.y<rest.y-15,"Card lifts on hover");
 await page.screenshot({path:path.join(root,"test-artifacts","alchemy-fanned-hand.png")});await page.mouse.move(20,65);
 await page.locator('.potion-slot[data-slot="0"]').click();assert.match(await page.locator("#modal-title").textContent(),/Crimson Draught/);
 await page.getByRole("button",{name:"Use on Vela"}).click();await until(page,()=>!document.body.classList.contains("resolving"));assert.equal((await state()).hp,46);assert.equal((await state()).potions[0],null);
 const energy=(await state()).battle.energy;await page.locator('.potion-slot[data-slot="1"]').click();await page.getByRole("button",{name:"Use on Vela"}).click();await until(page,()=>!document.body.classList.contains("resolving"));assert.equal((await state()).battle.energy,energy+2);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.potions=["serpent","frost","sunburst"];s.battle.enemies[0].hp=1;s.potionRng=0;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 // A potion kill uses the empty consumed slot; the drop is automatically awarded.
 await page.locator('.potion-slot[data-slot="2"]').click();await page.getByRole("button",{name:"Throw at all foes"}).click();await page.locator(".potion-spoil").waitFor();assert.equal((await state()).phase,"reward");assert.equal((await state()).reward.potion.claimed,true);await fits(page,".potion-spoil,.reward-grid .card");await page.screenshot({path:path.join(root,"test-artifacts","potion-drop.png")});
 await page.getByRole("button",{name:/Skip reward/}).click();await dismissReceipts();assert.equal(await page.locator(".map-footer .potion-slot.filled").count(),3);
 // Full belt: choose a specific slot to replace, with no duplicate awards.
 await resume(()=>{const s=Duskbound.createRun("vela",4);s.demonRng=1234;Duskbound.enter(s,"0-0");s.potions=["crimson","bastion","aether"];s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:811}];s.battle.energy=3;s.potionRng=0;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('.hand [data-card-uid="811"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".potion-swap").first().waitFor();assert.equal((await state()).reward.potion.claimed,false);await page.screenshot({path:path.join(root,"test-artifacts","potion-full-belt.png")});
 const drop=(await state()).reward.potion.id;await page.locator(".potion-swap").nth(1).click();assert.equal((await state()).potions[1],drop);assert.equal(await page.locator(".potion-swap").count(),0);await page.locator(".event-receipt").waitFor();assert.match(await page.locator(".event-receipt").textContent(),/Potion 2/);await page.locator(".reveal-dismiss").click();
 await page.getByRole("button",{name:/Skip reward/}).click();await dismissReceipts();
 // Actual final blow against Act I Regent opens its three legendary rewards.
 await page.setViewportSize(sizes[1]);await resume(()=>{const s=Duskbound.createRun("vela",13);s.floor=15;s.path=[s.map[14][0].id];Duskbound.enter(s,"15-0");s.relics=["amber","lantern","talisman"];s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:989}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".regent-foe").count(),1);assert.match(await page.locator(".regent-foe .intent-extra").textContent(),/ENRAGED/);assert.equal(await page.locator(".battle-top .rail-relic").count(),3);
 await page.locator('.rail-relic[data-relic="amber"]').hover();assert.match(await page.locator("#status-tooltip").textContent(),/Amber Heart/);await page.mouse.move(20,65);
 await drag(page,page.locator('.hand [data-card-uid="989"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".regent-reward").first().waitFor();assert.equal(await page.locator(".regent-reward").count(),3);assert.equal((await state()).phase,"regent");
 await fits(page,".regent-reward,.regent-heading,.next-realm");await page.screenshot({path:path.join(root,"test-artifacts","regent-rewards-desktop.png")});await page.setViewportSize(sizes[3]);await page.screenshot({path:path.join(root,"test-artifacts","regent-rewards-mobile.png")});await page.setViewportSize(sizes[1]);
 await page.locator(".regent-reward").first().click();assert.equal((await state()).act,1);assert.equal((await state()).floor,0);assert.match(await page.locator(".realm-heading h1").textContent(),/Mire of Glass/);assert.equal(await page.locator(".map-footer .rail-relic").count(),4);await page.locator(".reveal-relic").waitFor();await page.locator(".reveal-dismiss").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);await page.screenshot({path:path.join(root,"test-artifacts","mire-map.png")});
 await page.locator(".relic-open").click();assert.equal(await page.locator(".relic-detail").count(),4);await page.locator("#close").click();
 await page.locator(".route-node.reachable").first().click();assert.equal(await page.locator(".battle-top .rail-relic").count(),4);assert.equal((await state()).battle.energy,4);assert.ok(await page.evaluate(()=>Duskbound.ACTS[1].normal.some(e=>e.id===JSON.parse(localStorage.getItem("duskbound-run")).battle.enemies[0].id)));await page.screenshot({path:path.join(root,"test-artifacts","mire-battle.png")});
 // Last act scary Regent renders with its own artwork, arena and frenzy behavior.
 await resume(()=>{const s=Duskbound.createRun("vela",5);s.act=4;s.regentsDefeated=Duskbound.ACTS.slice(0,4).map(a=>a.regent.id);s.relics=["embercrown","mireheart","forgesoul","astralaegis"];s.floor=15;s.path=[s.map[14][0].id];Duskbound.enter(s,"15-0");s.battle.enemies[0].hp=135;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));assert.match(await page.locator(".regent-foe h2").textContent(),/Ten-Metre King/);assert.match(await page.locator(".regent-foe .intent-extra").textContent(),/ENRAGED/);await fits(page,".combatant,.hand .card,.end-turn,.relic-rail",true);await page.screenshot({path:path.join(root,"test-artifacts","final-regent.png")});
 await resume(()=>{const s=Duskbound.createRun("vela",15);Duskbound.enter(s,"0-0");s.potions=["crimson","bastion","aether"];s.battle.hand=Array.from({length:10},(_,i)=>({id:["cleave","ward","flare","resolve","rally"][i%5],uid:1000+i}));s.battle.energy=4;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await fits(page,".hand .card,.combatant,.potion-belt");await page.screenshot({path:path.join(root,"test-artifacts","ten-card-hand.png")});
 // The original issue: remaining cards must stay visible and slide, rather than disappear/redeal.
 await resume(()=>{const s=Duskbound.createRun("vela",51);s.demonRng=1234;s.encounterBags={"citadel-lead":["mothhound"]};Duskbound.enter(s,"0-0");s.battle.enemies[0].hp=100;s.battle.hand=[{id:"cleave",uid:1500},{id:"resolve",uid:1501},{id:"ward",uid:1502},{id:"flare",uid:1503},{id:"rally",uid:1504}];s.battle.draw=[{id:"echo",uid:1505}];s.battle.energy=9;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.mouse.move(20,65);await page.waitForTimeout(650);
 await watchHand(page,[1501,1502,1503,1504]);
 await drag(page,page.locator('[data-card-uid="1500"]'),page.locator('[data-drop-target="e0"]'),true);
 await inspectWatchedHand(page,{moves:true});
 assert.deepEqual((await state()).battle.hand.map(c=>c.uid),[1501,1502,1503,1504]);assert.equal(await page.locator('.hand [data-card-uid="1500"]').count(),0);
 await page.screenshot({path:path.join(root,"test-artifacts","hand-recenter.png")});
 // A draw effect retains the existing three nodes; only the newly drawn card is dealt.
 await watchHand(page,[1502,1503,1504]);
 await drag(page,page.locator('[data-card-uid="1501"]'),page.locator('[data-drop-target="hero"]'),true);
 await inspectWatchedHand(page,{moves:true});
 assert.deepEqual((await state()).battle.hand.map(c=>c.uid),[1502,1503,1504,1505]);assert.equal(await page.locator('.hand [data-card-uid="1505"]').count(),1);
 // The same layout remains centered at the mobile breakpoint.
 await page.setViewportSize(sizes[3]);await page.mouse.move(20,65);await page.waitForTimeout(300);
 await watchHand(page,[1503,1504,1505]);
 await drag(page,page.locator('[data-card-uid="1502"]'),page.locator('[data-drop-target="hero"]'),true);
 await inspectWatchedHand(page,{moves:true});
 assert.deepEqual((await state()).battle.hand.map(c=>c.uid),[1503,1504,1505]);await page.screenshot({path:path.join(root,"test-artifacts","hand-recenter-mobile.png")});await page.setViewportSize(sizes[1]);
 // Migration and UI regression: former spells and Hex use the same direct damage system.
 await resume(()=>{const s=Duskbound.createRun("orren",15);Duskbound.enter(s,"0-0");s.version="0.6.0";s.battle.might=1;s.battle.focus=4;s.battle.enemies[0].hp=s.battle.enemies[0].maxHp=100;s.battle.enemies[0].pattern=[["hex",7]];s.battle.hand=[{id:"flare",uid:1111},{id:"cleave",uid:1112},{id:"resonance",uid:1113}];s.battle.energy=3;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".status.focus,.hand .card.spell,.intent.hex,.intent.spell").count(),0);
 assert.equal(await page.locator(".player .status.might .effect-value").textContent(),"4");
 assert.equal(await page.locator('.hand [data-card-uid="1111"] .effect.damage .effect-value').textContent(),"9");
 assert.equal(await page.locator('.hand [data-card-uid="1112"] .effect.damage .effect-value').textContent(),"11");
 assert.equal(await page.locator(".enemy .intent-label").textContent(),"Attack");
 await drag(page,page.locator('.hand [data-card-uid="1111"]'),page.locator('[data-drop-target="e0"]'),true);assert.equal((await state()).battle.enemies[0].hp,91);assert.equal((await state()).battle.might,4);assert.equal((await state()).battle.focus,undefined);
 await page.screenshot({path:path.join(root,"test-artifacts","unified-damage.png")});
 // Expanded relic vendors, hero-specific cards and Sanctum resurrection.
 await resume(()=>{const s=Duskbound.createRun("orren",77);s.gold=500;const node=Duskbound.available(s)[0];node.type="shop";Duskbound.enter(s,node.id);localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".market-relic").count(),3);assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem("duskbound-run")).shop.some(id=>Duskbound.CARDS[id].hero==="orren")));
 await until(page,()=>[...document.querySelectorAll(".market-relic img")].every(x=>x.complete&&x.naturalWidth>0));await fits(page,".market-relic,.reward-grid .card,.relic-market,.shop-screen .centered");
 await page.screenshot({path:path.join(root,"test-artifacts","treasury-shop.png")});
 const relicId=await page.locator(".market-relic").first().getAttribute("data-relic");await page.locator(".market-relic").first().click();assert.ok((await state()).relics.includes(relicId));assert.equal(await page.locator(".market-relic").count(),2);await page.locator(".reveal-relic").waitFor();assert.match(await page.locator(".event-receipt").textContent(),/Embers/);await page.locator(".reveal-dismiss").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);
 await page.getByRole("button",{name:/Leave bazaar/}).click();
 // New relic acquisition is presented, inspectable, and has actual conditional combat effects.
 await resume(()=>{const s=Duskbound.createRun("vela",26);s.demonRng=1234;s.relics=["relic-clockwork-knot"];const node=Duskbound.available(s)[0];node.type="cache";Duskbound.enter(s,node.id);s.cache="relic-razor-buckler";localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.getByRole("button",{name:/Claim treasure/}).click();await page.locator(".reveal-relic").waitFor();
 assert.match(await page.locator(".reveal-relic").textContent(),/Razor Buckler/);assert.match(await page.locator(".event-receipt").textContent(),/Relic acquired/);
 assert.ok((await state()).relics.includes("relic-razor-buckler"));assert.equal(await page.locator('.rail-relic[data-relic="relic-razor-buckler"].relic-fresh').count(),1);
 await dismissReceipts();const buckler=page.locator('.rail-relic[data-relic="relic-razor-buckler"]');await buckler.hover();assert.match(await page.locator("#status-tooltip").textContent(),/Razor Buckler/);await buckler.click();
 assert.match(await page.locator(".relic-inspect").textContent(),/Razor Buckler/);assert.match(await page.locator(".relic-inspect").textContent(),/damag/i);await page.locator("#close").click();
 await page.locator(".relic-open").click();assert.equal(await page.locator(".relic-detail").count(),2);await page.locator(".relic-almanac-toggle").click();
 assert.ok(await page.locator(".relic-detail").count()>2);await page.locator(".relic-search").fill("Razor Buckler");assert.equal(await page.locator(".relic-detail").count(),1);assert.equal(await page.locator(".relic-detail").getAttribute("data-relic"),"relic-razor-buckler");await page.locator("#close").click();
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.demonRng=1234;Duskbound.available(s)[0].type="battle";localStorage.setItem("duskbound-run",JSON.stringify(s));});await page.locator(".route-node.reachable").first().click();
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));const b=s.battle;b.energy=6;b.block=5;b.roundCards=0;b.enemies[0].hp=b.enemies[0].maxHp=100;b.enemies[0].block=b.enemies[0].aegis=b.enemies[0].thorns=0;b.hand=[{id:"ward",uid:1800},{id:"cleave",uid:1801},{id:"ward",uid:1802},{id:"cleave",uid:1803}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('[data-card-uid="1800"]'),page.locator('[data-drop-target="hero"]'),true);assert.equal((await state()).battle.block,11);
 await drag(page,page.locator('[data-card-uid="1801"]'),page.locator('[data-drop-target="e0"]'),true);assert.equal((await state()).battle.block,14);
 await drag(page,page.locator('[data-card-uid="1802"]'),page.locator('[data-drop-target="hero"]'),true);assert.equal((await state()).battle.block,20);
 await drag(page,page.locator('[data-card-uid="1803"]'),page.locator('[data-drop-target="e0"]'),true);assert.equal((await state()).battle.block,20);assert.equal((await state()).battle.energy,3);
 assert.equal(await page.locator(".aether-current").textContent(),"3");
 await page.screenshot({path:path.join(root,"test-artifacts","relic-triggers.png")});
 // An elite relic is secured as soon as the encounter is won, even if its card reward is skipped.
 await resume(()=>{const s=Duskbound.createRun("vela",31);s.demonRng=1234;s.map[0][0].type="elite";Duskbound.enter(s,"0-0");const b=s.battle;for(const e of b.enemies)e.hp=0;Object.assign(b.enemies[0],{hp:1,block:0,aegis:0,thorns:0});b.hand=[{id:"cleave",uid:1810}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('[data-card-uid="1810"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".reveal-relic").waitFor();
 const eliteLoot=await state();assert.equal(eliteLoot.phase,"reward");assert.equal(eliteLoot.reward.relicClaimed,true);assert.ok(eliteLoot.relics.includes(eliteLoot.reward.relic));await dismissReceipts();
 await page.getByRole("button",{name:/Skip reward/}).click();assert.equal((await state()).relics.filter(id=>id===eliteLoot.reward.relic).length,1);await dismissReceipts();
 // Each Sanctum rite is an actual one-use choice with a matching, dismissible result popup.
 for(const rite of ["rest","temper","attune","purge","rekindle"]){
  await resume(()=>{const s=Duskbound.createRun("vela",13);s.demonRng=1234;const node=Duskbound.available(s)[0];node.type="camp";Duskbound.enter(s,node.id);s.hp=30;s.gold=75;s.allies=Duskbound.makeParty(["sentinel"]);s.allies[0].hp=5;s.fallenAllies=["fox"];localStorage.setItem("duskbound-run",JSON.stringify(s));});
  if(rite==="rest"){await fits(page,".camp-screen .room-option");await page.screenshot({path:path.join(root,"test-artifacts","sanctum.png")});}
  const choice=page.locator('.camp-screen .room-option[data-rite="'+rite+'"]');assert.equal(await choice.count(),1);await choice.click();
  const titles={rest:"Rest complete",temper:"Card tempered",attune:"Vitality attuned",purge:"Card purged",rekindle:"Companion rekindled"};
  if(rite==="temper"||rite==="purge"){assert.match(await page.locator("#modal-title").textContent(),rite==="temper"?/Temper a card/:/Purge a card/);await page.locator("#modal .card").first().click();}
  if(rite==="rekindle"){await page.getByRole("button",{name:/Revive Ember Fox/}).click();}
  const popup=page.locator('.camp-result[data-rite="'+rite+'"]');await popup.waitFor();assert.equal(await page.locator("#modal-title").textContent(),titles[rite]);assert.ok(await popup.locator(".camp-result-copy").isVisible());
  const current=await state();assert.equal(current.phase,"map");assert.equal(current.floor,1);assert.equal(current.campResult.rite,rite);
  if(rite==="rest"){
   assert.equal(current.hp,49);assert.equal(current.allies[0].hp,19);
   await resume();await popup.waitFor();assert.equal((await state()).hp,current.hp,"rest popup restores from save without healing twice");
  }
  if(rite==="temper"){
   assert.equal(current.deck[0].up,true);assert.equal(current.deck.length,13);assert.ok(await popup.locator(".camp-result-card").isVisible());assert.match(await popup.locator(".camp-result-card").textContent(),/Sundering Arc/i);await fits(page,".camp-result,.camp-result-dismiss");
  }
  if(rite==="attune"){assert.equal(current.maxHp,79);assert.equal(current.hp,33);}
  if(rite==="purge"){
   assert.equal(current.gold,45);assert.equal(current.deck.length,12);assert.ok(!current.deck.some(c=>c.uid===1));assert.ok(await popup.locator(".camp-result-card").isVisible());assert.match(await popup.locator(".camp-result-card").textContent(),/Sundering Arc/i);
  }
  if(rite==="rekindle"){
   const fox=current.allies.find(a=>a.id==="fox");assert.equal(fox.hp,11);assert.deepEqual(current.fallenAllies,[]);await page.screenshot({path:path.join(root,"test-artifacts","rekindle.png")});
  }
  await page.screenshot({path:path.join(root,"test-artifacts","sanctum-"+rite+".png")});
  await popup.locator(".camp-result-dismiss").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).campResult);assert.equal(await page.locator(".camp-result").isVisible(),false);
 }
 // The new five-rat formation, actual special-card drops, and summon UI.
 await resume(()=>{const s=Duskbound.createRun("vela",51);s.act=1;s.map[0][0].type="elite";s.encounterBags={"mire-elite":["ratduchess"]};Duskbound.enter(s,"0-0");s.battle.hand=[{id:"needlechoir",uid:710},{id:"borrowedtomorrow",uid:711},{id:"ratapocalypse",uid:712},{id:"ironreversal",uid:713},{id:"sleeper",uid:714}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".minion-foe").count(),5);assert.equal(await page.locator(".wild-card").count(),5);
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await fits(page,".combatant,.hand .card,.end-turn",true);await page.screenshot({path:path.join(root,"test-artifacts","rat-duchess.png")});
 const rat=page.locator(".minion-foe").first();await drag(page,page.locator('[data-card-uid="710"]'),rat,true);assert.ok((await state()).battle.enemies.slice(1).some(e=>e.hp<e.maxHp));
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));for(const e of s.battle.enemies.slice(1))e.hp=0;s.battle.enemies[0].pattern=[["summon",2]];s.battle.enemies[0].step=0;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.match(await page.locator(".elite-foe .intent").textContent(),/Summon/);await page.locator(".end-turn").click();await until(page,()=>!document.body.classList.contains("resolving"));assert.equal(await page.locator(".minion-foe").count(),2);
 // New art, large silhouettes, combo preview and real multi-hit resolution.
 await resume(()=>{const s=Duskbound.createRun("vela",48);s.demonRng=1234;s.encounterBags={"citadel-lead":["mothhound"]};Duskbound.enter(s,"0-0");s.battle.enemies[0].pattern=[["flurry",5]];s.battle.block=0;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.match(await page.locator(".enemy .intent").textContent(),/5×2Flurry/);
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await fits(page,".combatant,.hand .card,.end-turn,.vital-gauge");
 assert.ok(await page.locator(".enemy .combat-sprite").evaluate(x=>x.getBoundingClientRect().height>170),"new foe fills combat area");
 await page.screenshot({path:path.join(root,"test-artifacts","menagerie-hound.png")});
 const hp=(await state()).hp;await page.locator(".end-turn").click();await until(page,()=>!document.body.classList.contains("resolving"));assert.equal((await state()).hp,hp-10);
 // A real surprise rift from an otherwise safe chamber; check new sprite and animated vitals.
 await resume(()=>{const s=Duskbound.createRun("vela",42,42);s.demonRng=1972;s.map[0][0].type="camp";localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.locator('[data-node="0-0"]').click();await page.locator(".demon-foe").waitFor();
 assert.equal((await state()).room.type,"demon");assert.equal(await page.locator(".rift-arena").count(),1);await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await fits(page,".combatant,.hand .card,.end-turn,.vital-gauge",true);await page.screenshot({path:path.join(root,"test-artifacts","rift-vharak.png")});
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.enemies[0].hp=50;s.battle.enemies[0].block=3;s.battle.hand=[{id:"cleave",uid:910}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('[data-card-uid="910"]'),page.locator('[data-drop-target="e0"]'),true);assert.equal((await state()).battle.enemies[0].hp,46);assert.equal(await page.locator(".demon-foe .hp-current").textContent(),"46");
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.enemies[0].hp=1;s.battle.enemies[0].aegis=0;s.battle.enemies[0].block=0;s.battle.hand=[{id:"cleave",uid:910}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('[data-card-uid="910"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".rift-reward").waitFor();assert.equal((await state()).reward.upgraded,true);
 await fits(page,".reward-grid .card,.reward-summary");await page.screenshot({path:path.join(root,"test-artifacts","rift-hoard.png")});
 await page.locator(".reward-grid .card").first().click();assert.equal((await state()).deck.at(-1).up,true);assert.equal(await page.locator(".route-node.demon.visited").count(),1);await page.locator(".reveal-card").waitFor();assert.match(await page.locator(".event-receipt").textContent(),/Card acquired/);
 await dismissReceipts();
 await resume(()=>{const s=Duskbound.createRun("vela",23);s.demonRng=1234;s.encounterBags={"citadel-lead":["waxgargoyle"]};Duskbound.enter(s,"0-0");localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.match(await page.locator(".enemy h2").textContent(),/Candle Gargoyle/);assert.match(await page.locator(".enemy .intent").textContent(),/Brand/);
 assert.equal(await page.evaluate(async()=>{const imgs=Array.from({length:12},(_,i)=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im.naturalWidth>0);im.onerror=()=>resolve(false);im.src=DUSK_SPRITES[i+69]}));return (await Promise.all(imgs)).every(Boolean)}),true);
 await fits(page,".combatant,.hand .card,.end-turn",true);await page.screenshot({path:path.join(root,"test-artifacts","nightfall-gargoyle.png")});
 // The optional seeded Relic Rush is not forced on ordinary expeditions.
 await page.reload();await page.locator("#relic-rush").waitFor();assert.equal(await page.locator("#relic-rush").isChecked(),false);await page.locator("#relic-rush").check();await page.locator("#seed-input").fill("29");
 await page.getByRole("button",{name:/BEGIN EXPEDITION/}).click();await page.getByRole("button",{name:"Start a new expedition"}).click();
 const rush=await state();assert.equal(rush.seed,29);assert.equal(rush.relicRush,true);assert.equal(rush.relics.length,1);
 const expected=await page.evaluate(()=>Duskbound.enableRelicRush(Duskbound.createRun("vela",29,42)).relics[0]);assert.equal(rush.relics[0],expected);
 await page.locator(".reveal-relic").waitFor();await dismissReceipts();await resume();assert.equal((await state()).relicRush,true);assert.deepEqual((await state()).relics,rush.relics);
 // Every new collectible has real original embedded art, and a long rail remains navigable.
 assert.equal(await page.evaluate(async()=>{const list=Duskbound.RELICS.slice(-50);return list.length===50&&(await Promise.all(list.map(r=>new Promise(resolve=>{const src=DUSK_RELIC_ART[r.id];if(!src){resolve(false);return;}const im=new Image();im.onload=()=>resolve(im.naturalWidth>0);im.onerror=()=>resolve(false);im.src=src;})))).every(Boolean)}),true);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.relics=Duskbound.RELICS.slice(-50).map(r=>r.id);localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".rail-relic").count(),50);await page.locator(".relic-next").waitFor();await page.locator(".relic-next").click();await until(page,()=>document.querySelector(".relic-rail-items").scrollLeft>10);
 await fits(page,".relic-rail,.relic-open");await page.screenshot({path:path.join(root,"test-artifacts","relic-rush-collection.png")});
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.demonRng=1234;Duskbound.available(s)[0].type="battle";Duskbound.enter(s,Duskbound.available(s)[0].id);localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".battle-top .rail-relic").count(),50);await fits(page,".battle-top .relic-rail,.relic-open,.potion-belt,.end-turn");

 assert.deepEqual(errors,[]);console.log("New campaign: seed, ascending map, no-click casting, drag, sound, companion recruitment, support, event, Loom, save and viewport tests, elite artwork, shield UI, status tooltip, delayed recruitment, persisted reward reveals, seamless hand reconciliation/centering and oversized sprite targeting, functional conditional relics, searchable relic almanac and optional relic rush passed.");
 }catch(err){if(page){try{await page.screenshot({path:path.join(root,"test-artifacts","failure.png")});console.log("Layout on failure:",await page.evaluate(()=>[...document.querySelectorAll(".combatant,.statuses,.hand-slot,.potion-slot")].map(x=>({cls:x.className,rect:x.getBoundingClientRect().toJSON()}))));}catch(e){console.error(e)}}throw err;}finally{if(browser)await browser.close();server.kill();fs.rmSync(directory,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
