/* Gotschna rush – online parts: survey, leaderboard (with name checks) and sharing.
   Storage: Supabase when config.js sets GR_CONFIG.supabaseUrl (the public GitHub version),
   otherwise the claude.ai page database, otherwise this browser only. */
(function(){
const CFG=Object.assign({supabaseUrl:'',supabaseKey:'',shareUrl:'https://dbryandml.github.io/gotschna-rush/'},window.GR_CONFIG||{});
const VERSION='proto-2026-12-28';
const CHAR_NAMES=['SINGLE SKIER','FAMILY','POWDER HOUNDS','THE COUPLE','TEENAGE FRIENDS','RETIRED LOCAL'];

/* ---------- survey questions (edit here; see the survey doc) ---------- */
const SURVEY=[
 {title:'ABOUT YOUR SKIING',qs:[
  {id:'days',q:'How many days a season do you ski from Klosters?',o:['First time','A few days','Most weekends','Most days']},
  {id:'arrive',q:'On a busy Saturday, when do you usually reach the Gotschnabahn?',o:['Before 08:00','08:00–08:30','08:30–09:00','09:00–09:30','09:30–10:00','10:00–11:00','After 11:00','I avoid busy Saturdays']},
  {id:'travel',q:'How do you usually get there?',o:['Train','Car','Local bus','On foot from home or hotel','Other']},
  {id:'ticket',q:'What ticket do you usually have?',o:['Season pass','Bought online in advance','Bought at the counter on the day','Hotel or package','Other']},
  {id:'giveup',q:'On a busy day, how long will you queue before giving up and going elsewhere?',o:['Under 15 min','15–30 min','30–45 min','45–60 min','Over an hour','I wait however long it takes']}]},
 {title:'SPREADING THE MORNING',qs:[
  {id:'discount',q:'What discount would make you come an hour earlier or later?',o:['CHF 5','CHF 10','CHF 20','More than CHF 20','No discount would','My time is fixed']},
  {id:'slot',q:'Would you book a free time slot in advance, if you then had to arrive at that time but queued very little?',o:['Yes','Maybe','No']},
  {id:'priority',q:'Would you pay extra for a priority lane?',o:['No, it\u2019s not worth it to me','Up to CHF 5','Up to CHF 10','More than CHF 10','No, I don\u2019t like priority lanes']}]},
 {title:'THE LIFT\u2019S FUTURE',qs:[
  {id:'matters',q:'What matters most to you for the Gotschnabahn\u2019s future? Pick your top three.',rank:3,shuffle:true,o:['Shorter queue at the bottom','No waiting at the mid station','A faster ride','Keeping a stop at the mid station','Keeping the ticket price down','How it looks in the landscape','Keeping the character of today\u2019s cable car']},
  {id:'midstop_use',q:'How often do you get off at the mid station (Gotschnaboden), for example to sledge, walk or eat?',o:['Most visits','Sometimes','Rarely','Never']},
  {id:'prefer',q:'Which would you prefer for the future?',o:['Today\u2019s cable cars, improved','Bigger cable cars on today\u2019s line','Two parallel cable cars','A gondola (small cabins every few seconds)','A 3S lift (big cabins on three cables)','No preference','Don\u2019t know']},
  {id:'home',q:'Where do you live?',o:['Klosters or Davos','Holiday home in Klosters or Davos','Elsewhere in Graubünden','Elsewhere in Switzerland','Abroad']},
  {id:'realism',q:'Did the queues in the game feel like the real thing?',o:['Shorter than real','About right','Longer than real','I\u2019ve not been on a busy Saturday']}]}];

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
/* ---------- family and group boards: ?g=NAME in the link; everyone in a group plays the same Saturday ---------- */
const GROUP={name:null};
(function(){let g=null;try{g=new URLSearchParams(location.search).get('g')}catch(e){}
 if(g&&!nameProblem(g))GROUP.name=cleanName(g);else{const k=local.get('gr-group',null);if(k&&!nameProblem(k))GROUP.name=k}
 if(GROUP.name)local.set('gr-group',GROUP.name)})();
function groupDay(g){let h=7;for(const c of String(g||''))h=(h*31+c.charCodeAt(0))>>>0;return h%20}
function groupUrl(g){const u=(CFG.shareUrl||location.origin+location.pathname).replace(/[?#].*$/,'');return g?u+'?g='+encodeURIComponent(g).replace(/%20/g,'+'):u}
function setGroup(g){GROUP.name=g;local.set('gr-group',g)}
const STORE={mode:'local',db:null,ready:null};
STORE.ready=(async()=>{
 if(CFG.supabaseUrl&&CFG.supabaseKey){STORE.mode='supabase';return}
 try{if(window.claude&&window.claude.use){const db=await Promise.race([window.claude.use('db'),new Promise(r=>setTimeout(()=>r(null),10000))]);if(db){STORE.db=db;STORE.mode='claude';return}}}catch(e){}
 STORE.mode='local'})();
async function sb(path,opts={}){const r=await fetch(CFG.supabaseUrl.replace(/\/$/,'')+path,Object.assign({headers:Object.assign({apikey:CFG.supabaseKey,'Content-Type':'application/json'},/^eyJ/.test(CFG.supabaseKey)?{Authorization:'Bearer '+CFG.supabaseKey}:{})},opts));const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));return j}
async function submitScore(e){await STORE.ready;
 if(STORE.mode==='supabase'){const base={p_name:e.name,p_who:e.who,p_happy:e.happy,p_climb:e.climb,p_patience:e.pat,p_ski:e.ski,p_day:e.day,p_version:VERSION};let r;
  try{r=await sb('/rest/v1/rpc/gr_submit_score2',{method:'POST',body:JSON.stringify(Object.assign({p_grp:e.grp||null},base))})}
  catch(err){if(!/gr_submit_score2|function|schema cache|404/i.test(String(err.message)))throw err;r=await sb('/rest/v1/rpc/gr_submit_score',{method:'POST',body:JSON.stringify(base)})} // database not yet updated: save without the group
  if(r&&r.ok===false)throw new Error(r.reason||'NOT SAVED');return}
 if(STORE.mode==='claude'){await STORE.db.collection('scores').add({name:e.name,who:e.who,happy:e.happy,climb:e.climb,pat:e.pat,ski:e.ski,day:e.day,grp:e.grp||null,v:VERSION,at:Date.now()});return}
 const all=local.get('gr-scores',[]);all.push(Object.assign({at:Date.now()},e));local.set('gr-scores',all.slice(-200))}
async function topScores(who){await STORE.ready;let rows=[];
 if(STORE.mode==='supabase')rows=await sb('/rest/v1/gr_leaderboard?select=name,happy,climb,created_at&who=eq.'+who+'&order=happy.desc,created_at.asc&limit=100');
 else if(STORE.mode==='claude'){const q=await STORE.db.collection('scores').where('who','==',who).orderBy('happy','desc').limit(300).get();const best=new Map();q.docs.forEach(d=>{const x=d.data();const k=String(x.name||'').toLowerCase();if(!nameProblem(x.name)&&(!best.has(k)||best.get(k).happy<x.happy))best.set(k,{name:x.name,happy:x.happy,climb:x.climb})});rows=[...best.values()]}
 else{const best=new Map();local.get('gr-scores',[]).filter(x=>x.who===who).forEach(x=>{const k=x.name.toLowerCase();if(!best.has(k)||best.get(k).happy<x.happy)best.set(k,x)});rows=[...best.values()]}
 return rows.filter(r=>!nameProblem(r.name)).sort((a,b)=>b.happy-a.happy).slice(0,100)}
function clientId(){let id=local.get('gr-cid','');if(!/^[a-z0-9-]{16,40}$/.test(id)){id=(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase();local.set('gr-cid',id)}return id}
async function groupScores(g){await STORE.ready;let rows=[];
 if(STORE.mode==='supabase')rows=await sb('/rest/v1/rpc/gr_group_board',{method:'POST',body:JSON.stringify({p_grp:g})})||[];
 else{const all=STORE.mode==='claude'?(await STORE.db.collection('scores').where('grp','==',g).limit(500).get()).docs.map(d=>d.data()):local.get('gr-scores',[]).filter(x=>x.grp===g);
  const best=new Map();all.forEach(x=>{const k=String(x.name||'').toLowerCase();if(!best.has(k)||best.get(k).happy<x.happy)best.set(k,x)});rows=[...best.values()]}
 return rows.filter(r=>!nameProblem(r.name)).sort((a,b)=>b.happy-a.happy).slice(0,50)}
async function submitSurvey(answers,ctx){await STORE.ready;const cid=clientId();const body={cid,answers,who:ctx.who,happy:ctx.happy??null,climb:ctx.climb??null,arrival:ctx.base??null,day:ctx.day??null,v:VERSION};
 if(STORE.mode==='supabase'){const r=await sb('/rest/v1/rpc/gr_submit_survey',{method:'POST',body:JSON.stringify({p:body})});if(r&&r.ok===false)throw new Error(r.reason||'NOT SAVED');return}
 if(STORE.mode==='claude'){await STORE.db.collection('survey').add(Object.assign({at:Date.now()},body));return} // latest per cid counts
 const all=local.get('gr-survey',[]).filter(x=>x.cid!==cid);all.push(body);local.set('gr-survey',all)}

/* ---------- panel over the game screen ---------- */
let panel=null;
function host(){return document.querySelector('.scrwrap')}
function close(){if(panel){panel.remove();panel=null}const cv=document.getElementById('scr');cv&&cv.focus&&cv.focus()}
function open(build){close();panel=document.createElement('div');panel.className='gpanel';panel.setAttribute('role','dialog');host().appendChild(panel);build(panel);
 // survey pages start at the top with nothing opened (on a phone, focusing a drop-down opens its list); other panels focus their first field or button
 if(panel.querySelector('select')||panel.classList.contains('gabout')){const h=panel.querySelector('h2');panel.scrollTop=0;if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}
 else{const f=panel.querySelector('input,button');f&&f.focus()}}
const el=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='on')Object.entries(v).forEach(([ev,fn])=>e.addEventListener(ev,fn));else if(k==='class')e.className=v;else e.setAttribute(k,v)}kids.flat().filter(k=>k!=null&&k!==false).forEach(k=>e.append(k instanceof Node?k:document.createTextNode(String(k))));return e};
const btn=(label,fn,cls='')=>el('button',{type:'button',class:'gbtn '+cls,on:{click:fn}},label);

/* survey */
// a ranking question: one drop-down per place (1st, 2nd, 3rd); a choice taken in one is greyed out in the others
function rankQ(p,q,answers){if(q.shuffle&&!q._o){q._o=q.o.slice();for(let i=q._o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q._o[i],q._o[j]]=[q._o[j],q._o[i]]}}const O=q._o||q.o,PL=['1st','2nd','3rd','4th','5th','6th'],sels=[];
 p.append(el('label',{for:'q_'+q.id+'_1'},q.q));
 const sync=()=>{const taken=sels.map(s=>s.value);sels.forEach((s,i)=>[...s.options].forEach(o=>{o.disabled=!!o.value&&o.value!=='Prefer not to say'&&taken.some((t,j)=>j!==i&&t===o.value)}))};
 for(let n=1;n<=q.rank;n++){const k=q.id+'_'+n,id='q_'+k,sel=el('select',{id,'aria-label':PL[n-1]+' choice'},el('option',{value:''},PL[n-1]+' choice\u2026'),...O.map(o=>el('option',{value:o},o)),el('option',{value:'Prefer not to say'},'Prefer not to say'));
  if(answers[k])sel.value=answers[k];sel.addEventListener('change',()=>{answers[k]=sel.value;sync()});sels.push(sel);p.append(sel)}
 sync()}
function survey(ctx,change){const me=local.get('gr-survey-me',null);
 if(me&&me.answers&&!change){open(p=>p.append(el('h2',{},'THANK YOU!'),el('p',{},"You've already answered the survey on this device."),el('p',{class:'gsmall'},'You can change your answers: they replace the ones you sent before.'),
  el('div',{class:'grow'},btn('CHANGE MY ANSWERS',()=>survey(ctx,true),'gyes'),btn('CLOSE',close))));return}
 const answers=Object.assign({},change&&me?me.answers:{});let page=0;
 const draw=()=>open(p=>{const s=SURVEY[page];
  p.append(el('h2',{},'SURVEY '+(page+1)+'/'+SURVEY.length),el('h3',{},s.title),el('p',{class:'gsmall'},'Anonymous, about two minutes. Skip any question you like.'));
  s.qs.forEach(q=>{if(q.rank){rankQ(p,q,answers);return}const id='q_'+q.id,sel=el('select',{id},el('option',{value:''},'Choose\u2026'),...q.o.map(o=>el('option',{value:o},o)),el('option',{value:'Prefer not to say'},'Prefer not to say'));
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
  p.append(el('h2',{},'SEE HOW YOU RANK'),el('p',{},'Happiness '+ctx.happy+' as '+CHAR_NAMES[ctx.who]+'.'+(GROUP.name?' It also goes on the '+GROUP.name+' board.':'')),el('label',{for:'gname'},'Your name on the board (3\u201312 characters, keep it friendly):'),inp,msg,
   el('p',{class:'gsmall'},'Names are checked automatically. Rude or illegal names are refused or removed.'),
   el('div',{class:'grow'},btn('SAVE',async e=>{const prob=nameProblem(inp.value);if(prob){msg.textContent=prob;return}
     const name=cleanName(inp.value);e.target.disabled=true;e.target.textContent='SAVING\u2026';
     try{await submitScore(Object.assign({},ctx,{name,grp:GROUP.name}));local.set('gr-name',name);GROUP.name?groupBoard(name):board(ctx.who,name,ctx.happy)}catch(err){e.target.disabled=false;e.target.textContent='SAVE';msg.textContent=String(err.message||err).toUpperCase().slice(0,80)}},'gyes'),
    btn('JUST LOOK',()=>GROUP.name?groupBoard(null):board(ctx.who,null,null)),btn('CANCEL',close)));
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')p.querySelector('.gyes').click()})})}
function board(who,me,myHappy){open(async p=>{const head=el('h2',{},'TOP 10'),sub=el('h3',{},CHAR_NAMES[who]),list=el('ol',{class:'gboard'}),note=el('p',{class:'gsmall'},'LOADING\u2026');
  p.append(head,sub,list,note,el('div',{class:'grow'},btn('\u25C0',()=>board((who+5)%6,me,myHappy)),btn('\u25B6',()=>board((who+1)%6,me,myHappy)),GROUP.name?btn('MY GROUP',()=>groupBoard(me)):null,btn('CLOSE',close,'gyes')));
  try{const rows=await topScores(who);if(!panel)return;
   rows.slice(0,10).forEach((r,i)=>list.append(el('li',{class:me&&r.name===me?'gme':''},el('span',{},String(i+1).padStart(2,' ')+'. '),el('span',{class:'gn'},r.name),el('span',{class:'gh'},String(r.happy)))));
   const pos=me?rows.findIndex(r=>r.name===me):-1;
   note.textContent=!rows.length?'NO SCORES YET. BE THE FIRST!':pos>=10?'YOU ARE NUMBER '+(pos+1)+' OF '+rows.length+'.':me&&pos>=0?'YOU ARE ON THE BOARD!':(STORE.mode==='local'?'THIS BROWSER ONLY.':'');
  }catch(err){note.textContent='COULD NOT LOAD THE BOARD.'}})}

/* sharing */
function shareText(ctx){const who=ctx&&ctx.happy!=null?CHAR_NAMES[ctx.who].toLowerCase():null,mins=ctx&&ctx.climb!=null?ctx.climb:null;
 const mine=who?'I played as the '+who+' and got up the Gotschna'+(mins!=null?' in '+mins+' minutes':'')+' with happiness '+ctx.happy+'.':'';
 if(GROUP.name)return '\u26F7\uFE0F Gotschna rush family challenge: '+GROUP.name+'! Same Saturday, same queue at the Gotschnabahn. '+(mine?mine+' ':'')+'Can you beat me? Open the link, play and save your score to our board:';
 return mine?'\u26F7\uFE0F '+mine+' Can you beat the Saturday queue in Klosters? Gotschna rush, a free game:':'\u26F7\uFE0F Gotschna rush: can you beat the Saturday queue at the Gotschnabahn in Klosters? A free game for the whole family:'}
async function share(ctx){const url=groupUrl(GROUP.name);
 const text=shareText(ctx);
 if(navigator.share){try{await navigator.share({title:'Gotschna rush',text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
 open(p=>{const mail='mailto:?subject='+encodeURIComponent('Gotschna rush')+'&body='+encodeURIComponent(text+'\n\n'+url),msg=el('p',{class:'gsmall'});
  p.append(el('h2',{},'SHARE THE GAME'),el('p',{},text),el('p',{class:'gurl'},url),
   el('div',{class:'grow'},el('a',{class:'gbtn gyes',href:mail,target:'_blank',rel:'noopener'},'EMAIL'),btn('COPY LINK',async()=>{try{await navigator.clipboard.writeText(text+' '+url);msg.textContent='COPIED. PASTE IT INTO ANY MESSAGE.'}catch(e){msg.textContent='COPY THE LINK ABOVE BY HAND.'}}),btn('CLOSE',close)),msg)})}

function groupBoard(me){const g=GROUP.name;if(!g)return groupPanel(null);open(async p=>{const list=el('ol',{class:'gboard'}),note=el('p',{class:'gsmall'},'LOADING\u2026');
  p.append(el('h2',{},g),el('h3',{},'YOUR GROUP\u2019S BOARD'),list,note,el('div',{class:'grow'},btn('SEND LINK',()=>share(null),'gyes'),btn('ALL PLAYERS',()=>board(0,me,null)),btn('CLOSE',close)));
  try{const rows=await groupScores(g);if(!panel)return;
   rows.forEach((r,i)=>list.append(el('li',{class:me&&r.name===me?'gme':''},el('span',{},String(i+1).padStart(2,' ')+'. '),el('span',{class:'gn'},r.name),el('span',{class:'gc'},(CHAR_NAMES[r.who]||'').split(' ')[0]),el('span',{class:'gh'},String(r.happy)))));
   note.textContent=!rows.length?'NOBODY YET. PLAY A ROUND AND SAVE YOUR SCORE!':'BEST RUN PER PERSON. EVERYONE IN '+g+' PLAYS THE SAME SATURDAY.'+(STORE.mode==='local'?' THIS BROWSER ONLY.':'');
  }catch(err){note.textContent='COULD NOT LOAD THE GROUP BOARD.'}})}
function groupPanel(ctx){open(p=>{const g=GROUP.name;
 if(g){p.append(el('h2',{},'FAMILY CHALLENGE'),el('p',{},'You are in the group '+g+'. Everyone who opens your link plays the same Saturday, and their saved scores go on your group\u2019s board.'),el('p',{class:'gurl'},groupUrl(g)),
  el('div',{class:'grow'},btn('SEND THE LINK',()=>share(ctx),'gyes'),btn('GROUP BOARD',()=>groupBoard(local.get('gr-name',null))),btn('LEAVE GROUP',()=>{setGroup(null);try{history.replaceState(null,'',location.pathname)}catch(e){}groupPanel(ctx)}),btn('CLOSE',close)));return}
 const inp=el('input',{id:'ggroup',maxlength:'12',autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'E.G. THE MUELLERS'}),msg=el('p',{class:'gerr'});
 p.append(el('h2',{},'FAMILY CHALLENGE'),el('p',{},'Make a group for your family or friends. Everyone with the link plays the same Saturday and gets their own group board.'),
  el('label',{for:'ggroup'},'Group name (3\u201312 characters, keep it friendly):'),inp,msg,
  el('div',{class:'grow'},btn('MAKE GROUP',()=>{const prob=nameProblem(inp.value);if(prob){msg.textContent=prob;return}setGroup(cleanName(inp.value));try{history.replaceState(null,'','?g='+encodeURIComponent(GROUP.name).replace(/%20/g,'+'))}catch(e){}groupPanel(ctx)},'gyes'),btn('CLOSE',close)));
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')p.querySelector('.gyes').click()})})}
function about(){open(p=>{p.classList.add('gabout');const q=(h,...t)=>[el('h3',{},h),el('p',{},...t)],a=(href,txt)=>el('a',{href,target:'_blank',rel:'noopener'},txt);
 p.append(el('h2',{},'ABOUT THE GAME'),
  ...q('What is Gotschna rush?','A free game about a busy Saturday at the Gotschnabahn in Klosters. Pick a skier, choose when to set off and how to get there, and try to reach Gotschnagrat with your patience intact.'),
  ...q('Are the queues real?','They come from a computer model of the Gotschnabahn, built in NetLogo and checked against counts at the lift. The game replays 20 simulated busy Saturdays: when you join the queue, you take the place of a simulated skier who arrived at the same minute with the same kind of ticket.'),
  ...q('How to play','Tap a choice twice to pick it. B goes back a step; \u2715 quits. Keys: arrows, Enter = A, Esc = B. Your score is happiness: time to the top, patience left and time on the slopes before 16:00.'),
  el('div',{class:'grow'},btn('FULL RULES',()=>{close();window.GR_RULES&&window.GR_RULES()})),
  ...q('Family challenge','Make a group, send the link, and everyone plays the same Saturday. Saved scores go on your group\u2019s board as well as the main one.'),
  ...q('Your data','The survey is anonymous: drop-down answers only, no names or e-mails, and not linked to your board name. Board names are checked for rude words.'),
  ...q('Who made it?','Daniel Bryan, a skier in Klosters, as a personal, non-commercial project. It is not an official game of Davos Klosters Mountains or the Gotschnabahn. A write-up of the study is coming soon.'),
  el('p',{},'Feedback: ',a('https://www.linkedin.com/in/daniel-bryan-acca/','LinkedIn'),' \u00b7 ',a('https://substack.com/@gradientdissident','Substack')),
  ...q('Sound','On iPhone, sound needs the silent switch off.'),
  el('div',{class:'grow'},btn('CLOSE',close,'gyes')))})}
window.GR_ONLINE={survey,rank,board,share,close,about,groupPanel,groupBoard,isOpen:()=>!!panel,nameProblem,get mode(){return STORE.mode},CHAR_NAMES,get group(){return GROUP.name},groupDay};
})();
