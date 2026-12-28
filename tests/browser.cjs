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
async function drag(page,card,target,valid){
 const c=await card.boundingBox(),t=await target.boundingBox();assert.ok(c&&t);
 await page.mouse.move(c.x+c.width/2,c.y+c.height/2);await page.mouse.down();
 await page.mouse.move(t.x+t.width/2,t.y+t.height/2,{steps:12});
 await page.locator(".drag-ghost").waitFor();
 assert.equal(await target.evaluate(n=>n.classList.contains("drop-hot")),valid);
 await page.mouse.up();await page.waitForTimeout(320);
 assert.equal(await page.locator(".drag-ghost").count(),0);
}
(async()=>{let browser;try{
 const url=await ready();browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:sizes[1]});const errors=[];page.on("pageerror",err=>{errors.push(String(err));console.error("PAGE ERROR:",err)});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("duskbound-run")));
 await page.goto(url);assert.deepEqual(errors,[]);await page.locator(".hero-tile").first().waitFor({timeout:10000});assert.equal(await page.locator(".hero-tile").count(),6);
 assert.match(await page.locator(".champion-portrait").evaluate(x=>getComputedStyle(x).backgroundImage),/data:image\/webp/);
 assert.equal(await page.locator(".ally-choice").count(),4);
 await fits(page,".hero-tile,.ally-choice,.start,.champion-stage");
 fs.mkdirSync(path.join(root,"test-artifacts"),{recursive:true});await page.screenshot({path:path.join(root,"test-artifacts","champions-desktop.png")});
 await page.getByRole("button",{name:"Nymm — The Thornspeaker"}).click();assert.equal(await page.locator(".champion-plaque h2").textContent(),"Nymm");
 await page.evaluate(()=>{Date.now=()=>3});
 await page.getByRole("button",{name:/BEGIN EXPEDITION/}).click();assert.equal(await page.locator(".route-node.reachable").count(),5);assert.equal(await page.locator(".route-node").count(),76);
 await fits(page,".route-node,.map-footer");assert.ok((await page.locator(".map-footer").boundingBox()).height<=48,"Map footer must remain compact");await page.screenshot({path:path.join(root,"test-artifacts","route-desktop.png")});
 await page.locator(".route-node.reachable").first().click();await page.locator(".hand .card").first().waitFor();assert.equal(await page.locator(".hand .card").count(),5);assert.equal(await page.locator(".enemy").count(),1);assert.equal(await page.locator(".ally").count(),2);
 await page.waitForFunction(()=>[...document.querySelectorAll(".combat-sprite")].every(x=>x.complete&&x.naturalWidth>0));
 await fits(page,".combatant,.hand .card,.end-turn,.aether-orb");
 await page.screenshot({path:path.join(root,"test-artifacts","battle-desktop.png")});
 const before=await state(),attack=page.locator(".hand [data-target-kind=enemy]:enabled").first();
 await drag(page,attack,page.locator('[data-drop-target="hero"]'),false);assert.deepEqual(await state(),before);
 await drag(page,attack,page.locator('[data-drop-target="e0"]'),true);
 let after=await state();assert.equal(after.battle.energy,before.battle.energy-1);assert.ok(after.battle.enemies[0].poison>before.battle.enemies[0].poison);
 const ward=page.locator(".hand .card").filter({has:page.locator("h3",{hasText:"Ward"})});assert.equal(await ward.count(),1);
 await drag(page,ward,page.locator('[data-drop-target="ally-sentinel"]'),true);
 after=await state();assert.equal(after.allies[0].block,6);assert.equal(after.battle.block,before.battle.block);
 await page.getByRole("button",{name:/END TURN/}).click();await page.locator(".round").filter({hasText:"ROUND 2"}).waitFor();
 await page.locator("#nav-deck").click();assert.equal(await page.locator("#modal .card").count(),8);await page.locator(".pagination button").last().click();assert.equal(await page.locator("#modal .card").count(),5);await page.locator("#close").click();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,"test-artifacts","battle-mobile.png")});
 await page.reload();await page.getByRole("button",{name:/Continue saved expedition/}).click();assert.match(await page.locator(".round").textContent(),/ROUND 2/);assert.deepEqual(errors,[]);
 console.log("Character selection, sprite art, 76-node map, viewport fit (4 sizes), invalid drop, enemy attack, ally buff, deck pagination and save/resume passed.");
 }finally{if(browser)await browser.close();server.kill();fs.rmSync(directory,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
