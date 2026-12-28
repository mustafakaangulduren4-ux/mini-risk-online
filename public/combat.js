/* Original dice/odds engine: all outcomes are enumerated without weighting any face. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.COMBAT=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const cache=new Map(),oddsCache=new Map();
 const MODES={matched:{name:'3 × 3 · Eşleşen zar',description:'Savunan, seçilen saldırı zarı kadar (en fazla 3) zar atar; mevcut asker sayısı sınırdır.'},classic:{name:'3 × 2 · Klasik oran',description:'Saldıran 1–3, savunan mevcut askerine göre 1–2 zar atar.'}};
 function defenderDice(mode,attackDice,troops){return Math.min(troops,mode==='classic'?2:attackDice);}
 function compare(atk,def){
  const a=atk.slice().sort((x,y)=>y-x),d=def.slice().sort((x,y)=>y-x),pairs=[];
  let attackerLost=0,defenderLost=0;
  for(let i=0;i<Math.min(a.length,d.length);i++){const won=a[i]>d[i];pairs.push({attacker:a[i],defender:d[i],winner:won?'attacker':'defender'});if(won)defenderLost++;else attackerLost++;}
  return {attackDice:a,defenseDice:d,pairs,attackerLost,defenderLost};
 }
 function distribution(a,d){
  const key=a+':'+d;if(cache.has(key))return cache.get(key);
  if(!Number.isInteger(a)||!Number.isInteger(d)||a<1||a>3||d<1||d>3)throw Error('Geçersiz zar sayısı');
  const counts=new Map(),total=6**(a+d),rolls=[];
  function visit(i){
   if(i===a+d){const x=compare(rolls.slice(0,a),rolls.slice(a)),k=x.attackerLost+','+x.defenderLost;counts.set(k,(counts.get(k)||0)+1);return;}
   for(let j=1;j<=6;j++){rolls[i]=j;visit(i+1);}
  }
  visit(0);const result=[...counts].map(([k,n])=>{const [attackerLost,defenderLost]=k.split(',').map(Number);return {attackerLost,defenderLost,count:n,probability:n/total};}).sort((x,y)=>x.attackerLost-y.attackerLost);
  cache.set(key,result);return result;
 }
 // 'source' includes one garrison army that cannot attack. All later rolls use the maximum legal dice.
 function conquestOdds(source,defenders,mode='matched',firstDice=null){
  if(!Object.hasOwn(MODES,mode)||!Number.isSafeInteger(source)||!Number.isSafeInteger(defenders)||source<1||defenders<0)return {probability:null,exact:false};
  const A=source-1,D=defenders;if(D===0)return {probability:1,exact:true};if(A===0)return {probability:0,exact:true};
  if(A*D>300000||A>12000||D>12000)return {probability:null,exact:false};
  const first=Math.min(A,Math.max(1,Math.min(3,firstDice??3))),key=mode+':'+A+':'+D+':'+first;
  if(oddsCache.has(key))return oddsCache.get(key);
  const width=D+1,dp=new Float64Array((A+1)*width);
  for(let a=0;a<=A;a++)dp[a*width]=1;
  for(let a=1;a<=A;a++)for(let d=1;d<=D;d++){
   const ad=Math.min(3,a),dd=defenderDice(mode,ad,d),row=distribution(ad,dd);let sum=0;
   for(const p of row)sum+=p.probability*dp[(a-p.attackerLost)*width+d-p.defenderLost];
   dp[a*width+d]=sum;
  }
  const dd=defenderDice(mode,first,D),prob=distribution(first,dd).reduce((n,p)=>n+p.probability*dp[(A-p.attackerLost)*width+D-p.defenderLost],0);
  const result={probability:Math.max(0,Math.min(1,prob)),exact:true};
  if(oddsCache.size>=2000)oddsCache.clear();oddsCache.set(key,result);return result;
 }
 function roll(a,d,rng=Math.random){const dice=n=>Array.from({length:n},()=>1+Math.floor(rng()*6));return compare(dice(a),dice(d));}
 return {MODES,defenderDice,compare,distribution,conquestOdds,roll};
});
