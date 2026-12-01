/* Stabl · page d’accueil v5. Onglets des fonctionnalités, espaces, chat Stabl AI, tarifs, FAQ, formulaire de rappel, apparitions. */
(function(){
'use strict';
var D=document,R=D.documentElement,$=function(s,c){return (c||D).querySelector(s)},$$=function(s,c){return [].slice.call((c||D).querySelectorAll(s))};
var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
var I=function(n){return window.ICON(n)};
var SH='shots/';
var BASE=$('.pg').getAttribute('data-demo'),APP=$('.pg').getAttribute('data-app');
var MAIL='contact@stablapp.fr';
function demo(r){return 'href="'+BASE+'#'+r+'" target="_blank" rel="noopener"'}
/* espaces insécables, comme le build */
function nb(h){return ('>'+h+'<').replace(/>([^<]+)</g,function(m,t){return '>'+t.replace(/(\d) (\d{3})(?!\d)/g,'$1\u202f$2').replace(/ ([:;?!%€»])/g,' $1').replace(/« /g,'« ')+'<'}).slice(1,-1)}
function put(el,h){el.innerHTML=nb(h)}
function fr(n){return n.toLocaleString('fr-FR')}
R.classList.add('js');

/* ---------- iPhone ---------- */
var IOS='<svg viewBox="0 0 78 13" aria-hidden="true"><rect x="0" y="8" width="3.2" height="4.6" rx=".9"/><rect x="4.9" y="5.6" width="3.2" height="7" rx=".9"/><rect x="9.8" y="3" width="3.2" height="9.6" rx=".9"/><rect x="14.7" y=".4" width="3.2" height="12.2" rx=".9"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M24.4 4.7a11.2 11.2 0 0 1 15.6 0"/><path d="M27.4 7.7a7 7 0 0 1 9.6 0"/></g><circle cx="32.2" cy="10.8" r="1.6"/><rect x="48.5" y=".9" width="24.5" height="11.6" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="50.2" y="2.6" width="21.1" height="8.2" rx="2.2"/><path d="M74.6 4.8v3.8c.8-.3 1.4-1 1.4-1.9s-.6-1.6-1.4-1.9z" opacity=".45"/></svg>';
function tel(n,alt,o){o=o||{};var lz=o.vite?'':' loading="lazy"',ims;
  if(o.duo)ims='<img class="only-l" src="'+SH+n+'.webp" width="786" height="1704" alt="'+(alt||'')+'"'+lz+'><img class="only-d" src="'+SH+n+'-dark.webp" width="786" height="1704" alt="" loading="lazy">';
  else ims='<img src="'+SH+n+'.webp" width="786" height="1704" alt="'+(alt||'')+'"'+lz+'>';
  return '<figure class="ip'+(o.duo?' duo':'')+(o.k?' '+o.k:'')+'"><i class="ip-b b1"></i><i class="ip-b b2"></i><i class="ip-b b3"></i><i class="ip-b b4"></i><div class="ip-c"><div class="ip-f"><div class="ip-s">'+ims+'<div class="ip-st"><span>9:41</span>'+IOS+'</div><i class="ip-di"></i><i class="ip-h"></i><i class="ip-gl"></i></div></div></div></figure>'}
$$('[data-ip]').forEach(function(e){e.outerHTML=tel(e.dataset.ip,e.dataset.alt,{duo:e.dataset.duo,vite:e.dataset.vite,k:e.dataset.k})});
function barre(){return '<div class="nf-bar"><i></i><i></i><i></i><span>'+I('lock')+'app.stablapp.fr</span></div>'}

/* ---------- Ce que fait Stabl : six blocs, on voit où l’on est en défilant ---------- */
/* f : ce que chaque formule apporte dans ce bloc ; v : capture ordinateur ; t : téléphone par-dessus (facultatif) */
var MODS=[
 {id:'planning',page:'planning-reservations',d:'rd',ic:'planning',n:'Planning',s:'Reprises, stages, réservations',h:['Le planning se remplit,','et il ménage vos chevaux.'],
  p:'Reprises, stages, balades et cours particuliers sur toutes vos pistes. Les cavaliers réservent et rattrapent leurs cours depuis leur téléphone.',
  u:[['Réservation en ligne','les cavaliers s’inscrivent, annulent et rattrapent seuls.'],['Montoir composé seul','chaque cavalier a un cheval à son niveau, sans surcharger personne.'],['Liste d’attente','une place se libère, le suivant est prévenu.'],['Agendas synchronisés','Google, Apple ou Outlook, pour chacun.']],
  f:[['Essentiel','planning, réservations, agendas'],['Club','montoir automatique, liste d’attente']],
  r:'planning',v:'g-planning',t:'p-adh-reserver',alt:'Planning de la semaine : reprises, cavaliers, taux de remplissage'},
 {id:'chevaux',page:'chevaux-soins',d:'hz',ic:'horse',n:'Chevaux et soins',s:'Fiches, soins, véto, maréchal',h:['Chaque cheval suivi,','rien n’est oublié.'],
  p:'Une fiche par cheval : identité SIRE, soins, ferrure, travail de la semaine, ration et coûts. Le vétérinaire et le maréchal ont leur propre espace.',
  u:[['Identité complète','SIRE, puce, origines et documents ; vérification IFCE bientôt.'],['Rappels de soins','vaccins, vermifuges, maréchal, dentiste.'],['Charge de travail surveillée','Stabl signale les chevaux au-dessus de leur plafond.'],['Le propriétaire voit tout','journal, soins et factures de son cheval.']],
  f:[['Essentiel','fiches chevaux'],['Club','soins, rappels, véto et maréchal'],['Domaine','élevage et vente de chevaux']],
  r:'chevaux',v:'g-chevaux',t:'p-emp-soins',alt:'Chevaux : liste des chevaux, chevaux à surveiller, coût moyen par cheval'},
 {id:'adherents',page:'adherents',d:'acc',ic:'members',n:'Adhérents',s:'Familles, pensions, contrats',h:['Une famille, un payeur,','tous les cavaliers.'],
  p:'Fiches complètes, inscriptions en ligne, licences FFE suivies, pensions et demi-pensions. Chaque cavalier a son espace sur téléphone.',
  u:[['Inscriptions en ligne','certificat et autorisations déjà joints.'],['Licences FFE suivies','qui est licencié ou non, la liste prête à saisir sur la FFE.'],['Pensions et demi-pensions','le contrat, le cheval et la facture reliés.'],['Contrats signés sur téléphone','modèle rempli, signature, archive.']],
  f:[['Essentiel','fiches, familles, espace cavalier'],['Club','pensions, contrats, coachs et concours']],
  r:'adherents',v:'g-adherents',t:'p-adh-accueil',alt:'Adhérents : cavaliers, inscriptions à valider, licences FFE'},
 {id:'facturation',page:'facturation',d:'mo',ic:'invoice',n:'Finances',s:'Factures, paiements, relances',h:['Les factures du mois,','en un seul geste.'],
  p:'Forfaits, pensions et prestations se facturent seuls, au bon taux de TVA. Carte, prélèvement, chèques-vacances : chaque paiement retrouve sa facture.',
  u:[['Facture électronique prête','obligatoire pour les clubs en septembre 2027.'],['Prélèvement automatique','les pensions passent chaque mois, sans relance.'],['Relances en un clic','le lien de paiement est dans le message.'],['Comptabilité sans ressaisie','TVA par taux, relevé bancaire importé, export FEC.']],
  f:[['Essentiel','factures, facture électronique, carte'],['Club','prélèvement, relances, compta'],['Domaine','comptes séparés par activité']],
  r:'facturation',v:'g-facturation',t:'p-adh-paiements',alt:'Facturation : factures prêtes, encaissements du mois'},
 {id:'equipe',page:'equipe',d:'tm',ic:'team',n:'Équipe',s:'Pointage, tournée, congés',h:['Plannings, pointage et congés,','enfin réunis.'],
  p:'Chaque salarié a sa journée sur son téléphone : la tournée des boxes, les soins, les consignes. Même sans réseau au fond de l’écurie.',
  u:[['Pointage au téléphone','fini les feuilles à recopier.'],['Tournée et soins','box après box, coché sur place.'],['Échéances suivies','diplômes, PSC1, fin de CDD.'],['Heures prêtes pour la paie','export en tableur pour votre comptable.']],
  f:[['Club','appli équipe complète'],['Domaine','rôles et droits sur mesure']],
  r:'equipe',v:'g-equipe',t:'p-emp-pointage',alt:'Équipe : salariés en poste, échéances à traiter'},
 {id:'outils',page:'connecteurs',d:'cr',ic:'plug',n:'Vos outils reliés',s:'Reprise, compta, agendas',h:['Vos anciens outils,','repris ou reliés.'],
  p:'Vous quittez votre ancien logiciel sans rien ressaisir, et Stabl sert ce que vous gardez : votre comptable, vos agendas, Claude et ChatGPT.',
  u:[['Reprise de l’ancien logiciel','Kavalog, Equimondo, Excel : le robot copie tout.'],['Votre comptable servi','export FEC, TVA, relevé bancaire importé (CSV, OFX).'],['Agendas synchronisés','Google, Apple et Outlook, mis à jour seuls.'],['Vos données à vous','export complet du club à tout moment.']],
  f:[['Essentiel','import Excel, agendas'],['Club','reprise faite avec vous, accès comptable'],['Domaine','API, Claude et ChatGPT']],
  r:'connecteurs',v:'g-connecteurs',alt:'Connecteurs : comptabilité, agendas, import'}
];
(function(){var rail=$('#recRail'),ch=$('#recCh');if(!rail)return;
  put(rail,'<p class="rr-t">Les six blocs</p><ol>'+MODS.map(function(m,i){return '<li><a class="d-'+m.d+'" href="#b-'+m.id+'" data-i="'+i+'"><span class="rr-n">'+(i+1)+'</span><span class="rr-i">'+I(m.ic)+'</span><span class="rr-x"><b>'+m.n+'</b><small>'+m.s+'</small></span><i class="rr-p"></i></a></li>'}).join('')+'</ol><a class="rr-cta lien" '+demo('cockpit')+'>Tout voir dans la démo'+I('arrow')+'</a>');
  put(ch,MODS.map(function(m,i){return '<article class="rc d-'+m.d+'" id="b-'+m.id+'" data-i="'+i+'" aria-labelledby="bt-'+m.id+'">'+
    '<div class="rc-t"><p class="rc-k"><span class="rc-n">'+(i+1)+' / 6</span>'+I(m.ic)+m.n+'</p><h3 id="bt-'+m.id+'">'+m.h[0]+' <em>'+m.h[1]+'</em></h3><p class="rc-p">'+m.p+'</p>'+
    '<ul>'+m.u.map(function(u){return '<li>'+I('check')+'<span><b>'+u[0]+'</b> : '+u[1]+'</span></li>'}).join('')+'</ul>'+
    '<div class="rc-pied"><dl class="rc-f">'+m.f.map(function(f){return '<div><dt>'+f[0]+'</dt><dd>'+f[1]+'</dd></div>'}).join('')+'</dl>'+
    '<a class="lien" '+demo(m.r)+'>Voir dans la démo'+I('arrow')+'</a><a class="lien" href="/fonctionnalites/'+m.page+'/">En savoir plus'+I('arrow')+'</a></div></div>'+
    '<div class="rc-v"><figure class="nav-frame">'+barre()+'<div class="crop" style="--dx:240;--dy:0;--dw:1200;--dh:780"><img src="'+SH+m.v+'.webp" width="2160" height="1350" loading="lazy" alt="'+m.alt+'"></div></figure>'+(m.t?tel(m.t,'',{k:'rc-ip'}):'')+'</div></article>'}).join(''));
  var as=$$('a[data-i]',rail),arts=$$('.rc',ch),cur=-1,sec=$('#fonctions');
  function set(i){if(i===cur)return;cur=i;as.forEach(function(a,k){a.classList.toggle('on',k===i);a.classList.toggle('vu',k<i);if(k===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
    sec.className='sec d-'+MODS[i].d+' rec-on';
    /* au téléphone, la barre suit le bloc en cours */
    var a=as[i],ol=a.closest('ol');if(ol&&ol.scrollWidth>ol.clientWidth+4){ol.scrollTo({left:a.parentNode.offsetLeft-16,behavior:RM?'auto':'smooth'})}}
  /* progression dans le bloc en cours */
  var raf=0;function suivi(){raf=0;var mid=innerHeight*.45,best=0;arts.forEach(function(a,k){var r=a.getBoundingClientRect();if(r.top<=mid)best=k});
    set(best);var r=arts[best].getBoundingClientRect(),pr=Math.max(0,Math.min(1,(mid-r.top)/Math.max(1,r.height)));as[best].style.setProperty('--pr',pr.toFixed(3));
    var rs=sec.getBoundingClientRect();sec.classList.toggle('rec-in',rs.top<innerHeight*.5&&rs.bottom>innerHeight*.5)}
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(suivi)},{passive:true});addEventListener('resize',suivi);suivi();
  as.forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();var t=arts[+a.dataset.i],y=t.getBoundingClientRect().top+scrollY-(innerWidth<=1100?140:110);
    scrollTo({top:y,behavior:RM?'auto':'smooth'});history.replaceState(null,'','#b-'+MODS[+a.dataset.i].id)})})})();

/* ---------- Un espace pour chacun ---------- */
/* v : écran sur ordinateur (ou tablette), t : écran sur téléphone ; les deux montrent les mêmes données */
var ESP=[
 {id:'gerant',d:'acc',ic:'today',n:'Gérant',ap:'Pilote toute l’écurie',t:'Toute l’écurie sous les yeux.',p:'Le matin, un écran dit ce qui demande une décision : chevaux à surveiller, impayés, cours à compléter. Le reste se règle en un geste.',
  u:['Tableau de bord du jour','Factures, relances, rapports','Réglages, rôles et droits'],r:'cockpit',v:'g-cockpit',tl:'p-g-cockpit'},
 {id:'employe',d:'hz',ic:'hay',n:'Employé',ap:'Tournée, soins, pointage',t:'Sa journée, box après box.',p:'La tournée, les soins à faire et les consignes du jour. Il coche sur place, même sans réseau au fond de l’écurie, et pointe ses heures.',
  u:['Tournée des boxes et soins','Pointage et congés','Signalement d’un souci en photo'],r:'emp-jour',v:'e-tournee-tab',tab:1,tl:'p-emp-tournee'},
 {id:'adherent',d:'rd',ic:'user',n:'Cavalier et famille',ap:'Réserve, paie, progresse',t:'Le club dans la poche.',p:'Réserver, rattraper un cours, payer, signer un contrat, suivre sa progression et son cheval. Un parent gère toute la famille. Rien à installer : un lien suffit.',
  u:['Réservation et rattrapages','Paiement et factures','Progression et concours'],r:'adh-accueil',tl:'p-adh-reserver',tl2:'p-adh-progression'},
 {id:'coach',d:'mo',ic:'coach',n:'Coach',ap:'Agenda, élèves, revenus',t:'Un agenda qui se remplit seul.',p:'Les cavaliers réservent et paient en ligne, l’écurie perçoit sa part. Le coach suit ses élèves et ses concours, et voit ses revenus du mois.',
  u:['Agenda et disponibilités','Élèves et engagements en concours','Revenus et part de l’écurie'],r:'coach-agenda',v:'c-agenda',tl:'p-coach-agenda'},
 {id:'pro',d:'cr',ic:'care',n:'Véto et maréchal',ap:'Visites et actes',t:'Sa tournée sur tous ses clubs.',p:'Les demandes de visite arrivent avec le cheval et le box. L’acte saisi part au carnet du cheval et au propriétaire, avec la facture à son nom.',
  u:['Demandes de visite','Actes reliés au carnet de santé','Factures et certificats'],r:'pro-jour',v:'g-pro-jour',tl:'p-pro-jour'}];
(function(){var el=$('#esp');if(!el)return;
  function vue(e){var dsk=e.v?(e.tab?'<figure class="tab es-d"><div class="tab-c"><div class="crop" style="--dx:0;--dy:0;--dw:1180;--dh:820"><img src="'+SH+e.v+'.webp" width="1770" height="1230" loading="lazy" alt="Espace '+e.n.toLowerCase()+' sur tablette" style="--iw:1180"></div></div></figure>':
      '<figure class="nav-frame es-d">'+barre()+'<div class="crop" style="--dx:0;--dy:0;--dw:1440;--dh:860"><img src="'+SH+e.v+'.webp" width="2160" height="1350" loading="lazy" alt="Espace '+e.n.toLowerCase()+' sur ordinateur"></div></figure>'):'';
    return '<div class="es-scene'+(e.v?'':' solo')+'">'+dsk+tel(e.tl,'Espace '+e.n.toLowerCase()+' sur téléphone',{k:'es-ip'})+(e.tl2?tel(e.tl2,'',{k:'es-ip es-ip2'}):'')+'</div>'}
  put(el,'<div class="es-tabs" role="tablist" aria-label="Espaces">'+ESP.map(function(e,i){return '<button type="button" role="tab" class="d-'+e.d+'" id="et-'+e.id+'" aria-controls="ep-'+e.id+'" aria-selected="'+(i===0)+'" tabindex="'+(i?-1:0)+'"><span class="es-ti">'+I(e.ic)+'</span><span><b>'+e.n+'</b><small>'+e.ap+'</small></span></button>'}).join('')+'</div>'+
    ESP.map(function(e,i){return '<div class="es-p d-'+e.d+'" role="tabpanel" id="ep-'+e.id+'" aria-labelledby="et-'+e.id+'"'+(i?' hidden':'')+'><div class="es-t"><p class="es-k">'+I(e.ic)+e.n+'</p><h3>'+e.t+'</h3><p>'+e.p+'</p><ul>'+e.u.map(function(u){return '<li>'+I('check')+u+'</li>'}).join('')+'</ul><p class="es-dev"><span>'+I('cmd')+'Ordinateur</span><span>'+I('grid')+'Tablette</span><span>'+I('phone')+'Téléphone</span></p><a class="lien" '+demo(e.r)+'>Ouvrir l’espace dans la démo'+I('arrow')+'</a></div>'+vue(e)+'</div>'}).join('')+
    '<p class="es-same">'+I('refresh')+'<span><b>Les mêmes données partout.</b> Le soin coché par l’employé apparaît chez le gérant et chez le propriétaire. Le cours réservé par un cavalier remplit l’agenda du coach.</span></p>');
  var tabs=$$('.es-tabs button',el),ps=$$('.es-p',el);
  function set(i,f){tabs.forEach(function(b,k){b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});ps.forEach(function(p,k){p.hidden=k!==i;if(k===i){p.classList.remove('entre');void p.offsetWidth;p.classList.add('entre')}});if(f)tabs[i].focus()}
  tabs.forEach(function(b,i){b.addEventListener('click',function(){set(i)});b.addEventListener('keydown',function(e){var n=tabs.length;if(e.key==='ArrowRight'){e.preventDefault();set((i+1)%n,1)}else if(e.key==='ArrowLeft'){e.preventDefault();set((i+n-1)%n,1)}})})})();

/* ---------- Stabl AI : questions et réponses, chiffres de la démo ---------- */
function tb(h,rows,plus){return '<div class="b-carte"><table><thead><tr>'+h.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(x){return '<td>'+x+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'+(plus?'<div class="plus">'+plus+'</div>':'')+'</div>'}
function bar(v,max){return '<span class="bar'+(v>max*.85?' h':'')+'"><i style="width:'+Math.min(100,Math.round(v/max*100))+'%"></i></span>'}
var QA=[
 {q:'Qui n’a pas payé ce mois-ci ?',ic:'invoice',d:'mo',re:/pay|impay|relan|retard|doit/i,lu:'Facturation</b> et <b>Adhérents',
  t:'<b>7 familles vous doivent 2 073 €</b>, sur 7 factures en retard. La plus ancienne a 57 jours.',
  c:tb(['Payeur','Retard','Dû'],[['Chloé Roux','26 j','640 €'],['Juliette Bertrand','27 j','390 €'],['Léa Martin','2 j','520 €']],'et 4 autres familles pour 523 €'),
  a:{t:'Relancer 7 familles pour 2 073 €',r:[['Canal','E-mail et notification'],['Paiement','Lien carte ou SEPA dans le message']],ok:'7 relances envoyées'}},
 {q:'Quels chevaux ont trop travaillé ?',ic:'gauge',d:'hz',re:/travaill|charge|fatigu|cheva/i,lu:'Planning</b> et <b>Chevaux',
  t:'<b>2 chevaux de club dépassent leur plafond de la semaine.</b> Hermès est le plus sollicité : 14 h pour un plafond de 12 h.',
  c:tb(['Cheval','Semaine','Plafond'],[['Hermès',bar(14,12)+'14 h','12 h'],['Sirius du Moulin',bar(16,16)+'16 h','16 h'],['Jazz',bar(4,16)+'4 h','16 h']]),
  a:{t:'Rééquilibrer le montoir jusqu’à dimanche',r:[['Allégés','Hermès, Sirius'],['À la place','Jazz, Lune d’Or']],ok:'Montoir rééquilibré, moniteurs prévenus'}},
 {q:'Remplis les places libres de samedi',ic:'planning',d:'rd',re:/place|samedi|rempli|complet|attente/i,lu:'Planning',
  t:'Samedi, il reste <b>9 places sur 54</b>, sur 4 reprises. 5 cavaliers attendent une place : je peux leur proposer les créneaux libres.',
  c:tb(['Reprise','Inscrits','Libres'],[['10 h · Galop 3-4','7/10','3'],['11 h · Baby poney','6/8','2'],['14 h · Galop 5-6','5/8','3'],['15 h · Galop 2','9/10','1']]),
  a:{t:'Proposer 9 places aux listes d’attente',r:[['Règle','Premier arrivé, place tenue 2 h'],['Canal','Notification, puis e-mail']],ok:'Places proposées à 5 cavaliers'}},
 {q:'Prépare les factures de pension',ic:'euro',d:'tm',re:/factur|pension|brouillon/i,lu:'Pensions</b> et <b>Facturation',
  t:'J’ai préparé <b>25 factures de pension pour décembre</b>, pour <b>13 000 € TTC</b>. Elles sont en brouillon : rien n’est envoyé.',
  c:tb(['Cheval','Payeur','Montant'],[['Ulysse de la Roche','Léa Martin','520 €'],['Uranus','Aurélie André','520 €'],['Xanthos','Hélène Bernard','520 €']],'et 22 autres factures'),
  a:{t:'Émettre 25 factures pour 13 000 €',r:[['Échéance','5 décembre, prélèvement SEPA'],['Envoi','Par e-mail, lien de paiement compris']],ok:'25 factures émises et envoyées'}}
];
put($('#aiQs'),QA.map(function(x,i){return '<button type="button" data-q="'+i+'" aria-pressed="false"><span class="d-'+x.d+'">'+I(x.ic)+'</span>'+x.q+'</button>'}).join(''));
(function(){var fil=$('#chatFil'),btns=$$('#aiQs button'),tok=0,joue=false;
  function w(ms,t){return new Promise(function(res,rej){setTimeout(function(){t===tok?res():rej()},RM?0:ms)})}
  function add(h){var d=D.createElement('div');d.innerHTML=nb(h);var e=d.firstChild;if(!RM)e.classList.add('pop');fil.appendChild(e);bas();return e}
  function bas(){var l=fil.lastElementChild,max=fil.scrollHeight-fil.clientHeight,t=l?Math.min(max,l.offsetTop-12):max;if(t>fil.scrollTop)fil.scrollTo({top:t,behavior:RM?'auto':'smooth'})}
  function mots(el,html){var out='',gras=false;nb(html).split(/(<\/?b>)/).forEach(function(p){if(p==='<b>'){gras=true;return}if(p==='</b>'){gras=false;return}
      p.split(/( )/).forEach(function(m){if(m===' '){out+=' ';return}if(m)out+='<span class="mot">'+(gras?'<b>'+m+'</b>':m)+'</span>'})});
    el.innerHTML=out;return $$('.mot',el)}
  var BTS='<div class="bts"><button type="button" class="btn pri sm" data-v>Valider</button><button type="button" class="btn sec sm" data-m>Modifier</button></div>';
  function carte(a){var c=add('<div class="b-act"><h4>'+I('checkc')+a.t+'</h4><p class="dt">'+a.r.map(function(r){return r[1]}).join(' · ')+'</p>'+BTS+'</div>');
    function attente(){$('[data-v]',c).addEventListener('click',function(){c.classList.add('fait');$('.bts',c).outerHTML=nb('<div class="b-fait"><span>'+a.ok+'. Noté au journal.</span><button type="button" data-u>Annuler</button></div>');var n=$('.note',c);if(n)n.remove();
        $('[data-u]',c).addEventListener('click',function(){c.classList.remove('fait');$('.b-fait',c).outerHTML=BTS;attente()});bas()});
      $('[data-m]',c).addEventListener('click',function(){if($('.note',c))return;c.insertAdjacentHTML('beforeend',nb('<p class="note">Dans Stabl, vous modifiez le message, les destinataires ou le canal avant de valider.</p>'));bas()})}
    attente()}
  function poser(i,texte){var x=QA[i],t=++tok;btns.forEach(function(b,k){b.setAttribute('aria-pressed',k===i)});fil.innerHTML='';
    (async function(){var q=add('<div class="b-moi"></div>');q.textContent=texte||x.q;q.innerHTML=nb(q.innerHTML);await w(400,t);
      var o=add('<div class="b-outil"><span class="rond"></span><span>Stabl AI lit vos données…</span></div>');await w(800,t);
      o.innerHTML=nb(I('check')+'<span>A lu <b>'+x.lu+'</b></span>');await w(200,t);
      var p=add('<div class="b-ia"></div>'),ms=mots(p,x.t);for(var k=0;k<ms.length;k++){ms[k].classList.add('v');if(!RM&&k%2)await w(30,t)}
      await w(200,t);add(x.c);await w(400,t);carte(x.a)})().catch(function(){})}
  function inconnu(texte){var t=++tok;btns.forEach(function(b){b.setAttribute('aria-pressed','false')});fil.innerHTML='';
    (async function(){add('<div class="b-moi"></div>').textContent=texte;await w(450,t);add('<div class="b-ia">Ici, je réponds aux quatre questions d’exemple. Dans la démo, je réponds à tout : impayés, soins, planning, stocks, contrats.</div>');
      add('<div class="bts"><a class="btn pri sm" '+demo('assistant')+'>Poser cette question dans la démo'+I('arrow')+'</a></div>')})().catch(function(){})}
  btns.forEach(function(b,i){b.addEventListener('click',function(){joue=true;poser(i)})});
  $('#chatF').addEventListener('submit',function(e){e.preventDefault();var inp=$('#chatIn'),v=inp.value.trim();if(!v)return;inp.value='';joue=true;
    for(var i=0;i<QA.length;i++){if(QA[i].re.test(v)){poser(i,v);return}}inconnu(v)});
  if('IntersectionObserver' in window){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();if(!joue)poser(0)}},{threshold:.35}).observe($('#chat'))}else poser(0)})();

/* ---------- Passerelle : la source change, les chiffres se recomptent ---------- */
(function(){var fx=$('#flux');if(!fx)return;var s=$$('.fx-s',fx),i=0,iv=0;
  function tour(){s[i].classList.remove('on');i=(i+1)%s.length;s[i].classList.add('on');$$('[data-c]',fx).forEach(window.stablCompte)}
  if(RM||!('IntersectionObserver' in window))return;
  new IntersectionObserver(function(es){if(es[0].isIntersecting){if(!iv){$$('[data-c]',fx).forEach(window.stablCompte);iv=setInterval(tour,2600)}}else{clearInterval(iv);iv=0}},{threshold:.3}).observe(fx)})();

})();
