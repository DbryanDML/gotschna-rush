/* Gotschna rush – prototype: three characters on an Extreme Saturday. Queue times come from recorded NetLogo days (engine.js). */
{
const W=240,H=400,cv=document.getElementById('scr'),ctx=cv.getContext('2d');
ctx.imageSmoothingEnabled=false;
const E=window.ENGINE;
const P={ink:'#0b1030',navy:'#16245a',blue:'#2c3f8a',sky:'#8ec5ff',snow:'#f4f6fb',shade:'#b9c8e6',rock:'#3a3f5c',rock2:'#2a3266',pine:'#1e6b4a',pine2:'#134d35',red:'#e03c31',yel:'#ffd23f',org:'#ff8c1a',skin:'#f2b48a',brown:'#7a4a2a',grey:'#8a8fa8',lgrey:'#c9cdd8',blk:'#000000',cyan:'#4fd6ff',pink:'#ff6fa8',wht:'#ffffff',green:'#5ad15a',dk:'#1a1d33',mute:'#6f78a8',dim:'#8f97c8'};
const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]};
const R=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function mk(){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}
function px(cx,c,x,y,w=1,h=1){cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),w,h)}
function spr(cx,rows,map,x,y,s=1){x=Math.round(x);y=Math.round(y);for(let r=0;r<rows.length;r++){const row=rows[r];for(let c=0;c<row.length;c++){const col=map[row[c]];if(col){cx.fillStyle=col;cx.fillRect(x+c*s,y+r*s,s,s)}}}}
function line(cx,c,x0,y0,x1,y1){x0|=0;y0|=0;x1|=0;y1|=0;const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let e=dx+dy;cx.fillStyle=c;for(;;){cx.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}

/* ---------- pixel font ---------- */
const FN='"Press Start 2P", monospace';
const tcv=document.createElement('canvas'),tcx=tcv.getContext('2d',{willReadFrequently:true}),gc=new Map();
let fontOK=false;
document.fonts.load('8px "Press Start 2P"').then(()=>{gc.clear();fontOK=true}).catch(()=>{});
setTimeout(()=>{fontOK=true},2500);
function glyph(s,col){const k=s+'\u0001'+col;let g=gc.get(k);if(g)return g;tcx.font='8px '+FN;const w=Math.max(1,Math.ceil(tcx.measureText(s).width));tcv.width=w;tcv.height=9;tcx.font='8px '+FN;tcx.textBaseline='top';tcx.fillStyle=col;tcx.fillText(s,0,0);const d=tcx.getImageData(0,0,w,9),a=d.data,[r,gg,b]=hex(col);for(let i=0;i<a.length;i+=4){if(a[i+3]>=110){a[i]=r;a[i+1]=gg;a[i+2]=b;a[i+3]=255}else a[i+3]=0}g=document.createElement('canvas');g.width=w;g.height=9;g.getContext('2d').putImageData(d,0,0);if(gc.size>3000)gc.clear();gc.set(k,g);return g}
function txt(s,x,y,col,o={}){if(!fontOK||!s)return 0;s=String(s);const sc=o.s||1,g=glyph(s,col),w=g.width*sc;if(o.a==='c')x-=Math.round(w/2);else if(o.a==='r')x-=w;x=Math.round(x);y=Math.round(y);if(o.out){const sg=glyph(s,o.out);for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,-1],[1,-1],[-1,1]])ctx.drawImage(sg,x+dx,y+dy,w,9*sc)}if(o.sh)ctx.drawImage(glyph(s,o.sh),x+sc,y+sc,w,9*sc);ctx.drawImage(g,x,y,w,9*sc);return w}
const wrap=(s,n)=>{const o=[];let l='';for(const w of String(s).split(' ')){if((l?l+' '+w:w).length>n){o.push(l);l=w}else l=l?l+' '+w:w}if(l)o.push(l);return o};
const hm=m=>{m=Math.round(m);return String((m/60|0)%24).padStart(2,'0')+':'+String(((m%60)+60)%60).padStart(2,'0')};
const dur=m=>m>=60?(m/60|0)+'H'+String(m%60).padStart(2,'0'):m+' MIN';

/* ---------- landscape helpers ---------- */
function dsky(cx,cols,y0,y1){const img=cx.getImageData(0,y0,W,y1-y0),d=img.data,rgb=cols.map(hex),n=cols.length-1,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(let y=y0;y<y1;y++){const f=(y-y0)/(y1-y0)*n,i=Math.min(n-1,f|0),fr=f-i;for(let x=0;x<W;x++){const th=(B[(y&3)*4+(x&3)]+.5)/16,c=rgb[fr>th?i+1:i],p=((y-y0)*W+x)*4;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255}}cx.putImageData(img,0,y0)}
const interp=(pts,x)=>{for(let i=0;i<pts.length-1;i++){const[a,b]=pts[i],[c,d]=pts[i+1];if(x>=a&&x<=c)return b+(d-b)*(x-a)/(c-a)}return pts[pts.length-1][1]};
function range(cx,pts,base,cap,capY,shade,yMax=H){const tops=[];for(let x=0;x<W;x++)tops.push(Math.round(interp(pts,x)+Math.sin(x*.9)*.8+Math.sin(x*.21)*1.6));
 for(let x=0;x<W;x++){const t=tops[x];px(cx,base,x,t,1,yMax-t);
  if(cap&&t<capY){const dep=Math.round((capY-t)*.8)+2;for(let y=t;y<t+dep;y++)if(y<t+dep-3||((x+y)&1))px(cx,cap,x,y)}
  if(shade){const s=tops[Math.max(0,x-4)]-t;if(s>0){const dd=Math.min(40,s*5);for(let y=t+1;y<t+dd&&y<yMax;y++){const k=(y-t)/dd;if(k<.5||(k<.8&&((x+y)&1)))px(cx,shade,x,y)}}}}
 return tops}

/* ---------- sprites ---------- */
const FR=["..hhh..k",".hhhhh.k",".ggggg.k",".sssss.k","..sss..k",".jjjjjjk","jjjjjjsk","sjjjjj.k",".jjjjj.k",".pp.pp.k",".pp.pp.k",".bb.bb.k"];
const PW=["...y...k","..hhh..k",".hhhhh.k",".ggggg.k",".sssss.k",".rrrrr.k",".jjjjjjk","jjjjjjsk","sjjjjj.k",".pp.pp.k",".pp.pp.k",".bb.bb.k"];
const KF=[".hhh.",".ggg.",".sss.","jjjjj","sjjjs",".jjj.",".p.p.",".b.b."];
const BK=["..hhh..",".hhhhh.",".hhhhh.","..sss..",".jjjjj.","jjjjjjj","jjjjjjj",".jjjjj.",".pp.pp.",".pp.pp.",".bb.bb."];
const BKS=BK.map((r,i)=>r+(i<10?'k':'.'));
const KB=[".hhh.",".hhh.","..s..","jjjjj","jjjjj",".jjj.",".p.p.",".b.b."];
const HEAD=["..hhh..",".hhhhh.",".hhhhh.","..sss..",".jjjjj.","jjjjjjj"];
const CAB=["....##....","....##....",".########.",".rrrrrrrr.",".rwwrwwrr.",".rwwrwwrr.",".rrrrrrrr.","..rrrrrr.."];
const PINE=["..g..",".gWg.",".ggg.","gWggg","ggggg","..t.."];
const HOUSE=["....SSS....","..SSSSSSS..","SSSSSSSSSSS","eeeeeeeeeee",".bbbbbbbbb.",".bYbbbbbYb.",".bbbbbbbbb.",".bbbddbbbb.",".bbbddbbbb."];
const ARW=["y....","yy...","yyy..","yyyy.","yyy..","yy...","y...."];
const DWN=["ooooooooooo","oyyyyyyyyyo",".oyyyyyyyo.","..oyyyyyo..","...oyyyo...","....oyo....",".....o....."];
const FACE={
 beam:["...yyyyyy...",".yyyyyyyyyy.","yyyyyyyyyyyy","yyykyyyykyyy","yyykyyyykyyy","yyyyyyyyyyyy","ykyyyyyyyyky","yykyyyyyykyy","yyykkkkkkyyy",".yyyyyyyyyy.","..yyyyyyyy..","...yyyyyy..."],
 ok:["...yyyyyy...",".yyyyyyyyyy.","yyyyyyyyyyyy","yyykyyyykyyy","yyykyyyykyyy","yyyyyyyyyyyy","yyyyyyyyyyyy","yyyyyyyyyyyy","yyykkkkkkyyy",".yyyyyyyyyy.","..yyyyyyyy..","...yyyyyy..."],
 grr:["...yyyyyy...",".yyyyyyyyyy.","yykyyyyyykyy","yyykkyykkyyy","yyykyyyykyyy","yyyyyyyyyyyy","yyyyyyyyyyyy","yyykkkkkkyyy","yykyyyyyykyy","ykyyyyyyyyky","..yyyyyyyy..","...yyyyyy..."]};
const mp=(h,j,k,extra={})=>Object.assign({h,j,k,g:P.cyan,s:P.skin,p:'#2a3266',b:P.blk,r:P.brown,y:P.pink},extra);
const CHARS=[
 {name:'SINGLE SKIER',parts:[{f:FR,b:BKS,m:mp(P.wht,P.red,P.yel)}]},
 {name:'FAMILY',parts:[{f:FR,b:BKS,m:mp(P.blue,P.cyan,P.red)},{f:KF,b:KB,m:mp(P.yel,P.pink,P.red),kid:1},{f:KF,b:KB,m:mp(P.red,P.green,P.yel),kid:1},{f:FR,b:BKS,m:mp(P.red,P.yel,P.cyan)}]},
 {name:'POWDER',parts:[{f:PW,b:BKS,m:mp(P.rock,P.org,P.blk,{y:P.yel})},{f:PW,b:BKS,m:mp(P.red,P.green,P.wht,{y:P.wht})},{f:PW,b:BKS,m:mp(P.wht,P.blue,P.yel,{y:P.red})}]},
 {name:'PARENTS',parts:[{f:FR,b:BKS,m:mp(P.blue,P.cyan,P.red)},{f:FR,b:BKS,m:mp(P.red,P.yel,P.cyan)}]},
 {name:'COUPLE',parts:[{f:FR,b:BKS,m:mp(P.wht,P.pink,P.wht)},{f:FR,b:BKS,m:mp(P.blk,P.blue,P.wht)}]},
 {name:'TEENS',parts:[{f:FR,b:BKS,m:mp(P.green,P.yel,P.pink)},{f:FR,b:BKS,m:mp(P.pink,P.cyan,P.yel)},{f:FR,b:BKS,m:mp(P.org,P.green,P.cyan)}]},
 {name:'RETIRED',parts:[{f:FR,b:BKS,m:mp(P.lgrey,P.brown,P.grey)}]}];
const PICK=[{ci:0,name:'SINGLE SKIER',l1:'ON YOUR OWN',l2:'TRAIN OR CAR'},{ci:1,name:'FAMILY',l1:'2 ADULTS, 2 KIDS',l2:'HOTEL, WALK OR BUS'},{ci:2,name:'POWDER HOUNDS',l1:'3 LOCALS',l2:'SEASON PASSES'},
 {ci:4,name:'THE COUPLE',l1:'2 ADULTS, ZURICH',l2:'CAR OR TRAIN'},{ci:5,name:'TEENAGE FRIENDS',l1:'4 FRIENDS, AGED 16',l2:'TRAIN OR BUS'},{ci:6,name:'RETIRED LOCAL',l1:'SEEN IT ALL',l2:'WALK OR BUS'}];
function drawChar(ch,cx,y,s,back){const parts=CHARS[ch].parts;let w=0;for(const p of parts)w+=(p.kid?5:8);w+=parts.length-1;let x=cx-w*s/2;for(const p of parts){const rows=back?p.b:p.f,dy=(12-rows.length)*s;spr(ctx,rows,p.m,x,y+dy,s);x+=((p.kid?5:8)+1)*s}}
const JK=[P.red,P.cyan,P.yel,P.pink,P.org,P.green,P.blue,P.wht,P.brown,'#9b5de5'],HM=[P.blk,P.wht,P.red,P.yel,P.rock,P.blue],SK=[P.yel,P.red,P.blk,P.cyan,P.wht];

/* ---------- backgrounds ---------- */
function mountain(cx,sky,rnd,night){
 dsky(cx,sky,0,178);
 range(cx,[[0,172],[25,150],[50,160],[85,120],[110,142],[140,128],[170,152],[200,138],[240,152]],night?P.rock2:'#7f93c9','#e6eefc',152);
 const fr=range(cx,[[0,262],[40,244],[90,222],[140,196],[185,142],[205,126],[225,136],[240,150]],P.snow,null,0,P.shade);
 for(let i=0;i<14;i++){const x=40+rnd()*190|0,y=fr[x]+6+rnd()*30;line(cx,P.rock,x,y,x+4+rnd()*6,y+3+rnd()*4)}
 const pines=[];for(let i=0;i<90;i++){const x=rnd()*236|0,y=Math.max(fr[x]+6,236)+rnd()*58;if(y<296)pines.push([x,y])}
 pines.sort((a,b)=>a[1]-b[1]).forEach(([x,y])=>spr(cx,PINE,{g:rnd()<.5?P.pine:P.pine2,W:P.snow,t:P.brown},x,y));
 line(cx,P.dk,30,302,119,227);line(cx,P.dk,32,303,121,228);line(cx,P.dk,119,227,205,113);line(cx,P.dk,121,228,207,114);
 px(cx,'#5a5f78',12,304,28,14);px(cx,P.red,10,300,32,4);for(let x=15;x<36;x+=6)px(cx,P.yel,x,308,3,3);
 px(cx,'#5a5f78',112,229,16,8);px(cx,P.red,110,226,20,3);px(cx,P.yel,116,231,3,2);
 px(cx,'#5a5f78',197,115,20,10);px(cx,P.red,195,112,24,3);px(cx,P.yel,201,118,3,2);
 [[48,306],[66,313],[88,304],[150,309],[172,315],[198,305],[222,313]].forEach(([x,y])=>spr(cx,HOUSE,{S:P.snow,e:'#3b2414',b:P.brown,Y:P.yel,d:'#2b1a10'},x,y));
}
const V=[30,302],M=[119,227],S=[205,113];
const [bgT,bt]=mk(),rT=R(7);mountain(bt,['#0b1030','#0b1030','#16245a','#2c3f8a','#c8553d','#ff8c1a','#ffd23f'],rT,true);
px(bt,P.ink,0,334,W,66);px(bt,P.blue,0,334,W,1);
const stars=[];for(let i=0;i<55;i++)stars.push({x:rT()*W|0,y:rT()*118|0,p:rT()*40|0,b:rT()<.3});
const [bgD,bd]=mk();mountain(bd,['#2c6fd6','#4f8fe0','#8ec5ff','#cfe8ff'],R(9),false);
for(let a=0;a<6.28;a+=.4)line(bd,'#fff2b0',40+Math.cos(a)*9,40+Math.sin(a)*9,40+Math.cos(a)*15,40+Math.sin(a)*15);
px(bd,P.yel,33,33,15,15);px(bd,'#fff2b0',36,36,9,9);

/* Friday evening */
const [bgF,bf]=mk(),rF=R(21);
px(bf,'#1b1f3a',0,28,W,224);px(bf,'#232849',0,28,W,6);px(bf,'#3a2a20',0,220,W,32);for(let x=0;x<W;x+=16)px(bf,'#2b1f18',x,220,1,32);px(bf,'#4a3628',0,220,W,1);
px(bf,'#5a5f78',16,44,108,108);px(bf,P.ink,19,47,102,102);
for(let i=0;i<40;i++)px(bf,rF()<.3?P.wht:'#7f93c9',20+rF()*100,48+rF()*50);
px(bf,P.snow,94,56,8,8);px(bf,P.snow,92,58,12,4);px(bf,P.ink,97,56,5,5);
[[20,112,18,38],[38,98,14,52],[52,118,20,32],[72,104,12,46],[84,92,16,58],[100,114,20,36]].forEach(([x,y,w,h])=>{px(bf,'#16245a',x,y,w,h);for(let yy=y+3;yy<y+h-2;yy+=5)for(let xx=x+2;xx<x+w-2;xx+=4)if(rF()<.45)px(bf,P.yel,xx,yy,2,2)});
px(bf,'#5a5f78',19,96,102,2);px(bf,'#5a5f78',69,47,2,102);
px(bf,'#7a4a2a',128,172,104,5);px(bf,'#5a3a20',134,177,4,43);px(bf,'#5a3a20',222,177,4,43);
px(bf,P.grey,150,168,52,4);px(bf,'#2a3266',154,136,44,32);px(bf,'#0b1030',156,138,40,28);
for(let y=142;y<162;y+=4)px(bf,P.cyan,159,y,10+(rF()*24|0),1);
px(bf,'#fff2b0',134,150,10,2);px(bf,'#7a4a2a',138,152,2,20);
px(bf,P.lgrey,154,58,48,16);px(bf,P.dk,155,59,46,14);
[[206,P.yel],[212,P.red]].forEach(([x,c])=>{px(bf,c,x,84,3,136);px(bf,P.blk,x-1,170,5,6)});
/* train */
const [bgR,br]=mk();
px(br,P.lgrey,0,28,W,18);for(let x=10;x<W;x+=40)px(br,P.wht,x,32,20,3);
px(br,'#2c5a4a',0,46,W,206);
[[6,78],[84,156],[162,234]].forEach(([a,b])=>{px(br,'#5a5f78',a-2,52,b-a+4,74)});
px(br,'#24463a',0,130,W,122);
/* bus */
const [bgB,bb]=mk();
px(bb,'#d8dce6',0,28,W,16);px(bb,'#3b5bb5',0,44,W,208);
for(const [a1,b1] of [[4,58],[62,116],[120,174],[178,232]])px(bb,'#2a2f4a',a1-2,52,b1-a1+4,62);
px(bb,'#24306a',0,116,W,136);for(let x=20;x<W;x+=50){px(bb,P.yel,x,44,3,120);px(bb,'#c9a020',x,44,1,120)}
px(bb,P.grey,0,40,W,3);for(let x=8;x<W;x+=18)px(bb,P.lgrey,x,43,3,8);
/* tunnel */
const [bgU,bu]=mk(),rU=R(11);
px(bu,P.blk,0,0,W,28);dsky(bu,['#3d7ad6','#8ec5ff','#d6ecff'],28,132);
const ur=range(bu,[[0,126],[50,112],[110,92],[170,66],[210,46],[240,38]],P.snow,null,0,P.shade,256);
for(let i=0;i<40;i++){const x=rU()*236|0,y=Math.max(ur[x]+8,112)+rU()*34;if(y<150)spr(bu,PINE,{g:rU()<.5?P.pine:P.pine2,W:P.snow,t:P.brown},x,y)}
line(bu,P.dk,206,88,240,47);line(bu,P.dk,208,89,240,50);
px(bu,'#dfe6f0',0,156,W,96);for(let i=0;i<500;i++)px(bu,'#c9d3e4',rU()*W,156+rU()*96);
/* the valley station (Dan's photos): forest behind; low dark roof, cream wall with gold name and flags, dark canopy band, stone pillars, two blue doors */
const fr2=range(bu,[[0,112],[40,104],[90,98],[140,92],[190,84],[240,76]],P.pine2,null,0,null,157);
for(let x=0;x<W;x+=3){const y=fr2[x]-4+(rU()*4|0);spr(bu,PINE,{g:rU()<.5?P.pine:P.pine2,W:P.snow,t:P.brown},x-2,y)}
for(let i=0;i<60;i++){const x=rU()*236|0,y=fr2[x]+4+rU()*40;if(y<150)spr(bu,PINE,{g:rU()<.5?P.pine:'#245e44',W:P.snow,t:P.brown},x,y)}
px(bu,P.snow,94,83,124,3);px(bu,'#3a3330',94,86,124,7);px(bu,'#241d1a',94,93,124,1);
px(bu,'#ece6d8',98,94,116,22);px(bu,'#6b4426',202,94,12,22);px(bu,'#2a2f3a',205,99,6,8);
for(let i=0,x=104;x<198;x+=8,i++){const f=[['#e03c31',P.wht],['#2c3f8a','#ffd23f'],[P.wht,'#e03c31'],['#1e6b4a',P.wht]][i%4];px(bu,'#8a8fa8',x,108,1,7);px(bu,f[0],x+1,108,2,3);px(bu,f[1],x+3,108,1,3)}
px(bu,'#4b534d',94,116,124,7);for(let x=96;x<218;x+=8)px(bu,'#5e6760',x,117,1,5);px(bu,'#2b2b30',94,123,124,2);
px(bu,'#d8d2c4',98,125,116,31);
for(const [a,w] of[[98,10],[152,10],[190,24]])for(let y=125;y<156;y+=3)for(let x=a-((y/3|0)%2)*2;x<a+w;x+=5){const xa=Math.max(x,a);px(bu,(x*7+y*3)%11<4?'#a3aca5':'#8f9993',xa,y,Math.min(4,a+w-xa),2)}
for(const x of[126,162]){px(bu,'#2a3fb0',x,131,24,25);px(bu,'#5a7a96',x+2,133,9,23);px(bu,'#5a7a96',x+13,133,9,23);px(bu,'#8fb0c8',x+3,135,1,8);px(bu,'#8fb0c8',x+14,135,1,8)}
px(bu,'#b9bec6',120,154,72,2);
px(bu,P.brown,26,236,32,14);for(let x=24;x<60;x+=4)px(bu,x%8?P.red:P.wht,x,230,4,5);
const [bgW,bw]=mk();
for(let x=0;x<W;x++){const ya=(x<22||x>217)?252:60;
 for(let y=28;y<ya;y++)px(bw,(x%14===0)?'#6e7178':(y<34?'#6a6d74':'#7d8088'),x,y)
 if(x>=22&&x<=217)px(bw,'#5a5f78',x,ya-1)}
px(bw,'#5a5f78',21,88,1,164);px(bw,'#5a5f78',218,88,1,164);
px(bw,'#fff6c0',40,44,60,2);px(bw,'#fff6c0',140,44,60,2);
px(bw,'#1a1b24',22,250,196,2);
/* dialogue frame */
const [bgX,bx]=mk();px(bx,P.blk,0,252,W,148);px(bx,P.wht,4,256,232,140);px(bx,P.blue,5,257,230,138);px(bx,P.ink,7,259,226,134);
/* arriving at Klosters Platz (Dan's photo IMG_1432): canopy, platform curving away, red train, forest and peaks */
const [bgK,bk]=mk(),rK=R(71);
dsky(bk,['#7f97c0','#aebfd8','#dde6f0'],28,170);
range(bk,[[0,150],[70,128],[104,90],[124,108],[150,98],[176,118],[240,136]],'#7f93c9',P.snow,122,null,170);
const fk=range(bk,[[0,172],[130,170],[170,110],[205,70],[240,46]],P.pine2,null,0,null,170);for(let i=0;i<70;i++){const x=120+rK()*118|0,y=fk[x]+rK()*30;if(y<160)spr(bk,PINE,{g:rK()<.5?P.pine:P.pine2,W:P.snow,t:P.brown},x,y)}
line(bk,'#c9cdd8',150,92,240,112);line(bk,'#c9cdd8',150,96,240,116);for(let x=152;x<240;x+=6)line(bk,'#c9cdd8',x,92+(x-150)*20/90,x+4,96+(x-150)*20/90);
line(bk,'#5a5f78',100,122,240,98);line(bk,'#5a5f78',100,126,240,106);
for(let x=0;x<W;x++){const e=Math.round(104-x*76/200);if(e>28){px(bk,'#3a2a20',x,28,1,e-28);for(let y=30;y<e;y+=5)px(bk,'#2a1e16',x,y,1,1);px(bk,'#1d1f26',x,e-4,1,4)}}
for(let i=0;i<5;i++){const x=14+i*36,y=Math.round(104-x*76/200)-12;line(bk,'#fff6c0',x,y,x+16,y-6)}
for(let x=0;x<W;x++){const e=Math.round(146+x*0.44);px(bk,'#e8ecf2',x,140,1,e-138);for(let y=143;y<e;y+=9)px(bk,'#b9c4d6',x,y,1,1)}
for(const o of[0,14])line(bk,'#3a3d44',40,150+o*0.4,240,212+o);
const pe=x=>Math.round(146+x*0.44);
for(let y=140;y<252;y++){const xe=Math.min(W,Math.max(0,(y-146)/0.44));px(bk,'#8f949e',0,y,Math.round(xe),1)}
for(let x=0;x<W;x+=1){const y=pe(x);px(bk,'#d8d2a8',x,y-3,1,2);if((x>>2)&1)px(bk,'#c9c090',x,y-6,1,2)}
for(let i=0;i<300;i++){const x=rK()*W,y=150+rK()*100;if(y<pe(x)-8)px(bk,rK()<.5?'#858a94':'#9aa0aa',x,y)}
line(bk,'#5a4a3a',0,196,120,252);line(bk,'#5a4a3a',2,196,122,252);
/* the train, in perspective along the platform */
for(let x=58;x<W;x++){const u=(x-58)/182,top=Math.round(126-u*38),bot=Math.round(152+u*46),h=bot-top;
 px(bk,'#d8dbe0',x,top,1,Math.max(1,Math.round(h*.1)));px(bk,P.red,x,top+Math.round(h*.1),1,h-Math.round(h*.1));
 px(bk,'#ffd23f',x,top+Math.round(h*.12),1,1);
 const seg=Math.floor(Math.pow(u,.8)*14);const door=seg===10||seg===4;
 if(door){px(bk,'#e8ecf2',x,top+Math.round(h*.16),1,Math.round(h*.7));if(seg===10&&((x>>1)&1))px(bk,'#9aa0aa',x,top+Math.round(h*.2),1,Math.round(h*.5))}
 else if(seg%2===0){px(bk,'#2a2f3a',x,top+Math.round(h*.18),1,Math.round(h*.34));px(bk,'#e8c87a',x,top+Math.round(h*.22),1,Math.round(h*.24))}
 px(bk,P.wht,x,top+Math.round(h*.74),1,Math.max(1,Math.round(h*.03)));px(bk,'#8f1d18',x,bot-Math.round(h*.08),1,Math.round(h*.08));px(bk,'#2b2b30',x,bot,1,Math.max(1,Math.round(h*.05)))}
px(bk,'#a81f18',56,124,4,28);px(bk,'#2a2f3a',57,128,2,8);
px(bk,'#1f2f8a',14,124,9,9);px(bk,'#1f2f8a',24,124,9,9);px(bk,P.wht,17,126,3,5);px(bk,P.wht,28,126,2,5);
/* pictures made from Dan's photos (AI redraw in ElevenLabs, fitted to 240x224 and 32 colours); the drawn versions stay as a fallback */
const ART={};for(const k of['arrive','busarrive','underpass','ticketqueue','firstsight','nearly','powderdawn','evening','view','entrance','kasse','cabin','mid','carpark','hotel','trainin','home','businside','zurich','hotelroom','teenroom','alarm','carpark1','carpark2','carpark3','firstsight_s','firstsight_m','nearly_s','nearly_m','ticketqueue_s','ticketqueue_m','carside','carside_s','carside_m','rooms_s','rooms_m','rooms','sprint','midbusy','bus2','boarding','cabinin','upview','topin','topout','topq','lunch','overview','cabinarr','curveball','jam','oldfriends','gate','nearly_v1','skischool','gate_t','switchpoint','entrance_m','entrance_b','kasse_s','sprint_q','topin_q','kasse_m']){const im=new Image();im.onload=()=>{ART[k]=im};im.src='art/'+k+'.png'}
const SKS={};for(const k of['skiers_s','skiers_m']){const im=new Image();im.onload=()=>{SKS[k]=im};im.src='art/'+k+'.png'}
function skier(sz,i,x,y){const im=SKS[sz?'skiers_m':'skiers_s'];if(!im)return false;const cw=sz?64:40,ch=sz?46:32;ctx.drawImage(im,i*cw,0,cw,ch,x,y,cw,ch);return true}
function art(k){if(ART[k]){ctx.drawImage(ART[k],0,28);return true}return false}
/* waiting rooms */
const [bgA,ba]=mk();
px(ba,'#9aa0b0',0,28,W,120);px(ba,'#7a8090',0,148,W,104);px(ba,'#5a5f78',0,200,W,52);
for(let x=10;x<W;x+=46){px(ba,'#fff6c0',x,32,26,3);px(ba,'#c9cdd8',x,35,26,1)}
px(ba,'#5a5f78',84,58,72,90);px(ba,P.dk,88,62,64,86);
px(ba,P.yel,96,44,48,11);
/* mid station (Dan's photos): the cabin arrives behind blue glass doors; inside, a grating floor and three turnstiles to the upper section */
const [bgM,bm]=mk();
px(bm,'#9aa0b0',0,28,W,172);px(bm,'#868c9c',0,28,W,10);
for(let x=12;x<150;x+=48){px(bm,'#fff6c0',x,40,24,3);px(bm,'#c9cdd8',x,43,24,1)}
px(bm,'#e6e9f0',8,52,104,16);px(bm,P.rock,8,67,104,1);
px(bm,'#d6ecff',158,70,80,130);px(bm,'#b8d4ee',158,70,80,20);px(bm,'#9aa0aa',158,170,80,30);
px(bm,P.dk,196,70,2,18);px(bm,P.red,166,88,66,62);for(let x=170;x<228;x+=14)px(bm,'#fff2b0',x,96,10,16);px(bm,'#9e1f1a',166,142,66,8);
px(bm,'#2a3fb0',154,66,88,4);px(bm,'#2a3fb0',154,66,4,134);px(bm,'#2a3fb0',236,66,4,134);
px(bm,'#1e9a4a',186,58,20,6);px(bm,P.wht,190,60,5,2);
px(bm,'#5a5f78',0,200,W,52);px(bm,'#4a4f66',0,200,W,2);for(let y=204;y<252;y+=4)px(bm,'#4a4f66',0,y,W,1);for(let x=2;x<W;x+=4)px(bm,'#52576e',x,202,1,50);
for(const x of[30,46,62]){px(bm,P.lgrey,x-1,166,4,34);px(bm,P.wht,x-1,166,1,34);px(bm,'#3a3d44',x-3,198,8,2);px(bm,P.lgrey,x-6,178,14,2);px(bm,P.green,x,169,2,2)}
px(bm,P.yel,24,148,44,12);px(bm,P.blk,24,160,44,1);
/* top */
const [bgP,bp]=mk(),rP=R(31);
dsky(bp,['#1f5fcf','#4f8fe0','#8ec5ff','#d6ecff'],28,150);
range(bp,[[0,130],[30,104],[60,118],[95,86],[130,112],[160,96],[200,120],[240,100]],'#7f93c9','#eef3fd',122,null,160);
range(bp,[[0,170],[80,160],[160,166],[240,156]],P.snow,null,0,P.shade,252);
px(bp,'#5a5f78',140,118,80,62);px(bp,P.rock,136,114,88,5);px(bp,P.red,146,124,68,11);for(let x=148;x<214;x+=12)px(bp,P.rock2,x,142,8,10);
px(bp,P.brown,40,170,3,46);px(bp,P.yel,26,170,30,9);px(bp,P.yel,56,172,4,5);
for(let a=0;a<6.28;a+=.4)line(bp,'#fff2b0',18+Math.cos(a)*8,52+Math.sin(a)*8,18+Math.cos(a)*13,52+Math.sin(a)*13);px(bp,P.yel,12,46,13,13);

/* ---------- sprite cache (people are drawn as small images) ---------- */
const sc=new Map();
function sprImg(rows,map){const k=rows.length+':'+rows[0].length+':'+rows.join('')+JSON.stringify(map);let c=sc.get(k);if(c)return c;c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const x=c.getContext('2d');rows.forEach((r,y)=>{for(let i=0;i<r.length;i++){const col=map[r[i]];if(col){x.fillStyle=col;x.fillRect(i,y,1,1)}}});sc.set(k,c);return c}
const MARMOT=["..bb..bb..",".bbbbbbbb.","bbwbbbbwbb","bbkbbbbkbb","bbbbnnbbbb",".bbbttbbb.",".bbbbbbbb.","bbccccccbb","bbccccccbb",".bbccccbb.",".bb....bb."];
const MEDAL=["..rr..rr..","..rr..rr..","...rrrr...","..yyyyyy..",".yyyooyyy.","yyyoyyoyyy","yyoyyyyoyy","yyyoyyoyyy",".yyyooyyy.","..yyyyyy.."];

/* ---------- people in scenes ---------- */
const pick=(a,r)=>a[r()*a.length|0];
const newP=(x,y,i)=>({x,y,i,m:mp(pick(HM,rU),pick(JK,rU),pick(SK,rU)),ski:rU()<.45});
/* the two queues snake back from their doors towards the tunnel */
const PATHS=[[[138,158],[138,170],[46,170],[46,190],[112,190],[112,210],[46,210],[46,230],[96,242]],[[174,158],[174,170],[212,170],[212,190],[152,190],[152,210],[212,210],[212,230],[146,242]]];
function pathPeople(pts){const out=[];let s=0;const seg=[];for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],L=Math.hypot(c-a,d-b);seg.push([a,b,c,d,L,s]);s+=L}
 for(let k=0,d=0;d<s;k++,d+=3.2){const g=seg.find(q=>d>=q[5]&&d<=q[5]+q[4])||seg[seg.length-1],f=(d-g[5])/g[4],x=g[0]+(g[2]-g[0])*f,y=g[1]+(g[3]-g[1])*f,nx=-(g[3]-g[1])/g[4],ny=(g[2]-g[0])/g[4],o=(k&1?3:-3)+(rU()*2-1);out.push(Object.assign(newP(x+nx*o-3,y+ny*o-11,out.length),{k}))}return out}
const QPEOPLE=PATHS.map(pathPeople);
const LANCE=QPEOPLE[0][60];if(LANCE){LANCE.lance=1;LANCE.ski=false}
const roomPeople=[];for(let y=150;y<246;y+=9)for(let x=4+((y/9)&1)*4;x<232;x+=9)roomPeople.push(newP(x+(rU()*3|0),y,roomPeople.length));
let midSeen=null,midT=0;const midPeople=[];for(let y=150;y<246;y+=8)for(let x=74+((y/8)&1)*4;x<150;x+=8)midPeople.push(newP(x+(rU()*3|0),y,midPeople.length));
midPeople.sort((a,b)=>(a.x-74)**2+(a.y-196)**2-((b.x-74)**2+(b.y-196)**2));
let t=0;
function person(p){const dy=((t>>4)+p.i*5)%17===0?-1:0;ctx.drawImage(sprImg(p.ski?BKS:BK,p.m),Math.round(p.x),Math.round(p.y+dy));if(p.lance){px(ctx,p.m.k,p.x-7,p.y+5+dy,22,1);px(ctx,P.yel,p.x-7,p.y+6+dy,22,1)}}
function cabin(cx,cy,s){spr(ctx,CAB,{'#':P.grey,r:P.red,w:'#fff2b0'},cx-5*s,cy,s)}

/* ---------- sound ---------- */
let AC=null,snd=false;
function beep(f,d=.05,v=.09,when=0,type='square'){if(!snd||!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t0=AC.currentTime+when;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(AC.destination);o.start(t0);o.stop(t0+d+.02)}catch(e){}}
const jingle=()=>[523,659,784,1047].forEach((f,i)=>beep(f,.12,.1,i*.09));
const sad=()=>[392,330,262,196].forEach((f,i)=>beep(f,.18,.1,i*.16,'triangle'));
const ding=()=>{beep(1568,.08,.08);beep(2093,.12,.07,.08)};

/* ---------- data ---------- */
let loaded=false,loadMsg='LOADING THE CROWD',loadPct=0;
(async()=>{try{const r=await fetch('days_ext.json');const total=+r.headers.get('content-length')||3200000;const rd=r.body&&r.body.getReader?r.body.getReader():null;let txt2;
 if(rd){const parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;loadPct=Math.min(99,Math.round(100*got/total))}const all=new Uint8Array(got);let o=0;for(const p of parts){all.set(p,o);o+=p.length}txt2=new TextDecoder().decode(all)}else txt2=await r.text();
 E.init(JSON.parse(txt2));loaded=true;loadPct=100}catch(e){loadMsg='CROWD FAILED TO LOAD'}})();

/* ---------- game state ---------- */
/* Per character: party size, waiting drain multiplier, ways to travel, wake-up times. Arrival = the minute you reach the lift. */
/* local buses reaching the lift, from the model's timetable (lines 231, 232, 234, 235, 237) */
const BUSES=(()=>{const b=[468,471,474,480,530,600];for(let m=470;m<930;m+=30)b.push(m);for(let m=505;m<930;m+=60)b.push(m,m+29);for(let m=525;m<930;m+=60)b.push(m);for(let m=498;m<930;m+=15)if(m!==753&&m!==873)b.push(m);return [...new Set(b)].sort((x,y)=>x-y)})();
const nextBus=m=>BUSES.find(b=>b>=m)??m;
/* trains from Zurich reach Klosters Platz every 30 minutes (:28 and :58) on winter weekends; six choices, alarm 30 min before the 2-hour journey */
const ZTRAINS=[[448,-20],[478,-15],[508,-10],[538,-5],[568,0],[628,0]].map(([t,c])=>({t,m:t-150,lab:hm(t-150),cost:c}));
const WHO=[
 {name:'SINGLE SKIER',party:1,mult:1,bonus:'AT THE TOP BY 09:00',alarm:'WHAT TIME FOR THE ALARM?',modes:[['TRAIN FROM ZURICH','train'],['DRIVE FROM ZURICH','car']],
  opts:[{lab:'04:45',m:285,cost:-20},{lab:'05:45',m:345,cost:-10},{lab:'06:45',m:405,cost:0},{lab:'07:45',m:465,cost:0}],
  topts:ZTRAINS,
  leave:(o,mode)=>mode==='train'?o.t-120:o.m+40,arr:(o,mode)=>mode==='train'?o.t:o.m+40+105},
 {name:'FAMILY',party:4,mult:1.25,bonus:'EVERYONE AT THE TOP, NO TEARS',alarm:'WHAT TIME IS BREAKFAST?',modes:[['WALK FROM THE HOTEL','walk'],['TAKE THE BUS','bus']],
  opts:[{lab:'06:30',m:390,cost:-10},{lab:'07:15',m:435,cost:-5},{lab:'08:00',m:480,cost:0},{lab:'08:45',m:525,cost:0}],
  leave:(o,mode)=>mode==='walk'?o.m+60:nextBus(o.m+60+5)-5,arr:(o,mode)=>mode==='walk'?o.m+70:nextBus(o.m+60+5)},
 {name:'POWDER',party:3,mult:1.25,bonus:'AT THE TOP BEFORE 08:30',alarm:'WHAT TIME FOR THE ALARM?',modes:[['DRIVE IN','car'],['TAKE THE BUS','bus']],
  opts:[{lab:'06:30',m:390,cost:0},{lab:'07:15',m:435,cost:0},{lab:'08:00',m:480,cost:0},{lab:'08:45',m:525,cost:0}],
  leave:(o,mode)=>mode==='car'?o.m+40:nextBus(o.m+40+8)-8,arr:(o,mode)=>mode==='car'?o.m+50:nextBus(o.m+40+8)},
 {name:'COUPLE',party:2,mult:1,bonus:'LUNCH AT THE TOP TOGETHER',alarm:'WHAT TIME FOR THE ALARM?',modes:[['DRIVE FROM ZURICH','car'],['TRAIN FROM ZURICH','train']],
  opts:[{lab:'04:45',m:285,cost:-20},{lab:'05:45',m:345,cost:-10},{lab:'06:45',m:405,cost:0},{lab:'07:45',m:465,cost:0}],
  topts:ZTRAINS,
  leave:(o,mode)=>mode==='train'?o.t-120:o.m+40,arr:(o,mode)=>mode==='train'?o.t:o.m+40+105},
 {name:'TEENS',party:4,mult:.7,bonus:'THE WHOLE GANG IN ONE CABIN',alarm:'WHAT TIME FOR THE ALARM?',modes:[['TRAIN FROM LANDQUART','train'],['BUS FROM LANDQUART','bus']],
  opts:[{lab:'06:00',m:360,cost:-10},{lab:'06:45',m:405,cost:-5},{lab:'07:30',m:450,cost:0},{lab:'08:15',m:495,cost:0}],
  leave:(o,mode)=>mode==='train'?nextTrain(o.m+30+45)-45:nextBus(o.m+30+50)-50,arr:(o,mode)=>mode==='train'?nextTrain(o.m+30+45):nextBus(o.m+30+50)},
 {name:'RETIRED',party:1,mult:.5,bonus:'NEVER STAND STILL FOR MORE THAN 5 MINUTES',alarm:'WHEN WILL YOU SET OFF?',noAlarm:1,modes:[['WALK FROM HOME','walk'],['TAKE THE BUS','bus']],
  opts:[{lab:'07:15',m:435,cost:0},{lab:'08:00',m:480,cost:0},{lab:'09:00',m:540,cost:0},{lab:'10:00',m:600,cost:0}],
  leave:(o,mode)=>mode==='walk'?o.m:nextBus(o.m+5)-5,arr:(o,mode)=>mode==='walk'?o.m+15:nextBus(o.m+5)}];
const nextTrain=m=>{let x=448;while(x<m)x+=30;return x};   // trains from Landquart reach Klosters at :28 and :58
WHO.forEach(w=>{w.opts.forEach((o,i)=>o.i=i);if(w.topts&&w.topts!==ZTRAINS)w.topts.forEach((o,i)=>o.i=i)});ZTRAINS.forEach((o,i)=>o.i=i);
const OPTS=w=>G&&G.mode==='train'&&w.topts?w.topts:w.opts;
const FACTS=['BETWEEN 08:15 AND 09:45, 1,600 SKIERS AN HOUR ARRIVE FOR A LIFT THAT CARRIES 1,100.','AT THE PEAK ABOUT 1 IN 4 FIRST RUNS MISSES AN UPPER CABIN AT THE MID STATION.','STANDING STILL FEELS TWICE AS LONG AS RIDING. THE QUEUE IS MOSTLY STANDING STILL.'];
const ROOMLINES=['STANDING STILL, ALL HOLDING SKIS AT SLIGHTLY DIFFERENT ANGLES.','THE WAITING ROOM IS FULL IN THE WAY ONLY SKI BOOTS CAN MAKE A ROOM FULL.','A CHILD ASKS WHETHER THIS IS THE RIDE.'];
const QLINES=['THE QUEUE HAS THREE SPEEDS: SHUFFLE, STOP AND SIGH.','SOMEONE TURNS ROUND WITH SKIS ON THEIR SHOULDER. EVERYONE DUCKS, WITH THE REFLEXES OF LONG PRACTICE.','YOUR NEIGHBOUR\'S HELMET CAMERA IS FILMING THE QUEUE. IT IS GOING TO BE A LONG VIDEO.','A MAN IN A ONE-PIECE FROM 1987 TELLS NOBODY IN PARTICULAR THAT THERE USED TO BE NO QUEUE AT ALL.'];
const KIDLINES=['"ARE WE THERE YET?" "WE HAVE NOT LEFT THE BOTTOM YET." "ARE WE THERE YET?"','THE 6-YEAR-OLD HAS FOUND A FASCINATING BIT OF SNOW AND WILL NOT BE MOVED.','THE 8-YEAR-OLD ASKS WHY THE LIFT IS CALLED A LIFT IF IT DOES NOT LIFT.'];
let G={},scr={mode:'title'},title={ch:0,msg:''},hist=[],helpSeen=false;
const rnd=Math.random;
function newGame(sameDay){const grp=window.GR_ONLINE&&GR_ONLINE.group,day=grp?GR_ONLINE.groupDay(grp):sameDay&&G.day!=null?G.day:(rnd()*20|0),who=title.ch;hist=[];
 G={day,who,pat:100,ticket:null,cls:'holder',optIx:null,mode:null,train:0,clock:null,T:null,now:null,ent:0,ghost:null,g2:null,stages:null,topPen:0,coffeeMin:0,spent:{queue:0,rooms:0,mid:0,ride:0},still:0,shuffle:0,events:0,switched:null,toilet:false,warned:false,gateB:null,badges:[],qline:rnd()*QLINES.length|0,phone:true,coffeeSaved:false,seenRooms:false,crowdT:null,lastCode:-1,buckle:false,party:WHO[who].party,mult:WHO[who].mult,school:false,tears:false,splitUp:false,drain:0,splits:0}}
const W_=()=>WHO[G.who];
const bonusText=()=>G.who===1&&G.school?'NO TEARS: STAY TOGETHER, NO MISHAPS':W_().bonus;
const OPT=()=>OPTS(W_())[G.optIx];
const alarmAt=(w,o)=>w.leave(o,G.mode)-(G.who===1?45:30); // alarm 30 minutes before setting off, 45 for the family
const alarmLab=(w,o)=>hm(alarmAt(w,o));
function pat(d){if(!d)return;G.pat=Math.max(0,Math.min(100,Math.round(G.pat+d)));G.float={v:Math.round(d),t:40};if(d<0)beep(220,.06,.06)}
const vis=()=>G.who===1&&G.school?3:[0,1,2,4,5,6][G.who];
const coffeeGain=()=>G.who===5?40:20;   // the retired local: coffee with friends counts double
const kids=()=>G.who===1&&!G.school;
const drink=()=>kids()?'HOT CHOCOLATE':'COFFEE';

/* ---------- screens ---------- */
/* a choice: t = label, m = time cost, p = patience cost (shown under the box for the highlighted choice) */
function show(o){scr=Object.assign({mode:'dialog',typed:0,sel:0,wait:0,readyAt:null},o);if(!scr.choices||!scr.choices.length)scr.choices=[{t:'NEXT',f:scr.next||(()=>{})}];scr.sel=Math.max(0,scr.choices.findIndex(c=>!c.off));}
function ch1(){newGame(title.same);G.clock='FRI 18:00';
 show({scene:'day',hdr:'CH.1 SATURDAY\'S FORECAST',text:'FORTY CENTIMETRES OF FRESH SNOW, BLUE SKY, FEBRUARY. PARSENN WILL BE PERFECT. HALF OF ZURICH HAS HAD THE SAME THOUGHT.',choices:[{t:'LET\'S GO',f:[ch2Alex,ch2Family,ch2Powder,ch2Couple,ch2Teens,ch2Retired][G.who]}]})}
function travelScreen(text,tip){show({scene:'fri',hdr:'HOW WILL YOU GET THERE?',text,tip,choices:W_().modes.map(([l,mode])=>({t:l,f:()=>{G.mode=mode;alarmScreen()}}))})}
function alarmText(){const m=G.mode,w=G.who;
 if(w===5)return 'NO ALARM NEEDED. THE QUEUE MELTS AWAY AFTER 11:00, OR SO EVERYONE AT THE CAFE SAYS.';
 if(m==='train')return w===4?'TRAINS FROM LANDQUART REACH KLOSTERS AT :28 AND :58.':'TRAINS REACH KLOSTERS AT :28 AND :58.';
 if(m==='bus')return 'LOCAL BUSES STOP AT THE LIFT SEVERAL TIMES AN HOUR. THE FIRST IS AT 07:48.';
 if(m==='car')return 'THE CAR PARKS BY THE LIFT ARE FULL BY ABOUT 09:00.';
 return 'IT IS A TEN-MINUTE WALK FROM THE HOTEL.'}
function alarmTip(){const m=G.mode,w=G.who;
 if(w===2)return m==='bus'?'ALARM, BUS > AT THE LIFT. 30 MINUTES TO GET READY, 8 ON THE BUS. LOCALS: NO PATIENCE COST.':'ALARM, CAR > AT THE LIFT. 30 MINUTES TO GET READY, 10 TO DRIVE, THEN PARK. LOCALS: NO PATIENCE COST.';
 if(w===1)return m==='bus'?'BREAKFAST, BUS > AT THE LIFT. BREAKFAST AND BOOTS TAKE 45 MINUTES; THE BUS 5 MINUTES.':'BREAKFAST, SET OFF > AT THE LIFT. BREAKFAST AND BOOTS TAKE 45 MINUTES; THE WALK 10 MINUTES.';
 if(w===4)return m==='bus'?'ALARM, BUS > AT THE LIFT. 30 MINUTES TO GET READY, ABOUT 50 ON THE BUS.':'ALARM, TRAIN > AT THE LIFT. 30 MINUTES TO GET READY, ABOUT 45 ON THE TRAIN.';
 if(w===5)return m==='bus'?'SET OFF, THEN AT THE LIFT. THE BUS TAKES 5 MINUTES.':'SET OFF, THEN AT THE LIFT. A 15-MINUTE WALK.';
 return m==='train'?'ALARM, TRAIN FROM ZURICH > AT THE LIFT. THE TRAIN TAKES ABOUT 2 HOURS. EARLY ALARMS COST PATIENCE.':'ALARM, SET OFF > AT THE LIFT. THE DRIVE TAKES ABOUT 1 HOUR 45. EARLY ALARMS COST PATIENCE.'}
function alarmScreen(){const w=W_();
 show({scene:w.noAlarm?'fri':'alarm',hdr:w.alarm,text:alarmText(),tip:alarmTip(),
  choices:OPTS(w).map(o=>{const a=w.arr(o,G.mode);const mw={walk:'WALK',bus:'BUS',car:'CAR',train:'TRAIN'}[G.mode];return {t:w.noAlarm?mw+' AT '+hm(w.leave(o,G.mode))+' > LIFT '+hm(a):alarmLab(w,o)+' '+mw+' '+hm(w.leave(o,G.mode))+' > '+hm(a),p:o.cost||(o.top?0:0),pnote:o.top?'AND -5 AT THE TOP':'',f:()=>{G.optIx=o.i;G.train=a;G.leave=w.leave?w.leave(o,G.mode):null;pat(o.cost);if(o.top)G.topPen+=o.top;[ch3Alex,ch3Family,ch3Powder,ch3Couple,ch3Teens,ch3Retired][G.who]()}}})})}
/* Single skier (code names keep 'Alex'): day-tripper from Zurich */
function ch2Alex(){G.clock='FRI 21:30';
 show({scene:'fri',hdr:'CH.2 FRIDAY EVENING',text:'YOU NEED A TICKET. THE WEBSITE SHOWS CHF 86 AND A PICTURE OF NOBODY QUEUEING.',tip:'WITH A TICKET YOU CAN USE EITHER ENTRANCE. WITHOUT ONE YOU QUEUE AT THE TICKET COUNTER.',choices:[
  {t:'BUY ONLINE NOW',f:()=>{G.ticket='online';G.cls='holder';travelScreen('ZURICH TO KLOSTERS. ROUGHLY TWO HOURS EITHER WAY.')}},
  {t:'BUY AT THE COUNTER',f:()=>{G.ticket='counter';G.cls='counter';travelScreen('ZURICH TO KLOSTERS. ROUGHLY TWO HOURS EITHER WAY.')}}]})}
function ch3Alex(){G.clock='SAT '+alarmLab(W_(),OPT());
 const next=G.mode==='train'?trainAlex:carAlex;
 if(rnd()<.3){show({scene:'alarm',hdr:'CURVE BALL: SNOOZE',text:'THE ALARM GOES OFF. IT IS DARK. TEN MORE MINUTES?',choices:[
  {t:'GET UP',f:next},{t:'SNOOZE',m:30,p:10,f:()=>{pat(10);G.train+=30;show({scene:'alarm',hdr:'SNOOZE',text:'TEN MINUTES BECOMES TWENTY-FIVE. YOU WILL BE 30 MINUTES LATER.',next})}}]})}
 else next()}
function trainAlex(){G.clock='SAT '+hm(G.leave);const delayed=rnd()<.25;
 show({scene:'train',hdr:'CH.3 THE JOURNEY',text:delayed?'TRACK FAILURE AT LANDQUART. OF COURSE. THE TRAIN IS 10 MINUTES LATE.':'THE TRAIN IS FULL OF PEOPLE CARRYING SKIS. WATCH OUT FOR EDGES!',next:()=>{if(delayed){G.train+=10;pat(-5)}stationAlex()}})}
function stationAlex(){G.clock='SAT '+hm(G.train);
 const go=()=>show({scene:'arrive',hdr:'KLOSTERS PLATZ',text:'YOU STEP OFF AT KLOSTERS PLATZ, DOWN THE STEPS AND THROUGH THE TUNNEL TO THE LIFT.',choices:[
  {t:'STRAIGHT TO THE LIFT',f:()=>{G.T=G.train;ch4()}},
  {t:'COFFEE FIRST',m:20,p:20,f:()=>{pat(20);G.T=G.train+20;G.coffeeMin+=20;ch4()}}]});
 if(rnd()<.25){show({scene:'curveball',hdr:'CURVE BALL: GLOVES',text:'YOU REACH INTO YOUR POCKET. ONE GLOVE. THE OTHER IS ON THE KITCHEN TABLE IN ZURICH.',choices:[
  {t:'BUY A PAIR (CHF 49)',m:10,p:-5,f:()=>{pat(-5);G.train+=10;go()}},{t:'SKI WITH COLD HANDS',p:-15,pnote:'AND -5 AT THE TOP',f:()=>{pat(-15);G.topPen-=5;go()}}]})}
 else go()}
function carAlex(){G.clock='SAT '+hm(G.leave);const jam=rnd()<.25;
 show({scene:'jam',hdr:'CH.3 THE DRIVE',text:jam?'THE MOTORWAY IS FULL OF ROOFBOXES. A JAM AT LANDQUART COSTS YOU 15 MINUTES.':'THE MOTORWAY IS FULL OF ROOFBOXES, BUT IT KEEPS MOVING.',next:()=>{if(jam){G.train+=15;pat(-5)}parking(G.train)}})}
/* Car parks by the lift: fine before 08:30, a hunt until 09:00, then full */
function parking(a){G.parkT=a;if(G.who===3)return coupleParking(a);G.clock='SAT '+hm(a);
 if(a>=540)show({scene:'carpark',hdr:'PARKING',text:'EVERY CAR PARK NEAR THE LIFT IS FULL. A MAN IN A HIGH-VIS JACKET WAVES YOU ON, CHEERFULLY.',choices:[
  {t:'PARK FURTHER OUT',m:12,p:-5,f:()=>{pat(-5);G.T=a+12;ch4()}},{t:'PARK AND RIDE BUS',m:15,f:()=>{G.T=a+15;ch4()}},{t:'PLAN B: MADRISA',f:planB}]});
 else if(a>=510)show({scene:'carpark',hdr:'PARKING',text:'YOU CIRCLE THE CAR PARK. THEN THE OTHER ONE. THEN THE FIRST ONE AGAIN. 12 MINUTES LATER, A SPACE.',next:()=>{pat(-10);G.T=a+12;ch4()}});
 else show({scene:'carpark',hdr:'PARKING',text:'THE CAR PARK IS HALF EMPTY. YOU FEEL SMUG, WHICH IS ALLOWED.',next:()=>{G.T=a;ch4()}})}
function busFull(then){if(rnd()<.25)show({scene:'bus',hdr:'CURVE BALL: FULL BUS',text:'THE BUS ARRIVES FULL OF SKIERS. YOU NEED TO WAIT FOR THE NEXT ONE.',next:()=>{G.train=nextBus(G.train+1);pat(-5);then()}});else show({scene:'bus',hdr:'CH.3 THE BUS',text:'THE BUS SMELLS OF LAST NIGHT\u2019S FONDUE AND WET GLOVES. NO ONE SAYS ANYTHING. ALMOST THERE!',next:()=>show({scene:'busarrive',hdr:'KLOSTERS PLATZ',text:'THE BUS STOPS UNDER THE STATION CANOPY. THE LIFT IS THROUGH THE UNDERPASS, PAST THE SPORTS SHOP.',next:then})})}
/* Family: hotel guests, two parents and two children */
function ch2Family(){G.clock='FRI 20:00';G.ticket='hotel';G.cls='holder';
 show({scene:'hotel',hdr:'CH.2 FRIDAY EVENING',text:'THE HOTEL HAS SOLD YOU FOUR PASSES AND A LEAFLET ABOUT SKI SCHOOL. THE CLASS MEETS AT THE LIFT AT 09:00.',tip:'YOUR HOTEL PASSES WORK AT EITHER ENTRANCE.',choices:[
  {t:'SKI SCHOOL FOR KIDS',f:()=>{G.school=true;G.party=2;G.mult=1;travelScreen('THE CHILDREN SPEND THE DAY WITH THEIR CLASS. YOU TWO QUEUE ON YOUR OWN AND COLLECT THEM AT FOUR.')}},
  {t:'ALL FOUR TOGETHER',f:()=>{G.school=false;travelScreen('FOUR OF YOU, ONE QUEUE.')}}]})}
function ch3Family(){G.clock='SAT '+hm(G.leave);
 const arrive=()=>{G.T=G.train;if(G.school&&G.T<=540){G.T=540;show({scene:'skischool',hdr:'SKI SCHOOL',text:'YOU HAND THE CHILDREN TO THE INSTRUCTOR AT 09:00. THEY DO NOT LOOK BACK. YOU ARE A LITTLE HURT.',next:ch4})}else if(G.school){show({scene:'skischool',hdr:'SKI SCHOOL',text:'THE CLASS HAS ALREADY GONE UP. THE INSTRUCTOR TAKES THE CHILDREN TO THE SKI SCHOOL ENTRANCE.',next:ch4})}else ch4()};
 const meltdown=()=>{if(!G.school&&rnd()<(G.mode==='walk'?.35:.2))show({scene:'curveball',hdr:'CURVE BALL: MELTDOWN',text:'THE 6-YEAR-OLD SITS DOWN IN THE SNOW AND STARTS A PROTEST.',choices:[
   {t:'HOT CHOCOLATE',m:15,p:20,f:()=>{pat(20);G.train+=15;G.coffeeMin+=15;arrive()}},{t:'CARRY THEM',p:-15,f:()=>{pat(-15);G.tears=true;arrive()}}]});else arrive()};
 if(G.mode==='bus')return busFull(meltdown);
 show({scene:'hotel',hdr:'CH.3 THE WALK',text:'TEN MINUTES FROM THE HOTEL. EVERYONE CARRIES THEIR OWN SKIS, EXCEPT THE CHILDREN, WHOSE SKIS ARE CARRIED BY YOU.',next:()=>{
  if(rnd()<.3)show({scene:'curveball',hdr:'CURVE BALL: MITTEN',text:'A MITTEN IS MISSING. WHY IS IT ALWAYS ONE?!',choices:[
   {t:'GO BACK FOR IT',m:5,p:-5,f:()=>{pat(-5);G.train+=5;meltdown()}},{t:'SOCKS ON HANDS',p:-10,f:()=>{pat(-10);meltdown()}}]});else meltdown()}})}
/* Powder hounds: three locals with season passes */
function ch2Powder(){G.clock='FRI 22:00';G.ticket='season';G.cls='holder';
 travelScreen('SEASON PASSES, SKIS WAXED AND A GROUP CHAT CALLED FIRST TRACKS.','SEASON PASSES WORK AT EITHER ENTRANCE.')}
function ch3Powder(){G.clock='SAT '+hm(G.leave);
 if(G.mode==='bus')return busFull(()=>{G.T=G.train;ch4()});
 if(rnd()<.3)show({scene:'curveball',hdr:'CURVE BALL: WINDSCREEN',text:'THE WINDSCREEN IS FROZEN SOLID. THE SCRAPER IS IN THE OTHER CAR.',choices:[
  {t:'SCRAPE WITH A PASS',p:-5,f:()=>{pat(-5);parking(G.train)}},{t:'WAIT FOR THE HEATER',m:5,f:()=>{G.train+=5;parking(G.train)}}]});
 else parking(G.train)}
/* The couple: visitors from Zurich with online tickets */
function ch2Couple(){G.clock='FRI 21:00';G.ticket='online';G.cls='holder';
 show({scene:'fri',hdr:'CH.2 FRIDAY EVENING',text:'TWO TICKETS BOUGHT ONLINE, A ROOF BOX AND A PLAN: SKI PARSENN, THEN LUNCH AT THE TOP TOGETHER.',tip:'YOUR TICKETS WORK AT EITHER ENTRANCE.',next:()=>travelScreen('ZURICH TO KLOSTERS: ABOUT 1 HOUR 45 BY CAR, 2 HOURS BY TRAIN.')})}
function ch3Couple(){ch3Alex()}
function coupleParking(a){G.parkT=a;G.clock='SAT '+hm(a);const d=a<510?2:a<540?12:17;
 show({scene:'carpark',hdr:'PARKING',text:a<510?'THE CAR PARK IS HALF EMPTY. ONE OF YOU COULD STILL JUMP OUT AND START QUEUEING.':a<540?'THE CAR PARKS ARE FILLING UP. ONE OF YOU COULD JUMP OUT AND START QUEUEING WHILE THE OTHER PARKS.':'THE CAR PARKS NEAR THE LIFT ARE FULL. ONE OF YOU COULD JUMP OUT AND QUEUE WHILE THE OTHER PARKS FURTHER OUT.',
  tip:'THE ONE PARKING CAN JOIN THEIR PARTNER IN THE QUEUE. IF THEY ARE NOT BACK BY THE TURNSTILES, YOU MUST WAIT OR GO ALONE.',choices:[
  {t:'DROP ONE OFF TO QUEUE',p:-5,pnote:'PARTNER BACK IN '+d+' MINS',f:()=>{pat(-5);G.T=a;G.partnerBack=a+d;ch4()}},
  {t:'PARK TOGETHER',m:d,p:a<510?0:-5,f:()=>{if(a>=510)pat(-5);G.T=a+d;ch4()}}].concat(a>=540?[{t:'PLAN B: MADRISA',f:planB}]:[])})}
function evPartner(){const s=scr,rem=Math.max(1,G.partnerBack-G.now);
 show({scene:'curveball',hdr:'WHERE ARE THEY?',text:'YOU ARE AT THE TURNSTILES. YOUR PARTNER IS STILL SOMEWHERE BETWEEN THE CAR PARK AND HERE.',choices:[
  {t:'STEP ASIDE AND WAIT',m:rem,p:-5,f:()=>{pat(-5);shiftFrom(G.now-1,rem);G.partnerDone=true;resume(s)()}},
  {t:'GO UP ALONE',p:-10,pnote:'AT THE TOP, NO LUNCH BONUS',f:()=>{G.topPen-=10;G.splitUp=true;G.partnerDone=true;resume(s)()}}]})}
/* Teenage friends: four 16-year-olds from Landquart with youth season passes */
function ch2Teens(){G.clock='FRI 23:30';G.ticket='youth';G.cls='holder';
 show({scene:'fri',hdr:'CH.2 FRIDAY NIGHT',text:'FOUR YOUTH SEASON PASSES AND A GROUP CHAT THAT HAS NOT STOPPED SINCE TUESDAY.',tip:'YOUTH PASSES WORK AT EITHER ENTRANCE.',next:()=>travelScreen('LANDQUART TO KLOSTERS: ABOUT 45 MINUTES BY TRAIN, 50 BY BUS.')})}
function ch3Teens(){G.clock='SAT '+hm(G.leave);
 const ride=()=>{if(G.mode==='bus')return busFull(()=>{G.T=G.train;ch4()});
  show({scene:'train',hdr:'CH.3 THE TRAIN',text:'THE TRAIN FROM LANDQUART. FOUR PHONES, ONE CHARGER. NEGOTIATIONS ARE TENSE.',next:()=>{G.T=G.train;ch4()}})};
 if(rnd()<.45)show({scene:G.mode==='bus'?'bus':'train',hdr:'CURVE BALL: LATE FRIEND',text:'YOUR FRIEND IS A NO SHOW. THE LAST MESSAGE, SENT AT 01:47, SAYS "DEFO COMING".',choices:[
  {t:'WAIT FOR THEM',m:G.mode==='train'?30:'?',p:-5,note:G.mode==='bus'?'THE NEXT BUS, PATIENCE -5':null,f:()=>{pat(-5);G.train=G.mode==='train'?G.train+30:nextBus(G.train+1);G.leave=G.mode==='train'?G.leave+30:G.leave;ride()}},
  {t:'GO WITHOUT THEM',pnote:'NO WHOLE-GANG BONUS',f:()=>{G.party=3;G.gangBroken=true;ride()}}]});
 else ride()}
function outQ(st){const o=st.filter(x=>x.code<=1);return o.length?[o[0].start,o[o.length-1].end]:null}
function jumpCand(){const mine=outQ(G.stages);if(!mine)return null;let best=null,bo=1e9;
 for(let T=G.now-90;T<G.now;T+=2){const g=E.match(G.day,Math.max(450,T),G.cls,0,rnd);if(!g)continue;const st=E.journey(g).stages,o=outQ(st);
  if(o&&o[0]<=G.now&&o[1]>G.now+1&&o[1]<bo){bo=o[1];best={g,st}}}
 return best&&mine[1]-bo>=2?best:null}
function evJump(j){const s=scr;
 show({scene:'switchpoint',hdr:'THE SWITCH',text:'YOU\u2019RE IN THE QUEUE FOR THE TICKET OFFICE. DO YOU SKIP THE LINE AND JOIN THE OTHER QUEUE WHEN YOU\u2019RE NEAR THE FRONT?',choices:[
  {t:'STEP SIDEWAYS',note:'SAVES SOME MINUTES. 1 IN 10: SENT TO THE BACK',f:()=>{
   if(rnd()<.1){pat(-10);sad();show({scene:qHere(),hdr:'CAUGHT',text:'"EXCUSE ME. THE BACK IS THAT WAY." A HUNDRED PAIRS OF GOGGLES WATCH YOU WALK ALL THE WAY TO THE END OF THE TICKET QUEUE.',next:()=>{rematch(G.now,1);G.ev.switchAt=-1;resume(s)();G.seenRooms=false;G.cabinChecked=false}})}
   else{G.ghost=j.g;G.g2=null;G.stages=j.st;G.lastCode=codeAt(G.now);G.ent=0;G.jumped=true;show({scene:'switchview',hdr:'THE SWITCH',text:'ONE STEP TO THE SIDE, A MUMBLED SORRY, AND YOU ARE IN THE ENTRANCE QUEUE, A FEW METRES FROM THE DOORS.',next:resume(s)})}}},
  {t:'STAY IN LINE',f:resume(s)}]})}
function evTeenPush(){const s=scr;
 show({scene:qHere(),hdr:'A GAP',text:'THERE IS A GAP BESIDE A SKI-SCHOOL GROUP. SLIPPING IN WOULD SAVE A FEW MINUTES. PROBABLY.',choices:[
  {t:'SLIP IN',note:'SAVES A FEW MINUTES. 1 IN 3: SENT TO THE BACK',f:()=>{
   if(rnd()<1/3){pat(-10);show({scene:qHere(),hdr:'CAUGHT',text:'A LIFT OPERATOR CATCHES THE FOUR OF YOU SKI-POLE FENCING IN THE QUEUE AND SENDS YOU ALL TO THE BACK.',next:()=>{rematch(G.now,G.ent);G.ev.switchAt=-1;resume(s)();G.seenRooms=false;G.cabinChecked=false}})}
   else{const g=E.match(G.day,Math.max(450,G.base-6),G.cls,G.ent,rnd);if(g){G.ghost=g;G.stages=E.journey(g).stages;G.lastCode=codeAt(G.now)}show({scene:qHere(),hdr:'SLIPPED IN',text:'NOBODY NOTICES. OR EVERYBODY NOTICES AND IS TOO POLITE TO SAY. EITHER WAY, YOU ARE IN.',next:resume(s)})}}},
  {t:'STAY PUT',f:resume(s)}]})}
/* Retired local: season pass, seen it all */
function ch2Retired(){G.clock='FRI 21:00';G.ticket='season';G.cls='holder';
 show({scene:'fri',hdr:'CH.2 FRIDAY EVENING',text:'A SEASON PASS, A FLASK OF TEA AND FORTY WINTERS OF QUEUE EXPERIENCE.',tip:'YOUR SEASON PASS WORKS AT EITHER ENTRANCE. COFFEE WITH FRIENDS COUNTS DOUBLE.',next:()=>travelScreen('A SHORT WALK, OR A SHORTER BUS RIDE.')})}
function ch3Retired(){G.clock='SAT '+hm(G.leave);
 const go=()=>{if(G.mode==='bus')return busFull(()=>{G.T=G.train;ch4()});G.T=G.train;ch4()};
 if(rnd()<.4)show({scene:'oldfriends',hdr:'CURVE BALL: OLD FRIENDS',text:'OLD FRIENDS WAVE FROM THE CAFE WINDOW. THEY HAVE SAVED YOU A SEAT AND A CROISSANT.',choices:[
  {t:'JOIN THEM',m:20,p:40,f:()=>{pat(40);G.train+=20;G.coffeeMin+=20;G.leave+=20;go()}},{t:'WAVE AND WALK ON',f:go}]});
 else go()}
function ch4(){if(!G.underDone&&(G.mode==='train'||G.mode==='bus')){G.underDone=true;return show({scene:'underpass',hdr:'THE UNDERPASS',text:'DOWN THE RAMP, UNDER THE TRACKS AND TURN RIGHT, LOOK UP, AND THERE IT IS.',next:ch4})}
 if(G.T<450){const early=G.T;G.T=450;return show({scene:'tunnel',hdr:'EARLY!',text:'IT IS '+hm(early)+'. THE GATES OPEN AT 07:30 AT THE EARLIEST IF YOU\u2019RE LUCKY AND ENOUGH PEOPLE ARE WAITING.',next:ch4})}
 G.now=G.T;G.base=G.base??G.T;G.clock=null;G.crowdT=G.now;
 if(G.who===0&&G.ticket==='online'&&G.phone&&!G.phoneDone&&rnd()<.2){G.phoneDone=true;return show({scene:'curveball',hdr:'CURVE BALL: PHONE',text:'YOUR PHONE IS DEAD. YOUR TICKET IS ON IT.',choices:[
  {t:'BUY ANOTHER TICKET AT THE COUNTER',note:'TIME AND PATIENCE DEPEND ON THE COUNTER QUEUE',f:()=>{G.phone=false;G.cls='counter';G.ticket='counter';ch4()}},{t:'CHARGE IT IN THE CAFE',m:20,p:20,f:()=>{pat(20);G.T+=20;G.base=G.T;G.coffeeMin+=20;ch4()}}]})}
 if(!G.toiletDone&&rnd()<(G.party>2?.35:.25)){G.toiletDone=true;return show({scene:'curveball',hdr:'CURVE BALL: TOILET',text:kids()?'THE 8-YEAR-OLD NEEDS THE TOILET. NOW. OR, POSSIBLY, LATER.':G.party>1?'JUST BEFORE THE QUEUE, ONE OF YOU NEEDS THE TOILET.':'JUST BEFORE THE QUEUE YOU REALISE YOU NEED THE TOILET.',choices:[
  {t:'GO NOW',m:8,p:-5,f:()=>{pat(-5);G.T+=8;G.now=G.T;G.crowdT=G.now;ch4()}},{t:'HOLD ON AND HOPE',note:'IF IT CANNOT WAIT: YOU LOSE YOUR PLACE, PATIENCE -20',f:()=>{G.toilet=true;ch4()}}]})}
 const hasT=G.cls==='holder';
 const n0q=E.crowd(G.day,G.now)[0],bigQ=n0q>=150;G.arr=n0q<40?'Q':n0q<150?'M':'B'; // small queue: no Plan B, no time notes
 show({scene:'tunnel',hdr:'CH.4 THE FIRST SIGHT',text:(n0=>n0<40?'A SHORT, CIVILISED LINE. YOU MAY HAVE TIMED THIS PERFECTLY.':n0<150?'A SMALL QUEUE, BUT IT IS MOVING. MOSTLY.':'IT IS THE KIND OF QUEUE THAT HAS ITS OWN WEATHER.')(E.crowd(G.day,G.now)[0]),tip:hasT?'YOU HAVE A TICKET: EITHER ENTRANCE WORKS. THE MAIN ENTRANCE IS USUALLY QUICKER.':'NO TICKET YET, SO IT HAS TO BE THE TICKET COUNTER QUEUE.',choices:[
  {t:'MAIN ENTRANCE',note:bigQ?'TIME AND PATIENCE DEPEND ON THE QUEUE':'',off:!hasT,why:'THE MAIN ENTRANCE IS FOR TICKET HOLDERS. THE ATTENDANT POINTS AT THE TICKET COUNTER WITH THE PATIENCE OF A SAINT.',f:()=>{G.ent=0;startRun()}},
  {t:'TICKET COUNTER',note:bigQ?'TIME AND PATIENCE DEPEND ON THE QUEUE':'',f:()=>{G.ent=1;const n1=E.crowd(G.day,G.now)[1];G.arr=n1<40?'Q':n1<150?'M':'B';startRun()}},
  {t:drink()+' FIRST',m:30,p:coffeeGain(),f:()=>{pat(coffeeGain());G.T+=30;G.coffeeMin+=30;G.base=G.T;G.now=G.T;G.crowdT=G.now;ch4()}},
  ].concat(bigQ?[{t:'PLAN B: MADRISA',f:planB}]:[])})}
function planB(){G.badges.push('PLAN B');G.clock=null;
 show({scene:'day',hdr:'PLAN B',text:'YOU GIVE UP AND HEAD FOR MADRISA. NO SCORE TODAY.',choices:[{t:'PLAY AGAIN',f:()=>{title.same=false;ch1()}},{t:'BACK TO THE TITLE',f:()=>{scr={mode:'title'}}}]})}

/* ---------- the run (model playback) ---------- */
function rematch(T,ent){const g=E.match(G.day,Math.max(450,Math.min(T,699)),G.cls,ent,rnd);if(!g)return false;G.ghost=g;G.g2=null;G.stages=E.journey(g).stages;G.now=g.arr;G.lastCode=-1;return true}
function startRun(){G.T=G.base;hist=[];
 // very late arrivals (several coffees) can find no recorded skier of their kind: use the nearest earlier one, then the other entrance
 if(!rematch(G.now,G.ent)){let ok=false;for(const e of [G.ent,1-G.ent]){for(let d=0;d<=240&&!ok;d+=5)ok=rematch(G.now-d,e);if(ok){G.ent=e;break}}}
 const q=G.stages.filter(s=>s.code<=3);const qs=q.length?q[0].start:G.now,qe=q.length?q[q.length-1].end:G.now;
 G.ev={switchAt:G.cls==='holder'?qs+3:-1,pushAt:(G.ent===0&&G.now>=495&&G.now<585&&rnd()<.12)?qs+Math.max(1,(qe-qs)*rnd()|0):-1,buckle:rnd()<.15,toiletNext:G.now+10};
 G.ev.pushTeen=G.who===4?qs+4:-1;
 runMode(kids()?KIDLINES[rnd()*KIDLINES.length|0]:G.who===4?TEENLINES[rnd()*TEENLINES.length|0]:G.who===5?OLDLINES[rnd()*OLDLINES.length|0]:QLINES[G.qline])}
const TEENLINES=['SOMEONE STARTS A VIDEO CALL WITH A FRIEND WHO IS ALREADY AT THE TOP.','A HEATED DEBATE ABOUT WHETHER SNOWBOARDS COUNT AS SKIS. NO CONCLUSION IS REACHED.','FOUR PHONES AT 9 PERCENT. NOBODY BROUGHT A CHARGER. NOBODY EVER DOES.'];
const OLDLINES=['YOU EXPLAIN TO A VISITOR HOW IT WAS DONE IN 1972. THEY NOD POLITELY.','YOU KNOW EVERY ATTENDANT BY NAME. THEY STILL MAKE YOU QUEUE.','YOUR SKIS ARE OLDER THAN MOST OF THE PEOPLE AROUND YOU. THEY STILL TURN BEAUTIFULLY.'];
function runMode(line){scr={mode:'run',speed:1,acc:0,line,lineT:0};if(G&&G.stages)G.runView=runView(codeAt(G.now))}
function codeAt(m){const s=G.stages;for(let i=s.length-1;i>=0;i--)if(m>=s[i].start)return s[i].code;return s[0].code}
function stageOf(m){return G.stages.find(s=>m>=s.start&&m<s.end)||G.stages[G.stages.length-1]}
const qHere=()=>sceneFor(codeAt(G.now));
const qBig=()=>{const c=codeAt(G.now);return c<=1?'queuebig':sceneFor(c)}; // the queue from behind, never the near-the-front view
// a picture size, once chosen, is kept for the rest of that queue stage (no flicking when the count sits on a boundary)
function held(k,v){if(!G.stages||G.now==null)return v;const st=G.stages.filter(x=>x.start<=G.now).pop()||G.stages[0],key=k+'|'+st.code+'|'+st.start;G.hold=G.hold||{};if(!(key in G.hold))G.hold[key]=v;return G.hold[key]}
// people in the player's own lower cabin: the most waiting in the lower rooms while they were there, at most one cabin (110)
// pictures after arrival follow the queue you saw on arrival (Dan, 29 Dec): short = quiet all the way, big = busy all the way, in between = that stage's own crowd
const busyBy=own=>G&&G.arr==='Q'?false:G&&(G.arr==='B'||G.arr==='M')?true:own; // 30 Dec: medium arrival = busy pictures from the rooms on
function cabinLoad(){const st=(G.stages||[]).find(x=>x.code===4);if(!st||G.day==null)return G.day!=null&&G.now?Math.min(110,E.crowd(G.day,G.now)[2]):0;let m=0;for(let t=st.start;t<=st.end;t++)m=Math.max(m,E.crowd(G.day,t)[2]);return Math.min(110,m)} // in-queue events keep the picture the player was looking at
function sceneFor(c){return c<=1?'queue':c===2?'entrance':c===3?'kasse':c===4?'rooms':c===5?'rideA':c<=8?'mid':c===9?'rideB':'topin'}
const STAGE_NAME={0:'QUEUE: MAIN ENTRANCE',1:'QUEUE: TICKET COUNTER',2:'THE TURNSTILES',3:'THE TICKET COUNTER',4:'LOWER WAITING ROOMS',5:'LOWER CABIN',6:'MID STATION: QUEUE',7:'MID-STATION GATE',8:'UPPER WAITING ROOM',9:'UPPER CABIN',11:'THE TOP'};
function shiftFrom(m,d){G.stages.forEach(s=>{if(s.start>m){s.start+=d;s.end+=d}else if(s.end>m)s.end+=d});if(G.gateB&&G.gateB.at>m)G.gateB.at+=d}
function splitCheck(where,load){if(G.party<2||G.splitUp)return false;return rnd()<(G.party-1)/load*(G.splitBoost||1)}
function evSplit(where,d,back){const s=back||scr;G.splits++;
 show({scene:where==='B'?'midbusy':'rooms',hdr:'ROOM\'S FULL!',text:(where==='B'?'THE GATE SHUTS':'THE DOOR CLOSES')+' IN THE MIDDLE OF YOUR GROUP. THE OTHERS WAVE AT YOU, HELPLESSLY.',choices:[
  {t:'SPLIT UP, MEET AT TOP',p:-10,pnote:'AT THE TOP, NO BONUS',f:()=>{G.topPen-=10;G.splitUp=true;G.tears=true;resume(s)()}},
  {t:'WAIT FOR THE NEXT ONE',m:d,p:-5,f:()=>{pat(-5);shiftFrom(where==='B'?G.now:G.now-1,d);show({scene:sceneFor(codeAt(G.now)),hdr:'WAIT',text:'"GET ON THE LIFT, PLEASE!" YOU DO NOT. YOU WAIT FOR THE NEXT ONE, TOGETHER.',next:resume(s)})}}]})}
// a new place (picture) during the queue playback waits for a tap (Dan, 29 Dec: transitions too fast)
const runView=c=>{const sc=sceneFor(c),st4=c===4&&(G.stages||[]).find(x=>x.code===4);return sc+(st4&&G.arr==='Q'&&st4.end-G.now<=1?':cab':'')}; // 30 Dec: no near-the-doors view; cabin arriving only after quiet rooms
function runMinute(){
 const c=codeAt(G.now);
 if(c===11){return finish()}
 if(c>=6&&c<=8&&G.lastCode===5&&!G.midDone){G.midDone=true;G.lastCode=c;return ch6()}
 if(c===4&&!G.seenRooms){G.seenRooms=true;setLine(ROOMLINES[rnd()*ROOMLINES.length|0]);ding();G.lastCode=c;if(G.spent.queue>=5&&splitCheck('rooms',110))return evSplit('rooms',6)}
 if(c===5&&G.lastCode===4&&!G.cabinChecked){G.cabinChecked=true;const st=G.stages.find(x=>x.code===4);if(st&&E.cabinsMissed(G.day,st)>0&&splitCheck('cabin',110)){G.lastCode=c;return evSplit('cabin',6)}}
 if(c!==G.lastCode&&(c===5||c===9))setLine(c===5?'THE CABIN LURCHES UPWARDS. EVERYONE PRETENDS NOT TO HOLD ON.':'THE UPPER CABIN. NEARLY THERE. NOBODY MAKES EYE CONTACT.');
 G.lastCode=c;
 {const v=runView(c);if(G.runView!=null&&v!==G.runView){G.runView=v;if(scr.lineAt!==G.now)scr.line='';scr.hold=true;scr.holdT=t;return}G.runView=v}
 if(G.gateB&&G.gateB.at===G.now&&!G.gateB.done){G.gateB.done=true;G.midPic=null;pat(-10);sad();G.badges.push('GATE VICTIM');return pause({scene:'gate',hdr:'THE GATE',text:'THE MID-STATION GATE CLOSES IN FRONT OF YOU. THE PEOPLE BEHIND IT LOOK SYMPATHETIC, IN THE WAY OF PEOPLE WHO ARE ALREADY THROUGH.'})}
 if(G.partnerBack&&!G.partnerDone){if(c>=2&&c<=4&&G.now<G.partnerBack)return evPartner();if(G.now>=G.partnerBack){G.partnerDone=true;setLine('YOUR PARTNER SQUEEZES BACK IN BESIDE YOU. NOBODY COMPLAINS OUT LOUD.');ding()}}
 const base=c<=3?1:(c===5||c===9)?0:2;if(base===2){G.stillRun=(G.stillRun||0)+1;G.maxStill=Math.max(G.maxStill||0,G.stillRun)}else G.stillRun=0;G.drain+=base*G.mult;const d=Math.floor(G.drain);G.drain-=d;pat(-d);if(base===2)G.still++;else if(base===1)G.shuffle++;
 const k=c<=3?'queue':c===4?'rooms':(c===5||c===9)?'ride':'mid';G.spent[k]++;
 G.now++;G.crowdT=G.now;
 if(G.pat<=0)return gameOver();
 if(G.pat<=20&&!G.warned){G.warned=true;return warn()}
 if(G.pat>30)G.warned=false;
 if(G.events<2&&G.ev.switchAt===G.now&&c<=1){const cr=E.crowd(G.day,G.now),mine=cr[G.ent],oth=cr[1-G.ent];if(oth+10<mine){G.events++;return evSwitch()}}
 if(G.events<2&&G.ev.pushAt===G.now&&c<=3){G.events++;return evPush()}
 if(G.ev.pushTeen===G.now&&c<=1){G.events++;return evTeenPush()}
 if(!G.ev.jumpSeen&&G.ent===1&&G.cls==='holder'&&c<=1&&qProg()>=.7){G.ev.jumpSeen=true;const j=jumpCand();if(j)return evJump(j)}
 if(G.events<2&&G.ev.buckle&&c===4&&!G.buckle){G.buckle=true;G.events++;return evBuckle()}
 if(G.toilet&&G.now>=G.ev.toiletNext&&c!==5&&c!==9){G.ev.toiletNext=G.now+10;if(rnd()<.25)return evToilet()}
 {const v=runView(codeAt(G.now));if(G.runView!=null&&v!==G.runView){scr.hold=true;scr.holdT=t;scr.holdPrev=true;scr.holdNext=v}}
}
function setLine(l){if(scr.mode==='run'){scr.line=l;scr.lineT=0;scr.lineAt=G.now}}
function pause(o){const back=scr.mode==='run'?scr:null;show(Object.assign({scene:sceneFor(codeAt(G.now))},o,{next:o.next||(()=>{scr=back||scr;scr.mode='run'})}))}
function resume(s){return()=>{scr=s;scr.mode='run'}}
function evSwitch(){const s=scr;const other=G.ent?'MAIN ENTRANCE':'TICKET COUNTER';show({scene:qBig(),hdr:'THE OTHER QUEUE',text:'THE '+other+' QUEUE IS MOVING FASTER.'+(G.ent?' IT ALWAYS IS.':'')+' SWITCH?',choices:[
 {t:'SWITCH, TO THE BACK',p:-5,pnote:'TIME: DEPENDS ON THE QUEUE',f:()=>{pat(-5);const old=G.ghost.top;const ent2=1-G.ent;if(rematch(G.now,ent2)){G.ent=ent2;G.switched={old,new:G.ghost.top}}resume(s)()}},
 {t:'STAY WHERE YOU ARE',f:resume(s)}]})}
function evPush(){const s=scr;show({scene:qBig(),hdr:'SOMEONE PUSHES IN',text:'A MAN SLIDES IN AHEAD OF YOU WITH THE CONFIDENCE OF SOMEONE WHO HAS DONE THIS BEFORE.',choices:[
 {t:'SPEAK UP',p:-5,f:()=>{pat(-5);show({scene:qBig(),hdr:'SPEAK UP',text:rnd()<.5?'HE STEPS BACK, MUTTERING ABOUT A FRIEND. THERE IS NO FRIEND.':'HE PRETENDS NOT TO SPEAK ANY LANGUAGE YOU KNOW. HE STAYS.',next:resume(s)})}},
 {t:'LET IT GO',p:-2,f:()=>{pat(-2);resume(s)()}}]})}
function evBuckle(){const s=scr;show({scene:'curveball',hdr:'CURVE BALL: BUCKLE',text:'A BOOT BUCKLE SNAPS. A STRANGER OFFERS GAFFER TAPE, AS IF THEY CARRY IT FOR THIS EXACT MOMENT.',choices:[
 {t:'TAPE IT',p:-5,f:()=>{pat(-5);resume(s)()}},{t:'IGNORE IT',p:-10,pnote:'AT THE TOP',f:()=>{G.topPen-=10;resume(s)()}}]})}
function evToilet(){G.toilet=false;pat(-20);sad();if(G.who===1)G.tears=true;show({scene:sceneFor(codeAt(G.now)),hdr:'IT CANNOT WAIT',text:'IT CANNOT WAIT. '+(G.party>1?'YOU ALL LEAVE':'YOU LEAVE')+' THE QUEUE, FIND THE TOILET, AND REJOIN AT THE BACK. EVERYONE WHO WAS BEHIND YOU IS NOW IN FRONT.',next:()=>{G.midDone=false;G.seenRooms=false;G.cabinChecked=false;G.gateB=null;rematch(G.now+8,G.ent);G.ev.switchAt=-1;G.ev.pushAt=-1;runMode('BACK AT THE BACK. THE PEOPLE YOU WERE STANDING WITH WAVE FROM THE GATE.')}})}
function warn(){const s=scr,c=codeAt(G.now),mid=c>=6;sad();
 show({scene:sceneFor(c),hdr:'YOU ARE GETTING TWITCHY',text:mid?'YOUR PATIENCE IS RUNNING OUT. THERE IS NO CAFE UP HERE. JUST YOU, THE GATE AND A LOT OF SKI BOOTS.':'YOUR PATIENCE IS RUNNING OUT. STAY AND HOPE, OR STEP OUT FOR A '+drink()+' AND START AGAIN AT THE BACK?',choices:mid?[
  {t:'DEEP BREATHS',p:5,f:()=>{pat(5);resume(s)()}},{t:'STAY AND HOPE',f:resume(s)}]:[
  {t:'STAY AND HOPE',f:resume(s)},
  {t:drink()+', THEN REJOIN',m:20,p:G.who===5?60:30,pnote:'BACK OF THE QUEUE',f:()=>{pat(G.who===5?60:30);G.coffeeMin+=20;G.coffeeSaved=true;G.midDone=false;G.seenRooms=false;G.cabinChecked=false;G.gateB=null;rematch(G.now+20,G.ent);G.ev.switchAt=-1;G.ev.pushAt=-1;runMode('A CUP LATER, YOU REJOIN THE QUEUE. IT HAS NOT MISSED YOU.')}}]})}
function ch6(){const s=scr,free=G.who===2;
 show({scene:'mid',hdr:'CH.6 THE MID STATION',text:'THE LIFT ARRIVES AT THE MID STATION AND THE DOORS OPEN. THE NEXT LIFT HAS ROOM FOR MOST OF YOU. MOST.',tip:free?'LOCALS KNOW THE TRICKS: SPRINTING COSTS YOU NOTHING.':null,choices:[
  {t:'SPRINT FOR THE GATE',p:free?0:-5,f:()=>{if(!free)pat(-5);scr={mode:'mash',taps:0,t0:t,back:s}}},
  {t:'WALK CALMLY',f:()=>{afterMid(false,s)}}]})}
function afterMid(sprint,s){
 let g2=sprint?E.midSwap(G.day,G.ghost,true,rnd):G.ghost,filler=false;
 const gateAt=g=>{const st=E.journey(G.ghost,g).stages.filter(x=>x.code===6||x.code===7),dep=E.days[G.day].depB;for(const x of st){const m=dep.find(m=>m>x.start&&m<x.end);if(m!=null)return m}return null};
 // LAST GAP removed (storyboard review, Dec 2026)
 G.g2=g2;G.stages=E.journey(G.ghost,g2).stages;
 const at=gateAt(g2);G.gateB=at!=null?{at}:null;G.midPeak=G.ghost.mid>=510&&G.ghost.mid<600;if(!G.gateB&&G.midPeak)G.badges.push('GATE SURVIVOR');if(filler)G.badges.push('LAST GAP');
 const won=sprint&&g2!==G.ghost&&!filler,pool=E.days[G.day].byMid.get(G.ghost.mid)||[],splitLoad=new Set(pool.map(x=>x.boardB)).size>1;
 const after=()=>{if(splitLoad&&splitCheck('B',105))evSplit('B',4,s);else resume(s)()};
 show({scene:'mid',hdr:filler?'LAST GAP':sprint?'SPRINT':'WALK',text:filler?'THE GATE IS ABOUT TO CLOSE WHEN THE ATTENDANT SPOTS A GAP FOR ONE AND WAVES YOU IN. SINGLES HAVE THEIR USES.':sprint?(won?'YOU OVERTAKE HALF THE CABIN IN SKI BOOTS. IT IS NOT ELEGANT. IT WORKS.':(G.gateB?'YOU RUN. SO DOES EVERYONE ELSE.':'YOU RUN. YOU NEED NOT HAVE: THERE WAS ROOM ANYWAY.')):'YOU WALK. DIGNITY INTACT.',next:after})}
function endText(){const tr=G.mode==='train',w=G.who;
 const lead=G.sc.happy>=60?'YOU HAVE HAD A GREAT DAY. ALL THAT IS LEFT IS TO ':'IT WAS A LONG DAY, BUT YOU GOT YOUR RUNS IN. ALL THAT IS LEFT IS TO ';
 const end=[tr?'CATCH THE TRAIN BACK TO ZURICH AND TRY YOUR BEST TO STAY AWAKE!':'FIND THE CAR AND JOIN THE QUEUE OUT OF KLOSTERS.',
  G.school?'COLLECT THE CHILDREN FROM SKI SCHOOL AND HEAR ABOUT THEIR ADVENTURES.':'CARRY FOUR PAIRS OF SKIS BACK TO THE HOTEL. HOT CHOCOLATE ALL ROUND.',
  'HEAD TO THE APRES-SKI BAR AND RE-LIVE YOUR DAY.',
  'HEAD BACK TO THE HOTEL, SAUNA, THEN DINNER FOR TWO.',
  (tr?'WAIT FOR THE TRAIN':'WAIT FOR THE BUS')+' TO LANDQUART. FOUR PHONES AT 1 PERCENT.',
  'HAVE TEA AND CAKE WITH OLD FRIENDS, THEN A SLOW WALK HOME.'][w];
 const lunch=w===3&&G.bonus?'LUNCH TOGETHER IN THE SUN WAS THE HIGHLIGHT. ':'';
 return lead.replace(' ALL THAT',' '+lunch+'ALL THAT').replace('  ',' ')+end}
function finish(){G.top=G.now;pat(G.topPen);if(G.pat<1)G.pat=1;
 const climb=G.top-G.base;G.climb=climb;
 G.sc={climb:Math.max(0,Math.min(100,100-2*Math.max(0,climb-12))),pat:G.pat,ski:Math.max(0,Math.min(100,Math.round(100*(960-G.top)/495)))};
 G.sc.happy=Math.round((G.sc.climb+G.sc.pat+G.sc.ski)/3);
 if(G.top<480)G.badges.push('EARLY BIRD');
 if(G.switched&&G.switched.new<G.switched.old)G.badges.push('SMART SWITCHER');
 if(G.pat>=80&&G.base>=495&&G.base<585)G.badges.push('ZEN MASTER');
 if(G.pat<10)G.badges.push('CLOSE CALL');

 G.bonus=[G.top<=540,!G.tears,G.top<510,G.top<=720&&!G.splitUp,!G.splitUp&&!G.gangBroken,(G.maxStill||0)<=5][G.who];
 if(G.bonus)G.badges.push('BONUS GOAL');
 const pool=E.days[G.day].sk.filter(s=>Math.abs(s.arr-G.base)<=15&&(G.cls==='counter'?s.g===2:s.g<2)).map(s=>s.top-s.arr);
 G.crowd=pool;G.faster=pool.length?Math.round(100*pool.filter(v=>v>climb).length/pool.length):0;
 const med=v=>{v=v.slice().sort((a,b)=>a-b);return v.length?v[v.length>>1]:null};
 const opt=OPTS(W_()).map(o=>{let a=W_().arr(o,G.mode);if(G.who===1&&G.school)a=Math.max(a,540);return {o,a,m:med(E.days[G.day].sk.filter(s=>Math.abs(s.arr-Math.max(450,a))<=2&&(G.cls==='counter'?s.g===2:s.g<2)).map(s=>s.top-s.arr))}});
 const best=opt.filter(o=>o.m!=null).sort((x,y)=>x.m-y.m)[0];
 const kid='';
 G.hind=kid+(G.coffeeSaved?'YOUR '+drink()+' COST 20 MINUTES BUT KEPT YOU IN THE GAME.':G.who===1&&G.school&&G.base<=540?'SKI SCHOOL STARTS AT 09:00, RIGHT IN THE BUSIEST HOUR. THE PRICE OF A CHILD-FREE MORNING.':best&&Math.max(450,best.a)!==G.base?'ON THIS DAY, ARRIVING AT '+hm(Math.max(450,best.a))+' GOT PEOPLE UP IN ABOUT '+best.m+' MINS.':'YOU PICKED THE BEST TIME OF THE DAY. SMUG IS ALLOWED.');
 G.fact=FACTS[rnd()*FACTS.length|0];
 const evening=()=>show({scene:'evening',hdr:'CONGRATULATIONS!',text:'YOU\u2019VE COMPLETED THE GAME. '+endText(),next:()=>{jingle();scr={mode:'res',page:0,sel:0,t0:t,born:t}}});
 const quiet=!busyBy(cabinLoad()>=60);
 const lunch=evening; // couple's lunch now told in the evening text
 show({scene:quiet?'topin_q':'topin',hdr:hm(G.top)+' GOTSCHNAGRAT',text:'THE CABIN DOORS SLIDE OPEN. EVERYONE STOMPS ACROSS THE GREEN FLOOR TOWARDS THE LIGHT.',next:()=>show({scene:'top',hdr:'YOU MADE IT',text:(quiet?'FRESH SNOW AND HARDLY A SOUL. ':'HALF OF KLOSTERS IS CLICKING INTO THEIR SKIS. ')+'HAVE A GREAT DAY SKIING!',next:lunch})})}
function gameOver(){sad();const made=E.days[G.day].sk.filter(s=>s.top>=G.base&&s.top<=G.now).length;
 scr={mode:'over',made,stage:STAGE_NAME[codeAt(G.now)]||'THE QUEUE',lasted:G.now-G.base,sel:0,born:t}}

/* ---------- drawing ---------- */
const mins=m=>m+(m===1?' MIN':' MINS');
function hud(){px(ctx,P.blk,0,0,W,28);
 txt(G.clock?G.clock.slice(-5):hm(G.now??0),4,4,P.yel);
 if(G.ticket){const has=G.cls==='holder';txt(has?'TICKET':'NO TICKET',92,4,has?P.green:P.red,{a:'c'})}
 txt('JOURNEY '+(G.base!=null&&G.now!=null&&!G.clock?hm(Math.max(0,(G.top??G.now)-G.base)).replace(/^0/,''):'-:--'),236,4,P.cyan,{a:'r'});
 const low=G.pat<=20,fl=(t>>3)&1;if(!low||fl)txt('PATIENCE',4,16,low?P.red:P.pink);
 px(ctx,'#1b2340',74,16,132,7);const fw=Math.round(G.pat/100*132),col=low?P.red:P.pink;
 for(let s=0;s<22;s++)if(s*6<fw)px(ctx,col,74+s*6,17,5,5);txt(String(G.pat),236,16,col,{a:'r'});
 if(G.float&&G.float.t>0){G.float.t--;txt((G.float.v>0?'+':'')+G.float.v,140,30+(40-G.float.t)/4,G.float.v>0?P.pink:P.red,{a:'c',out:P.blk})}}
function crowdN(i){if(G.crowdT==null||!loaded)return 0;const c=E.crowd(G.day,G.crowdT);return c[i]}
function guide(tip){const tl=wrap(tip,24),h=tl.length*10+7,y=33;ctx.drawImage(sprImg(MARMOT,{b:'#8a5a2e',w:P.wht,k:P.blk,n:'#3b2414',t:P.wht,c:'#d9b48a'}),4,y+2+(((t>>5)&1)?-1:0),20,22);
 px(ctx,P.blk,28,y-1,208,h+2);px(ctx,P.wht,29,y,206,h);px(ctx,P.wht,25,y+8,4,4);tl.forEach((l,i)=>txt(l,33,y+4+i*10,P.ink))}
function drawScene(name){
 if(G&&G.mode==='car'&&(name==='underpass'||name==='tunnel'))name='carside'; // drivers come from the car park, on the ticket-entrance side
 switch(name){
 case'day':if(G.who===2&&art('powderdawn'))break;if(art('overview'))break;ctx.drawImage(bgD,0,70,W,224,0,28,W,224);{const u=(t/900)%1;cabin(V[0]+(M[0]-V[0])*u+1,V[1]+(M[1]-V[1])*u-42,1)}break;
 case'alarm':if(art('alarm'))break;
 case'fri':if(art(['zurich','hotelroom','home','zurich','teenroom','home'][G.who]))break;if(art('home'))break;ctx.drawImage(bgF,0,0);txt(G.clock&&G.clock.startsWith('SAT')?G.clock.slice(4):(G.clock||'').slice(4)||'21:30',178,62,P.red,{a:'c'});drawChar(vis(),120,186,2,false);if(G.clock&&G.clock.startsWith('SAT')&&(t>>4)&1){txt('BEEP BEEP',178,82,P.yel,{a:'c',out:P.blk})}break;
 case'train':{if(art('trainin'))break;ctx.drawImage(bgR,0,0);const off=t*.8;[[6,78],[84,156],[162,234]].forEach(([a,b])=>{ctx.save();ctx.beginPath();ctx.rect(a,54,b-a,70);ctx.clip();px(ctx,'#8ec5ff',a,54,b-a,70);for(let x=a;x<b;x++){const h=96+Math.round(Math.sin((x+off)*.03)*10+Math.sin((x+off)*.011)*14);px(ctx,P.snow,x,h,1,124-h);if(((x+off|0)%23)===0){spr(ctx,PINE,{g:P.pine,W:P.snow,t:P.brown},x,h+6)}}ctx.restore()});
  for(let r=0;r<3;r++){const y=146+r*34;for(let x=8;x<W;x+=38){spr(ctx,HEAD,mp(pick(HM,R(x*7+r)),pick(JK,R(x*3+r)),P.yel),x+6,y-6,1);px(ctx,'#1e6b4a',x,y,30,22);px(ctx,'#2c8a5a',x,y,30,3)}}
  px(ctx,P.yel,40,170,70,2);px(ctx,P.red,40,172,70,2);drawChar(vis(),170,214,2,true);}break;
 case'bus':{if(art('bus2')||art('businside'))break;ctx.drawImage(bgB,0,0);const off=t*1.1;[[4,58],[62,116],[120,174],[178,232]].forEach(([a1,b1])=>{ctx.save();ctx.beginPath();ctx.rect(a1,54,b1-a1,58);ctx.clip();px(ctx,'#8ec5ff',a1,54,b1-a1,58);for(let x=a1;x<b1;x++){const h=90+Math.round(Math.sin((x+off)*.05)*6);px(ctx,P.snow,x,h,1,112-h);if(((x+off|0)%29)===0)spr(ctx,HOUSE,{S:P.snow,e:'#3b2414',b:P.brown,Y:P.yel,d:'#2b1a10'},x,h-4)}ctx.restore()});
  for(let i=0;i<9;i++)ctx.drawImage(sprImg(BKS,mp(pick(HM,R(i*11)),pick(JK,R(i*7)),pick(SK,R(i*3)))),10+i*25+((i&1)*4),150+((i*5)%3)*10,14,22);
  drawChar(vis(),150,206,2,true);}break;
 case'arrive':{if(art('arrive'))break;ctx.drawImage(bgK,0,0);[[12,196],[34,204]].forEach(([x,y],i)=>ctx.drawImage(sprImg(BKS,mp(pick(HM,R(i*17+3)),pick(JK,R(i*5+2)),pick(SK,R(i*9+1)))),x,y));drawChar(vis(),60,196,3,true);}break;
 case'kasse':if(G&&G.arr==='Q'&&art('kasse_s'))break;if(G&&G.arr==='M'&&art('kasse_m'))break;if(!art('kasse'))drawTunnel(true);break;
 case'underpass':if(!art('underpass'))drawTunnel(false);break;
 case'busarrive':if(!art('busarrive'))ctx.drawImage(bgD,0,0);break;
 case'topin_q':case'topin':case'lunch':if(name==='topin'&&!busyBy(cabinLoad()>=60)&&art('topin_q'))break;if(!art(name)&&!art('topin'))ctx.drawImage(bgP,0,0);break;
 case'evening':if(!art('evening'))ctx.drawImage(bgP,0,0);break;
 case'hotel':if(!art('hotel'))ctx.drawImage(bgF,0,0);break;
 case'carpark':{const p=G.parkT||0,n=G.day!=null?E.crowd(G.day,Math.max(450,p))[0]:0,c=Math.max(p>=540?3:p>=510?2:1,n>=150?3:n>=40?2:1);if(art('carpark'+c))break;if(!art('carpark'))ctx.drawImage(bgD,0,0);break}
 case'entrance':if(G&&G.ent===1&&art('gate_t'))break;if(G&&G.arr==='B'&&art('entrance_b'))break;if(G&&G.arr==='M'&&art('entrance_m'))break;if(!art('entrance'))drawTunnel(true);break;
 case'carside':case'tunnel':case'queue':case'queuebig':{const qv=k=>{const tm=G.now||G.T,n=G.day!=null&&tm?E.crowd(G.day,tm)[k==='ticketqueue'?1:0]:200,v=held(k,n<40?'_s':n<150?'_m':'');return art(k+v)||art(k)};if(name==='carside'){const tm=G.now||G.T,n0=G.day!=null&&tm?E.crowd(G.day,tm)[0]:0;if(n0>=150&&qv('ticketqueue'))break;if(qv('carside')||qv('ticketqueue'))break}/* 30 Dec: drivers facing a big queue first see the ticket queue */if((name==='queue'||name==='queuebig')&&G.ent===1&&qv('ticketqueue'))break;if((name==='queue'||name==='queuebig')&&G.ent===0&&G.mode==='car'&&qv('carside'))break;/* drivers keep their own view of the queue */if(!qv('firstsight'))drawTunnel(name==='queue');break}
 case'rooms':{const st4=(G.stages||[]).find(x=>x.code===4);if(G.arr==='Q'&&st4&&G.now&&st4.end-G.now<=1&&art('cabinarr'))break;{const n=G.day!=null&&G.now?E.crowd(G.day,G.now)[2]:300,v=held('rooms',G.arr==='Q'?'_s':G.arr==='B'?'':'_m');if(art('rooms'+v)||art('rooms'))break}ctx.drawImage(bgA,0,0);txt('NEXT CABIN',120,46,P.blk,{a:'c'});const n=Math.min(roomPeople.length,Math.round(roomPeople.length*Math.min(1,crowdN(2)/300))+20);roomPeople.slice(roomPeople.length-n).forEach(person);drawChar(vis(),120,224,2,true);}break;
 case'rideA':case'rideB':if(ART.cabin||ART.view){const busy=busyBy(cabinLoad()>=60);if(!(name==='rideA'?(busy&&art('cabinin'))||art('view'):art('upview')))art('cabin');px(ctx,'#1d1f26',54,30,132,11);txt(name==='rideA'?'TO GOTSCHNABODEN':'TO GOTSCHNAGRAT',120,32,P.wht,{a:'c'});break}{px(ctx,'#2a2a34',0,28,W,224);px(ctx,'#8ec5ff',16,40,208,120);ctx.save();ctx.beginPath();ctx.rect(16,40,208,120);ctx.clip();
  const off=(t*.6)%200;for(let x=16;x<224;x++){const h=150-(x-16)*.45+Math.sin((x+off)*.05)*3;px(ctx,P.snow,x,h,1,170-h)}
  for(let k=0;k<3;k++){const px0=(k*90+(t*.9))%300-40;px(ctx,P.grey,224-px0,60,3,100);px(ctx,P.grey,214-px0,60,22,3)}
  spr(ctx,PINE,{g:P.pine,W:P.snow,t:P.brown},(200-(t*.9)%220),140);line(ctx,P.dk,16,52,224,40);ctx.restore();
  px(ctx,P.lgrey,14,38,212,2);px(ctx,P.lgrey,14,160,212,2);px(ctx,'#3a3d4d',0,162,W,90);
  for(let i=0;i<14;i++)spr(ctx,HEAD,mp(pick(HM,R(i*13)),pick(JK,R(i*5)),P.yel),8+i*16+((i&1)*3),176+((i*7)%3)*16,1);
  drawChar(vis(),120,214,2,true);txt(name==='rideA'?'TO GOTSCHNABODEN':'TO GOTSCHNAGRAT',120,44,P.ink,{a:'c'});}break;
 case'mid':if(ART.mid){const bz=busyBy(cabinLoad()>=60||crowdN(3)+crowdN(4)>=60),k=scr&&(scr.mode==='mash'||scr.hdr==='SPRINT')?(bz?'sprint':'sprint_q'):bz?'midbusy':'mid';if(scr&&scr.mode==='run'&&G.midPic&&art(G.midPic))break;if(scr&&scr.mode!=='run'&&(scr.hdr==='SPRINT'||scr.hdr==='WALK'))G.midPic=k;if(!art(k)&&!art(k.replace('_q','')))art('mid');break}{ctx.drawImage(bgM,0,0);txt('GOTSCHNABODEN',60,56,P.ink,{a:'c'});txt('GATE',46,150,P.blk,{a:'c'});
  if(midSeen!==scr){midSeen=scr;midT=t}const op=Math.min(1,(t-midT)/45),lw=Math.round(39*(1-op));
  ctx.fillStyle='rgba(188,214,232,.6)';ctx.fillRect(158,70,lw,130);ctx.fillRect(238-lw,70,lw,130);if(lw>1){px(ctx,'#2a3fb0',158+lw-2,70,2,130);px(ctx,'#2a3fb0',238-lw,70,2,130)}
  const n=Math.min(midPeople.length,24+Math.round(midPeople.length*Math.min(1,(crowdN(3)+crowdN(4))/200)));midPeople.slice(0,n).sort((a,b)=>a.y-b.y).forEach(person);
  const mash=scr.mode==='mash',run=mash?Math.min(1,scr.taps/12):op*.15;
  for(let i=0;i<6;i++){const x=196-run*70-(i%3)*12+((i*7)%5),y=176+((i*5)%4)*7;if(op>.5)ctx.drawImage(sprImg(BKS,mp(pick(HM,R(i*7+2)),pick(JK,R(i*3+5)),pick(SK,R(i+9)))),x-(mash?((t>>2)&1):0),y)}
  drawChar(vis(),Math.round(176-run*44),222,2,true);if(mash&&(t>>3)&1)px(ctx,P.wht,Math.round(196-run*44),236,6,1);}break;
 case'curveball':case'jam':case'oldfriends':case'gate':case'skischool':case'switchpoint':if(art(name))break;if(art(name==='gate'?'midbusy':'overview'))break;break;
 case'switchview':if(art('nearly_v1'))break;if(art('nearly'))break;break;
 case'top':if(art(busyBy(cabinLoad()>=60)?'topout':'topq'))break;ctx.drawImage(bgP,0,0);txt('GOTSCHNAGRAT',180,126,P.wht,{a:'c'});txt('PARSENN',41,171,P.blk,{a:'c'});drawChar(vis(),100,206,2,false);break;
 }}
function qProg(){const st=(G.stages||[]).filter(s=>s.code<=1);if(!st.length)return 0;const a=st[0].start,b=st[st.length-1].end;return Math.max(0,Math.min(1,(G.now-a)/Math.max(1,b-a)))}
function drawTunnel(inQueue){ctx.drawImage(bgU,0,0);
 const u=(t/700)%1;cabin(208+32*u,89-40*u,2);
 for(let k=0;k<3;k++)px(ctx,P.wht,50+(Math.sin((t/10)+k*2)>0?1:0),226-((t/6+k*5)%10));
 txt('GOTSCHNABAHN',156,97,'#e0b030',{a:'c',sh:'#5a4410'});
 [['ENTRANCE',112],['TICKETS',190]].forEach(([l,cx],i)=>{const w=l.length*8+6;px(ctx,'#3a2a1e',cx-w/2,125,w,11);txt(l,cx,126,(inQueue&&G.ent===i)?P.pink:P.yel,{a:'c'})});
 const n=[Math.min(QPEOPLE[0].length,Math.round(crowdN(0)/2.2)),Math.min(QPEOPLE[1].length,Math.round(crowdN(1)/2.2))];
 const vis2=[];QPEOPLE.forEach((q,i)=>q.forEach(p=>{if(p.i<n[i])vis2.push(p)}));vis2.sort((a,b)=>a.y-b.y).forEach(person);
 txt('KAFI',42,239,P.wht,{a:'c'});
 ctx.drawImage(bgW,0,0);
 if(inQueue){const st=G.stages.filter(s=>s.code<=3),qs=st.length?st[0].start:G.now,qe=st.length?st[st.length-1].end:G.now+1,p=Math.max(0,Math.min(1,(G.now-qs)/Math.max(1,qe-qs)));
  const q=QPEOPLE[G.ent],idx=Math.max(0,Math.min(q.length-1,Math.round((1-p)*Math.max(n[G.ent],8)))),me=q[idx];
  ctx.drawImage(sprImg(BKS,CHARS[vis()].parts[0].m),Math.round(me.x),Math.round(me.y));spr(ctx,DWN,{o:P.blk,y:P.yel},me.x-2,me.y-10+((t>>4)&1));}
 else{drawChar(vis(),120,226,2,true);spr(ctx,DWN,{o:P.blk,y:P.yel},115,215+((t>>4)&1))}}
const costText=c=>{if(c.note)return [[c.note,P.wht,1]];const parts=[];if(c.m!=null&&c.m!=='')parts.push([c.m==='?'?'TIME ?':'+'+mins(c.m),P.wht]);if(c.p!=null&&c.p!==''&&c.p!==0)parts.push(['PATIENCE '+(typeof c.p==='number'&&c.p>0?'+':'')+c.p,P.pink]);else if(c.m!=null&&c.m!==''||c.pnote)parts.push(['PATIENCE 0',P.pink]);if(c.pnote)parts.push([c.pnote,P.pink]);return parts};
function dialog(){ctx.drawImage(bgX,0,0);
 txt(scr.hdr||'',14,265,P.yel);
 const body=scr.msg||scr.text||'',lines=wrap(body,27);let left=Math.floor(scr.typed);
 lines.forEach((l,i)=>{if(left<=0)return;txt(l.slice(0,left),14,279+i*11,P.wht);left-=l.length+1});
 if(scr.typed<body.length)return;
 let y=279+lines.length*11;
 const n=scr.choices.length,single=n===1&&scr.choices[0].t==='NEXT';
 if(single){if((t>>5)&1||t-(scr.readyAt||0)<60)txt('TAP OR A: NEXT',120,378,P.mute,{a:'c'});return}
 const gap=n>3?11:12,y0=Math.max(y+5,Math.min(326,372-n*gap));
 scr.cy=[];scr.choices.forEach((c,i)=>{const yy=y0+i*gap,on=i===scr.sel;scr.cy.push(yy);if(on)spr(ctx,ARW,{y:P.yel},13+((t>>4)&1),yy);txt(c.t,22,yy,c.off?'#4a5280':on?P.yel:P.wht)});
 const c=scr.choices[scr.sel],parts=c?costText(c):[];
 if(parts.length===1&&parts[0][0]==='PATIENCE 0')parts.length=0;
 if(scr.armed===scr.sel&&!(parts.length>2)&&!(parts[0]&&parts[0][2])&&(t>>4)&1)txt('TAP AGAIN TO CONFIRM',120,389,P.green,{a:'c'});
 if(parts.length&&parts[0][2]){wrap(parts[0][0],27).slice(0,2).forEach((l,i)=>txt(l,120,376+i*10,P.wht,{a:'c'}))}
 else if(parts.length){const line1=parts.slice(0,2),w1=line1.reduce((a,p)=>a+p[0].length*8,0)+(line1.length-1)*16;let x=120-w1/2;line1.forEach(([s,col])=>{txt(s,x,378,col);x+=s.length*8+16});if(parts[2])txt(parts[2][0],120,388,parts[2][1],{a:'c'})}
 else if(!scr.msg&&scr.armed!==scr.sel)txt(hist.length&&G.ghost==null?'B: GO BACK A STEP':'',120,382,P.mute,{a:'c'});}
const AUTO=170,LOCK=30;
function button(cx,y,label,key,kc,kt){const w=label.length*8+30,x=Math.round(cx-w/2);px(ctx,P.blk,x-1,y-1,w+2,20);px(ctx,P.yel,x,y,w,18);px(ctx,P.ink,x+2,y+2,w-4,14);
 px(ctx,kc,x+6,y+4,11,10);px(ctx,kc,x+7,y+3,9,12);txt(key,x+8,y+5,kt);txt(label,x+22,y+5,P.wht);return [x,y,w,18]}
function drawHelp(){px(ctx,P.ink,0,0,W,H);
 for(const s of stars)if(((t>>3)+s.p)%40<37)px(ctx,s.b?'#3b4a8a':'#24306a',s.x,s.y*3.3);
 txt('HOW TO PLAY',120,8,P.yel,{a:'c',s:2,sh:P.red});
 ['GET UP THE GOTSCHNABAHN','AND SKI PARSENN ON A','SNOWY SATURDAY.'].forEach((l,i)=>txt(l,120,32+i*11,P.wht,{a:'c'}));
 ['TO WIN, ACHIEVE THE HIGHEST','AVERAGE HAPPINESS SCORE,','BASED ON THREE SCORES:'].forEach((l,i)=>txt(l,120,70+i*11,P.green,{a:'c'}));
 [['TIME TO TOP','BASE TO TOP',P.cyan],['PATIENCE','LIFE METER',P.pink],['SKI TIME','ARRIVAL TO 16:00',P.yel]].forEach(([a,b,c],i)=>{const y=108+i*12;px(ctx,c,10,y+1,6,6);txt(a,20,y,c);txt(b,230,y,P.wht,{a:'r'})});
 txt('PATIENCE',120,160,P.pink,{a:'c'});
 const cyc=t%360,demo=cyc<240?Math.max(8,100-Math.floor(cyc/2.6)):100,col=demo>20?P.pink:P.red;
 px(ctx,'#1b2340',54,172,132,7);for(let s=0;s<22;s++)if(s*6<Math.round(demo/100*132))px(ctx,col,54+s*6,173,5,5);
 [['STANDING STILL','-2 A MIN'],['SHUFFLING FORWARD','-1 A MIN'],['RIDING IN LIFTS','0'],['COFFEE','+20'],['AT 20','A WARNING'],['AT 0','GAME OVER']].forEach(([a,b],i)=>{const y=186+i*11;txt(a,14,y,P.wht);txt(b,226,y,i===5?P.red:P.pink,{a:'r'})});
 txt('CONTROLS',120,260,P.cyan,{a:'c'});
 ['ARROWS: MOVE   A: PICK','OR TAP A CHOICE TWICE','B: GO BACK A STEP','QUIT: BUTTON AT THE TOP'].forEach((l,i)=>txt(l,120,274+i*11,P.wht,{a:'c'}));
 ['EVERY QUEUE COMES FROM A','NETLOGO SIMULATION OF THE','REAL LIFT ON A BUSY DAY.'].forEach((l,i)=>txt(l,120,324+i*11,P.mute,{a:'c'}));
 if(!loaded)txt(loadMsg+' '+loadPct+'%',120,372,P.cyan,{a:'c'});
 else scr.btn=button(120,367,scr.from?'BACK':'PLAY','A',P.yel,P.blk);
 drawChar(0,20,374,1,false);drawChar(2,214,374,1,false);}
function drawTitle(){ctx.drawImage(bgT,0,0);
 for(const s of stars)if(((t>>3)+s.p)%40<37)px(ctx,s.b?P.wht:'#9fb3ff',s.x,s.y);
 const u1=(t/900)%1,u2=((t/900)+.5)%1;cabin(V[0]+(M[0]-V[0])*u1+1,V[1]+(M[1]-V[1])*u1,1);cabin(M[0]+(S[0]-M[0])*u2+1,M[1]+(S[1]-M[1])*u2,1);
 txt('HI-HAPPY '+String(best()).padStart(3,'0'),120,4,P.red,{a:'c'});
 if(fontOK)for(const[w,y,s]of[['GOTSCHNA',24,3],['RUSH',54,4]]){txt(w,120,y,P.yel,{a:'c',s,sh:P.red});ctx.save();ctx.beginPath();ctx.rect(0,y+5*s,W,9*s);ctx.clip();txt(w,120,y,P.org,{a:'c',s});ctx.restore()}
 ['GET TO THE TOP AS FAST AS','YOU CAN WITHOUT LOSING','YOUR PATIENCE!'].forEach((l,i)=>txt(l,120,92+i*11,P.wht,{a:'c',out:P.ink}));
 if(!loaded)txt(loadMsg+' '+loadPct+'%',120,130,P.cyan,{a:'c',out:P.blk});
 else if(title.msg)txt(title.msg,120,130,P.pink,{a:'c',out:P.blk});
 else if((t>>5)%3<2)txt('TAP A SKIER TO START',120,130,P.yel,{a:'c',out:P.blk});
 title.btn=null;title.sbtn=null;
 if(loaded&&!title.msg&&window.GR_ONLINE){const g=GR_ONLINE.group;title.fbtn=button(120,148,g?'GROUP: '+g:'FAMILY CHALLENGE','F','#c8102e',P.wht);title.abtn=button(120,172,'ABOUT','?','#3b5bb5',P.wht);if(g)txt('SAME SATURDAY FOR THE GROUP',120,198,P.yel,{a:'c',out:P.blk})}else{title.fbtn=null;title.abtn=null}
 txt('CHOOSE YOUR SKIER',120,336,P.cyan,{a:'c'});
 if(SKS.skiers_s)for(let i=0;i<6;i++)skier(0,i,i*40,352+(((t>>4)+i)&1?-1:0));else [44,120,196].forEach((cx,i)=>drawChar(i,cx,358+(((t>>4)+i)&1?-1:0),2,false));}
function drawPick(){px(ctx,P.ink,0,0,W,H);
 for(const s of stars)if(((t>>3)+s.p)%40<37)px(ctx,s.b?'#3b4a8a':'#24306a',s.x,s.y*3.3);
 txt('CHOOSE YOUR SKIER',120,10,P.yel,{a:'c'});
 scr.cy=[];PICK.forEach((p,i)=>{const y=28+i*56,on=i===title.ch;scr.cy.push(y);
  px(ctx,on?P.yel:'#2c3f8a',4,y,232,52);px(ctx,on?'#16245a':P.ink,6,y+2,228,48);
  ctx.globalAlpha=p.soon?.35:1;if(!skier(1,i,7,y+3))drawChar(p.ci,40,y+14,2,false);ctx.globalAlpha=1;
  txt(p.name,76,y+9,p.soon?P.mute:on?P.yel:P.wht);txt(p.l1,76,y+23,p.soon?P.mute:P.wht);if(p.l2)txt(p.l2,76,y+35,P.dim)});
 txt(title.msg||'A: PICK   B: BACK',120,374,title.msg?P.pink:P.mute,{a:'c'});}
let hi=0;try{hi=+localStorage.getItem('gr-hi')||0}catch(e){}
const best=()=>hi;
function drawRun(){const back=scr.hold&&scr.holdPrev;if(back){G.now--;G.crowdT=G.now}const c=codeAt(G.now);drawScene(sceneFor(c));if(back){G.now++;G.crowdT=G.now}hud();ctx.drawImage(bgX,0,0);
 txt(c>=6&&c<=9?'CH.6 THE MID STATION':'CH.5 IN THE QUEUE',14,265,P.yel);
 txt(STAGE_NAME[c]||'',14,279,P.cyan);
 const st=stageOf(G.now),gone=c===4?E.cabinsMissed(G.day,{code:4,start:st.start,end:G.now+1}):0;
 txt(c===4?'CABINS GONE: '+gone:c<=3?'SHUFFLING FORWARD':c===5||c===9?'RIDING IN LIFTS':'STANDING STILL',14,291,P.dim);
 txt(c<=3?'-1/MIN':c===5||c===9?'0/MIN':'-2/MIN',226,291,P.pink,{a:'r'});
 const L=wrap(scr.line||'',27),shown=Math.floor(scr.lineT);let left=shown;
 L.slice(0,5).forEach((l,i)=>{if(left<=0)return;txt(l.slice(0,left),14,307+i*11,P.wht);left-=l.length+1});
 if(scr.hold){if((t>>5)&1||t-scr.holdT<60)txt('TAP OR A: NEXT',120,384,P.mute,{a:'c'})}else txt(scr.speed>1?'A: NORMAL SPEED':'A: FAST FORWARD',120,384,P.mute,{a:'c'});}
function bar(x,y,w,v,col){px(ctx,'#1b2340',x,y,w,6);px(ctx,col,x,y,Math.round(w*v/100),6)}
// in a group everyone plays the same Saturday, so there is no 'another day'
const endMenu=()=>{const g=window.GR_ONLINE&&GR_ONLINE.group;return g?['TAKE THE SURVEY','SEE HOW YOU RANK','GROUP: '+g,'SHARE THE GAME','PLAY AGAIN','BACK TO THE TITLE']:['TAKE THE SURVEY','SEE HOW YOU RANK','FAMILY CHALLENGE','SHARE THE GAME','PLAY ANOTHER DAY','SAME DAY AGAIN','BACK TO THE TITLE']};
function drawRes(){px(ctx,P.ink,0,0,W,H);
 const p=scr.page,el=t-scr.t0;
 if(p===0){ctx.drawImage(bgP,0,28,W,88,0,0,W,88);px(ctx,P.blue,0,88,W,1);txt('AT THE TOP',120,8,P.yel,{a:'c',out:P.blk});txt('GOTSCHNAGRAT '+hm(G.top),120,22,P.wht,{a:'c',out:P.blk});
  const f=G.sc.happy>=70?'beam':G.sc.happy>=40?'ok':'grr';spr(ctx,FACE[f],{y:P.yel,k:P.blk},96,98,4);
  txt(f==='beam'?'BEAMING':f==='ok'?'IT\'LL DO':'THUNDEROUS',120,152,P.wht,{a:'c'});
  txt('HAPPINESS',120,168,P.green,{a:'c'});txt(String(G.sc.happy),120,180,P.yel,{a:'c',s:3,sh:P.red});
  const rows=[['TIME TO TOP',mins(G.climb),G.sc.climb,P.cyan],['PATIENCE',G.pat+' LEFT',G.sc.pat,P.pink],['SKI TIME',dur(Math.max(0,960-G.top)).replace(' MIN',' MINS'),G.sc.ski,P.yel]];
  rows.forEach(([a,b,v,col],i)=>{const y=218+i*28;txt(a,12,y,col);txt(b,228,y,P.dim,{a:'r'});bar(12,y+12,180,v,col);txt(String(v),228,y+11,col,{a:'r'})});
  txt('TIME TO TOP: 100 MINUS 2',120,306,P.mute,{a:'c'});txt('FOR EVERY MIN OVER 12 MINS',120,316,P.mute,{a:'c'});
  txt('SKI: SHARE OF 07:45-16:00',120,330,P.mute,{a:'c'});
  if(G.sc.happy>hi&&!G.hiSaved){G.hiSaved=true;hi=G.sc.happy;try{localStorage.setItem('gr-hi',hi)}catch(e){}G.newHi=true}
  if(G.newHi&&(t>>4)&1)txt('NEW HI-HAPPY!',120,350,P.green,{a:'c'});
  txt('A: NEXT',120,384,P.mute,{a:'c'});}
 else if(p===1){// badges pop up one by one
  const bs=[...new Set(G.badges)];px(ctx,'#0e1440',0,0,W,H);
  for(let i=0;i<14;i++){const a=i/14*6.28+t/90,r=60+((t+i*20)%60);px(ctx,i&1?P.yel:P.pink,120+Math.cos(a)*r,90+Math.sin(a)*r*.6,2,2)}
  txt(bs.length?'BADGES!':'NO BADGES',120,24,P.yel,{a:'c',s:2,sh:P.red});
  if(!bs.length){wrap('NOT THIS TIME. AN EARLIER START USUALLY HELPS.',27).forEach((l,i)=>txt(l,120,80+i*12,P.wht,{a:'c'}))}
  bs.forEach((b,i)=>{const ta=20+i*40;if(el<ta)return;const k=Math.min(1,(el-ta)/18),y=70+i*36,bounce=k<1?Math.round((1-k)*-30):0;
   if(el-ta===1)ding();ctx.drawImage(sprImg(MEDAL,{r:P.red,y:P.yel,o:P.org}),24,y+bounce,30,30);txt(b,64,y+11+bounce,P.wht);if(b==='BONUS GOAL')wrap(bonusText(),21).slice(0,2).forEach((l,k)=>txt(l,64,y+21+k*9,P.green))});
  txt(el>20+bs.length*40?'A: NEXT':'',120,384,P.mute,{a:'c'});}
 else if(p===2){txt('YOU VS THE CROWD',120,8,P.yel,{a:'c'});
  txt('TIME TO TOP OF SKIERS WHO',120,24,P.dim,{a:'c'});txt('ARRIVED WITHIN 15 MINS',120,34,P.dim,{a:'c'});
  const bins=new Array(18).fill(0);G.crowd.forEach(v=>bins[Math.min(17,v/5|0)]++);const mx=Math.max(1,...bins);
  bins.forEach((b,i)=>{const h=Math.round(70*b/mx);px(ctx,i===Math.min(17,G.climb/5|0)?P.yel:P.blue,18+i*11,122-h,9,h)});
  px(ctx,P.grey,16,123,200,1);['0','30','60','90+'].forEach((l,i)=>txt(l,18+i*66,128,P.mute,{a:i===3?'r':'l'}));
  const mb=Math.min(17,G.climb/5|0),mxp=18+mb*11+4;spr(ctx,DWN,{o:P.blk,y:P.yel},mxp-5,122-Math.round(70*bins[mb]/mx)-10+((t>>4)&1));
  wrap('FASTER THAN '+G.faster+'% OF THEM',27).forEach((l,i)=>txt(l,120,146+i*11,P.wht,{a:'c'}));
  txt('WHERE YOUR TIME WENT',120,174,P.yel,{a:'c'});
  const rows=[['QUEUEING OUTSIDE',G.spent.queue,P.yel],['WAITING ROOMS',G.spent.rooms,P.red],['MID STATION',G.spent.mid,P.red],['RIDING IN LIFTS',G.spent.ride,P.green],['COFFEE BREAKS',G.coffeeMin,P.cyan]];
  const tot=Math.max(1,...rows.map(r=>r[1]));rows.forEach(([a,v,col],i)=>{const y=190+i*24;txt(a,12,y,P.wht);txt(mins(v),228,y,P.dim,{a:'r'});px(ctx,'#1b2340',12,y+11,216,5);px(ctx,col,12,y+11,Math.round(216*v/tot),5)});
  txt('RED = STANDING STILL',120,316,P.red,{a:'c'});txt('YELLOW = SHUFFLING',120,328,P.yel,{a:'c'});
  txt('A: NEXT',120,384,P.mute,{a:'c'});}
 else if(p===3){txt('HINDSIGHT',120,8,P.yel,{a:'c'});wrap(G.hind,27).slice(0,6).forEach((l,i)=>txt(l,14,24+i*11,P.wht));
  txt('FROM THE STUDY',120,104,P.yel,{a:'c'});wrap(G.fact,27).slice(0,4).forEach((l,i)=>txt(l,14,120+i*11,P.wht));
  txt('BONUS GOAL',120,180,P.yel,{a:'c'});wrap(bonusText(),27).forEach((l,i)=>txt(l,120,196+i*11,P.wht,{a:'c'}));txt(G.bonus?'DONE!':'MISSED',120,222,G.bonus?P.green:P.red,{a:'c'});
  txt('A: NEXT',120,384,P.mute,{a:'c'});}
 else{txt('WHAT NEXT?',120,24,P.yel,{a:'c',s:2,sh:P.red});
  if(scr.msg)wrap(scr.msg,27).forEach((l,i)=>txt(l,120,64+i*11,P.pink,{a:'c'}));
  scr.cy=[];endMenu().forEach((c,i)=>{const y=112+i*22,on=i===scr.sel;scr.cy.push(y);if(on)spr(ctx,ARW,{y:P.yel},30+((t>>4)&1),y);txt(c,42,y,on?P.yel:P.wht)});
  txt('HAPPINESS '+G.sc.happy+' AS '+(window.GR_ONLINE?GR_ONLINE.CHAR_NAMES[G.who]:''),120,284,P.cyan,{a:'c'});}
}
function drawOver(){px(ctx,P.blk,0,0,W,H);
 txt('GAME',120,40,P.red,{a:'c',s:4,sh:'#5a0a0a'});txt('OVER',120,80,P.red,{a:'c',s:4,sh:'#5a0a0a'});
 wrap('YOU HAVE HAD ENOUGH. YOU HAND YOUR SKI PASS TO A SURPRISED STRANGER AND GO HOME.',27).forEach((l,i)=>txt(l,14,136+i*11,P.wht));
 txt('YOU GOT AS FAR AS',14,196,P.dim);txt(scr.stage,14,208,P.yel);
 txt('YOU LASTED '+mins(scr.lasted),14,226,P.dim);
 wrap(scr.made+' PEOPLE REACHED THE TOP WHILE YOU WERE THERE.',27).forEach((l,i)=>txt(l,14,244+i*11,P.wht));
 const ch=['TRY AGAIN','BACK TO THE TITLE'];scr.cy=[];ch.forEach((c,i)=>{const y=320+i*14,on=i===scr.sel;scr.cy.push(y);if(on)spr(ctx,ARW,{y:P.yel},40+((t>>4)&1),y);txt(c,52,y,on?P.yel:P.wht)});}
function drawMash(){drawScene('mid');hud();ctx.drawImage(bgX,0,0);
 const left=Math.max(0,180-(t-scr.t0));wrap('SPRINT TO MAKE IT THROUGH THE GATE!',27).forEach((l,i)=>txt(l,120,264+i*11,P.yel,{a:'c'}));
 if((t>>3)&1)txt('TAP A FAST!',120,292,P.pink,{a:'c',s:2});
 px(ctx,'#1b2340',20,322,200,10);px(ctx,scr.taps>=12?P.green:P.org,20,322,Math.min(200,scr.taps*200/12),10);
 txt('TIME '+(left/60).toFixed(1),120,342,P.wht,{a:'c'});txt('TAP THE SCREEN OR PRESS A',120,384,P.mute,{a:'c'});}
function drawQuit(){draw0(scr.back);px(ctx,'#000000cc',0,0,W,H);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(0,0,W,H);
 px(ctx,P.wht,24,140,192,100);px(ctx,P.red,25,141,190,98);px(ctx,P.ink,27,143,186,94);
 txt('QUIT THIS GAME?',120,156,P.yel,{a:'c'});
 scr.cy=[];['NO, KEEP GOING','YES, BACK TO TITLE'].forEach((c,i)=>{const y=186+i*18,on=i===scr.sel;scr.cy.push(y);if(on)spr(ctx,ARW,{y:P.yel},36+((t>>4)&1),y);txt(c,48,y,on?P.yel:P.wht)});}

/* ---------- input ---------- */
function choose(i){const c=scr.choices[i];if(!c)return;if(c.off){scr.msg=c.why;scr.typed=0;beep(180,.1);return}
 if(G.ghost==null&&scr.choices.length>1&&scr.mode==='dialog'&&scr.hdr&&!scr.hdr.startsWith('PLAN B'))hist.push({G:JSON.parse(JSON.stringify(G)),scr});
 beep(1320,.06);c.f()}
function goBack(){if(G.ghost!=null||!hist.length){beep(180,.1);return}const h=hist.pop();G=h.G;scr=h.scr;scr.typed=1e9;scr.msg=null;scr.wait=0;beep(500,.06)}
function key(k){
 if(window.GR_ONLINE&&GR_ONLINE.isOpen()){if(k==='B')GR_ONLINE.close();return}
 if(scr.mode==='help'){if(!loaded)return;if(k==='A'&&!scr.from){helpSeen=true;scr={mode:'pick',born:t};jingle();return}if(k==='A'||k==='B'){scr={mode:'title'};beep(660)}return}
 if(scr.mode==='title'){
  if(k==='B'){scr={mode:'help',from:'title'};beep(440);return}
  if(k==='A'){if(!loaded)return;title.msg='';if(!helpSeen){scr={mode:'help'};beep(880);return}scr={mode:'pick',born:t};beep(880)}return}
 if(scr.mode==='pick'){
  if(k==='U'||k==='L'){title.ch=(title.ch+5)%6;title.msg='';beep(660)}else if(k==='D'||k==='R'){title.ch=(title.ch+1)%6;title.msg='';beep(660)}
  else if(k==='B'){scr={mode:'title'};beep(440)}
  else if(k==='A'){if(PICK[title.ch].soon){title.msg='COMING LATER';beep(180,.1);return}title.same=false;jingle();ch1()}return}
 if(scr.mode==='quit'){if(k==='U'||k==='D')scr.sel^=1;else if(k==='B')scr=scr.back;else if(k==='A'){if(scr.sel===1){scr={mode:'title'};beep(330)}else scr=scr.back}return}
 if(scr.mode==='dialog'){const full=(scr.msg||scr.text||'').length;
  if(scr.typed<full){if(k==='A'){scr.typed=full;scr.readyAt=t}return}
  if(k==='U'){scr.sel=(scr.sel+scr.choices.length-1)%scr.choices.length;scr.armed=null;beep(880)}
  else if(k==='D'){scr.sel=(scr.sel+1)%scr.choices.length;scr.armed=null;beep(880)}
  else if(k==='A'){if(scr.readyAt==null||t-scr.readyAt<LOCK)return;scr.msg=null;choose(scr.sel)}
  else if(k==='B'){if(scr.msg){scr.msg=null;scr.typed=1e9}else goBack()}
  return}
 if(scr.mode==='run'){if(scr.hold){if(k==='A'&&t-scr.holdT>=LOCK){if(scr.holdPrev){G.runView=scr.holdNext;scr.line='';scr.holdPrev=false}scr.hold=false;scr.speed=1;beep(660)}return}if(k==='A'){scr.speed=scr.speed>1?1:6;beep(scr.speed>1?990:660)}else if(k==='B')beep(180,.1);return}
 if(scr.mode==='mash'){if(k==='A'){scr.taps++;beep(600+scr.taps*30,.03,.05)}return}
 if((scr.mode==='res'||scr.mode==='over'||scr.mode==='quit'||scr.mode==='pick')&&k==='A'&&scr.born!=null&&t-scr.born<LOCK)return;
 if(scr.mode==='res'){const p=scr.page;
  if(p<4){if(k==='A'){if(p===1&&t-scr.t0<20+new Set(G.badges).size*40){scr.t0=-1e4;return}scr.page++;scr.t0=t;scr.born=t;beep(880)}else if(k==='B'&&p>0){scr.page--;scr.t0=-1e4}return}
  const nm=endMenu().length;if(k==='U'){scr.sel=(scr.sel+nm-1)%nm;scr.msg=null}else if(k==='D'){scr.sel=(scr.sel+1)%nm;scr.msg=null}else if(k==='B'){scr.page=3}
  else if(k==='A')endChoice(scr.sel);return}
 if(scr.mode==='over'){if(k==='U'||k==='D')scr.sel^=1;else if(k==='A'){if(scr.sel===0){title.same=false;ch1()}else scr={mode:'title'}}return}
}
const resCtx=()=>({who:G.who,happy:G.sc.happy,climb:G.climb,pat:G.pat,ski:G.sc.ski,day:G.day,base:G.base});
function endChoice(i){const O=window.GR_ONLINE,c=endMenu()[i]||'';const online=/SURVEY|RANK|FAMILY|GROUP|SHARE/.test(c);if(online&&!O){scr.msg='NOT AVAILABLE HERE.';return}
 if(c==='TAKE THE SURVEY')O.survey(resCtx());else if(c==='SEE HOW YOU RANK')O.rank(resCtx());else if(c==='FAMILY CHALLENGE'||c.startsWith('GROUP:'))O.groupPanel(resCtx());else if(c==='SHARE THE GAME')O.share(resCtx());
 else if(c==='PLAY ANOTHER DAY'||c==='PLAY AGAIN'){title.same=false;ch1()}else if(c==='SAME DAY AGAIN'){title.same=true;ch1()}else scr={mode:'title'}}
function quit(){if(scr.mode==='help'||scr.mode==='title'||scr.mode==='pick'||scr.mode==='quit')return;scr={mode:'quit',back:scr,sel:0,born:t};beep(330)}
const KM={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',Enter:'A',' ':'A',z:'A',Z:'A',Escape:'B',x:'B',X:'B',Backspace:'B'};
addEventListener('keydown',e=>{const k=KM[e.key];if(e.target.closest?.('.gpanel')){if(e.key==='Escape')window.GR_ONLINE&&GR_ONLINE.close();return}if(!k||e.target.closest?.('.mq button'))return;e.preventDefault();if(e.repeat&&scr.mode==='mash')return;key(k)});
document.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();key(b.dataset.k)});b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();key(b.dataset.k)}})});
cv.addEventListener('pointerdown',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 if(scr.mode==='title'&&title.fbtn&&loaded){const [bx,by,bw,bh]=title.fbtn;if(x>=bx-4&&x<=bx+bw+4&&y>=by-4&&y<=by+bh+4){GR_ONLINE.groupPanel(null);return}}
 if(scr.mode==='title'&&title.abtn&&loaded){const [bx,by,bw,bh]=title.abtn;if(x>=bx-4&&x<=bx+bw+4&&y>=by-4&&y<=by+bh+4){GR_ONLINE.about();return}}
 if(scr.mode==='title'&&title.btn&&loaded){const [bx,by,bw,bh]=title.btn;if(x>=bx-4&&x<=bx+bw+4&&y>=by-4&&y<=by+bh+4){key('B');return}}
 if(scr.mode==='title'&&loaded&&y>=328&&y<392){title.ch=Math.max(0,Math.min(5,Math.floor(x/40)));title.msg='';key('A');return}
 if(scr.mode==='pick'){const i=scr.cy?scr.cy.findIndex(cy=>y>=cy&&y<cy+52):-1;if(i>=0){if(i===title.ch||PICK[i].soon){title.ch=i;key('A')}else{title.ch=i;title.msg='';beep(660)}return}if(y>364){key('B');return}return}
 if(scr.mode==='dialog'){const full=(scr.msg||scr.text||'').length;
  if(scr.typed<full){key('A');return}
  const multi=scr.choices.length>1||scr.choices[0].t!=='NEXT';
  if(!multi){key('A');return}
  const i=scr.cy?scr.cy.findIndex(cy=>y>=cy-4&&y<cy+11):-1;
  if(i<0)return;
  if(scr.choices.length>1&&scr.armed!==i){scr.sel=i;scr.armed=i;scr.msg=null;beep(880);return}
  key('A');return}
 if(['res','over','quit'].includes(scr.mode)&&scr.cy&&(scr.mode!=='res'||scr.page===4)){const i=scr.cy.findIndex(cy=>y>=cy-4&&y<cy+11);if(i<0)return;if(i!==scr.sel){scr.sel=i;scr.msg=null;beep(880);return}key('A');return}
 key('A')});
const sb=document.getElementById('snd');
sb.onclick=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume?.()}catch(e){}snd=!snd&&!!AC;sb.textContent=snd?'♪ On':'♪ Off';sb.setAttribute('aria-pressed',snd);if(snd)jingle()};
const qb=document.getElementById('quit');if(qb)qb.onclick=quit;

/* ---------- loop ---------- */
function step(){t++;
 if(scr.mode==='dialog'){const full=(scr.msg||scr.text||'').length;if(scr.typed<full){scr.typed+=.7;if((scr.typed|0)%4===0)beep(1400,.015,.03);if(scr.typed>=full)scr.readyAt=t}
  }
 else if(scr.mode==='run'){scr.lineT+=.7;if(!scr.hold){scr.acc+=scr.speed;if(scr.acc>=30){scr.acc=0;runMinute()}}}
 else if(scr.mode==='mash'){if(t-scr.t0>=180){const ok=scr.taps>=12;afterMid(ok,scr.back);if(!ok){scr.hdr='SPRINT';scr.text='YOUR SKI BOOTS HAVE OTHER IDEAS. YOU ARRIVE AT A BRISK WADDLE.';scr.typed=0}}}
}
function draw0(s){const keep=scr;scr=s;draw();scr=keep}
function draw(){
 if(scr.mode==='help')return drawHelp();
 if(scr.mode==='title')return drawTitle();
 if(scr.mode==='pick')return drawPick();
 if(scr.mode==='quit')return drawQuit();
 if(scr.mode==='dialog'){drawScene(scr.scene);hud();if(scr.tip&&!scr.msg)guide(scr.tip);dialog();return}
 if(scr.mode==='run')return drawRun();
 if(scr.mode==='mash')return drawMash();
 if(scr.mode==='res')return drawRes();
 if(scr.mode==='over')return drawOver();
}
let last=performance.now(),acc=0;
function frame(now){acc+=Math.min(250,now-last);last=now;while(acc>=1000/60){step();acc-=1000/60}draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.GR_RULES=()=>{scr={mode:'help',from:'about'}};
window.__dbg={get G(){return G},get scr(){return scr},get title(){return title},key,step:n=>{for(let i=0;i<n;i++)step();draw()},get loaded(){return loaded},quit};
}
