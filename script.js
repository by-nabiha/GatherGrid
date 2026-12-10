(function(){
var $=function(i){return document.getElementById(i)};
var TENT_SVG='<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M20 3.5a1 1 0 0 1 .65.24L35.5 16.5H33v2h2a1 1 0 0 1 0 2h-2.5V33H35a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2h2.5V20.5H5a1 1 0 0 1 0-2h2v-2H4.5L19.35 3.74A1 1 0 0 1 20 3.5Zm0 3.35L11.2 14.5h17.6L20 6.85ZM10.5 20.5V33h2.1c2.8-3.3 5-7.4 6.2-12.5H10.5Zm10.7 0c1.2 5.1 3.4 9.2 6.2 12.5h2.1V20.5h-8.3ZM20 22.8c-1.1 3.7-2.6 7-4.5 9.7h9c-1.9-2.7-3.4-6-4.5-9.7Z"/></svg>';
document.querySelectorAll('[data-logo="tent"]').forEach(function(n){n.innerHTML=TENT_SVG});

function ic(n){
var P={
home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
list:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2 .7 3.5 2.4 3.5 5.6"/>',
ticket:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
chart:'<path d="M5 20V11M12 20V4M19 20v-6"/>',
check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/>',
moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
user:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
video:'<rect x="3" y="6.5" width="13" height="11" rx="2.5" fill="currentColor" stroke="none"/><path d="m16 10 5-3v10l-5-3z" fill="currentColor" stroke="none"/>'
};
return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||'')+'</svg>'
}

var A=['dashboard','create','events','posted','history'];
function route(){
var h=location.hash.slice(1),v;
if(A.indexOf(h)>-1){if(!me){location.hash='login';return}v='app'}
else v=(h==='login'||h==='signup')?h:'home';
document.body.className=v==='app'?'inapp':v;
['home','login','signup','app'].forEach(function(n){$('v-'+n).hidden=n!==v});
if(v==='login'&&flash){$('lok').hidden=false;$('lok').textContent=flash;flash=''}
if(v==='app'){openPane(h)}
else if(v!=='home'){var t=$('v-'+v).querySelector('h1');window.scrollTo(0,0);t&&t.focus({preventScroll:true})}
else if(h&&h!=='home'&&$(h)){$(h).scrollIntoView()}else{window.scrollTo(0,0)}
document.title=({home:'GatherGrid – Event management & registration',login:'Log in – GatherGrid',signup:'Sign up – GatherGrid',app:(h==='create'?'Create Event':h==='events'?'Published Events':h==='posted'?'Posts':h==='history'?'History':'Dashboard')+' – GatherGrid'})[v]
}

var tt=$('tt'),ttApp=$('tt-app'),root=document.documentElement;
function setT(t,save){
root.setAttribute('data-theme',t);
var icon=ic(t==='dark'?'sun':'moon'),lbl=t==='dark'?'Switch to light theme':'Switch to dark theme';
[tt,ttApp].forEach(function(b){if(!b)return;b.innerHTML=icon;b.setAttribute('aria-label',lbl)});
if(save){try{localStorage.setItem('gg-theme',t)}catch(e){}}
}
var st='light';try{st=localStorage.getItem('gg-theme')||'light'}catch(e){}
setT(st==='dark'?'dark':'light',false);
function toggleTheme(){setT(root.getAttribute('data-theme')==='dark'?'light':'dark',true)}
tt.addEventListener('click',toggleTheme);
if(ttApp)ttApp.addEventListener('click',toggleTheme);

document.querySelectorAll('.show').forEach(function(b){
b.addEventListener('click',function(){
var i=$(b.dataset.for),t=i.type==='password';
i.type=t?'text':'password';
b.textContent=t?'Hide':'Show';
b.setAttribute('aria-label',(t?'Hide':'Show')+' password')
})
});

function err(id,inp,m){$(id).textContent=m||'';if(inp)inp.setAttribute('aria-invalid',m?'true':'false');return !m}
var em=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
$('forgot').addEventListener('click',function(e){e.preventDefault();$('lok').hidden=false;$('lok').textContent='Password reset will be available in the full version.'});
$('fl').addEventListener('submit',function(e){e.preventDefault();
var a=err('le-e',$('le'),em.test($('le').value)?'':'Enter a valid email, like you@example.com.'),b=err('lp-e',$('lp'),$('lp').value?'':'Enter your password.');
if(a&&b){doLogin()}else{$('lok').hidden=true;(a?$('lp'):$('le')).focus()}
});
$('fs').addEventListener('submit',function(e){e.preventDefault();var p=$('sp').value;
var r=[err('sn-e',$('sn'),$('sn').value.trim()?'':'Enter your full name.'),err('se-e',$('se'),em.test($('se').value)?'':'Enter a valid email, like you@example.com.'),err('sp-e',$('sp'),(p.length>=8&&/\d/.test(p))?'':'Use at least 8 characters, including a number.'),err('st-e',null,$('st').checked?'':'Please agree to continue.')];
$('sp-e').style.minHeight=r[2]?'0':'18px';
if(r.every(Boolean)){doSignup()}else{$('sok').hidden=true;var f=document.querySelector('#fs [aria-invalid="true"]');if(f)f.focus()}
});

var users=ld('gg-users',[]),me=null,ev=[],hi=[],imgs={},editId=null,editFlag=false,flash='',pend=null,msg='',pic='';
function ld(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function loadEv(){ev=ld('gg-ev-'+me.e,[]);hi=ld('gg-hi-'+me.e,[]);imgs=ld('gg-imgs-'+me.e,{})}
try{var sid=sessionStorage.getItem('gg-me');me=users.filter(function(x){return x.e===sid})[0]||null}catch(e){}
if(me)loadEv();
function log(m){hi.unshift({t:new Date().toLocaleString(),m:m});hi=hi.slice(0,50);sv('gg-hi-'+me.e,hi)}
function esc(x){return String(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}

function doSignup(){
var e=$('se').value.trim().toLowerCase();
if(users.some(function(u){return u.e===e})){err('se-e',$('se'),'An account with this email already exists. Please log in.');return}
users.push({n:$('sn').value.trim(),o:$('so').value.trim(),e:e,p:$('sp').value});sv('gg-users',users);
$('le').value=e;$('lp').value='';$('fs').reset();flash='Account created! Log in to open your dashboard.';location.hash='login'
}
function doLogin(){
var e=$('le').value.trim().toLowerCase(),p=$('lp').value,u=users.filter(function(x){return x.e===e&&x.p===p})[0];
if(!u){err('lp-e',$('lp'),'Email or password is incorrect. New here? Create an account first.');return}
me=u;try{sessionStorage.setItem('gg-me',u.e)}catch(x){}loadEv();$('lp').value='';location.hash='create'
}
function doLogout(){me=null;try{sessionStorage.removeItem('gg-me')}catch(e){}}
$('out').addEventListener('click',doLogout);
if($('out-app'))$('out-app').addEventListener('click',doLogout);

/* Collapsible Sidebar */
var sideBtn=$('side-toggle'),appWrap=$('v-app');
function setSidebarCollapsed(collapsed,save){
appWrap.classList.toggle('collapsed',collapsed);
sideBtn.setAttribute('aria-expanded',collapsed?'false':'true');
sideBtn.setAttribute('aria-label',collapsed?'Expand menu':'Collapse menu');
sideBtn.setAttribute('title',collapsed?'Click to expand menu':'Click to collapse menu');
if(save){try{sessionStorage.setItem('gg-side-collapsed',collapsed?'1':'0')}catch(e){}}
}
try{if(sessionStorage.getItem('gg-side-collapsed')==='1')setSidebarCollapsed(true,false)}catch(e){}
sideBtn.addEventListener('click',function(){setSidebarCollapsed(!appWrap.classList.contains('collapsed'),true)});

/* Dashboard Calendar */
var cal={y:new Date().getFullYear(),m:new Date().getMonth(),sel:''};
function calHtml(){
var f=new Date(cal.y,cal.m,1),n=new Date(cal.y,cal.m+1,0).getDate(),cnt={},pre=cal.y+'-'+('0'+(cal.m+1)).slice(-2)+'-';
ev.forEach(function(e){if(e.d.slice(0,8)===pre){var q=cnt[+e.d.slice(8)]=cnt[+e.d.slice(8)]||{r:0,t:0};if(e.k==='Tickets')q.t++;else q.r++}});
var h='<div class="card cal"><div class="ch2"><b>Event Calendar</b><a href="#events">See events</a></div><div class="cn"><button type="button" class="cb" data-cal="-1" aria-label="Previous month">‹</button><span>'+f.toLocaleString(undefined,{month:'long'})+' <strong>'+cal.y+'</strong></span><button type="button" class="cb" data-cal="1" aria-label="Next month">›</button></div><div class="cg">'+['S','M','T','W','T','F','S'].map(function(d){return '<span class="wd" aria-hidden="true">'+d+'</span>'}).join('');
for(var i=0;i<f.getDay();i++)h+='<span></span>';
for(var d=1;d<=n;d++){var q=cnt[d],k=q?q.r+q.t:0,c=q?(q.r&&q.t?'cb3':q.t?'cb2':'cb1'):'',key=pre+('0'+d).slice(-2),t=key===today()?' td':'';
h+=k?'<button type="button" class="dy '+c+t+(cal.sel===key?' sel':'')+'" data-day="'+key+'" aria-label="'+d+', '+k+(k>1?' events':' event')+'">'+d+'</button>':'<span class="dy'+t+'">'+d+'</span>'}
h+='</div>';
if(cal.sel){var l=ev.filter(function(e){return e.d===cal.sel});h+='<div class="dl" role="status">'+l.map(function(e){return '<p><b>'+esc(e.t)+'</b> · '+esc(e.tm)+' · '+esc(e.v)+'</p>'}).join('')+'</div>'}
return h+'<div class="lg"><i class="cb1"></i><span>Registration</span><i class="cb2"></i><span>Tickets</span><i class="cb3"></i><span>Both</span></div></div>'
}

var EM='<div class="card empty"><p>No events yet. Create your first event in a few simple steps.</p><a class="btn btn-p" href="#create">Create event</a></div>';
function evCard(e,act){return '<article class="card ev">'+(imgs[e.id]?'<img src="'+imgs[e.id]+'" alt="">':'')+'<span class="chip" style="background:'+(e.k==='Tickets'?'var(--purple)':'var(--green)')+'">'+esc(e.k)+'</span><h3>'+esc(e.t)+'</h3><p>'+esc(e.d)+' · '+esc(e.tm)+'<br>'+esc(e.v)+' · '+e.c+' seats'+(e.k==='Tickets'?' · PKR '+e.pr:'')+'</p>'+(act?'<div class="act"><button class="btn btn-o sm" data-ed="'+e.id+'">Edit</button><button class="btn btn-o sm" data-del="'+e.id+'">'+(pend===e.id?'Confirm delete':'Delete')+'</button></div>':'')+'</article>'}

function rDash(){
var up=ev.filter(function(e){return e.d>=today()}).length,cap=ev.reduce(function(a,e){return a+e.c},0),tk=ev.filter(function(e){return e.k==='Tickets'}).length;
$('p-dashboard').innerHTML='<div class="wb"><div><h1 tabindex="-1">Welcome, '+esc(me.n.split(' ')[0])+'</h1><p>Here is an overview of your events.</p></div><a class="btn btn-p" href="#create">+ Create event</a></div><div class="stats">'+[['Published events',ev.length,'var(--green)','list'],['Upcoming',up,'var(--yellow)','calendar'],['Total seats',cap,'var(--purple)','users'],['Ticketed events',tk,'var(--peach)','ticket']].map(function(x){return '<div class="card st"><div class="si" style="background:color-mix(in srgb,'+x[2]+' 35%,var(--card))" aria-hidden="true">'+ic(x[3])+'</div><b>'+x[1]+'</b><span>'+x[0]+'</span></div>'}).join('')+'</div><div class="dg">'+calHtml()+'<div><h2 style="margin-top:0">Recent events</h2>'+(ev.length?'<div class="evs one">'+ev.slice(0,4).map(function(e){return evCard(e)}).join('')+'</div>':EM)+'</div></div>'
}
function rEv(){$('p-events').innerHTML='<h1 tabindex="-1">Published events</h1><p>Edit or delete your events.</p>'+(msg?'<div class="ok" role="status">'+esc(msg)+'</div>':'')+'<div style="margin-top:18px">'+(ev.length?'<div class="evs">'+ev.map(function(e){return evCard(e,1)}).join('')+'</div>':EM)+'</div>';msg=''}
function rPosted(){
if(!ev.length){$('p-posted').innerHTML='<div class="posts-feed"><div class="card empty"><p>No posted events yet. Create an event to preview how your audience will see it.</p><a class="btn btn-p" href="#create">Create event</a></div></div>';return}
$('p-posted').innerHTML='<div class="posts-feed">'+ev.map(function(e){
var priceLabel=e.k==='Tickets'?('PKR '+Number(e.pr).toLocaleString()):'Free Registration';
return '<article class="post-card"><h2 class="post-title">'+esc(e.t)+'</h2>'+(imgs[e.id]?'<div class="post-media"><img src="'+imgs[e.id]+'" alt="'+esc(e.t)+'"></div>':'')+'<div class="post-body"><p class="post-desc">'+esc(e.desc)+'</p><div class="post-meta"><span>'+esc(formatDateNice(e.d)||e.d)+' · '+esc(e.tm)+'</span><span>'+esc(e.v)+'</span><span>'+e.c+' seats</span></div></div><div class="post-foot"><button type="button" class="btn btn-p post-price-pill" data-post-act="'+e.id+'">'+priceLabel+'</button><span class="post-notice" id="pn-'+e.id+'" aria-live="polite"></span></div></article>'
}).join('')+'</div>'
}
function rHi(){$('p-history').innerHTML='<h1 tabindex="-1">History</h1><p>Your recent activity.</p>'+(hi.length?'<ul class="hist">'+hi.map(function(x){return '<li>'+esc(x.m)+'<small>'+esc(x.t)+'</small></li>'}).join('')+'</ul>':'<div class="card empty" style="margin-top:18px"><p style="margin:0">No activity yet.</p></div>')}

function updateTopSteps(h){
var ol=$('ce-steps'),pt=$('posts-top-title');
if(pt)pt.hidden=(h!=='posted');
if(!ol)return;
ol.hidden=(h==='dashboard'||h==='posted');
var map={create:1,events:2,history:3};
var active=map[h]||1;
ol.querySelectorAll('li[data-step]').forEach(function(li){
li.classList.toggle('cur',+li.dataset.step===active)
})
}

function openPane(h){
A.forEach(function(n){$('p-'+n).hidden=n!==h});
document.querySelectorAll('.side-nav a, .side-posted').forEach(function(a){
if(a.getAttribute('href')==='#'+h)a.setAttribute('aria-current','page');
else a.removeAttribute('aria-current')
});
if($('user-name')&&me)$('user-name').textContent=me.o||me.n;
updateTopSteps(h);
if(h==='create'){if(editFlag)fillForm();else{editId=null;resetForm()}editFlag=false}
if(h==='dashboard')rDash();
if(h==='events'){pend=null;rEv()}
if(h==='posted')rPosted();
if(h==='history')rHi();
window.scrollTo(0,0);
var t=h==='posted'?$('posts-top-title'):$('p-'+h).querySelector('h1');t&&t.focus({preventScroll:true})
}

$('v-app').addEventListener('click',function(e){
var pa=e.target.closest('[data-post-act]');
if(pa){var pid=+pa.dataset.postAct,pn=$('pn-'+pid),evObj=ev.filter(function(x){return x.id===pid})[0];if(pn&&evObj)pn.textContent='Audience preview: '+(evObj.k==='Tickets'?('Ticket booking at PKR '+Number(evObj.pr).toLocaleString()):'Free registration open');return}
var c=e.target.closest('[data-cal]');
if(c){var dv=+c.dataset.cal;cal.m+=dv;if(cal.m<0){cal.m=11;cal.y--}if(cal.m>11){cal.m=0;cal.y++}cal.sel='';rDash();var nb=document.querySelector('[data-cal="'+dv+'"]');nb&&nb.focus();return}
var dd=e.target.closest('[data-day]');
if(dd){cal.sel=cal.sel===dd.dataset.day?'':dd.dataset.day;rDash();var nd=document.querySelector('[data-day="'+dd.dataset.day+'"]');nd&&nd.focus();return}
var b=e.target.closest('[data-ed],[data-del]');
if(!b)return;
if(b.dataset.ed){editId=+b.dataset.ed;editFlag=true;location.hash='create'}
else{var id=+b.dataset.del;if(pend===id){var o=ev.filter(function(x){return x.id===id})[0];ev=ev.filter(function(x){return x.id!==id});delete imgs[id];log('Deleted "'+o.t+'"');sv('gg-ev-'+me.e,ev);sv('gg-imgs-'+me.e,imgs);pend=null;msg='Event deleted.'}else pend=id;rEv()}
});

/* Create Event: Type, Media, Calendar & Time Picker */
var MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
var ceCal={y:new Date().getFullYear(),m:new Date().getMonth(),q:'',selDate:today(),selTime:'3:00 PM',confirmed:false};

function formatDateNice(iso){
if(!iso)return '';
var p=iso.split('-').map(Number);
var dt=new Date(p[0],p[1]-1,p[2]);
return dt.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
}

function renderCeCal(){
var f=new Date(ceCal.y,ceCal.m,1),days=new Date(ceCal.y,ceCal.m+1,0).getDate(),pre=ceCal.y+'-'+('0'+(ceCal.m+1)).slice(-2)+'-';
var td=today(),qNum=parseInt(ceCal.q,10);
$('ce-month-label').textContent=f.toLocaleString(undefined,{month:'long'})+(ceCal.y!==new Date().getFullYear()?' '+ceCal.y:'');
var h=['S','M','T','W','T','F','S'].map(function(w){return '<span class="ce-wd" aria-hidden="true">'+w+'</span>'}).join('');
for(var i=0;i<f.getDay();i++)h+='<span></span>';
for(var d=1;d<=days;d++){
var key=pre+('0'+d).slice(-2),isPast=key<td,isSel=key===ceCal.selDate,isTd=key===td;
var isMatch=(!isNaN(qNum)&&String(qNum)===ceCal.q.trim()&&qNum===d);
var cls='ce-day'+(isSel?' sel':'')+(isTd?' td':'')+(isMatch?' match':'')+(isPast?' past':'');
h+='<button type="button" class="'+cls+'" data-ceday="'+key+'"'+(isPast?' disabled':'')+' aria-label="'+formatDateNice(key)+'">'+d+'</button>'
}
$('ce-cal-grid').innerHTML=h;
$('cdt').value=ceCal.selDate;
$('ctm').value=ceCal.selTime;
updateConfirmNote()
}

function updateConfirmNote(){
var n=$('ce-confirm-note');
if(!n)return;
if(ceCal.confirmed&&ceCal.selDate&&ceCal.selTime){
n.textContent='Confirmed: '+formatDateNice(ceCal.selDate)+' · '+ceCal.selTime;
$('ce-confirm').textContent='Confirmed ✓'
}else{
n.textContent=ceCal.selDate?('Selected: '+formatDateNice(ceCal.selDate)+' · '+ceCal.selTime):'';
$('ce-confirm').textContent='Confirm'
}
}

function to24h(val){
var m=/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((val||'').trim());
if(!m)return '';
var h=parseInt(m[1],10),min=m[2],ap=m[3].toUpperCase();
if(ap==='PM'&&h!==12)h+=12;
if(ap==='AM'&&h===12)h=0;
return ('0'+h).slice(-2)+':'+min
}

function syncTimePills(val){
ceCal.selTime=val;
$('ctm').value=val;
var t24=to24h(val);
if(t24)$('ctm-custom').value=t24;
document.querySelectorAll('#ce-time-pills .tpill').forEach(function(b){
b.classList.toggle('active',b.dataset.time===val)
})
}

$('ce-prev-m').addEventListener('click',function(){
ceCal.m--;if(ceCal.m<0){ceCal.m=11;ceCal.y--}renderCeCal()
});
$('ce-next-m').addEventListener('click',function(){
ceCal.m++;if(ceCal.m>11){ceCal.m=0;ceCal.y++}renderCeCal()
});
$('ce-cal-grid').addEventListener('click',function(e){
var b=e.target.closest('[data-ceday]');
if(!b||b.disabled)return;
ceCal.selDate=b.dataset.ceday;
ceCal.confirmed=false;
$('we').textContent='';
renderCeCal()
});
$('ce-search').addEventListener('input',function(){
var raw=this.value.trim();
ceCal.q=raw;
var low=raw.toLowerCase();
if(/^\d{4}-\d{2}-\d{2}$/.test(raw)){
var p=raw.split('-').map(Number);
if(p[1]>=1&&p[1]<=12){ceCal.y=p[0];ceCal.m=p[1]-1;if(raw>=today())ceCal.selDate=raw;ceCal.confirmed=false}
}else if(low.length>=3){
for(var i=0;i<12;i++){
if(MONTHS[i].indexOf(low)===0){
ceCal.m=i;
var cur=new Date();
if(ceCal.y===cur.getFullYear()&&i<cur.getMonth())ceCal.y=cur.getFullYear()+1;
break
}
}
}
renderCeCal()
});

$('ce-time-pills').addEventListener('click',function(e){
var b=e.target.closest('.tpill');if(!b)return;
ceCal.confirmed=false;
syncTimePills(b.dataset.time);
updateConfirmNote();
$('we').textContent=''
});
function onCustomTime(){
if(!this.value)return;
var pts=this.value.split(':').map(Number),h=pts[0],m=pts[1],ap=h>=12?'PM':'AM',h12=h%12||12;
var fmt=h12+':'+('0'+m).slice(-2)+' '+ap;
ceCal.selTime=fmt;
$('ctm').value=fmt;
document.querySelectorAll('#ce-time-pills .tpill').forEach(function(b){b.classList.toggle('active',b.dataset.time===fmt)});
ceCal.confirmed=false;
updateConfirmNote();
$('we').textContent=''
}
$('ctm-custom').addEventListener('change',onCustomTime);
$('ctm-custom').addEventListener('input',onCustomTime);
$('ce-confirm').addEventListener('click',function(){
if(!ceCal.selDate){$('we').textContent='Pick an available date on the calendar.';return}
if(!ceCal.selTime){$('we').textContent='Select a time slot.';return}
ceCal.confirmed=true;
$('we').textContent='';
updateConfirmNote()
});

function syncType(){
var paid=$('ck').value==='Tickets';
$('prw').classList.toggle('is-disabled',!paid);
$('cpr').disabled=!paid;
if(!paid){$('cpr').value='';$('cpr').placeholder='Not required (Free)'}
else{$('cpr').placeholder='PKR 0'}
}
$('ck').addEventListener('change',syncType);

$('media-btn').addEventListener('click',function(){$('cp').click()});
$('cp').addEventListener('change',function(){
var f=this.files[0];if(!f)return;
var r=new FileReader();
r.onload=function(){
pic=r.result;
$('media-img').src=pic;
$('media-preview').hidden=false
};
r.readAsDataURL(f)
});
$('media-clear').addEventListener('click',function(){
pic='';$('cp').value='';$('media-img').src='';$('media-preview').hidden=true
});

function kind(){return $('ck').value}

function resetForm(){
var now=new Date();
$('ct').value='';$('cd').value='';$('cpr').value='';$('cc').value='100';
$('cv').value='AHA Auditorium';
$('ck').value='Tickets';syncType();
pic='';$('cp').value='';$('media-img').src='';$('media-preview').hidden=true;
$('ce-search').value='';$('ctm-custom').value='';
ceCal={y:now.getFullYear(),m:now.getMonth(),q:'',selDate:today(),selTime:'3:00 PM',confirmed:false};
syncTimePills('3:00 PM');
renderCeCal();
$('ch').textContent='Create Event';
$('nx').textContent='Request!';
$('we').textContent=''
}

function fillForm(){
var e=ev.filter(function(x){return x.id===editId})[0];
if(!e){resetForm();return}
$('ct').value=e.t;$('cd').value=e.desc;
if(Array.prototype.some.call($('cv').options,function(o){return o.value===e.v})){$('cv').value=e.v}
$('ck').value=e.k;syncType();
$('cpr').value=e.pr||'';$('cc').value=e.c||100;
pic=imgs[e.id]||'';
if(pic){$('media-img').src=pic;$('media-preview').hidden=false}
else{$('media-img').src='';$('media-preview').hidden=true}
$('cp').value='';$('ce-search').value='';$('ctm-custom').value='';
var p=(e.d||today()).split('-').map(Number);
ceCal={y:p[0],m:p[1]-1,q:'',selDate:e.d||today(),selTime:e.tm||'3:00 PM',confirmed:true};
syncTimePills(ceCal.selTime);
renderCeCal();
$('ch').textContent='Edit Event';
$('nx').textContent='Save Changes';
$('we').textContent=''
}

function val(){
var m='';
if(!$('ct').value.trim())m='Enter an event title.';
else if(!$('cd').value.trim())m='Add a short description.';
else if(!$('cv').value.trim())m='Select a venue.';
else if(kind()==='Tickets'&&!(+$('cpr').value>=1))m='Enter a ticket price.';
else if(!(+$('cc').value>=1))m='Enter a capacity of at least 1.';
else if(!$('cdt').value)m='Pick an available date.';
else if(!$('ctm').value)m='Select a time slot.';
$('we').textContent=m;
return !m
}

function publish(){
if(!val())return;
var o={
id:editId||Date.now(),
t:$('ct').value.trim(),
desc:$('cd').value.trim(),
v:$('cv').value.trim(),
d:$('cdt').value,
tm:$('ctm').value,
c:+$('cc').value,
k:kind(),
pr:kind()==='Tickets'?+$('cpr').value:0
};
if(editId){ev=ev.map(function(e){return e.id===editId?o:e});log('Edited "'+o.t+'"');msg='Changes saved.'}
else{ev.unshift(o);log('Requested "'+o.t+'"');msg='Event requested and published.'}
if(pic)imgs[o.id]=pic;else if(editId)delete imgs[o.id];
sv('gg-ev-'+me.e,ev);sv('gg-imgs-'+me.e,imgs);editId=null;location.hash='events'
}

$('nx').addEventListener('click',publish);
document.querySelectorAll('[data-i]').forEach(function(n){n.innerHTML=ic(n.dataset.i)});
window.addEventListener('hashchange',route);
route();
})();
