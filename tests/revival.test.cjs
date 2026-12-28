const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../game.js");
function camp(s){s.phase="camp";s.room={type:"camp"};return s;}

test("Sanctum Rekindle revives exactly one fallen companion, spends the rite and keeps health",()=>{
 const s=camp(D.createRun("vela",13,13));
 s.fallenAllies=["moth","fox"];s.hp=24;const max=s.maxHp,oldFloor=s.floor;
 assert.deepEqual(D.revivableAllies(s).map(a=>a.id).sort(),["fox","moth"]);
 assert.equal(D.revive(s,"bogus"),false);assert.equal(s.floor,oldFloor);
 assert.ok(D.revive(s,"moth"));assert.equal(s.hp,24);assert.equal(s.maxHp,max);
 assert.equal(s.floor,oldFloor+1);assert.equal(s.phase,"map");
 const restored=s.allies.find(a=>a.id==="moth");
 assert.equal(restored.hp,Math.ceil(restored.maxHp*.5));
 assert.deepEqual(s.fallenAllies,["fox"]);assert.equal(D.revive(s,"fox"),false);
 const n=D.available(s)[0];n.type="battle";assert.ok(D.enter(s,n.id));
 assert.equal(s.allies[0].hp,Math.ceil(restored.maxHp*.5));assert.equal(s.allies.length,1);
});

test("Rekindle never duplicates companions or exceeds two slots including pending recruits",()=>{
 const s=camp(D.createRun("vela",14,14));s.fallenAllies=["moth","fox"];
 s.allies=D.makeParty(["sentinel"]);s.pendingAllies=["dryad"];
 const before=JSON.stringify(s);assert.deepEqual(D.revivableAllies(s),[]);
 assert.equal(D.revive(s,"moth"),false);assert.equal(JSON.stringify(s),before);
 s.pendingAllies=[];assert.ok(D.revive(s,"fox"));
 assert.equal(s.allies.length,2);assert.equal(s.allies.filter(a=>a.id==="fox").length,1);
 camp(s);assert.equal(D.revive(s,"moth"),false);assert.equal(D.revive(s,"fox"),false);
});

test("Old saves with retired companions can rekindle without resetting completed contracts",()=>{
 const s=D.createRun("vela",11,11);s.version="0.6.1";
 s.quests=[{id:"cascade",done:true,steps:[7,2],progress:7}];
 s.allies=D.makeParty(["moth"]);s.allies[0].hp=0;
 const migrated=D.migrateSave(s);assert.ok(migrated);assert.deepEqual(migrated.fallenAllies,["moth"]);
 camp(migrated);assert.ok(D.revive(migrated,"moth"));assert.equal(migrated.quests[0].done,true);
 assert.equal(migrated.allies.length,1);assert.deepEqual(migrated.pendingAllies,[]);
 assert.deepEqual(migrated.fallenAllies,[]);
});
