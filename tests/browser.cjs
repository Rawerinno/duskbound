const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {spawn}=require("node:child_process"),os=require("node:os");
const root=path.resolve(__dirname,".."),directory=fs.mkdtempSync(path.join(os.tmpdir(),"duskbound-browser-"));
const server=spawn(process.env.PYTHON||"python",["launch.py","--no-browser","--port","0","--data-dir",directory],{cwd:root,stdio:"inherit"});
async function ready(){
 for(let n=0;n<100;n++){try{const info=JSON.parse(fs.readFileSync(path.join(directory,"launcher.json"),"utf8"));const url="http://127.0.0.1:"+info.port;const r=await fetch(url+"/api/launcher-health");if(r.ok&&(await r.json()).token===info.token)return url;}catch(_){}if(server.exitCode!==null)throw Error("Launcher exited early.");await new Promise(r=>setTimeout(r,100));}
 throw Error("Launcher did not start.");
}
const sizes=[{width:1440,height:900},{width:1366,height:768},{width:1280,height:720},{width:390,height:844}];
async function fits(page,selector){
 for(const size of sizes){
  await page.setViewportSize(size);await page.waitForTimeout(100);
  const issue=await page.evaluate(selector=>{
   const w=innerWidth,h=innerHeight,root=document.documentElement;
   if(root.scrollWidth>w+1||root.scrollHeight>h+1)return "document overflow "+root.scrollWidth+"x"+root.scrollHeight;
   for(const node of document.querySelectorAll(selector)){const r=node.getBoundingClientRect();if(r.width<1||r.height<1||r.top< -1||r.left< -1||r.bottom>h+1||r.right>w+1)return node.className+" outside viewport: "+JSON.stringify(r.toJSON());}
   return null;
  },selector);assert.equal(issue,null,`${size.width}x${size.height}: ${issue}`);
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
(async()=>{let browser;try{
 const url=await ready();browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const page=await browser.newPage({viewport:sizes[1]});const errors=[];page.on("pageerror",err=>{errors.push(String(err));console.error("PAGE ERROR:",err)});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("duskbound-run")));
 async function resume(mutator){if(mutator)await page.evaluate(mutator);await page.reload();await page.getByRole("button",{name:/Continue saved expedition/}).click();}
 await page.addInitScript(()=>{window.soundPlays=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.soundPlays.push({src:this.src.slice(0,30),volume:this.volume,rate:this.playbackRate});return play.call(this);}});
 await page.goto(url);assert.deepEqual(errors,[]);await page.locator(".hero-tile").first().waitFor({timeout:10000});assert.equal(await page.locator(".hero-tile").count(),6);
 assert.match(await page.locator(".champion-portrait").evaluate(x=>getComputedStyle(x).backgroundImage),/data:image\/webp/);
 assert.equal(await page.locator(".ally-choice").count(),0);assert.equal(await page.locator(".quest-card").count(),0);assert.equal(await page.locator("#nav-quests").isVisible(),false);
 await fits(page,".hero-tile,.start,.champion-stage,.seed-input");fs.mkdirSync(path.join(root,"test-artifacts"),{recursive:true});await page.screenshot({path:path.join(root,"test-artifacts","champions-desktop.png")});
 await page.getByRole("button",{name:"Nymm — The Thornspeaker"}).click();assert.equal(await page.locator(".champion-plaque h2").textContent(),"Nymm");await page.locator("#seed-input").fill("3");
 await page.getByRole("button",{name:/BEGIN EXPEDITION/}).click();assert.equal(await page.locator(".route-node.reachable").count(),3);
 const initial=await state();assert.equal(initial.seed,3);assert.equal(initial.allies.length,0);assert.equal(await page.locator(".route-node").count(),initial.map.flat().length);assert.equal(await page.locator(".route-node.loom").count(),1);assert.equal(await page.locator(".quest-card").count(),2);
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
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await page.locator(".enemy .status.poison").hover();assert.match(await page.locator("#status-tooltip").textContent(),/ignoring Guard/);assert.ok(await page.locator("#status-tooltip").isVisible());await page.mouse.move(20,65);
 await fits(page,".combatant,.hand .card,.end-turn,.aether-orb");await page.screenshot({path:path.join(root,"test-artifacts","battle-desktop.png")});
 const before=await state(),attack=page.locator(".hand [data-target-kind=enemy]:enabled").first();
 await attack.click();await page.keyboard.press("1");assert.deepEqual(await state(),before,"click and keyboard must not cast");
 await drag(page,attack,page.locator('[data-drop-target="hero"]'),false);assert.deepEqual(await state(),before);
 await drag(page,attack,page.locator('[data-drop-target="e0"]'),true);let after=await state();assert.equal(after.battle.energy,before.battle.energy-1);assert.ok(after.battle.enemies[0].poison>before.battle.enemies[0].poison);assert.ok(await page.evaluate(()=>window.soundPlays.length>0&&window.soundPlays.every(x=>x.volume<=0.21&&x.rate===1&&x.src.startsWith("data:audio/wav"))));
 // Controlled near-completion fixture: the actual guard action below earns the sentinel.
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.quests=[{id:"warder",progress:175,steps:[175,2],done:false},{id:"collector",progress:0,done:false}];s.battle.enemies[0].pattern=[["attack",10]];s.battle.enemies[0].step=0;s.battle.hand=[{id:"bond",uid:990,up:false},...s.battle.hand.slice(0,3)];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 const ward=page.locator(".hand .card").filter({has:page.locator("h3",{hasText:"Oath of Two"})});assert.equal(await ward.count(),1);
 await drag(page,ward,page.locator('[data-drop-target="hero"]'),true);after=await state();assert.equal(after.battle.block,11);assert.equal(await page.locator(".player .hp-readout.shielded").count(),1);assert.equal(await page.locator(".player .guard-indicator .effect-value").textContent(),"11");
 await page.getByRole("button",{name:/END TURN/}).click();await page.locator(".round").filter({hasText:"ROUND 2"}).waitFor();assert.deepEqual((await state()).pendingAllies,["sentinel"]);assert.equal((await state()).allies.length,0);assert.equal(await page.locator(".ally").count(),0);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:998,up:false}];s.battle.energy=3;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await drag(page,page.locator('.hand [data-card-uid="998"]'),page.locator('[data-drop-target="e0"]'),true);await page.getByRole("button",{name:/Skip reward/}).click();
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));Duskbound.available(s)[0].type="battle";localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.locator(".route-node.reachable").first().click();await page.locator(".ally .intent-value").waitFor();assert.equal((await state()).allies[0].id,"sentinel");assert.equal((await state()).pendingAllies.length,0);assert.match(await page.locator(".ally .intent-extra").textContent(),/2 Guard/);
 await resume(()=>{const s=JSON.parse(localStorage.getItem("duskbound-run"));s.battle.hand=[{id:"ward",uid:999,up:false},...s.battle.hand.slice(0,4)];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 const support=page.locator('.hand [data-card-uid="999"]');await drag(page,support,page.locator('[data-drop-target="ally-sentinel"]'),true);assert.equal((await state()).allies[0].block,6);assert.equal(await page.locator(".ally .hp-readout.shielded").count(),1);
 await page.locator("#nav-deck").click();assert.equal(await page.locator("#modal .card").count(),8);await page.locator(".pagination button").last().click();assert.equal(await page.locator("#modal .card").count(),5);await page.locator("#close").click();
 await page.locator("#sound-toggle").click();assert.equal(await page.evaluate(()=>DuskSound.enabled()),false);await page.locator("#sound-toggle").click();assert.equal(await page.evaluate(()=>DuskSound.enabled()),true);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,"test-artifacts","battle-mobile.png")});await resume();assert.match(await page.locator(".round").textContent(),/ROUND 1/);
 // One unique elite sprite, plus the blue enemy guard bar and readable status.
 await page.setViewportSize(sizes[1]);await resume(()=>{const s=Duskbound.createRun("vela",5);const n=s.map.flat().find(x=>x.type==="elite");s.floor=n.row;s.path=[s.map[n.row-1].find(x=>x.next.includes(n.id)).id];Duskbound.enter(s,n.id);s.battle.enemies[0].block=18;s.battle.enemies[0].burn=3;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".elite-foe").count(),1);assert.equal(await page.locator(".enemy").count(),1);assert.equal(await page.locator(".enemy .hp-readout.shielded").count(),1);
 await page.locator(".enemy .status.burn").hover();assert.match(await page.locator("#status-tooltip").textContent(),/loses 2 stacks/);await page.screenshot({path:path.join(root,"test-artifacts","elite-status.png")});await page.mouse.move(20,65);
 // Seeded event and rare room fixtures still go through the public choice engine.
 await resume(()=>{let s=Duskbound.createRun("vela",5);s.phase="event";s.event="garden";s.room={type:"event"};s.hp=40;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.match(await page.locator(".event-content h1").textContent(),/Garden of Glass/);await fits(page,".event-choice,.event-panel");await page.screenshot({path:path.join(root,"test-artifacts","event-desktop.png")});await page.getByRole("button",{name:/Harvest the petals/}).click();assert.equal((await state()).hp,52);assert.equal((await state()).phase,"map");
 await resume(()=>{let s=Duskbound.createRun("vela",5);s.phase="loom";s.event="loom";s.room={type:"loom"};localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await fits(page,".event-choice,.event-panel");await page.screenshot({path:path.join(root,"test-artifacts","loom-desktop.png")});await page.getByRole("button",{name:/Weave the Eclipse Sigil/}).click();assert.ok((await state()).relics.includes("eclipse"));assert.equal((await state()).maxHp,68);await page.locator(".reveal-relic").waitFor();assert.match(await page.locator(".reveal-relic h3").textContent(),/Eclipse Sigil/);await page.screenshot({path:path.join(root,"test-artifacts","relic-reveal.png")});await page.locator(".reveal-relic").click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);
 await resume(()=>{let s=Duskbound.createRun("vela",7);s.phase="event";s.event="echo";s.room={type:"event"};s.gold=50;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await page.getByRole("button",{name:/Buy an echo/}).click();await page.locator(".reveal-card").waitFor();assert.equal((await state()).deck.length,15);assert.equal((await state()).eventResult.items.length,2);
 await page.screenshot({path:path.join(root,"test-artifacts","card-reveal.png")});await page.locator(".reveal-card").click();await until(page,()=>JSON.parse(localStorage.getItem("duskbound-run")).eventResult?.items?.length===1);
 await resume();await page.locator(".reveal-card").waitFor();await page.getByRole("button",{name:"Continue",exact:true}).click();await until(page,()=>!JSON.parse(localStorage.getItem("duskbound-run")).eventResult);assert.equal((await state()).deck.length,15);
 // Actual final blow against Act I Regent opens its three legendary rewards.
 await page.setViewportSize(sizes[1]);await resume(()=>{const s=Duskbound.createRun("vela",13);s.floor=15;s.path=[s.map[14][0].id];Duskbound.enter(s,"15-0");s.relics=["amber","lantern","talisman"];s.battle.enemies[0].hp=1;s.battle.hand=[{id:"cleave",uid:989}];localStorage.setItem("duskbound-run",JSON.stringify(s));});
 assert.equal(await page.locator(".regent-foe").count(),1);assert.match(await page.locator(".regent-foe .intent-extra").textContent(),/ENRAGED/);assert.equal(await page.locator(".battle-top .rail-relic").count(),3);
 await page.locator('.rail-relic[data-relic="amber"]').hover();assert.match(await page.locator("#status-tooltip").textContent(),/Amber Heart/);await page.mouse.move(20,65);
 await drag(page,page.locator('.hand [data-card-uid="989"]'),page.locator('[data-drop-target="e0"]'),true);await page.locator(".regent-reward").first().waitFor();assert.equal(await page.locator(".regent-reward").count(),3);assert.equal((await state()).phase,"regent");
 await fits(page,".regent-reward,.regent-heading,.next-realm");await page.screenshot({path:path.join(root,"test-artifacts","regent-rewards-desktop.png")});await page.setViewportSize(sizes[3]);await page.screenshot({path:path.join(root,"test-artifacts","regent-rewards-mobile.png")});await page.setViewportSize(sizes[1]);
 await page.locator(".regent-reward").first().click();assert.equal((await state()).act,1);assert.equal((await state()).floor,0);assert.match(await page.locator(".realm-heading h1").textContent(),/Mire of Glass/);assert.equal(await page.locator(".map-footer .rail-relic").count(),4);await page.screenshot({path:path.join(root,"test-artifacts","mire-map.png")});
 await page.locator(".relic-open").click();assert.equal(await page.locator(".relic-detail").count(),4);await page.locator("#close").click();
 await page.locator(".route-node.reachable").first().click();assert.equal(await page.locator(".battle-top .rail-relic").count(),4);assert.equal((await state()).battle.energy,4);assert.ok(await page.evaluate(()=>Duskbound.ACTS[1].normal.some(e=>e.id===JSON.parse(localStorage.getItem("duskbound-run")).battle.enemies[0].id)));await page.screenshot({path:path.join(root,"test-artifacts","mire-battle.png")});
 // Last act scary Regent renders with its own artwork, arena and frenzy behavior.
 await resume(()=>{const s=Duskbound.createRun("vela",5);s.act=4;s.regentsDefeated=Duskbound.ACTS.slice(0,4).map(a=>a.regent.id);s.relics=["embercrown","mireheart","forgesoul","astralaegis"];s.floor=15;s.path=[s.map[14][0].id];Duskbound.enter(s,"15-0");s.battle.enemies[0].hp=135;localStorage.setItem("duskbound-run",JSON.stringify(s));});
 await until(page,()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));assert.match(await page.locator(".regent-foe h2").textContent(),/King Beyond/);assert.match(await page.locator(".regent-foe .intent-extra").textContent(),/ENRAGED/);await fits(page,".combatant,.hand .card,.end-turn,.relic-rail");await page.screenshot({path:path.join(root,"test-artifacts","final-regent.png")});
 assert.deepEqual(errors,[]);console.log("New campaign: seed, ascending map, no-click casting, drag, sound, companion recruitment, support, event, Loom, save and viewport tests, elite artwork, shield UI, status tooltip, delayed recruitment, and persisted reward reveals passed.");
 }finally{if(browser)await browser.close();server.kill();fs.rmSync(directory,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
