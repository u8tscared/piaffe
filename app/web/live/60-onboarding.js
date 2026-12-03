/* =====================================================================
   STABL LIVE · Onboarding de l'écurie (v2, 28/11/2026)
   Une question par écran, regroupées pour aller vite (7 à 9 écrans au lieu de 14), avec à droite
   un aperçu en direct de l'espace Stabl qui se construit à chaque réponse (ordinateur large).
   Les réponses sont gardées localement, puis enregistrées sur le serveur dès que le club existe
   (PUT /api/onboarding). À la fin, POST /api/onboarding/complete configure le club.
   Clés des réponses inchangées (kind, name, siret, address, horses, boxes, members, staff, disciplines,
   arenas_indoor, arenas_outdoor, paddocks, round_pen, activities, migration, accountant, accountant_email,
   accountant_einvoice, online_payments, pay_methods, vat_regime) : le serveur n'a pas changé.
   ===================================================================== */
/* ===== Choix des écrans d'un club (P.setup) =====
   Même code dans demo/modules/95-plateforme.js (Arrivée d'un nouveau club) et dans
   app/web/live/60-onboarding.js (création réelle d'un club, avant le chargement des modules).
   Le premier chargé l'emporte. Catalogue statique : il marche même sans les modules. */
(function(){
if(window.P&&P.setup)return;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
/* [id, titre, icône, groupe du menu, description, 1 = toujours actif, 1 = pas encore disponible, vue] */
var S=[
 ['cockpit','Aujourd’hui','today','Pilotage','Le résumé du matin et les actions prêtes',1],
 ['rapports','Rapports','report','Pilotage','Chiffre d’affaires, remplissage des reprises, tendances'],
 ['rapporte','Gains du mois','gains','Pilotage','Le temps et l’argent gagnés, avec le calcul détaillé'],
 ['meteo','Météo','sun','Pilotage','La météo du club et ce qu’elle change pour la journée'],
 ['assistant','Stabl AI','assistant','Plateforme','Questions sur vos données, réponses avec leurs sources'],
 ['chevaux','Chevaux','horse','Écurie','Fiches, propriétaires, SIRE et puce, charge de travail',1],
 ['ecurie3d','Plan de l’écurie','cube','Écurie','Les boxes et les chevaux sur un plan'],
 ['cameras','Caméras et capteurs','camera','Écurie','Vidéo des boxes, abreuvoirs, sondes',0,1],
 ['soins','Soins','care','Écurie','Vaccins, vermifuges, maréchal, registre de soins'],
 ['pres','Prés et paddocks','paddock','Écurie','Qui est dans quel pré, rotation et repos des parcelles'],
 ['alimentation','Alimentation','feed','Écurie','Rations et stocks de foin, de paille et d’aliments'],
 ['entretien','Entretien et stocks','upkeep','Écurie','Tâches, matériel, installations'],
 ['praticiens','Véto et maréchal','care','Écurie','Vétérinaires, maréchaux, dentistes et leurs visites'],
 ['ventes','Vente de chevaux','tag','Écurie','Chevaux à vendre, annonces et acheteurs'],
 ['certificats','Certificats d’engagement','doc','Écurie','Documents des chevaux engagés en concours'],
 ['elevage','Élevage','heart','Écurie','Juments, saillies, poulinage : onglet Reproduction des fiches'],
 ['planning','Planning','planning','Club','Reprises, stages, réservations en ligne'],
 ['cours','Cours en direct','live','Club','L’appel et le suivi de la reprise en cours'],
 ['adherents','Adhérents','members','Club','Familles, forfaits, licences FFE et galops',1],
 ['pensions','Pensions','owner','Club','Pensions, demi-pensions, soins facturés aux propriétaires'],
 ['coachs','Coachs','coach','Club','Coachs extérieurs réservables par les cavaliers'],
 ['competitions','Compétitions','compet','Club','Engagements, transport, résultats'],
 ['boutique','Boutique et stages','shop','Club','Stages de vacances, anniversaires, vente au club'],
 ['communication','Communication','chat','Club','Messages et e-mails aux familles'],
 ['facturation','Facturation','invoice','Finances','Factures, paiements en ligne, relances',1],
 ['aides','Aides','percent','Finances','Pass’Sport, ANCV, CAF, CSE déduits des factures'],
 ['compta','Comptabilité','accounting','Finances','Exports pour le comptable, TVA, trésorerie'],
 ['contrats','Contrats','contract','Finances','Contrats signés en ligne, avec date et empreinte'],
 ['tva','TVA claire','accounting','Finances','Le bon taux pour chaque prestation, expliqué'],
 ['equipe','Équipe','team','Équipe','Plannings, pointages, congés'],
 ['site','Site du club','globe','Croissance','Page du club, horaires, demandes d’inscription'],
 ['avis','Avis Google','star','Croissance','Demander un avis aux familles contentes'],
 ['cadeaux','Cadeaux','gift','Croissance','Cartes cadeaux et parrainage'],
 ['sondages','Satisfaction','checkc','Croissance','Avis après un stage, note par moniteur'],
 ['connecteurs','Connecteurs','plug','Plateforme','Claude, ChatGPT, Stripe, agendas, comptable'],
 ['import','Import et arrivée','import','Plateforme','Reprise de vos données'],
 ['reglages','Réglages','settings','Plateforme','Tout se change ici, à tout moment',1],
 ['emp-jour','Aujourd’hui','today','Ma journée','Ce que je dois faire maintenant',1,0,'employe'],
 ['emp-tournee','Tournée des boxes','stable','Ma journée','La tournée des boxes, dans l’ordre',0,0,'employe'],
 ['emp-planning','Mon planning','planning','Ma journée','Mes reprises et mes horaires',0,0,'employe'],
 ['emp-cours','Cours en direct','live','Ma journée','L’appel de la reprise depuis le téléphone',0,0,'employe'],
 ['emp-chevaux','Chevaux','horse','Écurie','Les fiches, en lecture rapide',0,0,'employe'],
 ['emp-soins','Soins du jour','care','Écurie','Soins à faire et à noter',0,0,'employe'],
 ['emp-pres','Sorties au pré','paddock','Écurie','Qui sort, où et jusqu’à quand',0,0,'employe'],
 ['emp-signaler','Signaler','alert','Écurie','Un problème, avec photo',0,0,'employe'],
 ['emp-pointage','Pointage','clockin','Moi','Arrivée, départ, pauses',0,0,'employe'],
 ['emp-messages','Messages','chat','Moi','L’équipe et les familles',0,0,'employe'],
 ['emp-conges','Congés et documents','holiday','Moi','Demandes de congés, fiches de paie déposées',0,0,'employe'],
 ['adh-accueil','Accueil','today','Moi','Mes prochaines reprises',1,0,'adherent'],
 ['adh-reserver','Réserver','calendar_add','Équitation','Reprises, stages, rattrapages',0,0,'adherent'],
 ['adh-coachs','Coachs','coach','Équitation','Réserver un coach',0,0,'adherent'],
 ['adh-concours','Concours','trophy','Équitation','Engagements et covoiturage',0,0,'adherent'],
 ['adh-progression','Progression','trend','Équitation','Galops et objectifs',0,0,'adherent'],
 ['adh-cheval','Mon cheval','horse','Cheval','Soins et journal du cheval, pour les propriétaires',0,0,'adherent'],
 ['adh-demipension','Demi-pension','swap','Cheval','Offres et planning partagé',0,0,'adherent'],
 ['adh-pre','Au pré','paddock','Cheval','Où est mon cheval aujourd’hui',0,0,'adherent'],
 ['adh-paiements','Paiements','wallet','Compte','Factures et moyens de paiement',0,0,'adherent'],
 ['adh-contrats','Contrats','contract','Compte','Documents à signer',0,0,'adherent'],
 ['adh-messages','Messages','chat','Compte','Le club et mon moniteur',0,0,'adherent'],
 ['adh-boutique','Boutique','shop','Compte','Stages et articles du club',0,0,'adherent'],
 ['adh-avantages','Avantages','gift','Compte','Parrainage et cartes cadeaux',0,0,'adherent'],
 ['adh-profil','Profil','user','Compte','Mes informations',0,0,'adherent'],
 ['coach-agenda','Agenda','planning','Coaching','Mes cours et réservations',1,0,'coach'],
 ['coach-eleves','Élèves','members','Coaching','Suivi et notes de séance',0,0,'coach'],
 ['coach-dispo','Disponibilités','calendar_add','Coaching','Mes créneaux réservables',0,0,'coach'],
 ['coach-concours','Concours','compet','Coaching','Mes élèves engagés',0,0,'coach'],
 ['coach-revenus','Revenus','wallet','Compte','Encaissements et factures',0,0,'coach'],
 ['coach-profil','Profil','user','Compte','Ma page publique',0,0,'coach']];
var BY={};S.forEach(function(s){BY[s[0]]=s});
function roleOf(id){return BY[id][7]||'gerant'}
/* ce qui n'existe pas encore : le club peut demander à être prévenu */
var SOON=[['sms','SMS et WhatsApp','chat','Rappels et urgences par SMS. Aujourd’hui : notification sur le téléphone et e-mail.'],
 ['ffe','Liaison directe avec la FFE','flag','Licences et galops envoyés à la FFE. Demande d’agrément en préparation. Aujourd’hui : liste prête à saisir sur FFE Club SIF.'],
 ['ifce','Liaison IFCE et SIRE','horse','Identité vérifiée, lieu de détention. Aujourd’hui : n° SIRE saisi et lien vers la fiche publique.'],
 ['banque','Banque reliée','bank','Opérations lues et pointées seules. Aujourd’hui : pointage des factures payées.'],
 ['paie','Envoi des heures à la paie','team','Vers PayFit ou votre cabinet. Aujourd’hui : export des heures en tableur.'],
 ['signature','Signature avancée par un prestataire','sign','Yousign ou équivalent. Aujourd’hui : signature en ligne avec date, heure et empreinte.'],
 ['capteurs','Capteurs et ceintures cardio','sensor','Abreuvoirs, silos, sondes, capteurs de séance.']];
/* domaines proposés au club */
var DOMS=[
 ['Cours et reprises','planning',['planning','cours','coachs']],
 ['Cavaliers et familles','members',['adherents','communication','aides','sondages']],
 ['Poney-club et stages','helmet',['boutique','cadeaux']],
 ['Pensions et propriétaires','owner',['pensions','contrats']],
 ['Concours','trophy',['competitions','certificats']],
 ['Élevage et vente','heart',['elevage','ventes']],
 ['Chevaux et soins','horse',['chevaux','soins','praticiens','alimentation','pres','entretien']],
 ['Écurie équipée','cube',['ecurie3d','cameras']],
 ['Équipe','team',['equipe']],
 ['Finances','invoice',['facturation','compta','tva']],
 ['Pilotage','today',['cockpit','rapports','rapporte','meteo','assistant']],
 ['Visibilité','globe',['site','avis']],
 ['Plateforme','plug',['connecteurs','import','reglages']]];
var GORD={gerant:['Pilotage','Écurie','Club','Finances','Équipe','Croissance','Plateforme'],employe:['Ma journée','Écurie','Moi'],adherent:['Moi','Équitation','Cheval','Compte'],coach:['Coaching','Compte']};
var RL={gerant:['Gérant','Vous et vos associés'],employe:['Équipe','Moniteurs, palefreniers, accueil'],adherent:['Cavaliers','Cavaliers, parents, propriétaires'],coach:['Coachs','Coachs extérieurs réservables']};
/* écrans des autres vues qui suivent un écran du gérant */
var LINK={planning:{employe:['emp-planning'],adherent:['adh-reserver','adh-progression']},cours:{employe:['emp-cours']},coachs:{adherent:['adh-coachs']},
 pensions:{adherent:['adh-demipension','adh-cheval']},competitions:{adherent:['adh-concours'],coach:['coach-concours']},boutique:{adherent:['adh-boutique']},cadeaux:{adherent:['adh-avantages']},pres:{employe:['emp-pres'],adherent:['adh-pre']}};
var ROLES=['gerant','employe','adherent','coach'];
function hasMods(){return !!(P.mods&&Object.keys(P.mods).length)}
function has(id){return !hasMods()||id==='elevage'||!!P.mods[id]}
function title(id){var m=P.mods&&P.mods[id];return m&&!m.hidden?m.title:BY[id][1]}
function isOff(st,id){return (st.off[roleOf(id)]||[]).indexOf(id)>=0}
function inMenu(st,r){return S.filter(function(s){return roleOf(s[0])===r&&has(s[0])&&s[0]!=='elevage'&&!isOff(st,s[0])&&(r==='gerant'||st.roles[r]!==false)})}
function count(st,r){return inMenu(st,r||'gerant').length}
function setOn(st,id,on){var r=roleOf(id),g=st.off[r]=st.off[r]||[],i=g.indexOf(id);if(on&&i>=0)g.splice(i,1);if(!on&&i<0)g.push(id);
  var l=LINK[id]||{};Object.keys(l).forEach(function(rr){l[rr].forEach(function(x){setOn(st,x,on)})})}
function blank(){return {pf:'',hw:false,off:{gerant:[],employe:[],adherent:[],coach:[]},feats:{},roles:{employe:true,adherent:true,coach:true},notify:[],ans:{}}}
/* départ : un type de club de P.profiles */
function fromProfile(id,hw){var p=(P.profiles||[]).filter(function(x){return x.id===id})[0],st=blank();st.pf=id;
  if(p){ROLES.forEach(function(r){st.off[r]=((p.off||{})[r]||[]).slice()});Object.keys(p.feats||{}).forEach(function(k){st.feats[k]=p.feats[k]});
    if(p.feats.elevage===0&&st.off.gerant.indexOf('elevage')<0)st.off.gerant.push('elevage');
    if(p.feats.pensions===0)setOn(st,'pensions',false);if(p.feats.compet===0)setOn(st,'competitions',false);if(p.feats.reprises===0){setOn(st,'planning',false);setOn(st,'cours',false)}
    st.ans={pensions:p.feats.pensions?1:0,shop:st.off.gerant.indexOf('boutique')<0?1:0,staff:p.id==='pension'?2:p.id==='domaine'?12:4,horses:p.id==='domaine'?80:p.id==='poney'?30:p.id==='pension'?35:25,mount:p.id==='poney'?'poneys':p.id==='pension'?'chevaux':'les deux',coach:st.off.gerant.indexOf('coachs')<0?1:0}}
  hardware(st,!!hw);return st}
function hardware(st,hw){st.hw=hw;setOn(st,'cameras',hw);st.feats.cameras=hw?1:0;st.feats.capteurs=hw?1:0;var i=st.notify.indexOf('capteurs');if(hw&&i<0)st.notify.push('capteurs')}
function role(st,r,on){st.roles[r]=on;S.forEach(function(s){if(roleOf(s[0])===r&&!s[5]){var o=st.off[r],i=o.indexOf(s[0]);if(!on&&i<0)o.push(s[0]);if(on&&i>=0)o.splice(i,1)}})}
/* questions pratiques : chaque réponse règle des écrans précis */
function answer(st,k,v){st.ans[k]=v;
  if(k==='pensions'){setOn(st,'pensions',!!v);setOn(st,'contrats',true);st.feats.pensions=v?1:0}
  if(k==='shop'){setOn(st,'boutique',!!v)}
  if(k==='staff'){var on=+v>0;setOn(st,'equipe',on);role(st,'employe',on)}
  if(k==='coach'){setOn(st,'coachs',!!v);role(st,'coach',!!v)}
  if(k==='mount'){st.feats.poneys=v!=='chevaux'?1:0}}
/* fonctions déduites des écrans gardés */
function feats(st){var f={};Object.keys(st.feats).forEach(function(k){f[k]=st.feats[k]});
  f.reprises=isOff(st,'planning')&&isOff(st,'cours')?0:1;f.pensions=isOff(st,'pensions')?0:1;f.compet=isOff(st,'competitions')?0:1;f.elevage=isOff(st,'elevage')?0:1;
  if(f.poneys==null)f.poneys=isOff(st,'boutique')&&isOff(st,'cadeaux')?0:1;f.cameras=st.hw?1:0;f.capteurs=st.hw?1:0;return f}
/* applique au club : fonctions, écrans masqués de chaque vue (o.save=false : seulement en mémoire locale) */
function apply(st,o){o=o||{};var f=feats(st);
  if(st.pf&&P.store)P.store.set('profil',st.pf);
  if(P.setFeat)Object.keys(f).forEach(function(k){P.setFeat(k,f[k])});
  if(P.prefs&&P.prefs.set)P.prefs.set('elevage',!!f.elevage);
  if(P.store)P.store.set('notify',st.notify.slice());
  ROLES.forEach(function(r){var l=(st.off[r]||[]).slice();if(o.save===false||!P.prefs||!P.prefs.setOff)P.store.set('off:'+r,l);else P.prefs.setOff(r,l)})}
function modulesOff(st){var o={};ROLES.forEach(function(r){o[r]=(st.off[r]||[]).slice()});return o}
var CK='<svg class="pks-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function soonChip(){return P.soon?P.soon('Pas encore disponible'):'<span class="chip">Bientôt</span>'}
function itemHTML(st,id,i){var s=BY[id],on=!isOff(st,id),lk=!!s[5],sn=!!s[6];
  return '<button type="button" class="pks-it'+(on?' on':'')+(lk?' lk':'')+'" data-pk="'+id+'" aria-pressed="'+on+'" style="--i:'+i+'"><span class="pks-ic">'+ICON(s[2])+'</span><span class="pks-tx"><b>'+esc(title(id))+(sn?' '+soonChip():'')+'</b><small>'+esc(s[4])+'</small></span>'+(lk?'<span class="pks-lk" title="Toujours actif">'+ICON('lock','sm')+'</span>':'<span class="pks-bx">'+CK+'</span>')+'</button>'}
function menuHTML(st,r){var on=inMenu(st,r),h='';
  (GORD[r]||[]).forEach(function(g){var l=on.filter(function(s){return s[3]===g});if(!l.length)return;h+='<div class="pks-mg" data-mg="'+esc(g)+'">'+esc(g)+'</div>'+l.map(function(s){return '<div class="pks-mi" data-mi="'+s[0]+'">'+ICON(s[2])+'<span>'+esc(title(s[0]))+'</span></div>'}).join('')});
  return h||'<div class="pks-mt">Cette vue n’est pas utilisée.</div>'}
function picker(box,st,opt){opt=opt||{};var R=opt.role||'gerant';
  function domHTML(d,di){var ids=d[2].filter(has);if(!ids.length)return '';var n=ids.filter(function(id){return !isOff(st,id)}).length;
    return '<section class="pks-d" style="--i:'+di+'"><header><span class="pks-di">'+ICON(d[1])+'</span><b>'+esc(d[0])+'</b><span class="pks-dn" data-dn="'+di+'">'+n+' sur '+ids.length+'</span>'+(ids.some(function(id){return !BY[id][5]})?'<button type="button" class="pks-all" data-pall="'+di+'">'+(n?'Tout retirer':'Tout ajouter')+'</button>':'')+'</header><div class="pks-g">'+ids.map(function(id,i){return itemHTML(st,id,i)}).join('')+'</div></section>'}
  function roleHTML(){var ids=S.filter(function(s){return roleOf(s[0])===R&&has(s[0])}).map(function(s){return s[0]}),used=st.roles[R]!==false;
    return '<section class="pks-d"><div class="pks-ru"><div class="grow"><b>Vos '+esc(RL[R][1].toLowerCase())+' utilisent l’application</b><small>Chacun reçoit son accès par e-mail, sur son téléphone.</small></div><button type="button" class="tog" role="switch" aria-checked="'+used+'" data-manual data-prole title="Vue utilisée ou non"></button></div>'+
      (used?'<div class="pks-g">'+ids.map(function(id,i){return itemHTML(st,id,i)}).join('')+'</div>':'<div class="pks-mt">Cette vue est coupée : ses écrans n’apparaissent nulle part. Vous pourrez l’ouvrir plus tard.</div>')+'</section>'}
  function soonHTML(){return '<section class="pks-d pks-soon"><header><span class="pks-di">'+ICON('clock')+'</span><b>Bientôt dans Stabl</b><span class="pks-dn">Pas encore disponible</span></header><p class="pks-sp">Cochez ce qui vous intéresse : nous vous prévenons quand c’est prêt. Ce qui marche déjà est écrit dessous.</p><div class="pks-g">'+
    SOON.map(function(x,i){var on=st.notify.indexOf(x[0])>=0;return '<button type="button" class="pks-it'+(on?' on':'')+'" data-pn="'+x[0]+'" aria-pressed="'+on+'" style="--i:'+i+'"><span class="pks-ic">'+ICON(x[2])+'</span><span class="pks-tx"><b>'+esc(x[1])+' '+soonChip()+'</b><small>'+esc(x[3])+'</small></span><span class="pks-bx">'+CK+'</span></button>'}).join('')+'</div></section>'}
  function tabs(){return '<div class="pks-tabs" role="tablist">'+ROLES.map(function(r){return '<button type="button" role="tab" data-prt="'+r+'" aria-selected="'+(r===R)+'"><b>'+RL[r][0]+'</b><span data-prc="'+r+'">'+(r==='gerant'||st.roles[r]!==false?count(st,r):'Coupée')+'</span></button>'}).join('')+'</div>'}
  function left(){return R==='gerant'?DOMS.map(domHTML).join('')+soonHTML():roleHTML()}
  box.innerHTML='<div class="pks'+(P.RM?' rm':'')+'">'+(opt.roles===false?'':tabs())+'<div class="pks-b"><div class="pks-l" data-pkl>'+left()+'</div><aside class="pks-p"><div class="pks-ph"><span class="pks-dots"><i></i><i></i><i></i></span><span data-pkt>Menu : '+RL[R][0].toLowerCase()+'</span></div><div class="pks-cnt"><b class="num" data-pkn>'+count(st,R)+'</b><span>écrans dans le menu</span></div><div class="pks-m" data-pkm>'+menuHTML(st,R)+'</div><div class="pks-note">'+ICON('info','sm')+'<span>Rien n’est perdu : un écran retiré revient d’un geste dans Réglages.</span></div></aside></div></div>';
  var nEl=box.querySelector('[data-pkn]'),mEl=box.querySelector('[data-pkm]'),cur=count(st,R),raf=0;
  function roll(to){var from=cur;cur=to;if(P.RM||from===to){nEl.textContent=to;return}cancelAnimationFrame(raf);var t0=0;nEl.classList.remove('bump');void nEl.offsetWidth;nEl.classList.add('bump');
    (function step(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/380),e=1-Math.pow(1-k,3);nEl.textContent=Math.round(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(step)})(performance.now())}
  function menu(){var before={};Array.prototype.forEach.call(mEl.querySelectorAll('[data-mi]'),function(x){before[x.getAttribute('data-mi')]=1});
    var now={};inMenu(st,R).forEach(function(s){now[s[0]]=1});var gone=Object.keys(before).filter(function(id){return !now[id]});
    mEl.innerHTML=menuHTML(st,R);
    if(!P.RM){Array.prototype.forEach.call(mEl.querySelectorAll('[data-mi]'),function(x){if(!before[x.getAttribute('data-mi')])x.classList.add('in')});
      gone.forEach(function(id){var s=BY[id],g=null;Array.prototype.forEach.call(mEl.querySelectorAll('[data-mg]'),function(h){if(h.getAttribute('data-mg')===s[3])g=h});
        var d=document.createElement('div');d.className='pks-mi out';d.innerHTML=ICON(s[2])+'<span>'+esc(title(id))+'</span>';
        if(g)mEl.insertBefore(d,g.nextSibling);else mEl.appendChild(d);setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},420)})}
    roll(count(st,R))}
  function sync(){DOMS.forEach(function(d,di){var ids=d[2].filter(has),n=ids.filter(function(id){return !isOff(st,id)}).length,e=box.querySelector('[data-dn="'+di+'"]'),a=box.querySelector('[data-pall="'+di+'"]');if(e)e.textContent=n+' sur '+ids.length;if(a)a.textContent=n?'Tout retirer':'Tout ajouter'});
    Array.prototype.forEach.call(box.querySelectorAll('[data-pk]'),function(b){var on=!isOff(st,b.getAttribute('data-pk'));b.setAttribute('aria-pressed',on);b.classList.toggle('on',on)});
    ROLES.forEach(function(r){var c=box.querySelector('[data-prc="'+r+'"]');if(c)c.textContent=r==='gerant'||st.roles[r]!==false?count(st,r):'Coupée'});
    menu();if(opt.onChange)opt.onChange(st)}
  function swap(){var l=box.querySelector('[data-pkl]');l.innerHTML=left();box.querySelector('[data-pkt]').textContent='Menu : '+RL[R][0].toLowerCase();mEl.innerHTML=menuHTML(st,R);cur=count(st,R);nEl.textContent=cur;
    Array.prototype.forEach.call(box.querySelectorAll('[data-prt]'),function(t){t.setAttribute('aria-selected',t.getAttribute('data-prt')===R)});if(!P.RM){l.classList.remove('pks-sw');void l.offsetWidth;l.classList.add('pks-sw')}}
  box.addEventListener('click',function(e){var b=e.target.closest('[data-pk],[data-pall],[data-pn],[data-prt],[data-prole]');if(!b||!box.contains(b))return;
    if(b.hasAttribute('data-prt')){R=b.getAttribute('data-prt');swap();return}
    if(b.hasAttribute('data-prole')){role(st,R,st.roles[R]===false);swap();sync();return}
    if(b.hasAttribute('data-pn')){var k=b.getAttribute('data-pn'),i=st.notify.indexOf(k);if(i<0)st.notify.push(k);else st.notify.splice(i,1);b.setAttribute('aria-pressed',i<0);b.classList.toggle('on',i<0);if(opt.onChange)opt.onChange(st);return}
    if(b.hasAttribute('data-pk')){var id=b.getAttribute('data-pk');if(BY[id][5]){if(P.toast)P.toast('« '+title(id)+' » reste toujours dans le menu',{icon:'lock'});return}
      var on=isOff(st,id);setOn(st,id,on);if(id==='cameras'&&on!==st.hw){st.hw=on;st.feats.cameras=st.feats.capteurs=on?1:0}sync();return}
    var d=DOMS[+b.getAttribute('data-pall')],ids=d[2].filter(function(id){return has(id)&&!BY[id][5]}),any=ids.some(function(id){return !isOff(st,id)});
    ids.forEach(function(id){setOn(st,id,!any)});if(ids.indexOf('cameras')>=0){st.hw=!any;st.feats.cameras=st.feats.capteurs=st.hw?1:0}sync()});
  return {count:function(){return count(st,'gerant')}}}
/* questions pratiques (rendu commun) */
var QS=[['horses','Combien de chevaux et de poneys ?','num'],['mount','Vous accueillez surtout','opt',[['chevaux','Des chevaux'],['poneys','Des poneys'],['les deux','Les deux']]],
 ['pensions','Avez-vous des chevaux de propriétaires en pension ?','yn'],['shop','Proposez-vous des stages, anniversaires ou une boutique ?','yn'],
 ['staff','Combien de salariés ou de moniteurs ?','num'],['coach','Des coachs extérieurs donnent-ils des cours chez vous ?','yn']];
function questions(box,st,opt){opt=opt||{};
  function seg(k,list){return '<div class="pks-seg">'+list.map(function(o){return '<button type="button" data-qk="'+k+'" data-qv="'+esc(o[0])+'" aria-pressed="'+(String(st.ans[k])===String(o[0]))+'">'+esc(o[1])+'</button>'}).join('')+'</div>'}
  box.innerHTML='<div class="pks-qs">'+QS.map(function(q,i){var c=q[2]==='num'?'<div class="pks-num"><button type="button" data-qn="'+q[0]+'" data-d="-1" title="Moins">'+ICON('minus','sm')+'</button><b class="num" data-qv-of="'+q[0]+'">'+(st.ans[q[0]]||0)+'</b><button type="button" data-qn="'+q[0]+'" data-d="1" title="Plus">'+ICON('plus','sm')+'</button></div>':q[2]==='yn'?seg(q[0],[[1,'Oui'],[0,'Non']]):seg(q[0],q[3]);
    return '<div class="pks-q" style="--i:'+i+'"><span>'+esc(q[1])+'</span>'+c+'</div>'}).join('')+'</div>';
  box.addEventListener('click',function(e){var b=e.target.closest('[data-qk],[data-qn]');if(!b)return;
    if(b.hasAttribute('data-qn')){var k=b.getAttribute('data-qn'),stp=k==='horses'?5:1,v=Math.max(0,(+st.ans[k]||0)+stp*(+b.getAttribute('data-d')));answer(st,k,v);box.querySelector('[data-qv-of="'+k+'"]').textContent=v}
    else{var k2=b.getAttribute('data-qk'),raw=b.getAttribute('data-qv'),v2=/^\d+$/.test(raw)?+raw:raw;answer(st,k2,v2);Array.prototype.forEach.call(box.querySelectorAll('[data-qk="'+k2+'"]'),function(x){x.setAttribute('aria-pressed',x===b)})}
    if(opt.onChange)opt.onChange(st)})}
var CSS=`
.pks{container-type:inline-size;min-width:0}
.pks-b{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:18px;align-items:start}
.pks-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:5px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:16px}
.pks-tabs button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 6px;border-radius:calc(var(--r-md) - 4px);font-size:14px;min-width:0;transition:background var(--t-2),box-shadow var(--t-2)}
.pks-tabs button b{font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pks-tabs button span{font-size:13px;color:var(--mut)}
.pks-tabs button[aria-selected="true"]{background:var(--surface);box-shadow:0 1px 3px color-mix(in srgb,var(--ink) 12%,transparent),inset 0 0 0 1px var(--line)}
.pks-tabs button[aria-selected="true"] span{color:var(--acc)}
.pks-l{display:flex;flex-direction:column;gap:16px;min-width:0}
.pks-sw{animation:pksIn .4s var(--e-out) both}
.pks-d{min-width:0;animation:pksIn .5s var(--e-out) both;animation-delay:calc(var(--i,0)*45ms)}
.pks-d header{display:flex;align-items:center;gap:10px;margin-bottom:8px;min-width:0;flex-wrap:wrap}
.pks-d header b{font:750 15.5px var(--f-display);letter-spacing:-.01em}
.pks-di{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--acc-pale);color:var(--acc);flex:none}.pks-di svg.i{width:17px;height:17px}
.pks-dn{font-size:13px;color:var(--mut);white-space:nowrap}
.pks-all{margin-left:auto;font-size:13px;font-weight:600;color:var(--acc-deep,var(--acc));padding:6px 8px;border-radius:8px;white-space:nowrap}.pks-all:hover{background:var(--acc-pale)}
.pks-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px}
.pks-it{display:flex;align-items:center;gap:11px;text-align:left;padding:11px 12px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);min-width:0;min-height:64px;transition:transform .35s var(--e-spring),box-shadow var(--t-2) var(--e-out),background var(--t-2) var(--e-out)}
.pks-it:hover{box-shadow:inset 0 0 0 1px var(--line-2)}
.pks-it.on{background:var(--surface);box-shadow:inset 0 0 0 2px var(--acc),0 8px 20px -14px color-mix(in srgb,var(--acc) 70%,transparent);transform:translateY(-2px)}
.pks-it.lk{cursor:default}.pks-it.lk.on{box-shadow:inset 0 0 0 1px var(--line-2);transform:none;background:var(--surface)}
.pks-ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:none;background:var(--surface);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line);transition:background var(--t-2),color var(--t-2)}
.pks-it.on .pks-ic{background:var(--acc-pale);color:var(--acc);box-shadow:none}
.pks-tx{flex:1;min-width:0}.pks-tx b{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14.5px;line-height:1.25}
.pks-tx small{display:block;font-size:13px;color:var(--mut);line-height:1.35;margin-top:2px}
.pks-bx{width:24px;height:24px;border-radius:8px;flex:none;box-shadow:inset 0 0 0 1.5px var(--line-2);display:grid;place-items:center;transition:background var(--t-2),box-shadow var(--t-2)}
.pks-it.on .pks-bx{background:var(--acc);box-shadow:none}
.pks-ck{width:16px;height:16px;fill:none;stroke:var(--on-acc,#fff);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .32s var(--e-out) .06s}
.pks-it.on .pks-ck{stroke-dashoffset:0}
.pks-lk{color:var(--mut);flex:none}
.pks-soon .pks-it.on{box-shadow:inset 0 0 0 2px var(--warn),0 8px 20px -14px color-mix(in srgb,var(--warn) 70%,transparent)}
.pks-soon .pks-it.on .pks-bx{background:var(--warn)}.pks-soon .pks-it.on .pks-ic{background:var(--warn-pale);color:var(--warn)}
.pks-sp{font-size:13.5px;color:var(--mut);margin:-2px 0 10px;line-height:1.45}
.pks-ru{display:flex;align-items:center;gap:14px;padding:14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:10px}
.pks-ru b{display:block;font-size:15px}.pks-ru small{display:block;font-size:13px;color:var(--mut);margin-top:2px}.pks-ru .grow{min-width:0;flex:1}
.pks-mt{font-size:13.5px;color:var(--mut);padding:10px 8px;line-height:1.45}
.pks-p{position:sticky;top:0;border-radius:var(--r-lg);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);padding:12px;min-width:0}
.pks-ph{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:650;color:var(--mut);margin-bottom:10px}
.pks-dots{display:flex;gap:4px}.pks-dots i{width:7px;height:7px;border-radius:50%;background:var(--line-2)}
.pks-cnt{display:flex;align-items:baseline;gap:8px;padding:10px 12px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:10px}
.pks-cnt b{font:800 30px var(--f-display);letter-spacing:-.03em;color:var(--acc);min-width:1.4em;display:inline-block}
.pks-cnt b.bump{animation:pksBump .45s var(--e-spring)}
.pks-cnt span{font-size:13.5px;color:var(--ink-2)}
.pks-m{display:flex;flex-direction:column;gap:2px;max-height:430px;overflow:auto}
.pks-mg{font-size:13px;font-weight:700;color:var(--mut);margin:8px 6px 2px}
.pks-mi{flex:none;display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;font-size:13.5px;color:var(--ink);overflow:hidden;white-space:nowrap}
.pks-mi svg.i{width:16px;height:16px;color:var(--acc);flex:none}.pks-mi span{overflow:hidden;text-overflow:ellipsis}
.pks-mi.in{animation:pksAdd .55s var(--e-spring) both;background:var(--acc-pale)}
.pks-mi.out{animation:pksOut .4s var(--e-out) both;color:var(--mut)}
.pks-note{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--mut);line-height:1.4;margin-top:10px}.pks-note svg.i{flex:none;width:16px;height:16px;margin-top:1px}
.pks-qs{display:grid;gap:8px}
.pks-q{display:flex;align-items:center;gap:10px 16px;justify-content:space-between;flex-wrap:wrap;padding:12px 14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);animation:pksIn .45s var(--e-out) both;animation-delay:calc(var(--i)*40ms)}
.pks-q>span{font-size:14.5px;font-weight:550;flex:1 1 240px;min-width:0}
.pks-seg{display:flex;gap:4px;padding:3px;border-radius:12px;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);flex-wrap:wrap}
.pks-seg button{height:34px;padding:0 12px;border-radius:9px;font-size:14px;font-weight:600;color:var(--ink-2);transition:background var(--t-2),color var(--t-2)}
.pks-seg button[aria-pressed="true"]{background:var(--acc);color:var(--acc-ink)}
.pks-num{display:flex;align-items:center;gap:4px}.pks-num b{min-width:44px;text-align:center;font:800 18px var(--f-display)}
.pks-num button{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line)}
@keyframes pksIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pksAdd{0%{opacity:0;max-height:0;padding-top:0;padding-bottom:0;transform:translateX(-8px)}60%{opacity:1;max-height:40px}100%{max-height:40px;transform:none}}
@keyframes pksOut{0%{opacity:1;max-height:40px}100%{opacity:0;max-height:0;padding-top:0;padding-bottom:0;transform:translateX(10px)}}
@keyframes pksBump{0%{transform:scale(1)}45%{transform:scale(1.25)}100%{transform:scale(1)}}
@container (max-width:720px){.pks-b{grid-template-columns:minmax(0,1fr)}.pks-p{order:-1;position:sticky;top:0;z-index:2;padding:6px 10px;display:flex;align-items:center;gap:10px;box-shadow:inset 0 0 0 1px var(--line),0 6px 14px -10px color-mix(in srgb,var(--ink) 30%,transparent);background:var(--surface)}.pks-p .pks-ph,.pks-p .pks-m,.pks-p .pks-note{display:none}.pks-cnt{margin:0;flex:1;padding:4px 8px;box-shadow:none}.pks-cnt b{font-size:24px}.pks-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.pks.rm *,.pks.rm{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.pks *,.pks{animation:none!important;transition:none!important}}
`;
if(P.css)P.css(CSS);else{var st0=document.createElement('style');st0.textContent=CSS;document.head.appendChild(st0)}
P.setup={screens:S,domains:DOMS,soon:SOON,blank:blank,fromProfile:fromProfile,hardware:hardware,role:role,answer:answer,setOn:setOn,feats:feats,apply:apply,modulesOff:modulesOff,picker:picker,questions:questions,count:count};
})();

(function(){
var P=window.P,PL=window.PL,esc=P.fmt.esc;
var LS='piaffe:live:onb';
var A={},stepIdx=0,dir='fwd',el=null,prevMenu={};
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify({a:A,s:stepIdx}))}catch(e){}flashSaved()}
function loadLocal(){try{var j=JSON.parse(localStorage.getItem(LS)||'null');if(j){A=j.a||{};stepIdx=j.s||0}}catch(e){}}
function tick(){return '<span class="lv-tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>'}
var KINDS=[['centre','Centre équestre','Cours, pensions, concours : un peu de tout.','stable','d-hz'],['poney_club','Poney-club','Les enfants d’abord, baby poney et galops.','child','d-rd'],
  ['ecurie_pension','Écurie de pension','Des chevaux de propriétaires en pension.','owner','d-mo'],['ecurie_proprietaires','Écurie de propriétaires','Installations partagées, travail et coaching.','horse','d-tm'],
  ['coach_independant','Coach indépendant','Vous enseignez dans une ou plusieurs écuries.','whistle','d-cr'],['association','Association','Un club associatif avec ses adhérents et bénévoles.','members','d-pf']];
var ACTS=[['cours','Cours collectifs','planning'],['particuliers','Cours particuliers','coach'],['pensions','Pensions','stable'],['demi_pensions','Demi-pensions','swap'],['concours','Concours','trophy'],['stages','Stages','ticket'],
  ['location_box','Location de box','key'],['balades','Balades','route'],['baby','Baby poney','child'],['anniversaires','Anniversaires','gift'],['vente','Vente de chevaux','tag'],['elevage','Élevage','heart']];
var DISC=['CSO','Dressage','CCE','Hunter','Endurance','Horse-ball','Pony-games','Voltige','Attelage','Équitation de travail','Éthologie','TREC et balade','Western'];
var coach=function(){return A.kind==='coach_independant'};
/* answers.migration = {uses, tools:[{id,name,action:'replace'|'integrate'}], other, adresse, when, job_id, etat, plan} */
function MG(){if(!A.migration||typeof A.migration!=='object')A.migration={tools:[]};if(!A.migration.tools)A.migration.tools=[];return A.migration}
function replacing(){return MG().tools.filter(function(t){return t.action==='replace'})}
function names(l){l=l.map(function(t){return t.name});return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' et '+l[l.length-1]}
function structWord(){return coach()?'activité':A.kind==='association'?'association':A.kind==='poney_club'?'poney-club':A.kind&&A.kind.indexOf('ecurie')===0?'écurie':'centre équestre'}
function opt(o,i,attr,on){return '<button class="lv-opt row" '+attr+' aria-pressed="'+on+'" style="--i:'+i+'"><span class="ico">'+ICON(o.ic)+'</span><span><b>'+o.t+'</b>'+(o.s?'<br><small>'+o.s+'</small>':'')+'</span>'+tick()+'</button>'}
function pills(list,cur,attr,cls){return '<div class="ob-pills">'+list.map(function(p){return '<button type="button" class="ob-pill'+(cls?' '+cls:'')+'" data-manual '+attr+'="'+esc(String(p[0]))+'" aria-pressed="'+(cur===p[0])+'">'+(p[2]?ICON(p[2],'sm'):'')+p[1]+(p[3]?' <span class="rec">'+p[3]+'</span>':'')+'</button>'}).join('')+'</div>'}
function num(f,i,defs){var v=A[f[0]]!=null?A[f[0]]:(defs&&defs[f[0]]!=null?defs[f[0]]:'');return '<div class="lv-num" style="--i:'+i+'"><label for="ob-'+f[0]+'">'+ICON(f[2],'sm')+f[1]+'</label><div class="lv-step"><button type="button" data-m="'+f[0]+'" aria-label="Moins">'+ICON('minus','sm')+'</button><input class="in num" id="ob-'+f[0]+'" inputmode="numeric" value="'+v+'" placeholder="0"><button type="button" data-p="'+f[0]+'" aria-label="Plus">'+ICON('plus','sm')+'</button></div></div>'}

/* ---------- Les étapes ---------- */
var STEPS=[
 {id:'hello',cap:'Votre espace apparaît ici au fil de vos réponses.',render:function(){var f=(PL.user&&PL.user.first)||'';
   return '<div class="ob-hello"><div class="ob-mark">'+PL.brandLogo(50,'#fff')+'</div><div class="eyebrow">Bienvenue sur '+esc(PL.brandName())+'</div><h1>Bonjour'+(f?' '+esc(f):'')+', on prépare votre écurie ensemble.</h1><p class="lv-sub">Quelques questions, une par écran : vous voyez votre espace se construire à chaque réponse. Comptez deux minutes, et tout reste modifiable ensuite.</p>'+
   '<div class="ob-promise">'+[['import','Vos données reprises','Kavalog, Excel, papier : on récupère tout pour vous.'],['mail','Vos cavaliers invités','Chacun reçoit un e-mail pour activer son espace.'],['card','Payé en ligne','Carte et prélèvement, relances automatiques.']].map(function(p,i){return '<div style="--i:'+i+'">'+ICON(p[0])+'<span><b>'+p[1]+'</b>'+p[2]+'</span></div>'}).join('')+'</div>'+
   '<div class="lv-opts two" style="width:100%"><button class="lv-opt row" data-start style="--i:0"><span class="ico d-acc">'+ICON('spark')+'</span><span><b>Configurer mon club</b><br><small>Recommandé, deux minutes</small></span></button>'+
   '<button class="lv-opt row" data-sandbox style="--i:1"><span class="ico d-mo">'+ICON('eye')+'</span><span><b>Explorer avec des données d’exemple</b><br><small>Un club fictif, effaçable d’un clic</small></span></button></div></div>'},
   bind:function(q){q.querySelector('[data-start]').onclick=next;q.querySelector('[data-sandbox]').onclick=sandbox},noFoot:true},
 {id:'kind',cap:'Le vocabulaire, les écrans et les forfaits proposés s’adaptent à votre type de structure.',render:function(){return '<div class="eyebrow">Votre structure</div><h1>Quel type de structure dirigez-vous ?</h1><p class="lv-sub">Nous adaptons les écrans, le vocabulaire et les forfaits proposés.</p>'+
   '<div class="lv-opts">'+KINDS.map(function(k,i){return '<button class="lv-opt" data-v="'+k[0]+'" aria-pressed="'+(A.kind===k[0])+'" style="--i:'+i+'"><span class="ico '+k[4]+'">'+ICON(k[3])+'</span><b>'+k[1]+'</b><small>'+k[2]+'</small>'+tick()+'</button>'}).join('')+'</div>'},
   bind:function(q){single(q,'kind',true)},ok:function(){return !!A.kind}},
 {id:'name',cap:'Votre nom et votre adresse figurent sur vos factures, vos e-mails et la météo du planning.',render:function(){var lab=coach()?'Comment s’appelle votre activité ?':'Comment s’appelle votre '+structWord()+' ?';
   return '<div class="eyebrow">Identité</div><h1>'+lab+'</h1><p class="lv-sub">Tapez le nom ou le SIRET : nous retrouvons l’adresse et la forme juridique dans le répertoire officiel des entreprises.</p>'+
   '<div class="lv-f" style="max-width:560px"><label class="lv-fl"><span>Nom affiché</span><input class="in" id="ob-name" value="'+esc(A.name||'')+'" placeholder="Écurie du Moulin" autocomplete="organization" maxlength="120"></label>'+
   '<label class="lv-fl"><span>SIRET <span class="lv-hint">facultatif, pour vos factures</span></span><div class="hrow"><input class="in" id="ob-siret" value="'+esc(A.siret||'')+'" inputmode="numeric" placeholder="14 chiffres, ou cherchez par nom" maxlength="20"><button class="btn" data-find type="button">'+ICON('search','sm')+'<span>Rechercher</span></button></div></label>'+
   '<div class="lv-sirets"></div><div class="lv-picked">'+(A.address&&A.address.city&&A.siren?picked():'')+'</div>'+
   '<label class="lv-fl"><span>Adresse <span class="lv-hint">pour vos factures et la météo</span></span><input class="in" id="ob-line1" value="'+esc((A.address||{}).line1||'')+'" placeholder="12 chemin des Prés" autocomplete="address-line1" maxlength="160"></label>'+
   '<div class="lv-row2"><label class="lv-fl"><span>Code postal</span><input class="in" id="ob-zip" value="'+esc((A.address||{}).zip||'')+'" inputmode="numeric" autocomplete="postal-code" maxlength="10"></label>'+
   '<label class="lv-fl"><span>Ville</span><input class="in" id="ob-city" value="'+esc((A.address||{}).city||'')+'" autocomplete="address-level2" maxlength="80"></label></div>'+
   (PL.clubId?'':'<label class="lv-cgu"><input type="checkbox" id="ob-cgv"'+(A.cgv?' checked':'')+'><span>J’accepte, pour ma structure, les <a href="https://stablapp.fr/cgv/" target="_blank" rel="noopener" class="lv-a">conditions générales de vente</a> et l’<a href="https://stablapp.fr/sous-traitance/" target="_blank" rel="noopener" class="lv-a">accord de sous-traitance des données (RGPD)</a>.</span></label>')+'</div>'},
   bind:function(q){var n=q.querySelector('#ob-name'),s=q.querySelector('#ob-siret'),box=q.querySelector('.lv-sirets'),t=0;
     var cg=q.querySelector('#ob-cgv');if(cg)cg.onchange=function(){A.cgv=cg.checked?(PL.LEGAL?PL.LEGAL.version:'2026-11-28'):null;saveLocal();foot()};
     n.oninput=function(){A.name=n.value.trim();saveLocal();foot();live();clearTimeout(t);if(!A.siren&&A.name.length>=4)t=setTimeout(find,700)};s.oninput=function(){A.siret=s.value.replace(/\D/g,'');saveLocal()};
     /* adresse saisie à la main (la recherche officielle peut être indisponible ou ne pas trouver la structure) */
     var ad=function(k){return q.querySelector('#ob-'+k)};
     ['line1','zip','city'].forEach(function(k){ad(k).oninput=function(){A.address=A.address&&typeof A.address==='object'?A.address:{country:'FR'};A.address[k]=ad(k).value.trim();saveLocal();if(k==='city')live()}});
     var fillAd=function(){var a=A.address||{};['line1','zip','city'].forEach(function(k){ad(k).value=a[k]||''})};
     function find(){var qq=(s.value.replace(/\s/g,'').length>=9?s.value:n.value).trim();if(qq.length<3){box.innerHTML='<div class="lv-msg info">'+ICON('info','sm')+'<span>Saisissez au moins trois lettres du nom, ou le SIRET.</span></div>';return}
       box.innerHTML='<div class="lv-dots" style="padding:12px"><i></i><i></i><i></i></div>';
       PL.get('/api/onboarding/siret?q='+encodeURIComponent(qq)).then(function(j){var r=j.results||[];
         if(!r.length){box.innerHTML='<div class="lv-msg info">'+ICON('info','sm')+'<span>Aucune entreprise trouvée. Vous pouvez continuer et compléter plus tard.</span></div>';return}
         box.innerHTML=r.map(function(c,i){return '<button class="lv-siret" data-i="'+i+'" aria-pressed="'+(A.siren===c.siren)+'" style="animation:lvIn .4s var(--e-out) both;animation-delay:'+(i*50)+'ms"><span class="ico">'+ICON(c.is_association?'members':'stable')+'</span><span class="grow"><b>'+esc(c.name)+'</b><small>'+esc([c.address.zip,c.address.city].filter(Boolean).join(' '))+' · SIRET '+esc(String(c.siret).replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/,'$1 $2 $3 $4'))+(c.active?'':' · fermée')+'</small></span></button>'}).join('');
         box.querySelectorAll('[data-i]').forEach(function(b){b.onclick=function(){var c=r[+b.getAttribute('data-i')];A.name=A.name||c.name;if(!n.value)n.value=c.name;A.siret=c.siret;A.siren=c.siren;A.legal_form=c.legal_form;A.naf=c.naf;A.address=c.address;if(c.lat){A.lat=c.lat;A.lon=c.lon}
           if(c.is_association&&!A.vat_regime)A.vat_regime='association_exoneree';s.value=String(c.siret).replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/,'$1 $2 $3 $4');saveLocal();fillAd();live();
           box.querySelectorAll('[data-i]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});q.querySelector('.lv-picked').innerHTML=picked();foot()}})},
       function(e){box.innerHTML='<div class="lv-msg info">'+ICON('info','sm')+'<span>'+(e.unavailable?'La recherche n’est pas encore disponible : saisissez simplement le nom.':esc(PL.msg(e)))+'</span></div>'})}
     q.querySelector('[data-find]').onclick=find;s.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();find()}}},
   ok:function(){return (A.name||'').trim().length>=2&&(!!PL.clubId||!!A.cgv)},leave:ensureClub},
 {id:'logo',cap:'Votre logo figure sur vos factures, vos e-mails et l’espace de vos cavaliers.',skip:function(){return !PL.siteLogo||!PL.clubId},render:function(){
   return '<div class="eyebrow">Votre logo</div><h1>Avez-vous un site internet ?</h1><p class="lv-sub">Tapez son adresse : nous y retrouvons votre logo, vous choisissez le bon. Pas de site ? Ajoutez une image, ou continuez simplement : tout se change ensuite dans Réglages.</p>'+
   '<div class="lv-f" style="max-width:640px" data-sl-host></div>'},
   bind:function(q){PL.siteLogo.mount(q.querySelector('[data-sl-host]'),{site:A.website,auto:!!A.website&&!A.logo,onSite:function(v){A.website=v||undefined;saveLocal()},onSaved:function(){A.logo=true;saveLocal();foot()}})}},
 {id:'sizes',cap:'Vos chiffres préparent le bon nombre de boxes, de pistes au planning et l’offre adaptée.',render:function(){
   if(coach())return '<div class="eyebrow">Votre activité</div><h1>Combien d’élèves suivez-vous ?</h1><p class="lv-sub">Une estimation suffit.</p><div class="lv-nums">'+[['members','Élèves suivis','members'],['horses','Chevaux de vos élèves','horse']].map(function(f,i){return num(f,i)}).join('')+'</div>';
   return '<div class="eyebrow">Votre écurie en chiffres</div><h1>Combien êtes-vous, et sur quelles installations ?</h1><p class="lv-sub">Une estimation suffit : elle sert à préparer vos boxes, vos pistes au planning et la bonne offre.</p>'+
   '<div class="ob-sec"><div class="lv-nums">'+[['horses','Chevaux','horse'],['boxes','Boxes','stable'],['members','Cavaliers','members'],['staff','Salariés','team']].map(function(f,i){return num(f,i)}).join('')+'</div></div>'+
   '<div class="ob-sec"><h3>'+ICON('arena','sm')+'Installations <span class="lv-hint">réservables au planning</span></h3><div class="lv-nums">'+[['arenas_indoor','Manèges couverts','arena'],['arenas_outdoor','Carrières','sun'],['paddocks','Prés et paddocks','paddock']].map(function(f,i){return num(f,i+4,{arenas_indoor:1,arenas_outdoor:1,paddocks:2})}).join('')+
   '<div class="lv-num" style="--i:7"><label>'+ICON('rotate','sm')+'Rond de longe</label><div class="hrow" style="justify-content:space-between;height:52px"><span class="mut">J’en ai un</span>'+P.ui.tog(!!A.round_pen,'ob-round')+'</div></div></div></div>'},
   bind:function(q){bindNums(q,coach()?{}:{arenas_indoor:1,arenas_outdoor:1,paddocks:2});var t=q.querySelector('#ob-round');if(t){t.setAttribute('data-manual','');t.onclick=function(){A.round_pen=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',A.round_pen);saveLocal()}}},ok:function(){return true}},
 {id:'activities',cap:'Vos activités préparent votre menu. À l’étape suivante, vous choisissez chaque écran.',render:function(){var sel=A.activities||null;if(!sel){sel=defAct();A.activities=sel}var ds=A.disciplines||[];
   return '<div class="eyebrow">Activités</div><h1>Que proposez-vous ?</h1><p class="lv-sub">Nous avons présélectionné le plus courant pour '+(A.kind?'un '+esc((KINDS.filter(function(k){return k[0]===A.kind})[0]||[0,'club'])[1].toLowerCase()):'votre structure')+'. Touchez pour ajouter ou retirer.</p>'+
   '<div class="lv-opts">'+ACTS.map(function(a,i){return '<button class="lv-opt row" data-v="'+a[0]+'" aria-pressed="'+(sel.indexOf(a[0])>=0)+'" style="--i:'+i+'"><span class="ico">'+ICON(a[2])+'</span><b>'+a[1]+'</b>'+tick()+'</button>'}).join('')+'</div>'+
   '<div class="ob-sec" style="margin-top:28px"><h3>'+ICON('jump','sm')+'Disciplines <span class="lv-hint">facultatif, pour le planning et la progression</span></h3><div class="hrow wrap" style="--g:8px">'+DISC.map(function(d,i){return '<button class="ob-pill sm lv-tg" data-manual data-d="'+esc(d)+'" aria-pressed="'+(ds.indexOf(d)>=0)+'" style="animation:lvIn .45s var(--e-out) both;animation-delay:'+(200+i*25)+'ms">'+esc(d)+'</button>'}).join('')+'</div></div>'},
   bind:function(q){multi(q,'activities','.lv-opt');q.querySelectorAll('[data-d]').forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-d'),l=(A.disciplines||[]).slice(),i=l.indexOf(v);if(i<0)l.push(v);else l.splice(i,1);A.disciplines=l;b.setAttribute('aria-pressed',i<0);saveLocal()}})},ok:function(){return true}},
 {id:'ecrans',cap:'Chaque écran se retire ou revient d’un geste, ici ou plus tard dans Réglages.',render:function(){var st=SCR();
   return '<div class="eyebrow">Vos écrans</div><h1>Choisissez ce que chacun voit.</h1><p class="lv-sub">Préparé d’après vos réponses. Touchez un écran pour le retirer ou l’ajouter, pour vous, votre équipe, vos cavaliers et vos coachs.</p>'+
   '<div class="ob-sec" style="margin-bottom:18px"><h3>'+ICON('camera','sm')+'Avez-vous du matériel connecté (caméras, capteurs) ?</h3><div class="ob-pills">'+[[0,'Non'],[1,'Oui']].map(function(o){return '<button type="button" class="ob-pill" data-manual data-hw="'+o[0]+'" aria-pressed="'+(st.hw===!!o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+
   '<p class="lv-hint" style="margin-top:8px">La liaison avec le matériel arrive bientôt : rien d’inventé ne s’affiche en attendant.</p></div><div data-pks></div>'},
   bind:function(q){var st=SCR();q.style.maxWidth='1080px';
     function mount(){P.setup.picker(q.querySelector('[data-pks]'),st,{onChange:function(){saveScr(st)}})}mount();
     q.querySelectorAll('[data-hw]').forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-hw')==='1';P.setup.hardware(st,v);q.querySelectorAll('[data-hw]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});saveScr(st);mount()}})},
   ok:function(){return true}},
 {id:'tools',cap:'On récupère vos données, ou on se branche sur ce que vous gardez (compta, banque, FFE).',render:function(){var M=MG(),sel=M.tools.map(function(t){return t.id});
   return '<div class="eyebrow">Vos outils</div><h1>Qu’utilisez-vous aujourd’hui ?</h1><p class="lv-sub">Gestion du club, tableur, compta, banque, encaissement, fédération : on reprend vos données ou on s’y connecte. Plusieurs choix possibles.</p>'+
   '<div class="lv-opts lv-tools"><button class="lv-opt row ob-zero" data-zero aria-pressed="'+(M.uses===false)+'" style="--i:0"><span class="ico d-acc">'+ICON('spark')+'</span><span><b>Rien, je pars de zéro</b><br><small>Parfait : la saisie guidée vous attend.</small></span>'+tick()+'</button>'+
   PL.mig.PICK.map(function(p,i){return '<button class="lv-opt row" data-t="'+p[0]+'" aria-pressed="'+(sel.indexOf(p[0])>=0)+'" style="--i:'+(i+1)+'"><span class="ico">'+PL.mig.icon(p[0])+'</span><b>'+esc(p[1])+'</b>'+tick()+'</button>'}).join('')+'</div>'+
   '<div class="lv-f" style="max-width:560px;margin-top:18px"><label class="lv-fl"><span>Autre <span class="lv-hint">facultatif, un ou plusieurs noms</span></span><input class="in" id="ob-other" value="'+esc(M.other||'')+'" placeholder="Nom du logiciel" maxlength="120" autocomplete="off"></label><div class="lv-sugg hrow wrap" style="--g:8px"></div></div>'},
   bind:function(q){var M=MG(),z=q.querySelector('[data-zero]');
     z.onclick=function(){M.uses=false;M.tools=[];M.other='';q.querySelectorAll('[data-t]').forEach(function(x){x.setAttribute('aria-pressed','false')});q.querySelector('#ob-other').value='';z.setAttribute('aria-pressed','true');saveLocal();foot();live();var at=stepIdx;setTimeout(function(){if(stepIdx===at&&!swapping&&cur().id==='tools')next()},320)};
     q.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-t'),i=M.tools.map(function(t){return t.id}).indexOf(id);
       if(i<0)M.tools.push({id:id,name:PL.mig.nameOf(id),action:PL.mig.recommend(id)});else M.tools.splice(i,1);M.uses=M.tools.length?true:(M.uses===false?false:undefined);z.setAttribute('aria-pressed',M.uses===false);b.setAttribute('aria-pressed',i<0);saveLocal();foot();live()}});
     var o=q.querySelector('#ob-other'),sg=q.querySelector('.lv-sugg');
     function sync(){M.other=o.value.trim();M.tools=M.tools.filter(function(t){return !t.custom});
       if(M.other){var hits=PL.mig.search(M.other);var exact=hits.filter(function(h){return h.nom.toLowerCase()===M.other.toLowerCase()})[0];
         if(exact&&!M.tools.some(function(t){return t.id===exact.id}))M.tools.push({id:exact.id,name:exact.nom,action:PL.mig.recommend(exact.id),custom:true});
         else if(!exact)M.tools.push({id:'autre',name:M.other,action:'replace',custom:true});
         sg.innerHTML=hits.filter(function(h){return !exact||h.id!==exact.id}).map(function(h){return '<button class="tag" type="button" data-manual data-s="'+esc(h.nom)+'">'+esc(h.nom)+'</button>'}).join('');
         sg.querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){o.value=b.getAttribute('data-s');sync()}})}else sg.innerHTML='';
       M.uses=M.tools.length?true:undefined;z.setAttribute('aria-pressed','false');saveLocal();foot();live()}
     o.oninput=sync},
   ok:function(){var M=MG();return M.uses===false||M.tools.length>0}},
 {id:'toolsplan',cap:'Remplacer : vos données arrivent dans Stabl. Garder : Stabl s’y connecte.',skip:function(){return MG().uses!==true||!MG().tools.length},render:function(){var M=MG();
   return '<div class="eyebrow">Vos outils</div><h1>Que faisons-nous de chacun ?</h1><p class="lv-sub">Nous avons présélectionné le choix le plus courant. Remplacer : nous récupérons vos données dans '+esc(PL.brandName())+'. Garder : '+esc(PL.brandName())+' s’y connecte et vous continuez à l’utiliser.</p>'+
   '<div class="lv-toolplan">'+M.tools.map(function(t,i){return '<div class="lv-tp" style="--i:'+i+'"><span class="ico">'+PL.mig.icon(t.id)+'</span><b class="grow">'+esc(t.name)+'</b>'+
     (function(){var ok=PL.mig.possible(t.id);if(ok.indexOf(t.action)<0)t.action=ok[0];var fx=PL.mig.effect(t.id,t.action);
       return (ok.length>1?'<div class="lv-seg" role="group" aria-label="'+esc(t.name)+'">'+[['replace','Le remplacer par '+esc(PL.brandName())],['integrate','Le garder et le connecter']].map(function(c){return '<button type="button" data-manual data-k="'+i+'" data-a="'+c[0]+'" aria-pressed="'+(t.action===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'
         :'<span class="lv-tp-only">'+(t.action==='replace'?'Remplacé par '+esc(PL.brandName()):'Gardé et connecté')+'</span>')+(fx?'<small class="lv-tp-fx" data-fx="'+i+'">'+esc(fx)+'</small>':'<small class="lv-tp-fx" data-fx="'+i+'"></small>')})()+'</div>'}).join('')+'</div>'},
   bind:function(q){var M=MG();q.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){var t=M.tools[+b.getAttribute('data-k')];t.action=b.getAttribute('data-a');
     q.querySelectorAll('[data-k="'+b.getAttribute('data-k')+'"]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});var fx=q.querySelector('[data-fx="'+b.getAttribute('data-k')+'"]');if(fx)fx.textContent=PL.mig.effect(t.id,t.action);saveLocal();foot();live()}})},
   ok:function(){return true},leave:function(){var M=MG();M.plan=PL.mig.plan(M);saveLocal();return Promise.resolve()}},
 {id:'recuperer',cap:'Un essai à blanc d’abord : rien n’est enregistré sans votre accord, rien n’est modifié chez l’ancien logiciel.',skip:function(){return MG().uses!==true||!replacing().length},render:function(){var M=MG(),R=replacing(),web=R.some(function(t){return ['excel','papier','autre'].indexOf(t.id)<0});
   if(M.job_id&&M.etat==='termine')return '<div class="eyebrow">Vos données</div><h1>Récupération terminée.</h1><div class="lv-bilan-box" style="max-width:560px"><div class="lv-dots" style="padding:12px"><i></i><i></i><i></i></div></div>';
   return '<div class="eyebrow">Vos données</div><h1>Récupérons vos données de '+esc(names(R))+'.</h1><p class="lv-sub">Notre outil de migration fait le travail pour vous, avec un essai à blanc avant d’enregistrer. Rien n’est modifié dans votre ancien logiciel.</p>'+
   '<div class="ob-move"><div class="src">'+R.slice(0,3).map(function(t){return '<span>'+PL.mig.icon(t.id)+esc(t.name)+'</span>'}).join('')+'</div><div class="ob-pipe" aria-hidden="true"><i>'+ICON('members')+'</i><i>'+ICON('horse')+'</i><i>'+ICON('invoice')+'</i><i>'+ICON('planning')+'</i></div><div class="dst">'+PL.brandLogo(38,'#fff')+'</div></div>'+
   '<div class="ob-what">'+['Adhérents et familles','Chevaux et propriétaires','Forfaits et cartes','Factures et soldes','Planning des reprises','Documents'].map(function(w,i){return '<span style="--i:'+i+'">'+ICON('checkc','sm')+w+'</span>'}).join('')+'</div>'+
   (web?'<div class="lv-f" style="max-width:560px;margin-bottom:18px"><label class="lv-fl"><span>Adresse de votre ancien logiciel <span class="lv-hint">facultatif</span></span><input class="in" id="ob-addr" value="'+esc(M.adresse||'')+'" placeholder="https://…" inputmode="url" maxlength="300"></label></div>':'')+
   '<div class="lv-opts two">'+[['now','Lancer la récupération maintenant','Comptez dix minutes, vous pouvez la reprendre plus tard.','import'],['later','Plus tard','Une étape de votre liste de démarrage.','clock']].map(function(o,i){return '<button class="lv-opt row" data-w="'+o[0]+'" aria-pressed="'+(M.when===o[0])+'" style="--i:'+i+'"><span class="ico">'+ICON(o[3])+'</span><span><b>'+o[1]+'</b><br><small>'+o[2]+'</small></span>'+tick()+'</button>'}).join('')+'</div>'},
   bind:function(q){var M=MG(),a=q.querySelector('#ob-addr');if(a)a.oninput=function(){M.adresse=a.value.trim();saveLocal()};
     var box=q.querySelector('.lv-bilan-box');if(box)PL.mig.job(M.job_id).then(function(j){box.innerHTML=PL.mig.bilanHTML(j)},function(){box.innerHTML='<div class="lv-msg ok">'+ICON('checkc','sm')+'<span>Vos données ont été envoyées. Le bilan détaillé sera dans votre liste de démarrage.</span></div>'});
     q.querySelectorAll('[data-w]').forEach(function(b){b.onclick=function(){M.when=b.getAttribute('data-w');q.querySelectorAll('[data-w]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});saveLocal();foot();live();
       if(M.when==='later'){setTimeout(next,280);return}
       var R=replacing();persist();PL.mig.open({source:R[0].id,adresse:M.adresse,outils:R.map(function(t){return t.id}),retour:location.origin+'/configuration',title:'Depuis '+names(R)}).then(function(v){
         M.etat=v.etat;if(v.job_id)M.job_id=v.job_id;saveLocal();persist();draw()},function(e){
         if(e&&e.unavailable){M.when='later';saveLocal();toastLocal('La récupération guidée arrive très bientôt : elle vous attend dans votre liste de démarrage.');draw();return}toastLocal(PL.msg(e))})}})},
   ok:function(){var M=MG();return !!M.when||M.etat==='termine'}},
 {id:'finances',cap:'Les bons taux de TVA et les mentions légales sont posés sur chaque facture, sans y penser.',render:function(){
   if(A.online_payments===undefined)A.online_payments=true;if(A.accountant===undefined)A.accountant=false;
   if(A.vat_regime===undefined)A.vat_regime=(A.kind==='association'||A.legal_form==='association')?'association_exoneree':'';
   var pm=A.pay_methods||[],MP=[['cheque','Chèques'],['especes','Espèces'],['virement','Virements'],['ancv','Chèques-vacances'],['cb','Carte sur place'],['prelevement','Prélèvements']];
   return '<div class="eyebrow">Finances</div><h1>Paiements et factures</h1><p class="lv-sub">Nous avons mis le choix le plus courant. Un clic pour changer, sinon continuez.</p><div class="ob-blocks">'+
   '<div class="ob-block" style="--i:0"><h3>'+ICON('card')+'Paiement en ligne</h3><p>Carte et prélèvement SEPA par Stripe : l’argent arrive sur le compte du club, les relances partent toutes seules. Seulement les frais de Stripe par paiement.</p>'+
     pills([[true,'Oui, je l’active','card','Conseillé'],[false,'Pas pour le moment','clock']],A.online_payments,'data-op')+
     '<div class="ob-reveal on"><div class="lv-hint" style="margin-bottom:8px;font-size:13.5px">Ce que vous acceptez aujourd’hui</div><div class="hrow wrap" style="--g:8px">'+MP.map(function(m){return '<button class="ob-pill sm lv-pm" data-manual data-v="'+m[0]+'" aria-pressed="'+(pm.indexOf(m[0])>=0)+'">'+m[1]+'</button>'}).join('')+'</div></div></div>'+
   '<div class="ob-block" style="--i:1"><h3>'+ICON('percent')+'TVA</h3><p>Pour les bons taux sur chaque facture. Dans le doute, votre comptable pourra corriger.</p>'+
     pills([['normal','Assujetti'],['franchise','Franchise en base (293 B)'],['association_exoneree','Association exonérée'],['','Je ne sais pas']],A.vat_regime,'data-vat','sm')+'</div>'+
   '<div class="ob-block" style="--i:2"><h3>'+ICON('accounting')+'Expert-comptable</h3><p>Il accède aux factures, au FEC et aux PDF, sans voir le reste.</p>'+
     pills([[true,'J’en ai un','user'],[false,'Je m’en occupe','check']],A.accountant,'data-acc')+
     '<div class="ob-reveal lv-acc'+(A.accountant?' on':'')+'"><div class="lv-f"><label class="lv-fl"><span>Son e-mail <span class="lv-hint">il recevra une invitation</span></span><input class="in" type="email" id="ob-acc" value="'+esc(A.accountant_email||'')+'" placeholder="cabinet@exemple.fr" inputmode="email"></label></div></div></div>'+
   '</div>'},
   bind:function(q){
     var grp=function(attr,key,parse,after){q.querySelectorAll('['+attr+']').forEach(function(b){b.onclick=function(){A[key]=parse(b.getAttribute(attr));q.querySelectorAll('['+attr+']').forEach(function(x){x.setAttribute('aria-pressed',x===b)});saveLocal();foot();live();if(after)after()}})};
     var bool=function(v){return v==='true'};
     grp('data-op','online_payments',bool);grp('data-vat','vat_regime',function(v){return v});
     grp('data-acc','accountant',bool,function(){var r=q.querySelector('.lv-acc');r.classList.toggle('on',!!A.accountant);if(A.accountant)setTimeout(function(){q.querySelector('#ob-acc').focus()},120)});
     multi(q,'pay_methods','.lv-pm');var i=q.querySelector('#ob-acc');i.oninput=function(){A.accountant_email=i.value.trim();saveLocal();foot()}},
   ok:function(){return A.online_payments!==undefined&&A.vat_regime!==undefined&&A.accountant!==undefined&&(!A.accountant||!A.accountant_email||/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(A.accountant_email))}},
 {id:'push',cap:'Facultatif. Vous pourrez l’activer plus tard sur chaque appareil, dans Réglages, Notifications.',skip:function(){return !(window.PL&&PL.push)},render:function(){
   return '<div class="eyebrow">Sur ce téléphone</div><h1>Recevoir les rappels sur ce téléphone</h1><p class="lv-sub">« Rentrer Caramel au box à 16 h 30 », les soins à faire, les reprises du lendemain : le rappel s’affiche sur l’écran, même quand Stabl est fermé. Gratuit.</p>'+
   '<div class="lv-opts two">'+[['on','Activer sur ce téléphone','Le téléphone vous demandera l’autorisation. Sur iPhone, ajoutez d’abord Stabl à l’écran d’accueil.','bell'],['later','Plus tard','Rien ne change, vous recevez vos rappels par e-mail.','clock']].map(function(o,i){return '<button class="lv-opt row" data-pu="'+o[0]+'" aria-pressed="'+(A.push_choice===o[0])+'" style="--i:'+i+'"><span class="ico">'+ICON(o[3])+'</span><span><b>'+o[1]+'</b><br><small>'+o[2]+'</small></span>'+tick()+'</button>'}).join('')+'</div><p class="lv-hint" data-pust style="margin-top:12px"></p>'},
   bind:function(q){var st=q.querySelector('[data-pust]');
     function show(){try{PL.push.status().then(function(s){if(!st)return;st.textContent=s.subscribed?'Activées sur cet appareil.':s.needsInstall?'Sur cet iPhone, ajoutez d’abord Stabl à l’écran d’accueil, puis ouvrez-le depuis son icône.':!s.supported?'Ce navigateur ne reçoit pas de notifications : vous recevrez vos rappels par e-mail.':s.permission==='denied'?'Notifications bloquées dans les réglages du téléphone.':''}).catch(function(){})}catch(e){}}show();
     q.querySelectorAll('[data-pu]').forEach(function(b){b.onclick=function(){A.push_choice=b.getAttribute('data-pu');q.querySelectorAll('[data-pu]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});saveLocal();foot();
       if(A.push_choice==='later'){setTimeout(next,280);return}
       var sh=PL.push.sheet(),t=setInterval(function(){if(!sh||!sh.isConnected){clearInterval(t);show()}},700)}})},
   ok:function(){return true}},
 {id:'recap',cap:'Tout est prêt. Un clic et votre espace est créé.',render:function(){var acts=(A.activities||[]).map(function(a){return (ACTS.filter(function(x){return x[0]===a})[0]||[0,a])[1]});
   var k=(KINDS.filter(function(x){return x[0]===A.kind})[0]||[0,'Structure'])[1];
   var items=[['stable','Votre espace',[esc(A.name||''),k,A.address&&A.address.city?esc(A.address.city):null].filter(Boolean)],
     ['grid','Écrans activés',(function(){var st=SCR(),n=P.setup.count(st,'gerant');return [n+' écrans dans votre menu'].concat(st.notify.length?['Prévenu pour : '+esc(st.notify.map(function(k){return (P.setup.soon.filter(function(x){return x[0]===k})[0]||[0,k])[1]}).join(', '))]:[])})()],
     ['tag','Forfaits préparés',forfaitsPreview()],
     ['import','Vos outils',(function(){var M=MG(),R=replacing(),I=M.tools.filter(function(t){return t.action==='integrate'}),out=[];
       if(!M.uses||!M.tools.length)return ['Saisie guidée, chevaux et adhérents'];
       if(R.length)out.push((M.etat==='termine'?'Données reprises de ':'Reprise des données de ')+esc(names(R)));if(I.length)out.push('Connexion à '+esc(names(I)));return out})()],
     ['accounting','Finances',[A.accountant?(A.accountant_email?'Invitation à '+esc(A.accountant_email):'Comptable à inviter'):'Exports FEC et CSV disponibles',A.online_payments?'Paiement en ligne à activer':'Encaissements manuels']]];
   return '<div class="eyebrow">C’est prêt</div><h1>Voici votre '+esc(PL.brandName())+' sur mesure.</h1><p class="lv-sub">Vérifiez d’un coup d’œil. Tout reste modifiable ensuite dans les réglages.</p>'+
   '<div class="lv-recap">'+items.map(function(it,i){return '<div class="card" style="--i:'+i+'"><span class="ico">'+ICON(it[0])+'</span><h3>'+it[1]+'</h3><ul>'+it[2].map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>'}).join('')+'</div>'},
   bind:function(){},ok:function(){return true},cta:'Créer mon espace'}
];
/* ---------- Écrans du club : préparés d'après les réponses, réglables écran par écran (P.setup) ---------- */
function scrSig(){return JSON.stringify([A.kind,(A.activities||[]).slice().sort(),A.staff,A.horses])}
function SCR(){var c=A.screens;if(c&&c.sig===scrSig()&&c.off)return c;
  var pf={poney_club:'poney',ecurie_pension:'pension',ecurie_proprietaires:'pension'}[A.kind]||'simple',st=P.setup.fromProfile(pf,c?!!c.hw:false),act=A.activities||defAct(),has=function(x){return act.indexOf(x)>=0};
  var lessons=has('cours')||has('particuliers')||has('baby')||coach(),pension=has('pensions')||has('demi_pensions')||has('location_box')||A.kind==='ecurie_pension'||A.kind==='ecurie_proprietaires';
  P.setup.setOn(st,'planning',lessons);P.setup.setOn(st,'cours',lessons);P.setup.answer(st,'pensions',pension?1:0);P.setup.setOn(st,'adh-demipension',has('demi_pensions'));
  P.setup.setOn(st,'competitions',has('concours'));P.setup.answer(st,'shop',has('stages')||has('anniversaires')||has('vente')?1:0);P.setup.answer(st,'coach',has('particuliers')||coach()?1:0);
  P.setup.setOn(st,'elevage',has('elevage'));P.setup.setOn(st,'ventes',has('vente')||has('elevage'));
  if(A.staff!=null)P.setup.answer(st,'staff',+A.staff||0);if(A.horses!=null)st.ans.horses=+A.horses;
  if(coach())['ecurie3d','alimentation','entretien','pensions','equipe'].forEach(function(x){P.setup.setOn(st,x,false)});
  if(A.kind==='poney_club'||has('baby'))st.feats.poneys=1;
  if(c&&c.notify)st.notify=c.notify.slice();
  st.sig=scrSig();A.screens=st;return st}
function saveScr(st){A.screens=st;saveLocal()}
function defAct(){var m={ecurie_pension:['pensions','demi_pensions','location_box'],ecurie_proprietaires:['pensions','location_box','particuliers'],coach_independant:['particuliers','concours'],poney_club:['cours','baby','stages','anniversaires'],association:['cours','stages','concours']};return (m[A.kind]||['cours','particuliers','pensions','stages','concours']).slice()}
function forfaitsPreview(){var a=A.activities||[],out=[];if(a.indexOf('cours')>=0||coach())out.push('Carte 10 séances');if(a.indexOf('cours')>=0)out.push('Forfait annuel 1 h par semaine');if(a.indexOf('pensions')>=0||/ecurie/.test(A.kind||''))out.push('Pension box et pension pré');if(a.indexOf('demi_pensions')>=0)out.push('Demi-pension');if(a.indexOf('stages')>=0)out.push('Stage à la journée');return out.length?out:['Vos tarifs, à saisir']}
function picked(){var a=A.address||{};return '<div class="lv-msg ok" style="margin-top:4px">'+ICON('checkc','sm')+'<span><b>'+esc(A.name||'')+'</b>, '+esc([a.line1,[a.zip,a.city].filter(Boolean).join(' ')].filter(Boolean).join(', '))+(A.legal_form?' · '+esc(LF[A.legal_form]||A.legal_form):'')+'</span></div>'}
var LF={association:'Association',ei:'Entreprise individuelle',eurl:'EURL',sarl:'SARL',sas:'SAS',sasu:'SASU',earl:'EARL',gaec:'GAEC',scea:'SCEA',autre:'Autre forme'};

/* ---------- Aperçu en direct ---------- */
var MENU_ACT={cours:['Planning des reprises','planning'],particuliers:['Cours particuliers','coach'],pensions:['Pensions','stable'],demi_pensions:['Demi-pensions','swap'],concours:['Concours','trophy'],stages:['Stages','ticket'],
  location_box:['Boxes','key'],balades:['Balades','route'],baby:['Baby poney','child'],anniversaires:['Anniversaires','gift'],vente:['Vente de chevaux','tag'],elevage:['Élevage','heart']};
var shown={};
function live(){if(!el)return;var box=el.querySelector('.ob-live');if(!box)return;var s=cur();
  var nm=(A.name||'').trim(),city=A.address&&A.address.city,ini=(nm.replace(/^(écurie|ecurie|centre équestre|poney[- ]club|club|haras|domaine)\s+(du|de la|des|de|d’|d')?\s*/i,'')||nm||'?').charAt(0).toUpperCase();
  var menu=[['Tableau de bord','today']].concat((A.activities||[]).map(function(a){return MENU_ACT[a]}).filter(Boolean)).concat(coach()?[['Mes élèves','members']]:[['Chevaux','horse'],['Adhérents','members']]).concat([['Facturation','invoice']]);
  var M=MG(),R=replacing(),I=M.tools.filter(function(t){return t.action==='integrate'});
  var kp=coach()?[['members','Élèves'],['horses','Chevaux']]:[['horses','Chevaux'],['boxes','Boxes'],['members','Cavaliers']];
  var data=M.uses===false?'<span class="ob-chip acc">Saisie guidée</span><span class="ob-chip">Import Excel possible</span>':
    (M.tools.length?(R.length?R.slice(0,2).map(function(t){return '<span class="ob-chip">'+esc(t.name)+'</span>'}).join('')+'<span class="ob-arrow"></span><span class="ob-chip ok">'+(M.etat==='termine'?'Repris':'Stabl')+'</span>':'')+
      (I.length?'<div style="width:100%;margin-top:6px">'+I.slice(0,3).map(function(t){return '<span class="ob-chip acc">'+ICON('plug','sm')+esc(t.name)+'</span>'}).join(' ')+'</div>':''):'<span class="ob-empty">À la prochaine question</span>');
  var win='<div class="ob-win"><div class="ob-win-bar"><i></i><i></i><i></i><span>'+esc(nm?('app.stablapp.fr · '+nm):'app.stablapp.fr')+'</span></div><div class="ob-win-in">'+
    '<div class="ob-win-side"><div class="ob-club"><span class="av'+(shown.ini!==ini?' pop':'')+'">'+esc(ini)+'</span><span><b>'+esc(nm||'Votre club')+'</b><small>'+esc(city||((KINDS.filter(function(k){return k[0]===A.kind})[0]||[0,''])[1])||'')+'</small></span></div>'+
      menu.map(function(m,i){var isNew=!shown.menu||!shown.menu[m[0]];return '<div class="ob-mi'+(i===0?' on':'')+(isNew&&shown.menu?' new':'')+'">'+ICON(m[1])+esc(m[0])+'</div>'}).join('')+'</div>'+
    '<div class="ob-win-main"><div class="ob-hi">Bonjour '+esc((PL.user&&PL.user.first)||'')+'<small>'+(nm?esc(nm)+(city?' · '+esc(city):''):'Votre tableau de bord')+'</small></div>'+
      '<div class="ob-kpis">'+kp.map(function(k){return '<div class="ob-kpi"><b data-k="'+k[0]+'">'+(A[k[0]]!=null&&A[k[0]]!==''?A[k[0]]:'·')+'</b><small>'+k[1]+'</small></div>'}).join('')+'</div>'+
      '<div class="ob-card"><h5>'+ICON('import')+'Vos données</h5><div class="ob-flow">'+data+'</div></div>'+
      '<div class="ob-card"><h5>'+ICON('card')+'Encaissements</h5><div class="ob-row"><span>Paiement en ligne</span><span class="ob-tg'+(A.online_payments?' on':'')+'"></span></div><div class="ob-row"><span>Factures conformes'+(A.vat_regime==='franchise'?' (293 B)':A.vat_regime==='association_exoneree'?' (exonérées)':'')+'</span><span class="ob-tg'+(A.vat_regime!==undefined?' on':'')+'"></span></div>'+(A.accountant?'<div class="ob-row"><span>Accès comptable</span><span class="ob-tg on"></span></div>':'')+'</div>'+
    '</div></div></div>';
  var lab='<div class="ob-live-lab"><span class="dot"></span>Votre '+esc(PL.brandName())+', en direct</div>';
  var keep=box.querySelector('.ob-win');
  if(!keep)box.innerHTML=lab+win+'<p class="ob-live-cap"></p>';
  else{var tmp=document.createElement('div');tmp.innerHTML=win;box.replaceChild(tmp.firstChild,keep);box.querySelector('.ob-win').style.animation='none'}
  box.querySelector('.ob-live-cap').textContent=s.cap||'';
  shown.ini=ini;shown.menu={};menu.forEach(function(m){shown.menu[m[0]]=1})}
var savedT=0;function flashSaved(){if(!el)return;var s=el.querySelector('.ob-saved');if(!s)return;s.classList.add('on');clearTimeout(savedT);savedT=setTimeout(function(){s.classList.remove('on')},1600)}

/* ---------- Comportements ---------- */
function single(q,key,auto){q.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){A[key]=b.getAttribute('data-v');q.querySelectorAll('[data-v]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});saveLocal();foot();live();if(auto)setTimeout(next,280)}})}
function multi(q,key,sel){q.querySelectorAll(sel).forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-v'),l=(A[key]||[]).slice(),i=l.indexOf(v);if(i<0)l.push(v);else l.splice(i,1);A[key]=l;b.setAttribute('aria-pressed',i<0);saveLocal();foot();live()}})}
function bindNums(q,defs){defs=defs||{};q.querySelectorAll('.lv-num input').forEach(function(i){var k=i.id.slice(3);if(A[k]==null&&defs[k]!=null)A[k]=defs[k];
  i.oninput=function(){var v=parseInt(i.value.replace(/\D/g,''),10);A[k]=isNaN(v)?null:Math.min(v,99999);saveLocal();live()};i.onfocus=function(){i.select()}});
  q.querySelectorAll('[data-m],[data-p]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-m')||b.getAttribute('data-p'),i=q.querySelector('#ob-'+k),v=(parseInt(i.value,10)||0)+(b.hasAttribute('data-p')?1:-1);v=Math.max(0,v);i.value=v;A[k]=v;saveLocal();live()}})}
function visible(){return STEPS.filter(function(s){return !(s.skip&&s.skip())})}
function cur(){var v=visible();if(stepIdx>=v.length)stepIdx=v.length-1;return v[stepIdx]}
function foot(){if(!el)return;var s=cur(),f=el.querySelector('.lv-ob-foot');if(!f)return;f.style.display=s.noFoot?'none':'';var b=f.querySelector('[data-next]');if(b){b.disabled=s.ok?!s.ok():false;b.querySelector('.lv-bt').textContent=s.cta||'Continuer'}
  var bk=f.querySelector('[data-back]');if(bk)bk.style.visibility=stepIdx>0?'visible':'hidden'}
function rail(){var v=visible(),n=v.length-1,r=el.querySelector('.ob-rail');if(!r)return;var h='';for(var i=1;i<=n;i++)h+='<i class="'+(i<stepIdx?'done':i===stepIdx?'cur':'')+'"></i>';r.innerHTML=h;
  r.setAttribute('aria-valuenow',String(stepIdx));r.setAttribute('aria-valuemax',String(n));el.querySelector('.lv-ob-step').textContent=stepIdx?(stepIdx+' / '+n):''}
var swapping=false;
/* au « Continuer » : la question sort (glisse et s'efface), la suivante entre élément par élément */
function draw(){var body=el.querySelector('.lv-ob-body'),old=body.querySelector('.lv-q');
  if(old&&!P.RM&&!swapping){swapping=true;old.classList.add(dir==='back'?'out-back':'out');setTimeout(function(){swapping=false;paint()},230);return}paint()}
function paint(){var s=cur();rail();
  var body=el.querySelector('.lv-ob-body');body.innerHTML='<div class="lv-q '+dir+'" data-step="'+s.id+'">'+s.render()+'</div>';body.scrollTop=0;
  var q=body.querySelector('.lv-q');if(s.bind)s.bind(q);foot();live();
  var first=q.querySelector('input.in');if(first&&!PL.isTouch())setTimeout(function(){var a=document.activeElement;if(!a||a===document.body||!q.contains(a))first.focus()},80)}
function persist(){if(!PL.clubId)return Promise.resolve();return PL.put('/api/onboarding',{answers:A,step:cur().id}).catch(function(){})}
function next(){if(swapping)return;var s=cur();if(s.ok&&!s.ok())return;var go=function(){var v=visible();if(stepIdx>=v.length-1){finish();return}stepIdx++;dir='fwd';saveLocal();persist();draw()};
  if(s.leave){var b=el.querySelector('[data-next]');if(b){b.classList.add('busy');b.disabled=true}s.leave().then(function(){if(b)b.classList.remove('busy');go()},function(e){if(b){b.classList.remove('busy');b.disabled=false}toastLocal(PL.msg(e))})}else go()}
function back(){if(stepIdx>0){stepIdx--;dir='back';saveLocal();draw()}}
function toastLocal(m){var t=el.querySelector('.lv-ob-msg');if(!t){t=document.createElement('div');t.className='lv-ob-msg';t.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:25;max-width:min(92vw,520px)';el.appendChild(t)}t.innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(m)+'</span></div>';setTimeout(function(){t.innerHTML=''},6000)}

/* le club est créé dès que le nom est connu, pour enregistrer l'avancement côté serveur */
function ensureClub(){if(PL.clubId)return PL.patch('/api/onboarding/club',{name:A.name,siret:A.siret&&A.siret.length===14?A.siret:undefined,address:A.address}).catch(function(){}).then(function(){return persist()});
  return PL.post('/api/clubs',{name:A.name,kind:A.kind||'centre',siret:A.siret||undefined,accept_cgv:!!A.cgv,legal_version:A.cgv||undefined}).then(function(r){var c=r.club||r;PL.clubId=c.id||c.club_id;
    return PL.post('/api/me/club',{club_id:PL.clubId}).catch(function(){}).then(function(){return persist()})},
    function(e){if(e.unavailable)throw PL.err(0,'unavailable','La création de club n’est pas encore disponible sur ce serveur. Réessayez dans quelques minutes.');throw e})}

/* ---------- Fin : le serveur configure le club, la silhouette se dessine pendant ce temps ---------- */
function finish(){var L=[['Création de votre espace'],['Activation des écrans utiles'],['Préparation des forfaits types'],[coach()?'Préparation de votre agenda':'Ajout de vos installations'],['Modèles de contrats et rappels de soins'],['Votre liste de démarrage']];
  var B=window.BRAND||{},path=B.path||'';
  var ov=document.createElement('div');ov.className='ob-build';ov.setAttribute('role','status');
  ov.innerHTML='<div><div class="ob-ring"><svg class="r" viewBox="0 0 148 148"><defs><linearGradient id="obg" x1="0" x2="1"><stop offset="0" stop-color="#6d8bff"/><stop offset="1" stop-color="#4fd394"/></linearGradient></defs><circle class="bg" cx="74" cy="74" r="70"/><circle class="fg" cx="74" cy="74" r="70"/></svg>'+
    '<div class="h">'+(path?'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+path+'"/></svg>':PL.brandLogo(80,'#fff'))+'</div></div>'+
    '<h1>Nous préparons '+esc(A.name||'votre club')+'.</h1><p>Quelques secondes.</p><div class="ob-steps">'+L.map(function(l,i){return '<div class="li" data-i="'+i+'"><span class="c"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span>'+l[0]+'</span></div>'}).join('')+'</div></div>';
  el.appendChild(ov);
  var rows=ov.querySelectorAll('.ob-steps .li'),ring=ov.querySelector('.fg'),k=0,doneReq=false,failed=null;
  var setRing=function(p){ring.style.strokeDashoffset=String(440-440*p)};
  var iv=setInterval(function(){if(k<rows.length){rows[k].classList.add('on');if(k){rows[k-1].classList.remove('on');rows[k-1].classList.add('done')}k++;setRing(Math.min(.92,k/rows.length*.92))}
    else if(doneReq){clearInterval(iv);rows[rows.length-1].classList.remove('on');rows[rows.length-1].classList.add('done');setRing(1);setTimeout(end,500)}},P.RM?40:430);
  var p=(PL.clubId?Promise.resolve():ensureClub()).then(function(){return PL.post('/api/onboarding/complete',{answers:A})}).then(function(r){PL.onbResult=r;
    var st=SCR();try{P.setup.apply(st,{save:false})}catch(e){}
    return PL.put('/api/onboarding/modules',{modulesOff:P.setup.modulesOff(st)}).catch(function(){}).then(function(){return r})}).then(function(r){
    var inv=A.accountant&&A.accountant_email?PL.post('/api/invitations',{email:A.accountant_email,role:'accountant'}).then(function(){PL.accountantInvited=true},function(){}):Promise.resolve();
    return inv}).then(function(){doneReq=true},function(e){failed=e;doneReq=true});
  function end(){if(failed){ov.remove();var body=el.querySelector('.lv-ob-body');el.querySelector('.lv-ob-foot').style.display='none';body.innerHTML='<div class="lv-q fwd"><div class="lv-big-ico" style="background:var(--bad-pale);color:var(--bad)">'+ICON('alert')+'</div><h1>La configuration n’a pas abouti.</h1><p class="lv-sub">'+esc(PL.msg(failed))+'</p><button class="btn pri lg" data-retry>'+ICON('refresh','sm')+'Réessayer</button></div>';body.querySelector('[data-retry]').onclick=function(){el.querySelector('.lv-ob-foot').style.display='';finish()};return}
    ov.querySelector('h1').textContent=(A.name||'Votre club')+' est prêt.';ov.querySelector('p').textContent='On vous ouvre votre espace.';sparkle(ov.querySelector('.ob-ring'));
    try{localStorage.removeItem(LS)}catch(e){}PL.freshOnboarding=true;setTimeout(function(){PL.start()},P.RM?200:1300)}}
function sparkle(at){if(P.RM||!at)return;for(var i=0;i<22;i++){var s=document.createElement('i');s.className='ob-spark';var a=Math.random()*Math.PI*2,d=80+Math.random()*120;
  s.style.cssText='left:'+(at.offsetWidth/2)+'px;top:'+(at.offsetHeight/2)+'px;--dx:'+Math.cos(a)*d+'px;--dy:'+Math.sin(a)*d+'px;animation-delay:'+(Math.random()*.25)+'s;background:'+(i%3?'#a9bcff':'#4fd394');at.appendChild(s)}}
PL.obSparkle=sparkle;

function sandbox(){var b=el.querySelector('[data-sandbox]');b.disabled=true;b.querySelector('b').textContent='Préparation du club d’exemple…';
  PL.createSandbox().then(function(){try{localStorage.removeItem(LS)}catch(e){}PL.start()},function(e){b.disabled=false;b.querySelector('b').textContent='Explorer avec des données d’exemple';toastLocal(PL.msg(e))})}

/* ---------- Entrée ---------- */
PL.onboarding=function(o){o=o||{};loadLocal();if(o.answers&&Object.keys(o.answers).length)A=Object.assign({},A,o.answers);
  if(PL.migReturn){var M=MG();M.etat=PL.migReturn.etat;if(PL.migReturn.job)M.job_id=PL.migReturn.job;if(M.etat!=='termine'&&!M.when)M.when='later';o.step='recuperer';PL.migReturn=null;saveLocal()}
  if(o.answers&&o.answers.migration&&typeof o.answers.migration!=='object')delete A.migration;
  /* anciennes étapes (avant le 28/11) : on retombe sur l'écran qui les regroupe */
  var OLD={installations:'sizes',disciplines:'activities',uses:'tools',accountant:'finances',payments:'finances',vat:'finances'};if(o.step&&OLD[o.step])o.step=OLD[o.step];
  if(o.step){var v=visible(),i=v.map(function(s){return s.id}).indexOf(o.step);if(i>0)stepIdx=i}
  if(o.skipHello&&stepIdx===0)stepIdx=1;
  document.body.classList.add('lv-booting');document.title='Configuration · '+PL.brandName();
  var r=document.getElementById('lv-root');if(!r){r=document.createElement('div');r.id='lv-root';document.body.appendChild(r)}r.innerHTML='<div class="lv-ob v2"><header class="lv-ob-top">'+PL.brandHTML(26)+'<div class="ob-rail" role="progressbar" aria-label="Avancement" aria-valuemin="0"></div><span class="lv-ob-step"></span><span class="ob-saved">'+ICON('checkc','sm')+'Enregistré</span></header><main class="lv-ob-body"></main>'+
    '<footer class="lv-ob-foot"><button class="btn ghost" data-back>'+ICON('back','sm')+'Retour</button><span class="grow"></span><span class="lv-kbd">Appuyez sur Entrée</span><button class="btn pri" data-next><span class="lv-spin"></span><span class="lv-bt">Continuer</span></button></footer></div>';
  el=r.firstChild;el.querySelector('[data-next]').onclick=next;el.querySelector('[data-back]').onclick=back;
  el.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.target.closest('button,[data-find]')&&e.target.id!=='ob-siret'){e.preventDefault();next()}});
  draw()};
PL.onbAnswers=function(){return A};
})();
