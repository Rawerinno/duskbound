/* Gently balanced local action audio; no external calls or playback before interaction. */
(()=>{
"use strict";
const bank=window.DUSK_SOUND_BANK||{},preloaded={},aliases={
 ui:["card",.31,1.05],hover:["card",.18,1.1],card:["card",.52,.98],invalid:["card",.36,.8],strike:["strike",.62,.92],enemyAttack:["enemyAttack",.56,.90],
 spell:["spell",.51,.94],guard:["strike",.40,.74],heal:["heal",.64,.98],buff:["spell",.40,.97],poison:["spell",.32,.82],burn:["enemyAttack",.29,.87],damage:["enemyAttack",.36,.92],venom:["spell",.24,.82],scorch:["spell",.30,.9],frailty:["spell",.22,.84],room:["room",.41,.94],
 event:["room",.46,.86],reward:["reward",.62,.95],recruit:["recruit",.60,.95],defeat:["defeat",.49,.88],victory:["victory",.64,.94],turn:["room",.25,1.03],shop:["reward",.45,1.05],loom:["room",.50,.79],select:["spell",.32,1.05]
};
let enabled=true;try{enabled=localStorage.getItem("duskbound-sound")!=="off"}catch(_){}
let unlock=false,volume=.48,lastUi=0;const active=new Set();
function prepare(){if(unlock)return;unlock=true;for(const [id,url] of Object.entries(bank)){const a=new Audio(url);a.preload="auto";preloaded[id]=a;}}
function play(name){
 if(!enabled||!unlock)return;if(name==="ui"){const now=performance.now();if(now-lastUi<110)return;lastUi=now;}
 const [id,gain,rate]=aliases[name]||aliases.ui;if(!preloaded[id])return;
 // Prevent a rapid sequence of impacts from stacking into an unpleasant peak.
 while(active.size>=3){const earliest=active.values().next().value;earliest.pause();active.delete(earliest);}
 const a=preloaded[id].cloneNode();a.volume=Math.max(0,Math.min(1,gain*volume));a.playbackRate=rate*(.985+Math.random()*.03);active.add(a);const end=()=>active.delete(a);a.addEventListener("ended",end,{once:true});a.addEventListener("error",end,{once:true});a.play().catch(end);
}
function setEnabled(value){enabled=!!value;try{localStorage.setItem("duskbound-sound",enabled?"on":"off")}catch(_){}if(!enabled){for(const a of active)a.pause();active.clear();}else play("select");return enabled;}
document.addEventListener("pointerdown",prepare,{capture:true,once:true});document.addEventListener("keydown",prepare,{capture:true,once:true});
document.addEventListener("click",e=>{const b=e.target.closest?.("button,a");
 // These interactions already play contextual sounds; don't layer a generic click on top.
 if(b&&!b.disabled&&!b.closest(".hand,.route-node,.event-choice,.room-option,.reward-grid,.enemy,.end-turn,.start,.seed-random")&&b.id!=="sound-toggle")play("ui")},{capture:true});
window.DuskSound={play,setEnabled,enabled:()=>enabled,prepare,volume:v=>{volume=Math.max(0,Math.min(1,v));}};
})();
