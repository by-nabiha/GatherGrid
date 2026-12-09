(function(){
var $=function(i){return document.getElementById(i)},V=['home','login','signup'];
function ic(n){var P={home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',list:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2 .7 3.5 2.4 3.5 5.6"/>',ticket:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',chart:'<path d="M5 20V11M12 20V4M19 20v-6"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>'};
return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>'}
var A=['dashboard','create','events','history'];
function route(){var h=location.hash.slice(1),v;
if(A.indexOf(h)>-1){if(!me){location.hash='login';return}v='app'}else v=(h==='login'||h==='signup')?h:'home';
document.body.className=v==='app'?'inapp':v;
['home','login','signup','app'].forEach(function(n){$('v-'+n).hidden=n!==v});
if(v==='login'&&flash){$('lok').hidden=false;$('lok').textContent=flash;flash=''}
if(v==='app'){openPane(h)}
else if(v!=='home'){var t=$('v-'+v).querySelector('h1');window.scrollTo(0,0);t&&t.focus({preventScroll:true})}
else if(h&&h!=='home'&&$(h)){$(h).scrollIntoView()}else{window.scrollTo(0,0)}
document.title=({home:'GatherGrid – Event management & registration',login:'Log in – GatherGrid',signup:'Sign up – GatherGrid',app:'Dashboard – GatherGrid'})[v]}
var tt=$('tt'),root=document.documentElement;
function setT(t,save){root.setAttribute('data-theme',t);tt.innerHTML=ic(t==='dark'?'sun':'moon');tt.setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');if(save){try{localStorage.setItem('gg-theme',t)}catch(e){}}}
var st='light';try{st=localStorage.getItem('gg-theme')||'light'}catch(e){}
setT(st==='dark'?'dark':'light',false);
tt.addEventListener('click',function(){setT(root.getAttribute('data-theme')==='dark'?'light':'dark',true)});
document.querySelectorAll('.show').forEach(function(b){b.addEventListener('click',function(){var i=$(b.dataset.for),t=i.type==='password';i.type=t?'text':'password';b.textContent=t?'Hide':'Show';b.setAttribute('aria-label',(t?'Hide':'Show')+' password')})});
function err(id,inp,m){$(id).textContent=m||'';if(inp)inp.setAttribute('aria-invalid',m?'true':'false');return !m}
var em=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
$('forgot').addEventListener('click',function(e){e.preventDefault();$('lok').hidden=false;$('lok').textContent='Password reset will be available in the full version.'});
$('fl').addEventListener('submit',function(e){e.preventDefault();
var a=err('le-e',$('le'),em.test($('le').value)?'':'Enter a valid email, like you@example.com.'),b=err('lp-e',$('lp'),$('lp').value?'':'Enter your password.');
if(a&&b){doLogin()}else{$('lok').hidden=true;(a?$('lp'):$('le')).focus()}});
$('fs').addEventListener('submit',function(e){e.preventDefault();var p=$('sp').value;
var r=[err('sn-e',$('sn'),$('sn').value.trim()?'':'Enter your full name.'),err('se-e',$('se'),em.test($('se').value)?'':'Enter a valid email, like you@example.com.'),err('sp-e',$('sp'),(p.length>=8&&/\d/.test(p))?'':'Use at least 8 characters, including a number.'),err('st-e',null,$('st').checked?'':'Please agree to continue.')];
$('sp-e').style.minHeight=r[2]?'0':'18px';
if(r.every(Boolean)){doSignup()}else{$('sok').hidden=true;var f=document.querySelector('#fs [aria-invalid="true"]');if(f)f.focus()}});
var users=ld('gg-users',[]),me=null,ev=[],hi=[],imgs={},editId=null,editFlag=false,step=1,flash='',pend=null,msg='',pic='';
function ld(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function loadEv(){ev=ld('gg-ev-'+me.e,[]);hi=ld('gg-hi-'+me.e,[])}
try{var sid=sessionStorage.getItem('gg-me');me=users.filter(function(x){return x.e===sid})[0]||null}catch(e){}
if(me)loadEv();
function log(m){hi.unshift({t:new Date().toLocaleString(),m:m});hi=hi.slice(0,50);sv('gg-hi-'+me.e,hi)}
function esc(x){return String(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function today(){return new Date().toISOString().slice(0,10)}
function doSignup(){var e=$('se').value.trim().toLowerCase();
if(users.some(function(u){return u.e===e})){err('se-e',$('se'),'An account with this email already exists. Please log in.');return}
users.push({n:$('sn').value.trim(),e:e,p:$('sp').value});sv('gg-users',users);
$('le').value=e;$('lp').value='';$('fs').reset();flash='Account created! Log in to open your dashboard.';location.hash='login'}
function doLogin(){var e=$('le').value.trim().toLowerCase(),p=$('lp').value,u=users.filter(function(x){return x.e===e&&x.p===p})[0];
if(!u){err('lp-e',$('lp'),'Email or password is incorrect. New here? Create an account first.');return}
me=u;try{sessionStorage.setItem('gg-me',u.e)}catch(x){}loadEv();$('lp').value='';location.hash='dashboard'}
$('out').addEventListener('click',function(){me=null;try{sessionStorage.removeItem('gg-me')}catch(e){}});
var cal={y:new Date().getFullYear(),m:new Date().getMonth(),sel:''};
function calHtml(){var f=new Date(cal.y,cal.m,1),n=new Date(cal.y,cal.m+1,0).getDate(),cnt={},pre=cal.y+'-'+('0'+(cal.m+1)).slice(-2)+'-';
ev.forEach(function(e){if(e.d.slice(0,8)===pre){var q=cnt[+e.d.slice(8)]=cnt[+e.d.slice(8)]||{r:0,t:0};if(e.k==='Tickets')q.t++;else q.r++}});
var h='<div class="card cal"><div class="ch2"><b>Event Calendar</b><a href="#events">See events</a></div><div class="cn"><button type="button" class="cb" data-cal="-1" aria-label="Previous month">‹</button><span>'+f.toLocaleString(undefined,{month:'long'})+' <strong>'+cal.y+'</strong></span><button type="button" class="cb" data-cal="1" aria-label="Next month">›</button></div><div class="cg">'+['S','M','T','W','T','F','S'].map(function(d){return '<span class="wd" aria-hidden="true">'+d+'</span>'}).join('');
for(var i=0;i<f.getDay();i++)h+='<span></span>';
for(var d=1;d<=n;d++){var q=cnt[d],k=q?q.r+q.t:0,c=q?(q.r&&q.t?'cb3':q.t?'cb2':'cb1'):'',key=pre+('0'+d).slice(-2),t=key===today()?' td':'';
h+=k?'<button type="button" class="dy '+c+t+(cal.sel===key?' sel':'')+'" data-day="'+key+'" aria-label="'+d+', '+k+(k>1?' events':' event')+'">'+d+'</button>':'<span class="dy'+t+'">'+d+'</span>'}
h+='</div>';
if(cal.sel){var l=ev.filter(function(e){return e.d===cal.sel});h+='<div class="dl" role="status">'+l.map(function(e){return '<p><b>'+esc(e.t)+'</b> · '+e.tm+' · '+esc(e.v)+'</p>'}).join('')+'</div>'}
return h+'<div class="lg"><i class="cb1"></i><span>Registration</span><i class="cb2"></i><span>Tickets</span><i class="cb3"></i><span>Both</span></div></div>'}
var EM='<div class="card empty"><p>No events yet. Create your first event in a few simple steps.</p><a class="btn btn-p" href="#create">Create event</a></div>';
function evCard(e,act){return '<article class="card ev">'+(imgs[e.id]?'<img src="'+imgs[e.id]+'" alt="">':'')+'<span class="chip" style="background:'+(e.k==='Tickets'?'var(--purple)':'var(--green)')+'">'+e.k+'</span><h3>'+esc(e.t)+'</h3><p>'+e.d+' · '+e.tm+'<br>'+esc(e.v)+' · '+e.c+' seats'+(e.k==='Tickets'?' · $'+e.pr:'')+'</p>'+(act?'<div class="act"><button class="btn btn-o sm" data-ed="'+e.id+'">Edit</button><button class="btn btn-o sm" data-del="'+e.id+'">'+(pend===e.id?'Confirm delete':'Delete')+'</button></div>':'')+'</article>'}
function rDash(){var up=ev.filter(function(e){return e.d>=today()}).length,cap=ev.reduce(function(a,e){return a+e.c},0),tk=ev.filter(function(e){return e.k==='Tickets'}).length;
$('p-dashboard').innerHTML='<div class="wb"><div><h1 tabindex="-1">Welcome, '+esc(me.n.split(' ')[0])+'</h1><p>Here is an overview of your events.</p></div><a class="btn btn-p" href="#create">+ Create event</a></div><div class="stats">'+[['Published events',ev.length,'var(--green)','list'],['Upcoming',up,'var(--yellow)','calendar'],['Total seats',cap,'var(--purple)','users'],['Ticketed events',tk,'var(--peach)','ticket']].map(function(x){return '<div class="card st"><div class="si" style="background:color-mix(in srgb,'+x[2]+' 35%,var(--card))" aria-hidden="true">'+ic(x[3])+'</div><b>'+x[1]+'</b><span>'+x[0]+'</span></div>'}).join('')+'</div><div class="dg">'+calHtml()+'<div><h2 style="margin-top:0">Recent events</h2>'+(ev.length?'<div class="evs one">'+ev.slice(0,4).map(function(e){return evCard(e)}).join('')+'</div>':EM)+'</div></div>'}
function rEv(){$('p-events').innerHTML='<h1 tabindex="-1">Published events</h1><p>Edit or delete your events.</p>'+(msg?'<div class="ok" role="status">'+esc(msg)+'</div>':'')+'<div style="margin-top:18px">'+(ev.length?'<div class="evs">'+ev.map(function(e){return evCard(e,1)}).join('')+'</div>':EM)+'</div>';msg=''}
function rHi(){$('p-history').innerHTML='<h1 tabindex="-1">History</h1><p>Your recent activity.</p>'+(hi.length?'<ul class="hist">'+hi.map(function(x){return '<li>'+esc(x.m)+'<small>'+esc(x.t)+'</small></li>'}).join('')+'</ul>':'<div class="card empty" style="margin-top:18px"><p style="margin:0">No activity yet.</p></div>')}
function openPane(h){A.forEach(function(n){$('p-'+n).hidden=n!==h});
document.querySelectorAll('.side a').forEach(function(a){if(a.getAttribute('href')==='#'+h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
if(h==='create'){if(editFlag)fillForm();else{editId=null;resetForm()}editFlag=false}
if(h==='dashboard')rDash();if(h==='events'){pend=null;rEv()}if(h==='history')rHi();
window.scrollTo(0,0);var t=$('p-'+h).querySelector('h1');t&&t.focus({preventScroll:true})}
$('v-app').addEventListener('click',function(e){var c=e.target.closest('[data-cal]');
if(c){var dv=+c.dataset.cal;cal.m+=dv;if(cal.m<0){cal.m=11;cal.y--}if(cal.m>11){cal.m=0;cal.y++}cal.sel='';rDash();var nb=document.querySelector('[data-cal="'+dv+'"]');nb&&nb.focus();return}
var dd=e.target.closest('[data-day]');if(dd){cal.sel=cal.sel===dd.dataset.day?'':dd.dataset.day;rDash();var nd=document.querySelector('[data-day="'+dd.dataset.day+'"]');nd&&nd.focus();return}
var b=e.target.closest('[data-ed],[data-del]');if(!b)return;
if(b.dataset.ed){editId=+b.dataset.ed;editFlag=true;location.hash='create'}
else{var id=+b.dataset.del;if(pend===id){var o=ev.filter(function(x){return x.id===id})[0];ev=ev.filter(function(x){return x.id!==id});log('Deleted "'+o.t+'"');sv('gg-ev-'+me.e,ev);pend=null;msg='Event deleted.'}else pend=id;rEv()}});
function kind(){return document.querySelector('input[name=k]:checked').value}
function show(n){step=n;[1,2,3,4].forEach(function(i){document.querySelector('.sp[data-s="'+i+'"]').hidden=i!==n});
var l=$('stp').children;for(var i=0;i<4;i++){l[i].className=i+1<n?'done':i+1===n?'cur':'';if(i+1===n)l[i].setAttribute('aria-current','step');else l[i].removeAttribute('aria-current')}
$('bk').style.visibility=n>1?'visible':'hidden';$('nx').textContent=n===4?(editId?'Save changes':'Publish event'):'Next';$('we').textContent='';if(n===4)review()}
function val(){var m='';
if(step===1){if(!$('ct').value.trim())m='Enter an event title.';else if(!$('cd').value.trim())m='Add a short description.'}
else if(step===2){if(!$('cv').value.trim())m='Choose or type a venue.';else if(!$('cdt').value)m='Pick a date.';else if(!$('ctm').value)m='Pick a time.'}
else if(step===3){if(!(+$('cc').value>=1))m='Enter a capacity of at least 1.';else if(kind()==='Tickets'&&!(+$('cpr').value>=1))m='Enter a ticket price.'}
$('we').textContent=m;return !m}
function review(){var r=[['Title',$('ct').value.trim()],['Description',$('cd').value.trim()],['Venue',$('cv').value.trim()],['Date &amp; time',$('cdt').value+' at '+$('ctm').value],['Capacity',$('cc').value+' seats'],['Access',kind()==='Tickets'?'Tickets · $'+$('cpr').value:'Free registration']];
$('rv').innerHTML='<dl class="rv">'+r.map(function(x){return '<dt>'+x[0]+'</dt><dd>'+(x[0]==='Date &amp; time'?x[1]:esc(x[1]))+'</dd>'}).join('')+'</dl>'}
function resetForm(){['ct','cd','cv','cdt','ctm','cc','cpr','cp'].forEach(function(i){$(i).value=''});document.querySelector('input[name=k]').checked=true;$('prw').hidden=true;pic='';$('ch').textContent='Create event';show(1)}
function fillForm(){var e=ev.filter(function(x){return x.id===editId})[0];if(!e){resetForm();return}
$('ct').value=e.t;$('cd').value=e.desc;$('cv').value=e.v;$('cdt').value=e.d;$('ctm').value=e.tm;$('cc').value=e.c;$('cpr').value=e.pr||'';
document.querySelector('input[name=k][value="'+e.k+'"]').checked=true;$('prw').hidden=e.k!=='Tickets';pic='';$('cp').value='';$('ch').textContent='Edit event';show(1)}
function publish(){var o={id:editId||Date.now(),t:$('ct').value.trim(),desc:$('cd').value.trim(),v:$('cv').value.trim(),d:$('cdt').value,tm:$('ctm').value,c:+$('cc').value,k:kind(),pr:kind()==='Tickets'?+$('cpr').value:0};
if(editId){ev=ev.map(function(e){return e.id===editId?o:e});log('Edited "'+o.t+'"');msg='Changes saved.'}else{ev.unshift(o);log('Published "'+o.t+'"');msg='Event published.'}
if(pic)imgs[o.id]=pic;sv('gg-ev-'+me.e,ev);editId=null;location.hash='events'}
$('nx').addEventListener('click',function(){if(step<4){if(val())show(step+1)}else publish()});
$('bk').addEventListener('click',function(){show(step-1)});
document.querySelectorAll('input[name=k]').forEach(function(r){r.addEventListener('change',function(){$('prw').hidden=kind()!=='Tickets'})});
$('cp').addEventListener('change',function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){pic=r.result};r.readAsDataURL(f)});
$('cdt').min=today();
document.querySelectorAll('[data-i]').forEach(function(n){n.innerHTML=ic(n.dataset.i)});
window.addEventListener('hashchange',route);route();
})();
