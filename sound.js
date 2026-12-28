/* Local, optional action audio; no external calls or playback before interaction. */
(()=>{
"use strict";
const bank=window.DUSK_SOUND_BANK||{},preloaded={},aliases={
 ui:["card",.55,1.35],hover:["card",.25,1.65],card:["card",.8,1.1],invalid:["card",.65,.65],strike:["strike",.95,1],enemyAttack:["enemyAttack",.9,1],
 spell:["spell",.78,1],guard:["strike",.65,.65],heal:["heal",.8,1],buff:["spell",.55,1.3],poison:["spell",.4,.75],burn:["enemyAttack",.4,1.4],damage:["enemyAttack",.55,1],room:["room",.55,1],
 event:["room",.65,.86],reward:["reward",.85,1.05],recruit:["recruit",.85,1],defeat:["defeat",.85,1],victory:["victory",.85,1],turn:["room",.32,1.35],shop:["reward",.65,1.2],loom:["room",.8,.72],select:["spell",.45,1.45]
};
let enabled=true;try{enabled=localStorage.getItem("duskbound-sound")!=="off"}catch(_){}
let unlock=false,volume=.65;const active=new Set();
function prepare(){if(unlock)return;unlock=true;for(const [id,url] of Object.entries(bank)){const a=new Audio(url);a.preload="auto";preloaded[id]=a;}}
function play(name){if(!enabled||!unlock)return;const [id,gain,rate]=aliases[name]||aliases.ui;if(!preloaded[id])return;const a=preloaded[id].cloneNode();a.volume=Math.max(0,Math.min(1,gain*volume));a.playbackRate=rate*(.96+Math.random()*.08);active.add(a);const end=()=>active.delete(a);a.addEventListener("ended",end,{once:true});a.addEventListener("error",end,{once:true});a.play().catch(end);}
function setEnabled(value){enabled=!!value;try{localStorage.setItem("duskbound-sound",enabled?"on":"off")}catch(_){}if(!enabled){for(const a of active)a.pause();active.clear();}else play("select");return enabled;}
document.addEventListener("pointerdown",prepare,{capture:true,once:true});document.addEventListener("keydown",prepare,{capture:true,once:true});
document.addEventListener("click",e=>{const b=e.target.closest?.("button,a");if(b&&!b.disabled&&!b.closest(".hand")&&b.id!=="sound-toggle")play("ui")},{capture:true});
window.DuskSound={play,setEnabled,enabled:()=>enabled,prepare,volume:v=>{volume=Math.max(0,Math.min(1,v));}};
})();
