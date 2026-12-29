/* Quiet, tactile one-shot soundboard with separate UI/combat lanes and bounded polyphony. */
(()=>{
"use strict";
const bank=window.DUSK_SOUND_BANK||{},preloaded={},aliases={shatter:"guard2",veil:"status2",
 ui:"click",hover:"click",card:"card2",draw:"card2",invalid:"deny",strike:"hit2",enemyAttack:"hit2",spell:"hit2",guard:"guard2",heal:"heal2",buff:"status2",poison:"status2",burn:"status2",damage:"hit2",venom:"status2",scorch:"status2",frailty:"status2",room:"click",event:"reward2",reward:"reward2",recruit:"reward2",defeat:"deny",victory:"reward2",turn:"card2",shop:"reward2",loom:"status2",select:"click",fallen:"fallen",mark:"status2",chill:"status2",vulnerable:"status2",thorns:"hit2",regen:"heal2",aegis:"guard2",summon:"status2",charge:"demon2",drain:"status2",demon:"demon2"
};
let enabled=true,volume=.25;try{enabled=localStorage.getItem("duskbound-sound")!=="off";const stored=localStorage.getItem("duskbound-volume");if(stored!==null&&Number.isFinite(Number(stored)))volume=Math.max(0,Math.min(1,Number(stored)));}catch(_){}
let unlock=false;const active=new Map(),last=new Map();
const uiEvents=new Set(["ui","hover","select","card","draw","turn","room","invalid"]),gains={demon2:.75,hit2:.75,guard2:.8,heal2:.75,reward2:.65,status2:.7,card2:.6,deny:.55,click:.65,fallen:.6};
function prepare(){if(unlock)return;unlock=true;for(const [id,url] of Object.entries(bank)){const a=new Audio(url);a.preload="auto";preloaded[id]=a;}}
function stop(lane){const item=active.get(lane);if(item){item.audio.pause();active.delete(lane);}}
function play(name){
 if(!enabled||!unlock||volume===0)return;
 const lane=uiEvents.has(name)?"ui":"combat",now=performance.now();
 if(now-(last.get(lane)||-1000)<(lane==="ui"?80:95))return;last.set(lane,now);
 const id=aliases[name]||"click";if(!preloaded[id])return;
 stop(lane);const a=preloaded[id].cloneNode(),gain=gains[id]??.65;
 // Two lanes maximum. All samples have soft transients, and conservative independent gains.
 a.volume=Math.min(1,volume*gain);a.playbackRate=1;active.set(lane,{audio:a,gain});
 const end=()=>{if(active.get(lane)?.audio===a)active.delete(lane);};a.addEventListener("ended",end,{once:true});a.addEventListener("error",end,{once:true});a.play().catch(end);
}
function setEnabled(value){enabled=!!value;try{localStorage.setItem("duskbound-sound",enabled?"on":"off")}catch(_){}if(!enabled){for(const lane of [...active.keys()])stop(lane);}else play("ui");return enabled;}
function setVolume(value){volume=Math.max(0,Math.min(1,Number(value)||0));try{localStorage.setItem("duskbound-volume",String(volume));}catch(_){}for(const {audio,gain} of active.values())audio.volume=volume*gain;}
document.addEventListener("pointerdown",prepare,{capture:true,once:true});document.addEventListener("keydown",prepare,{capture:true,once:true});
document.addEventListener("click",e=>{const b=e.target.closest?.("button,a");
 if(b&&!b.disabled&&!b.closest(".hand,.route-node,.event-choice,.room-option,.reward-grid,.enemy,.end-turn,.start,.seed-random")&&b.id!=="sound-toggle")play("ui")},{capture:true});
window.DuskSound={play,setEnabled,enabled:()=>enabled,prepare,volume:setVolume,getVolume:()=>volume};
})();
