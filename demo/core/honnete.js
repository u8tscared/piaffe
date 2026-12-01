/* =====================================================================
   STABL · Démo honnête et adaptée au club
   - P.profiles / P.profile() : type de club de la démo (poney-club, petit centre,
     écurie de propriétaires, grand centre équipé, tout voir). Chaque type masque
     les écrans inutiles et règle les fonctions (P.feat).
   - P.feat(clé) : la fonction est-elle utile pour ce club ? (capteurs, cameras,
     reprises, pensions, poneys, compet, elevage). Le club peut changer chaque
     réponse dans Réglages (P.setFeat).
   - P.how : bouton « Comment c'est calculé » avec réglages modifiables et sources.
   - P.soon() : pastille « Bientôt » pour ce qui n'est pas encore disponible.
   Contrat d'usage pour les modules : demo/HONNETE.md
   ===================================================================== */
(function(){
var P=window.P,F=P.fmt||{esc:function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}};
var esc=F.esc||function(s){return String(s)};
P.RM=(function(){try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}})();

/* ---------- Fonctions (drapeaux) ---------- */
P.FEATS=[
 ['reprises','Cours et reprises','Planning des reprises, réservations, galops, cours en direct'],
 ['pensions','Pensions de propriétaires','Chevaux de propriétaires, pensions, demi-pensions, soins facturés'],
 ['poneys','Poneys et jeunes cavaliers','Parents, enfants, stages de vacances, anniversaires'],
 ['compet','Concours','Engagements, transport, résultats'],
 ['elevage','Élevage','Juments, saillies, poulinage'],
 ['cameras','Caméras','Vidéo des boxes et des pistes'],
 ['capteurs','Équipement connecté','Capteurs d’abreuvoir, de silo, de température, ceintures cardio']
];
/* Les fonctions qui ne marchent pas encore pour de vrai : affichées avec « Bientôt » */
P.SOON={cameras:'Les caméras se relieront à des modèles compatibles. Pas encore disponible.',capteurs:'Les capteurs et ceintures cardio se relieront à du matériel compatible. Pas encore disponible.'};

/* ---------- Types de club ---------- */
var ALL_OFF={gerant:[],employe:[],adherent:[],coach:[],pro:[]};
P.profiles=[
 {id:'simple',label:'Petit centre équestre',sub:'Reprises, quelques pensions, peu d’équipement. L’essentiel, rien de plus.',icon:'stable',
  feats:{reprises:1,pensions:1,poneys:1,compet:0,elevage:0,cameras:0,capteurs:0},
  off:{gerant:['ecurie3d','cameras','ventes','certificats','cours','coachs','competitions','boutique','tva','avis','cadeaux','sondages','rapporte','site','compta','connecteurs','assistant','aides','rapports'],
       employe:['emp-cours'],adherent:['adh-coachs','adh-concours','adh-avantages','adh-boutique'],coach:[]}},
 {id:'poney',label:'Poney-club',sub:'Enfants et parents, poneys de club, stages pendant les vacances.',icon:'helmet',
  feats:{reprises:1,pensions:0,poneys:1,compet:1,elevage:0,cameras:0,capteurs:0},
  off:{gerant:['ecurie3d','cameras','ventes','certificats','pensions','coachs','tva','rapporte','compta','connecteurs','assistant','avis'],
       employe:[],adherent:['adh-cheval','adh-pre','adh-demipension','adh-coachs'],coach:[]}},
 {id:'pension',label:'Écurie de propriétaires',sub:'Pensions, soins et installations. Pas de reprises.',icon:'owner',
  feats:{reprises:0,pensions:1,poneys:0,compet:1,elevage:0,cameras:0,capteurs:0},
  off:{gerant:['planning','cours','boutique','aides','cadeaux','ecurie3d','cameras','rapporte','assistant','tva','site','sondages','rapports'],
       employe:['emp-cours','emp-planning'],adherent:['adh-reserver','adh-progression','adh-boutique','adh-avantages'],coach:[]}},
 {id:'domaine',label:'Grand centre équipé',sub:'Plusieurs activités, une grande équipe, caméras et capteurs.',icon:'layers',
  feats:{reprises:1,pensions:1,poneys:1,compet:1,elevage:1,cameras:1,capteurs:1},off:ALL_OFF},
 {id:'tout',label:'Tout voir',sub:'Toutes les fonctions de Stabl ouvertes, pour faire le tour.',icon:'grid',
  feats:{reprises:1,pensions:1,poneys:1,compet:1,elevage:1,cameras:1,capteurs:1},off:ALL_OFF}
];
function prof(id){return P.profiles.filter(function(p){return p.id===id})[0]}
P.profile=function(){return prof(P.store.get('profil',''))||null};
P.feat=function(k){var o=P.store.get('feat:'+k,null);if(o!==null)return !!o;var p=P.profile();return p?!!p.feats[k]:true};
P.setFeat=function(k,v){P.store.set('feat:'+k,v?1:0)};
P.isSoon=function(k){return !!P.SOON[k]&&!(P.real&&P.real()&&false)};
P.applyProfile=function(id,o){o=o||{};var p=prof(id);if(!p)return;P.store.set('profil',id);
  P.FEATS.forEach(function(f){try{localStorage.removeItem('piaffe:feat:'+f[0])}catch(e){}});
  Object.keys(P.roles).forEach(function(r){P.store.set('off:'+r,(p.off[r]||[]).slice())});
  if(p.feats.elevage===0)P.prefs.set('elevage',false);else P.prefs.set('elevage',true);
  if(!o.silent){var S=P.state,m=P.mods[S.route];if(m&&(P.prefs.off(m.role).indexOf(m.id)>=0)){S.route=P.roles[S.role].home;S.params={}}
    P.renderShell();P.toast('Démo « '+p.label+' » : '+P.modsFor('gerant').length+' écrans pour le gérant',{icon:'checkc'})}};

/* ---------- « Bientôt » ---------- */
P.css(`
/* écran figé : la page entière ne glisse jamais (iPhone, Android, pavé tactile) ; seules les zones prévues défilent */
html,body{overscroll-behavior:none;height:100%}
html{overflow:hidden;-webkit-text-size-adjust:100%}
body{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.view,.sheet .sb,.aip .aib{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.view{overflow-x:hidden;min-width:0}
/* feuilles sur téléphone : boutons du bas jamais coupés ni superposés, feuille large en pleine largeur */
.app.mobile .sheet .sf .btn{min-width:auto;max-width:100%}
.app.mobile .sheet .sf .btn.pri{flex:1 1 auto}
.sheet.bottom.wide{width:auto}
/* fil d'Ariane : l'accent du É n'est plus coupé */
.top .crumb{line-height:1.3}
/* en-tête de page : le texte garde sa place, les boutons passent dessous s'il en manque */
.app:not(.mobile) .ph>:first-child{flex:1 1 340px;min-width:min(340px,100%)}
/* iPhone zoome tout seul sur un champ de moins de 16 px, et la page reste décalée : on l'évite */
@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:max(16px,1em)!important}}

.chip.soon{background:var(--surface-2);color:var(--ink-2);box-shadow:inset 0 0 0 1px var(--line-2);font-weight:650}
.chip.soon::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--warn);display:inline-block;margin-right:6px}
.soon-dim{opacity:.62;filter:saturate(.5)}
.soonb{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);font-size:13.5px;line-height:1.45}
.soonb b{display:block}
.howb{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 7px;border-radius:999px;font-size:13px;font-weight:600;color:var(--acc-deep,var(--acc));background:var(--acc-pale);box-shadow:inset 0 0 0 1px var(--acc-line,var(--line));white-space:nowrap;cursor:pointer}
.howb svg.i{width:16px;height:16px}
.howb:hover{background:color-mix(in srgb,var(--acc-pale) 70%,var(--acc) 12%)}
.how-sec{margin-top:4px}
.how-sec h4{font:700 15px var(--f-display);margin:0 0 8px}
.how-f{display:grid;gap:8px;font-size:14px;line-height:1.5}
.how-f .ln{padding:10px 12px;border-radius:var(--r-sm,10px);background:var(--surface-2)}
.how-p{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:8px 12px;align-items:center}
.how-p label{font-size:14px}.how-p small{display:block;color:var(--mut);font-size:13px}
.how-p .in{height:40px}
.how-src a{color:var(--acc);text-decoration:underline;font-size:13.5px}
.how-legal{font-size:13px;color:var(--mut);line-height:1.45}
.pfp-l{display:grid;gap:10px}
.pfp-l button{position:relative;display:flex;gap:14px;align-items:flex-start;text-align:left;padding:14px 46px 14px 14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line-2),0 1px 0 rgba(10,22,54,.03);transition:box-shadow .22s,background .22s,transform .28s cubic-bezier(.2,.8,.2,1);animation:pfpIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*55ms + 60ms)}
.pfp-l button:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--acc-line,var(--line-2)),0 10px 24px -14px rgba(10,22,54,.35)}
.pfp-l button:active{transform:translateY(0) scale(.985)}
.pfp-l button[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--acc),0 12px 28px -16px color-mix(in srgb,var(--acc) 70%,transparent);background:var(--acc-pale)}
.pfp-l button b{display:block;font-size:15.5px}.pfp-l button small{display:block;color:var(--mut);font-size:13px;line-height:1.4;margin-top:2px}
.pfp-l .ico{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:var(--surface-2);transition:background .25s,transform .35s cubic-bezier(.3,1.6,.5,1)}
.pfp-l button[aria-pressed="true"] .ico{background:var(--surface);transform:rotate(-6deg) scale(1.06)}
.pfp-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.pfp-tags i{font-style:normal;font-size:12px;font-weight:600;padding:3px 8px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);box-shadow:inset 0 0 0 1px var(--line)}
.pfp-tags i.so{color:var(--mut)}
.pfp-ck{position:absolute;right:14px;top:16px;width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--line-2);transition:background .25s,box-shadow .25s,transform .35s cubic-bezier(.3,1.6,.5,1)}
.pfp-ck svg{width:24px;height:24px;display:block}
.pfp-ck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:20;stroke-dashoffset:20;transition:stroke-dashoffset .38s .08s cubic-bezier(.6,0,.3,1)}
.pfp-l button[aria-pressed="true"] .pfp-ck{background:var(--acc);box-shadow:none;transform:scale(1.08)}
.pfp-l button[aria-pressed="true"] .pfp-ck path{stroke-dashoffset:0}
@keyframes pfpIn{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pfp-l button,.pfp-l .ico,.pfp-ck,.pfp-ck path{animation:none!important;transition:none!important}}
.dbar .pfb{max-width:260px}
.dbar .pfb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:900px){.dbar .pfb span.lbl{display:none}}
`);
P.soon=function(t){return '<span class="chip soon" title="'+esc(t||'Pas encore disponible')+'">Bientôt</span>'};
P.soonBox=function(title,txt){return '<div class="soonb">'+ICON('clock','sm')+'<span><b>'+esc(title||'Bientôt dans Stabl')+'</b>'+esc(txt||'Cette fonction n’est pas encore disponible. Elle est montrée pour que vous puissiez nous dire si elle vous serait utile.')+'</span></div>'};

/* ---------- « Comment c'est calculé » ---------- */
var HOW={};
P.how={
 def:function(key,d){HOW[key]=d;return d},
 vals:function(key){var d=HOW[key]||{},o={},s=P.prefs.get('how:'+key,{})||{};(d.params||[]).forEach(function(p){o[p.k]=s[p.k]!=null?s[p.k]:p.v});return o},
 v:function(key,k){return P.how.vals(key)[k]},
 btn:function(key,label){return '<button class="howb" data-how="'+esc(key)+'" title="Voir comment c’est calculé et changer les réglages">'+ICON('info','sm')+'<span>'+esc(label||'Comment c’est calculé')+'</span></button>'},
 open:function(key){var d=HOW[key];if(!d)return;var vals=P.how.vals(key);
  function num(v){return typeof v==='number'?String(v).replace('.',','):v}
  function body(){var st=typeof d.steps==='function'?d.steps(vals):(d.steps||[]);
   return '<div class="stack" style="--g:18px">'+(d.intro?'<p style="font-size:14.5px;line-height:1.55;margin:0">'+d.intro+'</p>':'')+
    (st.length?'<div class="how-sec"><h4>Le calcul</h4><div class="how-f">'+st.map(function(s){return '<div class="ln">'+s+'</div>'}).join('')+'</div></div>':'')+
    ((d.params||[]).length?'<div class="how-sec"><h4>Vos réglages</h4><p class="s mut" style="margin:0 0 10px">Les valeurs proposées sont celles des sources ci-dessous. Changez-les pour coller à votre club.</p><div class="how-p">'+d.params.map(function(p){
      var inp=p.opts?'<select class="in" data-hk="'+p.k+'">'+p.opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(vals[p.k])===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select>'
        :'<input class="in num" data-hk="'+p.k+'" inputmode="decimal" value="'+esc(num(vals[p.k]))+'">';
      return '<label>'+esc(p.l)+(p.unit?' <span class="mut">('+esc(p.unit)+')</span>':'')+(p.help?'<small>'+esc(p.help)+'</small>':'')+'</label>'+inp}).join('')+'</div></div>':'')+
    ((d.sources||[]).length?'<div class="how-sec how-src"><h4>Sources</h4><div class="stack" style="--g:6px">'+d.sources.map(function(s){return s[1]?'<a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>':'<span class="s">'+esc(s[0])+'</span>'}).join('')+'</div></div>':'')+
    (d.legal?'<div class="note">'+ICON('info','sm')+'<span class="how-legal">'+d.legal+'</span></div>':'')+'</div>'}
  var sh=P.sheet({title:d.title||'Comment c’est calculé',icon:'info',body:function(b){b.innerHTML=body()},
    foot:(d.params||[]).length?'<button class="btn" data-hreset>Valeurs conseillées</button><span class="grow"></span><button class="btn pri" data-hsave>Enregistrer</button>':'<span class="grow"></span><button class="btn pri" data-hclose>Fermer</button>'});
  var bd=sh.querySelector('.sb');
  function read(){Array.prototype.forEach.call(sh.querySelectorAll('[data-hk]'),function(i){var k=i.getAttribute('data-hk'),p=d.params.filter(function(x){return x.k===k})[0],v=i.value;
    if(!p.opts){v=parseFloat(String(v).replace(',','.'));if(isNaN(v))v=p.v;if(p.min!=null)v=Math.max(p.min,v);if(p.max!=null)v=Math.min(p.max,v)}vals[k]=v})}
  sh.addEventListener('change',function(e){if(e.target.closest('[data-hk]')){read();if(typeof d.steps==='function'){var y=bd.scrollTop;bd.innerHTML=body();bd.scrollTop=y}}});
  sh.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;
   if(t.hasAttribute('data-hclose'))sh.close();
   if(t.hasAttribute('data-hreset')){d.params.forEach(function(p){vals[p.k]=p.v});bd.innerHTML=body()}
   if(t.hasAttribute('data-hsave')){read();P.prefs.set('how:'+key,vals);sh.close();P.rerender();P.toast('Réglages enregistrés, le calcul est mis à jour',{icon:'checkc'})}});
  return sh}
};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-how]');if(b){e.preventDefault();e.stopPropagation();P.how.open(b.getAttribute('data-how'))}},true);

/* ---------- Choix du type de club (barre de démo) ---------- */
P.profileSheet=function(first){var cur=(P.profile()||{}).id||'';
  var sh=P.sheet({title:first?'Quel club ressemble au vôtre ?':'Type de club de la démo',icon:'stable',
   body:'<div class="stack" style="--g:14px"><p class="s" style="margin:0;line-height:1.5">'+(first?'La démo s’adapte : elle ne montre que ce qui sert à ce type de club. ':'')+'Dans Stabl, chaque club choisit ses fonctions à l’inscription, et peut tout changer ensuite dans Réglages.</p><div class="pfp-l">'+
    P.profiles.map(function(p,i){var tags=P.FEATS.filter(function(f){return p.feats[f[0]]}).map(function(f){var so=!!P.SOON[f[0]];return '<i'+(so?' class="so"':'')+'>'+esc(f[1])+(so?' · bientôt':'')+'</i>'}).join('');
      return '<button data-pf="'+p.id+'" aria-pressed="'+(p.id===cur)+'" style="--i:'+i+'"><span class="ico">'+ICON(p.icon)+'</span><span class="grow"><b>'+esc(p.label)+'</b><small>'+esc(p.sub)+'</small>'+(p.id==='tout'?'':'<span class="pfp-tags">'+tags+'</span>')+'</span><span class="pfp-ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 12.5l3.2 3.2L17 9"/></svg></span></button>'}).join('')+'</div></div>',
   foot:first?'<span class="grow"></span><button class="btn ghost" data-pfskip>Tout voir</button>':''});
  var busy=false;
  sh.addEventListener('click',function(e){var t=e.target.closest('button');if(!t||busy)return;
   if(t.hasAttribute('data-pf')){busy=true;var id=t.getAttribute('data-pf');
     [].forEach.call(sh.querySelectorAll('[data-pf]'),function(b){b.setAttribute('aria-pressed',String(b===t))});
     setTimeout(function(){sh.close();P.applyProfile(id);markBar()},P.RM?0:460)}
   if(t.hasAttribute('data-pfskip')){sh.close();P.applyProfile('tout');markBar()}});
  return sh};
function markBar(){var b=document.querySelector('.dbar [data-pfsel] span.lbl');if(b){var p=P.profile();b.textContent=p?p.label:'Type de club'}}
function addBar(){var bar=document.querySelector('.dbar .right');if(!bar||bar.querySelector('[data-pfsel]'))return;
  var p=P.profile();bar.insertAdjacentHTML('afterbegin','<button class="btn ghost sm pfb" data-pfsel title="Changer de type de club">'+ICON('stable','sm')+'<span class="lbl">'+esc(p?p.label:'Type de club')+'</span>'+ICON('down','sm')+'</button>')}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-pfsel]');if(b){e.preventDefault();e.stopPropagation();P.profileSheet(false)}},true);

/* lien direct : ?club=poney (ou #…&club=poney) choisit le type de club */
function fromUrl(){var m=/[?&#]club=([a-z]+)/.exec(location.search+location.hash);return m&&prof(m[1])?m[1]:null}
var start0=P.start;
P.start=function(){var u=fromUrl(),live=!!(window.PL&&window.PL.live);
  if(!live&&u)P.applyProfile(u,{silent:true});
  start0.apply(P,arguments);
  if(live)return;
  if(u&&/#.*club=/.test(location.hash)){try{history.replaceState(null,'',location.pathname+location.search.replace(/[?&]club=[a-z]+/,'')+'#'+P.state.route)}catch(e){}}
  addBar();
  var rs=P.renderShell;P.renderShell=function(){rs.apply(P,arguments);addBar()};
  if(!P.profile()&&!u&&!/[?&]robot/.test(location.search)&&!window.PIAFFE_ROBOT)setTimeout(function(){P.profileSheet(true)},P.RM?200:1400)};
})();
