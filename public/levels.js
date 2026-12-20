/* One XP curve used by the server, profile and level table. */
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.LevelProgression=v})(typeof globalThis==="object"?globalThis:this,function(){
 const valid=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
 const xpForLevel=level=>{const n=Math.max(0,valid(level)-1);return 100*n+5*n*(n-1)};
 function levelForXP(value){
  const xp=valid(value);
  let level=Math.floor((Math.sqrt(9025+20*xp)-95)/10)+1;
  while(xpForLevel(level+1)<=xp)level++;
  while(level>1&&xpForLevel(level)>xp)level--;
  return level;
 }
 function progressForXP(value){
  const xp=valid(value),level=levelForXP(xp),start=xpForLevel(level),next=xpForLevel(level+1);
  return {level,start,next,earned:xp-start,required:next-start,remaining:next-xp};
 }
 return {xpForLevel,levelForXP,progressForXP};
});
