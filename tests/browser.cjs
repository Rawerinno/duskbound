const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {spawn}=require("node:child_process"),os=require("node:os");
const root=path.resolve(__dirname,".."),directory=fs.mkdtempSync(path.join(os.tmpdir(),"duskbound-browser-"));
const server=spawn(process.env.PYTHON||"python",["launch.py","--no-browser","--port","0","--data-dir",directory],{cwd:root,stdio:"inherit"});
async function ready(){
 for(let n=0;n<100;n++){try{const info=JSON.parse(fs.readFileSync(path.join(directory,"launcher.json"),"utf8"));const url="http://127.0.0.1:"+info.port;const r=await fetch(url+"/api/launcher-health");if(r.ok&&(await r.json()).token===info.token)return url;}catch(_){}if(server.exitCode!==null)throw Error("Launcher exited early.");await new Promise(r=>setTimeout(r,100));}
 throw Error("Launcher did not start.");
}
(async()=>{let browser;try{
 const url=await ready();browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on("pageerror",err=>{errors.push(String(err));console.error("PAGE ERROR:",err)});
 await page.goto(url);assert.deepEqual(errors,[]);await page.locator(".hero-tile").first().waitFor({timeout:10000});assert.equal(await page.locator(".hero-tile").count(),6);
 assert.match(await page.locator(".champion-portrait").evaluate(x=>getComputedStyle(x).backgroundImage),/data:image\/webp/);
 fs.mkdirSync(path.join(root,"test-artifacts"),{recursive:true});await page.screenshot({path:path.join(root,"test-artifacts","champions-desktop.png"),fullPage:true});
 await page.getByRole("button",{name:"Nymm — The Thornspeaker"}).click();assert.equal(await page.locator(".champion-plaque h2").textContent(),"Nymm");
 await page.getByRole("button",{name:/BEGIN EXPEDITION/}).click();assert.equal(await page.locator(".route-node.reachable").count(),3);await page.screenshot({path:path.join(root,"test-artifacts","route-desktop.png"),fullPage:true});
 await page.locator(".route-node.reachable").first().click();await page.locator(".hand .card").first().waitFor();assert.equal(await page.locator(".hand .card").count(),5);assert.equal(await page.locator(".enemy").count(),1);
 await page.screenshot({path:path.join(root,"test-artifacts","battle-desktop.png"),fullPage:true});
 const energy=Number(await page.locator(".aether-orb").textContent());await page.locator(".hand button.card:enabled").first().click();assert.ok(Number(await page.locator(".aether-orb").textContent())<energy);
 await page.getByRole("button",{name:/END TURN/}).click();await page.locator(".round").filter({hasText:"ROUND 2"}).waitFor();
 await page.locator("#nav-deck").click();assert.equal(await page.locator("#modal .card").count(),10);await page.locator("#close").click();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,"test-artifacts","battle-mobile.png"),fullPage:true});assert.equal(await page.locator("html").evaluate(n=>n.scrollWidth>n.clientWidth+1),false);
 await page.reload();await page.getByRole("button",{name:/Continue saved expedition/}).click();assert.match(await page.locator(".round").textContent(),/ROUND 2/);assert.deepEqual(errors,[]);
 console.log("Character selection, artwork, route, combat, deck, save/resume and mobile smoke test passed.");
 }finally{if(browser)await browser.close();server.kill();fs.rmSync(directory,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
