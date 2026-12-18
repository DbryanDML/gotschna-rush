/* Gotschna rush engine: plays back recorded NetLogo 2.22 Extreme days.
   Each recorded skier's first run is [group, arrivalMinute, dt, code, dt, code, ..., dtTop, 11]
   codes: 0 queue A1, 1 queue A2, 2 gate A1, 3 gate A2 (incl. ticket), 4 lower rooms,
          5 lower cabin, 6 gate B queue, 7 gate B, 8 upper rooms, 9 upper cabin, 11 top. */
(function(root){
const E={days:null};
const STAGE={0:'queue',1:'queue',2:'gate',3:'gate',4:'roomsA',5:'rideA',6:'queueB',7:'gateB',8:'roomsB',9:'rideB',11:'top'};
E.STAGE=STAGE;
E.init=function(days){
  E.days=days.map(d=>{
    const sk=d.sk.map(a=>{const seq=[];for(let i=2;i<a.length;i+=2)seq.push([a[1]+a[i],a[i+1]]);
      const first=seq.find(s=>s[1]<=3);const ent=first&&(first[1]===1||first[1]===3)?1:0;
      const mi=seq.findIndex((s,i)=>i>0&&seq[i-1][1]===5&&s[1]>=6&&s[1]<=8),mid=mi>=0?seq[mi]:null;
      const rb=seq.find(s=>s[1]===9);
      return {g:a[0],arr:a[1],ent,seq,top:seq[seq.length-1][0],mid:mid?mid[0]:null,boardB:rb?rb[0]:null}});
    const byArr=new Map();sk.forEach(s=>{if(!byArr.has(s.arr))byArr.set(s.arr,[]);byArr.get(s.arr).push(s)});
    const byMid=new Map();sk.forEach(s=>{if(s.mid==null)return;if(!byMid.has(s.mid))byMid.set(s.mid,[]);byMid.get(s.mid).push(s)});
    return Object.assign({},d,{sk,byArr,byMid})});
  return E};
/* cls: 'holder' (season pass or ticket in advance) or 'counter'. ent: 0 = A1, 1 = A2 (counter buyers always A2). */
E.match=function(dayIx,T,cls,ent,rnd=Math.random){
  const d=E.days[dayIx],ok=s=>(cls==='counter'?s.g===2:s.g<2);
  if(cls==='counter')ent=1;
  for(let w=0;w<=10;w++){
    let pool=[];for(let m=T-w;m<=T+w;m++)(d.byArr.get(m)||[]).forEach(s=>{if(ok(s)&&s.ent===ent)pool.push(s)});
    if(pool.length>=(w<3?3:1))return pool[Math.floor(rnd()*pool.length)];
  }
  return null};
/* At the mid station. The model fixes how many of a lower cabin's load make the first upper cabin
   (queue order from the lower rooms decides who). Walking keeps your place. Sprinting is a game rule:
   if your place would miss, you win one of the earlier seats with probability pSprint (someone else
   misses instead, so the numbers stay the model's). */
E.midSwap=function(dayIx,ghost,sprint,rnd=Math.random,pSprint=0.5){
  const d=E.days[dayIx],pool=d.byMid.get(ghost.mid)||[];
  if(!sprint||!pool.length)return ghost;
  const first=Math.min(...pool.map(s=>s.boardB));
  if(ghost.boardB<=first||rnd()>=pSprint)return ghost;
  const win=pool.filter(s=>s.boardB===first);return win[Math.floor(rnd()*win.length)]};
/* Player's stages: the first ghost up to the mid station, then the second ghost. */
E.journey=function(g1,g2){
  const seq=g2&&g1.mid!=null&&g2!==g1?g1.seq.filter(s=>s[0]<g1.mid).concat(g2.seq.filter(s=>s[0]>=g1.mid)):g1.seq;
  const st=[];for(let i=0;i<seq.length;i++){const [t,c]=seq[i],end=i+1<seq.length?seq[i+1][0]:t;if(st.length&&st[st.length-1].code===c){st[st.length-1].end=end;continue}st.push({code:c,stage:STAGE[c],start:t,end})}
  return {arr:g1.arr,top:seq[seq.length-1][0],stages:st,climb:seq[seq.length-1][0]-g1.arr}};
/* Lower and upper cabins that left while you were waiting in a stage. */
E.cabinsMissed=function(dayIx,stage){const d=E.days[dayIx],dep=stage.code===4?d.depA:stage.code===6||stage.code===7||stage.code===8?d.depB:[];return dep.filter(m=>m>stage.start&&m<stage.end).length};
/* Crowd in view at a minute: [A1 queue+gate, A2 queue+gate, lower rooms, gate B queue+gate, upper rooms]. */
E.crowd=function(dayIx,minute){const c=E.days[dayIx].crowd;return c[Math.max(0,Math.min(c.length-1,minute-420))]};
E.nextDep=function(dayIx,lift,minute){const dep=lift==='A'?E.days[dayIx].depA:E.days[dayIx].depB;return dep.find(m=>m>=minute)};
root.ENGINE=E;
})(typeof window!=='undefined'?window:globalThis);
