/* A simple, quiet one-shot soundboard. No randomized pitch, layering, or cinematic endings. */
(()=>{
"use strict";
const bank=window.DUSK_SOUND_BANK||{},preloaded={},aliases={
 ui:"click",hover:"click",card:"card",invalid:"deny",strike:"hit",enemyAttack:"hit",spell:"hit",guard:"guard",heal:"heal",buff:"heal",poison:"hit",burn:"hit",damage:"hit",venom:"card",scorch:"card",frailty:"card",room:"click",event:"confirm",reward:"confirm",recruit:"confirm",defeat:"deny",victory:"confirm",turn:"click",shop:"confirm",loom:"click",select:"click",fallen:"fallen",mark:"card",chill:"card",vulnerable:"card",thorns:"hit",regen:"heal",aegis:"guard"
};
let enabled=true,volume=.25;try{enabled=localStorage.getItem("duskbound-sound")!=="off";const stored=localStorage.getItem("duskbound-volume");if(stored!==null&&Number.isFinite(Number(stored)))volume=Math.max(0,Math.min(1,Number(stored)));}catch(_){}
let unlock=false,last=0,active=null;
function prepare(){if(unlock)return;unlock=true;for(const [id,url] of Object.entries(bank)){const a=new Audio(url);a.preload="auto";preloaded[id]=a;}}
function play(name){
 if(!enabled||!unlock||volume===0)return;
 const now=performance.now();if(now-last<65)return;last=now;
 const id=aliases[name]||"click";if(!preloaded[id])return;
 if(active)active.pause();const a=preloaded[id].cloneNode();a.volume=volume*.8;a.playbackRate=1;active=a;
 const end=()=>{if(active===a)active=null;};a.addEventListener("ended",end,{once:true});a.addEventListener("error",end,{once:true});a.play().catch(end);
}
function setEnabled(value){enabled=!!value;try{localStorage.setItem("duskbound-sound",enabled?"on":"off")}catch(_){}if(!enabled&&active){active.pause();active=null;}else if(enabled)play("ui");return enabled;}
function setVolume(value){volume=Math.max(0,Math.min(1,Number(value)||0));try{localStorage.setItem("duskbound-volume",String(volume));}catch(_){}if(active)active.volume=volume*.8;}
document.addEventListener("pointerdown",prepare,{capture:true,once:true});document.addEventListener("keydown",prepare,{capture:true,once:true});
document.addEventListener("click",e=>{const b=e.target.closest?.("button,a");
 if(b&&!b.disabled&&!b.closest(".hand,.route-node,.event-choice,.room-option,.reward-grid,.enemy,.end-turn,.start,.seed-random")&&b.id!=="sound-toggle")play("ui")},{capture:true});
window.DuskSound={play,setEnabled,enabled:()=>enabled,prepare,volume:setVolume,getVolume:()=>volume};
})();
