/* =====================================================================
   STABL LIVE · Notifications sur le téléphone et rappels (« Rentrer Caramel au box · 16 h 30 »)
   Web Push standard (clés VAPID, serveur src/push), gratuit, sans service extérieur payant.

   PL.push.supported()          true si cet appareil peut recevoir des notifications maintenant
   PL.push.needsInstall()       true sur iPhone/iPad tant que Stabl n'est pas sur l'écran d'accueil (iOS 16.4+)
   PL.push.status()             Promise<{supported, needsInstall, permission, subscribed, server}>
   PL.push.enable()             À APPELER DANS UN TOUCHER (bouton) : demande l'autorisation, abonne l'appareil
                                → Promise<{ok, reason?}> (reason : install | unsupported | denied | server | error)
   PL.push.disable()            cet appareil ne reçoit plus rien
   PL.push.test()               envoie tout de suite une notification d'essai sur mes appareils
   PL.push.remind({title, body?, at, user?, url?, source?})   programme un rappel (voir `when` plus bas)
   PL.push.cancel(idOuSource)   annule un rappel (rmd_…) ou tous les rappels en attente d'une fiche (t12…)
   PL.push.list({user?, status?, source?})                    rappels (gérant : tout le club)
   PL.push.sheet()              fenêtre toute prête « Notifications sur ce téléphone » (activer, essayer, couper)
   ===================================================================== */
(function(){
var PL=window.PL,P=window.P,esc=P.fmt.esc;
var N=PL.push={};
var toast=function(m,o){try{P.toast(m,Object.assign({real:true,ms:4600},o||{}))}catch(e){}};

function hasApis(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
var ios=function(){return PL.pwa&&PL.pwa.ios?PL.pwa.ios():/iPad|iPhone|iPod/.test(navigator.userAgent||'')};
var standalone=function(){return PL.pwa&&PL.pwa.standalone?PL.pwa.standalone():false};
N.needsInstall=function(){return ios()&&!standalone()};
N.supported=function(){return hasApis()&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))};
N.permission=function(){try{return 'Notification' in window?Notification.permission:'unsupported'}catch(e){return 'unsupported'}};

function keyBytes(b64){var s=String(b64).replace(/-/g,'+').replace(/_/g,'/');s+='==='.slice((s.length+3)%4);var r=atob(s),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
function sameKey(buf,b64){if(!buf)return false;var a=new Uint8Array(buf),b=keyBytes(b64);if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
/* le service worker est enregistré par 17-pwa ; on l'attend au plus 8 s */
function reg(){if(!('serviceWorker' in navigator))return Promise.reject(new Error('sw'));
  return Promise.race([navigator.serviceWorker.ready,new Promise(function(_,no){setTimeout(function(){no(new Error('sw-timeout'))},8000)})])}
var keyP=null;
function serverKey(){if(!keyP)keyP=PL.get('/api/push/key').catch(function(e){keyP=null;throw e});return keyP}
function current(){return reg().then(function(r){return r.pushManager.getSubscription()}).catch(function(){return null})}

N.status=function(){var base={supported:N.supported(),needsInstall:N.needsInstall(),permission:N.permission(),subscribed:false,server:null};
  if(!base.supported)return Promise.resolve(base);
  return Promise.all([current(),serverKey().catch(function(){return null})]).then(function(x){base.subscribed=!!x[0]&&base.permission==='granted';base.server=x[1]?!!x[1].enabled:null;return base})};

function save(sub){var j=sub.toJSON?sub.toJSON():sub;return PL.post('/api/push/subscriptions',{endpoint:j.endpoint,keys:j.keys,ua:navigator.userAgent})}

N.enable=function(){
  if(N.needsInstall()){toast('Sur iPhone et iPad, les notifications marchent quand Stabl est sur l’écran d’accueil (iOS 16.4 ou plus récent). Ajoutez-le, puis ouvrez Stabl depuis son icône.',{icon:'info',ms:7000});
    try{PL.pwa.invite(true)}catch(e){}return Promise.resolve({ok:false,reason:'install'})}
  if(!N.supported()){toast('Ce navigateur ne sait pas recevoir de notifications. Essayez Chrome, Edge, Firefox ou Safari à jour.',{icon:'info'});return Promise.resolve({ok:false,reason:'unsupported'})}
  if(N.permission()==='denied'){toast('Les notifications sont bloquées pour Stabl. Autorisez-les dans les réglages du téléphone (Notifications › Stabl), puis réessayez.',{icon:'alert',ms:7000});return Promise.resolve({ok:false,reason:'denied'})}
  /* la demande d'autorisation part tout de suite, pendant le toucher (Safari l'exige) */
  var ask;try{ask=Notification.requestPermission()}catch(e){ask=null}
  if(!ask||typeof ask.then!=='function')ask=new Promise(function(ok){try{Notification.requestPermission(ok)}catch(e){ok(N.permission())}});
  return ask.then(function(p){
    if(p!=='granted'){toast(p==='denied'?'Notifications refusées. Vous pourrez les autoriser plus tard dans les réglages du téléphone.':'Pas de souci : vous pourrez les activer plus tard.',{icon:'info'});return {ok:false,reason:'denied'}}
    return serverKey().then(function(k){
      if(!k||!k.enabled){toast('Les notifications arrivent très bientôt sur votre espace Stabl.',{icon:'info'});return {ok:false,reason:'server'}}
      return reg().then(function(r){return r.pushManager.getSubscription().then(function(old){
        if(old&&old.options&&!sameKey(old.options.applicationServerKey,k.key))return old.unsubscribe().then(function(){return null});return old})
        .then(function(old){return old||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(k.key)})})})
      .then(save).then(function(){try{localStorage.setItem('stabl:push','on')}catch(e){}
        toast('Notifications activées sur cet appareil.',{icon:'check'});return {ok:true}});
    });
  }).catch(function(e){if(e&&e.status){toast(PL.msg(e),{icon:'alert'})}else toast('Impossible d’activer les notifications sur cet appareil. Réessayez dans un instant.',{icon:'alert'});return {ok:false,reason:'error'}})};

N.disable=function(){return current().then(function(s){if(!s)return {ok:true};var ep=s.endpoint;
  return s.unsubscribe().catch(function(){}).then(function(){return PL.api('DELETE','/api/push/subscriptions',{endpoint:ep}).catch(function(){})})})
  .then(function(){try{localStorage.setItem('stabl:push','off')}catch(e){}toast('Cet appareil ne recevra plus de notifications.',{icon:'check'});return {ok:true}})};

N.test=function(){return PL.post('/api/push/test').then(function(r){toast(r.sent?'Notification d’essai envoyée : elle arrive dans quelques secondes.':'Aucun appareil n’a accepté la notification d’essai.',{icon:r.sent?'check':'alert'});return r},function(e){toast(PL.msg(e),{icon:'alert'});throw e})};

/* ---------- Rappels ----------
   at : Date, nombre (ms), ISO avec fuseau, « 16:30 » (aujourd'hui, heure de l'appareil), ou {day:'2026-12-01', time:'16:30'} */
function when(at){
  if(at instanceof Date)return at;
  if(typeof at==='number')return new Date(at);
  if(at&&typeof at==='object'&&at.time){var dd=(at.day||PL.isoDay()).split('-').map(Number),tt=String(at.time).split(/[:h]/).map(Number);return new Date(dd[0],dd[1]-1,dd[2],tt[0]||0,tt[1]||0,0,0)}
  var s=String(at||'').trim(),m=/^(\d{1,2})\s*[:h]\s*(\d{2})?$/.exec(s);
  if(m){var d=new Date();d.setHours(+m[1],+(m[2]||0),0,0);return d}
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s))return new Date(s); // heure locale de l'appareil
  return new Date(s)}
N.when=when;
N.remind=function(o){o=o||{};var d=when(o.at);
  if(isNaN(d.getTime()))return Promise.reject(PL.err(400,'invalid_field','Heure du rappel illisible.'));
  var b={title:String(o.title||'').slice(0,120),at:d.toISOString()};
  if(o.body)b.body=String(o.body).slice(0,300);if(o.user)b.user=o.user;if(o.url)b.url=o.url;if(o.source)b.source=String(o.source);
  return PL.post('/api/reminders',b).then(function(r){return r.reminder})};
N.cancel=function(x){if(!x)return Promise.resolve({ok:true});
  return /^rmd_/.test(x)?PL.del('/api/reminders/'+encodeURIComponent(x)):PL.del('/api/reminders?source='+encodeURIComponent(x))};
N.list=function(o){o=o||{};var q=[];['user','status','source'].forEach(function(k){if(o[k])q.push(k+'='+encodeURIComponent(o[k]))});
  return PL.get('/api/reminders'+(q.length?'?'+q.join('&'):'')).then(function(r){return r.reminders||[]})};
/* « 16 h 30 » */
N.hm=function(d){d=when(d);return d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0')};

/* ---------- Fenêtre « Notifications sur ce téléphone » ---------- */
var BELL='<span class="lv-push-bell" aria-hidden="true">'+ICON('bell')+'</span>';
N.sheet=function(){var sh=P.sheet({title:'Notifications sur ce téléphone',icon:'bell',body:function(el){paint(el)}});return sh;
  function paint(el){el.innerHTML='<div class="lv-push-load">'+BELL+'</div>';
    N.status().then(function(s){var on=s.subscribed,html='<div class="lv-push">'+BELL+'<div class="lv-push-txt">';
      if(s.needsInstall)html+='<b>Ajoutez d’abord Stabl à l’écran d’accueil</b><p>Sur iPhone et iPad (iOS 16.4 ou plus récent), les rappels arrivent quand Stabl est ouvert depuis son icône.</p></div></div><button class="btn pri lv-push-go" data-pi>'+ICON('download','sm')+'Comment faire</button>';
      else if(!s.supported)html+='<b>Ce navigateur ne reçoit pas de notifications</b><p>Ouvrez Stabl avec Chrome, Edge, Firefox ou Safari à jour.</p></div></div>';
      else if(s.server===false)html+='<b>Bientôt disponible</b><p>Les rappels sur téléphone arrivent très bientôt sur votre espace.</p></div></div>';
      else if(on)html+='<b>Activées sur cet appareil</b><p>Vous recevrez ici vos rappels : soins, chevaux à rentrer, tâches de la journée.</p></div></div>'+
        '<div class="lv-push-row"><button class="btn" data-pt>'+ICON('bell','sm')+'Envoyer un essai</button><button class="btn ghost" data-po>Couper sur cet appareil</button></div>';
      else if(s.permission==='denied')html+='<b>Bloquées pour Stabl</b><p>Autorisez-les dans les réglages du téléphone (Notifications › Stabl), puis revenez ici.</p></div></div>';
      else html+='<b>Recevez vos rappels ici</b><p>« Rentrer Caramel au box · 16 h 30 » s’affiche sur ce téléphone, même quand Stabl est fermé. Le téléphone va vous demander l’autorisation.</p></div></div>'+
        '<button class="btn pri lv-push-go" data-pe>'+ICON('bell','sm')+'Activer les notifications</button>';
      el.innerHTML=html+'<p class="lv-push-note">À faire une fois sur chaque appareil.</p>';
      var q=function(s){return el.querySelector(s)};
      if(q('[data-pi]'))q('[data-pi]').onclick=function(){sh.close();try{PL.pwa.invite(true)}catch(e){}};
      if(q('[data-pe]'))q('[data-pe]').onclick=function(){var b=this;b.disabled=true;N.enable().then(function(r){if(r.ok){paint(el);N.test().catch(function(){})}else b.disabled=false})};
      if(q('[data-pt]'))q('[data-pt]').onclick=function(){var b=this;b.disabled=true;N.test().catch(function(){}).then(function(){setTimeout(function(){b.disabled=false},4000)})};
      if(q('[data-po]'))q('[data-po]').onclick=function(){N.disable().then(function(){paint(el)})};
    })}};

/* ---------- Au toucher d'une notification : ouvrir le bon écran ---------- */
function openUrl(u){try{var x=new URL(u,location.origin);if(x.origin!==location.origin)return;var h=(x.hash||'').slice(1);
  if(h&&P.mods&&P.mods[h]&&PL.ready){P.go(h);return}
  if(x.pathname===location.pathname){if(h)location.hash=h;return}
  location.href=x.href}catch(e){}}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',function(e){var d=e.data||{};if(d.type==='stabl-open'&&d.url)openUrl(d.url)});

/* ---------- À l'ouverture : l'abonnement de cet appareil est redonné au serveur (changement de compte, nettoyage) ---------- */
function resync(){if(!PL.user||!N.supported()||N.permission()!=='granted')return;
  try{if(sessionStorage.getItem('stabl:push-sync'))return;sessionStorage.setItem('stabl:push-sync','1')}catch(e){}
  current().then(function(s){if(s)return save(s)}).catch(function(){})}
window.addEventListener('load',function(){setTimeout(resync,6000)});
})();
