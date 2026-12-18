/* Gotschna rush – online parts: survey, leaderboard (with name checks) and sharing.
   Storage: Supabase when config.js sets GR_CONFIG.supabaseUrl (the public GitHub version),
   otherwise the claude.ai page database, otherwise this browser only. */
(function(){
const CFG=Object.assign({supabaseUrl:'',supabaseKey:'',shareUrl:'https://dbryandml.github.io/gotschna-rush/'},window.GR_CONFIG||{});
const VERSION='proto-2026-12-18';
const CHAR_NAMES=['ALEX','FAMILY','POWDER HOUNDS','THE COUPLE','TEENAGE FRIENDS','RETIRED LOCAL'];

/* ---------- survey questions (edit here; see the survey doc) ---------- */
const SURVEY=[
 {title:'ABOUT YOUR SKIING',qs:[
  {id:'days',q:'How many days a season do you ski from Klosters?',o:['First time','1–3','4–10','11–30','More than 30']},
  {id:'arrive',q:'On a busy Saturday, when do you usually reach the Gotschnabahn?',o:['Before 08:00','08:00–08:30','08:30–09:00','09:00–09:30','09:30–10:00','10:00–11:00','After 11:00']},
  {id:'travel',q:'How do you usually get there?',o:['Train','Car','Local bus','On foot from home or hotel','Other']},
  {id:'ticket',q:'What ticket do you usually have?',o:['Season pass','Bought online in advance','Bought at the counter on the day','Hotel or package','Other']},
  {id:'group',q:'How many are usually in your group?',o:['On my own','2','3–4','5 or more','With a ski-school class']},
  {id:'giveup',q:'On a busy day, how long will you queue before giving up and going elsewhere?',o:['Under 15 min','15–30 min','30–45 min','45–60 min','Over an hour','I never give up']},
  {id:'again',q:'After your first run, how do you usually go up again?',o:['Gotschnabahn from the bottom','Gotschnabahn from the mid station','Other Parsenn lifts','I only ski down at the end of the day']}]},
 {title:'SPREADING THE MORNING',qs:[
  {id:'price_shift',q:'Would a cheaper ticket change when you arrive?',o:['Yes, earlier, for an early-bird price','Yes, later, for an off-peak price','Maybe, it depends on the discount','No, my time is fixed']},
  {id:'discount',q:'What discount would make you move your arrival by an hour?',o:['CHF 5','CHF 10','CHF 20','More than CHF 20','No discount would']},
  {id:'slot',q:'Would you book a free time slot for the lift in advance if it meant almost no queue?',o:['Yes','Maybe','No']},
  {id:'priority',q:'Would you pay extra for a priority lane?',o:['No','Up to CHF 5','Up to CHF 10','More than CHF 10']}]},
 {title:'THE LIFT\u2019S FUTURE',qs:[
  {id:'matters',q:'What matters most to you in a new lift?',o:['Shorter queue at the bottom','No waiting at the mid station','A faster ride','Keeping a stop at the mid station','Ticket price','How it looks in the landscape']},
  {id:'midstop',q:'How important is a stop at the mid station (Gotschnaboden), for example for sledging?',o:['Very important','Quite important','Not very important','Not important','Don\u2019t know']},
  {id:'sledge',q:'How often do you sledge down from Gotschnaboden?',o:['Most visits','Sometimes','Rarely','Never']},
  {id:'prefer',q:'Which would you prefer for the future?',o:['Today\u2019s lifts with quick fixes','Bigger cable cars on today\u2019s line','Two parallel cable cars','A gondola','A 3S lift','No preference','Don\u2019t know']},
  {id:'home',q:'Where do you live?',o:['Klosters or Davos','Elsewhere in Graubünden','Elsewhere in Switzerland','Abroad']}]}];

/* ---------- name check (the database repeats it) ---------- */
const LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','@':'a','$':'s','!':'i'};
// words and stems kept out of names (English, German, French, Italian, Romansh-region slang, hate symbols)
const BLOCK_ANY=['fuck','fick','shit','scheiss','scheis','cunt','whore','nutte','slut','bitch','bastard','wanker','wichser','arschloch','penis','vagina','fotze','muschi','pussy','porn','nazi','hitler','siegheil','1488','kkk','nigg','neger','negro','fagg','tunte','spasti','retard','behindert','kanake','zigeun','gypsy','judensau','chink','merde','putain','salope','connard','encul','cazzo','stronzo','puttana','vaffan','troia','frocio','minchia','coglion','vergewalt','suicide','terror','isis','jihad','cocaine','kokain','heroin','idiot','moron','dumbass','vollidiot'];
const BLOCK_WORD=['ass','arse','arsch','tit','tits','fag','sau','hoe','cum','sex','dick','cock','rape','kill','kys','heil','reich','hure','pute','paki','mongo','spast','loser','depp','trottel','nsfw','wtf','stfu','ficken','fck','fuk','sht','nig','ss','sa','admin','moderator','mod','official','staff','root','null','undefined'];
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[0134578@$!]/g,c=>LEET[c]||c)}
function nameProblem(raw){
 const n=(raw||'').trim().replace(/\s+/g,' ');
 if(n.length<3)return'AT LEAST 3 CHARACTERS, PLEASE.';
 if(n.length>12)return'12 CHARACTERS AT MOST, PLEASE.';
 if(!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 .'\-]+$/.test(n))return'LETTERS, NUMBERS, SPACES, - . \u2019 ONLY.';
 if(!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(n))return'INCLUDE AT LEAST ONE LETTER.';
 if((n.match(/\d/g)||[]).length>4)return'NOT SO MANY NUMBERS, PLEASE.';
 if(/(.)\1{3,}/i.test(n))return'TRY A NAME WITH FEWER REPEATS.';
 const flat=norm(n).replace(/[^a-z]/g,''),words=norm(n).split(/[^a-z]+/).filter(Boolean);
 if(/www|http|\.com|\.ch$/.test(n.toLowerCase()))return'NO WEB ADDRESSES, PLEASE.';
 if(BLOCK_ANY.some(w=>flat.includes(w))||BLOCK_WORD.some(w=>words.includes(w)||flat===w))return'PLEASE CHOOSE A FRIENDLIER NAME.';
 return null}
const cleanName=raw=>(raw||'').trim().replace(/\s+/g,' ').toUpperCase();

/* ---------- storage ---------- */
const local={
 get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},
 set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const STORE={mode:'local',db:null,ready:null};
STORE.ready=(async()=>{
 if(CFG.supabaseUrl&&CFG.supabaseKey){STORE.mode='supabase';return}
 try{if(window.claude&&window.claude.use){const db=await Promise.race([window.claude.use('db'),new Promise(r=>setTimeout(()=>r(null),10000))]);if(db){STORE.db=db;STORE.mode='claude';return}}}catch(e){}
 STORE.mode='local'})();
async function sb(path,opts={}){const r=await fetch(CFG.supabaseUrl.replace(/\/$/,'')+path,Object.assign({headers:Object.assign({apikey:CFG.supabaseKey,'Content-Type':'application/json'},/^eyJ/.test(CFG.supabaseKey)?{Authorization:'Bearer '+CFG.supabaseKey}:{})},opts));const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));return j}
async function submitScore(e){await STORE.ready;
 if(STORE.mode==='supabase'){const r=await sb('/rest/v1/rpc/gr_submit_score',{method:'POST',body:JSON.stringify({p_name:e.name,p_who:e.who,p_happy:e.happy,p_climb:e.climb,p_patience:e.pat,p_ski:e.ski,p_day:e.day,p_version:VERSION})});if(r&&r.ok===false)throw new Error(r.reason||'NOT SAVED');return}
 if(STORE.mode==='claude'){await STORE.db.collection('scores').add({name:e.name,who:e.who,happy:e.happy,climb:e.climb,pat:e.pat,ski:e.ski,day:e.day,v:VERSION,at:Date.now()});return}
 const all=local.get('gr-scores',[]);all.push(Object.assign({at:Date.now()},e));local.set('gr-scores',all.slice(-200))}
async function topScores(who){await STORE.ready;let rows=[];
 if(STORE.mode==='supabase')rows=await sb('/rest/v1/gr_leaderboard?select=name,happy,climb,created_at&who=eq.'+who+'&order=happy.desc,created_at.asc&limit=100');
 else if(STORE.mode==='claude'){const q=await STORE.db.collection('scores').where('who','==',who).orderBy('happy','desc').limit(300).get();const best=new Map();q.docs.forEach(d=>{const x=d.data();const k=String(x.name||'').toLowerCase();if(!nameProblem(x.name)&&(!best.has(k)||best.get(k).happy<x.happy))best.set(k,{name:x.name,happy:x.happy,climb:x.climb})});rows=[...best.values()]}
 else{const best=new Map();local.get('gr-scores',[]).filter(x=>x.who===who).forEach(x=>{const k=x.name.toLowerCase();if(!best.has(k)||best.get(k).happy<x.happy)best.set(k,x)});rows=[...best.values()]}
 return rows.filter(r=>!nameProblem(r.name)).sort((a,b)=>b.happy-a.happy).slice(0,100)}
function clientId(){let id=local.get('gr-cid','');if(!/^[a-z0-9-]{16,40}$/.test(id)){id=(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase();local.set('gr-cid',id)}return id}
async function submitSurvey(answers,ctx){await STORE.ready;const cid=clientId();const body={cid,answers,who:ctx.who,happy:ctx.happy??null,climb:ctx.climb??null,arrival:ctx.base??null,day:ctx.day??null,v:VERSION};
 if(STORE.mode==='supabase'){const r=await sb('/rest/v1/rpc/gr_submit_survey',{method:'POST',body:JSON.stringify({p:body})});if(r&&r.ok===false)throw new Error(r.reason||'NOT SAVED');return}
 if(STORE.mode==='claude'){await STORE.db.collection('survey').add(Object.assign({at:Date.now()},body));return} // latest per cid counts
 const all=local.get('gr-survey',[]).filter(x=>x.cid!==cid);all.push(body);local.set('gr-survey',all)}

/* ---------- panel over the game screen ---------- */
let panel=null;
function host(){return document.querySelector('.scrwrap')}
function close(){if(panel){panel.remove();panel=null}const cv=document.getElementById('scr');cv&&cv.focus&&cv.focus()}
function open(build){close();panel=document.createElement('div');panel.className='gpanel';panel.setAttribute('role','dialog');host().appendChild(panel);build(panel);const f=panel.querySelector('select,input,button');f&&f.focus()}
const el=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='on')Object.entries(v).forEach(([ev,fn])=>e.addEventListener(ev,fn));else if(k==='class')e.className=v;else e.setAttribute(k,v)}kids.flat().forEach(k=>e.append(k instanceof Node?k:document.createTextNode(String(k))));return e};
const btn=(label,fn,cls='')=>el('button',{type:'button',class:'gbtn '+cls,on:{click:fn}},label);

/* survey */
function survey(ctx,change){const me=local.get('gr-survey-me',null);
 if(me&&me.answers&&!change){open(p=>p.append(el('h2',{},'THANK YOU!'),el('p',{},"You've already answered the survey on this device."),el('p',{class:'gsmall'},'You can change your answers: they replace the ones you sent before.'),
  el('div',{class:'grow'},btn('CHANGE MY ANSWERS',()=>survey(ctx,true),'gyes'),btn('CLOSE',close))));return}
 const answers=Object.assign({},change&&me?me.answers:{});let page=0;
 const draw=()=>open(p=>{const s=SURVEY[page];
  p.append(el('h2',{},'SURVEY '+(page+1)+'/'+SURVEY.length),el('h3',{},s.title),el('p',{class:'gsmall'},'Anonymous, about two minutes. Skip any question you like.'));
  s.qs.forEach(q=>{const id='q_'+q.id,sel=el('select',{id},el('option',{value:''},'Choose\u2026'),...q.o.map(o=>el('option',{value:o},o)),el('option',{value:'Prefer not to say'},'Prefer not to say'));
   if(answers[q.id])sel.value=answers[q.id];sel.addEventListener('change',()=>{answers[q.id]=sel.value});
   p.append(el('label',{for:id},q.q),sel)});
  const row=el('div',{class:'grow'});
  row.append(page?btn('\u25C0 BACK',()=>{page--;draw()}):btn('CANCEL',close));
  row.append(page<SURVEY.length-1?btn('NEXT \u25B6',()=>{page++;draw()},'gyes'):btn('SEND',async e=>{e.target.disabled=true;e.target.textContent='SENDING\u2026';
   try{await submitSurvey(answers,ctx);local.set('gr-survey-me',{answers,at:Date.now()});thanks(ctx,change)}catch(err){e.target.disabled=false;e.target.textContent='SEND';msg.textContent='COULD NOT SEND: '+String(err.message||err).toUpperCase()}},'gyes'));
  const msg=el('p',{class:'gerr'});p.append(row,msg);p.scrollTop=0});
 draw()}
function thanks(ctx,changed){open(p=>{p.append(el('h2',{},'THANK YOU!'),el('p',{},(changed?'Your answers are updated. They help':'Your answers help')+' test the model behind this game and the options for the Gotschnabahn.'),
  el('div',{class:'grow'},btn('SEE HOW YOU RANK',()=>rank(ctx),'gyes'),btn('DONE',close)))})}

/* ranking */
function rank(ctx){const saved=local.get('gr-name','');
 open(p=>{const inp=el('input',{id:'gname',maxlength:'12',autocomplete:'nickname',autocapitalize:'characters',spellcheck:'false',value:saved}),msg=el('p',{class:'gerr'});
  p.append(el('h2',{},'SEE HOW YOU RANK'),el('p',{},'Happiness '+ctx.happy+' as '+CHAR_NAMES[ctx.who]+'.'),el('label',{for:'gname'},'Your name on the board (3\u201312 characters, keep it friendly):'),inp,msg,
   el('p',{class:'gsmall'},'Names are checked automatically. Rude or illegal names are refused or removed.'),
   el('div',{class:'grow'},btn('SAVE',async e=>{const prob=nameProblem(inp.value);if(prob){msg.textContent=prob;return}
     const name=cleanName(inp.value);e.target.disabled=true;e.target.textContent='SAVING\u2026';
     try{await submitScore(Object.assign({},ctx,{name}));local.set('gr-name',name);board(ctx.who,name,ctx.happy)}catch(err){e.target.disabled=false;e.target.textContent='SAVE';msg.textContent=String(err.message||err).toUpperCase().slice(0,80)}},'gyes'),
    btn('JUST LOOK',()=>board(ctx.who,null,null)),btn('CANCEL',close)));
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')p.querySelector('.gyes').click()})})}
function board(who,me,myHappy){open(async p=>{const head=el('h2',{},'TOP 10'),sub=el('h3',{},CHAR_NAMES[who]),list=el('ol',{class:'gboard'}),note=el('p',{class:'gsmall'},'LOADING\u2026');
  p.append(head,sub,list,note,el('div',{class:'grow'},btn('\u25C0',()=>board((who+5)%6,me,myHappy)),btn('\u25B6',()=>board((who+1)%6,me,myHappy)),btn('CLOSE',close,'gyes')));
  try{const rows=await topScores(who);if(!panel)return;
   rows.slice(0,10).forEach((r,i)=>list.append(el('li',{class:me&&r.name===me?'gme':''},el('span',{},String(i+1).padStart(2,' ')+'. '),el('span',{class:'gn'},r.name),el('span',{class:'gh'},String(r.happy)))));
   const pos=me?rows.findIndex(r=>r.name===me):-1;
   note.textContent=!rows.length?'NO SCORES YET. BE THE FIRST!':pos>=10?'YOU ARE NUMBER '+(pos+1)+' OF '+rows.length+'.':me&&pos>=0?'YOU ARE ON THE BOARD!':(STORE.mode==='local'?'THIS BROWSER ONLY.':'');
  }catch(err){note.textContent='COULD NOT LOAD THE BOARD.'}})}

/* sharing */
async function share(ctx){const url=CFG.shareUrl||location.href;
 const text=ctx&&ctx.happy!=null?'I got happiness '+ctx.happy+' as '+CHAR_NAMES[ctx.who].toLowerCase()+' in Gotschna rush, the great Klosters queue game. Can you beat the queue?':'Gotschna rush: can you beat the Saturday queue at the Gotschnabahn in Klosters?';
 if(navigator.share){try{await navigator.share({title:'Gotschna rush',text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
 open(p=>{const mail='mailto:?subject='+encodeURIComponent('Gotschna rush')+'&body='+encodeURIComponent(text+'\n\n'+url),msg=el('p',{class:'gsmall'});
  p.append(el('h2',{},'SHARE THE GAME'),el('p',{},text),el('p',{class:'gurl'},url),
   el('div',{class:'grow'},el('a',{class:'gbtn gyes',href:mail,target:'_blank',rel:'noopener'},'EMAIL'),btn('COPY LINK',async()=>{try{await navigator.clipboard.writeText(text+' '+url);msg.textContent='COPIED. PASTE IT INTO ANY MESSAGE.'}catch(e){msg.textContent='COPY THE LINK ABOVE BY HAND.'}}),btn('CLOSE',close)),msg)})}

window.GR_ONLINE={survey,rank,board,share,close,isOpen:()=>!!panel,nameProblem,get mode(){return STORE.mode},CHAR_NAMES};
})();
