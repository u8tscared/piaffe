/* =====================================================================
   PIAFFE LIVE · Écrans branchés sur l'API (préfixe .lv-)
   Abonnement, Paiements en ligne, Accès et invitations, Comptable, Calendriers,
   Clés d'API, Factures, Import ; côté adhérent : Mes factures (bouton Payer) ;
   espace comptable.
   ===================================================================== */
(function(){
var P=window.P,D=window.DATA,PL=window.PL,F=P.fmt,esc=F.esc,U=P.ui;
var eur=function(c){return F.eur((+c||0)/100,(+c||0)%100!==0)};
function ph(t,s,a){return U.ph(t,s,a)}
function skel(){return '<div class="lv-grid">'+[0,1,2].map(function(){return '<div class="card pad" style="min-height:140px;opacity:.5"><div class="lv-dots"><i></i><i></i><i></i></div></div>'}).join('')+'</div>'}
function errCard(e,retry){var soon=e&&e.unavailable;return '<div class="lv-empty"><div class="lv-empty-illu">'+ICON(soon?'hourglass':'alert')+'</div><h2>'+(soon?'Bientôt disponible':'Chargement impossible')+'</h2><p>'+esc(soon?'Cette partie arrive très prochainement sur votre espace. Vos données sont en sécurité.':PL.msg(e))+'</p>'+(retry?'<button class="btn pri" data-lv-retry>'+ICON('refresh','sm')+'Réessayer</button>':'')+'</div>'}
/* écran asynchrone : en-tête, squelette, puis contenu ou erreur claire */
function screen(el,head,load,draw){el.innerHTML=head+'<div class="lv-body">'+skel()+'</div>';var body=el.querySelector('.lv-body');
  function run(){body.innerHTML=skel();load().then(function(d){if(!body.isConnected)return;body.innerHTML='';draw(body,d);P.animate(body)},function(e){if(!body.isConnected)return;body.innerHTML=errCard(e,true);var r=body.querySelector('[data-lv-retry]');if(r)r.onclick=run})}
  run();return run}
function opt(p){return p.then(function(x){return x},function(e){return {__err:e}})}
function copy(t,msg){try{navigator.clipboard.writeText(t)}catch(e){}P.toast(msg||'Copié',{icon:'copy'})}
function q(name){return new URLSearchParams(location.search).get(name)}
function cleanQuery(){try{history.replaceState(null,'',location.pathname.replace(/^\/(abonnement|paiements-en-ligne|mes-factures)$/,'/')+location.hash)}catch(e){}}
function btnBusy(b,on){if(!b)return;b.disabled=on;b.classList.toggle('busy',on)}
var ROLEFR={owner:'Gérant titulaire',manager:'Gérant',staff:'Équipe',coach:'Coach',member:'Adhérent',accountant:'Comptable',provider:'Praticien'};

/* ---------- Abonnement ---------- */
function renderAbo(el){var interval=P.prefs.get('lv:interval','year');
  var run=screen(el,ph('Abonnement '+esc(PL.brandName()),'Votre offre, votre essai et vos factures d’abonnement.'),function(){return Promise.all([PL.get('/api/billing/plans'),opt(PL.get('/api/billing/subscription'))])},function(b,d){
    var plans=d[0],sub=d[1].__err?null:d[1];
    if(q('checkout')==='success'){P.toast('Merci, votre abonnement est en place.');PL.post('/api/billing/sync',{}).catch(function(){});cleanQuery()}else if(q('checkout')==='cancel'){P.toast('Paiement annulé : rien n’a été débité.',{icon:'info'});cleanQuery()}
    var left=sub&&sub.trial_ends_at?Math.max(0,Math.ceil((Date.parse(sub.trial_ends_at)-Date.now())/864e5)):null,owner=sub?sub.can_manage:PL.role==='owner';
    var ac=(sub&&sub.access)||{},rs=ac.reason||'',until=ac.write_blocked_at?F.dateL(String(ac.write_blocked_at).slice(0,10)):'',nopay=PL.features&&PL.features.payments===false;
    var st=sub?(rs==='trial'||(!rs&&sub.plan_status==='trialing')?U.chip('Essai · '+left+' jour'+(left>1?'s':'')+' restant'+(left>1?'s':''),'acc',true):rs==='trial_grace'?U.chip('Essai terminé','warn',true):rs==='past_due_grace'?U.chip('Paiement en retard','bad',true):/^blocked/.test(rs)?U.chip('Lecture seule','bad',true):sub.plan_status==='active'?U.chip('Actif','ok',true):sub.plan_status==='canceled'?U.chip('Résilié','warn',true):U.chip(sub.plan_status,'warn',true)):'';
    var warn=rs==='trial_grace'?'Votre essai est terminé. Choisissez une offre avant le '+until+' : après cette date, vos données restent consultables mais ne peuvent plus être modifiées.'
      :rs==='past_due_grace'?'Le dernier paiement de votre abonnement n’a pas abouti. Mettez à jour votre moyen de paiement (bouton « Factures et moyen de paiement ») avant le '+until+' pour ne rien interrompre.'
      :rs==='blocked_trial'?'Votre essai est terminé : vos données sont en lecture seule. Choisissez une offre ci-dessous pour tout retrouver immédiatement.'
      :rs==='blocked_unpaid'?'Le paiement de votre abonnement n’a pas abouti : vos données sont en lecture seule. Mettez à jour votre moyen de paiement pour tout retrouver immédiatement.'
      :rs==='blocked_canceled'?'Votre abonnement est résilié : vos données sont en lecture seule. Choisissez une offre pour tout retrouver.':'';
    var h='<div class="card pad tint d-mo" style="margin-bottom:18px"><div class="hrow wrap sp"><div><div class="eyebrow">Offre actuelle</div><div class="big" style="margin:8px 0 6px">'+esc(sub?sub.plan_name:'Essai')+'</div>'+st+'</div>'+
      '<div class="hrow wrap">'+(owner&&sub&&sub.has_customer?'<button class="btn" data-portal>'+ICON('ext','sm')+'Factures et moyen de paiement</button>':'')+'</div></div>'+
      (sub&&(rs==='trial'||!rs&&sub.plan_status==='trialing')&&sub.trial_ends_at?'<p class="lv-note" style="margin-top:12px">Votre essai complet, sans carte bancaire, se termine le '+F.dateL(sub.trial_ends_at.slice(0,10))+'. Choisissez une offre avant cette date pour ne rien interrompre ; le premier paiement n’a lieu qu’à la fin de l’essai.</p>':'')+
      (warn?'<div class="lv-msg" style="margin-top:12px" data-plan-warn>'+ICON('alert','sm')+'<span>'+esc(warn)+'</span></div>':'')+
      (nopay&&owner?'<div class="lv-msg info" style="margin-top:12px">'+ICON('info','sm')+'<span>Le paiement de l’abonnement en ligne ouvre très bientôt. Votre essai continue en attendant : rien n’est bloqué.</span></div>':'')+
      (sub&&sub.cancel_at_period_end?'<p class="lv-note" style="margin-top:12px">Votre abonnement s’arrête le '+F.dateL(String(sub.current_period_end).slice(0,10))+'.</p>':'')+'</div>';
    h+='<div class="hrow wrap sp" style="margin-bottom:14px"><h2 style="font-size:20px">Les offres</h2>'+U.seg([['month','Mensuel'],['year','Annuel · 2 mois offerts']],interval,'data-int')+'</div>';
    var list=plans.plans||[];if(plans.founder)list=list.map(function(p){return p.key===plans.founder.plan?Object.assign({},p,{name:plans.founder.name,month_cents:plans.founder.month_cents,year_cents:plans.founder.year_cents,founder:true}):p});
    h+='<div class="lv-grid rise">'+list.map(function(p){var cur=sub&&sub.plan===p.key&&sub.plan_status==='active';var price=interval==='year'?p.year_cents/12:p.month_cents;
      return '<div class="card lv-plan'+(cur?' cur':'')+'">'+(p.highlighted?'<span class="lv-tag">'+U.chip(p.founder?'Fondateur':'Le plus choisi','acc')+'</span>':'')+'<div><b style="font-size:19px">'+esc(p.name)+'</b><div class="mut" style="margin-top:4px">'+esc(p.tagline||'')+'</div></div>'+
        '<div class="lv-price">'+F.eur(Math.round(price/100))+'<small> HT par mois'+(interval==='year'?', soit '+eur(p.year_cents)+' par an':'')+'</small></div>'+
        '<ul>'+(p.features||[]).map(function(x){return '<li>'+ICON('check','sm')+'<span>'+esc(x)+'</span></li>'}).join('')+'</ul>'+
        (cur?'<button class="btn" disabled>Votre offre</button>':owner?'<button class="btn '+(p.highlighted?'pri':'')+'" data-plan="'+esc(p.key)+'"><span class="lv-spin" style="display:none"></span>Choisir '+esc(p.name)+'</button>':'<p class="lv-note">Seul le gérant titulaire peut changer d’offre.</p>')+'</div>'}).join('')+'</div>';
    h+='<p class="lv-note" style="margin-top:16px">'+esc((plans.vat&&plans.vat.note)||'')+' Paiement sécurisé par Stripe. Vendeur : '+esc(PL.vendor)+'. Résiliable à tout moment depuis le portail.</p>';
    h+='<div style="margin-top:16px">'+dataExportCard()+'</div>';
    b.innerHTML=h;bindDataExport(b);
    b.querySelectorAll('[data-int]').forEach(function(x){x.addEventListener('click',function(){P.prefs.set('lv:interval',x.getAttribute('data-int'));interval=x.getAttribute('data-int');run()})});
    b.querySelectorAll('[data-plan]').forEach(function(x){x.onclick=function(){btnBusy(x,true);PL.post('/api/billing/checkout',{plan:x.getAttribute('data-plan'),interval:interval}).then(function(r){PL.openUrl(r.url)},function(e){btnBusy(x,false);PL.fail(e,'Abonnement')})}});
    var pt=b.querySelector('[data-portal]');if(pt)pt.onclick=function(){btnBusy(pt,true);PL.post('/api/billing/portal',{}).then(function(r){PL.openUrl(r.url)},function(e){btnBusy(pt,false);PL.fail(e,'Portail')})}})}
PL.vendor='Marceau Ruis, entreprise individuelle (SIREN 934 733 122)';

/* ---------- Paiements en ligne (Stripe Connect) ---------- */
/* L'écran guide le gérant pas à pas et dit honnêtement où il en est : pas encore disponible sur la plateforme,
   à commencer, formulaire à finir, informations demandées, vérification par Stripe, actif, suspendu. */
var PAYSTATE={
  unavailable:['hourglass','Bientôt disponible','Le paiement en ligne des adhérents arrive très prochainement. En attendant, enregistrez les règlements par chèque, espèces ou virement depuis chaque facture (bouton « Encaisser »).'],
  not_started:['card','Activez les paiements en ligne','Comptez dix minutes : Stripe, notre partenaire de paiement, vous demande l’identité du représentant légal, le SIRET et l’IBAN du compte qui recevra l’argent. Vos adhérents pourront ensuite payer leurs factures par carte ou par prélèvement.'],
  in_progress:['card','Activation à terminer','Votre compte Stripe est créé mais le formulaire n’est pas terminé. Reprenez là où vous vous étiez arrêté.'],
  action_required:['alert','Stripe attend des informations','Il manque quelques informations pour activer les paiements. Reprenez le formulaire Stripe pour les compléter.'],
  pending_verification:['hourglass','En attente de vérification par Stripe','Merci, vos informations sont envoyées. Stripe les vérifie, en général en quelques minutes, parfois jusqu’à deux jours ouvrés. Cet écran se met à jour tout seul ; Stripe vous écrit aussi par e-mail.'],
  active:['checkc','Les paiements en ligne sont actifs','Vos adhérents paient leurs factures en ligne depuis leur espace ou depuis le bouton de l’e-mail. L’argent arrive sur votre compte bancaire, la facture passe en « Payée » et l’encaissement est enregistré en comptabilité.'],
  restricted:['alert','Paiements suspendus par Stripe','Stripe a suspendu les paiements de votre compte. Ouvrez votre tableau de bord Stripe pour voir ce qui est demandé, ou reprenez le formulaire.']};
function renderPay(el){var tries=0;var run=screen(el,ph('Paiements en ligne','Carte bancaire et prélèvement SEPA : l’argent arrive directement sur le compte de votre structure.'),function(){return PL.get('/api/connect/status'+(q('stripe')||tries?'?refresh=1':''))},function(b,s){
    var st=s.state||(s.charges_enabled?'active':s.connected?'in_progress':'not_started'),on=st==='active',S=PAYSTATE[st]||PAYSTATE.in_progress,mgr=PL.isManager();
    if(q('stripe')==='retour'){P.toast(on?'Paiements en ligne activés.':st==='pending_verification'?'Merci : Stripe vérifie vos informations.':'Activation pas encore terminée : reprenez le formulaire Stripe.',{icon:on?'check':'info'});cleanQuery()}else if(q('stripe')==='relancer'){P.toast('Le lien a expiré : reprenez l’activation.',{icon:'info'});cleanQuery()}
    var steps=[['Créer votre compte Stripe','Depuis le bouton ci-contre',s.connected],['Renseigner votre structure et votre IBAN','Identité, SIRET, compte bancaire',s.details_submitted],['Vérification par Stripe','Quelques minutes à deux jours ouvrés',s.charges_enabled],['Paiement par carte','Factures payées depuis l’espace adhérent ou l’e-mail',s.card||on],['Prélèvement SEPA','Prélèvement automatique et paiement en plusieurs fois',s.sepa],['Virements vers votre banque','Automatiques, selon le calendrier Stripe',s.payouts_enabled]];
    var btn='';if(mgr&&st!=='unavailable'){var lbl=on?'Mettre à jour mes informations':st==='not_started'?'Activer avec Stripe':st==='pending_verification'?'Revoir mes informations':'Reprendre l’activation';btn='<button class="btn '+(on||st==='pending_verification'?'':'pri')+'" data-onb data-needs-net>'+ICON(on?'settings':'bolt','sm')+lbl+'</button>'}
    var req=s.requirements&&s.requirements.length?'<p class="lv-note" style="color:var(--warn);margin-top:8px">Stripe demande encore '+s.requirements.length+' information'+(s.requirements.length>1?'s':'')+(on?' : complétez-les pour éviter une suspension des paiements.':'.')+'</p>':'';
    b.innerHTML='<div class="g2" style="gap:16px"><div class="card pad '+(on?'tint d-hz':'')+'" data-paystate="'+esc(st)+'"><span class="ico">'+ICON(S[0])+'</span><h2 style="font-size:22px;margin:12px 0 6px">'+esc(S[1])+'</h2>'+
      '<p class="lv-note">'+esc(S[2])+'</p>'+req+
      '<div class="hrow wrap" style="margin-top:16px">'+btn+(st==='pending_verification'?'<button class="btn ghost" data-ref>'+ICON('refresh','sm')+'Vérifier maintenant</button>':'')+(s.connected&&s.dashboard_url?'<a class="btn ghost" href="'+esc(s.dashboard_url)+'" target="_blank" rel="noopener">'+ICON('ext','sm')+'Tableau de bord Stripe</a>':'')+'</div>'+
      (!mgr?'<p class="lv-note" style="margin-top:12px">Seul un gérant peut activer les paiements en ligne.</p>':'')+'</div>'+
      '<div class="card pad"><div class="eyebrow">Étapes</div><div class="lv-steps" style="margin-top:12px">'+steps.map(function(x){return '<div class="lv-stp'+(x[2]?' done':'')+'"><span class="ico">'+ICON(x[2]?'check':'dot')+'</span><span class="grow"><b>'+x[0]+'</b><small>'+x[1]+'</small></span></div>'}).join('')+'</div></div></div>'+
      '<div class="card pad" style="margin-top:16px"><div class="eyebrow">Ce que vos adhérents pourront faire</div><ul class="lv-note" style="margin:8px 0 0 18px;line-height:1.7"><li>Payer une facture par carte depuis leur espace ou depuis le bouton de l’e-mail, sans se connecter.</li><li>Mettre en place le prélèvement SEPA : chaque nouvelle facture est prélevée automatiquement, avec un avis 3 jours avant.</li><li>Payer une grosse facture en plusieurs fois par prélèvement (pension, forfait annuel, stage).</li><li>De votre côté, depuis une facture : envoyer un lien de paiement, voir les paiements reçus, rembourser.</li></ul></div>'+
      '<div class="card pad" style="margin-top:16px"><div class="eyebrow">Combien ça coûte</div><p class="lv-note" style="margin-top:8px">Aucun abonnement supplémentaire. Stripe prélève ses frais sur chaque paiement (environ 1,5 % + 0,25 € par carte européenne, 0,35 € par prélèvement SEPA)'+(s.application_fee_percent?', plus '+String(s.application_fee_percent).replace('.',',')+' % de frais de service':'')+'. Les tarifs à jour sont sur stripe.com/fr/pricing.</p></div>';
    var o=b.querySelector('[data-onb]');if(o)o.onclick=function(){btnBusy(o,true);PL.post('/api/connect/onboard',{}).then(function(r){if(r&&r.url)PL.openUrl(r.url);else{btnBusy(o,false);P.toast('Stripe n’a pas répondu. Réessayez dans un instant.',{icon:'alert'})}},function(e){btnBusy(o,false);PL.fail(e,'Stripe')})};
    var rf=b.querySelector('[data-ref]');if(rf)rf.onclick=function(){tries++;run()};
    /* vérification par Stripe : on relit l'état toutes les 20 s, 15 fois au plus, tant que l'écran est ouvert */
    if(st==='pending_verification'&&tries<15)setTimeout(function(){if(b.isConnected&&!document.hidden){tries++;run()}},20000)})}

var INV_ROLES=[['member','Adhérent','members','Réserve, paie, signe, suit son cheval.'],['staff','Employé','upkeep','Sa journée, les soins, les chevaux.'],['coach','Coach','coach','Son agenda et ses élèves.'],['manager','Gérant','shield','Tout le club, sauf l’abonnement.'],['accountant','Comptable','accounting','Factures et exports, en lecture.']];
PL.inviteSheet=function(role,o){o=o||{};role=role||'member';var sh=P.sheet({title:'Inviter une personne',icon:'mail',body:function(b){
    b.innerHTML='<div class="lv-f"><div class="lv-fl"><span>Son accès</span><div class="lv-role">'+INV_ROLES.map(function(r){return '<button class="lv-opt" data-r="'+r[0]+'" aria-pressed="'+(r[0]===role)+'" style="min-height:0;padding:12px"><span class="ico sm">'+ICON(r[2],'sm')+'</span><b style="font-size:15px">'+r[1]+'</b><small>'+r[3]+'</small></button>'}).join('')+'</div></div>'+
      '<label class="lv-fl"><span>Adresse e-mail</span><input class="in" id="iv-email" type="email" inputmode="email" value="'+esc(o.email||'')+'"></label><div class="lv-row2"><label class="lv-fl"><span>Prénom</span><input class="in" id="iv-first" value="'+esc(o.first||'')+'"></label><label class="lv-fl"><span>Nom</span><input class="in" id="iv-last" value="'+esc(o.last||'')+'"></label></div>'+
      '<label class="lv-fl lv-iv-ref"><span>Fiche reliée <span class="lv-hint">facultatif</span></span><select class="in" id="iv-ref"></select></label><div class="lv-fmsg"></div></div>';
    function refs(){var r=role,l=r==='member'?(D.members||[]):r==='staff'||r==='manager'?(D.staff||[]):r==='coach'?(D.coaches||[]):[];var s=b.querySelector('#iv-ref');b.querySelector('.lv-iv-ref').style.display=l.length?'':'none';
      s.innerHTML='<option value="">Aucune</option>'+l.map(function(p){return '<option value="'+esc(p.id)+'"'+(p.id===o.person_ref?' selected':'')+'>'+esc((p.first+' '+p.last).trim())+'</option>'}).join('')}
    refs();b.querySelectorAll('[data-r]').forEach(function(x){x.onclick=function(){role=x.getAttribute('data-r');b.querySelectorAll('[data-r]').forEach(function(y){y.setAttribute('aria-pressed',y===x)});refs()}});
    b.querySelector('#iv-ref').onchange=function(){var id=this.value,p=D.person(id);if(p){var e=b.querySelector('#iv-email');if(!e.value&&p.email)e.value=p.email;if(!b.querySelector('#iv-first').value)b.querySelector('#iv-first').value=p.first||'';if(!b.querySelector('#iv-last').value)b.querySelector('#iv-last').value=p.last||''}}},
  foot:'<button class="btn ghost" data-c>Annuler</button><button class="btn pri" data-s data-needs-net>'+ICON('send','sm')+'Envoyer l’invitation</button>'});
  sh.querySelector('[data-c]').onclick=function(){sh.close()};
  sh.querySelector('[data-s]').onclick=function(){var x=this,em=sh.querySelector('#iv-email').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>Saisissez une adresse e-mail valide.</span></div>';return}
    btnBusy(x,true);PL.post('/api/invitations',{email:em,role:role,person_ref:sh.querySelector('#iv-ref').value||undefined,first:sh.querySelector('#iv-first').value.trim()||undefined,last:sh.querySelector('#iv-last').value.trim()||undefined})
      .then(function(r){
        /* e-mails pas encore activés : le lien est donné au gérant, à transmettre lui-même */
        if(PL.features&&!PL.features.mail&&r&&r.invitation_url){btnBusy(x,false);x.style.display='none';sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg info">'+ICON('info','sm')+'<span>Invitation créée. Les e-mails ne sont pas encore activés : envoyez ce lien à '+esc(em)+' par SMS ou messagerie.</span></div><div class="lv-secret" style="margin-top:8px;word-break:break-all">'+esc(r.invitation_url)+'</div><button class="btn" data-cp style="margin-top:8px">'+ICON('copy','sm')+'Copier le lien</button>';
          sh.querySelector('[data-cp]').onclick=function(){try{navigator.clipboard.writeText(r.invitation_url).then(function(){P.toast('Lien copié')},function(){})}catch(e){}};if(o.done)o.done();return}
        sh.close();P.toast('Invitation envoyée à '+em);if(role==='accountant')PL.accountantInvited=true;if(o.done)o.done();P.rerender()},function(e){btnBusy(x,false);sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(PL.msg(e))+'</span></div>'})}};
function renderAccess(el){var run=screen(el,ph('Accès et invitations','Qui accède à '+esc(D.club.name)+', avec quels droits.','<button class="btn pri" data-inv data-needs-net>'+ICON('plus','sm')+'Inviter</button>'),function(){return Promise.all([PL.get('/api/club/users'),opt(PL.get('/api/invitations'))])},function(b,d){
    var users=d[0].users||d[0].members||d[0]||[],inv=d[1].__err?[]:(d[1].invitations||d[1]||[]);inv=inv.filter(function(i){return !i.accepted_at&&!i.revoked_at&&i.status!=='accepted'&&i.status!=='revoked'});
    var h='<div class="g4 rise" style="margin-bottom:18px">'+INV_ROLES.slice(0,4).map(function(r){var n=users.filter(function(u){return u.role===r[0]||(r[0]==='manager'&&u.role==='owner')}).length;return U.kpi({label:r[1]+'s',value:n,icon:r[2]})}).join('')+'</div>';
    h+='<div class="card"><div class="ch"><h3>Personnes ayant accès</h3></div><div class="list">'+users.map(function(u){var me=PL.user&&u.id===PL.user.id||u.user_id===(PL.user||{}).id;return '<div class="li">'+U.av({first:u.first||u.email,last:u.last||'',color:PL.colorOf(u.id||u.user_id)})+'<div class="grow"><b>'+esc(((u.first||'')+' '+(u.last||'')).trim()||u.email)+(me?' <span class="mut">(vous)</span>':'')+'</b><div class="xs mut">'+esc(u.email||'')+'</div></div>'+U.chip(ROLEFR[u.role]||u.role,u.role==='owner'?'acc':'')+(u.status==='suspended'?U.chip('Suspendu','warn'):'')+
      (!me&&u.role!=='owner'?'<button class="btn ghost icon sm" data-u="'+esc(u.id||u.user_id)+'" title="Gérer l’accès">'+ICON('more','sm')+'</button>':'')+'</div>'}).join('')+'</div></div>';
    h+='<div class="card" style="margin-top:16px"><div class="ch"><h3>Invitations en attente</h3></div>'+(inv.length?'<div class="list">'+inv.map(function(i){return '<div class="li"><span class="ico sm">'+ICON('mail','sm')+'</span><div class="grow"><b>'+esc(i.email)+'</b><div class="xs mut">'+esc(ROLEFR[i.role]||i.role)+(i.expires_at?' · expire '+F.rel(String(i.expires_at).slice(0,10)):'')+'</div></div><button class="btn ghost sm" data-rs="'+esc(i.id)+'">Renvoyer</button><button class="btn ghost icon sm" data-rv="'+esc(i.id)+'" title="Annuler l’invitation">'+ICON('x','sm')+'</button></div>'}).join('')+'</div>':'<div class="cb"><p class="lv-note">Aucune invitation en attente.</p></div>')+'</div>';
    b.innerHTML=h;
    b.querySelectorAll('[data-rs]').forEach(function(x){x.onclick=function(){PL.post('/api/invitations/'+x.getAttribute('data-rs')+'/resend',{}).then(function(){P.toast('Invitation renvoyée')},function(e){PL.fail(e)})}});
    b.querySelectorAll('[data-rv]').forEach(function(x){x.onclick=function(){PL.del('/api/invitations/'+x.getAttribute('data-rv')).then(function(){P.toast('Invitation annulée');run()},function(e){PL.fail(e)})}});
    b.querySelectorAll('[data-u]').forEach(function(x){x.onclick=function(){var u=users.filter(function(y){return (y.id||y.user_id)===x.getAttribute('data-u')})[0];var sh=P.sheet({title:'Accès de '+esc(((u.first||'')+' '+(u.last||'')).trim()||u.email),icon:'shield',body:'<div class="lv-f"><label class="lv-fl"><span>Rôle</span><select class="in" id="ur">'+INV_ROLES.map(function(r){return '<option value="'+r[0]+'"'+(r[0]===u.role?' selected':'')+'>'+r[1]+'</option>'}).join('')+'</select></label></div>',
      foot:'<button class="btn ghost" data-del style="color:var(--bad)">'+ICON('trash','sm')+'Retirer l’accès</button><button class="btn" data-sus>'+(u.status==='suspended'?'Réactiver':'Suspendre')+'</button><button class="btn pri" data-ok>Enregistrer</button>'});
      var id=x.getAttribute('data-u');
      sh.querySelector('[data-ok]').onclick=function(){PL.patch('/api/club/users/'+id,{role:sh.querySelector('#ur').value}).then(function(){sh.close();P.toast('Accès mis à jour');run()},function(e){PL.fail(e)})};
      sh.querySelector('[data-sus]').onclick=function(){PL.patch('/api/club/users/'+id,{status:u.status==='suspended'?'active':'suspended'}).then(function(){sh.close();P.toast(u.status==='suspended'?'Accès réactivé':'Accès suspendu');run()},function(e){PL.fail(e)})};
      sh.querySelector('[data-del]').onclick=function(){PL.del('/api/club/users/'+id).then(function(){sh.close();P.toast('Accès retiré');run()},function(e){PL.fail(e)})}}})});
  el.querySelector('[data-inv]').onclick=function(){PL.inviteSheet('member',{done:run})}}

/* ---------- Comptable et exports ---------- */
var YEAR=new Date().getFullYear();
function exportsCard(){var m=PL.isoDay().slice(0,7),prev=new Date();prev.setMonth(prev.getMonth()-1);var pm=PL.isoDay(prev).slice(0,7);
  return '<div class="card pad"><div class="eyebrow">Exports comptables</div><div class="lv-steps" style="margin-top:12px">'+
    [['fec','Fichier des écritures comptables (FEC) '+YEAR,'Format légal pour votre expert-comptable et l’administration fiscale.','accounting','/api/accounting/exports/fec?year='+YEAR],
     ['fec1','FEC '+(YEAR-1),'Exercice précédent.','accounting','/api/accounting/exports/fec?year='+(YEAR-1)],
     ['csv','Journal des ventes (CSV)','Toutes les factures et avoirs, ouvrable dans Excel.','grid','/api/accounting/exports/sales.csv'],
     ['zip','Factures PDF de '+F.dateL(pm+'-15').split(' ').slice(2).join(' '),'Archive ZIP des factures du mois dernier.','download','/api/accounting/exports/pdfs.zip?month='+pm],
     ['zip2','Factures PDF du mois en cours','Archive ZIP, mois de '+F.dateL(m+'-15').split(' ').slice(2).join(' ')+'.','download','/api/accounting/exports/pdfs.zip?month='+m]]
    .map(function(x){return '<button class="lv-stp" data-dl="'+esc(x[4])+'"><span class="ico">'+ICON(x[3])+'</span><span class="grow"><b>'+x[1]+'</b><small>'+x[2]+'</small></span>'+ICON('download','sm')+'</button>'}).join('')+'</div></div>'}
function bindExports(root){root.querySelectorAll('[data-dl]').forEach(function(x){x.onclick=function(){x.disabled=true;PL.download(x.getAttribute('data-dl')).then(function(){P.toast('Téléchargement lancé',{icon:'download'})},function(e){PL.fail(e,'Export')}).then(function(){x.disabled=false})}})}
/* réversibilité : tout le club en un ZIP (gérant). Les fichiers s'ouvrent dans Excel et se réimportent dans un autre logiciel. */
function dataExportCard(){if(!PL.isManager||!PL.isManager())return '';
  return '<div class="card pad lv-dx"><div class="eyebrow">Vos données vous appartiennent</div><div class="hrow" style="gap:14px;align-items:flex-start;margin-top:12px"><span class="ico">'+ICON('folder')+'</span><div class="grow"><h3 style="margin:2px 0 4px">Récupérer toutes les données du club</h3>'+
    '<p class="lv-note" style="margin:0">Adhérents, familles, chevaux (avec SIRE et puce), pensions, forfaits et cartes, reprises, factures, paiements, équipe, soins. Un fichier par sujet, qui s’ouvre dans Excel et se remet dans un autre logiciel. Un mode d’emploi est inclus.</p></div></div>'+
    '<div class="hrow wrap" style="margin-top:14px;gap:10px"><button class="btn pri" data-dx data-needs-net>'+ICON('download','sm')+'Tout télécharger</button><span class="xs mut" style="flex:1 1 220px">Fichier ZIP, prêt en quelques secondes. Besoin d’aide pour revenir à votre ancien logiciel ? Écrivez-nous, on s’en occupe avec vous.</span></div></div>'}
function bindDataExport(root){var x=root.querySelector('[data-dx]');if(!x)return;x.onclick=function(){btnBusy(x,true);PL.download('/api/club/export.zip','donnees-du-club.zip').then(function(){P.toast('Vos données sont téléchargées',{icon:'download'})},function(e){PL.fail(e,'Récupération des données')}).then(function(){btnBusy(x,false)})}}
function renderAccountant(el){screen(el,ph('Votre comptable','Factures électroniques, exports FEC et pièces : tout ce dont votre cabinet a besoin.'),function(){return opt(PL.get('/api/club/users'))},function(b,d){
    var acc=d.__err?[]:(d.users||d||[]).filter(function(u){return u.role==='accountant'});
    b.innerHTML='<div class="g2" style="gap:16px"><div class="card pad tint d-mo"><span class="ico">'+ICON('accounting')+'</span><h2 style="font-size:22px;margin:12px 0 6px">'+(acc.length?'Votre comptable a son accès':'Invitez votre comptable')+'</h2>'+
      '<p class="lv-note">Il consulte les factures, les encaissements et télécharge les exports, sans accès aux fiches de vos cavaliers ni à vos réglages.</p>'+
      (acc.length?'<div class="list" style="margin-top:12px">'+acc.map(function(u){return '<div class="li">'+U.av({first:u.first||u.email,last:u.last||'',color:'var(--c4)'})+'<div class="grow"><b>'+esc(((u.first||'')+' '+(u.last||'')).trim()||u.email)+'</b><div class="xs mut">'+esc(u.email)+'</div></div></div>'}).join('')+'</div>':'')+
      '<button class="btn '+(acc.length?'':'pri')+'" data-ia style="margin-top:14px">'+ICON('mail','sm')+(acc.length?'Inviter un autre comptable':'Inviter mon comptable')+'</button></div>'+
      '<div class="card pad"><div class="eyebrow">Facture électronique</div><h3 style="margin:10px 0 6px">Prêt pour la réforme</h3><p class="lv-note">Vos factures sont émises au format Factur-X (PDF lisible et données structurées). Les factures aux professionnels sont transmises par une plateforme agréée, les ventes aux particuliers font l’objet de l’e-reporting. Si votre comptable gère déjà votre plateforme, il récupère tout depuis ses exports.</p></div></div>'+
      '<div style="margin-top:16px">'+exportsCard()+'</div><div style="margin-top:16px">'+dataExportCard()+'</div>';
    b.querySelector('[data-ia]').onclick=function(){PL.inviteSheet('accountant',{done:function(){P.rerender()}})};bindExports(b);bindDataExport(b)})}

/* ---------- Calendriers (ICS) ---------- */
var SCOPES={gerant:[['club','Planning du club','Reprises, stages, concours et soins']],employe:[['club','Planning du club','Reprises, soins et tâches de la journée']],coach:[['coach','Mon agenda de coach','Cours et réservations']],adherent:[['member','Mes reprises','Reprises réservées, rendez-vous et concours']],comptable:[]};
function calButtons(L){var url=L.url||'',web=L.webcal||url.replace(/^https?:/,'webcal:');
  return '<a class="btn sm" href="'+esc(L.google||'https://calendar.google.com/calendar/r?cid='+encodeURIComponent(web))+'" target="_blank" rel="noopener">Google Agenda</a><a class="btn sm" href="'+esc(L.apple||web)+'">Apple Calendrier</a><a class="btn sm" href="'+esc(L.outlook||'https://outlook.live.com/calendar/0/addfromweb?url='+encodeURIComponent(url))+'" target="_blank" rel="noopener">Outlook</a><button class="btn ghost sm" data-cp="'+esc(url)+'">'+ICON('copy','sm')+'Copier le lien</button>'}
function renderCal(el){var view=PL.view;var run=screen(el,ph('Calendriers','Retrouvez le planning dans l’agenda de votre téléphone : il se met à jour tout seul.'),function(){return PL.get('/api/calendars')},function(b,d){
    var list=d.calendars||d.feeds||d||[];var sc=SCOPES[view]||[['me','Mon agenda','']];
    b.innerHTML='<div class="lv-cal rise">'+sc.map(function(s){var c=list.filter(function(x){return x.scope===s[0]})[0],L=c&&(c.links||(c.url?{url:c.url}:null));
      return '<div class="lv-calrow"><span class="ico">'+ICON(s[0]==='care'?'care':'calendar_add')+'</span><div class="grow"><b>'+s[1]+'</b><div class="xs mut">'+s[2]+'</div>'+(L?'<span class="lv-url">'+esc(L.url)+'</span>':'')+'</div><div class="hrow wrap">'+(L?calButtons(L)+'<button class="btn ghost sm" data-rm="'+esc(c.id)+'" style="color:var(--bad)">Supprimer</button>':'<button class="btn pri sm" data-mk="'+s[0]+'">'+ICON('plus','sm')+'Créer le lien</button>')+'</div></div>'}).join('')+'</div>'+
      '<p class="lv-note" style="margin-top:14px">Ce lien est personnel : toute personne qui le possède voit ce calendrier. En cas de doute, supprimez-le et créez-en un nouveau.</p>';
    b.querySelectorAll('[data-mk]').forEach(function(x){x.onclick=function(){btnBusy(x,true);PL.post('/api/calendars',{scope:x.getAttribute('data-mk')}).then(function(){P.toast('Lien de calendrier créé');run()},function(e){btnBusy(x,false);PL.fail(e,'Calendrier')})}});
    b.querySelectorAll('[data-cp]').forEach(function(x){x.onclick=function(){copy(x.getAttribute('data-cp'),'Lien du calendrier copié')}});
    b.querySelectorAll('[data-rm]').forEach(function(x){x.onclick=function(){if(!confirm('Supprimer ce lien ? Les agendas abonnés ne recevront plus le planning.'))return;btnBusy(x,true);PL.del('/api/calendars/'+encodeURIComponent(x.getAttribute('data-rm'))).then(function(){P.toast('Lien supprimé');run()},function(e){btnBusy(x,false);PL.fail(e,'Calendrier')})}})})}

/* ---------- Clés d'API et outil de migration ---------- */
function renderKeys(el){var run=screen(el,ph('Clés d’API','Pour l’outil de migration et vos intégrations. Une clé n’est affichée qu’une seule fois.','<button class="btn pri" data-nk>'+ICON('plus','sm')+'Créer une clé</button>'),function(){return PL.get('/api/api-keys')},function(b,d){
    var keys=(d.api_keys||[]).filter(function(k){return !k.revoked_at});
    b.innerHTML='<div class="card">'+(keys.length?'<div class="list">'+keys.map(function(k){return '<div class="li"><span class="ico sm">'+ICON('key','sm')+'</span><div class="grow"><b>'+esc(k.name)+'</b><div class="xs mut"><span class="pf-mono">pk_live_'+esc(k.prefix)+'_…</span> · '+esc((k.scopes||[]).join(', '))+' · '+(k.last_used_at?'utilisée '+F.rel(k.last_used_at.slice(0,10)):'jamais utilisée')+'</div></div><button class="btn ghost sm" data-rk="'+esc(k.id)+'" style="color:var(--bad)">Révoquer</button></div>'}).join('')+'</div>':'<div class="cb"><p class="lv-note">Aucune clé active.</p></div>')+'</div>';
    b.querySelectorAll('[data-rk]').forEach(function(x){x.onclick=function(){PL.del('/api/api-keys/'+x.getAttribute('data-rk')).then(function(){P.toast('Clé révoquée');run()},function(e){PL.fail(e)})}})});
  el.querySelector('[data-nk]').onclick=function(){PL.newKeySheet({done:run})}}
PL.newKeySheet=function(o){o=o||{};var sh=P.sheet({title:'Créer une clé d’API',icon:'key',body:'<div class="lv-f"><label class="lv-fl"><span>Nom</span><input class="in" id="k-n" value="'+esc(o.name||'Outil de migration')+'"></label><div class="lv-fl"><span>Droits</span><div class="hrow wrap">'+[['import','Import'],['read','Lecture'],['write','Écriture'],['invoices','Factures'],['ics','Calendriers']].map(function(s){return '<button class="tag" data-sc="'+s[0]+'" aria-pressed="'+(s[0]==='import')+'">'+s[1]+'</button>'}).join('')+'</div></div><div class="lv-kres"></div></div>',
  foot:'<button class="btn ghost" data-c>Fermer</button><button class="btn pri" data-ok>'+ICON('key','sm')+'Créer la clé</button>'});
  sh.querySelector('[data-c]').onclick=function(){sh.close()};
  sh.querySelector('[data-ok]').onclick=function(){var x=this,sc=Array.prototype.map.call(sh.querySelectorAll('[data-sc][aria-pressed="true"]'),function(t){return t.getAttribute('data-sc')});btnBusy(x,true);
    PL.post('/api/api-keys',{name:sh.querySelector('#k-n').value.trim()||'Clé',scopes:sc.length?sc:['import']}).then(function(r){x.style.display='none';
      sh.querySelector('.lv-kres').innerHTML='<div class="lv-msg ok">'+ICON('checkc','sm')+'<span>Copiez cette clé maintenant : elle ne sera plus jamais affichée.</span></div><div class="lv-secret">'+esc(r.token)+'</div><button class="btn" data-cpk>'+ICON('copy','sm')+'Copier la clé</button>';
      sh.querySelector('[data-cpk]').onclick=function(){copy(r.token,'Clé copiée')};if(o.done)o.done()},function(e){btnBusy(x,false);PL.fail(e,'Clé d’API')})}};

/* ---------- Connecteurs : Claude, ChatGPT… reliés au club (MCP, voir app/MCP.md) ---------- */
var CN={app:'claude'};
var CN_STEPS={claude:['Dans Claude, ouvrez <b>Paramètres › Connecteurs</b>, puis <b>Ajouter un connecteur personnalisé</b>.','Nom : <b>'+esc(PL.brandName?PL.brandName():'Stabl')+'</b>. Collez l’adresse ci-dessus et validez.','Cliquez sur <b>Se connecter</b>, choisissez votre club, puis <b>Autoriser</b>.'],
  chatgpt:['Dans ChatGPT, ouvrez <b>Paramètres › Applications et connecteurs</b>, puis <b>Créer</b>.','Collez l’adresse ci-dessus. Authentification : <b>OAuth</b>.','Connectez-vous sur la page qui s’ouvre, choisissez votre club, puis <b>Autoriser</b>.']};
function ago(iso){if(!iso)return 'jamais utilisé';var t=Date.parse(iso),m=Math.round((Date.now()-t)/6e4);if(!(m>=0))return '';
  if(m<2)return 'à l’instant';if(m<60)return 'il y a '+m+' min';var h=Math.round(m/60);if(h<24)return 'il y a '+h+' h';var d=Math.round(h/24);if(d<2)return 'hier';if(d<31)return 'il y a '+d+' jours';return 'le '+F.dateL(iso.slice(0,10))}
function cnLogo(name){var n=String(name||'').toLowerCase(),k=/claude/.test(n)?['Cl','#c96442']:/chatgpt|openai/.test(n)?['GP','#10a37f']:/mistral|le chat/.test(n)?['Mi','#fa520f']:[(name||'?').slice(0,2),'var(--acc)'];
  return '<span class="lv-cn-logo" style="--c:'+k[1]+'">'+esc(k[0])+'</span>'}
function cnWho(g){var u=g.user||{};return esc(((u.first||'')+' '+(u.last||'')).trim()||u.email||'')}
function renderConnectors(el){var mgr=PL.isManager();
  var run=screen(el,ph('Connecteurs','Reliez Claude ou ChatGPT à votre club : il répond avec vos vrais chiffres, en direct.'),function(){
      return Promise.all([PL.get('/api/mcp/tools'),PL.get('/api/mcp/grants'),mgr?opt(PL.get('/api/mcp/calls?limit=20')):Promise.resolve({calls:[]})])},
    function(b,d){var info=d[0],grants=(d[1].grants||[]).filter(function(g){return !g.revoked_at}),calls=d[2].__err?null:(d[2].calls||[]),url=info.server_url||(location.origin+'/mcp');
      var titles={};(info.tools||[]).forEach(function(t){titles[t.name]=t.title||t.name});
      var h='<div class="lv-cn rise">';
      /* 1. l'adresse à copier */
      h+='<div class="card pad tint d-pf lv-cn-addr"><div class="eyebrow">L’adresse à coller dans votre assistant</div>'+
        '<div class="lv-cn-url"><span class="pf-mono" data-cn-url>'+esc(url)+'</span><button class="btn pri" data-cn-copy>'+ICON('copy','sm')+'Copier</button></div>'+
        '<div class="lv-cn-how">'+U.seg([['claude','Claude'],['chatgpt','ChatGPT']],CN.app,'data-cn-app')+'<ol data-cn-steps>'+CN_STEPS[CN.app].map(function(s){return '<li>'+s+'</li>'}).join('')+'</ol></div></div>';
      /* 2. assistants reliés */
      h+='<div class="card"><div class="ch"><div><h3>Assistants reliés</h3><div class="xs mut">'+(mgr?'Tous ceux de votre équipe. Retirer coupe l’accès tout de suite.':'Ceux que vous avez reliés.')+'</div></div></div>'+
        (grants.length?'<div class="list">'+grants.map(function(g){var w=(g.scopes||[]).indexOf('ecriture')>=0;
          return '<div class="li lv-cn-g">'+cnLogo(g.client_name)+'<div class="grow"><div class="lv-cn-n"><b>'+esc(g.client_name||'Assistant')+'</b>'+(w?U.chip('Lecture et ajouts','warn'):U.chip('Lecture','ok'))+'</div>'+
            '<div class="xs mut">Relié par '+cnWho(g)+' le '+F.dateL(String(g.created_at).slice(0,10))+' · '+(g.calls?g.calls+' question'+(g.calls>1?'s':'')+' · dernière '+ago(g.last_used_at):'pas encore utilisé')+'</div></div>'+
            '<button class="btn ghost sm" data-cn-rm="'+esc(g.id)+'" data-cn-name="'+esc(g.client_name||'Cet assistant')+'" data-needs-net style="color:var(--bad)">'+ICON('x','sm')+'Retirer</button></div>'}).join('')+'</div>'
        :'<div class="cb">'+U.empty('plug','Aucun assistant relié','Copiez l’adresse ci-dessus dans Claude ou ChatGPT : il apparaîtra ici.')+'</div>')+'</div>';
      /* 3. journal (gérant) */
      if(mgr&&calls)h+='<div class="card"><div class="ch"><div><h3>Dernières questions</h3><div class="xs mut">Ce que les assistants ont lu ou ajouté, sur 90 jours.</div></div></div>'+
        (calls.length?'<div class="list">'+calls.map(function(c){return '<div class="li"><span class="ico sm" style="color:'+(c.ok?'var(--ok)':'var(--bad)')+'">'+ICON(c.ok?'checkc':'alert','sm')+'</span><div class="grow"><b>'+esc(titles[c.tool]||c.tool)+'</b><div class="xs mut">'+esc(c.client_name||(c.api_key_id?'Clé d’API':'Assistant'))+(c.summary?' · '+esc(String(c.summary).slice(0,120)):'')+'</div></div><span class="xs mut lv-cn-when">'+ago(c.at)+'</span></div>'}).join('')+'</div>'
        :'<div class="cb"><p class="lv-note" style="margin:0">Aucune question pour l’instant.</p></div>')+'</div>';
      /* 4. ce qu'il peut faire */
      var rd=(info.tools||[]).filter(function(t){return !t.write}),wr=(info.tools||[]).filter(function(t){return t.write});
      h+='<div class="card pad"><h3 style="margin:0 0 6px">Ce que l’assistant peut faire</h3><p class="lv-note" style="margin:0 0 12px">Il voit exactement ce que vous voyez dans '+esc(PL.brandName?PL.brandName():'Stabl')+'. Il ne peut rien supprimer.</p>'+
        '<div class="lv-cn-tools">'+rd.map(function(t){return '<span class="tag">'+esc(t.title||t.name)+'</span>'}).join('')+'</div>'+
        (wr.length?'<div class="eyebrow" style="margin:14px 0 8px">Ajouts, si vous cochez « Permettre aussi les ajouts »</div><div class="lv-cn-tools">'+wr.map(function(t){return '<span class="tag">'+esc(t.title||t.name)+'</span>'}).join('')+'</div>':'')+
        (mgr?'<p class="lv-note" style="margin:14px 0 0">Un outil sans connexion OAuth ? <button class="lv-a" type="button" data-go="lv-cles">Créez une clé d’API</button> avec le droit « read ».</p>':'')+'</div>';
      b.innerHTML=h+'</div>';
      b.querySelector('[data-cn-copy]').onclick=function(){copy(url,'Adresse copiée');var x=this;x.innerHTML=ICON('check','sm')+'Copiée';setTimeout(function(){if(x.isConnected)x.innerHTML=ICON('copy','sm')+'Copier'},2200)};
      b.querySelectorAll('[data-cn-app]').forEach(function(x){x.onclick=function(){CN.app=x.getAttribute('data-cn-app');b.querySelectorAll('[data-cn-app]').forEach(function(y){y.setAttribute('aria-selected',y===x)});
        b.querySelector('[data-cn-steps]').innerHTML=CN_STEPS[CN.app].map(function(s){return '<li>'+s+'</li>'}).join('')}});
      b.querySelectorAll('[data-cn-rm]').forEach(function(x){x.onclick=function(){var id=x.getAttribute('data-cn-rm'),n=x.getAttribute('data-cn-name');
        var sh=P.sheet({title:'Retirer '+n+' ?',icon:'shield',body:'<p class="lv-note" style="margin:0">'+esc(n)+' ne pourra plus lire les données du club. Pour le relier de nouveau, il faudra refaire la connexion depuis l’assistant.</p>',
          foot:'<button class="btn ghost" data-c>Annuler</button><button class="btn pri" data-ok data-needs-net style="background:var(--bad)">'+ICON('x','sm')+'Retirer l’accès</button>'});
        sh.querySelector('[data-c]').onclick=function(){sh.close()};
        sh.querySelector('[data-ok]').onclick=function(){var y=this;btnBusy(y,true);PL.del('/api/mcp/grants/'+encodeURIComponent(id)).then(function(){sh.close();P.toast(n+' n’a plus accès au club',{icon:'shield'});run()},function(e){btnBusy(y,false);PL.fail(e,'Connecteurs')})}}})})}

/* ---------- Import (fichier ou outil de migration) ---------- */
function renderImport(el){var A=(PL.onbData&&PL.onbData.answers)||{},
  /* logiciel remplacé, choisi à l'onboarding (answers.migration.tools) ; answers.software dans les anciens comptes */
  sw=A.software||(((A.migration&&A.migration.tools)||[]).filter(function(t){return t&&t.action==='replace'&&['kavalog','equimondo','pegase'].indexOf(t.id)>=0})[0]||{}).id||'',legacy=['kavalog','equimondo','pegase'].indexOf(sw)>=0,name={kavalog:'Kavalog',equimondo:'Equimondo',pegase:'Pégase'}[sw]||'votre ancien logiciel';
  el.innerHTML=ph('Importer vos données','Adhérents, chevaux, forfaits : reprenez tout sans ressaisie.')+
    '<div class="g2" style="gap:16px"><div class="card pad"><span class="ico">'+ICON('upload')+'</span><h3 style="margin:12px 0 6px">Depuis un fichier Excel ou CSV</h3><p class="lv-note">Nous reconnaissons les colonnes et vous montrons un aperçu : rien n’est enregistré avant votre accord.</p>'+
      '<div class="lv-drop" style="margin-top:14px" tabindex="0">'+ICON('upload')+'<b>Déposez votre fichier ici</b><span>ou cliquez pour le choisir (CSV, 10 Mo au plus)</span><input type="file" accept=".csv,text/csv,.txt" hidden></div><div class="lv-imp"></div></div>'+
    '<div class="card pad '+(legacy?'tint d-pf':'')+'"><span class="ico">'+ICON('robot')+'</span><h3 style="margin:12px 0 6px">Récupérer depuis '+esc(name)+'</h3><p class="lv-note">Rien à installer. Connectez-vous à '+esc(name)+' dans la fenêtre Stabl, ou déposez ses exports Excel : on récupère adhérents, familles, chevaux, forfaits et factures. Ensuite, vous choisissez : tout transférer, choisir des adhérents, ou juste récupérer pour tester sans prévenir personne.</p>'+
      '<div class="hrow wrap" style="gap:8px;margin-top:14px"><button class="btn pri" data-mig>'+ICON('import','sm')+'Lancer la récupération</button><button class="btn ghost" data-key>'+ICON('key','sm')+'Clé d’import (outil pour ordinateur)</button></div></div></div>'+
    '<div class="card pad" style="margin-top:16px"><span class="ico">'+ICON('download')+'</span><h3 style="margin:12px 0 6px">Vous arrêtez l’essai ?</h3><p class="lv-note">Récupérez vos données actuelles au format de '+esc(legacy?name:'Kavalog')+' (adhérents, chevaux, factures, règlements), prêtes à être rendues à votre ancien logiciel. Rien n’est effacé ici.</p><a class="btn" style="margin-top:14px" href="/api/v1/migration/retour-kavalog" download>'+ICON('download','sm')+'Télécharger mes données</a></div>';
  var drop=el.querySelector('.lv-drop'),file=drop.querySelector('input'),out=el.querySelector('.lv-imp');
  el.querySelector('[data-key]').onclick=function(){PL.newKeySheet({name:'Outil de migration '+(legacy?name:'')})};
  el.querySelector('[data-mig]').onclick=function(){if(PL.mig&&PL.mig.launch)PL.mig.launch({source:legacy?sw:undefined})};
  drop.onclick=function(){file.click()};drop.onkeydown=function(e){if(e.key==='Enter')file.click()};
  ['dragover','dragenter'].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.add('over')})});['dragleave','drop'].forEach(function(t){drop.addEventListener(t,function(){drop.classList.remove('over')})});
  drop.addEventListener('drop',function(e){e.preventDefault();if(e.dataTransfer.files[0])send(e.dataTransfer.files[0],'preview')});file.onchange=function(){if(file.files[0])send(file.files[0],'preview')};
  var last=null;
  function send(f,action,dry){last=f;var fd=new FormData();fd.append('file',f);fd.append('action',action);if(dry)fd.append('dry_run','true');fd.append('source',sw||'csv');
    out.innerHTML='<div class="lv-dots" style="padding:16px"><i></i><i></i><i></i></div>';
    PL.api('POST','/api/v1/import/csv',fd).then(function(r){
      if(r.action==='preview'){var n=(r.counts&&(r.counts.members||0)+(r.counts.horses||0))||r.rows||'';out.innerHTML='<div class="lv-msg info" style="margin-top:14px">'+ICON('info','sm')+'<span>'+esc(f.name)+' : '+(r.coll==='horses'?'chevaux':'adhérents')+' détectés'+(n?' ('+n+' lignes)':'')+'. Colonnes reconnues : '+esc(Object.keys(r.mapping||{}).filter(function(k){return r.mapping[k]}).slice(0,8).join(', ')||'aucune')+'.</span></div>'+
        '<div class="hrow wrap" style="margin-top:12px"><button class="btn" data-dry>'+ICON('eye','sm')+'Essai à blanc</button><button class="btn pri" data-go>'+ICON('check','sm')+'Importer</button></div>';
        out.querySelector('[data-dry]').onclick=function(){send(last,'commit',true)};out.querySelector('[data-go]').onclick=function(){send(last,'commit',false)};return}
      var rep=r.report||{},c=rep.counts||rep.created||{};var txt=Object.keys(c).map(function(k){var v=c[k];return (typeof v==='object'?(v.created||0)+(v.updated||0):v)+' '+({members:'adhérents',horses:'chevaux'}[k]||k)}).join(', ');
      out.innerHTML='<div class="lv-msg ok" style="margin-top:14px">'+ICON('checkc','sm')+'<span>'+(rep.dry_run||r.dry_run?'Essai à blanc : ':'Import terminé : ')+esc(txt||'aucune ligne')+'.'+(rep.warnings&&rep.warnings.length?' '+rep.warnings.length+' avertissement'+(rep.warnings.length>1?'s':'')+'.':'')+'</span></div>';
      if(!(rep.dry_run||r.dry_run)){PL.reloadData()}},function(e){out.innerHTML='<div class="lv-msg" style="margin-top:14px">'+ICON('alert','sm')+'<span>'+esc(e.unavailable?'L’import de fichiers arrive très bientôt sur votre espace.':PL.msg(e))+'</span></div>'})}}

/* ---------- Factures (API du lot C) ---------- */
PL.invoiceToDemo=function(x){var c=x.customer||{},tot=x.total_ttc!=null?x.total_ttc:(x.total_cents||0),due=x.amount_due!=null?x.amount_due:tot-(x.paid_amount||0);
  var MAP={draft:'brouillon',issued:'envoyée',sent:'envoyée',partially_paid:'envoyée',paid:'payée',overdue:'en retard',cancelled:'annulée'};var st=x.kind==='credit_note'?'avoir':MAP[x.status]||x.status_label||x.status;
  if((st==='envoyée')&&x.due_date&&x.due_date<PL.isoDay()&&due>0)st='en retard';
  return {id:x.number||x.id,_id:x.id,member:c.ref||'',label:x.label||'Facture',amount:tot/100,left:Math.max(0,due)/100,vat:0,date:(x.issue_date||x.created_at||'').slice(0,10),due:(x.due_date||'').slice(0,10),status:st,method:x.payment_method||'',live:x}};
/* factures : dernière liste gardée sur l'appareil pour la consultation hors ligne */
/* factures reprises d'un autre logiciel (records « invoices » posés par l'import) : affichées avec celles de Stabl,
   en lecture seule, sous la même forme que l'API pour que totaux, retards et écrans les comptent */
var IMP_ST={'payée':'paid','en retard':'overdue','envoyée':'sent','annulée':'cancelled','brouillon':'draft'};
PL.importedInvoices=function(){var rec=(PL.server&&Array.isArray(PL.server.invoices)?PL.server.invoices:[]);
  return rec.filter(function(r){return r&&(r.imported||r.readonly)}).map(function(r){var avoir=r.status==='avoir'||(+r.amount<0),tot=Math.round((+r.amount||0)*100),rest=Math.round((+r.rest||0)*100);
    return {id:'imp:'+r.id,imported:true,rec:r,number:r.number||r.id,kind:avoir?'credit_note':'invoice',status:avoir?'issued':(IMP_ST[r.status]||'sent'),customer:{ref:r.member||'',name:r.member&&D.name?D.name(r.member):''},
      label:r.label||'Facture',issue_date:r.date||'',due_date:r.due||'',total_ttc:Math.abs(tot),paid_amount:Math.max(0,tot-rest),amount_due:avoir?0:rest,payment_method:''}})};
PL.loadInvoices=function(){var k='inv:'+PL.clubId,use=function(l){var seen={};l.forEach(function(x){if(x&&x.number)seen[x.number]=1});
    l=l.filter(function(x){return !x.imported}).concat(PL.importedInvoices().filter(function(x){return !seen[x.number]}));
    PL.invoices=l;PL.setColl('invoices',l.map(PL.invoiceToDemo));PL.derive();return l};
  return PL.get('/api/invoices').then(function(j){var l=j.invoices||j.items||(Array.isArray(j)?j:[]);if(PL.store)PL.store.set(k,l).catch(function(){});return use(l)},
    function(e){if(!e.offline||!PL.store)throw e;return PL.store.get(k).then(function(l){if(!Array.isArray(l))throw e;return use(l)})})};
var IST={draft:['Brouillon',''],issued:['Émise','acc'],sent:['Envoyée','acc'],partially_paid:['Partiellement payée','warn'],paid:['Payée','ok'],overdue:['En retard','bad'],cancelled:['Annulée','']};
function invChip(x){var s=IST[x.status]||[x.status_label||x.status,''];if(x.kind==='credit_note')s=['Avoir',''];var d=PL.invoiceToDemo(x);if(d.status==='en retard')s=['En retard','bad'];return U.chip(s[0],s[1],true)}
function who(x){var c=x.customer||{};return c.name||D.name(c.ref)||c.email||'Client de passage'}
function renderInvoices(el){var filter=P.prefs.get('lv:invf','all');
  var run=screen(el,ph('Facturation','Factures conformes, numérotées et au format Factur-X, prêtes pour la facture électronique.',(PL.isManager()?'<button class="btn ghost" data-einv>'+ICON('send','sm')+'Facture électronique</button>':'')+'<button class="btn pri" data-new data-needs-net>'+ICON('plus','sm')+'Nouvelle facture</button>'),PL.loadInvoices,function(b,list){
    var due=list.filter(function(x){return x.kind!=='credit_note'&&x.status!=='draft'&&x.status!=='cancelled'}).reduce(function(s,x){return s+(x.amount_due||0)},0);
    var late=list.filter(function(x){return PL.invoiceToDemo(x).status==='en retard'});
    var month=PL.isoDay().slice(0,7),billed=list.filter(function(x){return x.kind!=='credit_note'&&x.status!=='draft'&&String(x.issue_date||'').slice(0,7)===month}).reduce(function(s,x){return s+(x.total_ttc||0)},0);
    var h='<div class="g3 rise" style="margin-bottom:18px">'+U.kpi({label:'Facturé ce mois-ci',count:Math.round(billed/100),fmt:'eur',icon:'invoice',dom:'argent'})+U.kpi({label:'Reste à encaisser',count:Math.round(due/100),fmt:'eur',icon:'wallet'})+U.kpi({label:'En retard',value:late.length,icon:'alert'})+'</div>';
    var rows=list.filter(function(x){return filter==='all'||(filter==='draft'?x.status==='draft':filter==='late'?late.indexOf(x)>=0:filter==='due'?(x.amount_due>0&&x.status!=='draft'):true)});
    h+='<div class="hrow wrap sp" style="margin-bottom:12px">'+U.seg([['all','Toutes'],['due','À encaisser'],['late','En retard'],['draft','Brouillons']],filter,'data-f')+'</div>';
    h+=rows.length?U.table([{k:'number',l:'Numéro',f:function(x){return '<b class="num">'+esc(x.number||'Brouillon')+'</b>'}},{k:'c',l:'Client',f:function(x){return esc(who(x))}},{k:'label',l:'Objet',hide:true,f:function(x){return esc(x.label||'')}},
      {k:'d',l:'Date',hide:true,f:function(x){return x.issue_date?F.date(x.issue_date):'–'}},{k:'t',l:'Montant',n:true,f:function(x){return '<span class="num">'+eur(x.total_ttc)+'</span>'}},{k:'s',l:'État',f:invChip}],rows,{click:true,key:'id'})
      :U.empty('invoice','Aucune facture ici','Créez une facture : elle est numérotée à l’émission et envoyée par e-mail.','<button class="btn pri" data-new2>'+ICON('plus','sm')+'Nouvelle facture</button>');
    b.innerHTML=h;
    b.querySelectorAll('[data-f]').forEach(function(x){x.addEventListener('click',function(){filter=x.getAttribute('data-f');P.prefs.set('lv:invf',filter);run()})});
    b.querySelectorAll('[data-row]').forEach(function(r){r.onclick=function(){var x=list.filter(function(y){return y.id===r.getAttribute('data-row')})[0];if(x)PL.invoiceSheet(x,run)}});
    var n2=b.querySelector('[data-new2]');if(n2)n2.onclick=function(){PL.invoiceForm(run)}});
  el.querySelector('[data-new]').onclick=function(){PL.invoiceForm(run)};var ei=el.querySelector('[data-einv]');if(ei)ei.onclick=function(){P.go('lv-einvoice')}}
var CATS=[['lesson','Cours et enseignement'],['boarding','Pension'],['boarding_std','Pension, hébergement et soins (taux normal)'],['course','Stage, animation, randonnée'],['competition','Concours et engagements'],['facilities','Accès aux installations'],['horse_lease','Demi-pension, mise à disposition'],['transport','Transport'],['service','Autre prestation'],['goods','Vente de marchandises']];
PL.invoiceForm=function(done){var lines=[{label:'',qty:1,price:'',cat:'lesson'}],ctype='member';
  var PRO_IDS=['iv-pn','iv-ps','iv-pv','iv-pe','iv-pa','iv-pz','iv-pc','iv-pr','iv-dl'];
  /* client professionnel (propriétaire en SARL, haras, autre club) : SIREN et adresse, la facture passe par la plateforme agréée */
  function proFields(){return '<div class="lv-row2"><label class="lv-fl"><span>Raison sociale</span><input class="in" id="iv-pn" placeholder="SARL Haras du Bocage"></label><label class="lv-fl"><span>SIREN (9 chiffres)</span><input class="in num" id="iv-ps" inputmode="numeric" placeholder="732 829 320"></label></div>'+
    '<div class="lv-row2"><label class="lv-fl"><span>N° de TVA (facultatif)</span><input class="in" id="iv-pv" placeholder="FR44732829320"></label><label class="lv-fl"><span>E-mail de facturation</span><input class="in" type="email" id="iv-pe" placeholder="compta@exemple.fr"></label></div>'+
    '<label class="lv-fl"><span>Adresse</span><input class="in" id="iv-pa" placeholder="1 route du Haras"></label><div class="lv-row2"><label class="lv-fl"><span>Code postal</span><input class="in num" id="iv-pz" inputmode="numeric"></label><label class="lv-fl"><span>Ville</span><input class="in" id="iv-pc"></label></div>'+
    '<div class="lv-row2"><label class="lv-fl"><span>Référence de commande (facultatif)</span><input class="in" id="iv-pr"></label><label class="lv-fl"><span>Lieu de livraison, si différent</span><input class="in" id="iv-dl" placeholder="Écurie, box 12"></label></div>'+
    '<p class="lv-note">Le SIREN est obligatoire : la facture est transmise à votre client par la plateforme agréée.</p>'}
  function partFields(){return '<div class="lv-row2"><label class="lv-fl"><span>Nom du client</span><input class="in" id="iv-pn" placeholder="Léa Durand"></label><label class="lv-fl"><span>E-mail (facultatif)</span><input class="in" type="email" id="iv-pe"></label></div>'}
  var sh=P.sheet({title:'Nouvelle facture',icon:'invoice',wide:true,body:function(b,shEl){
    /* redessiner les lignes ne doit pas effacer le client, l'objet ni l'échéance déjà saisis */
    function draw(){var kept={};['iv-c','iv-l','iv-d'].concat(PRO_IDS).forEach(function(id){var x=b.querySelector('#'+id);if(x)kept[id]=x.value});b.innerHTML='<div class="lv-f">'+U.seg([['member','Adhérent'],['pro','Professionnel'],['part','Autre particulier']],ctype,'data-ct')+
      (ctype==='member'?'<label class="lv-fl"><span>Client</span><select class="in" id="iv-c"><option value="">Choisir un adhérent</option>'+(D.members||[]).map(function(m){return '<option value="'+esc(m.id)+'">'+esc((m.first+' '+m.last).trim())+'</option>'}).join('')+'</select></label>':ctype==='pro'?proFields():partFields())+
      '<div class="lv-row2"><label class="lv-fl"><span>Objet</span><input class="in" id="iv-l" placeholder="Forfait de décembre"></label><label class="lv-fl"><span>Échéance</span><input class="in" type="date" id="iv-d" value="'+PL.isoDay(new Date(Date.now()+15*864e5))+'"></label></div>'+
      '<div class="eyebrow">Lignes</div><div class="lv-lines">'+lines.map(function(l,i){return '<div class="lv-line"><input class="in" data-l="label" data-i="'+i+'" value="'+esc(l.label)+'" placeholder="Désignation"><input class="in num" data-l="price" data-i="'+i+'" value="'+esc(l.price)+'" inputmode="decimal" placeholder="Prix TTC €"><select class="in lv-vat" data-l="cat" data-i="'+i+'">'+CATS.map(function(c){return '<option value="'+c[0]+'"'+(c[0]===l.cat?' selected':'')+'>'+c[1]+'</option>'}).join('')+'</select><button class="btn ghost icon sm" data-rm="'+i+'" title="Retirer la ligne">'+ICON('x','sm')+'</button></div>'}).join('')+'</div>'+
      '<button class="btn ghost sm" data-add>'+ICON('plus','sm')+'Ajouter une ligne</button><div class="lv-total"><span>Total TTC</span><span class="num">'+F.eur(lines.reduce(function(s,l){return s+(parseFloat(String(l.price).replace(',','.'))||0)},0),true)+'</span></div><p class="lv-note">Le taux de TVA suit la nature de chaque ligne et votre régime ; la facture est numérotée à l’émission.</p><div class="lv-fmsg"></div></div>';
      b.querySelectorAll('[data-l]').forEach(function(x){x.addEventListener('change',function(){lines[+x.getAttribute('data-i')][x.getAttribute('data-l')]=x.value;if(x.getAttribute('data-l')==='price')draw()})});
      b.querySelectorAll('[data-ct]').forEach(function(x){x.addEventListener('click',function(){keep();ctype=x.getAttribute('data-ct');draw()})});
      b.querySelector('[data-add]').onclick=function(){keep();lines.push({label:'',qty:1,price:'',cat:lines[lines.length-1].cat});draw()};
      b.querySelectorAll('[data-rm]').forEach(function(x){x.onclick=function(){keep();if(lines.length>1)lines.splice(+x.getAttribute('data-rm'),1);draw()}});
      Object.keys(kept).forEach(function(id){var x=b.querySelector('#'+id);if(x)x.value=kept[id]})}
    function keep(){b.querySelectorAll('[data-l]').forEach(function(x){lines[+x.getAttribute('data-i')][x.getAttribute('data-l')]=x.value})}
    shEl.keep=keep;draw()},foot:'<button class="btn ghost" data-dr data-needs-net>Enregistrer le brouillon</button><button class="btn pri" data-is data-needs-net>'+ICON('send','sm')+'Émettre et envoyer</button>'});
  function val(id){var x=sh.querySelector('#'+id);return x?x.value.trim():''}
  function payload(){sh.keep&&sh.keep();var c=val('iv-c'),ls=lines.filter(function(l){return l.label||l.price}).map(function(l){var p=Math.round((parseFloat(String(l.price).replace(',','.'))||0)*100);return {label:l.label||'Prestation',quantity:1,unit_price:p,category:l.cat}});
    var cust;
    if(ctype==='member'){if(!c)throw new Error('Choisissez le client.');cust={customer_ref:c}}
    else if(ctype==='pro'){var siren=val('iv-ps').replace(/\s/g,'');if(!val('iv-pn'))throw new Error('Indiquez la raison sociale du client.');if(!/^\d{9}$/.test(siren))throw new Error('Le SIREN du client compte 9 chiffres (il figure sur son Kbis ou ses factures).');
      if(!val('iv-pa')||!val('iv-pz')||!val('iv-pc'))throw new Error('Indiquez l’adresse du client.');
      cust={customer_type:'business',customer_name:val('iv-pn'),customer_siren:siren,customer_vat:val('iv-pv').replace(/\s/g,'').toUpperCase()||undefined,customer_email:val('iv-pe')||undefined,
        customer_address:{line1:val('iv-pa'),zip:val('iv-pz'),city:val('iv-pc'),country:'FR'},buyer_reference:val('iv-pr')||undefined,delivery_address:val('iv-dl')?{line1:val('iv-dl'),zip:val('iv-pz'),city:val('iv-pc'),country:'FR'}:undefined}}
    else{if(!val('iv-pn'))throw new Error('Indiquez le nom du client.');cust={customer_type:'individual',customer_name:val('iv-pn'),customer_email:val('iv-pe')||undefined}}
    if(!ls.length)throw new Error('Ajoutez au moins une ligne.');if(ls.some(function(l){return l.unit_price<=0}))throw new Error('Chaque ligne doit avoir un prix.');
    return Object.assign(cust,{label:val('iv-l')||ls[0].label,due_date:val('iv-d')||undefined,price_mode:'ttc',lines:ls})}
  function go(issue,btn){var p;try{p=payload()}catch(e){sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(e.message)+'</span></div>';return}
    btnBusy(btn,true);PL.post('/api/invoices',p).then(function(r){var inv=r.invoice||r;return issue?PL.post('/api/invoices/'+inv.id+'/issue',{send:true}).then(function(x){return x.invoice||x}):inv}).then(function(inv){sh.close();P.toast(issue?'Facture '+(inv.number||'')+' émise et envoyée':'Brouillon enregistré');(done||P.rerender)()},function(e){btnBusy(btn,false);sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(e.unavailable?'La facturation arrive très bientôt sur votre espace.':PL.msg(e))+'</span></div>'})}
  sh.querySelector('[data-dr]').onclick=function(){go(false,this)};sh.querySelector('[data-is]').onclick=function(){go(true,this)}};
var METH=[['transfer','Virement'],['check','Chèque'],['cash','Espèces'],['card','Carte sur place'],['ancv','Chèques-vacances ANCV'],['pass_sport','Pass’Sport'],['sepa','Prélèvement'],['other','Autre']];
PL.importedInvoiceSheet=function(x){var r=x.rec||{},lines=Array.isArray(r.lines)&&r.lines.length?r.lines:[{libelle:r.label||'Prestation',quantite:1,total_ttc:+r.amount||0}];
  var pays=Array.isArray(r.payments)?r.payments:[];
  var sh=P.sheet({title:esc(x.number),icon:'invoice',body:'<div class="lv-msg info">'+ICON('info','sm')+'<span>Facture reprise de votre ancien logiciel : elle garde son numéro d’origine et ne se modifie pas.</span></div>'+
    '<div class="card flat" style="padding:4px 14px;margin-top:12px">'+[['Client',esc(who(x))],['Date',x.issue_date?F.date(x.issue_date):'–'],['Échéance',x.due_date?F.date(x.due_date):'–'],['Montant TTC',eur(x.total_ttc)],['Réglé',eur(x.paid_amount)],['Reste dû',eur(x.amount_due)]].map(function(k){return '<div class="hrow sp" style="padding:9px 0;border-bottom:1px solid var(--line)"><span class="mut">'+k[0]+'</span><b>'+k[1]+'</b></div>'}).join('')+'</div>'+
    '<div class="eyebrow" style="margin-top:14px">Lignes</div>'+lines.map(function(l){return '<div class="hrow sp" style="padding:6px 0"><span>'+esc(l.libelle||l.label||'Prestation')+'</span><span class="num">'+F.eur(+l.total_ttc||0,true)+'</span></div>'}).join('')+
    (pays.length?'<div class="eyebrow" style="margin-top:14px">Règlements</div>'+pays.map(function(p){return '<div class="hrow sp" style="padding:6px 0"><span>'+(p.date?F.date(p.date):'')+(p.method?' · '+esc(p.method):'')+(p.ref?' · '+esc(p.ref):'')+'</span><span class="num">'+F.eur(+p.amount||0,true)+'</span></div>'}).join(''):''),
    foot:'<button class="btn pri" data-ok>Fermer</button>'});sh.querySelector('[data-ok]').onclick=function(){sh.close()}};
PL.invoiceSheet=function(x,done){if(x&&x.imported)return PL.importedInvoiceSheet(x);var manager=PL.isManager();var sh=P.sheet({title:esc(x.number||'Brouillon'),icon:'invoice',body:function(b){
    b.innerHTML='<div class="stack" style="--g:16px"><div class="hrow sp"><div><div class="big num">'+eur(x.total_ttc)+'</div><div class="mut">'+esc(who(x))+' · '+esc(x.label||'')+'</div></div>'+invChip(x)+'</div>'+
      '<dl class="lv-kv"><dt>Date</dt><dd>'+(x.issue_date?F.dateY(x.issue_date):'Non émise')+'</dd><dt>Échéance</dt><dd>'+(x.due_date?F.dateY(x.due_date):'–')+'</dd><dt>Reste dû</dt><dd>'+eur(x.amount_due)+'</dd>'+(x.einvoice&&x.einvoice.channel&&x.einvoice.channel!=='none'?'<dt>Facture électronique</dt><dd>'+esc(x.einvoice.label||(x.einvoice.channel==='b2b'?'Transmise par la plateforme agréée':'Déclarée à l’administration (e-reporting)'))+'</dd>':'')+'</dl><div class="lv-ei-hist"></div>'+
      '<div class="lv-inv-act">'+(x.has_pdf?'<button class="btn" data-pdf data-needs-net>'+ICON('download','sm')+'PDF Factur-X</button>':'')+
      (manager&&x.status==='draft'?'<button class="btn pri" data-iss data-needs-net>'+ICON('send','sm')+'Émettre et envoyer</button><button class="btn ghost" data-deld data-needs-net style="color:var(--bad)">'+ICON('trash','sm')+'Supprimer</button>':'')+
      (manager&&x.status!=='draft'&&x.amount_due>0?'<button class="btn pri" data-cash data-needs-net>'+ICON('wallet','sm')+'Encaisser</button><button class="btn" data-link data-needs-net>'+ICON('link','sm')+'Lien de paiement</button>':'')+
      (manager&&x.status!=='draft'&&x.kind!=='credit_note'&&x.status!=='cancelled'?'<button class="btn ghost" data-cn data-needs-net>'+ICON('swap','sm')+'Établir un avoir</button>':'')+'</div><div class="lv-x"></div><div class="lv-onl"></div></div>'},
    foot:''});
  var X=sh.querySelector('.lv-x');function bad(e){X.innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(e.unavailable?'Cette action arrive très bientôt.':PL.msg(e))+'</span></div>'}
  /* paiements en ligne de la facture (gérant) : état, remboursement, paiement en plusieurs fois au guichet */
  var O=sh.querySelector('.lv-onl');
  function online(){if(!O||!manager||x.status==='draft'||x.kind==='credit_note')return;
    Promise.all([opt(PL.get('/api/pay/payments?invoice_id='+encodeURIComponent(x.id))),opt(PL.get('/api/pay/schedules?invoice_id='+encodeURIComponent(x.id))),opt(PL.get('/api/pay/options'))]).then(function(r){if(!O.isConnected)return;
      var pays=r[0].__err?[]:(r[0].payments||[]),scs=r[1].__err?[]:(r[1].schedules||[]).filter(function(s){return s.status==='active'||s.status==='pending_mandate'}),po=r[2].__err?{}:r[2];
      var ST={pending:['Commencé','warn'],processing:['Prélèvement en cours','acc'],succeeded:['Payé','ok'],failed:['Refusé','bad'],refunded:['Remboursé',''],partially_refunded:['Remboursé en partie','warn']};
      var h='';
      if(pays.length)h+='<div class="eyebrow" style="margin-top:16px">Paiements en ligne</div>'+pays.map(function(p){var s=ST[p.status]||[p.status,''],left=p.amount_cents-(p.refunded_cents||0);
        return '<div class="hrow sp wrap" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>'+(p.paid_at?F.date(String(p.paid_at).slice(0,10)):F.date(String(p.created_at).slice(0,10)))+' · '+esc(p.method==='sepa_debit'?'Prélèvement':p.method==='card'?'Carte':'En ligne')+(p.failure_reason?' · '+esc(p.failure_reason):'')+'</span><span class="hrow"><b class="num">'+eur(p.amount_cents)+'</b> '+U.chip(s[0],s[1],true)+
          ((p.status==='succeeded'||p.status==='partially_refunded')&&left>0?' <button class="btn ghost sm" data-refund="'+esc(p.id)+'" data-left="'+left+'" data-needs-net>Rembourser</button>':'')+'</span></div>'}).join('');
      if(scs.length)h+='<div class="eyebrow" style="margin-top:16px">Paiement en plusieurs fois</div>'+scs.map(function(s){return '<p class="lv-note" style="margin-top:6px">'+(s.status==='pending_mandate'?'En attente de la signature du mandat SEPA par l’adhérent.':s.count+' prélèvements : '+(s.installments||[]).map(function(i){return eur(i.amount_cents)+' le '+F.date(i.due_date)+(i.status==='paid'?' (payé)':i.status==='failed'?' (refusé)':'')}).join(', ')+'.')+' <button class="lv-a" data-unsched="'+esc(s.id)+'" type="button">Annuler l’échéancier</button></p>'}).join('');
      else if(po.installments&&x.amount_due>=2*(po.min_installment_cents||1000)&&x.status!=='cancelled')h+='<div style="margin-top:12px"><button class="btn ghost sm" data-split data-needs-net>'+ICON('calendar_add','sm')+'Proposer un paiement en plusieurs fois</button></div>';
      O.innerHTML=h;
      O.querySelectorAll('[data-refund]').forEach(function(bt){bt.onclick=function(){var left=+bt.getAttribute('data-left');
        X.innerHTML='<div class="lv-f" style="margin-top:6px"><label class="lv-fl"><span>Montant à rembourser (€)</span><input class="in num" id="rf-a" inputmode="decimal" value="'+(left/100).toFixed(2).replace('.',',')+'"></label><p class="lv-note">L’argent repart sur la carte ou le compte de l’adhérent sous 5 à 10 jours. La facture et la comptabilité sont mises à jour automatiquement : le montant remboursé redevient dû. Si la prestation est annulée, établissez aussi un avoir.</p><button class="btn pri" data-rfgo data-needs-net>Confirmer le remboursement</button></div>';
        var go=X.querySelector('[data-rfgo]');go.onclick=function(){var a=Math.round(parseFloat(X.querySelector('#rf-a').value.replace(',','.'))*100);if(!(a>0)||a>left)return bad({message:'Indiquez un montant entre 0,01 € et '+eur(left)+'.'});btnBusy(go,true);
          PL.post('/api/pay/payments/'+encodeURIComponent(bt.getAttribute('data-refund'))+'/refund',{amount_cents:a}).then(function(){after('Remboursement de '+eur(a)+' demandé à Stripe')},function(e){btnBusy(go,false);bad(e)})}}});
      O.querySelectorAll('[data-unsched]').forEach(function(bt){bt.onclick=function(){PL.del('/api/pay/schedules/'+encodeURIComponent(bt.getAttribute('data-unsched'))).then(function(){P.toast('Échéancier annulé');online()},bad)}});
      var sp=O.querySelector('[data-split]');if(sp)sp.onclick=function(){
        X.innerHTML='<div class="lv-f" style="margin-top:6px"><label class="lv-fl"><span>Nombre de prélèvements mensuels</span><select class="in" id="sp-n">'+[2,3,4,6,10,12].filter(function(n){return x.amount_due>=n*(po.min_installment_cents||1000)}).map(function(n){return '<option value="'+n+'"'+(n===3?' selected':'')+'>'+n+' fois</option>'}).join('')+'</select></label><p class="lv-note">Si l’adhérent n’a pas encore de prélèvement en place, la page Stripe s’ouvre sur cet appareil : il y saisit son IBAN au guichet. Le premier prélèvement a lieu dans 3 jours.</p><button class="btn pri" data-spgo data-needs-net>Mettre en place</button></div>';
        var go=X.querySelector('[data-spgo]');go.onclick=function(){btnBusy(go,true);PL.post('/api/pay/schedule',{invoice_id:x.id,count:+X.querySelector('#sp-n').value}).then(function(r){if(r.url)return PL.openUrl(r.url);after('Paiement en plusieurs fois mis en place')},function(e){btnBusy(go,false);bad(e)})}}})}
  online();
  function after(msg){sh.close();P.toast(msg);(done||P.rerender)()}
  var on=function(s,f){var e=sh.querySelector(s);if(e)e.onclick=function(){f(e)}};
  on('[data-pdf]',function(e){btnBusy(e,true);PL.download('/api/invoices/'+x.id+'/pdf',(x.number||'facture')+'.pdf').catch(bad).then(function(){btnBusy(e,false)})});
  on('[data-iss]',function(e){btnBusy(e,true);PL.post('/api/invoices/'+x.id+'/issue',{send:true}).then(function(r){after('Facture '+((r.invoice||r).number||'')+' émise')},function(er){btnBusy(e,false);bad(er)})});
  on('[data-deld]',function(e){PL.del('/api/invoices/'+x.id).then(function(){after('Brouillon supprimé')},bad)});
  on('[data-link]',function(e){btnBusy(e,true);PL.post('/api/pay/link',{invoice_id:x.id,send:true}).then(function(r){btnBusy(e,false);X.innerHTML='<div class="lv-msg ok">'+ICON('checkc','sm')+'<span>'+(r.sent?'Lien envoyé par e-mail. ':'')+'Valable jusqu’au '+F.dateL(String(r.expires_at).slice(0,10))+'.</span></div><div class="lv-secret" style="margin-top:8px">'+esc(r.url)+'</div>';copy(r.url,'Lien de paiement copié')},function(er){btnBusy(e,false);bad(er)})});
  /* historique des statuts renvoyés par la plateforme agréée */
  if(x.id&&x.einvoice&&x.einvoice.channel&&x.einvoice.channel!=='none'&&x.status!=='draft')(x.einvoice_events?Promise.resolve({invoice:x}):PL.get('/api/invoices/'+x.id)).then(function(j){var ev=(j&&j.invoice&&j.invoice.einvoice_events)||[],H=sh.querySelector('.lv-ei-hist');if(!H||!ev.length)return;
    H.innerHTML='<div class="eyebrow">Suivi de la plateforme</div>'+ev.map(function(e){return '<div class="hrow sp" style="padding:5px 0"><span>'+esc(e.label||e.code)+(e.reason?' <span class="mut">· '+esc(e.reason)+'</span>':'')+'</span><span class="mut">'+esc(F.date(String(e.at).slice(0,10)))+'</span></div>'}).join('')},function(){});
  on('[data-cn]',function(){X.innerHTML='<div class="lv-f" style="margin-top:6px"><label class="lv-fl"><span>Motif de l’avoir</span><input class="in" id="cn-r" placeholder="Prestation annulée"></label><p class="lv-note">L’avoir annule la facture pour son montant restant ; il est numéroté et envoyé au client.</p><button class="btn pri" data-cnok data-needs-net>'+ICON('swap','sm')+'Établir l’avoir</button></div>';
    var r=X.querySelector('#cn-r');r.focus();X.querySelector('[data-cnok]').onclick=function(){var e=this,why=r.value.trim();if(!why){r.focus();return}btnBusy(e,true);
      PL.post('/api/invoices/'+x.id+'/credit-note',{reason:why,send:true}).then(function(j){after('Avoir '+((j.credit_note&&j.credit_note.number)||'')+' établi')},function(er){btnBusy(e,false);bad(er)})}});
  on('[data-cash]',function(){X.innerHTML='<div class="lv-f" style="margin-top:6px"><div class="lv-row2"><label class="lv-fl"><span>Montant (€)</span><input class="in num" id="cs-a" inputmode="decimal" value="'+((x.amount_due||0)/100).toFixed(2).replace('.',',')+'"></label><label class="lv-fl"><span>Moyen</span><select class="in" id="cs-m">'+METH.map(function(m){return '<option value="'+m[0]+'">'+m[1]+'</option>'}).join('')+'</select></label></div><label class="lv-fl"><span>Date</span><input class="in" type="date" id="cs-d" value="'+PL.isoDay()+'"></label><button class="btn pri" data-cs data-needs-net>'+ICON('check','sm')+'Enregistrer le paiement</button></div>';
    X.querySelector('[data-cs]').onclick=function(){var a=Math.round(parseFloat(X.querySelector('#cs-a').value.replace(',','.'))*100);if(!(a>0))return bad({message:'Indiquez un montant.'});var me=X.querySelector('#cs-m').value;
      PL.post('/api/invoices/'+x.id+'/payments',{amount:a,amount_cents:a,method:me,paid_at:X.querySelector('#cs-d').value}).then(function(){after('Paiement de '+eur(a)+' enregistré')},bad)}})};

/* ---------- Côté adhérent : Mes factures, bouton Payer ---------- */
/* message clair selon le refus du serveur (jamais « pas activé » quand le vrai motif est autre) */
PL.payRefusal=function(e){var c=e&&e.code;
  if(c==='connect_not_ready'||c==='payments_not_enabled'||c==='sepa_not_enabled'||(e&&e.unavailable))return ['Paiement en ligne pas encore activé','Votre club n’a pas encore activé le paiement en ligne. Vous pouvez régler cette facture à l’accueil (chèque, espèces, carte ou virement) : elle passera en « Payée » dès que le club aura enregistré votre règlement.'];
  if(c==='nothing_due')return ['Facture déjà réglée','Cette facture est déjà réglée. Rechargez la page pour voir l’état à jour.'];
  if(c==='schedule_active')return ['Paiement en plusieurs fois en cours',PL.msg(e)];
  if(e&&(e.status===409||e.status===402))return ['Paiement impossible pour le moment',PL.msg(e)];
  return null};
function renderMyInvoices(el){var run=screen(el,ph('Mes factures','Payez en ligne par carte ou prélèvement, téléchargez vos factures.'),function(){return Promise.all([PL.get('/api/invoices'),opt(PL.get('/api/pay/options')),opt(PL.get('/api/pay/mandates')),opt(PL.get('/api/pay/schedules'))])},function(b,d){
    var list=(d[0].invoices||d[0].items||d[0]||[]).filter(function(x){return x.status!=='draft'}),po=d[1].__err?{}:d[1],off=!d[1].__err&&po.enabled===false;
    var mandates=d[2].__err?[]:(d[2].mandates||[]).filter(function(m){return m.status==='active'}),scheds=d[3].__err?[]:(d[3].schedules||[]).filter(function(s){return s.status==='active'||s.status==='pending_mandate'});
    var schedOf=function(id){return scheds.filter(function(s){return s.invoice_id===id&&s.status==='active'})[0]};
    if(q('paiement')==='succes'){P.toast('Merci, votre paiement est enregistré.');cleanQuery()}else if(q('paiement')==='annule'){P.toast('Paiement annulé : rien n’a été débité.',{icon:'info'});cleanQuery()}else if(q('prelevement')==='succes'){P.toast('Prélèvement SEPA mis en place.');cleanQuery()}else if(q('prelevement')==='annule'){P.toast('Prélèvement non mis en place : rien n’a changé.',{icon:'info'});cleanQuery()}
    else if(q('echeancier')==='succes'){P.toast('Paiement en plusieurs fois mis en place.');cleanQuery()}else if(q('echeancier')==='annule'){P.toast('Paiement en plusieurs fois abandonné : rien n’a été débité.',{icon:'info'});cleanQuery()}
    var due=list.filter(function(x){return x.amount_due>0&&x.kind!=='credit_note'&&!schedOf(x.id)}),total=due.reduce(function(s,x){return s+x.amount_due},0);
    var h='<div class="card pad '+(total?'tint d-mo':'tint d-hz')+'" style="margin-bottom:16px"><div class="eyebrow">'+(total?'À régler':'Tout est réglé')+'</div><div class="big num" style="margin:8px 0">'+eur(total)+'</div>'+
      (total?(off?'<p class="lv-note" style="margin-top:4px" data-pay-off>Le paiement en ligne n’est pas encore activé par votre club : vous pouvez régler à l’accueil (chèque, espèces, carte ou virement).</p>':'<button class="btn pri lg" data-payall data-needs-net>'+ICON('card','sm')+'Payer '+(due.length>1?'la plus ancienne':'maintenant')+'</button>'):'<p class="lv-note">Merci, aucune facture en attente.</p>')+'</div>';
    /* prélèvement automatique : état, mise en place, arrêt */
    /* un mandat signé pour un paiement en plusieurs fois n'est pas un prélèvement automatique « en pause » */
    mandates.sort(function(x,y){return (y.autopay?1:0)-(x.autopay?1:0)});
    if(mandates.length){var md=mandates[0],forSched=!md.autopay&&md.schedule_id;
      h+='<div class="card pad" style="margin-bottom:16px"><div class="hrow wrap sp"><div><div class="eyebrow">Prélèvement automatique</div><div style="margin-top:6px"><b>'+esc(md.label||'Prélèvement SEPA')+'</b> '+U.chip(md.autopay?'Actif':forSched?'Paiement en plusieurs fois':'En pause',md.autopay?'ok':forSched?'acc':'warn',true)+'</div><p class="lv-note" style="margin-top:6px">'+(md.autopay?'Chaque nouvelle facture est prélevée automatiquement. Vous êtes prévenu par e-mail 3 jours avant.':forSched?'Ce compte sert à vos paiements en plusieurs fois. Vos autres factures ne sont pas prélevées automatiquement.':'Vos factures ne sont plus prélevées automatiquement.')+'</p></div>'+
      '<div class="hrow wrap"><button class="btn ghost sm" data-autopay="'+esc(md.id)+'" data-on="'+(md.autopay?0:1)+'" data-needs-net>'+(md.autopay?'Mettre en pause':forSched?'Prélever aussi mes prochaines factures':'Réactiver')+'</button><button class="btn ghost sm" data-revoke="'+esc(md.id)+'" style="color:var(--bad)" data-needs-net>Arrêter le prélèvement</button></div></div></div>'}
    else if(po.mandate)h+='<div class="card pad" style="margin-bottom:16px"><div class="eyebrow">Prélèvement automatique</div><p class="lv-note" style="margin:6px 0 12px">Ne pensez plus à vos factures : elles sont prélevées sur votre compte à leur échéance, avec un e-mail 3 jours avant. Vous pouvez arrêter à tout moment.</p><button class="btn" data-sepa data-needs-net>'+ICON('bank','sm')+'Mettre en place le prélèvement</button></div>';
    var minSplit=2*(po.min_installment_cents||1000);
    h+=list.length?'<div class="list card">'+list.map(function(x){var sc=schedOf(x.id),next=sc&&(sc.installments||[]).filter(function(i){return i.status==='scheduled'})[0];
      return '<div class="li lv-inv"><span class="ico sm">'+ICON('invoice','sm')+'</span><div class="grow"><b>'+esc(x.label||x.number)+'</b><div class="xs mut">'+esc(x.number||'')+(x.issue_date?' · '+F.date(x.issue_date):'')+'</div><div class="lv-inv-st">'+invChip(x)+(sc?' '+U.chip('En '+sc.count+' fois','acc',true):'')+'</div>'+
        (sc&&next?'<div class="xs mut" style="margin-top:4px">Prochain prélèvement : '+eur(next.amount_cents)+' le '+F.date(next.due_date)+'</div>':'')+'</div><div class="lv-inv-r"><span class="num b">'+eur(x.total_ttc)+'</span><span class="lv-inv-b">'+
      (x.amount_due>0&&x.kind!=='credit_note'&&!off&&!sc?'<button class="btn pri sm" data-pay="'+esc(x.id)+'" data-needs-net>Payer</button>'+(po.installments&&x.amount_due>=minSplit?'<button class="btn ghost sm" data-split="'+esc(x.id)+'" data-needs-net>En plusieurs fois</button>':''):'')+(x.has_pdf?'<button class="btn ghost icon sm" data-pdf="'+esc(x.id)+'" title="Télécharger le PDF">'+ICON('download','sm')+'</button>':'')+'</span></div></div>'}).join('')+'</div>':U.empty('invoice','Aucune facture','Vos factures apparaîtront ici dès leur émission.');
    b.innerHTML=h;
    function refusal(e){var r=PL.payRefusal(e);if(!r)return PL.fail(e,'Paiement');var sh=P.sheet({title:r[0],icon:'card',body:'<p>'+esc(r[1])+'</p>',foot:'<button class="btn pri" data-x2>J’ai compris</button>'});sh.querySelector('[data-x2]').onclick=function(){sh.close()}}
    function pay(id,btn){btnBusy(btn,true);PL.post('/api/pay/invoice/'+encodeURIComponent(id),{}).then(function(r){if(r&&r.url)PL.openUrl(r.url);else{btnBusy(btn,false);P.toast('Le paiement n’a pas pu démarrer. Réessayez dans un instant.',{icon:'alert'})}},function(e){btnBusy(btn,false);refusal(e)})}
    function split(x){var max=Math.min(po.max_installments||12,Math.floor(x.amount_due/(po.min_installment_cents||1000))),opts=[2,3,4,6,10,12].filter(function(n){return n<=max}),n=opts.indexOf(3)>=0?3:opts[0];
      var sh=P.sheet({title:'Payer en plusieurs fois',icon:'calendar_add',body:function(bb){function draw(){var per=Math.floor(x.amount_due/n),first=x.amount_due-per*(n-1);
          bb.innerHTML='<p class="lv-note">'+esc(x.label||x.number||'Facture')+' · reste à payer <b>'+eur(x.amount_due)+'</b>. Prélèvement SEPA chaque mois, le premier dans 3 jours. Sans frais pour vous.</p><div style="margin:14px 0">'+U.seg(opts.map(function(k){return [String(k),k+' fois']}),String(n),'data-n')+'</div>'+
            '<div class="card flat" style="padding:4px 14px">'+(first!==per?'<div class="hrow sp" style="padding:8px 0"><span>1<sup>re</sup> échéance</span><b class="num">'+eur(first)+'</b></div><div class="hrow sp" style="padding:8px 0"><span>puis '+(n-1)+' fois</span><b class="num">'+eur(per)+'</b></div>':'<div class="hrow sp" style="padding:8px 0"><span>'+n+' échéances de</span><b class="num">'+eur(per)+'</b></div>')+'</div>'+
            '<p class="lv-note" style="margin-top:10px">'+(mandates.length?'Votre prélèvement déjà en place ('+esc(mandates[0].label||'IBAN enregistré')+') sera utilisé.':'Stripe, notre partenaire de paiement, vous demandera votre IBAN pour signer le mandat de prélèvement.')+'</p><div class="lv-fmsg"></div>';
          bb.querySelectorAll('[data-n]').forEach(function(k){k.onclick=function(){n=+k.getAttribute('data-n');draw()}})}draw()},
        foot:'<button class="btn ghost" data-x>Annuler</button><button class="btn pri" data-go2 data-needs-net>Valider</button>'});
      sh.querySelector('[data-x]').onclick=function(){sh.close()};
      var go=sh.querySelector('[data-go2]');go.onclick=function(){btnBusy(go,true);PL.post('/api/pay/schedule',{invoice_id:x.id,count:n}).then(function(r){if(r.url)return PL.openUrl(r.url);sh.close();P.toast('Paiement en '+n+' fois mis en place.');run()},function(e){btnBusy(go,false);var r=PL.payRefusal(e);sh.querySelector('.lv-fmsg').innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(r?r[1]:PL.msg(e))+'</span></div>'})}}
    b.querySelectorAll('[data-pay]').forEach(function(x){x.onclick=function(){pay(x.getAttribute('data-pay'),x)}});
    b.querySelectorAll('[data-split]').forEach(function(x){x.onclick=function(){var inv=list.filter(function(y){return y.id===x.getAttribute('data-split')})[0];if(inv)split(inv)}});
    var pa=b.querySelector('[data-payall]');if(pa)pa.onclick=function(){var o=due.sort(function(a,c){return String(a.due_date).localeCompare(String(c.due_date))})[0];pay(o.id,pa)};
    var sp=b.querySelector('[data-sepa]');if(sp)sp.onclick=function(){btnBusy(sp,true);PL.post('/api/pay/mandate',{}).then(function(r){PL.openUrl(r.url)},function(e){btnBusy(sp,false);refusal(e)})};
    var ap=b.querySelector('[data-autopay]');if(ap)ap.onclick=function(){btnBusy(ap,true);PL.api('PATCH','/api/pay/mandates/'+encodeURIComponent(ap.getAttribute('data-autopay')),{autopay:ap.getAttribute('data-on')==='1'}).then(function(){P.toast(ap.getAttribute('data-on')==='1'?'Prélèvement automatique réactivé':'Prélèvement automatique en pause');run()},function(e){btnBusy(ap,false);PL.fail(e,'Prélèvement')})};
    var rv=b.querySelector('[data-revoke]');if(rv)rv.onclick=function(){var sh=P.sheet({title:'Arrêter le prélèvement ?',icon:'bank',body:'<p>Vos prochaines factures ne seront plus prélevées et les paiements en plusieurs fois en cours s’arrêtent : il faudra régler le reste autrement.</p>',foot:'<button class="btn ghost" data-x>Garder</button><button class="btn pri" data-ok style="background:var(--bad)">Arrêter</button>'});
      sh.querySelector('[data-x]').onclick=function(){sh.close()};sh.querySelector('[data-ok]').onclick=function(){PL.del('/api/pay/mandates/'+encodeURIComponent(rv.getAttribute('data-revoke'))).then(function(){sh.close();P.toast('Prélèvement arrêté');run()},function(e){sh.close();PL.fail(e,'Prélèvement')})}};
    b.querySelectorAll('[data-pdf]').forEach(function(x){x.onclick=function(){PL.download('/api/invoices/'+x.getAttribute('data-pdf')+'/pdf').catch(function(e){PL.fail(e,'PDF')})}})})}

/* ---------- Espace comptable ---------- */
function renderCptHome(el){screen(el,ph('Bonjour'+(PL.user&&PL.user.first?' '+esc(PL.user.first):''),'Espace comptable de '+esc(D.club.name)+'.'),function(){return PL.get('/api/invoices')},function(b,d){var list=d.invoices||d.items||d||[];
    var y=String(YEAR),inY=list.filter(function(x){return String(x.issue_date||'').slice(0,4)===y&&x.status!=='draft'}),ca=inY.filter(function(x){return x.kind!=='credit_note'}).reduce(function(s,x){return s+(x.total_ttc||0)},0),due=inY.reduce(function(s,x){return s+(x.amount_due||0)},0);
    b.innerHTML='<div class="g3 rise" style="margin-bottom:16px">'+U.kpi({label:'Facturé en '+y,count:Math.round(ca/100),fmt:'eur',icon:'invoice',dom:'argent'})+U.kpi({label:'Factures émises',value:inY.length,icon:'doc'})+U.kpi({label:'Reste à encaisser',count:Math.round(due/100),fmt:'eur',icon:'wallet'})+'</div>'+exportsCard();bindExports(b)})}
function renderCptInv(el){screen(el,ph('Factures','Lecture seule : les factures émises et leurs encaissements.'),function(){return PL.get('/api/invoices')},function(b,d){var list=(d.invoices||d.items||d||[]).filter(function(x){return x.status!=='draft'});
    b.innerHTML=list.length?U.table([{k:'n',l:'Numéro',f:function(x){return '<b class="num">'+esc(x.number)+'</b>'}},{k:'c',l:'Client',f:function(x){return esc(who(x))}},{k:'d',l:'Date',f:function(x){return x.issue_date?F.date(x.issue_date):''}},{k:'t',l:'TTC',n:true,f:function(x){return eur(x.total_ttc)}},{k:'s',l:'État',f:invChip}],list,{click:true,key:'id'}):U.empty('invoice','Aucune facture émise','');
    b.querySelectorAll('[data-row]').forEach(function(r){r.onclick=function(){var x=list.filter(function(y){return y.id===r.getAttribute('data-row')})[0];if(x)PL.invoiceSheet(x)}})})}
function renderCptExp(el){el.innerHTML=ph('Exports','FEC, journal des ventes et archives PDF.')+exportsCard();bindExports(el)}

/* ---------- Enregistrement ---------- */
P.mod({id:'lv-abonnement',role:'gerant',group:'Plateforme',title:'Abonnement',icon:'card',n:45,phoneTitle:'Abonnement',render:renderAbo});
P.mod({id:'lv-paiements',role:'gerant',group:'Finances',title:'Paiements en ligne',icon:'card',n:35,phoneTitle:'Paiements',render:renderPay});
P.mod({id:'lv-acces',role:'gerant',group:'Équipe',title:'Accès et invitations',icon:'shield',n:20,phoneTitle:'Accès',render:renderAccess});
P.mod({id:'lv-comptable',role:'gerant',group:'Finances',title:'Comptable',icon:'accounting',n:25,phoneTitle:'Comptable',render:renderAccountant});
P.mod({id:'lv-calendriers',role:'gerant',group:'Plateforme',title:'Calendriers',icon:'calendar_add',n:47,phoneTitle:'Calendriers',render:renderCal});
P.mod({id:'lv-cles',role:'gerant',group:'Plateforme',title:'Clés d’API',icon:'key',n:48,phoneTitle:'Clés d’API',render:renderKeys});
P.mod({id:'lv-connecteurs-emp',role:'employe',group:'Moi',title:'Connecteurs',icon:'plug',n:65,phoneTitle:'Connecteurs',render:renderConnectors});
P.mod({id:'lv-cal-emp',role:'employe',group:'Moi',title:'Calendrier',icon:'calendar_add',n:60,render:renderCal});
P.mod({id:'lv-cal-coach',role:'coach',group:'Compte',title:'Calendrier',icon:'calendar_add',n:60,render:renderCal});
P.mod({id:'lv-cal-adh',role:'adherent',group:'Compte',title:'Calendrier',icon:'calendar_add',n:60,render:renderCal});
P.mod({id:'cpt-accueil',role:'comptable',group:'Comptabilité',title:'Accueil',icon:'today',n:10,short:'Accueil',render:renderCptHome});
P.mod({id:'cpt-factures',role:'comptable',group:'Comptabilité',title:'Factures',icon:'invoice',n:20,short:'Factures',render:renderCptInv});
P.mod({id:'cpt-exports',role:'comptable',group:'Comptabilité',title:'Exports',icon:'download',n:30,short:'Exports',render:renderCptExp});
P.mod({id:'cpt-cal',role:'comptable',group:'Compte',title:'Abonnement du club',icon:'card',n:40,render:renderAbo});
/* écrans de la démo remplacés par leur version branchée (même identifiant : les liens croisés continuent de marcher) */
/* Comptabilité : la démo affiche un compte bancaire fictif ; tant qu'aucune banque n'est reliée, on montre l'espace comptable réel */
function renderCompta(el,ctx){el.innerHTML='<div class="lv-msg info" style="margin-bottom:16px;align-items:center">'+ICON('info','sm')+'<span class="grow">La liaison automatique avec votre banque arrive bientôt. Aujourd’hui : importez le relevé de votre banque (CSV ou OFX), '+esc(PL.brandName())+' propose la facture de chaque virement reçu et enregistre le règlement.</span>'+(PL.isManager()?'<button class="btn sm" data-releve>'+ICON('bank','sm')+'Importer un relevé</button>':'')+'</div><div data-cpt></div>';var rl=el.querySelector('[data-releve]');if(rl)rl.onclick=function(){PL.bankImport()};renderAccountant(el.querySelector('[data-cpt]'),ctx)}
PL.replaced=[{id:'compta',render:renderCompta},{id:'facturation',render:renderInvoices},{id:'import',render:renderImport,title:'Importer'},{id:'adh-paiements',render:renderMyInvoices},{id:'connecteurs',render:renderConnectors}];
/* chemins de retour de Stripe et liens directs */
PL.PATHS={'/abonnement':'lv-abonnement','/paiements-en-ligne':'lv-paiements','/mes-factures':'adh-paiements','/factures':'facturation','/calendriers':'lv-calendriers','/reglages/connecteurs':'connecteurs','/connecteurs':'connecteurs'};
/* message de la lecture seule selon le rôle et le motif (bootstrap plan_access) */
PL.planMessage=function(){var a=PL.planAccess||{},r=a.reason||'';if(!PL.isManager())return 'Les modifications sont en pause : l’abonnement de votre club est à régulariser. Vous pouvez toujours consulter vos informations et payer vos factures.';
  return r==='blocked_trial'?'Votre essai est terminé : vos données sont en lecture seule. Choisissez une offre pour tout retrouver.':r==='blocked_canceled'?'Votre abonnement est résilié : vos données sont en lecture seule.':'Le paiement de votre abonnement n’a pas abouti : vos données sont en lecture seule.'};
/* délai de grâce (essai fini ou paiement refusé) : avertissement orange pour les gérants, avec la date */
PL.planWarn=function(){var a=PL.planAccess;if(!a||!PL.isManager()||(a.reason!=='trial_grace'&&a.reason!=='past_due_grace')||document.querySelector('.lv-planbar'))return;var v=P.app()&&P.app().querySelector('.main .view');if(!v)return;
  var d=a.write_blocked_at?F.dateL(String(a.write_blocked_at).slice(0,10)):'';var b=document.createElement('div');b.className='lv-banner lv-planbar';b.style.margin='10px 16px 0';b.style.background='var(--warn-pale, #fff4e0)';b.style.color='var(--warn, #9a5b00)';
  b.innerHTML=ICON('alert','sm')+'<span class="grow">'+esc(a.reason==='trial_grace'?'Votre essai est terminé. Choisissez une offre avant le '+d+' pour continuer à modifier vos données.':'Le paiement de votre abonnement n’a pas abouti. Régularisez avant le '+d+' pour ne rien interrompre.')+'</span><button class="btn sm" data-go="lv-abonnement">'+(a.reason==='trial_grace'?'Choisir une offre':'Régulariser')+'</button>';v.parentNode.insertBefore(b,v)};
PL.planBanner=function(m){if(document.querySelector('.lv-planbar'))return;var v=P.app()&&P.app().querySelector('.main .view');if(!v)return;var b=document.createElement('div');b.className='lv-banner lv-planbar';b.style.margin='10px 16px 0';b.style.background='var(--bad-pale)';b.style.color='var(--bad)';
  b.innerHTML=ICON('alert','sm')+'<span class="grow">'+esc(m||'Votre abonnement est en attente de paiement : les modifications sont suspendues.')+'</span>'+(PL.isManager()?'<button class="btn sm" data-go="lv-abonnement">Régulariser</button>':'');v.parentNode.insertBefore(b,v)};
})();
/* préférences d'e-mail (lot D : GET/PUT /api/mail/preferences), ouvertes par /reglages/notifications et le menu du compte */
(function(){var P=window.P,PL=window.PL,esc=P.fmt.esc;
PL.notifPrefs=function(){var sh=P.sheet({title:'E-mails et notifications',icon:'bell',body:function(b){b.innerHTML='<div class="lv-dots" style="padding:16px"><i></i><i></i><i></i></div>';
  PL.get('/api/mail/preferences').then(function(j){var cats=j.categories||[];
    b.innerHTML='<p class="lv-sub" style="margin-top:0">Envoyés à <b>'+esc(j.email||'')+'</b>.</p>'+(j.blocked?'<div class="lv-msg">'+ICON('alert','sm')+'<span>Les e-mails vers cette adresse sont bloqués (rebond ou signalement). <button class="lv-a" data-res type="button">Les réactiver</button></span></div>':'')+
      '<div class="list">'+cats.map(function(c){return '<div class="li"><div class="grow"><b>'+esc(c.label||c.key)+'</b></div>'+P.ui.tog(!!c.enabled,'np-'+c.key)+'</div>'}).join('')+'</div>'+
      (j.essential?'<p class="lv-note" style="margin-top:12px">Toujours envoyés : '+esc(String(j.essential).toLowerCase())+'.</p>':'');
    b.querySelectorAll('[id^="np-"]').forEach(function(t){t.setAttribute('data-manual','');t.onclick=function(){var on=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',on);var o={};o[t.id.slice(3)]=on;
      PL.put('/api/mail/preferences',{categories:o}).then(function(){P.toast('Préférence enregistrée')},function(e){t.setAttribute('aria-checked',!on);PL.fail(e,'Notifications')})}});
    var r=b.querySelector('[data-res]');if(r)r.onclick=function(){PL.put('/api/mail/preferences',{resubscribe:true}).then(function(){P.toast('E-mails réactivés');sh.close()},function(e){PL.fail(e)})}},
    function(e){b.innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(e.unavailable?'Les préférences d’e-mail arrivent très bientôt.':PL.msg(e))+'</span></div>'})}})};
})();
