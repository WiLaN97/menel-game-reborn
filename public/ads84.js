"use strict";
/* Calculate from actual layout rectangles rather than squeezing the game or chat. */
function adLayout84(vw,vh,header,workspace,chat){
 const margin=20,gap=12,slots={};
 if(vw<1000||vh<540||!header||!workspace)return slots;
 const left=(edge,max,height,y,min)=>{const width=Math.floor(Math.min(max,edge-margin-gap));return width>=min?{x:margin,y,width,height}:null;};
 slots.topLeft=left(header.left,250,100,8,200);
 const y=Math.max(140,vh-224);
 slots.bottomLeft=left(workspace.left,300,200,y,250);
 const rightEdge=chat&&chat.height>90?Math.min(vw-margin,chat.left-gap):vw-margin;
 const width=Math.floor(Math.min(300,rightEdge-workspace.right-gap));
 slots.bottomRight=width>=250?{x:rightEdge-width,y,width,height:200}:null;
 return slots;
}
if(typeof module!=="undefined"&&module.exports)module.exports={adLayout84};
if(typeof document!=="undefined"){
 const root=document.getElementById("adSlots84"),game=document.getElementById("game");
 if(root&&game){
  const preview=root.dataset.preview==="true";
  const update=()=>{
   if(game.classList.contains("hidden")||(!preview&&root.hidden))return;
   const header=game.querySelector(".masthead"),workspace=game.querySelector(".district-workspace"),chat=game.querySelector("#streetChat");
   if(!header||!workspace)return;
   const chatRect=chat?.getBoundingClientRect();
   const layout=adLayout84(document.documentElement.clientWidth,window.innerHeight,header.getBoundingClientRect(),workspace.getBoundingClientRect(),chatRect);
   root.querySelectorAll("[data-ad-slot84]").forEach(el=>{
    const area=layout[el.dataset.adSlot84];
    el.hidden=!area||(!preview&&el.dataset.adReady!=="true");
    if(area)Object.assign(el.style,{left:area.x+"px",top:area.y+"px",width:area.width+"px",height:area.height+"px"});
    if(preview&&area)el.querySelector("small").textContent=area.width+" × "+area.height+" px";
   });
  };
  if(preview)root.hidden=false;
  window.addEventListener("resize",update,{passive:true});
  if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(update);observer.observe(game);const ws=game.querySelector(".district-workspace");if(ws)observer.observe(ws);}
  if(typeof MutationObserver!=="undefined"){const observer=new MutationObserver(update);observer.observe(document.body,{attributes:true,attributeFilter:["class"]});observer.observe(game,{attributes:true,attributeFilter:["class"]});observer.observe(root,{attributes:true,attributeFilter:["hidden"]});const ribbon=game.querySelector("#cityRibbon");if(ribbon)observer.observe(ribbon,{attributes:true,attributeFilter:["class"]});}
  update();
 }
}
