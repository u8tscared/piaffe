/* Lot D · Vue gérant : adhérents, fiche adhérent, pensions et demi-pensions, contrats et signature, boutique et stages */
(function(){
var D=P.D,F=P.fmt,U=P.ui,C=P.chart,$=P.$,$$=P.$$,E=F.esc;

/* ---------- Outils ---------- */
function hsh(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function R(id,salt,n){return hsh(id+'|'+salt)%n}
function sum(a,f){return a.reduce(function(t,x){return t+(f?f(x):x)},0)}
function pl(n,s,p){return n+' '+(n>1?(p||s+'s'):s)}
function sq(c,icon,cls){return '<span class="av sq '+(cls||'')+'" style="--c:var(--'+c+'-pale);color:var(--'+c+')">'+ICON(icon,cls==='sm'?'sm':'')+'</span>'}
function ini(first,last,c,cls){return '<span class="av '+(cls||'')+'" style="--c:var(--'+(c||'c3')+')">'+E((first[0]||'')+(last[0]||''))+'</span>'}
function fact(l,v){return '<div class="cl-f"><span>'+l+'</span><b>'+v+'</b></div>'}
function on(root,sel,fn){root.addEventListener('click',function(e){var t=e.target.closest(sel);if(t&&root.contains(t))fn(t,e)})}
function nm(m){return m?m.first+' '+m.last:''}
function sw(b){if(!b)return;b.classList.remove('cl-sw','fade');void b.offsetWidth;b.classList.add('cl-sw')}
var NOW='17 nov. 2026 à 9 h 41';
/* démo publique ou bac à sable : jeu d'exemple complet. Club réel : uniquement ses données (rien d'inventé). */
var DEMO=!D.me||(D.me.gerant==='s01'&&!(window.PL&&PL.personIds))||!!(window.PL&&PL.sandbox);
function gName(){var id=D.me&&D.me.gerant,p=id&&(D.staffer(id)||D.person(id));var n=p?((p.first||'')+' '+(p.last||'')).trim():'';return n||(window.PL&&PL.user?((PL.user.first||'')+' '+(PL.user.last||'')).trim():'')}
if(!DEMO)NOW=(function(){var d=new Date();return P.fmt.date(d)+' '+d.getFullYear()+' à '+d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0')})();
var MALE=/^(Lucas|Hugo|Louis|Arthur|Jules|Nathan|Tom|Paul|Gabriel|Raphaël|Pierre|Malo|Noé)$/;function fe(p){return MALE.test(p.first)?'':'e'}

/* =====================================================================
   Données ajoutées par ce lot
   ===================================================================== */
D.signups=D.signups||[
 {id:'in1',first:'Lina',last:'Carpentier',age:8,c:'c6',parent:'Aurélie Carpentier',wish:'Galop 1-2 · samedi 9 h',forfait:'f1',paid:'Acompte de 150 € payé par carte',docs:[1,1,1],when:'il y a 2 h',note:'A déjà fait deux stages poney cet été.'},
 {id:'in2',first:'Malo',last:'Tessier',age:5,c:'c4',parent:'Nicolas Tessier',wish:'Baby poney · mercredi 10 h',forfait:'f4',paid:'Trimestre payé, 195 €',docs:[1,1,0],when:'hier, 21 h 14',note:'Pass’Sport de 50 € à déduire, code fourni.'},
 {id:'in3',first:'Margaux',last:'Renard',age:34,c:'c5',parent:null,wish:'Adultes débutants · lundi 19 h',forfait:'f3',paid:'Carte 10 séances payée, 290 €',docs:[1,null,1],when:'hier, 18 h 02',note:'Reprend après dix ans d’arrêt.'},
 {id:'in4',first:'Noé',last:'Barbier',age:11,c:'c3',parent:'Hélène Barbier',wish:'Galop 2-3 · mercredi 14 h',forfait:'f1',paid:'Mandat SEPA signé, 10 échéances de 78 €',docs:[0,1,1],when:'lun. 16 nov.',note:'Questionnaire de santé à compléter par le parent.'}];

D.pensionPlans=D.pensionPlans||[
 {id:'pc',name:'Pension complète',price:520,icon:'stable',inc:['Box sur paille ou copeaux','Foin à volonté et 3 repas','Paddock 5 jours sur 7','Accès à toutes les installations']},
 {id:'pt',name:'Pension travail',price:690,icon:'whistle',inc:['Toute la pension complète','2 séances de travail par semaine','Paddock 7 jours sur 7','Compte rendu vidéo mensuel']},
 {id:'pp',name:'Pension pré',price:290,icon:'paddock',inc:['Prairie avec abri, en troupeau','Foin de novembre à avril','Surveillance matin et soir','Accès à toutes les installations']},
 {id:'pb',name:'Box seul',price:340,icon:'key',inc:['Box, eau et électricité','Litière fournie','Vous nourrissez et sortez','Accès à toutes les installations']}];
D.pensionExtras=D.pensionExtras||[
 {id:'pad',name:'Sortie au paddock',short:'paddock',price:4,icon:'paddock'},
 {id:'couv',name:'Pose et retrait de couverture',short:'couverture',price:2,icon:'layers'},
 {id:'dou',name:'Douche',short:'douche',price:8,icon:'drop'},
 {id:'trav',name:'Travail par un moniteur',short:'travail',price:28,icon:'whistle'},
 {id:'long',name:'Longe ou marcheur',short:'longe',price:12,icon:'rotate'},
 {id:'soin',name:'Soin quotidien sur ordonnance',short:'soin',price:5,icon:'care'}];
D.boxWait=D.boxWait||[
 {id:'w1',name:'Stéphanie Collin',horse:'Fidji des Aulnes',breed:'Selle Français, jument de 9 ans',plan:'pc',from:'2026-12-01',since:'2026-10-02',c:'c1',note:'Vient d’une écurie de Rambouillet. Souhaite un box avec fenêtre.'},
 {id:'w2',name:'Camille Roger',horse:'Quenotte',breed:'Welsh, ponette de 7 ans',plan:'pt',from:'2026-12-15',since:'2026-11-03',c:'c6',note:'Ponette de CSO à remettre en route, deux séances par semaine.'},
 {id:'w3',name:'Olivier Marchand',horse:'Baltazar',breed:'Cob normand, hongre de 14 ans',plan:'pp',from:'2027-01-04',since:'2026-10-19',c:'c7',note:'Cheval de loisir, habitué à vivre dehors toute l’année.'},
 {id:'w4',name:'Sarah Michel',horse:'Néron du Gué',breed:'Lusitanien, hongre de 6 ans',plan:'pb',from:'2027-02-01',since:'2026-11-12',c:'c5',note:'Déjà propriétaire de Domino au club. Deuxième cheval.'}];

D.camps=D.camps||[
 {id:'st1',title:'Stage de Noël, Galops 1 à 4',from:'2026-12-21',to:'2026-12-24',hours:'10 h à 16 h 30',level:'Galop 1 à 4 · 7 à 14 ans',cap:16,taken:13,wait:0,price:240,day:68,coach:'s03',online:true,opts:'Repas du midi 9 €, passage de galop 35 €'},
 {id:'st2',title:'Perfectionnement CSO',from:'2026-12-28',to:'2026-12-30',hours:'9 h 30 à 17 h',level:'Galop 5 à 7 · ados et adultes',cap:8,taken:8,wait:3,price:210,day:78,coach:'s04',online:true,opts:'Location d’un cheval du club 15 € par jour'},
 {id:'st3',title:'Découverte poney',from:'2026-12-22',to:'2026-12-23',hours:'10 h à 12 h',level:'Débutants · 4 à 7 ans',cap:8,taken:5,wait:0,price:70,day:38,coach:'s08',online:true,opts:'Goûter offert'},
 {id:'st4',title:'Passage des Galops 3 et 4',from:'2027-01-02',to:'2027-01-03',hours:'10 h à 17 h',level:'Galop 2 et 3 validés',cap:12,taken:7,wait:0,price:130,day:70,coach:'s02',online:true,opts:'Frais d’examen inclus'},
 {id:'st5',title:'Vacances d’hiver, multi-activités',from:'2027-02-15',to:'2027-02-19',hours:'10 h à 16 h 30',level:'Tous niveaux · 7 à 16 ans',cap:20,taken:4,wait:0,price:310,day:70,coach:'s03',online:false,opts:'Voltige, pony-games, soins, balade'}];
D.clubEvents=D.clubEvents||[
 {id:'ev1',kind:'Anniversaire poney',title:'Anniversaire de Jeanne, 8 ans',date:'2026-11-21',time:'14 h à 16 h 30',who:'Famille Perrin',n:10,cap:12,price:220,st:'Acompte de 66 € payé',ok:true,icon:'gift'},
 {id:'ev2',kind:'Anniversaire poney',title:'Anniversaire de Sacha, 6 ans',date:'2026-11-28',time:'14 h à 16 h 30',who:'Famille Laurent',n:8,cap:12,price:220,st:'Acompte à relancer',ok:false,icon:'gift'},
 {id:'ev3',kind:'Baptême poney',title:'Baptêmes du dimanche',date:'2026-11-22',time:'11 h à 12 h 30',who:'Créneaux de 15 minutes',n:4,cap:6,price:12,st:'2 créneaux libres',ok:true,icon:'child'},
 {id:'ev4',kind:'Événement du club',title:'Hunter Club à domicile',date:'2026-12-06',time:'Toute la journée',who:'Buvette et tombola',n:22,cap:60,price:0,st:'22 engagés, 14 bénévoles inscrits',ok:true,icon:'trophy'},
 {id:'ev5',kind:'Événement du club',title:'Fête de Noël et spectacle',date:'2026-12-19',time:'17 h à 20 h',who:'Entrée libre, repas sur réservation',n:86,cap:120,price:14,st:'86 repas réservés',ok:true,icon:'star'},
 {id:'ev6',kind:'Baptême poney',title:'Baptêmes du dimanche',date:'2026-11-29',time:'11 h à 12 h 30',who:'Créneaux de 15 minutes',n:1,cap:6,price:12,st:'5 créneaux libres',ok:true,icon:'child'}];
D.giftcards=D.giftcards||[
 {code:'TIL-8K2F-41',amount:100,rest:100,buyer:'Hélène Barbier',to:'Noé Barbier',date:'2026-11-15',msg:'Joyeux anniversaire'},
 {code:'TIL-3M9C-07',amount:60,rest:22,buyer:'Sophie Lambert',to:'Mila Lambert',date:'2026-10-28',msg:'Pour ta première carte de séances'},
 {code:'TIL-6T1A-93',amount:290,rest:290,buyer:'Comité d’entreprise Safran',to:'À attribuer',date:'2026-11-09',msg:'Carte 10 séances'},
 {code:'TIL-2B7X-58',amount:40,rest:0,buyer:'Pierre Roussel',to:'Clara Roussel',date:'2026-09-12',msg:'Baptême et balade'},
 {code:'TIL-9Q4D-12',amount:150,rest:150,buyer:'Valérie Durand',to:'Lou Durand',date:'2026-11-16',msg:'Stage de Noël'}];
D.shopItems=D.shopItems||[
 {id:'p01',name:'Séance à l’unité',cat:'Séances',price:32,vat:5.5,stock:null,sold:41,icon:'ticket'},
 {id:'p02',name:'Carte 10 séances',cat:'Séances',price:290,vat:5.5,stock:null,sold:17,icon:'ticket'},
 {id:'p03',name:'Baptême poney',cat:'Séances',price:12,vat:5.5,stock:null,sold:26,icon:'child'},
 {id:'p04',name:'Balade d’une heure',cat:'Séances',price:35,vat:5.5,stock:null,sold:12,icon:'route'},
 {id:'p05',name:'Polo du club',cat:'Sellerie',price:29,vat:20,stock:14,min:6,sold:9,icon:'bag'},
 {id:'p06',name:'Sweat à capuche du club',cat:'Sellerie',price:45,vat:20,stock:3,min:5,sold:11,icon:'bag'},
 {id:'p07',name:'Tapis de selle brodé',cat:'Sellerie',price:39,vat:20,stock:8,min:4,sold:5,icon:'saddle'},
 {id:'p08',name:'Casque réglable enfant',cat:'Sellerie',price:59,vat:20,stock:5,min:3,sold:4,icon:'helmet'},
 {id:'p09',name:'Gants d’équitation',cat:'Sellerie',price:14,vat:20,stock:2,min:6,sold:13,icon:'bag'},
 {id:'p10',name:'Cure-pied brosse',cat:'Sellerie',price:4,vat:20,stock:22,min:8,sold:15,icon:'hoof'},
 {id:'p11',name:'Friandises pomme, 1 kg',cat:'Sellerie',price:6,vat:20,stock:31,min:10,sold:38,icon:'feed'},
 {id:'p12',name:'Licol et longe',cat:'Sellerie',price:24,vat:20,stock:6,min:4,sold:6,icon:'horse'},
 {id:'p13',name:'Café ou thé',cat:'Club-house',price:1.5,vat:10,stock:null,sold:212,icon:'drop'},
 {id:'p14',name:'Chocolat chaud',cat:'Club-house',price:2.5,vat:10,stock:null,sold:96,icon:'drop'},
 {id:'p15',name:'Goûter enfant',cat:'Club-house',price:3.5,vat:10,stock:18,min:10,sold:54,icon:'gift'},
 {id:'p16',name:'Carte cadeau 50 €',cat:'Séances',price:50,vat:0,stock:null,sold:7,icon:'gift'}];
D.sales=D.sales||[
 {t:'09 h 28',who:'Client de passage',what:'2 cafés, 1 chocolat chaud',amount:5.5,method:'Carte'},
 {t:'09 h 05',who:'Famille Moreau',what:'Gants d’équitation, friandises',amount:20,method:'Carte'},
 {t:'08 h 47',who:'Romane Girard',what:'Carte 10 séances',amount:290,method:'Chèques-vacances'},
 {t:'08 h 31',who:'Client de passage',what:'Polo du club',amount:29,method:'Espèces'}];

/* ---------- Adhérents : données dérivées, déterministes ---------- */
var PF=['Sophie','Nathalie','Isabelle','Céline','Aurélie','Julie','Marion','Hélène','Valérie','Pierre','Laurent','Olivier','Stéphane','Nicolas','Thierry','Delphine'];
var XC={};
function famOf(m){return D.members.filter(function(x){return x.fam===m.fam})}
function X(m){ if(XC[m.id])return XC[m.id];
  var f=famOf(m),ad=f.filter(function(x){return !x.minor}).sort(function(a,b){return b.age-a.age})[0],pay;
  if(!m.minor&&(!ad||ad.id===m.id||ad.age-m.age<16))pay={self:true,id:m.id,name:nm(m),phone:m.phone,email:m.email};
  else if(ad)pay={id:ad.id,name:nm(ad),phone:ad.phone,email:ad.email};
  else if(m.payer&&m.payer.name)pay={name:m.payer.name,phone:m.payer.phone||m.phone,email:m.payer.email||m.email};
  /* appli réelle : le payeur saisi pour un membre de la famille, sinon l'adhérent majeur lui-même */
  else if(P.real()){var pm=f.filter(function(x){return x.payer&&x.payer.name})[0];pay=pm?{name:pm.payer.name,phone:pm.payer.phone||'',email:pm.payer.email||''}:{name:m.minor?'Responsable légal à renseigner':nm(m),phone:m.phone||'',email:m.email||''}}
  else{var first=m.minor?hsh(m.fam+'p'):0;var pf=PF[first%PF.length];pay={name:pf+' '+m.last,phone:m.phone,email:(pf+'.'+m.last).toLowerCase().normalize('NFD').replace(/[^a-z.]/g,'')+'@exemple.fr'}}
  var weeks=[];for(var k=0;k<12;k++){var r=R(m.id,'w'+k,100);weeks.push(r<7?'a':r<11?'r':r<14?'e':'p')}
  var abs=weeks.filter(function(w){return w==='a'}).length,done=weeks.filter(function(w){return w!=='a'&&w!=='e'}).length;
  var tot={f1:36,f2:72,f3:10,f4:12,f5:10,f6:0}[m.forfait]||10,rest=m.forfait==='f1'?25+abs:m.forfait==='f2'?50+abs:m.forfait==='f4'?3:1+R(m.id,'rest',9);
  var les=D.lessons.filter(function(l){return l.riders.indexOf(m.id)>=0})[0]||D.lessons[R(m.id,'les',D.lessons.length)];
  var ls=R(m.id,'ls',100);
  var hz=[0,1,2].map(function(i){return D.horses[R(m.id,'hz'+i,20)]}).filter(function(h,i,a){return a.indexOf(h)===i});
  var owned=D.horses.filter(function(h){return h.owner===m.id});
  var x={fam:f,pay:pay,weeks:weeks,abs:abs,rate:Math.round(done/(12-weeks.filter(function(w){return w==='e'}).length)*100),tot:tot,rest:rest,les:les,
    last:ls<5?21+R(m.id,'l2',20):R(m.id,'l3',8),
    birth:(1+R(m.id,'bd',28))+' '+['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][R(m.id,'bm',12)]+' '+(2026-m.age),
    health:!m.cert?'manquant':(m.minor||R(m.id,'qs',3)>0?'Questionnaire de santé':'Certificat médical'),
    parental:m.minor?(R(m.id,'par',100)<90):null,image:m.photo,
    licType:m.galop>=5&&R(m.id,'lt',3)===0?'Compétition':'Pratiquant',
    horses:owned.length?owned:hz,owned:owned,city:['Saint-Arnoult-en-Yvelines','Rambouillet','Dourdan','Ablis','Rochefort-en-Yvelines','Bullion','Clairefontaine'][R(m.id,'city',7)]};
  if(P.real()){x.city=m.city||'';x.birth=m.birth||'';if(!m.isNew&&m.cert)x.health='Certificat médical'}
  if(m.isNew||P.real()){var rl=P.real(),cd=rl&&(D.cards||[]).filter(function(c){return c.member===m.id})[0];x.weeks=[];x.abs=0;x.rate=0;x.rest=cd?cd.left:rl?0:x.tot;if(cd)x.tot=cd.total;else if(rl)x.tot=0;x.last=null;x.health=rl&&m.cert?'Certificat médical':'manquant';x.parental=m.minor?(rl&&!!m.parental):null;x.image=rl&&!!m.photo;x.horses=rl?owned:[];x.owned=rl?owned:[];x.licType=m.licType||'Pratiquant';if(m.birthIso){var bd=new Date(m.birthIso+'T12:00:00');x.birth=bd.getDate()+' '+['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][bd.getMonth()]+' '+bd.getFullYear()}if(m.les){var ll=D.lessons.filter(function(l){return l.id===m.les})[0];if(ll)x.les=ll}}
  if(m.id==='m001'){x.rest=6;x.health='Certificat médical';x.licType='Compétition';x.last=0}
  XC[m.id]=x;return x}
function famName(m){var x=X(m);return 'Famille '+(x.pay.name||nm(m)).split(' ').slice(1).join(' ')}
function fShort(m){var k={f1:'1 h / semaine',f2:'2 h / semaine',f3:'Carte 10 séances',f4:'Baby poney',f5:'Propriétaire',f6:'Demi-pension'}[m.forfait];if(k)return k;
  /* fiches reprises d'un autre logiciel : le nom de leur forfait, ou rien */
  var f=(D.forfaits||[]).filter(function(x){return x.id===m.forfait})[0];return f&&f.name?E(String(f.name).replace(/^forfait\s+/i,'')):'Sans forfait'}
/* âge affiché seulement s'il est connu (fiches reprises sans date de naissance) */
function ANS(p){return p&&p.age!=null&&p.age!==''&&!isNaN(p.age)?p.age+' ans':'Âge non renseigné'}
function licOK(m){return m.licence==='2027'}
/* factures réellement en retard (même source que la facturation) et solde de Léa */
function lateInv(m){return D.invoices.filter(function(i){return i.member===m.id&&i.status==='en retard'})}
var LI=(D.facts&&D.facts.leaInvoice)||{id:'F-2026-1173',total:520,left:410};
/* épingles : fiches gardées en tête de liste, par utilisateur */
function pins(){return P.prefs.get('club:pins',['m001','m019'])}
function isPin(id){return pins().indexOf(id)>=0}
function pinBtn(id){var o=isPin(id);return '<button class="cla-pin" data-manual data-pin="'+id+'" aria-pressed="'+o+'" title="'+(o?'Retirer des épinglés':'Épingler')+'">'+ICON('star','sm')+'</button>'}
function togglePin(id){var p=pins().slice(),i=p.indexOf(id);if(i>=0)p.splice(i,1);else p.unshift(id);P.prefs.set('club:pins',p.slice(0,12));return i<0}
function FEE(m){return m.age<18?35:45}
function mainChip(m){return m.isNew?U.chip('Nouveau','acc'):m.balance<0?U.chip(F.eur(m.balance),'bad'):!licOK(m)?U.chip('Licence à renouveler','warn'):!m.cert?U.chip('Santé à fournir','warn'):U.chip('À jour','ok',true)}
function dot3(m){var x=X(m),a=[['heart',x.health!=='manquant',x.health==='manquant'?'Certificat ou questionnaire de santé manquant':x.health+' à jour'],['family',x.parental,x.parental==null?'Autorisation parentale : majeur, non concerné':x.parental?'Autorisation parentale signée':'Autorisation parentale manquante'],['image',x.image,x.image?'Droit à l’image accordé':'Droit à l’image refusé ou non renseigné']];
  return '<span class="cla-d3">'+a.map(function(d){return '<i class="'+(d[1]==null?'na':d[1]?'ok':'ko')+'" title="'+d[2]+'">'+ICON(d[0],'sm')+'</i>'}).join('')+'</span>'}

/* =====================================================================
   Styles communs au lot
   ===================================================================== */
P.css(`
/* téléphone : cibles tactiles de 44 px dans les écrans de ce lot */
.app.mobile .cl-pg .btn{position:relative}.app.mobile .cl-pg .btn::before{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}
.app.mobile .cl-pg .btn.sm{height:36px;padding:0 12px;font-size:13px}.app.mobile .cl-pg .btn.sm.icon{width:36px;padding:0}
.app.mobile .cl-pg .seg button{height:38px;padding:0 13px}.app.mobile .cl-pg .tabs button{padding-top:12px;padding-bottom:12px}
.app.mobile .cl-pg .tog::before{content:"";position:absolute;inset:-11px -4px}.app.mobile .cl-pg .chk{position:relative}.app.mobile .cl-pg .chk::before{content:"";position:absolute;inset:-12px}
.app.mobile .clf-pg .btn{position:relative}.app.mobile .clf-pg .btn::before{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}
.app.mobile .clf-pg .btn.sm{height:36px;padding:0 12px;font-size:13px}.app.mobile .clf-pg .btn.sm.icon{width:36px;padding:0}
.app.mobile .clf-pg .seg button{height:38px;padding:0 13px}.app.mobile .clf-pg .tabs button{padding-top:12px;padding-bottom:12px}
.app.mobile .clf-pg .tog::before{content:"";position:absolute;inset:-11px -4px}.app.mobile .clf-pg .chk{position:relative}.app.mobile .clf-pg .chk::before{content:"";position:absolute;inset:-12px}

.cl-top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:stretch}
.cl-f{display:flex;justify-content:space-between;gap:14px;padding:8px 0;font-size:13px;border-bottom:1px solid var(--line);align-items:baseline}
.cl-f:last-child{border-bottom:0}
.cl-f span{color:var(--mut);flex:none}
.cl-f b{font-weight:600;text-align:right;min-width:0;overflow-wrap:anywhere}
.cl-bulkw{position:sticky;bottom:14px;z-index:4;pointer-events:none}.cl-bulkw>*{pointer-events:auto}
.cl-bulk{margin:0 auto;width:max-content;max-width:100%;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 14px;border-radius:var(--r-md);background:var(--navy);color:var(--navy-ink);box-shadow:var(--shadow-3);animation:pop var(--t-3) var(--e-spring) both}
.cl-bulk b{font-size:13px;margin-right:8px;white-space:nowrap}
.cl-bulk button{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:8px;font-size:13px;font-weight:600;color:var(--navy-ink);white-space:nowrap;transition:background var(--t-1)}
.cl-bulk button:hover{background:color-mix(in srgb,var(--navy-ink) 14%,transparent)}
.cl-bulk button svg.i{color:var(--strass)}
.cl-spin{width:18px;height:18px;border-radius:50%;border:2px solid var(--line-2);border-top-color:var(--acc);animation:clspin .7s linear infinite;flex:none}
@keyframes clspin{to{transform:rotate(360deg)}}
.cl-step{display:flex;gap:12px;align-items:flex-start;padding:10px 0}
.cl-step .ic{width:22px;height:22px;display:grid;place-items:center;flex:none;color:var(--mut-2)}
.cl-step.done .ic{color:var(--ok)}
.cl-step.wait{opacity:.5}
.cl-qty{display:inline-flex;align-items:center;gap:2px;background:var(--bg-2);border-radius:9px;padding:2px}
.cl-qty button{width:30px;height:30px;border-radius:7px;display:grid;place-items:center;color:var(--ink-2);transition:background var(--t-1)}
.cl-qty button:hover{background:var(--surface)}
.cl-qty b{min-width:24px;text-align:center;font-variant-numeric:tabular-nums;font-size:13.5px}
.cl-opt{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line-2);cursor:pointer;text-align:left;width:100%;transition:box-shadow var(--t-2),background var(--t-2)}
.cl-opt:hover{background:var(--surface-2)}
.cl-opt[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--acc);background:var(--acc-pale)}
.cl-sub{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:18px 0 8px}
.cl-sub:first-child{margin-top:0}
.cl-bars{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px 12px;align-items:center;font-size:13px}
.cl-row{display:flex;align-items:center;gap:12px;padding:11px 16px;min-width:0;position:relative;cursor:pointer;transition:background var(--t-1)}
.cl-row:hover{background:var(--surface-2)}
.cl-row+.cl-row{border-top:1px solid var(--line)}
.cl-sticky{position:sticky;bottom:10px;z-index:4;margin-top:14px}
@container main (max-width:900px){.cl-top{grid-template-columns:minmax(0,1fr)}}
@container main (max-width:760px){.cl-pg .ph>.grow{flex-basis:100%}.cl-pg .ph .sub{margin-top:0;font-size:13px}.cl-pg .ph .acts{width:100%}.cl-pg .ph .acts .btn{flex:1;height:44px}}
.app.mobile .clf-hero h1{display:none}
@container main (max-width:760px){.cl-bulk{width:100%;overflow-x:auto;scrollbar-width:none}.cl-row{padding:13px 14px;min-height:60px}}

/* ----- Adhérents ----- */
.cla-tool{display:flex;gap:10px;align-items:center;padding:14px 16px 10px;flex-wrap:wrap}
.cla-tool .search{flex:1;min-width:200px}
.cla-segs{display:flex;gap:6px;padding:0 16px 12px;overflow-x:auto;scrollbar-width:none}
.cla-segs .tag{flex:none;height:30px}
.cla-segs .tag b{font-weight:600;color:var(--mut);font-variant-numeric:tabular-nums}
.cla-segs .tag[aria-pressed="true"] b{color:inherit;opacity:.7}
.cla-segs .tag.save{box-shadow:inset 0 0 0 1px var(--acc-line);color:var(--acc);background:transparent}
.cla-box .tw{border-radius:0;border-top:1px solid var(--line)}
.cla-box .tbl th.sort{cursor:pointer;user-select:none}
.cla-box .tbl th.sort:hover{color:var(--ink)}
.cla-box .tbl th svg.i{width:12px;height:12px;margin-left:3px;vertical-align:-1px}
.cla-box .tbl td{height:52px;padding-top:6px;padding-bottom:6px}
.cla-box .tbl td:first-child,.cla-box .tbl th:first-child{width:44px;padding-right:0}
.cla-lt{display:block;font-size:13px;color:var(--mut);margin-top:3px}
.cla-id{display:flex;align-items:center;gap:10px;min-width:0}
.cla-id b{font-weight:600;display:block}
.cla-id small{display:block;font-size:13px;color:var(--mut)}
.cla-d3{display:inline-flex;gap:4px}
.cla-d3 i{width:24px;height:24px;border-radius:7px;display:grid;place-items:center}
.cla-d3 i.ok{color:var(--ok);background:var(--ok-pale)}
.cla-d3 i.ko{color:var(--bad);background:var(--bad-pale)}
.cla-d3 i.na{color:var(--mut-2);box-shadow:inset 0 0 0 1px var(--line)}
.cla-d3 svg.i{width:14px;height:14px}
.cla-rest{display:flex;flex-direction:column;gap:5px;min-width:120px}
.cla-rest .bar{height:4px}
.cla-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:4px 16px 16px}
.cla-c{display:flex;gap:12px;align-items:center;padding:12px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer;min-width:0;transition:box-shadow var(--t-2),background var(--t-2);position:relative}
.cla-c:hover{box-shadow:inset 0 0 0 1px var(--line-2);background:var(--surface-2)}
.cla-c[aria-selected="true"]{box-shadow:inset 0 0 0 1.5px var(--acc);background:var(--acc-pale)}
.cla-c .mt2{display:flex;gap:6px;align-items:center;margin-top:5px;flex-wrap:wrap}
.cla-fam{padding:14px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);display:flex;flex-direction:column;gap:10px;min-width:0}
.cla-fam .mem{display:flex;align-items:center;gap:10px;padding:6px 8px;margin:0 -8px;border-radius:9px;cursor:pointer}
.cla-fam .mem:hover{background:var(--surface-2)}
.cla-in{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 16px;cursor:pointer;transition:background var(--t-1)}
.cla-in:hover{background:var(--surface-2)}
.cla-in+.cla-in{border-top:1px solid var(--line)}
.cla-lic{display:flex;gap:16px;align-items:center}
.cla-doc{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;gap:12px;align-items:center;padding:9px 0;font-size:13px;cursor:pointer;border-radius:8px}
.cla-doc:hover b{color:var(--acc)}
.cla-doc+.cla-doc{border-top:1px solid var(--line)}
.cla-tile{display:flex;flex-direction:column;gap:6px;padding:14px;text-align:left;min-height:96px}
.cla-tile .v{font:700 26px/1 var(--f-display);letter-spacing:-.03em}
.cla-pin{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;color:var(--mut-2);flex:none;margin-left:auto;transition:color var(--t-1),background var(--t-1)}
.cla-pin:hover{background:var(--bg-2);color:var(--ink-2)}
.cla-id .cla-pin{margin-left:6px}
.cla-pin[aria-pressed="true"],.clf-pin[aria-pressed="true"]{color:var(--acc)}
.cla-pin[aria-pressed="true"] svg.i,.clf-pin[aria-pressed="true"] svg.i{fill:currentColor}
.cla-pins{display:flex;gap:8px;align-items:center;padding:0 16px 12px;overflow-x:auto;scrollbar-width:none}
.cla-pc{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 4px;border-radius:var(--r-pill);box-shadow:inset 0 0 0 1px var(--line-2);font-size:13px;font-weight:600;flex:none;max-width:220px;transition:background var(--t-1)}
.cla-pc:hover{background:var(--surface-2)}
.cla-pc i{width:7px;height:7px;border-radius:50%;background:var(--bad);flex:none}
.cla-segs .tag.cla-vw svg.i{color:var(--acc)}
.cla-rc3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cla-rc3>div{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:var(--r-md);background:var(--surface-2);min-width:0}
.cla-rc3 b{font:700 22px/1 var(--f-display);letter-spacing:-.03em}
.cla-rcb{display:flex;height:8px;border-radius:var(--r-pill);overflow:hidden;gap:2px}
.cla-rcb i{display:block;height:100%;background:var(--c);min-width:4px;transition:flex-basis var(--t-3) var(--e-out)}
.cla-steps{display:flex;gap:6px;margin-bottom:16px;overflow-x:auto;scrollbar-width:none}
.cla-steps span{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px 0 4px;border-radius:var(--r-pill);font-size:13px;font-weight:600;color:var(--mut);background:var(--bg-2);flex:none}
.cla-steps i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--surface);font-style:normal;font-size:13px}
.cla-steps .on{color:var(--acc);background:var(--acc-pale)}
.cla-steps .done{color:var(--ok)}
.cla-steps .done i{background:var(--ok);color:var(--surface)}
.cla-steps i svg.i{width:12px;height:12px}
.cl-sw{animation:clsw .24s var(--e-out) both}@keyframes clsw{from{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.cl-sw{animation:fade .2s both}}
.cla-steps span{transition:background var(--t-2),color var(--t-2)}
.cla-steps .done i{animation:clnpop .32s var(--e-spring)}
/* ajout d'un adhérent */
.cln-in{animation:clnin .24s var(--e-out)}.cln-back{animation:clnbk .24s var(--e-out)}
@keyframes clnin{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}
@keyframes clnbk{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
@keyframes clnpop{0%{transform:scale(.4)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
.cln-g{--g:12px;align-items:start}
.cln-s .field>span{display:flex;align-items:baseline;gap:6px}
.cln-opt{font-style:normal;font-weight:500;color:var(--mut);font-size:13px}
.cln-e{display:block;font-style:normal;font-size:13px;color:var(--bad);min-height:0;margin-top:0;transition:margin var(--t-2)}
.cln-e:empty{display:none}
.cln-bad .in{box-shadow:inset 0 0 0 1.5px var(--bad);background:color-mix(in srgb,var(--bad-pale) 45%,var(--surface))}
.cln-bad .cln-e{margin-top:6px}
.cln-shake{animation:clnsh .36s var(--e-out)}
@keyframes clnsh{20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}100%{transform:none}}
.cln-age{height:46px;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:var(--r-md);background:var(--surface-2)}
.cln-age b{font-size:16px}
.cln-par{border-top:1px solid var(--line);padding-top:4px;animation:clnin .26s var(--e-out)}
.cln-lnk{color:var(--acc-deep);font-weight:600;text-decoration:underline;text-underline-offset:2px}
.cln-gal{display:flex;flex-wrap:wrap;gap:6px}.cln-gal .tag{min-width:48px;justify-content:center}
.cln-tg .li{padding:12px 14px}
.cln-rec{padding:16px}
.cln-mail{border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden;background:var(--surface)}
.cln-mh{padding:12px 16px;background:var(--surface-2);border-bottom:1px solid var(--line);display:grid;gap:4px}
.app.mobile .cln-from{display:none}.cln-mr{display:flex;gap:8px;font-size:13px;min-width:0;flex-wrap:wrap}.cln-mr span:first-child{width:44px;flex:none;color:var(--mut)}.cln-mr b{font-weight:600;overflow-wrap:anywhere}
.cln-mb{padding:20px 20px 18px;display:grid;gap:12px;font-size:15px;line-height:1.55}
.cln-brand{display:flex;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid var(--line)}.cln-brand b{font-family:var(--f-display);font-weight:800;font-size:17px}
.cln-ol{margin:0;padding:0;list-style:none;counter-reset:o;display:grid;gap:10px}
.cln-ol li{counter-increment:o;display:grid;grid-template-columns:28px 1fr;column-gap:10px}
.cln-ol li::before{content:counter(o);grid-row:span 2;width:28px;height:28px;border-radius:50%;background:var(--acc-pale);color:var(--acc-deep);display:grid;place-items:center;font-weight:700;font-size:13px}
.cln-ol b{font-size:15px}.cln-ol span{font-size:14px;color:var(--mut)}
.cln-cta{justify-self:start;display:inline-flex;align-items:center;height:42px;padding:0 18px;border-radius:12px;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:15px}
.cln-done{display:grid;justify-items:center;text-align:center;gap:6px;padding:12px 0 18px}
.cln-done h3{font-family:var(--f-display);font-weight:800;font-size:24px;margin-top:8px}
.cln-orb{width:72px;height:72px;border-radius:50%;background:var(--ok-pale);color:var(--ok);display:grid;place-items:center;animation:clnpop .5s var(--e-spring)}
.cln-orb svg{width:36px;height:36px;stroke:currentColor;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;animation:clndraw .42s .22s var(--e-out) forwards}
@keyframes clndraw{to{stroke-dashoffset:0}}
.cln-it{display:grid;gap:8px}
.cln-li{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-md);background:var(--surface-2);opacity:0;animation:clnli .32s var(--e-out) forwards;animation-delay:calc(.35s + var(--i)*90ms)}
.cln-li>svg.i{color:var(--ok);flex:none}
@keyframes clnli{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cln-ss{display:none}.app.mobile .cln-hs{display:none}.app.mobile .cln-ss{display:inline}
.cla-fresh{animation:clafr 2.4s var(--e-out)}
.cla-fresh td{background:color-mix(in srgb,var(--acc-pale) 55%,transparent)}
.cla-c.cla-fresh{box-shadow:inset 0 0 0 1.5px var(--acc)}
@keyframes clafr{0%{opacity:0;transform:translateY(-8px)}18%{opacity:1;transform:none}}
.cla-nw{height:22px;padding:0 8px;font-size:13px;margin-left:6px;vertical-align:1px}
@media (prefers-reduced-motion:reduce){.cln-in,.cln-back,.cln-shake,.cln-orb,.cla-fresh,.cln-par{animation:none}.cln-orb svg{animation:none;stroke-dashoffset:0}.cln-li{animation:none;opacity:1}}
.cl-ls{display:none}@media (max-width:560px){.cl-ll{display:none}.cl-ls{display:inline}}
.clf-gok{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:var(--r-md);background:var(--ok-pale);margin-top:14px}
.clf-gok .strass{flex:none;margin-top:3px}
.app.mobile .cl-pg .cla-pin{width:40px;height:40px}
.clb-z{font:500 13px/1.65 var(--f-mono);padding:16px 18px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line),var(--shadow-1);color:var(--ink-2);min-width:0}
.clb-z>div{min-width:0;overflow-wrap:anywhere}
.clb-z b{font-weight:600;color:var(--ink);white-space:nowrap}
.clb-done{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:18px 10px 22px}
.clb-done .orb{width:64px;height:64px;border-radius:50%;background:var(--ok-pale);color:var(--ok);display:grid;place-items:center;position:relative;animation:pop var(--t-4) var(--e-spring) both}
.clb-done .orb .strass{position:absolute;right:-3px;top:-2px}
.clb-done h3{font-size:21px}
.clb-done p{max-width:440px}
.clb-att{padding:14px}
.clb-fs{height:30px;padding:0 11px;border-radius:var(--r-pill);font-size:13px;font-weight:600;flex:none;box-shadow:inset 0 0 0 1px var(--line-2);color:var(--ink-2);transition:background var(--t-1),color var(--t-1)}
.clb-fs.req{background:var(--acc-pale);color:var(--acc);box-shadow:none}
.clb-fs.off{color:var(--mut-2);box-shadow:inset 0 0 0 1px var(--line)}
.clb-fs:disabled{opacity:.7;cursor:default}
.app.mobile .clb-fs{height:36px}
.clb-code{margin:0;padding:12px 14px;border-radius:10px;background:var(--bg-2);font:500 13px/1.6 var(--f-mono);color:var(--ink-2);white-space:pre-wrap;overflow-wrap:anywhere}
.clb-ff{display:flex;flex-direction:column;gap:8px}
.clb-ff>div{display:flex;flex-direction:column;gap:4px;font-size:13px}
.clb-ff>div i{height:30px;border-radius:8px;box-shadow:inset 0 0 0 1px var(--line-2);background:var(--surface)}
@container main (max-width:1080px){.cla-h1{display:none}.cla-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container main (max-width:760px){.cla-grid{grid-template-columns:minmax(0,1fr);gap:0;padding:0}
 .cla-c{box-shadow:none;border-radius:0;padding:12px 16px;min-height:64px}.cla-c+.cla-c{border-top:1px solid var(--line)}
 .cla-c .chk{display:none}.cla-fam{box-shadow:none;border-radius:0;border-top:1px solid var(--line);padding:14px 16px}
 .cla-tool{padding:12px 12px 10px}.cla-tool .in{height:44px}.cla-segs{padding:0 12px 12px}.cla-segs .tag{height:36px;padding:0 12px}}

/* ----- Fiche adhérent ----- */
.clf-hero{display:flex;gap:18px;align-items:center;padding:20px;flex-wrap:wrap}
.clf-hero h1{font-size:28px;line-height:1.1;letter-spacing:-.035em}
.clf-hero .acts{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap}
.clf-cols{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:14px;align-items:start}
.clf-big{font:700 40px/1 var(--f-display);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.clf-big small{font-size:15px;color:var(--mut);font-weight:600;letter-spacing:-.01em;margin-left:6px}
.clf-wk{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:5px}
.clf-wk i{height:30px;border-radius:7px;background:var(--acc);display:block;animation:pop var(--t-3) var(--e-out) both;animation-delay:calc(var(--i)*25ms)}
.clf-wk i.a{background:var(--bad-pale);box-shadow:inset 0 0 0 1.5px var(--bad)}
.clf-wk i.r{background:var(--c3)}
.clf-wk i.e{background:var(--bg-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.clf-gal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;position:relative;margin:4px 0 2px}
.clf-gal .g{display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;font-size:13px;color:var(--mut)}
.clf-gal .g::before{content:"";position:absolute;top:15px;left:-50%;width:100%;height:2px;background:var(--line-2)}
.clf-gal .g:first-child::before{display:none}
.clf-gal .g.ok::before{background:var(--acc)}
.clf-gal .g u{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 13px var(--f-display);text-decoration:none;background:var(--surface);box-shadow:inset 0 0 0 1.5px var(--line-2);color:var(--mut);position:relative;z-index:1}
.clf-gal .g.ok u{background:var(--acc);color:var(--acc-ink);box-shadow:none}
.clf-gal .g.cur u{box-shadow:0 0 0 4px var(--acc-pale)}
.clf-gal .g.next u{box-shadow:inset 0 0 0 1.5px var(--acc);color:var(--acc)}
.clf-msg{max-width:84%;padding:9px 12px;border-radius:14px;font-size:13.5px;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);align-self:flex-start}
.clf-msg.me{align-self:flex-end;background:var(--acc);color:var(--acc-ink);box-shadow:none}
.clf-msg small{display:block;font-size:13px;opacity:.7;margin-top:3px}
.clf-note{padding:12px 14px;border-radius:var(--r-md);background:var(--warn-pale);font-size:13px;color:var(--ink-2)}
.clf-note small{display:block;color:var(--mut);margin-top:4px;font-size:13px}
@container main (max-width:900px){.clf-cols{grid-template-columns:minmax(0,1fr)}}
@container main (max-width:760px){.clf-hero{padding:16px;gap:14px}.clf-hero h1{font-size:22px}.clf-hero .acts{margin-left:0;width:100%}.clf-hero .acts .btn{flex:1;height:44px}.clf-hero .acts .btn.icon{flex:none;width:44px}.clf-big{font-size:34px}}
`);

/* =====================================================================
   ADHÉRENTS
   ===================================================================== */
var SEGS=[['all','Tous',function(){return true}],['min','Mineurs',function(m){return m.minor}],['g5','Galop 5 et plus',function(m){return m.galop>=5}],['lic','Licence à renouveler',function(m){return !licOK(m)}],['due','Impayés',function(m){return lateInv(m).length>0}],['cert','Sans certificat',function(m){return !m.cert}],['own','Propriétaires',function(m){return m.forfait==='f5'}]];
var AS={seg:'all',q:'',view:'table',sel:{},limit:25,sort:'name',dir:1,done:{},hide:{},vw:null,rc:null,rcRel:0};
function norm(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
function segFn(id){var s=SEGS.filter(function(x){return x[0]===id})[0];if(s)return s[2];var c=P.prefs.get('club:segs',[]).filter(function(x){return x.id===id})[0];if(!c)return SEGS[0][2];var b=segFn(c.base),q=norm(c.q);return function(m){return b(m)&&match(m,q)}}
function match(m,q){if(!q)return true;var x=X(m);return norm(nm(m)+' '+m.email+' '+m.phone+' galop '+m.galop+' '+fShort(m)+' '+x.pay.name+' '+m.lic+' '+x.city).indexOf(q)>=0}
function aList(){var f=segFn(AS.seg),q=norm(AS.q.trim()),l=D.members.filter(function(m){return f(m)&&match(m,q)}),s=AS.sort,d=AS.dir;
  l.sort(function(a,b){var v=s==='galop'?a.galop-b.galop:s==='bal'?a.balance-b.balance:s==='last'?X(a).last-X(b).last:(a.last+a.first).localeCompare(b.last+b.first,'fr');return v*d||a.id.localeCompare(b.id)});if(AS.fresh){var i=l.findIndex(function(m){return m.id===AS.fresh});if(i>0)l.unshift(l.splice(i,1)[0])}return l}
function selIds(){return Object.keys(AS.sel).filter(function(k){return AS.sel[k]})}
function pending(){return D.signups.filter(function(s){return !AS.done[s.id]})}

/* Feuilles d'action, utilisables sur une sélection ou sur un adhérent */
function sheetMessage(ids,ctxTxt){var mins=ids.filter(function(i){return D.member(i)&&D.member(i).minor}).length,one=ids.length===1?D.member(ids[0]):null;
  var sh=P.sheet({title:one?'Écrire à '+one.first:'Écrire à '+pl(ids.length,'adhérent'),icon:'chat',body:
   '<div class="stack" style="--g:14px"><div class="field"><span>Canal</span>'+(P.real()?'<span class="s">E-mail, au nom du club. Les SMS ne sont pas encore disponibles.</span>':'<div class="hrow" style="gap:10px;flex-wrap:wrap"><span class="s">E-mail, au nom du club</span><span class="xs mut">SMS</span>'+P.soon('Les SMS ne sont pas encore disponibles')+'</div>')+'</div>'+(P.real()?'<label class="field"><span>Objet</span><input class="in" data-subj value="'+E('Message de '+(D.club.short||D.club.name||'votre club'))+'"></label>':'')+
   '<div class="field"><span>Modèle</span><select class="in" data-tpl><option value="0">Message libre</option><option value="1">Licence FFE à renouveler</option><option value="2">Document manquant</option><option value="3">Rappel de règlement</option><option value="4">Reprise déplacée</option></select></div>'+
   '<div class="field"><span>Message</span><textarea class="in" rows="6" data-txt>'+E(ctxTxt||'Bonjour {prénom},\n\n')+'</textarea><span class="xs mut" style="font-weight:500">Le champ {prénom} est remplacé pour chaque destinataire.</span></div>'+
   (mins?'<div class="note">'+ICON('family','sm')+'<span>'+pl(mins,'adhérent mineur','adhérents mineurs')+' : le message part chez le responsable légal, jamais chez l’enfant.</span></div>':'')+'</div>',
   foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-send>'+ICON('send','sm')+'Envoyer à '+pl(ids.length,'destinataire')+'</button>'});
  var T=['Bonjour {prénom},\n\n','Bonjour {prénom},\n\nVotre licence FFE 2026 arrive à échéance le 31 décembre. Vous pouvez la renouveler en deux clics depuis votre espace, nous la saisissons sur l’espace fédéral (FFE Club SIF) dans la semaine.\n\nÀ bientôt aux Tilleuls,\nClaire','Bonjour {prénom},\n\nIl manque une pièce à votre dossier : le questionnaire de santé de la saison 2026-2027. Vous pouvez le remplir en ligne depuis votre espace, cela prend deux minutes.\n\nMerci,\nClaire','Bonjour {prénom},\n\nSauf erreur de notre part, une facture reste à régler. Vous pouvez la payer par carte depuis votre espace ou passer à l’accueil.\n\nMerci,\nClaire','Bonjour {prénom},\n\nEn raison de la pluie annoncée, la reprise de jeudi a lieu au Grand manège, à la même heure.\n\nClaire'];
  $('[data-tpl]',sh).onchange=function(){var v=T[+this.value];if(P.real())v=v.replace(/aux Tilleuls/g,'au club').replace(/\n(Claire)$/,'').replace(/,\nClaire$/,',');$('[data-txt]',sh).value=v};
  $('[data-x2]',sh).onclick=sh.close;$('[data-send]',sh).onclick=function(){
    if(P.real()){var bt=this,txt=$('[data-txt]',sh).value.trim(),subj=($('[data-subj]',sh)||{}).value||'';if(txt.length<2){P.toast('Écrivez votre message',{icon:'info'});return}bt.disabled=true;
      PL.post('/api/mail/broadcast',{subject:subj,text:txt,member_ids:ids}).then(function(r){sh.close();P.toast(r.sent?pl(r.sent,'e-mail envoyé','e-mails envoyés')+(r.no_email?' · '+pl(r.no_email,'adhérent sans adresse','adhérents sans adresse'):''):'Aucun e-mail envoyé : ajoutez l’adresse e-mail sur la fiche.',{icon:'send'})},function(e){bt.disabled=false;PL.fail(e,'Message')});return}
    sh.close();P.toast('Message envoyé à '+pl(ids.length,'destinataire'),{icon:'send'})};
  if(P.real())$('[data-txt]',sh).value=$('[data-txt]',sh).value.replace(/aux Tilleuls/g,'au club').replace(/\nClaire$/,'');
  return sh}
function sheetInvoice(ids){var one=ids.length===1?D.member(ids[0]):null;
  if(P.real()&&PL.invoiceForm){PL.invoiceForm(function(){if(PL.loadInvoices)PL.loadInvoices();P.rerender()});if(one)setTimeout(function(){var c=document.querySelector('#iv-c');if(c)c.value=one.id},60);else P.toast('Une facture par adhérent : choisissez le client dans la liste.',{icon:'info'});return}
  var sh=P.sheet({title:one?'Facturer '+nm(one):'Facturer '+pl(ids.length,'adhérent'),icon:'invoice',body:
   '<div class="stack" style="--g:14px"><div class="field"><span>Prestation</span><select class="in" data-pr><option value="36">Licence FFE 2027</option><option value="78">Échéance mensuelle du forfait</option><option value="290">Carte 10 séances</option><option value="240">Stage de Noël, Galops 1 à 4</option><option value="22">Engagement concours</option></select></div>'+
   '<div class="g2" style="--g:10px"><div class="field"><span>Montant TTC par adhérent</span><input class="in num" data-amt value="36"></div><div class="field"><span>Échéance</span><select class="in"><option>À réception</option><option>Fin de mois</option><option>Avec le prochain prélèvement</option></select></div></div>'+
   '<div class="card soft pad" style="padding:14px"><div class="hrow sp"><span class="s mut">'+(one?'1 facture':'Factures regroupées par famille')+'</span><b class="num" data-tot></b></div><div class="xs mut" style="margin-top:4px">Envoyées par e-mail avec un lien de paiement par carte. Les familles en prélèvement sont débitées à la prochaine échéance.</div></div></div>',
   foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>Créer et envoyer</button>'});
  function up(){var v=parseFloat(String($('[data-amt]',sh).value).replace(',','.'))||0;$('[data-tot]',sh).textContent=F.eur(v*ids.length)+' au total'}
  $('[data-pr]',sh).onchange=function(){$('[data-amt]',sh).value=this.value;up()};$('[data-amt]',sh).oninput=up;up();
  $('[data-x2]',sh).onclick=sh.close;$('[data-ok]',sh).onclick=function(){sh.close();P.toast(pl(ids.length,'facture créée','factures créées')+' et envoyée'+(ids.length>1?'s':''),{icon:'invoice'})};return sh}
function sheetEnroll(ids){var free=D.lessons.filter(function(l){return l.cap-l.riders.length>0}).slice(0,9),pick=null;
  var sh=P.sheet({title:'Inscrire à une reprise',icon:'planning',body:'<p class="s mut" style="margin-bottom:12px">'+pl(ids.length,'adhérent')+' à inscrire. Seules les reprises avec des places libres sont proposées.</p><div class="stack" style="--g:8px">'+
   free.map(function(l){var c=D.staffer(l.coach),n=l.cap-l.riders.length;return '<button class="cl-opt" data-manual data-l="'+l.id+'" aria-pressed="false"><div class="grow"><b class="s">'+l.day+' '+hhm(l.start)+' · '+l.title+'</b><div class="xs mut">'+c.first+' · '+pl(n,'place libre','places libres')+'</div></div>'+(n<ids.length?U.chip(pl(ids.length-n,'en liste d’attente','en liste d’attente'),'warn'):U.chip('Tous placés','ok'))+'</button>'}).join('')+'</div>',
   foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok disabled>Inscrire</button>'});
  on(sh,'[data-l]',function(b){pick=b.getAttribute('data-l');$$('[data-l]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)});$('[data-ok]',sh).disabled=false});
  $('[data-x2]',sh).onclick=sh.close;$('[data-ok]',sh).onclick=function(){var l=D.find('lessons',pick);sh.close();P.toast(pl(ids.length,'adhérent inscrit','adhérents inscrits')+' à « '+l.title+' » du '+l.day.toLowerCase()+'.',{icon:'planning'})};return sh}
function sheetExport(n,ids){var sh=P.sheet({title:'Exporter '+pl(n,'adhérent'),icon:'download',body:'<div class="stack" style="--g:8px">'+[['Tableur','Excel ou CSV, toutes les colonnes visibles','grid'],['Fichier au format FFE','Pour l’espace club, licences et galops','shield'],['Étiquettes et liste d’émargement','PDF prêt à imprimer','doc'],['Contacts','vCard pour le téléphone du club','phone']].map(function(o,i){return '<button class="cl-opt" data-manual data-e="'+o[0]+'" aria-pressed="'+(i===0)+'">'+sq('acc',o[2])+'<div class="grow"><b class="s">'+o[0]+'</b><div class="xs mut">'+o[1]+'</div></div></button>'}).join('')+'</div><div class="note" style="margin-top:14px">'+ICON('shield','sm')+'<span>L’export est inscrit au journal des accès du club, comme le demande le RGPD.</span></div>',
   foot:'<button class="btn pri" data-ok>'+ICON('download','sm')+'Télécharger</button>'});var k='Tableur';
  on(sh,'[data-e]',function(b){k=b.getAttribute('data-e');$$('[data-e]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  $('[data-ok]',sh).onclick=function(){sh.close();exportMembers(k,ids&&ids.length?ids.map(D.member).filter(Boolean):D.members.slice(0,n||D.members.length))}}
/* exports réels des adhérents : tableur, fichier FFE, liste d'émargement, contacts */
function docPdf(name,el,title,msg){return P.download(name,P.download.docOf(el,{title:title}),null,{msg:msg||name+' téléchargé'})}
function ctPdf(c,proof){var p=D.person(c.party),h=c.horse&&D.horse(c.horse),k=[['Référence','CT-2026-'+String(c.id).replace(/\D/g,'').padStart(4,'0')],['Partie',p?p.first+' '+p.last:''],['Date',c.date?F.dateY(c.date):''],['État',c.status||'']];if(h)k.push(['Cheval',h.name]);if(c.amount)k.push(['Montant',F.eur(c.amount)+' par mois']);
  return P.download(fname(c.title)+(proof?'-dossier-de-preuve':'')+'.pdf',{title:c.title,sub:D.club.name,org:D.club.name,blocks:[{kv:k}].concat(proof?[{h:'Dossier de preuve'},{kv:[['Signature','En ligne, au doigt ou à la souris'],['Date et heure',c.date?F.dateY(c.date)+' à 10 h 12':''],['Empreinte du document','SHA-256 '+('8f3a'+String(c.id).replace(/\D/g,'')+'c91e4b7d2a6f05e8b3c17d94a2e6f01b5c8d3e7a9f4b2c6d81e0a5f3b7c9d2e4').slice(0,64)],['Journal','Envoi, ouverture, signature, archivage']]}]:[{p:'Document signé électroniquement avec Stabl. Le dossier de preuve (horodatage, journal et empreinte) est disponible depuis la fiche du contrat.'}])},null,{msg:'« '+c.title+' » téléchargé en PDF'})}
function fname(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function ffeRows(list,what){return [['Nom','Prénom','Âge','Catégorie','N° de licence','Galop','Pièce de santé',what||'Licence 2027']].concat(list.map(function(m){return [m.last,m.first,m.age==null?'':m.age,m.age<19?'Junior':'Senior',m.lic||'',m.galop?'Galop '+m.galop:'Débutant',m.cert?'fournie':'manquante',what?what:(licOK(m)?'prise':'à prendre')]}))}
function exportMembers(k,list){var day=D.iso?D.iso(D.today):'2026-11-17',club=fname(D.club.short||D.club.name);
  if(k==='Tableur')return P.download('adherents-'+club+'-'+day+'.csv',[['Nom','Prénom','Âge','Galop','Forfait','Licence','Solde','Téléphone','E-mail','Adhérent depuis']].concat(list.map(function(m){var f=D.find&&D.find('forfaits',m.forfait);return [m.last,m.first,m.age==null?'':m.age,m.galop||'',f?f.name:'',m.licence||'',m.balance||0,m.phone||'',m.email||'',m.since||'']})),null,{msg:pl(list.length,'adhérent')+' exportés pour Excel'});
  if(k==='Fichier au format FFE')return P.download('ffe-club-sif-'+club+'-'+day+'.csv',ffeRows(list),null,{msg:'Fichier prêt à saisir sur FFE Club SIF'});
  if(k==='Étiquettes et liste d’émargement')return P.download('emargement-'+club+'-'+day+'.pdf',{title:'Liste d’émargement',sub:D.club.name+' · '+pl(list.length,'adhérent'),org:D.club.name,blocks:[{table:{cols:['Nom','Prénom','Galop','Téléphone','Signature'],w:[3,3,1.6,2.6,3],rows:list.map(function(m){return [m.last,m.first,m.galop?'G'+m.galop:'Déb.',m.phone||'','']})}}]},null,{msg:'Liste d’émargement téléchargée en PDF'});
  return P.download('contacts-'+club+'.vcf',list.map(function(m){return 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:'+m.last+';'+m.first+';;;\r\nFN:'+m.first+' '+m.last+'\r\n'+(m.phone?'TEL;TYPE=CELL:'+m.phone+'\r\n':'')+(m.email?'EMAIL:'+m.email+'\r\n':'')+'ORG:'+D.club.name+'\r\nEND:VCARD'}).join('\r\n')+'\r\n','text/vcard;charset=utf-8',{msg:pl(list.length,'contact')+' téléchargés'})}

/* Licences FFE : Stabl prépare le lot, le club le saisit sur FFE Club SIF (Stabl n'est pas une solution agréée) */
/* ---------- Licences FFE et galops : solution d'attente, sans liaison avec la FFE ----------
   Pas de liaison directe (demande d'agrément en préparation). Le club saisit les numéros, Stabl contrôle le format,
   suit la validité, prépare la liste à saisir sur FFE Club SIF, puis le club marque chaque cavalier comme saisi. */
var FFE_URL='https://www.ffe.com',LICRE=/^\d{7,8}[A-Z]$/,LP={tab:'lic',f:'todo',q:''};
function licYear(){var d=D.today||new Date(2026,10,17);return d.getMonth()>=8?d.getFullYear()+1:d.getFullYear()}
function licState(m){var y=String(licYear()),x=X(m),blk=!!(m.minor&&x.parental===false);
  if(m.licence===y)return {k:'ok',l:'À jour',c:'ok',exp:'Valable jusqu’au 31 déc. '+y,blk:blk};
  if(m.ffeIn)return {k:'saisie',l:'Saisie sur FFE',c:'acc',exp:'Saisie le '+m.ffeIn+', numéro à vérifier',blk:blk};
  if(!m.lic||m.lic==='En attente'||m.licence==='en cours')return {k:'missing',l:'Manquante',c:'bad',exp:'Pas de licence '+y,blk:blk};
  return {k:'renew',l:'À renouveler',c:'warn',exp:'Expirée le 31 déc. '+(+y-1),blk:blk}}
function licType(m){return m.age!=null&&m.age<18?'Pratiquant jeune':'Pratiquant adulte'}
function licListRows(list){return [['Nom','Prénom','Date de naissance','Sexe','Type de licence','N° de licence (renouvellement)','E-mail','Téléphone','Galop']].concat(list.map(function(m){var x=X(m);return [m.last,m.first,x.birth||'',m.sex||'',licType(m),LICRE.test(m.lic||'')?m.lic:'',x.pay.email||m.email||'',x.pay.phone||m.phone||'',m.galop?'Galop '+m.galop:'Débutant']}))}
function galRows(list){return [['Nom','Prénom','N° de licence','Galop obtenu','Date de l’examen','Examinateur']].concat(list.map(function(m){return [m.last,m.first,m.lic||'',m.galNew?'Galop '+m.galNew.g:'',m.galNew?m.galNew.d:'',m.galNew?m.galNew.by:'']}))}
function licPanel(o){o=o||{};var y=licYear(),sel={};
  if(o.ids&&o.ids.length){LP.f='sel';o.ids.forEach(function(id){sel[id]=1})}else if(LP.f==='sel')LP.f='todo';
  var M=D.members.filter(function(m){return !m.left});
  function S(m){return licState(m)}
  function filt(){return M.filter(function(m){var s=S(m);if(LP.f==='sel')return sel[m.id];if(LP.f==='todo')return s.k==='renew'||s.k==='missing';if(LP.f==='ok')return s.k==='ok';if(LP.f==='saisie')return s.k==='saisie';if(LP.f==='blk')return s.blk&&s.k!=='ok';return true}).filter(function(m){return !LP.q||norm(nm(m)+' '+(m.lic||'')).indexOf(norm(LP.q))>=0})}
  function counts(){var c={todo:0,ok:0,saisie:0,blk:0,all:M.length};M.forEach(function(m){var s=S(m);if(s.k==='renew'||s.k==='missing')c.todo++;if(s.k==='ok')c.ok++;if(s.k==='saisie')c.saisie++;if(s.blk&&s.k!=='ok')c.blk++});return c}
  function banner(){return '<div class="cl-ffe"><span class="ico sm">'+ICON('flag','sm')+'</span><div class="grow"><b>Liaison directe avec la FFE : demande d’agrément en préparation</b><span>En attendant, Stabl prépare la liste. Vous la saisissez sur FFE Club SIF, puis vous marquez chaque cavalier comme saisi.</span></div>'+P.soon('La liaison directe arrivera après l’agrément de la FFE')+'</div>'}
  function rowLic(m,i){var s=S(m),todo=s.k==='renew'||s.k==='missing',chk=todo&&!s.blk&&(LP.pick?LP.pick[m.id]!==false:true);
    return '<div class="cl-lr" data-m="'+m.id+'" style="--i:'+Math.min(i,14)+'">'+(todo?'<button class="chk" role="checkbox" data-manual data-pk="'+m.id+'" aria-checked="'+chk+'"'+(s.blk?' disabled title="Autorisation parentale manquante"':' title="Mettre dans la liste"')+'><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>':'<span class="cl-lsp"></span>')+U.av(m,'sm')+
     '<div class="cl-ln"><b>'+nm(m)+'</b><small>'+(m.age!=null?m.age+' ans · ':'')+licType(m)+(m.galop?' · Galop '+m.galop:'')+'</small>'+(s.blk?'<small class="badc">Mineur sans autorisation parentale : la licence attend sa signature</small>':'')+'</div>'+
     '<label class="cl-lno"><span class="sr">N° de licence de '+nm(m)+'</span><input class="in num" data-lno="'+m.id+'" value="'+E(LICRE.test(m.lic||'')?m.lic:'')+'" placeholder="N° de licence" maxlength="9" autocomplete="off" spellcheck="false"><small data-lerr="'+m.id+'"></small></label>'+
     '<div class="cl-lst">'+U.chip(s.l,s.c,true)+'<small>'+s.exp+'</small></div>'+
     '<div class="cl-lac">'+(s.k==='saisie'?'<button class="btn sm" data-lok="'+m.id+'">'+ICON('check','sm')+'Licence reçue</button>':todo&&s.blk?'<span class="xs mut">Autorisation à faire signer d’abord</span>':todo?'<button class="btn sm ghost" data-lin="'+m.id+'" title="Je l’ai saisie sur FFE Club SIF">Marquer comme saisi</button>':'')+'</div></div>'}
  function rowGal(m,i){var g=m.galNew;return '<div class="cl-lr cl-gr" data-m="'+m.id+'" style="--i:'+Math.min(i,14)+'"><span class="cl-lsp"></span>'+U.av(m,'sm')+'<div class="cl-ln"><b>'+nm(m)+'</b><small>Galop actuel : '+(m.galop?m.galop:'aucun')+(m.lic&&LICRE.test(m.lic)?' · Licence '+m.lic:' · N° de licence manquant')+'</small></div>'+
     '<label class="cl-lno"><span class="sr">Galop obtenu par '+nm(m)+'</span><select class="in" data-gn="'+m.id+'"><option value="">Pas de nouveau galop</option>'+[1,2,3,4,5,6,7].filter(function(n){return n>(m.galop||0)}).map(function(n){return '<option value="'+n+'"'+(g&&g.g===n?' selected':'')+'>Galop '+n+' obtenu</option>'}).join('')+'</select></label>'+
     '<div class="cl-lst">'+(g?(g.saisi?U.chip('Saisi sur FFE','ok',true):U.chip('À saisir','warn',true))+'<small>Examen du '+g.d+'</small>':'<small class="mut">Rien à saisir</small>')+'</div>'+
     '<div class="cl-lac">'+(g&&!g.saisi?'<button class="btn sm ghost" data-gin="'+m.id+'">Marquer comme saisi</button>':'')+'</div></div>'}
  function guide(){return '<div class="cl-gd">'+[['1','Préparez la liste','Stabl met les cavaliers cochés dans l’ordre de la saisie : nom, prénom, date de naissance, type de licence, numéro pour un renouvellement.'],
      ['2','Saisissez sur FFE Club SIF','Ouvrez votre espace club sur le site de la FFE, liste ouverte à côté ou imprimée.','<a class="btn sm" href="'+FFE_URL+'" target="_blank" rel="noopener">'+ICON('ext','sm')+'Ouvrir ffe.com</a>'],
      ['3','Marquez comme saisi','Revenez ici : un clic par cavalier. Le numéro reçu de la FFE se note dans la colonne prévue.']].map(function(g){return '<div class="cl-gs"><b class="n">'+g[0]+'</b><div><b>'+g[1]+'</b><span>'+g[2]+'</span>'+(g[3]||'')+'</div></div>'}).join('')+'</div>'}
  function body(){var c=counts(),L=filt(),gl=M.filter(function(m){return m.galNew||m.galop<7}),G=gl.filter(function(m){return !LP.q||norm(nm(m)).indexOf(norm(LP.q))>=0}).slice(0,60);
    var h=banner()+'<div class="hrow sp wrap" style="--g:10px;margin:14px 0 12px">'+U.seg([['lic','Licences '+y],['gal','Galops']],LP.tab,'data-ltab')+'<div class="search" style="min-width:0;flex:1 1 220px;max-width:320px">'+ICON('search','sm')+'<input class="in" data-lq placeholder="Nom ou n° de licence" value="'+E(LP.q)+'" autocomplete="off"></div></div>';
    if(LP.tab==='lic'){h+='<div class="cl-lf">'+(LP.f==='sel'?[['sel','Sélection',Object.keys(sel).length]]:[]).concat([['todo','À traiter',c.todo],['blk','Mineurs sans autorisation',c.blk],['saisie','Saisies, numéro attendu',c.saisie],['ok','À jour',c.ok],['all','Tous',c.all]]).map(function(f){return '<button class="tag" data-manual data-lf="'+f[0]+'" aria-pressed="'+(LP.f===f[0])+'">'+f[1]+' <span class="num" style="opacity:.6">'+f[2]+'</span></button>'}).join('')+'</div>'+
      '<div class="cl-lh"><span></span><span></span><span>Cavalier</span><span>N° de licence</span><span>Validité</span><span></span></div><div class="cl-ll">'+(L.length?L.map(rowLic).join(''):'<div class="empty" style="padding:28px 10px">'+ICON('checkc')+'<b>Rien ici</b><span class="s mut">Aucun cavalier dans ce filtre.</span></div>')+'</div>'+guide()}
    else h+='<p class="s mut" style="margin:0 0 12px">Notez le galop obtenu à l’examen. Stabl prépare la liste des galops à saisir sur FFE Club SIF, puis vous les marquez comme saisis : la fiche du cavalier se met à jour.</p><div class="cl-ll">'+G.map(rowGal).join('')+'</div>'+guide();
    return h}
  function foot(){var n=LP.tab==='lic'?pickList().length:M.filter(function(m){return m.galNew&&!m.galNew.saisi}).length;
    return '<span class="s mut grow" style="align-self:center" data-lcount>'+n+' '+(LP.tab==='lic'?(n>1?'licences':'licence'):(n>1?'galops':'galop'))+' dans la liste</span><button class="btn" data-lpr'+(n?'':' disabled')+'>'+ICON('doc','sm')+'Imprimer</button><button class="btn pri" data-lgo'+(n?'':' disabled')+'>'+ICON('download','sm')+'Préparer la liste pour la FFE</button>'}
  function pickList(){LP.pick=LP.pick||{};return M.filter(function(m){var s=S(m);return (s.k==='renew'||s.k==='missing')&&!s.blk&&LP.pick[m.id]!==false&&(LP.f!=='sel'||sel[m.id])})}
  var sh=P.sheet({title:'Licences FFE et galops',icon:'shield',wide:true,body:function(b){b.innerHTML=body()},foot:foot()}),bd=$('.sb',sh),ft=$('.sf',sh);
  function re(keep){var y0=bd.scrollTop;bd.innerHTML=body();ft.innerHTML=foot();bd.scrollTop=keep?y0:0}
  function today(){return F.date?F.date(D.iso(D.today)):'17 nov.'}
  function fileName(){return LP.tab==='lic'?'licences-'+y+'-a-saisir-ffe-club-sif':'galops-a-saisir-ffe-club-sif'}
  function rows(){return LP.tab==='lic'?licListRows(pickList()):galRows(M.filter(function(m){return m.galNew&&!m.galNew.saisi}))}
  sh.addEventListener('click',function(e){var t=e.target.closest('button');if(!t||!sh.contains(t))return;
    if(t.hasAttribute('data-ltab')){LP.tab=t.getAttribute('data-ltab');re()}
    else if(t.hasAttribute('data-lf')){LP.f=t.getAttribute('data-lf');re()}
    else if(t.hasAttribute('data-pk')){if(t.disabled)return;var id=t.getAttribute('data-pk'),on=t.getAttribute('aria-checked')!=='true';LP.pick[id]=on;t.setAttribute('aria-checked',on);ft.innerHTML=foot()}
    else if(t.hasAttribute('data-lin')){var m=D.member(t.getAttribute('data-lin'));m.ffeIn=today();re(true);P.toast(nm(m)+' : licence marquée comme saisie sur FFE Club SIF',{icon:'checkc',undo:function(){delete m.ffeIn;if(sh.isConnected)re(true)}})}
    else if(t.hasAttribute('data-lok')){var m2=D.member(t.getAttribute('data-lok'));if(!LICRE.test(m2.lic||'')){P.toast('Notez d’abord le numéro de licence reçu de la FFE',{icon:'info'});var i=$('[data-lno="'+m2.id+'"]',sh);if(i)i.focus();return}m2.licence=String(y);delete m2.ffeIn;re(true);P.rerender();P.toast('Licence '+y+' de '+nm(m2)+' à jour, valable jusqu’au 31 décembre '+y,{icon:'shield'})}
    else if(t.hasAttribute('data-gin')){var m3=D.member(t.getAttribute('data-gin'));m3.galNew.saisi=true;m3.galop=m3.galNew.g;re(true);P.rerender();P.toast('Galop '+m3.galNew.g+' de '+nm(m3)+' marqué comme saisi',{icon:'checkc'})}
    else if(t.hasAttribute('data-lgo')){P.download(fileName()+'.csv',rows(),null,{msg:'Liste prête : gardez-la ouverte pendant la saisie sur FFE Club SIF'});
      bd.scrollTop=bd.scrollHeight;var g=$('.cl-gd',bd);if(g&&!P.RM){g.classList.remove('cl-gdon');void g.offsetWidth;g.classList.add('cl-gdon')}}
    else if(t.hasAttribute('data-lpr')){var r=rows();P.download(fileName()+'.pdf',{title:LP.tab==='lic'?'Licences '+y+' à saisir sur FFE Club SIF':'Galops à saisir sur FFE Club SIF',sub:D.club.name+' · liste préparée le '+today(),org:D.club.name,blocks:[{table:{cols:r[0],rows:r.slice(1)}}]},null,{msg:'Liste imprimable téléchargée en PDF'})}});
  sh.addEventListener('change',function(e){var i=e.target;
    if(i.hasAttribute('data-lno')){var m=D.member(i.getAttribute('data-lno')),v=i.value.replace(/\s/g,'').toUpperCase(),er=$('[data-lerr="'+m.id+'"]',sh);i.value=v;
      if(!v){er.textContent='';return}
      if(!LICRE.test(v)){er.textContent='Format attendu : 7 ou 8 chiffres puis une lettre';er.className='badc';i.setAttribute('aria-invalid','true');return}
      i.removeAttribute('aria-invalid');m.lic=v;er.textContent='Numéro enregistré';er.className='okc'}
    if(i.hasAttribute('data-gn')){var m4=D.member(i.getAttribute('data-gn'));if(i.value)m4.galNew={g:+i.value,d:today(),by:gName()||'Moniteur du club',saisi:false};else delete m4.galNew;re(true)}});
  sh.addEventListener('input',function(e){if(e.target.hasAttribute('data-lq')){LP.q=e.target.value;var l=$('.cl-ll',bd);if(l){var L=LP.tab==='lic'?filt():M.filter(function(m){return (m.galNew||m.galop<7)&&(!LP.q||norm(nm(m)).indexOf(norm(LP.q))>=0)}).slice(0,60);l.innerHTML=L.length?L.map(LP.tab==='lic'?rowLic:rowGal).join(''):'<div class="empty" style="padding:28px 10px">'+ICON('search')+'<b>Aucun cavalier trouvé</b></div>'}}});
  return sh}
function sheetLicences(ids){return licPanel({ids:ids})}
P.css(`
.cl-ffe{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border-radius:var(--r-md);background:var(--acc-pale);box-shadow:inset 0 0 0 1px var(--acc-line,var(--line))}
.cl-ffe .grow{min-width:0}.cl-ffe b{display:block;font-size:14.5px}.cl-ffe span:not(.ico):not(.chip){display:block;font-size:13.5px;color:var(--ink-2);line-height:1.45;margin-top:2px}
.cl-ffe .ico{flex:none;background:var(--surface);color:var(--acc)}.cl-ffe .chip{flex:none}
.cl-lf{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.cl-lh,.cl-lr{display:grid;grid-template-columns:24px 32px minmax(0,1fr) 150px 190px 150px;gap:10px 12px;align-items:center}
.cl-lh{padding:0 12px 6px;font-size:13px;font-weight:650;color:var(--mut)}
.cl-ll{display:flex;flex-direction:column;gap:6px}
.cl-lr{padding:10px 12px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);animation:clLr .4s var(--e-out) both;animation-delay:calc(var(--i)*25ms)}
@keyframes clLr{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.cl-lsp{width:24px}
.cl-ln{min-width:0}.cl-ln b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cl-ln small{display:block;font-size:13px;color:var(--mut);line-height:1.35}
.cl-ln small.badc{color:var(--bad)}
.cl-lno{display:flex;flex-direction:column;gap:2px;min-width:0}.cl-lno .in{height:38px;font-family:var(--f-mono);letter-spacing:.02em;text-transform:uppercase}
.cl-lno .in[aria-invalid="true"]{box-shadow:inset 0 0 0 2px var(--bad)}
.cl-lno small{font-size:13px;min-height:0}.cl-lno small:empty{display:none}
.cl-lno .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.cl-lst{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}.cl-lst small{font-size:13px;color:var(--mut)}
.cl-lac{display:flex;justify-content:flex-end}
.cl-opt:disabled{opacity:.62;cursor:not-allowed}.cl-opt:disabled:hover{background:none}
.cl-gd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:18px}
.cl-gs{display:flex;gap:12px;padding:14px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);min-width:0}
.cl-gs .n{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:var(--acc-ink);flex:none;font-size:14px}
.cl-gs b{display:block;font-size:14.5px}.cl-gs span{display:block;font-size:13px;color:var(--mut);line-height:1.45;margin:2px 0 8px}
.cl-gdon .cl-gs{animation:clGd .6s var(--e-spring) both}.cl-gdon .cl-gs:nth-child(2){animation-delay:.08s}.cl-gdon .cl-gs:nth-child(3){animation-delay:.16s}
@keyframes clGd{0%{box-shadow:inset 0 0 0 2px var(--acc);transform:translateY(-3px)}100%{transform:none}}
@container (max-width:820px){.cl-lh{display:none}.cl-lr{grid-template-columns:24px 32px minmax(0,1fr) minmax(150px,200px);grid-template-areas:"c a n l" ". . s x"}.cl-lr>:nth-child(1){grid-area:c}.cl-lr>:nth-child(2){grid-area:a}.cl-ln{grid-area:n}.cl-lno{grid-area:l}.cl-lst{grid-area:s;flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px 10px}.cl-lac{grid-area:x;justify-content:flex-end}.cl-lac:empty{display:none}}
@container (max-width:560px){.cl-lr{grid-template-columns:24px 32px minmax(0,1fr);grid-template-areas:"c a n" ". . l" ". . s" ". . x"}.cl-lr>:nth-child(1){grid-area:c}.cl-lr>:nth-child(2){grid-area:a}.cl-ln{grid-area:n}.cl-lno{grid-area:l}.cl-lst{grid-area:s;flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px 10px}.cl-lac{grid-area:x;justify-content:flex-start}.cl-lac:empty{display:none}.cl-gd{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.cl-lr,.cl-gdon .cl-gs{animation:none}}
`);
function sheetSignup(s){var docs=[['Questionnaire de santé',s.docs[0]],['Autorisation parentale',s.docs[1]],['Droit à l’image',s.docs[2]]],f=D.find('forfaits',s.forfait);
  var sh=P.sheet({title:'Inscription de '+s.first+' '+s.last,icon:'members',body:
   '<div class="hrow" style="--g:14px;margin-bottom:16px">'+ini(s.first,s.last,s.c,'lg')+'<div><b class="l">'+s.first+' '+s.last+'</b><div class="s mut">'+ANS(s)+''+(s.parent?' · responsable légal : '+s.parent:'')+'</div></div></div>'+
   '<div class="card flat" style="padding:4px 14px">'+fact('Reprise demandée',s.wish)+fact('Formule',f.name)+fact('Règlement',s.paid)+fact('Demande reçue',s.when)+'</div>'+
   '<div class="cl-sub">Dossier</div><div class="card flat list">'+docs.map(function(d){return '<div class="li"><div class="grow t">'+d[0]+'</div><div class="r">'+(d[1]==null?U.chip('Non concerné','line'):d[1]?U.chip('Reçu','ok',true):U.chip('Manquant','bad',true))+'</div></div>'}).join('')+'</div>'+
   '<div class="note" style="margin-top:14px">'+ICON('info','sm')+'<span>'+s.note+'</span></div>',
   foot:'<button class="btn ghost danger" data-no>Refuser</button><button class="btn" data-alt>Proposer un autre créneau</button><button class="btn pri" data-yes>Valider l’inscription</button>'});
  $('[data-no]',sh).onclick=function(){AS.done[s.id]=1;sh.close();P.rerender();P.toast('Inscription refusée, '+(s.parent||s.first)+' est remboursé',{icon:'xc',undo:function(){AS.done[s.id]=0;P.rerender()}})};
  $('[data-alt]',sh).onclick=function(){sh.close();P.toast('Trois créneaux proposés à '+(s.parent||s.first)+' par e-mail',{icon:'send'})};
  $('[data-yes]',sh).onclick=function(){sh.close();acceptSignup(s)}}
function acceptSignup(s){AS.done[s.id]=1;var g=+((s.wish.match(/Galop (\d)/)||[0,0])[1]),fo=D.forfaits.filter(function(f){return f.id===s.forfait})[0]||{price:0},m=D.members.filter(function(x){return x.signup===s.id})[0];
  if(!m){m={id:(window.PL&&PL.uid?PL.uid('m'):'m'+(900+D.members.length)),first:s.first,last:s.last,age:s.age,minor:s.age<18,galop:g,fam:'F'+s.id,forfait:s.forfait,licence:'en cours',lic:'En attente',balance:0,since:2026,phone:'06 '+(10+R(s.id,'t',89))+' '+(10+R(s.id,'u',89))+' '+(10+R(s.id,'v',89))+' '+(10+R(s.id,'w',89)),cert:!!s.docs[0],photo:!!s.docs[2],color:'var(--'+s.c+')',email:((s.parent||s.first+' '+s.last).toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').replace(' ','.'))+'@exemple.fr',isNew:true,signup:s.id};
    D.members.push(m);var xm=X(m);if(s.parent)xm.pay={name:s.parent,phone:m.phone,email:m.email}}
  AS.fresh=m.id;AS.seg='all';AS.q='';AS.vw=null;P.rerender();P.toast(s.first+' '+s.last+' est inscrit'+fe(s)+' et ajouté'+fe(s)+' à la liste, '+(s.parent||s.first)+' reçoit le mail de bienvenue',{icon:'checkc',undo:function(){AS.done[s.id]=0;D.members=D.members.filter(function(x){return x!==m});AS.fresh=null;P.rerender()}})}
function sheetSignups(){P.sheet({title:'Inscriptions en ligne à valider',icon:'members',body:function(b,sh){b.innerHTML='<div class="card flat">'+signupRows()+'</div>';on(b,'[data-in]',function(r,e){var s=D.signups.filter(function(x){return x.id===r.getAttribute('data-in')})[0];if(e.target.closest('[data-acc]')){sh.close();acceptSignup(s)}else sheetSignup(s)})}})}
function signupRows(){var p=pending();if(!p.length)return U.empty('checkc','Toutes les inscriptions sont traitées','Les nouvelles demandes du formulaire public arrivent ici.');
  return p.map(function(s){var miss=s.docs.filter(function(d){return d===0}).length;return '<div class="cla-in" data-in="'+s.id+'">'+ini(s.first,s.last,s.c)+'<div style="min-width:0"><div class="b s ellip">'+s.first+' '+s.last+' <span class="mut" style="font-weight:500">· '+ANS(s)+'</span></div><div class="xs mut ellip">'+s.wish+' · '+(miss?'<span class="warnc">'+pl(miss,'pièce manquante','pièces manquantes')+'</span>':'dossier complet')+'</div></div><button class="btn sm" data-acc>Valider</button></div>'}).join('')}
/* ---------- Ajouter un adhérent : cavalier, formule, vérification et mail de bienvenue ---------- */
var LICP={j:25,a:36};
function hhm(t){var p=t.split(':');return +p[0]+'\u00a0h'+(p[1]&&p[1]!=='00'?'\u00a0'+p[1]:'')}
function ageFrom(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||''))return null;var b=new Date(iso+'T12:00:00'),t=D.today instanceof Date?D.today:new Date(),a=t.getFullYear()-b.getFullYear();if(t.getMonth()<b.getMonth()||(t.getMonth()===b.getMonth()&&t.getDate()<b.getDate()))a--;return a}
function okMail(s){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s||'').trim())}
function okTel(s){var d=String(s||'').replace(/[\s.\-]/g,'').replace(/^\+33/,'0');return /^0[1-9]\d{8}$/.test(d)}
function fmtTel(s){var d=String(s||'').replace(/[\s.\-]/g,'').replace(/^\+33/,'0');return okTel(s)?d.replace(/(\d{2})(?=\d)/g,'$1 '):String(s||'').trim()}
function famPayers(){var seen={},out=[];D.members.forEach(function(m){if(seen[m.fam])return;var f=famOf(m);if(f.length<2&&!f.some(function(x){return x.minor})&&!(P.real()&&!m.minor))return;seen[m.fam]=1;out.push({fam:m.fam,label:famName(m),pay:X(m).pay})});return out.sort(function(a,b){return a.label.localeCompare(b.label,'fr')}).slice(0,P.real()?500:40)}
function lessonsFor(g){return D.lessons.filter(function(l){var t=l.title,n=(t.match(/\d/g)||[]).map(Number);if(g===0)return /débutant|baby|poney|initiation/i.test(t);return n.length&&n.indexOf(g)>=0||(n.length===2&&g>=n[0]&&g<=n[1])}).sort(function(a,b){return (b.cap-b.riders.length)-(a.cap-a.riders.length)}).slice(0,3)}
function welcomeMail(n,o){var who=o.minor?(n.pFirst||'Bonjour'):n.first,to=o.minor?n.pEmail:n.email,L=n.les&&D.lessons.filter(function(l){return l.id===n.les})[0];
  return '<div class="cln-mail"><div class="cln-mh"><div class="cln-mr"><span>De</span><b>'+E(D.club.name)+'</b><span class="mut cln-from">'+E(D.club.email||'')+'</span></div><div class="cln-mr"><span>À</span><b>'+E(to||'adresse à renseigner')+'</b></div><div class="cln-mr"><span>Objet</span><b>Bienvenue à '+E(D.club.name)+(n.first?', '+E(n.first):'')+'</b></div></div>'+
   '<div class="cln-mb"><div class="cln-brand">'+LOGO(26,'var(--ink)','var(--strass)')+'<b>'+E(D.club.name)+'</b></div>'+
   '<p>Bonjour '+E(who)+',</p><p>'+(o.minor?E(n.first)+' fait désormais partie du club, nous sommes ravis de l’accueillir.':'Vous faites désormais partie du club, nous sommes ravis de vous accueillir.')+' Voici les trois étapes pour bien démarrer.</p>'+
   '<ol class="cln-ol"><li><b>Compléter le dossier en ligne</b><span>'+(o.minor?'Questionnaire de santé, autorisation parentale, droit à l’image':'Questionnaire de santé ou certificat, droit à l’image')+(n.sepa?' et mandat SEPA':'')+'. Cinq minutes suffisent.</span></li>'+
   '<li><b>'+(L?'Première reprise '+DWL[(L.dow+6)%7]+' à '+hhm(L.start)+'':'Choisir sa reprise')+'</b><span>'+(L?E(L.title)+', avec '+E(D.staffer(L.coach).first)+'. Arrivez 15 minutes avant pour préparer votre cheval.':'Les créneaux libres de votre niveau sont dans votre espace.')+'</span></li>'+
   '<li><b>Installer l’application</b><span>Planning, réservations, factures et messages du club au même endroit.</span></li></ol>'+
   '<span class="cln-cta">Compléter mon dossier</span><p class="mut">À très vite au club,<br>L’équipe de '+E(D.club.name)+'</p></div></div>'}
function sheetNewMember(prefill){
  var n=Object.assign({first:'',last:'',birth:'',email:'',phone:'',fam:'new',pFirst:'',pLast:'',pEmail:'',pPhone:'',forfait:(D.forfaits[0]||{id:'f1'}).id,galop:0,les:null,lic:true,dossier:true,sepa:!P.real(),mail:true},prefill||{}),step=1,errs={},created=null;
  var sh=P.sheet({title:'Ajouter un adhérent',icon:'plus',body:function(){},foot:'<span data-foot style="display:contents"></span>'});
  function age(){return ageFrom(n.birth)}
  function minor(){var a=age();return a!=null&&a<18}
  function fo(){return D.forfaits.filter(function(f){return f.id===n.forfait})[0]||{id:'',name:'Sans formule',price:0,kind:''}}
  function lic(){return n.lic?(minor()?LICP.j:LICP.a):0}
  function fee(){return minor()?35:45}
  function total(){return (fo().price||0)+fee()+lic()}
  function fld(k,lab,ph,o){o=o||{};return '<label class="field'+(errs[k]?' cln-bad':'')+'"><span>'+lab+(o.opt?' <i class="cln-opt">facultatif</i>':'')+'</span><input lang="fr" class="in'+(o.num?' num':'')+'" data-n="'+k+'" value="'+E(n[k])+'"'+(o.type?' type="'+o.type+'"':'')+(ph?' placeholder="'+ph+'"':'')+(o.im?' inputmode="'+o.im+'"':'')+(o.ac?' autocomplete="'+o.ac+'"':'')+(errs[k]?' aria-invalid="true"':'')+'><em class="cln-e" data-e="'+k+'">'+(errs[k]||'')+'</em></label>'}
  function bar(){return '<div class="cla-steps">'+['Cavalier','Formule','Vérifier'].map(function(s,i){return '<span class="'+(i+1<step?'done':i+1===step?'on':'')+'"><i>'+(i+1<step?ICON('check','sm'):i+1)+'</i>'+s+'</span>'}).join('')+'</div>'}
  function dup(){var f=norm(n.first.trim()),l=norm(n.last.trim());if(!f||!l)return null;return D.members.filter(function(m){return norm(m.first)===f&&norm(m.last)===l})[0]}
  function s1(){var a=age(),mi=minor(),d=dup(),fp=famPayers();
    return bar()+'<div class="stack cln-s" style="--g:14px"><div class="g2 cln-g">'+fld('first','Prénom','Lina',{ac:'given-name'})+fld('last','Nom','Carpentier',{ac:'family-name'})+'</div>'+
     (d?'<div class="note warn">'+ICON('alert','sm')+'<span>Une fiche '+E(nm(d))+' existe déjà ('+ANS(d)+'). <button class="cln-lnk" data-open="'+d.id+'">Ouvrir sa fiche</button> ou continuez s’il s’agit d’une autre personne.</span></div>':'')+
     '<div class="g2 cln-g">'+fld('birth','Date de naissance','',{type:'date'})+'<div class="field"><span>Âge</span><div class="cln-age" data-age>'+(a!=null&&a>=0?'<b class="num">'+a+' ans</b>'+(mi?U.chip('Mineur','acc'):U.chip('Majeur','line')):'<span class="mut s">Calculé depuis la date</span>')+'</div></div></div>'+
     (mi?'<div class="cln-par"><div class="cl-sub" style="margin-top:4px">Responsable légal et payeur</div><div class="field"><span>Compte famille</span><select class="in" data-n="fam"><option value="new">Nouveau compte famille</option>'+fp.map(function(f){return '<option value="'+f.fam+'"'+(n.fam===f.fam?' selected':'')+'>'+E(f.label)+' · payeur '+E(f.pay.name)+'</option>'}).join('')+'</select></div>'+
       (n.fam==='new'?'<div class="g2 cln-g" style="margin-top:12px">'+fld('pFirst','Prénom du parent','Aurélie')+fld('pLast','Nom du parent',n.last||'Carpentier')+'</div><div class="g2 cln-g" style="margin-top:12px">'+fld('pEmail','E-mail du parent','aurelie@exemple.fr',{type:'email',im:'email'})+fld('pPhone','Téléphone du parent','06 12 34 56 78',{im:'tel'})+'</div>':'<div class="note" style="margin-top:12px">'+ICON('family','sm')+'<span>Le mail de bienvenue et les factures partent chez '+E((fp.filter(function(f){return f.fam===n.fam})[0]||{pay:{name:''}}).pay.name)+'.</span></div>')+'</div>'
       :'<div class="g2 cln-g">'+fld('email','E-mail','lina@exemple.fr',{type:'email',im:'email',ac:'email'})+fld('phone','Téléphone','06 12 34 56 78',{im:'tel',ac:'tel',opt:true})+'</div>')+'</div>'}
  function s2(){var L=lessonsFor(+n.galop);
    return bar()+'<div class="stack cln-s" style="--g:14px"><div class="field"><span>Niveau</span><div class="cln-gal" role="radiogroup">'+[0,1,2,3,4,5,6,7].map(function(g){return '<button class="tag" data-manual data-gal="'+g+'" aria-pressed="'+(+n.galop===g)+'">'+(g?'G'+g:'Débutant')+'</button>'}).join('')+'</div></div>'+
     '<div class="field"><span>Formule</span><div class="stack" style="--g:8px">'+D.forfaits.filter(function(f){return f.id!=='f5'||!minor()}).map(function(f){return '<button class="cl-opt" data-manual data-fo="'+f.id+'" aria-pressed="'+(f.id===n.forfait)+'"><div class="grow"><b class="s">'+f.name+'</b><div class="xs mut">'+({annuel:'Engagement à l’année, prélevé chaque mois',carte:'Valable 12 mois, sans engagement',trimestre:'De 3 à 6 ans, 30 minutes',proprio:'Pour les propriétaires en pension',demi:'Deux jours fixes par semaine'}[f.kind]||'')+'</div></div><b class="num s">'+(f.price?F.eur(f.price):'Inclus')+'</b></button>'}).join('')+'</div></div>'+
     (n.forfait==='f5'?'':'<div class="field"><span>Reprise</span><div class="stack" style="--g:8px">'+(L.length?L.map(function(l){var fr=l.cap-l.riders.length;return '<button class="cl-opt" data-manual data-les="'+l.id+'" aria-pressed="'+(n.les===l.id)+'">'+sq('acc','planning','sm')+'<div class="grow"><b class="s">'+E(l.title)+' · '+DWL[(l.dow+6)%7]+' '+hhm(l.start)+'</b><div class="xs mut">avec '+E(D.staffer(l.coach).first)+'</div></div>'+(fr>0?U.chip(pl(fr,'place'),'ok'):U.chip('Liste d’attente','warn'))+'</button>'}).join(''):'<div class="xs mut">Aucune reprise régulière à ce niveau, vous pourrez l’inscrire plus tard.</div>')+'<button class="cl-opt" data-manual data-les="" aria-pressed="'+(!n.les)+'"><div class="grow"><b class="s">Choisir plus tard</b><div class="xs mut">Le cavalier réserve lui-même depuis son espace</div></div></button></div></div>')+
     '<div class="card flat list cln-tg">'+[['lic','Licence FFE 2027',(minor()?'Moins de 18 ans · ':'Adulte · ')+F.eur(minor()?LICP.j:LICP.a)+', ajoutée au prochain lot'],['dossier','Dossier à remplir en ligne','Santé, autorisations, règlement intérieur'],['sepa','Prélèvement SEPA','Mandat signé en ligne, échéances le 5 du mois']].filter(function(t){return !(P.real()&&t[0]==='sepa')}).map(function(t){return '<div class="li"><div class="grow"><div class="t">'+t[1]+'</div><div class="s">'+t[2]+'</div></div><button class="tog" data-manual data-tg="'+t[0]+'" role="switch" aria-checked="'+!!n[t[0]]+'" aria-label="'+t[1]+'"></button></div>'}).join('')+'</div></div>'}
  function s3(){var mi=minor(),f=fo(),payer=mi?(n.fam==='new'?(n.pFirst+' '+n.pLast).trim():(famPayers().filter(function(x){return x.fam===n.fam})[0]||{pay:{name:''}}).pay.name):n.first+' '+n.last;
    return bar()+'<div class="stack cln-s" style="--g:14px"><div class="card flat cln-rec"><div class="hrow" style="--g:12px">'+ini(n.first,n.last,'c3','lg')+'<div class="grow" style="min-width:0"><b class="l">'+E(n.first+' '+n.last)+'</b><div class="s mut">'+(age()!=null&&!isNaN(age())?age()+' ans':'Âge non renseigné')+' · '+(+n.galop?'Galop '+n.galop:'Débutant')+(mi?' · payeur '+E(payer):' · paie lui-même')+'</div></div><button class="btn ghost sm" data-go-step="1">'+ICON('edit','sm')+'Modifier</button></div>'+
     '<div style="margin-top:10px">'+fact(f.name,f.price?F.eur(f.price):'Inclus')+fact('Cotisation annuelle',F.eur(fee()))+(n.lic?fact('Licence FFE 2027',F.eur(lic())):'')+fact('<span style="color:var(--ink);font-weight:600">Première facture</span>','<span class="l num">'+F.eur(total())+'</span>')+'</div>'+(n.sepa&&f.kind==='annuel'&&!P.real()?'<div class="xs mut">Payable en 10 prélèvements de '+F.eur(Math.round(total()/10))+' à partir du 5 décembre.</div>':'')+'</div>'+
     '<div class="hrow sp"><div><b class="s">Mail de bienvenue</b><div class="xs mut">Envoyé dès la création de la fiche</div></div><button class="tog" data-manual data-tg="mail" role="switch" aria-checked="'+n.mail+'" aria-label="Envoyer le mail de bienvenue"></button></div>'+
     (n.mail?welcomeMail(n,{minor:mi}):'<div class="note">'+ICON('info','sm')+'<span>Sans mail, '+E(n.first)+' n’aura pas accès à son espace tant que vous ne l’invitez pas depuis sa fiche.</span></div>')+'</div>'}
  function s4(){var c=created,mi=c.minor,to=mi?(n.fam==='new'?n.pEmail:X(c).pay.email):n.email,L=n.les&&D.lessons.filter(function(l){return l.id===n.les})[0];
    var it=[['user','Fiche créée',E(nm(c))+' apparaît en tête de la liste des adhérents']];
    if(n.mail)it.push(['mail','Mail de bienvenue envoyé',E(to)]);
    if(n.dossier)it.push(['doc','Dossier en ligne ouvert','Relance automatique à J+3 s’il reste des pièces']);
    if(L)it.push(['planning','Inscrit'+fe(c)+' à la reprise',E(L.title)+', '+DWL[(L.dow+6)%7]+' à '+hhm(L.start)]);
    if(P.real()){if(n.lic)it.push(['shield','Licence FFE à prendre','À saisir sur le site de la FFE, puis sur sa fiche']);it.push(['invoice','Première facture à émettre',F.eur(total())+' prévus : Facturation › Nouvelle facture'])}
    else{if(n.lic)it.push(['shield','Licence FFE 2027 en attente','Transmise avec le prochain lot']);
    it.push(['invoice','Première facture préparée',F.eur(total())+(n.sepa?', prélevée le 5 décembre':', à régler à l’accueil')])}
    return '<div class="cln-done"><span class="cln-orb"><svg viewBox="0 0 24 24" class="i"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h3>Bienvenue à '+E(c.first)+'</h3><p class="s mut">Tout est prêt, rien d’autre à faire de votre côté.</p></div><div class="cln-it">'+it.map(function(x,i){return '<div class="cln-li" style="--i:'+i+'">'+sq('ok',x[0],'sm')+'<div class="grow" style="min-width:0"><b class="s">'+x[1]+'</b><div class="xs mut ellip">'+x[2]+'</div></div>'+ICON('check','sm')+'</div>'}).join('')+'</div>'}
  function foot(){var ft=$('[data-foot]',sh);
    ft.innerHTML=step===1?'<button class="btn" data-link>'+ICON('link','sm')+'<span class="cln-hs">Envoyer le formulaire</span><span class="cln-ss">Lien</span></button><button class="btn pri" data-nx>Continuer'+ICON('right','sm')+'</button>':
     step===2?'<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-nx>Continuer'+ICON('right','sm')+'</button>':
     step===3?'<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-mk>'+ICON('check','sm')+(n.mail?'Créer et envoyer':'Créer la fiche')+'</button>':
     '<button class="btn" data-again>'+ICON('plus','sm')+'Ajouter un autre</button><button class="btn pri" data-open="'+created.id+'">Ouvrir la fiche'+ICON('right','sm')+'</button>'}
  function draw(dir){var b=$('.sb',sh);b.innerHTML=[s1,s2,s3,s4][step-1]();b.classList.remove('cln-in','cln-back');void b.offsetWidth;b.classList.add(dir<0?'cln-back':'cln-in');b.scrollTop=0;foot();P.animate(b)}
  function check(){errs={};var a=age(),mi=minor();
    if(n.first.trim().length<2)errs.first='Indiquez le prénom';
    if(n.last.trim().length<2)errs.last='Indiquez le nom';
    if(!n.birth)errs.birth='Indiquez la date de naissance';else if(a==null||a<3||a>95)errs.birth='Date à vérifier : '+(a<3?'moins de 3 ans':'plus de 95 ans');
    if(a!=null&&!mi){if(!okMail(n.email))errs.email=n.email?'Adresse e-mail invalide':'Indiquez l’e-mail, il reçoit le mail de bienvenue';if(n.phone&&!okTel(n.phone))errs.phone='Numéro à 10 chiffres attendu'}
    if(mi&&n.fam==='new'){if(n.pFirst.trim().length<2)errs.pFirst='Indiquez le prénom';if(n.pLast.trim().length<2)errs.pLast='Indiquez le nom';if(!okMail(n.pEmail))errs.pEmail=n.pEmail?'Adresse e-mail invalide':'Indiquez l’e-mail du parent';if(!okTel(n.pPhone))errs.pPhone=n.pPhone?'Numéro à 10 chiffres attendu':'Indiquez un téléphone joignable'}
    return !Object.keys(errs).length}
  function liveErr(k){var i=$('[data-n="'+k+'"]',sh);if(!i)return;var w=i.closest('.field'),e=$('[data-e="'+k+'"]',sh);if(errs[k]){w.classList.add('cln-bad');i.setAttribute('aria-invalid','true');e.textContent=errs[k]}else{w.classList.remove('cln-bad');i.removeAttribute('aria-invalid');e.textContent=''}}
  function refreshAge(){var z=$('[data-age]',sh);if(!z)return;var a=age(),wasMin=!!sh._min,mi=minor();if(wasMin!==mi&&step===1){sh._min=mi;var foc=document.activeElement&&document.activeElement.getAttribute('data-n');draw(0);var r=foc&&$('[data-n="'+foc+'"]',sh);if(r)r.focus();return}z.innerHTML=a!=null&&a>=0?'<b class="num">'+a+' ans</b>'+(mi?U.chip('Mineur','acc'):U.chip('Majeur','line')):'<span class="mut s">Calculé depuis la date</span>'}
  function create(btn){btn.disabled=true;btn.innerHTML='<span class="cl-spin"></span>Création';
    setTimeout(function(){var mi=minor(),a=age(),id=window.PL&&PL.uid?PL.uid('m'):'m'+(900+D.members.length),fam=mi&&n.fam!=='new'?n.fam:'F'+id,cols=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)','var(--c6)','var(--c7)'];
      var m={id:id,first:n.first.trim().replace(/^./,function(c){return c.toUpperCase()}),last:n.last.trim().replace(/^./,function(c){return c.toUpperCase()}),age:a,minor:mi,galop:+n.galop,fam:fam,forfait:n.forfait,licence:n.lic?'en cours':'2026',lic:'En attente',balance:0,since:2026,phone:mi?fmtTel(n.pPhone):fmtTel(n.phone),cert:false,photo:false,color:cols[D.members.length%7],email:mi?(n.pEmail||''):n.email.trim(),isNew:true,birthIso:n.birth,les:n.les,firstInv:total(),sepa:n.sepa,mailTo:n.mail?(mi?n.pEmail.trim():n.email.trim()):null};
      D.members.push(m);if(P.real()&&window.PL&&PL.post&&total()>0){var f0=fo()||{},cat0={pension:'boarding',stage:'course','demi-pension':'horse_lease'}[f0.kind]||'lesson',ls0=[];if(f0.price)ls0.push({label:f0.name,quantity:1,unit_price:Math.round(f0.price*100),category:cat0});if(fee())ls0.push({label:'Cotisation annuelle',quantity:1,unit_price:Math.round(fee()*100),category:'membership'});if(n.lic&&lic())ls0.push({label:'Licence FFE',quantity:1,unit_price:Math.round(lic()*100),category:'disbursement'});/* la fiche doit être sur le serveur avant la facture qui la cite */(function inv0(k){if(PL.sync&&PL.sync.flush)PL.sync.flush();if(PL.sync&&PL.sync.pending&&PL.sync.pending()&&k<40)return setTimeout(function(){inv0(k+1)},400);PL.post('/api/invoices',{customer_ref:id,label:'Inscription de '+m.first,lines:ls0}).then(function(){P.toast('Première facture préparée en brouillon : vérifiez-la et émettez-la depuis Facturation',{icon:'invoice'})},function(e){if(e&&e.code==='unknown_customer'&&k<40)return setTimeout(function(){inv0(k+1)},600);P.toast('Préparez la première facture depuis Facturation ('+PL.msg(e)+')',{icon:'alert'})})})(0)}if(n.les){var L=D.lessons.filter(function(l){return l.id===n.les})[0];if(L&&L.riders.length<L.cap)L.riders.push(id)}
      Object.keys(XC).forEach(function(k){if(XC[k]&&XC[k].fam&&XC[k].fam.some(function(x){return x.fam===fam}))delete XC[k]});
      if(mi&&n.fam==='new')m.payer={name:(n.pFirst.trim()+' '+n.pLast.trim()).trim(),phone:fmtTel(n.pPhone),email:n.pEmail.trim()};var xm=X(m);if(m.payer)xm.pay={name:m.payer.name,phone:m.payer.phone,email:m.payer.email};
      AS.fresh=id;AS.seg='all';AS.q='';AS.vw=null;AS.limit=25;created=m;step=4;draw(1);P.rerender();
      P.toast(nm(m)+' ajouté'+fe(m)+' au club'+(n.mail?', mail de bienvenue envoyé':''),{icon:'checkc',undo:function(){D.members=D.members.filter(function(x){return x!==m});if(AS.fresh===id)AS.fresh=null;P.rerender()}})},P.RM?60:750)}
  sh.addEventListener('input',function(e){var k=e.target.getAttribute('data-n');if(!k)return;n[k]=e.target.value;if(k==='birth')refreshAge();if(errs[k]){delete errs[k];liveErr(k)}
    if((k==='first'||k==='last')&&step===1){var had=!!$('.note.warn',sh),d=dup();if(!!d!==had){var foc=k,pos=e.target.selectionStart;draw(0);var r=$('[data-n="'+foc+'"]',sh);if(r){r.focus();try{r.setSelectionRange(pos,pos)}catch(_){}}}}});
  sh.addEventListener('change',function(e){var k=e.target.getAttribute('data-n');if(k==='fam'){n.fam=e.target.value;draw(0)}if(k==='birth')refreshAge()});
  sh.addEventListener('focusout',function(e){var k=e.target.getAttribute&&e.target.getAttribute('data-n');if(!k||step!==1||!n[k])return;var keep=errs;check();var only={};if(errs[k])only[k]=errs[k];Object.keys(keep).forEach(function(z){if(z!==k&&keep[z])only[z]=keep[z]});errs=only;liveErr(k)});
  on(sh,'[data-gal]',function(b){n.galop=+b.getAttribute('data-gal');n.les=null;draw(0)});
  on(sh,'[data-fo]',function(b){n.forfait=b.getAttribute('data-fo');$$('[data-fo]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)});if(n.forfait==='f5'||$('[data-les]',sh)===null)draw(0)});
  on(sh,'[data-les]',function(b){n.les=b.getAttribute('data-les')||null;$$('[data-les]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  on(sh,'[data-tg]',function(b){var k=b.getAttribute('data-tg');n[k]=!n[k];b.setAttribute('aria-checked',n[k]);if(k==='mail'||step===3)draw(0)});
  on(sh,'[data-bk]',function(){step--;draw(-1)});
  on(sh,'[data-go-step]',function(){step=1;draw(-1)});
  on(sh,'[data-nx]',function(){if(step===1&&!check()){draw(0);var f=$('[aria-invalid="true"]',sh);if(f){f.focus();var w=f.closest('.field');w.classList.remove('cln-shake');void w.offsetWidth;w.classList.add('cln-shake')}return}step++;draw(1)});
  on(sh,'[data-mk]',function(b){create(b)});
  on(sh,'[data-link]',function(){if(P.real()){P.toast('Le formulaire public d’inscription arrive bientôt. Aujourd’hui : ajoutez l’adhérent, il reçoit son invitation par e-mail et complète sa fiche.',{icon:'info',ms:6500});return}P.toast('Lien d’inscription copié : tilleuls.stablapp.fr/inscription',{icon:'link'})});
  on(sh,'[data-open]',function(b){var id=b.getAttribute('data-open');sh.close();P.go('adherent',{id:id})});
  on(sh,'[data-again]',function(){n={first:'',last:'',birth:'',email:'',phone:'',fam:'new',pFirst:'',pLast:'',pEmail:'',pPhone:'',forfait:(D.forfaits[0]||{id:'f1'}).id,galop:0,les:null,lic:true,dossier:true,sepa:true,mail:true};errs={};created=null;step=1;sh._min=false;draw(-1)});
  draw(0);setTimeout(function(){var f=$('[data-n="first"]',sh);if(f&&!P.isMobile())f.focus()},320);return sh}
/* ---------- Vues enregistrées (filtre, recherche, tri, colonnes ; personnelle ou partagée) ---------- */
var COLS=[['galop','Galop'],['forfait','Forfait et séances'],['lic','Licence FFE'],['dossier','Dossier'],['last','Dernière venue'],['bal','Solde']];
var DEFVIEWS=[{id:'v1',name:'Compétiteurs par galop',seg:'g5',q:'',sort:'galop',dir:-1,hide:{last:1},shared:true,by:'Manon Lemoine'},{id:'v2',name:'Licences à relancer',seg:'lic',q:'',sort:'last',dir:-1,hide:{bal:1,forfait:1},shared:false}];
function views(){return P.prefs.get('club:views',DEFVIEWS)}
function segName(id){var s=SEGS.filter(function(x){return x[0]===id})[0];return s?s[1]:'Segment personnalisé'}
var SORTN={name:'Nom',galop:'Galop',last:'Dernière venue',bal:'Solde'};
function sheetSaveView(after){var hide=Object.assign({},AS.hide),shared=false,q=AS.q.trim();
  var sh=P.sheet({title:'Enregistrer cette vue',icon:'layers',body:function(b){
    b.innerHTML='<div class="stack" style="--g:14px"><div class="field"><span>Nom de la vue</span><input class="in" data-vn value="'+E(segName(AS.seg)+(q?' · « '+q+' »':''))+'"></div>'+
     '<div class="card flat" style="padding:4px 14px">'+fact('Filtre',segName(AS.seg))+fact('Recherche',q?'« '+E(q)+' »':'Aucune')+fact('Tri',SORTN[AS.sort]+(AS.dir>0?', croissant':', décroissant'))+'</div>'+
     '<div><div class="cl-sub">Colonnes affichées</div><div class="card flat list">'+COLS.map(function(c){return '<div class="li"><div class="grow t" style="font-weight:500">'+c[1]+'</div><button class="chk" data-manual data-col="'+c[0]+'" role="checkbox" aria-checked="'+!hide[c[0]]+'" title="Afficher la colonne '+c[1]+'"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></div>'}).join('')+'</div></div>'+
     '<div class="field"><span>Visibilité</span><div class="stack" style="--g:8px">'+[['me','Personnelle','Visible par vous seule','user'],['team','Partagée avec l’équipe','Manon, Hugo, Inès et Thomas la retrouvent dans leurs filtres','team']].map(function(o,i){return '<button class="cl-opt" data-manual data-vis="'+o[0]+'" aria-pressed="'+(i===0)+'">'+sq('acc',o[3])+'<div class="grow"><b class="s">'+o[1]+'</b><div class="xs mut">'+o[2]+'</div></div></button>'}).join('')+'</div></div></div>'},
   foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>'+ICON('layers','sm')+'Enregistrer la vue</button>'});
  on(sh,'[data-col]',function(b){var k=b.getAttribute('data-col');hide[k]=!hide[k];b.setAttribute('aria-checked',!hide[k])});
  on(sh,'[data-vis]',function(b){shared=b.getAttribute('data-vis')==='team';$$('[data-vis]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  $('[data-x2]',sh).onclick=sh.close;
  $('[data-ok]',sh).onclick=function(){var name=($('[data-vn]',sh).value||'').trim()||segName(AS.seg),v={id:'v'+Date.now(),name:name,seg:AS.seg,q:q,sort:AS.sort,dir:AS.dir,hide:hide,shared:shared,by:'Claire Dumont'},all=views().slice();all.push(v);P.prefs.set('club:views',all.slice(-6));AS.vw=v.id;AS.hide=Object.assign({},hide);sh.close();after();
    P.toast('Vue « '+E(name)+' » enregistrée'+(shared?', partagée avec l’équipe':', visible par vous seule'),{icon:'layers',undo:function(){P.prefs.set('club:views',views().filter(function(x){return x.id!==v.id}));AS.vw=null;after()}})}}

/* ---------- Campagne de réinscription 2027-2028 ---------- */
var RCT=[['ann','Forfaits annuels','Formules à l’année et baby poney',function(m){return /f1|f2|f4/.test(m.forfait)}],['fc','Forfaits, cartes et demi-pensions','Toutes les formules de cours',function(m){return m.forfait!=='f5'}],['all','Tous les adhérents','Propriétaires compris',function(){return true}]];
function rcList(k){var t=RCT.filter(function(x){return x[0]===k})[0]||RCT[0];return D.members.filter(t[3])}
function rcFams(l){var f={};l.forEach(function(m){f[m.fam]=1});return Object.keys(f).length}
function rcState(m){var r=R(m.id,'rc',100);return r<12?'ok':r<14?'parti':(AS.rcRel&&r<26)?'ok':'attente'}
function sheetCampaign(after){var tgt='ann',keep=true,up=3,feeA=45,feeJ=35,j7=true,j21=true,step=1;
  var sh=P.sheet({title:'Campagne de réinscription 2027-2028',icon:'repeat',wide:true,body:function(b){draw()},foot:'<span data-foot style="display:contents"></span>'});
  function draw(){var b=$('.sb',sh),ft=$('[data-foot]',sh),L=rcList(tgt),nf=rcFams(L),nj=L.filter(function(m){return m.age<18}).length,fees=nj*feeJ+(L.length-nj)*feeA,ex=L.filter(function(m){return m.minor&&m.forfait==='f1'})[0]||L[0]||D.members[0];
    /* aucun adhérent : rien à reconduire (avant : exception sur ex.id) */
    if(!ex){b.innerHTML=U.empty('members','Aucun adhérent à réinscrire','Ajoutez ou importez vos adhérents, la campagne de réinscription se prépare ensuite ici.');if(ft)ft.innerHTML='';return}
    var x=X(ex),f=D.find('forfaits',ex.forfait)||{name:'Forfait annuel',price:780};
    var bar='<div class="cla-steps">'+['Cible et tarifs','Message','Envoi'].map(function(s,i){return '<span class="'+(i+1<step?'done':i+1===step?'on':'')+'"><i>'+(i+1<step?ICON('check','sm'):i+1)+'</i>'+s+'</span>'}).join('')+'</div>';
    if(step===1){b.innerHTML=bar+'<div class="stack" style="--g:14px"><div><div class="cl-sub">Cible</div><div class="stack" style="--g:8px">'+RCT.map(function(t){var l=rcList(t[0]);return '<button class="cl-opt" data-manual data-tg="'+t[0]+'" aria-pressed="'+(t[0]===tgt)+'">'+sq('acc',t[0]==='all'?'members':t[0]==='fc'?'ticket':'repeat')+'<div class="grow"><b class="s">'+t[1]+'</b><div class="xs mut">'+t[2]+'</div></div><span class="s num"><b>'+l.length+'</b> <span class="mut">cavaliers</span></span></button>'}).join('')+'</div></div>'+
       '<div><div class="cl-sub">Forfait</div><div class="card flat list"><div class="li"><div class="grow"><div class="t">Reconduire le forfait actuel de chacun</div><div class="s">Même formule et même créneau, place garantie jusqu’au 15 décembre</div></div><button class="tog" data-manual data-keep role="switch" aria-checked="'+keep+'" aria-label="Reconduire le forfait"></button></div><div class="li"><div class="grow"><div class="t">Évolution des tarifs</div><div class="s">Appliquée aux forfaits 2027-2028</div></div><select class="in" data-up style="width:auto">'+[0,2,3,5].map(function(v){return '<option value="'+v+'"'+(v===up?' selected':'')+'>'+(v?'+'+v+' %':'Inchangés')+'</option>'}).join('')+'</select></div></div></div>'+
       '<div><div class="cl-sub">Cotisation annuelle au club</div><div class="g2" style="--g:10px"><div class="field"><span>Adultes</span><input class="in num" data-fa value="'+feeA+'" inputmode="numeric"></div><div class="field"><span>Moins de 18 ans</span><input class="in num" data-fj value="'+feeJ+'" inputmode="numeric"></div></div></div>'+
       '<div><div class="cl-sub">Relances automatiques</div><div class="card flat list"><div class="li"><div class="grow"><div class="t">À J+7, par e-mail</div><div class="s">Le mardi 24 novembre, aux familles sans réponse</div></div><button class="chk" data-manual data-j="7" role="checkbox" aria-checked="'+j7+'" title="Relance à J+7"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></div><div class="li"><div class="grow"><div class="t">À J+21, par e-mail</div><div class="s">Le mardi 8 décembre, puis la place est proposée à la liste d’attente</div></div><button class="chk" data-manual data-j="21" role="checkbox" aria-checked="'+j21+'" title="Relance à J+21"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></div></div></div></div>';
      ft.innerHTML='<span class="s mut grow" style="align-self:center">'+pl(nf,'famille')+' · '+F.eur(fees)+' de cotisations attendues</span><button class="btn pri" data-nx>Voir le message'+ICON('right','sm')+'</button>'}
    else if(step===2){var pr=Math.round(f.price*(1+up/100)),fee=ex.age<18?feeJ:feeA;
      b.innerHTML=bar+'<div class="clp-cols b" style="--g:14px"><div class="card flat" style="padding:16px"><div class="xs mut" style="margin-bottom:8px">Exemple : '+famName(ex)+'</div><div class="clf-msg" style="max-width:none;white-space:pre-line">Bonjour '+E(x.pay.name.split(' ')[0])+',\n\nLa saison 2027-2028 se prépare aux Tilleuls. '+(keep?'Nous gardons la place de '+ex.first+' : '+fShort(ex)+', '+x.les.day.toLowerCase()+' '+hhm(x.les.start)+', au tarif de '+F.eur(pr)+(up?' (+'+up+' %)':'')+'.':'Choisissez la formule de '+ex.first+' pour la saison prochaine.')+'\n\nCotisation annuelle au club : '+F.eur(fee)+'.\n\nConfirmez en deux gestes avant le 15 décembre, depuis votre espace : paiement en 1, 3 ou 10 fois.\n\nÀ bientôt,\nClaire</div></div>'+
       '<div class="stack" style="--g:12px"><div class="card flat" style="padding:4px 14px">'+fact('Familles',nf)+fact('Cavaliers',L.length)+fact('Forfaits',keep?'reconduits'+(up?', +'+up+' %':''):'à choisir par la famille')+fact('Cotisations attendues',F.eur(fees))+fact('Relances',[j7?'J+7':null,j21?'J+21':null].filter(Boolean).join(' et ')||'aucune')+'</div><div class="note">'+ICON('family','sm')+'<span>Pour les mineurs, le message part chez le payeur du compte famille, jamais chez l’enfant.</span></div></div></div>';
      ft.innerHTML='<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-go3>'+ICON('send','sm')+'Envoyer à '+pl(nf,'famille')+'</button>'}
    else{var ST=[['Formules et tarifs 2027-2028 préparés',pl(L.length,'forfait')+(keep?' reconduit'+(L.length>1?'s':''):' à choisir')],['Messages envoyés',pl(nf,'famille')+' par e-mail'],['Relances programmées',[j7?'mardi 24 novembre':null,j21?'mardi 8 décembre':null].filter(Boolean).join(' et ')||'aucune relance']];
      b.innerHTML=bar+'<div class="card flat" style="padding:6px 16px">'+ST.map(function(s,i){return '<div class="cl-step wait" data-s="'+i+'"><span class="ic">'+ICON('dot')+'</span><div><b class="s">'+s[0]+'</b><div class="xs mut">'+s[1]+'</div></div></div>'}).join('')+'</div><div data-res></div>';ft.innerHTML='';
      var i=0;(function next(){var el=$('[data-s="'+i+'"]',b);if(i>0){var pv=$('[data-s="'+(i-1)+'"]',b);pv.className='cl-step done';$('.ic',pv).innerHTML=ICON('checkc')}
        if(!el){var ok=L.filter(function(m){return rcState(m)==='ok'}),gone=L.filter(function(m){return rcState(m)==='parti'});AS.rc={tgt:tgt,n:L.length,fams:nf,fee:feeA,feeJ:feeJ,up:up,keep:keep,j7:j7,j21:j21};
          $('[data-res]',b).innerHTML='<div class="note ok pop" style="margin-top:14px">'+ICON('checkc','sm')+'<span><b>Campagne envoyée.</b> '+pl(ok.length,'cavalier a','cavaliers ont')+' déjà confirmé dans l’heure, '+pl(gone.length,'famille a','familles ont')+' prévenu d’un départ.</span></div>';ft.innerHTML='<button class="btn pri" data-end>Voir le suivi</button>';return}
        el.className='cl-step';$('.ic',el).innerHTML='<span class="cl-spin"></span>';i++;setTimeout(next,P.RM?60:800)})()}
    P.animate(b)}
  on(sh,'[data-tg]',function(b){tgt=b.getAttribute('data-tg');draw()});
  on(sh,'[data-keep]',function(b){keep=!keep;b.setAttribute('aria-checked',keep)});
  on(sh,'[data-j]',function(b){if(b.getAttribute('data-j')==='7')j7=!j7;else j21=!j21;b.setAttribute('aria-checked',b.getAttribute('data-j')==='7'?j7:j21)});
  sh.addEventListener('change',function(e){var t=e.target;if(t.matches('[data-up]'))up=+t.value;else if(t.matches('[data-fa]'))feeA=Math.max(0,parseInt(t.value,10)||0);else if(t.matches('[data-fj]'))feeJ=Math.max(0,parseInt(t.value,10)||0);if(step===1)draw()});
  on(sh,'[data-nx]',function(){step=2;draw()});on(sh,'[data-bk]',function(){step=1;draw()});on(sh,'[data-go3]',function(){step=3;draw()});
  on(sh,'[data-end]',function(){sh.close();after();P.toast('Campagne de réinscription 2027-2028 lancée',{icon:'repeat'})});return sh}
function campCard(){var c=AS.rc;
  if(!c){var L=rcList('ann');return '<div class="card" style="display:flex;flex-direction:column"><div class="ch"><div><h3>Réinscriptions 2027-2028</h3><div class="xs mut">Forfait reconduit, cotisation et relances en une campagne</div></div>'+U.chip('À préparer','line')+'</div><div class="cb"><div class="hrow" style="--g:14px;align-items:flex-start">'+sq('acc','repeat')+'<div class="grow"><b class="s">'+L.length+' cavaliers à forfait annuel, dans '+pl(rcFams(L),'famille')+'</b><div class="xs mut" style="margin-top:2px">Chacun reçoit son forfait reconduit et la cotisation annuelle, puis confirme depuis son espace.</div></div></div><div class="cla-rc3" style="margin-top:16px">'+[['Cavaliers',L.length],['Familles',rcFams(L)],['Cotisations',F.eur(sum(L,function(m){return m.age<18?35:45}))]].map(function(z){return '<div><span class="xs mut">'+z[0]+'</span><b class="num">'+z[1]+'</b></div>'}).join('')+'</div></div><div class="cf" style="margin-top:auto"><span class="xs mut grow">Relances à J+7 et J+21</span><button class="btn sm pri" data-a="camp">'+ICON('repeat','sm')+'Préparer la campagne</button></div></div>'}
  var L=rcList(c.tgt),n={ok:0,attente:0,parti:0};L.forEach(function(m){n[rcState(m)]++});var seg=[['Réinscrits',n.ok,'var(--ok)'],['À relancer',n.attente,'var(--acc)'],['Partis',n.parti,'var(--bad)']];
  return '<div class="card" style="display:flex;flex-direction:column"><div class="ch"><div><h3>Réinscriptions 2027-2028</h3><div class="xs mut">Envoyée aujourd’hui à '+pl(c.fams,'famille')+' · cotisation '+F.eur(c.fee)+', '+F.eur(c.feeJ)+' pour les moins de 18 ans</div></div>'+U.chip('En cours','acc',true)+'</div><div class="cb stack" style="--g:12px"><div class="cla-rc3">'+seg.map(function(s){return '<div><span class="xs mut">'+s[0]+'</span><b class="num" style="color:'+s[2]+'">'+s[1]+'</b></div>'}).join('')+'</div>'+
   '<div class="cla-rcb">'+seg.map(function(s){return '<i style="--c:'+s[2]+';flex:'+(s[1]||.001)+' 0 0"></i>'}).join('')+'</div><div class="xs mut">'+(c.j7?'Relance par e-mail le mardi 24 novembre'+(c.j21?', puis le 8 décembre.':'.'):c.j21?'Relance par e-mail le mardi 8 décembre.':'Aucune relance programmée.')+'</div></div>'+
   '<div class="cf" style="margin-top:auto"><button class="btn ghost sm" data-a="campsee">Voir le suivi</button><span class="grow"></span>'+(n.attente?'<button class="btn sm pri" data-a="camprel">'+ICON('send','sm')+'Relancer les '+n.attente+'</button>':U.chip('Tout le monde a répondu','ok',true))+'</div></div>'}
function sheetCampSuivi(){var c=AS.rc,L=rcList(c.tgt),f='attente',LAB={ok:['Réinscrit','ok'],attente:['À relancer','acc'],parti:['Parti','bad']};
  var sh=P.sheet({title:'Suivi des réinscriptions',icon:'repeat',body:function(b){draw(b)}});
  function draw(b){b=b||$('.sb',sh);var l=L.filter(function(m){return rcState(m)===f}),cnt={ok:0,attente:0,parti:0};L.forEach(function(m){cnt[rcState(m)]++});
    b.innerHTML=U.seg([['attente','À relancer · '+cnt.attente],['ok','Réinscrits · '+cnt.ok],['parti','Partis · '+cnt.parti]],f,'data-rf')+'<div class="card flat list" style="margin-top:12px">'+(l.length?l.slice(0,30).map(function(m){var x=X(m);return '<div class="li click" data-go="adherent" data-id="'+m.id+'">'+U.av(m,'sm')+'<div class="grow"><div class="t">'+nm(m)+'</div><div class="s">'+fShort(m)+' · payeur : '+x.pay.name+'</div></div><div class="r">'+U.chip(LAB[f][0],LAB[f][1],true)+'</div></div>'}).join(''):'<div class="li"><div class="grow s mut">Personne dans cette catégorie.</div></div>')+'</div>'+(l.length>30?'<p class="xs mut" style="margin-top:8px">Et '+(l.length-30)+' autres.</p>':'');
    $$('[data-rf]',b).forEach(function(x){x.onclick=function(){f=x.getAttribute('data-rf');draw()}})}
  return sh}

/* ---------- Cavaliers de passage : fiche courte, décharge, licence vacances, paiement à la séance ---------- */
D.walkins=D.walkins||[
 {id:'wk1',first:'Chloé',last:'Vasseur',age:12,c:'c5',level:'Galop 3',what:'Balade d’une heure',price:35,lic:true,method:'Carte',at:'9\u00a0h\u00a005'},
 {id:'wk2',first:'Antoine',last:'Lemaire',age:41,c:'c4',level:'Débutant',what:'Séance découverte',price:32,lic:true,method:'Espèces',at:'8\u00a0h\u00a050'}];
var WACT=[['Séance découverte',32],['Balade d’une heure',35],['Baptême poney',12],['Cours particulier',45]],LICV=10;
function walkRows(){return D.walkins.map(function(w){return '<div class="cla-in" data-wk="'+w.id+'">'+ini(w.first,w.last,w.c)+'<div style="min-width:0"><div class="b s ellip">'+w.first+' '+w.last+' <span class="mut" style="font-weight:500">· '+ANS(w)+'</span></div><div class="xs mut ellip">'+w.what+' · '+w.level+' · arrivé'+(MALE.test(w.first)?'':'e')+' à '+w.at+'</div></div><span class="hrow" style="--g:4px">'+U.chip('Décharge','ok',true)+'</span></div>'}).join('')}
function walkCard(){return '<div class="card" style="display:flex;flex-direction:column"><div class="ch"><div><h3>Cavaliers de passage</h3><div class="xs mut">Aujourd’hui, décharge et paiement sur place</div></div><span class="chip" style="flex:none">'+D.walkins.length+'</span></div><div style="padding:6px 0">'+walkRows()+'</div><div class="cf" style="margin-top:auto;justify-content:flex-end"><button class="btn sm pri" data-a="walk">'+ICON('plus','sm')+'Ajouter un cavalier de passage</button></div></div>'}
function sheetWalkin(after){var w={first:'',last:'',age:'',level:'Débutant',act:0,lic:true,method:'Carte',signed:false,phone:''},step=1;
  var sh=P.sheet({title:'Cavalier de passage',icon:'user',body:function(){draw()},foot:'<span data-foot style="display:contents"></span>'});
  function tot(){return WACT[w.act][1]+(w.lic?LICV:0)}
  function draw(){var b=$('.sb',sh),ft=$('[data-foot]',sh),bar='<div class="cla-steps">'+['Fiche','Décharge','Licence','Paiement'].map(function(s,i){return '<span class="'+(i+1<step?'done':i+1===step?'on':'')+'"><i>'+(i+1<step?ICON('check','sm'):i+1)+'</i>'+s+'</span>'}).join('')+'</div>';
    if(step===1){b.innerHTML=bar+'<div class="stack" style="--g:12px"><div class="g2" style="--g:10px"><div class="field"><span>Prénom</span><input class="in" data-w="first" value="'+E(w.first)+'" placeholder="Prénom"></div><div class="field"><span>Nom</span><input class="in" data-w="last" value="'+E(w.last)+'" placeholder="Nom"></div></div>'+
       '<div class="g2" style="--g:10px"><div class="field"><span>Âge</span><input class="in num" data-w="age" value="'+E(w.age)+'" inputmode="numeric" placeholder="Ans"></div><div class="field"><span>Niveau</span><select class="in" data-w="level">'+['Débutant','Galop 1 ou 2','Galop 3','Galop 4 et plus'].map(function(l){return '<option'+(l===w.level?' selected':'')+'>'+l+'</option>'}).join('')+'</select></div></div>'+
       '<div class="field"><span>Téléphone, ou celui du parent</span><input class="in" data-w="phone" value="'+E(w.phone)+'" placeholder="06 00 00 00 00" inputmode="tel"></div>'+
       '<div class="field"><span>Activité</span><div class="stack" style="--g:8px">'+WACT.map(function(a,i){return '<button class="cl-opt" data-manual data-act="'+i+'" aria-pressed="'+(i===w.act)+'"><div class="grow"><b class="s">'+a[0]+'</b></div><b class="num s">'+F.eur(a[1])+'</b></button>'}).join('')+'</div></div></div>';
      ft.innerHTML='<button class="btn pri" data-nx>Continuer'+ICON('right','sm')+'</button>'}
    else if(step===2){var minor=(+w.age||18)<18;b.innerHTML=bar+'<div class="clc-paper" style="padding:16px 18px"><h4>Décharge de responsabilité</h4><p>Je soussigné'+(minor?', responsable légal de '+E(w.first):'')+', '+(minor?'':E(w.first+' '+w.last)+', ')+'déclare avoir pris connaissance des risques liés à la pratique de l’équitation et m’engage à respecter les consignes de sécurité du club. Le port du casque est obligatoire. Je certifie ne connaître aucune contre-indication à la pratique.</p></div><div class="card flat" style="padding:16px;margin-top:14px"><b class="s">Signature sur la tablette</b><div class="xs mut" style="margin:2px 0 12px">Tendez la tablette à '+(minor?'son parent':E(w.first||'la personne'))+'.</div><div data-pad></div></div>';
      sigPad($('[data-pad]',b),{saved:false,hint:'Signez ici',done:function(){w.signed=true;var n=$('[data-nx]',sh);if(n)n.disabled=false;P.toast('Décharge signée et horodatée',{icon:'sign'})}});
      ft.innerHTML='<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-nx'+(w.signed?'':' disabled')+'>Continuer'+ICON('right','sm')+'</button>'}
    else if(step===3){b.innerHTML=bar+'<div class="stack" style="--g:12px"><div class="card flat list"><div class="li">'+sq('acc','shield','sm')+'<div class="grow"><div class="t">Licence vacances FFE</div><div class="s">Valable 30 jours, assurance en responsabilité civile comprise. À saisir sur FFE Club SIF avec le prochain lot.</div></div><b class="num s">'+F.eur(LICV)+'</b><button class="tog" data-manual data-lic role="switch" aria-checked="'+w.lic+'" aria-label="Prendre la licence vacances"></button></div></div>'+
       (w.lic?'':'<div class="note warn">'+ICON('alert','sm')+'<span>Sans licence, le cavalier doit présenter une licence FFE 2027 en cours de validité.</span></div>')+'</div>';
      ft.innerHTML='<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-nx>Continuer'+ICON('right','sm')+'</button>'}
    else{b.innerHTML=bar+'<div class="card flat" style="padding:4px 14px">'+fact(WACT[w.act][0],F.eur(WACT[w.act][1]))+(w.lic?fact('Licence vacances FFE',F.eur(LICV)):'')+fact('<span style="color:var(--ink);font-weight:600">Total à la séance</span>','<span class="l num">'+F.eur(tot())+'</span>')+'</div><div class="cl-sub">Moyen de paiement</div><div class="stack" style="--g:8px">'+[['Carte','Terminal de l’accueil','card'],['Espèces','Inscrit au journal de caisse','wallet'],['Chèques-vacances','ANCV papier ou Connect','ticket']].map(function(o){return '<button class="cl-opt" data-manual data-pm="'+o[0]+'" aria-pressed="'+(o[0]===w.method)+'">'+sq('acc',o[2])+'<div class="grow"><b class="s">'+o[0]+'</b><div class="xs mut">'+o[1]+'</div></div></button>'}).join('')+'</div>';
      ft.innerHTML='<button class="btn" data-bk>'+ICON('back','sm')+'Retour</button><button class="btn pri" data-pay>'+ICON('card','sm')+'Encaisser '+F.eur(tot())+'</button>'}
    P.animate(b)}
  sh.addEventListener('input',function(e){var k=e.target.getAttribute('data-w');if(k)w[k]=e.target.value});
  on(sh,'[data-act]',function(b){w.act=+b.getAttribute('data-act');$$('[data-act]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  on(sh,'[data-lic]',function(){w.lic=!w.lic;draw()});
  on(sh,'[data-pm]',function(b){w.method=b.getAttribute('data-pm');$$('[data-pm]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  on(sh,'[data-bk]',function(){step--;draw()});
  on(sh,'[data-nx]',function(b){if(b.disabled)return;if(step===1&&!w.first.trim()){var i=$('[data-w="first"]',sh);i.focus();P.toast('Indiquez au moins le prénom',{icon:'info'});return}step++;draw()});
  on(sh,'[data-pay]',function(b){b.disabled=true;b.innerHTML='<span class="cl-spin"></span>';setTimeout(function(){var first=w.first.trim(),last=w.last.trim()||'',nw={id:'wk'+Date.now(),first:first,last:last,age:+w.age||18,c:'c'+(1+D.walkins.length%7),level:w.level,what:WACT[w.act][0],price:WACT[w.act][1],lic:w.lic,method:w.method,at:'9 h 41'};D.walkins.unshift(nw);sh.close();after();
    P.toast(E(first)+' est enregistré'+(MALE.test(first)?'':'e')+' : décharge signée, '+F.eur(tot())+' encaissés'+(w.lic?', licence vacances prise':''),{icon:'checkc',undo:function(){D.walkins=D.walkins.filter(function(x){return x!==nw});after()}})},P.RM?60:900)});
  return sh}
function sheetWalkDetail(w){var sh=P.sheet({title:w.first+' '+w.last,icon:'user',body:'<div class="hrow" style="--g:14px;margin-bottom:14px">'+ini(w.first,w.last,w.c,'lg')+'<div><b class="l">'+w.first+' '+w.last+'</b><div class="s mut">'+ANS(w)+' · '+w.level+'</div></div></div><div class="card flat" style="padding:4px 14px">'+fact('Activité',w.what)+fact('Arrivée','Aujourd’hui à '+w.at)+fact('Décharge','Signée sur la tablette')+fact('Licence',w.lic?'Licence vacances FFE, 30 jours':'Licence FFE 2027 présentée')+fact('Règlement',F.eur(w.price+(w.lic?LICV:0))+' · '+w.method)+'</div><div class="note" style="margin-top:14px">'+ICON('bulb','sm')+'<span>Un cavalier de passage sur trois revient dans le mois. Proposez-lui l’adhésion pendant qu’il est au club.</span></div>',
   foot:'<button class="btn" data-dl>'+ICON('download','sm')+'Décharge en PDF</button><button class="btn pri" data-ad>Proposer l’adhésion</button>'});
  $('[data-dl]',sh).onclick=function(){P.download('decharge-'+fname(w.first+' '+w.last)+'.pdf',{title:'Décharge de responsabilité',sub:D.club.name,org:D.club.name,blocks:[{kv:[['Cavalier',w.first+' '+w.last],['Âge',w.age+' ans'],['Date',P.fmt.dateY(D.today)]]},{p:'Je reconnais avoir été informé des risques liés à la pratique de l’équitation et m’engage à respecter les consignes de sécurité de l’encadrement. Le port de la bombe est obligatoire.'},{kv:[['Signature','']]}]},null,{msg:'Décharge de '+w.first+' téléchargée'})};$('[data-ad]',sh).onclick=function(){sh.close();P.toast('Lien d’inscription envoyé à '+w.first+' par SMS, la séance du jour est déduite',{icon:'send'})}}

function bulk(act,ids){if(act==='msg')sheetMessage(ids);else if(act==='inv')sheetInvoice(ids);else if(act==='enr')sheetEnroll(ids);else if(act==='lic')sheetLicences(ids);else if(act==='exp')sheetExport(ids.length,ids)}

function sheetAssid(){var L=D.members.filter(function(m){return m.forfait!=='f5'}).sort(function(a,b){return X(a).rate-X(b).rate||X(b).last-X(a).last}).slice(0,8);
  var sh=P.sheet({title:'Cavaliers à surveiller',icon:'pulse',body:'<p class="s mut" style="margin-bottom:14px">Les cavaliers les moins présents sur les 12 dernières semaines. Un message bienveillant suffit souvent à éviter un départ en fin de saison.</p><div class="stack" style="--g:8px">'+L.map(function(m){var x=X(m);return '<button class="cl-opt" data-manual data-am="'+m.id+'">'+U.av(m)+'<div class="grow" style="min-width:0"><b class="s ellip" style="display:block">'+nm(m)+'</b><span class="xs mut">'+(m.galop?'Galop '+m.galop:'Débutant')+' · '+x.abs+' absences · '+(x.last===0?'venu'+fe(m)+' aujourd’hui':x.last===1?'venu'+fe(m)+' hier':'dernière venue il y a '+x.last+' j')+'</span></div><span class="chip '+(x.rate<70?'bad':x.rate<85?'warn':'ok')+'">'+x.rate+' %</span></button>'}).join('')+'</div>',
   foot:'<button class="btn pri block" data-x="msg">'+ICON('chat','sm')+'Écrire à ces '+L.length+' cavaliers</button>'});
  on(sh,'[data-am]',function(b){sh.close();P.go('adherent',{id:b.getAttribute('data-am')})});
  on(sh,'[data-x="msg"]',function(){sh.close();sheetMessage(L.map(function(m){return m.id}),'Bonjour {prénom},\n\nOn ne vous a pas beaucoup vu ces dernières semaines, tout va bien ? Votre place vous attend, et nous pouvons déplacer votre créneau si l’horaire ne convient plus.\n\nÀ bientôt aux Tilleuls,\nClaire')})}
/* tuile de synthèse générique (bento Paddock) */
function hk(o){var tag=o.attr?'button':'div';return '<'+tag+' class="card cla-hk'+(o.dom?' d-'+o.dom:'')+(o.tint?' tint':'')+'"'+(o.attr||'')+'>'+(o.illu&&window.ILLU?ILLU[o.illu]({size:o.mob?64:84,cls:'cla-hk-illu'}):'')+'<span class="cla-hk-lab"><span class="ico sm">'+ICON(o.icon,'sm')+'</span>'+o.lab+'</span><span class="big num">'+o.val+'</span><span class="cla-hk-s">'+o.sub+(o.attr?ICON('right','sm'):'')+'</span></'+tag+'>'}
function hks(tiles,mob){return '<div class="cla-hks k4'+(mob?' mob':'')+'">'+tiles.join('')+'</div>'}
/* ---------- En-tête de synthèse des adhérents (bento) ---------- */
function adhHero(M,nFam,pend,nLic,mob){
  /* données importées : les payeurs et responsables qui ne montent pas ne sont pas des cavaliers */
  M=M.filter(function(m){return !Array.isArray(m.roles)||!m.roles.length||m.roles.indexOf('cavalier')>=0});if(!M.length)M=D.members;
  var mins=M.filter(function(m){return m.minor}).length,G=[0,0,0,0,0,0,0,0];M.forEach(function(m){G[Math.min(7,m.galop||0)]++});var gm=Math.max.apply(null,G);
  var rate=Math.round(sum(M,function(m){return X(m).rate})/M.length),lt=D.invoices.filter(function(i){return i.status==='en retard'&&D.member(i.member)}),lf={};lt.forEach(function(i){lf[D.member(i.member).fam]=1});
  var hero='<div class="card tint d-cavaliers cla-hk cla-hk-main"><div class="cla-hk-l"><span class="cla-hk-lab">'+ICON('members','sm')+'Cavaliers inscrits</span><span class="big num"><span data-count="'+M.length+'">'+M.length+'</span></span><span class="cla-hk-s">dans '+nFam+' familles · '+mins+' mineurs</span></div>'+
    '<div class="cla-gh" aria-label="Répartition par galop">'+G.map(function(n,i){return '<button data-manual data-gq="'+i+'" title="'+(i?'Galop '+i+(i===7?' et plus':''):'Débutants')+' : '+n+'" style="--h:'+Math.max(6,Math.round(n/gm*100))+'%;--i:'+i+'"><i></i><b class="num">'+n+'</b><span>'+(i?'G'+i:'Déb.')+'</span></button>'}).join('')+'</div>'+(window.ILLU?ILLU.bombe({size:mob?64:92,cls:'cla-hk-illu'}):'')+'</div>';
  var t=function(dom,icon,lab,val,sub,a,extra){return '<button class="card cla-hk '+(dom?'d-'+dom:'')+'" data-a="'+a+'"><span class="cla-hk-lab"><span class="ico sm">'+ICON(icon,'sm')+'</span>'+lab+'</span><span class="big num">'+val+'</span><span class="cla-hk-s">'+sub+ICON('right','sm')+'</span>'+(extra||'')+'</button>'};
  var sig=t('cavaliers','onboarding','Inscriptions en ligne','<span data-count="'+pend.length+'">'+pend.length+'</span>',pend.length?'à valider':'tout est traité','signups');
  var lic=t('cavaliers','shield','Licences FFE 2027','<span data-count="'+(M.length-nLic)+'">'+(M.length-nLic)+'</span><small>/'+M.length+'</small>',nLic?nLic+' à renouveler':'toutes à jour','lic');
  var ass=t('cavaliers','pulse','Assiduité moyenne','<span data-count="'+rate+'">'+rate+'</span><small>%</small>','sur les 12 dernières semaines','assid','<span class="cla-hk-bar">'+U.bar(rate,'var(--d)')+'</span>');
  var rep=!P.feat||P.feat('reprises');
  var due=t('argent','euro','Impayés',F.eur(lateSum(lt)),lt.length?pl(lt.length,'facture')+' · '+pl(Object.keys(lf).length,'famille'):'aucun retard','due');
  return '<div class="cla-hks'+(mob?' mob':'')+'">'+hero+(mob?(rep?sig:'')+lic+due:(rep?ass:lic)+due)+'</div>'}
function lateSum(l){return sum(l,function(i){return i.id===LI.id?LI.left:(i.live&&i.left!=null?i.left:i.amount)})}

P.mod({id:'adherents',role:'gerant',group:'Club',title:'Adhérents',icon:'members',n:20,short:'Adhérents',
 badge:function(){if(P.feat&&!P.feat('reprises'))return null;var n=pending().length;return n?{v:n}:null},
 render:function(el,ctx){
  var M=D.members,nLic=M.filter(function(m){return !licOK(m)}).length,nH=M.filter(function(m){return !m.cert}).length,mins=M.filter(function(m){return m.minor}),nPar=mins.filter(function(m){return X(m).parental}).length,nImg=M.filter(function(m){return m.photo}).length;
  var fams={};M.forEach(function(m){fams[m.fam]=1});var pend=pending();
  var h=U.ph('Adhérents',M.length+' adhérents dans '+Object.keys(fams).length+' familles'+(P.feat&&!P.feat('reprises')?'':' · '+(pend.length?pl(pend.length,'inscription en ligne','inscriptions en ligne')+' à valider':'aucune inscription en attente')),
   '<button class="btn hide-s" data-a="export">'+ICON('download','sm')+'Exporter</button><button class="btn" data-a="lic">'+ICON('shield','sm')+'Licences FFE</button><button class="btn pri" data-a="new">'+ICON('plus','sm')+'<span class="cla-lg">Ajouter un adhérent</span><span class="cla-sm">Ajouter</span></button>');
  h+='<div class="stack rise" style="--g:14px">';
  h+=adhHero(M,Object.keys(fams).length,pend,nLic,ctx.mobile);
  if(!ctx.mobile){h+='<div class="cl-top"><div class="card"><div class="ch"><h3>Inscriptions en ligne à valider</h3>'+(pend.length?'<span class="chip acc">'+pend.length+'</span>':U.chip('Tout est traité','ok',true))+'</div><div style="padding:8px 0 0">'+signupRows()+'</div>'+
     (P.real()?'<div class="cf"><span class="xs mut grow">Formulaire public d’inscription '+P.soon('Bientôt')+' · aujourd’hui : ajoutez l’adhérent, il reçoit son invitation et complète sa fiche</span></div></div>':'<div class="cf"><span class="xs mut grow ellip">Formulaire public : tilleuls.stablapp.fr/inscription</span><button class="btn ghost sm" data-a="link">'+ICON('copy','sm')+'Copier le lien</button></div></div>')+
    '<div class="card" style="display:flex;flex-direction:column"><div class="ch"><h3>Licences FFE et dossiers</h3><span class="chip line">'+ICON('doc','sm')+'Prêt pour FFE Club SIF</span></div><div class="cb stack" style="--g:14px"><div class="cla-lic">'+U.ring(Math.round((M.length-nLic)/M.length*100),(M.length-nLic)+'','var(--acc)',64)+'<div class="grow"><b>'+(M.length-nLic)+' licences 2027 sur '+M.length+'</b><div class="s mut">'+(nLic?nLic+' à renouveler avant le 31 décembre':'Toutes les licences sont à jour')+'</div></div><button class="btn sm '+(nLic?'pri':'')+'" data-a="lic"'+(nLic?'':' disabled')+'>Préparer le lot</button></div>'+
     '<div>'+[['Certificat ou questionnaire de santé',M.length-nH,M.length,'cert'],['Autorisation parentale',nPar,mins.length,'min'],['Droit à l’image accordé',nImg,M.length,'all']].map(function(d){return '<div class="cla-doc" data-seg="'+d[3]+'"><b style="font-weight:500">'+d[0]+'</b>'+U.bar(d[1]/d[2]*100,d[1]===d[2]?'var(--ok)':'')+'<span class="num xs mut" style="min-width:52px;text-align:right">'+d[1]+' / '+d[2]+'</span></div>'}).join('')+'</div></div><div class="cf" style="margin-top:auto"><span class="xs mut grow">'+(nH+mins.length-nPar)+' pièces manquent, la relance part chez le payeur</span><button class="btn ghost sm" data-a="askall">'+ICON('send','sm')+'Relancer les dossiers</button></div></div></div>'}
  h+='<div class="cl-top cla-x">'+campCard()+walkCard()+'</div>';
  h+='<div class="card cla-box"><div class="cla-tool"><div class="search">'+ICON('search','sm')+'<input class="in" id="cla-q" placeholder="Nom, téléphone, galop, payeur, numéro de licence…" value="'+E(AS.q)+'" autocomplete="off"></div>'+
     '<div class="hide-s">'+U.seg([['table',ICON('list','sm')+'Tableau'],['cards',ICON('grid','sm')+'Cartes'],['fam',ICON('family','sm')+'Familles']],AS.view,'data-view')+'</div>'+
     '<button class="btn only-s" data-a="bulkall" style="height:44px">'+ICON('bolt','sm')+'Agir</button></div>'+
    '<div class="cla-segs scroll-x" id="cla-segs"></div><div id="cla-pins"></div><div id="cla-list"></div><div class="cf" id="cla-foot"></div></div><div id="cla-bulk" class="cl-bulkw"></div></div>';
  el.innerHTML=h;el.classList.add('cl-pg');
  /* Écurie sans reprises : pas d’inscriptions aux reprises, de réinscriptions à forfait ni de cavaliers de passage */
  if(P.feat&&!P.feat('reprises')){Array.prototype.forEach.call(el.querySelectorAll('.cl-top .card'),function(c){var h3=c.querySelector('.ch h3');if(h3&&/Inscriptions en ligne/.test(h3.textContent)){var top=c.parentNode;top.removeChild(c);top.style.gridTemplateColumns='minmax(0,1fr)'}});
    var cx=el.querySelector('.cla-x');if(cx)cx.parentNode.removeChild(cx)}
  var view=function(){return ctx.mobile?(AS.view==='fam'?'fam':'cards'):AS.view};
  function drawSegs(){var saved=P.prefs.get('club:segs',[]),vw=views();
    $('#cla-segs',el).innerHTML=SEGS.filter(function(s){return s[0]!=='own'||P.feat('pensions')}).map(function(s){return '<button class="tag" data-manual data-sg="'+s[0]+'" aria-pressed="'+(AS.seg===s[0]&&!AS.vw)+'">'+s[1]+' <b>'+(s[0]==='due'?sum(M,function(m){return lateInv(m).length}):M.filter(s[2]).length)+'</b></button>'}).join('')+
     saved.map(function(s){return '<button class="tag" data-manual data-sg="'+s.id+'" aria-pressed="'+(AS.seg===s.id&&!AS.vw)+'">'+ICON('star','sm')+E(s.name)+' <b>'+M.filter(segFn(s.id)).length+'</b></button>'}).join('')+
     vw.map(function(v){return '<button class="tag cla-vw" data-manual data-vw="'+v.id+'" aria-pressed="'+(AS.vw===v.id)+'" title="'+(v.shared?'Vue partagée avec l’équipe par '+E(v.by||'Claire Dumont'):'Vue personnelle')+'">'+ICON(v.shared?'team':'layers','sm')+E(v.name)+'</button>'}).join('')+
     (ctx.mobile?'<button class="tag" data-manual data-sg-fam aria-pressed="'+(AS.view==='fam')+'">'+ICON('family','sm')+'Par famille</button>':'')+
     '<button class="tag save" data-manual data-a="saveview">'+ICON('plus','sm')+'Enregistrer cette vue</button>'}
  function drawPins(){var p=pins().map(D.member).filter(Boolean),z=$('#cla-pins',el);if(!z)return;
    z.innerHTML=p.length?'<div class="cla-pins scroll-x"><span class="xs mut hrow" style="--g:6px;flex:none">'+ICON('star','sm')+'Épinglés</span>'+p.map(function(m){return '<button class="cla-pc" data-m="'+m.id+'">'+U.av(m,'sm')+'<span class="ellip">'+nm(m)+'</span>'+(lateInv(m).length?'<i title="Facture en retard"></i>':'')+'</button>'}).join('')+'</div>':''}
  function draw(){var l=aList(),v=view(),sel=AS.sel,box=$('#cla-list',el),foot=$('#cla-foot',el),shown=l.slice(0,AS.limit);
    if(!l.length){box.innerHTML=U.empty('search','Aucun adhérent ne correspond','Modifiez la recherche ou revenez à tous les adhérents.','<button class="btn sm" data-a="reset">Effacer les filtres</button>');foot.style.display='none';drawBulk();return}
    foot.style.display='';
    if(v==='table'){var all=shown.every(function(m){return sel[m.id]}),ar=function(k){return AS.sort===k?ICON(AS.dir>0?'up':'down'):''},sc=function(k){return !AS.hide[k]};
      box.innerHTML='<div class="tw"><table class="tbl"><thead><tr><th>'+'<button class="chk" data-manual data-all role="checkbox" aria-checked="'+all+'" title="Tout sélectionner"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></th><th class="sort" data-sort="name">Adhérent'+ar('name')+'</th>'+(sc('galop')?'<th class="sort" data-sort="galop">Galop'+ar('galop')+'</th>':'')+(sc('forfait')?'<th>Forfait et séances</th>':'')+(sc('lic')?'<th>Licence FFE</th>':'')+(sc('dossier')?'<th>Dossier</th>':'')+(sc('last')?'<th class="sort cla-h1" data-sort="last">Venue'+ar('last')+'</th>':'')+(sc('bal')?'<th class="n sort" data-sort="bal">Solde'+ar('bal')+'</th>':'')+'</tr></thead><tbody>'+
       shown.map(function(m){var x=X(m),low=m.forfait==='f3'&&x.rest<=2;return '<tr class="click'+(m.id===AS.fresh?' cla-fresh':'')+'" data-m="'+m.id+'"><td><button class="chk" data-manual data-sel="'+m.id+'" role="checkbox" aria-checked="'+!!sel[m.id]+'" title="Sélectionner"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></td>'+
        '<td><div class="cla-id">'+U.av(m)+'<div style="min-width:0"><b>'+nm(m)+(m.isNew?' <span class="chip acc cla-nw">Nouveau</span>':'')+'</b><small>'+ANS(m)+''+(x.fam.length>1?' · '+famName(m):'')+'</small></div>'+pinBtn(m.id)+'</div></td>'+
        (sc('galop')?'<td>'+(m.galop?'<span class="chip '+(m.galop>=5?'navy':'')+'">Galop '+m.galop+'</span>':'<span class="chip line">Débutant</span>')+'</td>':'')+
        (sc('forfait')?'<td><div class="cla-rest"><span>'+fShort(m)+' <span class="'+(low?'warnc b':'mut')+'">· '+(m.forfait==='f5'?(x.owned.length?pl(x.owned.length,'cheval','chevaux'):'accès libre'):x.rest+' restantes')+'</span></span>'+(m.forfait==='f5'?'':U.bar(x.rest/x.tot*100,low?'var(--warn)':''))+'</div></td>':'')+
        (sc('lic')?'<td>'+(m.licence==='en cours'?'<span class="chip acc dot">2027</span><small class="cla-lt">En cours</small>':licOK(m)?'<span class="chip ok dot" title="Licence '+x.licType.toLowerCase()+'">2027</span><small class="cla-lt">'+x.licType+'</small>':'<span class="chip warn dot">À renouveler</span>')+'</td>':'')+(sc('dossier')?'<td>'+dot3(m)+'</td>':'')+
        (sc('last')?'<td class="mut cla-h1">'+(x.last==null?'pas encore venu'+fe(m):x.last===0?'aujourd’hui':x.last===1?'hier':'il y a '+x.last+' j')+'</td>':'')+(sc('bal')?'<td class="n '+(m.balance<0?'badc b':m.balance>0?'okc':'mut')+'">'+(m.balance?F.eur(m.balance):F.eur(0))+'</td>':'')+'</tr>'}).join('')+'</tbody></table></div>'}
    else if(v==='cards'){box.innerHTML='<div class="cla-grid">'+shown.map(function(m){var x=X(m);return '<div class="cla-c'+(m.id===AS.fresh?' cla-fresh':'')+'" data-m="'+m.id+'" aria-selected="'+!!sel[m.id]+'">'+U.av(m,'lg')+'<div class="grow"><div class="b ellip">'+nm(m)+'</div><div class="xs mut ellip">'+ANS(m)+' · '+(m.galop?'Galop '+m.galop:'Débutant')+' · '+fShort(m)+'</div><div class="mt2">'+mainChip(m)+'<span class="hide-s">'+dot3(m)+'</span></div></div>'+pinBtn(m.id)+'<button class="chk" data-manual data-sel="'+m.id+'" role="checkbox" aria-checked="'+!!sel[m.id]+'" title="Sélectionner"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button>'+(ctx.mobile?ICON('right','sm'):'')+'</div>'}).join('')+'</div>'}
    else{var g={},ord=[];l.forEach(function(m){if(!g[m.fam]){g[m.fam]=famOf(m);ord.push(m.fam)}});var multi=ord.filter(function(k){return g[k].length>1}),solo=ord.length-multi.length;shown=multi.slice(0,AS.limit);
      box.innerHTML='<div class="cla-grid">'+shown.map(function(k){var f=g[k],x=X(f[0]),bal=sum(f,function(m){return m.balance});return '<div class="cla-fam"><div class="hrow sp"><div style="min-width:0"><b class="ellip" style="display:block">'+famName(f[0])+'</b><span class="xs mut">Payeur : '+x.pay.name+'</span></div><span class="chip '+(bal<0?'bad':'ok')+'">'+(bal<0?F.eur(bal):'À jour')+'</span></div><div>'+f.map(function(m){return '<div class="mem" data-m="'+m.id+'">'+U.av(m,'sm')+'<span class="s b grow ellip">'+m.first+'</span><span class="xs mut">'+ANS(m)+' · '+(m.galop?'Galop '+m.galop:'Débutant')+'</span></div>'}).join('')+'</div><div class="hrow" style="--g:6px"><button class="btn sm grow" data-fmsg="'+k+'">'+ICON('chat','sm')+'Écrire</button><button class="btn sm grow" data-finv="'+k+'">'+ICON('invoice','sm')+'Facture groupée</button></div></div>'}).join('')+'</div>';
      foot.innerHTML='<span class="s mut grow">'+pl(multi.length,'famille')+' de plusieurs cavaliers, '+solo+' adhérents seuls</span>'+(multi.length>AS.limit?'<button class="btn sm" data-a="more">Afficher la suite</button>':'');drawBulk();return}
    foot.innerHTML='<span class="s mut grow"><b class="num" style="color:var(--ink)">'+Math.min(AS.limit,l.length)+'</b> sur '+l.length+' '+(AS.seg==='all'&&!AS.q?'adhérents':'adhérents dans ce segment')+'</span>'+(l.length>AS.limit?'<button class="btn sm" data-a="more">Afficher 25 de plus</button>':'');drawBulk()}
  function drawBulk(){var ids=selIds(),b=$('#cla-bulk',el);b.innerHTML=ids.length?'<div class="cl-bulk"><b>'+pl(ids.length,'sélectionné')+'</b><button data-b="msg">'+ICON('chat','sm')+'Message</button><button data-b="inv">'+ICON('invoice','sm')+'Facturer</button><button data-b="enr">'+ICON('planning','sm')+'Inscrire à une reprise</button><button data-b="lic">'+ICON('shield','sm')+'Licences</button><button data-b="exp">'+ICON('download','sm')+'Exporter</button><button data-b="x" title="Tout désélectionner">'+ICON('x','sm')+'</button></div>':''}
  drawSegs();drawPins();draw();
  $('#cla-q',el).oninput=function(){AS.q=this.value;AS.limit=25;drawSegs();draw()};
  el.addEventListener('click',function(e){var t=e.target,b;
    if(b=t.closest('[data-gq]')){var gq=+b.getAttribute('data-gq');AS.q='galop '+gq;AS.seg='all';AS.vw=null;AS.limit=25;$('#cla-q',el).value=AS.q;drawSegs();draw();$('.cla-box',el).scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'});P.toast((gq?'Galop '+gq:'Débutants')+' : '+aList().length+' cavaliers',{icon:'filter'});return}
    if(b=t.closest('[data-a="due"]')){AS.seg='due';AS.vw=null;AS.q='';$('#cla-q',el).value='';AS.limit=25;drawSegs();draw();$('.cla-box',el).scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'});return}
    if(b=t.closest('[data-a="assid"]')){sheetAssid();return}
    if(b=t.closest('[data-pin]')){e.stopPropagation();var pid=b.getAttribute('data-pin'),now=togglePin(pid),pm=D.member(pid);$$('[data-pin="'+pid+'"]',el).forEach(function(z){z.setAttribute('aria-pressed',now);z.title=now?'Retirer des épinglés':'Épingler'});drawPins();P.toast(now?nm(pm)+' est épinglé'+fe(pm)+' en tête de liste':nm(pm)+' n’est plus épinglé'+fe(pm),{icon:'star'});return}
    if(b=t.closest('[data-vw]')){var vv=views().filter(function(z){return z.id===b.getAttribute('data-vw')})[0];if(vv){AS.vw=vv.id;AS.seg=vv.seg;AS.q=vv.q||'';AS.sort=vv.sort;AS.dir=vv.dir;AS.hide=Object.assign({},vv.hide||{});AS.limit=25;if(!ctx.mobile&&AS.view==='fam')AS.view='table';$('#cla-q',el).value=AS.q;drawSegs();draw();P.toast('Vue « '+E(vv.name)+' » appliquée'+(vv.shared?', partagée par '+E(vv.by||'Claire Dumont'):''),{icon:'layers'})}return}
    if(b=t.closest('[data-wk]')){sheetWalkDetail(D.walkins.filter(function(z){return z.id===b.getAttribute('data-wk')})[0]);return}
    if(b=t.closest('[data-sel]')){e.stopPropagation();var id=b.getAttribute('data-sel');AS.sel[id]=!AS.sel[id];b.setAttribute('aria-checked',!!AS.sel[id]);var c=b.closest('.cla-c');if(c)c.setAttribute('aria-selected',!!AS.sel[id]);var al=$('[data-all]',el);if(al)al.setAttribute('aria-checked',aList().slice(0,AS.limit).every(function(m){return AS.sel[m.id]}));drawBulk();return}
    if(b=t.closest('[data-all]')){var l=aList().slice(0,AS.limit),v=!l.every(function(m){return AS.sel[m.id]});l.forEach(function(m){AS.sel[m.id]=v});draw();return}
    if(b=t.closest('[data-sort]')){var k=b.getAttribute('data-sort');if(AS.sort===k)AS.dir=-AS.dir;else{AS.sort=k;AS.dir=k==='bal'?1:k==='galop'?-1:1}draw();return}
    if(b=t.closest('[data-fmsg]')){sheetMessage(D.members.filter(function(m){return m.fam===b.getAttribute('data-fmsg')}).map(function(m){return m.id}));return}
    if(b=t.closest('[data-finv]')){sheetInvoice(D.members.filter(function(m){return m.fam===b.getAttribute('data-finv')}).map(function(m){return m.id}));return}
    if(b=t.closest('[data-m]')){P.go('adherent',{id:b.getAttribute('data-m')});return}
    if(b=t.closest('[data-in]')){var s=D.signups.filter(function(x){return x.id===b.getAttribute('data-in')})[0];if(t.closest('[data-acc]'))acceptSignup(s);else sheetSignup(s);return}
    if(b=t.closest('[data-sg]')){AS.seg=b.getAttribute('data-sg');AS.vw=null;AS.hide={};AS.limit=25;if(ctx.mobile)AS.view='cards';var c2=P.prefs.get('club:segs',[]).filter(function(x){return x.id===AS.seg})[0];if(c2){AS.q='';$('#cla-q',el).value=''}drawSegs();draw();sw($('#cla-list',el));return}
    if(t.closest('[data-sg-fam]')){AS.view=AS.view==='fam'?'cards':'fam';drawSegs();draw();return}
    if(t.closest('[data-sg-save]')){var base=SEGS.filter(function(s){return s[0]===AS.seg})[0]||SEGS[0],name=(AS.seg==='all'?'':base[1]+' · ')+'« '+AS.q.trim()+' »',sv=P.prefs.get('club:segs',[]),id='c'+Date.now();sv.push({id:id,name:name,base:base[0],q:AS.q.trim()});P.prefs.set('club:segs',sv.slice(-4));AS.seg=id;AS.q='';$('#cla-q',el).value='';drawSegs();draw();P.toast('Segment « '+E(name)+' » enregistré',{icon:'star'});return}
    if(b=t.closest('[data-seg]')){AS.seg=b.getAttribute('data-seg');if(AS.view==='fam')AS.view='table';drawSegs();draw();$('.cla-box',el).scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'});return}
    if(b=t.closest('[data-view]')){AS.view=b.getAttribute('data-view');AS.limit=25;draw();sw($('#cla-list',el));return}
    if(b=t.closest('[data-b]')){var a=b.getAttribute('data-b');if(a==='x'){AS.sel={};draw()}else bulk(a,selIds());return}
    if(b=t.closest('[data-a]')){var a2=b.getAttribute('data-a');
      if(a2==='saveview'){sheetSaveView(function(){drawSegs();draw()});return}if(a2==='camp'){sheetCampaign(P.rerender);return}if(a2==='campsee'){sheetCampSuivi();return}if(a2==='walk'){sheetWalkin(P.rerender);return}
      if(a2==='camprel'){AS.rcRel=1;P.rerender();P.toast('Relance envoyée par e-mail : plusieurs familles ont déjà confirmé',{icon:'send'});return}
      if(a2==='new')sheetNewMember();else if(a2==='lic')sheetLicences();else if(a2==='export'){var al=aList();sheetExport(al.length,al.map(function(m){return m.id}))}else if(a2==='signups')sheetSignups();
      else if(a2==='askall'){b.innerHTML=ICON('check','sm')+'Relances envoyées';b.disabled=true;P.toast('Relances envoyées aux payeurs des dossiers incomplets',{icon:'send'})}else if(a2==='link')P.toast('Lien du formulaire d’inscription copié',{icon:'link'});else if(a2==='more'){AS.limit+=25;draw()}else if(a2==='reset'){AS.q='';AS.seg='all';$('#cla-q',el).value='';drawSegs();draw()}
      else if(a2==='bulkall'){var ids=aList().map(function(m){return m.id}),sg=(SEGS.filter(function(s){return s[0]===AS.seg})[0]||['','Segment'])[1];
        var sh=P.sheet({title:'Agir sur '+pl(ids.length,'adhérent'),icon:'bolt',body:'<p class="s mut" style="margin-bottom:12px">Segment « '+sg+' »'+(AS.q?' filtré sur « '+E(AS.q)+' »':'')+'.</p><div class="stack" style="--g:8px">'+[['msg','Envoyer un message','Par e-mail, au nom du club','chat'],['inv','Créer des factures','Regroupées par famille','invoice'],['enr','Inscrire à une reprise','Avec liste d’attente si complet','planning'],['lic','Préparer les licences FFE','Fichier prêt à saisir sur FFE Club SIF','shield'],['exp','Exporter','Tableur, format FFE ou PDF','download']].map(function(o){return '<button class="cl-opt" data-manual data-bb="'+o[0]+'">'+sq('acc',o[3])+'<div class="grow"><b class="s">'+o[1]+'</b><div class="xs mut">'+o[2]+'</div></div>'+ICON('right','sm')+'</button>'}).join('')+'</div>'});
        on(sh,'[data-bb]',function(x){bulk(x.getAttribute('data-bb'),ids)})}
      return}
  })}});

/* =====================================================================
   FICHE ADHÉRENT 360°
   ===================================================================== */
var FS={tab:'apercu',id:null,notes:{},msgs:{}};
var SKILLS=[['Pratique à cheval',['Trotter enlevé sur le bon diagonal','Partir au galop sur le bon pied','Enchaîner un parcours de 8 obstacles','Varier l’amplitude aux trois allures']],['Pratique à pied',['Mener en main sur un tracé précis','Longer aux trois allures','Embarquer dans un van']],['Soins et connaissances',['Reconnaître les signes de coliques','Poser des bandes de repos','Expliquer les aides du galop','Connaître les règles de sécurité en extérieur']]];
/* Valider un galop : enregistré sur la fiche, à saisir sur FFE Club SIF */
function sheetGalop(m,after){var g=m.galop+1,res='ok';
  var sh=P.sheet({title:'Valider le Galop '+g+' de '+m.first,icon:'medal',body:function(b){b.innerHTML='<div data-z><div class="g2" style="--g:10px"><div class="field"><span>Date de l’examen</span><input class="in" value="'+(DEMO?'17/11/2026':new Date().toLocaleDateString('fr-FR'))+'"></div><div class="field"><span>Examinateur</span><select class="in" data-ex>'+(DEMO?['s04','s02','s03']:D.staff.map(function(s){return s.id}).concat(D.coaches.map(function(c){return c.id}))).map(function(id){var s=D.staffer(id)||D.coach(id);return s?'<option value="'+id+'">'+E(s.first+' '+s.last)+(s.dip||s.level?' · '+E(s.dip||s.level):'')+'</option>':''}).join('')+'</select></div></div>'+
    '<div class="cl-sub">Compétences évaluées</div><div class="card flat list">'+SKILLS.map(function(s){return '<div class="li"><div class="grow"><div class="t">'+s[0]+'</div><div class="s">'+pl(s[1].length,'compétence')+' du programme fédéral</div></div>'+U.chip('Acquis','ok',true)+'</div>'}).join('')+'</div>'+
    '<div class="field" style="margin-top:14px"><span>Résultat</span>'+U.seg([['ok','Admis'+fe(m)],['ko','À retravailler']],'ok','data-res')+'</div>'+
    (licOK(m)?'<div class="note" style="margin-top:14px">'+ICON('shield','sm')+'<span>Licence 2027 n° '+m.lic+' valide. Stabl prépare la ligne à saisir sur FFE Club SIF pour inscrire le galop sur la licence.</span></div>':'<div class="note warn" style="margin-top:14px">'+ICON('alert','sm')+'<span>La licence 2027 de '+m.first+' n’est pas encore prise : la FFE n’enregistre pas un galop sans licence en cours.</span></div>')+'</div>'},
   foot:licOK(m)?'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>'+ICON('check','sm')+'<span class="cl-ll">Valider le Galop '+g+'</span><span class="cl-ls">Valider</span></button>':'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-lic>'+ICON('shield','sm')+'Prendre la licence d’abord</button>'});
  on(sh,'[data-res]',function(b){res=b.getAttribute('data-res');var ok=$('[data-ok]',sh);if(ok)ok.innerHTML=res==='ok'&&!DEMO?ICON('check','sm')+'Valider le Galop '+g:res==='ok'?ICON('check','sm')+'<span class="cl-ll">Valider le Galop '+g+'</span><span class="cl-ls">Valider</span>':ICON('check','sm')+'Enregistrer le bilan'});
  $('[data-x2]',sh).onclick=sh.close;var lb=$('[data-lic]',sh);if(lb)lb.onclick=function(){sheetLicences([m.id])};
  var ok=$('[data-ok]',sh);if(ok&&!DEMO)ok.innerHTML=ICON('check','sm')+'Valider le Galop '+g;
  if(ok)ok.onclick=function(){var xv=($('[data-ex]',sh)||{}).value,es=D.staffer(xv)||D.coach(xv)||{first:gName(),last:''};
    if(!DEMO&&res==='ok'){m.galop=g;sh.close();after();P.toast('Galop '+g+' de '+m.first+' enregistré sur sa fiche. Pensez à le saisir aussi sur l’espace FFE du club.',{icon:'medal',ms:5200});return}
    if(res!=='ok'){sh.close();P.toast('Bilan enregistré : '+m.first+' repassera le Galop '+g+' au prochain examen',{icon:'checkc'});return}
    var ST=[['Dossier contrôlé','Licence 2027 valide, examinateur diplômé : '+es.first+' '+es.last],['Galop '+g+' enregistré','Sur la fiche et dans l’espace de '+m.first],['Prêt à saisir sur FFE Club SIF','Fichier et attestation à télécharger ci-dessous']];
    var z=$('[data-z]',sh);z.innerHTML='<div class="card flat" style="padding:6px 16px">'+ST.map(function(s,i){return '<div class="cl-step wait" data-s="'+i+'"><span class="ic">'+ICON('dot')+'</span><div><b class="s">'+s[0]+'</b><div class="xs mut">'+s[1]+'</div></div></div>'}).join('')+'</div><div data-res2></div>';
    $('.sf',sh).style.display='none';var i=0;(function next(){var el=$('[data-s="'+i+'"]',z);if(i>0){var pv=$('[data-s="'+(i-1)+'"]',z);pv.className='cl-step done';$('.ic',pv).innerHTML=ICON('checkc')}
      if(!el){m.galop=g;$('[data-res2]',z).innerHTML='<div class="clf-gok pop"><span class="strass"></span><div><b>Galop '+g+' validé</b><div class="s mut">'+m.first+' le retrouve dans son espace. Examinateur : '+es.first+' '+es.last+'. Pensez à le saisir sur FFE Club SIF.</div></div></div><div class="hrow wrap" style="margin-top:14px;justify-content:flex-end;--g:8px"><button class="btn" data-ffe>'+ICON('download','sm')+'Fichier FFE</button><button class="btn" data-dip>'+ICON('download','sm')+'Attestation PDF</button><button class="btn pri" data-end>Terminer</button></div>';
        $('[data-ffe]',z).onclick=function(){P.download('galop-'+g+'-'+fname(nm(m))+'-ffe-club-sif.csv',[['Nom','Prénom','N° de licence','Diplôme','Date de l’examen','Examinateur'],[m.last,m.first,m.lic||'','Galop '+g,D.iso?D.iso(D.today):'',es.first+' '+es.last]],null,{msg:'Ligne à saisir sur FFE Club SIF téléchargée'})};
        $('[data-dip]',z).onclick=function(){P.download('attestation-galop-'+g+'-'+fname(nm(m))+'.pdf',{title:'Attestation de réussite au Galop '+g,sub:D.club.name,org:D.club.name,blocks:[{p:'Nous attestons que '+nm(m)+' a validé le Galop '+g+' de la Fédération française d’équitation, examen passé au club.'},{kv:[['Cavalier',nm(m)],['N° de licence',m.lic||'non renseigné'],['Diplôme','Galop '+g],['Date de l’examen',P.fmt.dateY(D.today)],['Examinateur',es.first+' '+es.last]]},{p:'Le diplôme officiel est délivré par la FFE après saisie sur FFE Club SIF.'}]},null,{msg:'Attestation du Galop '+g+' téléchargée'})};
        $('[data-end]',z).onclick=function(){sh.close();after();P.toast('Galop '+g+' de '+m.first+' validé. À saisir sur FFE Club SIF',{icon:'medal'})};return}
      el.className='cl-step';$('.ic',el).innerHTML='<span class="cl-spin"></span>';i++;setTimeout(next,P.RM?60:850)})()};return sh}

function mInv(m){if(m.isNew)return [{id:'F-2026-'+(1190+D.members.indexOf(m)%9),member:m.id,label:'Adhésion 2026-2027 : formule, cotisation'+(m.licence==='en cours'?' et licence':''),amount:m.firstInv||0,date:D.iso(D.today),due:'2026-12-05',status:'à venir',method:m.sepa?'Prélèvement SEPA':'À régler à l’accueil'}];if(m.id==='m001')return [{id:'F-2026-1173',member:'m001',label:'Pension complète novembre, Ulysse de la Roche',amount:520,date:D.iso(D.day(-16)),due:D.iso(D.day(-2)),status:'en retard',method:'Prélèvement SEPA'},{id:'F-2026-1181',member:'m001',label:'Engagement CSO Rambouillet, Club Élite',amount:26,date:D.iso(D.day(-3)),due:D.iso(D.day(5)),status:'envoyée',method:'Carte bancaire'},{id:'F-2026-1184',member:'m001',label:'Transport Rambouillet, part de van',amount:44,date:D.iso(D.day(-3)),due:D.iso(D.day(5)),status:'envoyée',method:'Carte bancaire'},{id:'AV-2026-0042',member:'m001',label:'Avoir, demi-pension de novembre ('+nm(D.member('m019'))+')',amount:-180,date:D.iso(D.day(-12)),due:D.iso(D.day(-12)),status:'déduit',method:'Avoir'},{id:'F-2026-1102',member:'m001',label:'Pension complète octobre, Ulysse de la Roche',amount:520,date:'2026-10-01',due:'2026-10-05',status:'payée',method:'Prélèvement SEPA'},{id:'F-2026-1088',member:'m001',label:'Ferrure complète (refacturation maréchal)',amount:95,date:'2026-10-04',due:'2026-10-05',status:'payée',method:'Prélèvement SEPA'}];var l=D.invoices.filter(function(i){return i.member===m.id});if(l.length<3){var lab=['Forfait annuel, échéance de novembre','Licence FFE 2027','Forfait annuel, échéance d’octobre','Stage de la Toussaint'];for(var k=l.length;k<4;k++)l.push({id:'F-2026-'+(900+R(m.id,'inv'+k,180)),member:m.id,label:lab[k%4],amount:[78,36,78,145][k%4],date:D.iso(D.day(-12-k*27)),due:D.iso(D.day(-2-k*27)),status:(k===0&&m.balance<0)?'en retard':'payée',method:X(m).pay.self?'Carte bancaire':'Prélèvement SEPA'})}return l}
function mContracts(m){var l=D.contracts.filter(function(c){return c.party===m.id});if(!l.length&&m.isNew)l=[{id:'ins-'+m.id,title:'Inscription saison 2026-2027 et règlement intérieur',party:m.id,status:'envoyé',date:D.iso(D.today)}];if(!l.length)l=[{id:'ins-'+m.id,title:'Inscription saison 2026-2027 et règlement intérieur',party:m.id,status:'signé',date:'2026-09-0'+(1+R(m.id,'cd',8))}];if(m.minor&&!l.some(function(c){return /parentale/.test(c.title)}))l.push({id:'par-'+m.id,title:'Autorisation parentale et droit à l’image',party:m.id,status:X(m).parental?'signé':'à signer',date:'2026-09-0'+(1+R(m.id,'cd',8))});return l}

/* ---------- Club réel : fiche adhérent tirée uniquement de ses données ---------- */
var TABSL=[['apercu','Vue d’ensemble'],['fact','Factures'],['docs','Contrats et documents'],['msg','Notes'],['rgpd','RGPD']];
function adhLive(el,ctx){var m=D.member(ctx.params.id)||D.members[0];if(!m){if(window.PL&&PL.renderEmpty)PL.renderEmpty(el,{id:'adherent',title:'Fiche adhérent',icon:'user'});return}
  if(FS.id!==m.id){FS.id=m.id;FS.tab=ctx.params.tab||'apercu'}if(!TABSL.some(function(t){return t[0]===FS.tab}))FS.tab='apercu';
  var mt=$('.mt',P.app());if(mt&&ctx.mobile)mt.textContent=nm(m);var cr=$('.crumb b',P.app());if(cr)cr.textContent=nm(m);
  var fam=famOf(m),f=D.find('forfaits',m.forfait),inv=D.invoices.filter(function(i){return i.member===m.id}).sort(function(a,b){return a.date<b.date?1:-1}),cts=D.contracts.filter(function(c){return c.party===m.id}),
    les=D.lessons.filter(function(l){return (l.riders||[]).indexOf(m.id)>=0}),own=D.horses.filter(function(h){return h.owner===m.id}),hb=D.halfboard.filter(function(d){return d.rider===m.id}),
    due=sum(inv.filter(function(i){return i.status==='envoyée'||i.status==='en retard'}),function(i){return +i.left||0}),late=inv.filter(function(i){return i.status==='en retard'}),
    adult=fam.filter(function(x){return !x.minor&&x.id!==m.id})[0],payer=m.minor&&adult?adult:m,dash='<span class="mut">À renseigner</span>';
  if(!Array.isArray(m.notes))m.notes=[];
  function v(x){return x!=null&&x!==''?E(String(x)):dash}
  function famLabel(){return 'Famille '+(payer.last||m.last||'')}
  function identite(){return '<div class="card"><div class="ch"><h3>Identité</h3><button class="btn ghost sm" data-a="edit">'+ICON('edit','sm')+'Modifier</button></div><div class="cb" style="padding-top:6px">'+
    fact('Âge',m.age!=null&&m.age!==''?m.age+' ans':dash)+(m.birth?fact('Date de naissance',F.dateY(m.birth)):'')+fact(m.minor?'Téléphone du responsable':'Téléphone',v(m.phone))+fact('E-mail',v(m.email))+fact('Commune',v(m.city))+fact('Au club depuis',m.since?E(String(m.since)):dash)+'</div></div>'}
  function famille(){var others=fam.filter(function(x){return x.id!==m.id});return '<div class="card"><div class="ch"><h3>Famille et payeur</h3><span class="chip line">'+E(famLabel())+'</span></div><div class="cb stack" style="--g:10px;padding-top:10px">'+
    (others.length?'<div>'+others.map(function(p){return '<div class="li click" data-go="adherent" data-id="'+p.id+'" style="padding:6px 0">'+U.av(p,'sm')+'<div class="grow"><div class="t">'+E(nm(p))+'</div><div class="s">'+(p.minor?'Mineur'+fe(p):'Adulte')+(p.galop?' · Galop '+p.galop:'')+'</div></div>'+ICON('right','sm')+'</div>'}).join('')+'</div>':'<span class="s mut">Aucun autre membre de la famille rattaché.</span>')+
    '<div class="card soft" style="padding:12px 14px"><div class="xs mut">Payeur du compte</div><div class="b s">'+E(nm(payer))+'</div>'+(payer.email?'<div class="xs mut" style="margin-top:2px">'+E(payer.email)+'</div>':'')+'</div></div></div>'}
  function forfait(){return '<div class="card"><div class="ch"><h3>Forfait et reprises</h3>'+(f?'<span class="chip acc">'+E(f.name)+'</span>':U.chip('Sans forfait','line'))+'</div><div class="cb stack" style="--g:10px">'+
    (f?fact('Tarif',F.eur(+f.price||0)+(f.kind?' · '+E(f.kind):'')):'<span class="s mut">Aucun forfait attribué. Choisissez-en un en modifiant la fiche.</span>')+
    (les.length?les.map(function(l){var c=D.person(l.coach);return fact(E(l.day+' '+hhm(l.start)),E(l.title)+(c?' · '+E(c.first):''))}).join(''):'<span class="s mut">Inscrit'+fe(m)+' à aucune reprise hebdomadaire.</span>')+
    '<div class="hrow wrap" style="--g:8px"><button class="btn sm" data-a="enroll">'+ICON('planning','sm')+'Inscrire à une reprise</button></div></div></div>'}
  function galops(){var g=+m.galop||0;return '<div class="card"><div class="ch"><h3>Progression</h3><span class="s mut">'+(g?'Galop '+g+' validé':'Débutant')+'</span></div><div class="cb stack" style="--g:12px"><div class="clf-gal">'+[1,2,3,4,5,6,7].map(function(i){return '<div class="g '+(i<=g?'ok':'')+(i===g?' cur':'')+(i===g+1?' next':'')+'"><u>'+(i<=g?ICON('check','sm'):i)+'</u><span data-s="G'+i+'">Galop '+i+'</span></div>'}).join('')+'</div>'+
    (g<7?'<button class="btn sm" data-a="galop">'+ICON('medal','sm')+'Valider le Galop '+(g+1)+'</button>':'')+'</div></div>'}
  function chevaux(){var l=own.map(function(h){return [h,'Propriétaire']}).concat(hb.map(function(d){return [D.horse(d.horse),'Demi-pension']})).filter(function(a){return a[0]});
    return '<div class="card"><div class="ch"><h3>Ses chevaux</h3></div>'+(l.length?'<div class="list" style="padding:6px 0">'+l.map(function(a){return '<div class="li click" data-go="cheval" data-id="'+a[0].id+'">'+U.hav(a[0],'sm')+'<div class="grow"><div class="t">'+E(a[0].name)+'</div><div class="s">'+a[1]+(a[0].box?' · box '+E(a[0].box):'')+'</div></div>'+ICON('right','sm')+'</div>'}).join('')+'</div>':'<div class="cb"><span class="s mut">Aucun cheval en propriété ni en demi-pension.</span></div>')+'</div>'}
  function solde(short){return '<div class="card"><div class="ch"><h3>Factures et solde</h3>'+(late.length?U.chip('En retard','bad',true):due?U.chip(F.eur(due)+' à régler','warn',true):U.chip('À jour','ok',true))+'</div>'+
    (inv.length?'<div class="list" style="border-top:1px solid var(--line)">'+inv.slice(0,short?4:50).map(function(i){return '<div class="li click" data-go="facturation"><div class="grow"><div class="t ellip">'+E(i.label)+'</div><div class="s">'+E(i.id)+(i.date?' · '+F.date(i.date):'')+(i.method?' · '+E(i.method):'')+'</div></div><b class="num s">'+F.eur(i.amount,true)+'</b>'+U.status(i.status)+'</div>'}).join('')+'</div>':'<div class="cb"><span class="s mut">Aucune facture pour l’instant.</span></div>')+
    '<div class="cf"><button class="btn sm" data-a="inv">'+ICON('invoice','sm')+'Créer une facture</button></div></div>'}
  function dossier(){var rows=[['heart','Santé',m.cert?'Certificat ou questionnaire fourni':'',!!m.cert],['shield','Licence FFE',m.lic?'N° '+E(m.lic)+(m.licence?' · '+E(String(m.licence)):''):m.licence?E(String(m.licence)):'',!!(m.lic||m.licence)],['image','Droit à l’image',m.photo?'Accordé':'Non accordé',m.photo?true:'no']];
    if(m.minor)rows.splice(2,0,['family','Autorisation parentale',m.parental?'Signée':'',!!m.parental]);
    return '<div class="card"><div class="ch"><h3>Dossier</h3></div><div class="list" style="padding:6px 0">'+rows.map(function(r){var ok=r[3]===true,no=r[3]==='no';return '<div class="li">'+sq(ok?'ok':no?'warn':'bad',r[0],'sm')+'<div class="grow"><div class="t">'+r[1]+'</div><div class="s">'+(r[2]||'Manquant')+'</div></div>'+(ok||no?'':'<button class="btn sm" data-a="askdoc">Demander</button>')+'</div>'}).join('')+'</div></div>'}
  function notesCard(){return '<div class="card"><div class="ch"><h3>Notes internes</h3><span class="xs mut hrow" style="--g:5px">'+ICON('lock','sm')+'Équipe seulement</span></div><div class="cb stack" style="--g:8px">'+(m.notes.length?m.notes.map(function(n){return '<div class="clf-note">'+E(n.t)+'<small>'+E(n.w||'')+'</small></div>'}).join(''):'<span class="s mut">Aucune note pour l’instant.</span>')+
    '<form class="hrow" style="--g:8px" data-note><input class="in grow" placeholder="Ajouter une note pour l’équipe…"><button class="btn sm">'+ICON('plus','sm')+'Ajouter</button></form></div></div>'}
  function body(){var t=FS.tab;
    if(t==='apercu')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+forfait()+galops()+chevaux()+notesCard()+'</div><div class="stack" style="--g:14px">'+solde(true)+dossier()+famille()+identite()+'</div></div>';
    if(t==='fact')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+solde(false)+'</div><div class="stack" style="--g:14px">'+famille()+'<div class="card pad stack" style="--g:8px"><b class="s">Toutes les factures</b>'+fact('Facturé',F.eur(sum(inv,function(i){return +i.amount||0}),true))+fact('Reste à régler',F.eur(due,true))+'</div></div></div>';
    if(t==='docs')return '<div class="clf-cols"><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Contrats</h3><button class="btn sm" data-go="contrats" data-p-new="1" data-p-party="'+m.id+'">'+ICON('plus','sm')+'Créer un contrat</button></div>'+
      (cts.length?'<div class="list" style="padding:6px 0">'+cts.map(function(c){return '<div class="li click" data-go="contrats"><div class="grow"><div class="t ellip">'+E(c.title)+'</div><div class="s">'+(c.date?F.date(c.date):'')+'</div></div>'+U.status(c.status)+'</div>'}).join('')+'</div>':'<div class="cb"><span class="s mut">Aucun contrat. Créez une inscription ou une pension à faire signer en ligne.</span></div>')+'</div></div><div class="stack" style="--g:14px">'+dossier()+'</div></div>';
    if(t==='msg')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+notesCard()+'</div><div class="stack" style="--g:14px"><div class="card pad stack" style="--g:10px"><b>Écrire à '+E(m.minor?nm(payer):m.first)+'</b><p class="s mut">'+(payer.email?'Le message part à '+E(payer.email)+'.':'Ajoutez une adresse e-mail à la fiche pour lui écrire.')+'</p><button class="btn" data-a="msg"'+(payer.email?'':' disabled')+'>'+ICON('chat','sm')+'Écrire</button></div></div></div>';
    return '<div class="clf-cols"><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Consentements</h3></div><div class="list" style="padding:6px 0">'+[['Droit à l’image',m.photo?'Accordé':'Non accordé',!!m.photo],['E-mails du club',m.email?'Adresse enregistrée':'Pas d’adresse e-mail',!!m.email]].map(function(c){return '<div class="li"><div class="grow"><div class="t">'+c[0]+'</div><div class="s">'+c[1]+'</div></div>'+U.chip(c[2]?'Oui':'Non',c[2]?'ok':'line')+'</div>'}).join('')+'</div></div></div>'+
     '<div class="stack" style="--g:14px"><div class="card pad stack" style="--g:10px"><b>Droits de la personne</b><p class="s mut">Les demandes sont tracées et traitées sous 30 jours.</p><button class="btn" data-a="rgpd-exp">'+ICON('download','sm')+'Exporter ses données</button></div>'+
       '<div class="card pad stack" style="--g:6px"><b class="s">Conservation</b>'+fact('Fiche et présences','3 ans après le départ')+fact('Pièces comptables','10 ans')+fact('Certificat médical','Jamais stocké')+'</div></div></div>'}
  el.innerHTML='<div class="stack" style="--g:14px"><div class="hrow hide-s"><button class="btn ghost sm" data-go="adherents">'+ICON('back','sm')+'Adhérents</button></div>'+
   '<div class="card clf-hero">'+U.av(m,'xl')+'<div class="grow" style="min-width:180px"><h1>'+E(nm(m))+'</h1><div class="s mut" style="margin-top:4px">'+[m.age!=null&&m.age!==''?m.age+' ans':'',m.minor?'mineur'+fe(m):'',m.since?'adhérent'+fe(m)+' depuis '+m.since:'',famLabel()].filter(Boolean).map(E).join(' · ')+'</div><div class="hrow wrap" style="--g:6px;margin-top:10px"><span class="chip navy">'+(m.galop?'Galop '+m.galop:'Débutant')+'</span>'+(own.length?'<span class="chip acc">Propriétaire</span>':f?'<span class="chip">'+E(f.name)+'</span>':'')+(m.lic||m.licence?'<span class="chip ok dot">Licence '+E(String(m.licence||'FFE'))+'</span>':'<span class="chip warn dot">Licence à renseigner</span>')+(due?'<span class="chip '+(late.length?'bad':'warn')+'">'+F.eur(due)+' à régler</span>':'')+'</div></div>'+
   '<div class="acts"><button class="btn icon clf-pin" data-a="pin" aria-pressed="'+isPin(m.id)+'" title="'+(isPin(m.id)?'Retirer des épinglés':'Épingler la fiche')+'">'+ICON('star')+'</button><button class="btn" data-a="msg"'+(payer.email?'':' disabled title="Pas d’adresse e-mail"')+'>'+ICON('chat','sm')+'Écrire</button><button class="btn pri" data-a="inv">'+ICON('invoice','sm')+'Facturer</button></div></div>'+
   U.tabs(TABSL,FS.tab,'data-ft')+'<div data-body class="fade">'+body()+'</div></div>';
  function setTab(t){FS.tab=t;$$('[data-ft]',el).forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-ft')===t)});var bd=$('[data-body]',el);bd.innerHTML=body();sw(bd);P.animate(bd)}
  el.onclick=function(e){var b=e.target.closest('[data-ft]');if(b){setTab(b.getAttribute('data-ft'));return}b=e.target.closest('[data-a]');if(!b||b.disabled)return;var a=b.getAttribute('data-a');
    if(a==='pin'){var pn=togglePin(m.id);b.setAttribute('aria-pressed',pn);P.toast(pn?nm(m)+' est épinglé'+fe(m)+' en tête des adhérents':nm(m)+' n’est plus épinglé'+fe(m),{icon:'star'});return}
    if(a==='galop'){sheetGalop(m,function(){P.rerender()});return}
    if(a==='inv'){if(window.PL&&PL.invoiceForm){PL.invoiceForm();setTimeout(function(){var s=document.querySelector('#iv-c');if(s){s.value=m.id;s.dispatchEvent(new Event('change'))}},60)}else sheetInvoice([m.id]);return}
    if(a==='enroll'){enrollLive(m);return}
    if(a==='msg'){sheetMessage([m.id],'Bonjour '+(m.minor?payer.first:m.first)+',\n\n');return}
    if(a==='edit'){editLive(m);return}
    if(a==='askdoc'){P.toast(payer.email?'Pensez à demander la pièce à '+nm(payer)+' : son espace adhérent lui permet de la déposer.':'Ajoutez d’abord une adresse e-mail à la fiche.',{icon:'info'});return}
    if(a==='rgpd-exp'){var data=JSON.stringify({adherent:m,factures:inv,contrats:cts},null,2);try{var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));l.download='donnees-'+(m.first+'-'+m.last).toLowerCase().replace(/\s+/g,'-')+'.json';document.body.appendChild(l);l.click();setTimeout(function(){URL.revokeObjectURL(l.href);l.remove()},500)}catch(x){}P.toast('Données de '+m.first+' téléchargées',{icon:'download'});return}};
  el.onsubmit=function(e){e.preventDefault();var inp=$('input',e.target),t=inp.value.trim();if(!t){inp.focus();return}m.notes.push({t:t,w:gName()+' · '+F.date(new Date())});P.toast('Note ajoutée, visible de l’équipe seulement',{icon:'lock'});setTab(FS.tab)}}
function enrollLive(m){var free=D.lessons.filter(function(l){return (l.riders||[]).indexOf(m.id)<0&&l.cap-(l.riders||[]).length>0}),pick=null;
  var sh=P.sheet({title:'Inscrire '+m.first+' à une reprise',icon:'planning',body:free.length?'<div class="stack" style="--g:8px">'+free.map(function(l){var c=D.person(l.coach),n=l.cap-l.riders.length;return '<button class="cl-opt" data-manual data-l="'+l.id+'" aria-pressed="false"><div class="grow"><b class="s">'+E(l.day+' '+hhm(l.start)+' · '+l.title)+'</b><div class="xs mut">'+(c?E(c.first)+' · ':'')+pl(n,'place libre','places libres')+'</div></div></button>'}).join('')+'</div>':U.empty('planning','Aucune reprise avec des places libres','Créez une reprise dans le planning.'),
    foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok disabled>Inscrire</button>'});
  on(sh,'[data-l]',function(b){pick=b.getAttribute('data-l');$$('[data-l]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)});$('[data-ok]',sh).disabled=false});
  $('[data-x2]',sh).onclick=sh.close;$('[data-ok]',sh).onclick=function(){var l=D.find('lessons',pick);if(!l)return;l.riders.push(m.id);sh.close();P.rerender();P.toast(m.first+' est inscrit'+fe(m)+' à « '+l.title+' » du '+l.day.toLowerCase()+'.',{icon:'planning'})}}
function editLive(m){var F2=[['first','Prénom'],['last','Nom'],['phone','Téléphone'],['email','E-mail'],['city','Commune'],['age','Âge'],['lic','Numéro de licence FFE']];
  var sh=P.sheet({title:'Modifier la fiche',icon:'edit',body:'<div class="stack" style="--g:12px"><div class="g2" style="--g:10px">'+F2.map(function(a){return '<label class="field"><span>'+a[1]+'</span><input class="in" data-k="'+a[0]+'" value="'+E(m[a[0]]==null?'':String(m[a[0]]))+'"></label>'}).join('')+
    '<label class="field"><span>Forfait</span><select class="in" data-k="forfait"><option value="">Aucun</option>'+D.forfaits.map(function(x){return '<option value="'+x.id+'"'+(x.id===m.forfait?' selected':'')+'>'+E(x.name)+'</option>'}).join('')+'</select></label></div>'+
    '<div class="card flat list"><div class="li"><div class="grow t">Certificat ou questionnaire de santé fourni</div>'+U.tog(!!m.cert,'ed-cert')+'</div><div class="li"><div class="grow t">Droit à l’image accordé</div>'+U.tog(!!m.photo,'ed-photo')+'</div>'+(m.minor?'<div class="li"><div class="grow t">Autorisation parentale signée</div>'+U.tog(!!m.parental,'ed-par')+'</div>':'')+'</div></div>',
    foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>'+ICON('check','sm')+'Enregistrer</button>'});
  $('[data-x2]',sh).onclick=sh.close;$('[data-ok]',sh).onclick=function(){var em=$('[data-k="email"]',sh).value.trim();if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){P.toast('L’adresse e-mail n’est pas valide.',{icon:'alert'});return}
    $$('[data-k]',sh).forEach(function(i){var k=i.getAttribute('data-k'),v=i.value.trim();m[k]=k==='age'?(v===''?null:+v):v});if(m.age!=null)m.minor=m.age<18;
    var t=function(id){var b=$('#'+id,sh);return b?b.getAttribute('aria-checked')==='true':false};m.cert=t('ed-cert');m.photo=t('ed-photo');if(m.minor)m.parental=t('ed-par');
    sh.close();P.rerender();P.toast('Fiche de '+nm(m)+' enregistrée',{icon:'checkc'})}}

P.mod({id:'adherent',role:'gerant',group:'Club',title:'Fiche adhérent',icon:'user',hidden:true,tab:'adherents',phoneTitle:'Adhérent',
 render:function(el,ctx){el.classList.add('clf-pg');if(!DEMO){adhLive(el,ctx);return}
  var m=D.member(ctx.params.id||'m001')||D.member('m001'),x=X(m),inv=mInv(m),cts=mContracts(m),owner=m.forfait==='f5',f=D.find('forfaits',m.forfait);
  if(FS.id!==m.id){FS.id=m.id;FS.tab=ctx.params.tab||'apercu'}
  var mt=$('.mt',P.app());if(mt&&ctx.mobile)mt.textContent=nm(m);var cr=$('.crumb b',P.app());if(cr)cr.textContent=nm(m);
  var notes=FS.notes[m.id]||(FS.notes[m.id]=m.isNew?[{t:'Fiche créée aujourd’hui. Dossier en ligne envoyé, relance automatique à J+3.',w:'Claire Dumont · aujourd’hui'}]:[{t:m.id==='m001'?'Préfère être prévenue par téléphone. Très impliquée, peut encadrer les jeunes en concours.':(m.minor?'Un peu d’appréhension au galop, à mettre sur un poney calme. Parent très disponible pour les concours.':'Souhaite passer le galop suivant avant l’été. Disponible aussi le jeudi soir.'),w:'Claire Dumont · 3 nov.'}].concat(m.balance<0?[{t:'A demandé un paiement en deux fois pour la facture en retard. Accord donné par téléphone.',w:'Manon Lemoine · 12 nov.'}]:[]));
  var msgs=FS.msgs[m.id]||(FS.msgs[m.id]=m.isNew?(m.mailTo?[{me:1,t:'Mail de bienvenue envoyé à '+m.mailTo+' : dossier en ligne, première reprise et accès à l’application.',w:'Aujourd’hui, 9 h 41'}]:[]):m.id==='m001'?[{me:1,t:'Bonjour Léa, l’avenant de renouvellement de la demi-pension d’Ulysse avec Emma est prêt. Il ne manque que votre signature.',w:'Hier, 17 h 30'},{t:'Merci ! Je passe signer ce soir.',w:'09 h 12'}]:[{me:1,t:'Bonjour, la reprise de jeudi a lieu au Grand manège à cause de la pluie.',w:'Lun. 16 nov.'},{t:'Bien noté, merci Claire.',w:'Lun. 16 nov.'}]);
  var TABS=[['apercu','Vue d’ensemble'],['presence','Présences'],['prog','Progression'],['fact','Factures'],['docs','Contrats et documents'],['msg','Messages et notes'],['rgpd','RGPD']];

  function identite(){return '<div class="card"><div class="ch"><h3>Identité</h3><button class="btn ghost sm" data-a="edit">'+ICON('edit','sm')+'Modifier</button></div><div class="cb" style="padding-top:6px">'+
    fact('Né'+fe(m)+' le',x.birth+' · '+ANS(m)+'')+fact(m.minor?'Téléphone du responsable':'Téléphone',m.phone)+fact('E-mail',m.email)+fact('Commune',x.city)+fact('Personne à prévenir',x.pay.self?'Non renseignée':x.pay.name)+fact('Au club depuis','Septembre '+m.since)+'</div></div>'}
  function famille(){return '<div class="card"><div class="ch"><h3>Famille et payeur</h3><span class="chip line">'+famName(m)+'</span></div><div class="cb stack" style="--g:10px;padding-top:10px"><div>'+
    x.fam.concat(m.id==='m001'&&x.fam.length<2?[{id:m.id,ext:1,first:'Jules',last:'Martin',age:10,color:'var(--c3)'}]:[]).map(function(p){return '<div class="cla-fam" style="box-shadow:none;padding:0;border:0"><div class="mem" '+(p.id!==m.id?'data-go="adherent" data-id="'+p.id+'"':'style="cursor:default"')+'>'+U.av(p,'sm')+'<span class="s b grow ellip">'+nm(p)+'</span><span class="xs mut">'+(p.ext?p.age+' ans · forfait annuel':p.id===m.id?'cette fiche':p.age+' ans')+'</span></div></div>'}).join('')+'</div>'+
    '<div class="card soft" style="padding:12px 14px"><div class="xs mut">Payeur du compte</div><div class="b s">'+x.pay.name+'</div><div class="xs mut" style="margin-top:2px">'+(R(m.fam,'sepa',3)?'Prélèvement SEPA le 5 du mois · mandat signé':'Carte bancaire enregistrée')+'</div></div>'+
    '<button class="btn sm" data-a="famadd">'+ICON('plus','sm')+'Rattacher un cavalier</button></div></div>'}
  function forfait(){var pct=owner?x.rest/10*100:x.rest/x.tot*100;return '<div class="card"><div class="ch"><h3>'+(owner?'Formule et carte de cours':'Forfait et séances')+'</h3><span class="chip '+(owner?'navy':'acc')+'">'+f.name.split(',')[0]+'</span></div><div class="cb stack" style="--g:12px"><div class="hrow sp" style="align-items:flex-end"><div class="clf-big"><span data-count="'+x.rest+'">'+x.rest+'</span><small>'+(owner?'cours particuliers restants sur 10':'séances restantes sur '+x.tot)+'</small></div></div>'+U.bar(pct,pct<25?'var(--warn)':'')+
    '<div class="hrow sp wrap"><span class="s mut">'+(owner?'Carte valable jusqu’au 30 juin 2027':m.forfait==='f3'?'Carte valable jusqu’au 31 août 2027':(m.isNew&&!m.les?'Pas encore de reprise habituelle':'Reprise habituelle : '+x.les.day.toLowerCase()+' '+hhm(x.les.start)+', '+x.les.title))+'</span><span class="hrow wrap" style="--g:6px"><button class="btn sm" data-a="credit">'+ICON('plus','sm')+'Ajouter des séances</button><button class="btn sm" data-a="enroll">Inscrire à une reprise</button></span></div></div></div>'}
  function presence(full){var lab={p:'Présent',a:'Absent',r:'Rattrapage',e:'Absence excusée'},rows='';
    if(full){for(var k=0;k<10;k++){var w=x.weeks[11-k],d=D.day(-((2-x.les.dow+7)%7)-k*7),hz=x.horses[k%x.horses.length];rows+='<div class="li"><div style="width:74px" class="s num mut">'+F.date(d)+'</div><div class="grow"><div class="t">'+(w==='r'?'Rattrapage · ':'')+x.les.title+'</div><div class="s">'+D.staffer(x.les.coach).first+' · '+(w==='a'||w==='e'?'non monté':hz.name)+'</div></div><div class="r">'+U.chip(lab[w],w==='p'?'ok':w==='a'?'bad':w==='r'?'acc':'',true)+'</div></div>'}}
    return '<div class="card"><div class="ch"><h3>Présences</h3><span class="s"><b class="num">'+x.rate+' %</b> <span class="mut">sur 12 semaines</span></span></div><div class="cb stack" style="--g:12px"><div class="clf-wk">'+x.weeks.map(function(w,i){return '<i class="'+w+'" style="--i:'+i+'" title="Semaine '+(35+i)+' : '+lab[w]+'"></i>'}).join('')+'</div><div class="hrow sp wrap">'+C.legend([['Présent','var(--acc)'],['Rattrapage','var(--c3)'],['Absent','var(--bad)']])+'<span class="xs mut">'+(x.abs?pl(x.abs,'absence')+', '+pl(Math.max(0,x.abs-1),'crédit')+' de rattrapage':'Aucune absence non excusée')+'</span></div></div>'+(full?'<div class="list" style="border-top:1px solid var(--line)">'+rows+'</div>':'')+'</div>'}
  function galops(){var g=m.galop;return '<div class="card"><div class="ch"><h3>Progression</h3><span class="s mut">'+(g?'Galop '+g+' validé'+(g<7?', Galop '+(g+1)+' en préparation':''):'Débutant, Galop 1 en préparation')+'</span></div><div class="cb stack" style="--g:14px"><div class="clf-gal">'+[1,2,3,4,5,6,7].map(function(i){return '<div class="g '+(i<=g?'ok':'')+(i===g?' cur':'')+(i===g+1?' next':'')+'"><u>'+(i<=g?ICON('check','sm'):i)+'</u><span data-s="G'+i+'">Galop '+i+'</span></div>'}).join('')+'</div>'+
    (g<7?'<div class="cl-bars">'+SKILLS.map(function(s,i){var v=35+R(m.id,'sk'+i,55);return '<span>'+s[0]+'</span>'+U.bar(v)+'<b class="num">'+v+' %</b>'}).join('')+'</div>':'<div class="note">'+ICON('trophy','sm')+'<span>Tous les galops de cavalier sont validés. Objectif de la saison : '+(m.id==='m001'?'Club Élite à 115 cm avec Ulysse, puis passage en Amateur 3.':'premiers engagements en Amateur.')+'</span></div>')+'</div></div>'}
  function chevaux(){var mx=0,l=x.horses.map(function(hh,i){var n=owner?[38,6,3][i]||2:[9,5,3][i]||1;mx=Math.max(mx,n);return [hh,n]});return '<div class="card"><div class="ch"><h3>'+(owner?'Ses chevaux':'Chevaux montés')+'</h3><span class="xs mut">Depuis septembre</span></div><div class="list" style="padding:6px 0">'+l.map(function(p){var hh=p[0];return '<div class="li click" data-go="cheval" data-id="'+hh.id+'">'+U.hav(hh)+'<div class="grow"><div class="t">'+hh.name+'</div><div class="s">'+(hh.owner===m.id?'Propriétaire · box '+hh.box:hh.breed)+'</div></div><div class="r" style="width:110px;gap:10px">'+'<div class="grow">'+U.bar(p[1]/mx*100)+'</div><b class="num s">'+p[1]+'</b></div></div>'}).join('')+'</div></div>'}
  function solde(short){var late=inv.filter(function(i){return i.status==='en retard'});return '<div class="card"><div class="ch"><h3>Factures et solde</h3>'+(m.balance<0?U.chip('Solde dû','bad',true):U.chip('À jour','ok',true))+'</div><div class="cb" style="padding-bottom:8px"><div class="hrow sp" style="align-items:flex-end"><div class="clf-big '+(m.balance<0?'badc':'')+'">'+F.eur(m.balance)+'</div>'+(m.balance<0?'<span class="hrow" style="--g:6px"><button class="btn sm" data-a="relance">Relancer</button><button class="btn sm pri" data-a="pay">'+ICON('card','sm')+'Encaisser</button></span>':'<button class="btn sm" data-a="inv">'+ICON('plus','sm')+'Facturer</button>')+'</div></div>'+
    '<div class="list" style="border-top:1px solid var(--line)">'+inv.slice(0,short?(m.id==='m001'?4:3):20).map(function(i){return '<div class="li click" data-inv="'+i.id+'"><div class="grow"><div class="t ellip">'+i.label+'</div><div class="s">'+i.id+' · '+F.date(i.date)+' · '+i.method+'</div></div><div class="r">'+U.status(i.status)+'<b class="num s" style="min-width:52px;text-align:right">'+(i.id===LI.id&&i.status==='en retard'?F.eur(LI.left)+'<small class="xs mut" style="display:block;font-weight:500">sur '+F.eur(i.amount)+'</small>':F.eur(i.amount))+'</b></div></div>'}).join('')+'</div>'+(short&&inv.length>3?'<div class="cf"><button class="btn ghost sm" data-tabgo="fact">Toutes les factures'+ICON('arrow','sm')+'</button></div>':'')+'</div>'}
  function dossier(){var rows=[['heart','Santé',x.health==='manquant'?null:x.health+' · valable jusqu’au 31 août 2027',x.health!=='manquant'],['shield','Licence FFE',m.licence==='en cours'?'Licence 2027 demandée, numéro attendu avec le prochain lot':licOK(m)?'N° '+m.lic+' · '+x.licType+' 2027':'Licence 2026, à renouveler',m.licence==='en cours'?'na':licOK(m)]];
    var rs=AS.rc?rcState(m):null;rows.push(['euro','Cotisation 2026-2027',m.isNew?F.eur(FEE(m))+' sur la première facture, '+(m.sepa?'prélevée le 5 décembre':'à régler à l’accueil'):F.eur(FEE(m))+' payée le 2 sept. 2026, avec le forfait',m.isNew?'na':true]);rows.push(['repeat','Réinscription 2027-2028',!AS.rc?'Campagne pas encore lancée':rs==='ok'?'Confirmée : forfait reconduit, cotisation de '+F.eur(m.age<18?AS.rc.feeJ:AS.rc.fee):rs==='parti'?'Départ annoncé pour la fin de la saison':'Proposition envoyée aujourd’hui, relance le 24 novembre',!AS.rc?'na':rs==='ok'?true:rs==='parti'?'no':'na']);
    if(m.minor)rows.push(['family','Autorisation parentale',x.parental?'Signée par '+x.pay.name:null,x.parental]);rows.push(['image','Droit à l’image',x.image?'Accordé pour le site et les réseaux du club':m.isNew?'En attente du dossier en ligne : ne pas publier de photo':'Refusé : ne pas publier de photo',x.image?true:'no']);
    return '<div class="card"><div class="ch"><h3>Dossier</h3><span class="xs mut">Saison 2026-2027</span></div><div class="list" style="padding:6px 0">'+rows.map(function(r){var ok=r[3]===true,no=r[3]==='no',na=r[3]==='na';return '<div class="li">'+sq(ok?'ok':no?'warn':na?'acc':'bad',r[0],'sm')+'<div class="grow"><div class="t">'+r[1]+'</div><div class="s">'+(r[2]||'Pièce manquante')+'</div></div>'+(ok||no||na?'':'<div class="r"><button class="btn sm" data-a="askdoc">Demander</button></div>')+'</div>'}).join('')+'</div></div>'}
  function notesCard(){return '<div class="card"><div class="ch"><h3>Notes internes</h3><span class="xs mut hrow" style="--g:5px">'+ICON('lock','sm')+'Équipe seulement</span></div><div class="cb stack" style="--g:8px">'+notes.map(function(n){return '<div class="clf-note">'+E(n.t)+'<small>'+n.w+'</small></div>'}).join('')+'<form class="hrow" data-note style="--g:6px"><input class="in" placeholder="Ajouter une note pour l’équipe…"><button class="btn icon" title="Ajouter la note">'+ICON('plus','sm')+'</button></form></div></div>'}
  function firstSteps(){var L=x.les,st=[['mail','Mail de bienvenue',m.mailTo?'Envoyé à '+E(m.mailTo):'Pas encore envoyé',!!m.mailTo,m.mailTo?'':'<button class="btn sm" data-a="welcome">Envoyer</button>'],['doc','Dossier en ligne','Santé, autorisations, règlement intérieur',false,'<button class="btn sm" data-a="askdoc">Relancer</button>'],['shield','Licence FFE 2027',m.licence==='en cours'?'À saisir sur FFE Club SIF avec le prochain lot':'Non demandée',false,m.licence==='en cours'?'':'<button class="btn sm" data-a="more">Prendre</button>'],['planning','Première reprise',m.les?L.day.toLowerCase()+' '+hhm(L.start)+', '+L.title:'À choisir',!!m.les,m.les?'':'<button class="btn sm" data-a="enroll">Inscrire</button>']],done=st.filter(function(z){return z[3]}).length;
    return '<div class="card tint d-acc"><div class="ch"><div><h3>Premiers pas</h3><div class="xs mut">'+done+' sur '+st.length+' étapes terminées</div></div>'+U.chip('Nouveau','acc')+'</div><div style="padding:0 20px 6px">'+U.bar(done/st.length*100)+'</div><div class="list" style="padding:4px 0 8px">'+st.map(function(z){return '<div class="li">'+sq(z[3]?'ok':'acc',z[0],'sm')+'<div class="grow"><div class="t">'+z[1]+'</div><div class="s">'+z[2]+'</div></div><div class="r">'+(z[3]?'<span class="okc">'+ICON('checkc','sm')+'</span>':z[4]||U.chip('En attente','warn'))+'</div></div>'}).join('')+'</div></div>'}
  function body(){var t=FS.tab;
    if(t==='apercu')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+(m.isNew?firstSteps()+forfait()+galops():forfait()+presence()+galops()+chevaux())+notesCard()+'</div><div class="stack" style="--g:14px">'+solde(true)+dossier()+famille()+identite()+'</div></div>';
    if(t==='presence')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+presence(true)+'</div><div class="stack" style="--g:14px">'+forfait()+'<div class="card"><div class="ch"><h3>Prochaines séances</h3></div><div class="list" style="padding:6px 0">'+[0,1,2].map(function(k){var d=D.day(((x.les.dow-2+7)%7||7)+k*7);return '<div class="li"><div class="grow"><div class="t">'+F.dateL(d)+', '+hhm(x.les.start)+'</div><div class="s">'+x.les.title+' · '+D.staffer(x.les.coach).first+'</div></div><div class="r"><button class="btn sm ghost" data-a="absent">Noter absent</button></div></div>'}).join('')+'</div></div></div></div>';
    if(t==='prog')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+galops()+(m.galop<7?'<div class="card"><div class="ch"><h3>Compétences du Galop '+(m.galop+1)+'</h3><span class="hrow wrap" style="--g:6px;justify-content:flex-end"><button class="btn sm" data-a="exam">Inscrire à l’examen</button><button class="btn sm pri" data-a="galop">'+ICON('medal','sm')+'Valider le galop</button></span></div><div class="cb">'+SKILLS.map(function(s,i){return '<div class="cl-sub">'+s[0]+'</div><div class="card flat list">'+s[1].map(function(k,j){return '<div class="li"><div class="grow t" style="font-weight:500">'+k+'</div>'+U.chk(R(m.id,'sk'+i+j,100)<55,'sk')+'</div>'}).join('')+'</div>'}).join('')+'</div></div>':'')+'</div><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Bilans de séance</h3></div><div class="cb"><div class="tl">'+[['Samedi 14 novembre',D.staffer(x.les.coach).first,'Bonne séance. Mains plus fixes, à travailler : regarder loin dans les courbes.'],['Samedi 7 novembre',D.staffer(x.les.coach).first,'Premier enchaînement réussi sans faute. Très à l’écoute.'],['Samedi 17 octobre','Inès','Travail à pied et longe, à l’aise avec '+x.horses[0].name+'.']].map(function(b){return '<div class="ev"><div class="b s">'+b[0]+' <span class="mut" style="font-weight:500">· '+b[1]+'</span></div><div class="s mut">'+b[2]+'</div></div>'}).join('')+'</div></div></div>'+chevaux()+'</div></div>';
    if(t==='fact')return '<div class="clf-cols"><div class="stack" style="--g:14px">'+solde(false)+'</div><div class="stack" style="--g:14px">'+famille()+'<div class="card pad stack" style="--g:8px"><b class="s">Sur 12 mois</b>'+fact('Facturé',F.eur(sum(inv,function(i){return i.amount})+(owner?5720:702)))+fact('Encaissé',F.eur(sum(inv,function(i){return i.status==='payée'?i.amount:0})+(owner?5720:702)))+fact('Délai moyen de paiement',(2+R(m.id,'dly',9))+' jours')+'</div></div></div>';
    if(t==='docs')return '<div class="clf-cols"><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Contrats</h3><button class="btn sm" data-go="contrats" data-p-new="1" data-p-party="'+m.id+'">'+ICON('plus','sm')+'Créer un contrat</button></div><div class="list" style="padding:6px 0">'+cts.map(function(c){return '<div class="li click" data-go="contrats" data-p-open="'+c.id+'">'+sq(c.status==='signé'?'ok':'acc','contract','sm')+'<div class="grow"><div class="t ellip">'+c.title+'</div><div class="s">'+(c.status==='signé'?'Signé le ':'Envoyé le ')+F.dateY(c.date)+(c.horse?' · '+D.horse(c.horse).name:'')+'</div></div><div class="r">'+U.status(c.status)+'</div></div>'}).join('')+'</div></div>'+
      '<div class="card"><div class="ch"><h3>Documents</h3><button class="btn sm" data-a="upload">'+ICON('upload','sm')+'Ajouter</button></div><div class="list" style="padding:6px 0">'+[['Attestation de licence FFE 2027','PDF · 84 Ko',licOK(m)],['Attestation du questionnaire de santé','Signée en ligne le 4 sept. 2026',x.health!=='manquant'],['Mandat de prélèvement SEPA','Signé le 2 sept. 2026',!x.pay.self],['Attestation de paiement pour le comité d’entreprise','Générée le 12 oct. 2026',true]].filter(function(d){return d[2]}).map(function(d){return '<div class="li click" data-a="dl">'+sq('acc','doc','sm')+'<div class="grow"><div class="t ellip">'+d[0]+'</div><div class="s">'+d[1]+'</div></div><div class="r mut">'+ICON('download','sm')+'</div></div>'}).join('')+'</div></div></div><div class="stack" style="--g:14px">'+dossier()+'<div class="note">'+ICON('shield','sm')+'<span>Stabl ne conserve pas le certificat médical lui-même, seulement la date de présentation et sa validité.</span></div></div></div>';
    if(t==='msg')return '<div class="clf-cols"><div class="card"><div class="ch"><h3>Conversation avec '+(m.minor?x.pay.name:m.first)+'</h3><span class="xs mut">E-mails et notes réunis</span></div><div class="cb stack" style="--g:8px" data-thread>'+msgs.map(function(g){return '<div class="clf-msg '+(g.me?'me':'')+'">'+E(g.t)+'<small>'+g.w+'</small></div>'}).join('')+'</div><form class="cf" data-msg><input class="in" placeholder="Écrire un message…"><button class="btn pri icon" title="Envoyer">'+ICON('send','sm')+'</button></form></div><div class="stack" style="--g:14px">'+notesCard()+'</div></div>';
    return '<div class="clf-cols"><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Consentements</h3><span class="xs mut">Modifiables aussi par l’adhérent</span></div><div class="list" style="padding:6px 0">'+[['Lettre d’information du club','Accordé le 2 sept. 2026',1],['Droit à l’image, site et réseaux du club',x.image?'Accordé le 2 sept. 2026':'Refusé le 2 sept. 2026',x.image],['Informations utiles en cas d’urgence','Allergies et personne à prévenir, visibles des seuls moniteurs',R(m.id,'urg',3)>0],['Partage de la progression avec les coachs extérieurs','Pauline Arnaud voit les bilans de séance',R(m.id,'cch',2)>0],['Offres des partenaires','Jamais transmis sans accord',0]].map(function(c){return '<div class="li"><div class="grow"><div class="t">'+c[0]+'</div><div class="s">'+c[1]+'</div></div>'+U.tog(c[2])+'</div>'}).join('')+'</div></div>'+
      '<div class="card"><div class="ch"><h3>Journal des accès</h3><span class="xs mut">30 derniers jours</span></div><div class="cb"><div class="tl">'+[['Aujourd’hui, 9 h 41','Claire Dumont a consulté la fiche'],['12 nov., 16 h 05','Manon Lemoine a modifié le mode de paiement'],['3 nov., 10 h 22','Export de la liste des licences (Claire Dumont)'],['2 nov., 18 h 40',(m.minor?x.pay.name:m.first)+' a mis à jour ses coordonnées']].map(function(a){return '<div class="ev"><div class="s b">'+a[1]+'</div><div class="xs mut">'+a[0]+'</div></div>'}).join('')+'</div></div></div></div>'+
     '<div class="stack" style="--g:14px"><div class="card pad stack" style="--g:10px"><b>Droits de la personne</b><p class="s mut">Les demandes sont tracées et traitées sous 30 jours.</p><button class="btn" data-a="rgpd-exp">'+ICON('download','sm')+'Exporter toutes ses données</button><button class="btn" data-a="rgpd-fix">'+ICON('edit','sm')+'Envoyer un lien de rectification</button><button class="btn danger" data-a="rgpd-del">'+ICON('eye_off','sm')+'Anonymiser la fiche</button><span class="xs mut">Les factures restent conservées 10 ans, sans le nom.</span></div>'+
      '<div class="card pad stack" style="--g:6px"><b class="s">Conservation</b>'+fact('Fiche et présences','3 ans après le départ')+fact('Pièces comptables','10 ans')+fact('Certificat médical','Jamais stocké')+'</div></div></div>'}
  el.innerHTML='<div class="stack" style="--g:14px"><div class="hrow hide-s"><button class="btn ghost sm" data-go="adherents">'+ICON('back','sm')+'Adhérents</button></div>'+
   '<div class="card clf-hero">'+U.av(m,'xl')+'<div class="grow" style="min-width:180px"><h1>'+nm(m)+'</h1><div class="s mut" style="margin-top:4px">'+ANS(m)+' · '+(m.minor?'mineur'+fe(m)+' · ':'')+'adhérent'+fe(m)+' depuis '+m.since+' · '+famName(m)+'</div><div class="hrow wrap" style="--g:6px;margin-top:10px"><span class="chip navy">'+(m.galop?'Galop '+m.galop:'Débutant')+'</span>'+(owner?'<span class="chip acc">Propriétaire</span>':'<span class="chip">'+fShort(m)+'</span>')+(m.licence==='en cours'?'<span class="chip acc dot">Licence 2027 en cours</span>':licOK(m)?'<span class="chip ok dot">Licence 2027</span>':'<span class="chip warn dot">Licence à renouveler</span>')+(m.balance<0?'<span class="chip bad">'+F.eur(m.balance)+'</span>':'')+'</div></div>'+
   '<div class="acts"><button class="btn icon clf-pin" data-a="pin" aria-pressed="'+isPin(m.id)+'" title="'+(isPin(m.id)?'Retirer des épinglés':'Épingler la fiche')+'">'+ICON('star')+'</button><button class="btn" data-a="msg">'+ICON('chat','sm')+'Écrire</button><button class="btn pri" data-a="'+(m.balance<0?'pay':'inv')+'">'+ICON(m.balance<0?'card':'invoice','sm')+(m.balance<0?'Encaisser '+F.eur(-m.balance):'Facturer')+'</button><button class="btn icon" data-a="more" title="Plus d’actions">'+ICON('more')+'</button></div></div>'+
   U.tabs(TABS,FS.tab,'data-ft')+'<div data-body class="fade">'+body()+'</div></div>';
  function setTab(t){FS.tab=t;$$('[data-ft]',el).forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-ft')===t)});var bd=$('[data-body]',el);bd.innerHTML=body();sw(bd);P.animate(bd)}
  function pay(){if(P.real()){P.go('facturation');P.toast('Ouvrez la facture pour enregistrer le règlement : le reçu part avec.',{icon:'info'});return}var due=-m.balance,sh=P.sheet({title:'Encaisser '+F.eur(due),icon:'card',body:'<p class="s mut" style="margin-bottom:12px">Solde dû par '+x.pay.name+'.</p><div class="stack" style="--g:8px">'+[['Terminal de carte','Le montant part sur le TPE de l’accueil','card'],['Lien de paiement','Envoyé par e-mail','link'],['Espèces ou chèque','Reçu envoyé par e-mail','wallet'],['Chèques-vacances ou Pass’Sport','Saisie du code ou du nombre de chèques','ticket'],['Étaler en 3 prélèvements','5 décembre, 5 janvier, 5 février','repeat']].map(function(o,i){return '<button class="cl-opt" data-manual data-pm="'+o[0]+'" aria-pressed="'+(i===0)+'">'+sq('acc',o[2])+'<div class="grow"><b class="s">'+o[0]+'</b><div class="xs mut">'+o[1]+'</div></div></button>'}).join('')+'</div>',foot:'<button class="btn pri lg block" data-ok>Encaisser '+F.eur(due)+'</button>'}),k='Terminal de carte';
    on(sh,'[data-pm]',function(b){k=b.getAttribute('data-pm');$$('[data-pm]',sh).forEach(function(z){z.setAttribute('aria-pressed',z===b)})});
    $('[data-ok]',sh).onclick=function(){var bal=m.balance;m.balance=0;inv.forEach(function(i){if(i.status==='en retard')i.status='payée'});sh.close();P.rerender();P.toast(F.eur(due)+' encaissés · '+k.toLowerCase()+', reçu envoyé',{icon:'checkc',undo:function(){m.balance=bal;P.rerender()}})}}
  el.addEventListener('click',function(e){var t=e.target,b;
    if(b=t.closest('[data-ft]')){setTab(b.getAttribute('data-ft'));return}
    if(b=t.closest('[data-tabgo]')){setTab(b.getAttribute('data-tabgo'));return}
    if(b=t.closest('[data-inv]')){var i=inv.filter(function(z){return z.id===b.getAttribute('data-inv')})[0];var sh=P.sheet({title:'Facture '+i.id,icon:'invoice',body:'<div class="card flat" style="padding:4px 14px">'+fact('Libellé',i.label)+fact('Émise le',F.dateY(i.date))+fact('Échéance',F.dateY(i.due))+fact('Montant TTC',F.eur(i.amount,true))+(i.id===LI.id&&i.status==='en retard'?fact('Déjà réglé',F.eur(LI.total-LI.left,true)+', acompte par carte')+fact('Reste à payer','<span class="badc">'+F.eur(LI.left,true)+'</span>'):'')+fact('Moyen de paiement',i.method)+fact('État',U.status(i.status))+'</div>',foot:'<button class="btn" data-pdf>'+ICON('download','sm')+'PDF</button>'+(i.status==='payée'?'<button class="btn" data-av>Créer un avoir</button>':'<button class="btn pri" data-rl>Envoyer une relance</button>')});
      $('[data-pdf]',sh).onclick=function(){if(P.invoicePdf)P.invoicePdf(i);else docPdf(i.id+'.pdf',$('.sb',sh),'Facture '+i.id,'Facture '+i.id+' téléchargée')};var a=$('[data-av]',sh);if(a)a.onclick=function(){sh.close();if(P.real()){P.go('facturation');P.toast('Créez l’avoir depuis la facture, dans Facturation.',{icon:'info'});return}P.toast('Avoir créé pour '+F.eur(i.amount))};var r=$('[data-rl]',sh);if(r)r.onclick=function(){sh.close();if(P.real()){P.relancer([i]).then(function(z){P.toast(P.relancerMsg(z),{icon:'send'})});return}P.toast('Relance envoyée à '+x.pay.name,{icon:'send'})};return}
    if(b=t.closest('.chk[data-id="sk"]')){setTimeout(function(){P.toast(b.getAttribute('aria-checked')==='true'?'Compétence validée, visible dans l’espace de '+m.first:'Validation retirée',{icon:'checkc'})},0);return}
    if(b=t.closest('.tog')){if(b.closest('[data-body]'))setTimeout(function(){P.toast('Consentement mis à jour et horodaté',{icon:'shield'})},0);return}
    if(b=t.closest('[data-a]')){var a2=b.getAttribute('data-a'),who=m.minor?x.pay.name:m.first;
      if(a2==='pin'){var pn=togglePin(m.id);b.setAttribute('aria-pressed',pn);b.title=pn?'Retirer des épinglés':'Épingler la fiche';P.toast(pn?nm(m)+' est épinglé'+fe(m)+' en tête des adhérents':nm(m)+' n’est plus épinglé'+fe(m),{icon:'star'});return}
      if(a2==='galop'){sheetGalop(m,function(){P.rerender()});return}
      if(a2==='msg')sheetMessage([m.id],'Bonjour '+(m.minor?x.pay.name.split(' ')[0]:m.first)+',\n\n');else if(a2==='inv')sheetInvoice([m.id]);else if(a2==='pay')pay();else if(a2==='enroll')sheetEnroll([m.id]);
      else if(a2==='relance'){if(P.real()){b.disabled=true;P.relancer(inv.filter(function(i){return i.status==='en retard'})).then(function(r){b.textContent=r.sent?'Relance envoyée':'Relancer';b.disabled=!!r.sent;P.toast(P.relancerMsg(r),{icon:'send'})});return}b.textContent='Relance envoyée';b.disabled=true;P.toast('Relance envoyée à '+x.pay.name+' par e-mail et SMS',{icon:'send'})}
      else if(a2==='credit'){x.rest+=owner?10:m.forfait==='f3'?10:1;P.rerender();P.toast(owner||m.forfait==='f3'?'Carte de 10 séances ajoutée et facturée':'Une séance de rattrapage créditée')}
      else if(a2==='welcome'){m.mailTo=m.email||x.pay.email;FS.msgs[m.id]=null;P.rerender();P.toast('Mail de bienvenue envoyé à '+m.mailTo,{icon:'mail'})}
      else if(a2==='askdoc'){b.outerHTML=U.chip('Demande envoyée','ok',true);P.toast('Demande envoyée à '+who,{icon:'send'})}
      else if(a2==='edit')P.sheet({title:'Modifier l’identité',icon:'edit',body:'<div class="stack" style="--g:12px"><div class="g2" style="--g:10px"><div class="field"><span>Prénom</span><input class="in" value="'+E(m.first)+'"></div><div class="field"><span>Nom</span><input class="in" value="'+E(m.last)+'"></div></div><div class="field"><span>Téléphone</span><input class="in" value="'+m.phone+'"></div><div class="field"><span>E-mail</span><input class="in" value="'+m.email+'"></div><div class="field"><span>Commune</span><input class="in" value="'+x.city+'"></div><span class="xs mut">Les modifications sont enregistrées au fur et à mesure.</span></div>'});
      else if(a2==='famadd')P.toast('Lien de rattachement envoyé à '+x.pay.name,{icon:'family'});else if(a2==='absent'){b.outerHTML=U.chip('Absence notée','warn',true);P.toast('Absence notée, un crédit de rattrapage est ouvert')}
      else if(a2==='exam')P.toast(m.first+' est inscrit'+fe(m)+' au passage des Galops du 2 janvier',{icon:'medal'});else if(a2==='upload')P.toast('Document ajouté au dossier',{icon:'upload'});else if(a2==='dl')docPdf('document-'+fname(nm(m))+'.pdf',document.querySelector('.sheet .sb'),'Document de '+nm(m),'Document téléchargé')
      else if(a2==='rgpd-exp')P.toast('Archive des données de '+m.first+' prête, lien envoyé à '+who,{icon:'download'});else if(a2==='rgpd-fix')P.toast('Lien de rectification envoyé à '+who,{icon:'send'})
      else if(a2==='rgpd-del'){var s2=P.sheet({title:'Anonymiser la fiche',icon:'eye_off',body:'<p class="s" style="margin-bottom:12px">Le nom, les coordonnées, les notes et les messages de '+nm(m)+' sont effacés. Les factures et les présences sont conservées sans identité, comme la loi le demande.</p><div class="note warn">'+ICON('alert','sm')+'<span>Cette action ne peut pas être annulée après 30 jours.</span></div>',foot:'<button class="btn ghost" data-c>Annuler</button><button class="btn danger" data-ok>Programmer l’anonymisation</button>'});$('[data-c]',s2).onclick=s2.close;$('[data-ok]',s2).onclick=function(){s2.close();P.toast('Anonymisation programmée dans 30 jours',{icon:'eye_off',undo:function(){P.toast('Anonymisation annulée',{icon:'refresh'})}})}}
      else if(a2==='more'){var s3=P.sheet({title:nm(m),icon:'user',body:'<div class="stack" style="--g:8px">'+[['enroll','Inscrire à une reprise ou à un stage','planning'],['inv','Créer une facture','invoice'],['lic','Prendre ou renouveler la licence FFE','shield'],['ct','Créer un contrat à signer','contract'],['card','Envoyer ses accès à l’espace adhérent','key'],['arch','Archiver l’adhérent','folder']].map(function(o){return '<button class="cl-opt" data-manual data-mo="'+o[0]+'">'+sq('acc',o[2])+'<b class="s grow">'+o[1]+'</b>'+ICON('right','sm')+'</button>'}).join('')+'</div>'});
        on(s3,'[data-mo]',function(z){var k=z.getAttribute('data-mo');if(k==='enroll')sheetEnroll([m.id]);else if(k==='inv')sheetInvoice([m.id]);else if(k==='lic'){s3.close();if(licOK(m))P.toast('La licence 2027 de '+m.first+' est déjà enregistrée',{icon:'shield'});else sheetLicences([m.id])}else if(k==='ct')P.go('contrats',{new:'1',party:m.id});else{s3.close();P.toast(k==='card'?'Accès envoyés à '+who:'Adhérent archivé, ses données restent consultables',{icon:k==='card'?'key':'folder'})}})}
      return}
  });
  el.addEventListener('submit',function(e){e.preventDefault();var f2=e.target,inp=$('input',f2),v=inp.value.trim();if(!v){inp.focus();return}
    if(f2.hasAttribute('data-note')){notes.push({t:v,w:'Claire Dumont · à l’instant'});P.toast('Note ajoutée, visible de l’équipe seulement',{icon:'lock'})}else{msgs.push({me:1,t:v,w:'À l’instant'});P.toast('Message envoyé',{icon:'send'})}
    setTab(FS.tab)});
 }});

/* =====================================================================
   PENSIONS ET DEMI-PENSIONS
   ===================================================================== */
P.css(`
.clp-plan{padding:16px;display:flex;flex-direction:column;gap:10px;text-align:left;cursor:pointer;transition:box-shadow var(--t-2),transform var(--t-2) var(--e-out)}
.clp-plan .chip{flex:none}.clp-plan .hrow.sp{align-items:flex-start;gap:8px}
.clp-plan:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--line-2),var(--shadow-2)}
.clp-plan .pr{font:700 26px/1 var(--f-display);letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.clp-plan .pr small{font:600 13px var(--f-text);color:var(--mut);letter-spacing:0;margin-left:3px}
.clp-plan ul{list-style:none;margin:0;padding:0;display:grid;gap:5px;font-size:13px;color:var(--ink-2)}
.clp-plan li{display:flex;gap:7px;align-items:flex-start}
.clp-plan li svg.i{color:var(--acc);width:14px;height:14px;margin-top:2px}
.clp-cols{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:14px;align-items:start}
.clp-cols.b{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)}
.clp-tbl .cla-id small{white-space:normal}.clp-tbl td{vertical-align:middle}
.clp-xc{display:block;white-space:nowrap;font-size:13px;color:var(--mut);font-weight:400}
.clp-tot td{background:var(--surface-2);font-weight:700}
.clp-hb{display:flex;gap:12px;align-items:center;padding:14px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer;text-align:left;width:100%;transition:box-shadow var(--t-2),background var(--t-2)}
.clp-hb:hover{background:var(--surface-2)}
.clp-hb[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--acc);background:var(--acc-pale)}
.clp-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.clp-cal .hd{font-size:13px;font-weight:600;color:var(--mut);text-align:center;padding-bottom:2px;letter-spacing:.04em;text-transform:uppercase}
.clp-d{aspect-ratio:1/1;min-height:52px;border-radius:11px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:7px 8px;font-size:13px;font-weight:600;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);color:var(--ink-2);transition:transform var(--t-1) var(--e-out),background var(--t-2),color var(--t-2);position:relative}
.clp-d:active{transform:scale(.95)}
.clp-d small{font-size:13px;font-weight:600;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.clp-d.o{background:var(--navy);color:var(--navy-ink);box-shadow:none}
.clp-d.r{background:var(--acc);color:var(--acc-ink);box-shadow:none}
.clp-d.k{background:var(--acc-pale);color:var(--acc);box-shadow:inset 0 0 0 1.5px var(--acc-line)}
.clp-d.z small{color:var(--mut)}
.clp-d.td::after{content:"";position:absolute;top:8px;right:8px;width:6px;height:6px;border-radius:50%;background:currentColor}
.clp-d.past{opacity:.45}
.clp-d.flip{animation:clpflip var(--t-3) var(--e-spring)}
@keyframes clpflip{from{transform:scale(.8)}}
.clp-of{padding:16px;display:flex;flex-direction:column;gap:12px}
.clp-of.add{box-shadow:inset 0 0 0 1.5px var(--line-2);background:transparent;border-style:dashed;align-items:center;justify-content:center;text-align:center;color:var(--mut);cursor:pointer;min-height:180px;border-radius:var(--r-lg);transition:background var(--t-2)}
.clp-of.add:hover{background:var(--surface)}
.clp-ap{padding:14px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);display:flex;flex-direction:column;gap:12px}
.clp-ap.best{box-shadow:inset 0 0 0 1.5px var(--acc)}
.clp-cr{display:grid;grid-template-columns:64px minmax(0,1fr) 46px;gap:6px 10px;align-items:center;font-size:13px}
.clp-cr .bar>i{animation:clpgrow .9s var(--e-out) both}
@keyframes clpgrow{from{width:0}}
.clp-rk{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 13px var(--f-display);background:var(--bg-2);color:var(--ink-2);flex:none}
@container main (max-width:1100px){.clp-cols,.clp-cols.b{grid-template-columns:minmax(0,1fr)}}
@container main (max-width:760px){.clp-plans{display:flex;overflow-x:auto;gap:10px;margin:0 -16px;padding:2px 16px}.clp-plans .clp-plan{flex:0 0 228px}.clp-d{min-height:46px;padding:5px 6px;border-radius:9px}.clp-d small{font-size:13px}.clp-cal{gap:4px}}
`);
var PEN={},PS={tab:'pens',billed:false,dp:'dp1',cal:{},wait:{},trial:{},kept:{o1:'m019'},co:null};
var NBOX=46;function freeBoxes(){return Math.max(0,NBOX-D.horses.length)}
/* copropriété : parts et facture au prorata */
function coCand(ow){return D.members.filter(function(m){return !m.minor&&m.id!==ow&&m.id!=='m001'&&m.id!=='m019'&&m.forfait!=='f5'})[3]}
function coOf(h){if(!PS.coInit){PS.coInit=1;var H=ownersH();if(!H.some(function(x){return x.coowners&&x.coowners.length>1})){var ch=H.filter(function(x){return x.id!=='h01'})[1]||H[0];if(ch)ch.coowners=[{id:ch.owner,share:60},{id:coCand(ch.owner).id,share:40}]}}var c=h.coowners;return c&&c.length>1&&c.every(function(x){return D.member(x.id)})?c:null}
function pens(h){if(PEN[h.id])return PEN[h.id];var r=R(h.id,'plan',10),pn=h.id==='h01'?'pc':r<6?'pc':r<8?'pp':r<9?'pt':'pb',x={};
  D.pensionExtras.forEach(function(e){var q=R(h.id,e.id,10);x[e.id]=e.id==='pad'?(pn==='pb'?8+q:q<4?q+2:0):e.id==='couv'?(q<5?10+q*2:0):e.id==='dou'?(q<3?q+1:0):e.id==='trav'?(pn==='pt'?0:q<3?q+1:0):e.id==='long'?(q<3?q+2:0):(q<2?5+q:0)});
  if(h.id==='h01')x={pad:6,couv:14,dou:2,trav:2,long:0,soin:0};
  return PEN[h.id]={plan:pn,x:x}}
function planOf(id){return D.pensionPlans.filter(function(p){return p.id===id})[0]}
function xTot(p){return sum(D.pensionExtras,function(e){return p.x[e.id]*e.price})}
function pTot(h){var p=pens(h);return planOf(p.plan).price+xTot(p)}
function ownersH(){return D.horses.filter(function(h){return h.owner})}
var DW7=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],DWL=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
var APC={};
function applicants(o){if(APC[o.id])return APC[o.id];var minG=+(o.level.match(/\d/)||[4])[0],busy=D.halfboard.map(function(d){return d.rider}),want=o.id==='o1'?['Mar','Sam']:o.id==='o3'?['Sam','Dim']:['Mer','Sam'];
  var pool=D.members.filter(function(m){return m.forfait!=='f5'&&m.age>=13&&m.galop>=minG-1&&busy.indexOf(m.id)<0}).sort(function(a,b){return R(a.id,o.id,1000)-R(b.id,o.id,1000)}).slice(0,o.applicants-(o.id==='o1'?1:0));
  if(o.id==='o1')pool.unshift(D.member('m019'));
  var PAT=[['Mar','Sam'],['Mer','Sam'],['Sam','Dim'],['Mar','Jeu'],['Lun','Sam'],['Ven','Dim']],MSG=['Je monte depuis dix ans et je cherche un cheval à suivre toute l’année.','Disponible aussi pendant les vacances scolaires, je peux aider aux soins.','J’aimerais sortir en concours Club avec un cheval que je connais bien.','Je reprends après une pause, je cherche surtout de la régularité.','Je peux venir en plus un soir de semaine si besoin.'];
  return APC[o.id]=pool.map(function(m,i){var d=m.id==='m019'?['Mar','Sam']:PAT[R(m.id,o.id+'d',PAT.length)],b=o.price+(m.id==='m019'?0:[-40,-25,-10,0,10][R(m.id,o.id+'b',5)]),ov=d.filter(function(z){return want.indexOf(z)>=0}).length;
    var sl=m.galop>=minG?100:55,sd=ov/2*100,sb=b>=o.price?100:Math.max(40,100-(o.price-b)*2);
    return {m:m,days:d,budget:b,sl:sl,sd:sd,sb:sb,score:Math.round(.45*sl+.35*sd+.2*sb),msg:MSG[R(m.id,'msg',MSG.length)],minG:minG,ov:ov}}).sort(function(a,b){return b.score-a.score})}

function sheetPension(h){var p=pens(h),ow=D.member(h.owner);
  var sh=P.sheet({title:h.name,icon:'horse',body:function(b){b.innerHTML='<div class="hrow" style="--g:12px;margin-bottom:14px">'+U.hav(h,'lg')+'<div class="grow"><b>'+h.name+' · box '+h.box+'</b><div class="s mut">Propriétaire : '+nm(ow)+'</div></div><button class="btn sm" data-go="cheval" data-id="'+h.id+'">Fiche du cheval</button></div>'+
    '<div class="field"><span>Formule de pension</span><select class="in" data-plan>'+D.pensionPlans.map(function(q){return '<option value="'+q.id+'"'+(q.id===p.plan?' selected':'')+'>'+q.name+' · '+F.eur(q.price)+' par mois</option>'}).join('')+'</select></div>'+
    '<div class="cl-sub">Prestations à la carte de novembre</div><div class="card flat list">'+D.pensionExtras.map(function(e){return '<div class="li">'+sq('acc',e.icon,'sm')+'<div class="grow"><div class="t">'+e.name+'</div><div class="s">'+F.eur(e.price)+' l’unité</div></div><div class="r"><span class="cl-qty"><button data-q="'+e.id+'" data-d="-1" title="Retirer">'+ICON('minus','sm')+'</button><b data-v="'+e.id+'">'+p.x[e.id]+'</b><button data-q="'+e.id+'" data-d="1" title="Ajouter">'+ICON('plus','sm')+'</button></span></div></div>'}).join('')+'</div>'+
    '<div class="card soft" style="padding:14px;margin-top:14px"><div class="cl-f"><span>Pension</span><b class="num" data-t1></b></div><div class="cl-f"><span>Prestations à la carte</span><b class="num" data-t2></b></div><div class="cl-f"><span style="color:var(--ink);font-weight:600">Total de novembre</span><b class="num l" data-t3></b></div></div>'+
    '<div class="cl-sub">Copropriété</div><div data-co></div><p class="xs mut" style="margin-top:10px">Les soigneurs ajoutent ces prestations depuis leur téléphone au moment où ils les font. Le propriétaire les voit dans son espace.</p>';up()},
   foot:'<button class="btn" data-ct>'+ICON('contract','sm')+'Contrat de pension</button><button class="btn pri" data-ok>Enregistrer</button>'});
  function coDraw(){var co=coOf(h),z=$('[data-co]',sh),t=pTot(h);if(!z)return;z.innerHTML=co?'<div class="card flat list">'+co.map(function(c,i){var m=D.member(c.id);return '<div class="li">'+U.av(m,'sm')+'<div class="grow"><div class="t">'+nm(m)+'</div><div class="s">'+c.share+' % des parts · '+(i===0?'propriétaire principal':'copropriétaire')+'</div></div><b class="num s">'+F.eur(Math.round(t*c.share)/100)+'</b></div>'}).join('')+'</div><div class="hrow sp wrap" style="margin-top:10px;--g:8px"><span class="xs mut">Répartition des parts</span>'+(co.length===2?U.seg([['50','50 / 50'],['60','60 / 40'],['70','70 / 30']],String(co[0].share),'data-cs'):'<b class="s num">'+co.map(function(c){return c.share}).join(' / ')+'</b>')+'</div><p class="xs mut" style="margin-top:8px">Chaque copropriétaire reçoit sa facture au prorata de ses parts, pension et prestations comprises.</p>':'<div class="card flat" style="padding:12px 14px"><div class="hrow sp" style="--g:10px"><div><b class="s">Un seul propriétaire</b><div class="xs mut">Ajoutez un copropriétaire pour partager la facture au prorata.</div></div><button class="btn sm" data-coadd>'+ICON('plus','sm')+'Ajouter</button></div></div>'}
  function up(){coDraw();$('[data-t1]',sh).textContent=F.eur(planOf(p.plan).price);$('[data-t2]',sh).textContent=F.eur(xTot(p));$('[data-t3]',sh).textContent=F.eur(pTot(h))}
  on(sh,'[data-cs]',function(b){var co=coOf(h),v=+b.getAttribute('data-cs');co[0].share=v;co[1].share=100-v;coDraw();P.toast('Parts de '+h.name+' : '+v+' / '+(100-v),{icon:'percent'})});
  on(sh,'[data-coadd]',function(){coOf(h);var c=coCand(h.owner);h.coowners=[{id:h.owner,share:50},{id:c.id,share:50}];coDraw();P.toast(nm(c)+' ajouté'+fe(c)+' comme copropriétaire, à parts égales',{icon:'family'})});
  on(sh,'[data-q]',function(b){var k=b.getAttribute('data-q');p.x[k]=Math.max(0,p.x[k]+(+b.getAttribute('data-d')));$('[data-v="'+k+'"]',sh).textContent=p.x[k];up()});
  $('[data-plan]',sh).onchange=function(){p.plan=this.value;up()};
  $('[data-ct]',sh).onclick=function(){P.go('contrats',{new:'1',party:h.owner,horse:h.id,tpl:'Pension complète'})};
  $('[data-ok]',sh).onclick=function(){sh.close();P.rerender();P.toast('Pension de '+h.name+' mise à jour : '+F.eur(pTot(h)))}}
function sheetPlan(q){var n=ownersH().filter(function(h){return pens(h).plan===q.id}).length;
  var sh=P.sheet({title:q.name,icon:q.icon,body:'<div class="g2" style="--g:10px"><div class="field"><span>Prix mensuel TTC</span><input class="in num" value="'+q.price+' €"></div><div class="field"><span>TVA</span><select class="in"><option>Ventilée : 5,5 % et 20 %</option><option>20 %</option></select></div></div><div class="cl-sub">Compris dans la formule</div><div class="card flat list">'+q.inc.map(function(i){return '<div class="li"><div class="grow t" style="font-weight:500">'+i+'</div>'+U.tog(true)+'</div>'}).join('')+'</div><div class="cl-sub">Refacturé en plus, à la carte</div><div class="card flat list">'+D.pensionExtras.map(function(e){return '<div class="li"><div class="grow t" style="font-weight:500">'+e.name+'</div><span class="s mut num">'+F.eur(e.price)+'</span>'+U.tog(!(q.id==='pt'&&e.id==='trav'))+'</div>'}).join('')+'</div><div class="note" style="margin-top:14px">'+ICON('info','sm')+'<span>'+pl(n,'cheval est','chevaux sont')+' dans cette formule. Un changement de prix s’applique au prochain mois et les propriétaires sont prévenus 30 jours avant.</span></div>',foot:'<button class="btn pri" data-ok>Enregistrer la formule</button>'});
  $('[data-ok]',sh).onclick=function(){sh.close();P.toast('Formule « '+q.name+' » enregistrée')}}
function sheetBill(){var H=ownersH(),tot=sum(H,pTot),ex=sum(H,function(h){return xTot(pens(h))}),ows={};H.forEach(function(h){ows[h.owner]=1});var n=Object.keys(ows).length,CO=H.filter(function(h){return coOf(h)}),nCo=sum(CO,function(h){return coOf(h).length-1});n+=nCo;
  var sh=P.sheet({title:'Facturer les pensions de novembre',icon:'invoice',body:'<div class="card flat" style="padding:4px 14px">'+fact('Chevaux en pension',H.length)+fact('Factures, une par propriétaire',n)+(CO.length?fact('Dont copropriété',CO.map(function(h){return h.name+', '+coOf(h).map(function(c){return c.share}).join(' / ')}).join(' ; ')):'')+fact('Pensions',F.eur(tot-ex))+fact('Prestations à la carte',F.eur(ex))+fact('Total TTC',F.eur(tot))+'</div><div class="cl-sub">Règlement</div><div class="card flat list"><div class="li">'+sq('acc','bank','sm')+'<div class="grow"><div class="t">'+(n-3)+' propriétaires en prélèvement SEPA</div><div class="s">Débit le 5 décembre, préavis envoyé avec la facture</div></div></div><div class="li">'+sq('acc','link','sm')+'<div class="grow"><div class="t">3 propriétaires par carte ou virement</div><div class="s">Lien de paiement dans l’e-mail, relance automatique à J+7</div></div></div></div><div class="note" style="margin-top:14px">'+ICON('doc','sm')+'<span>Chaque facture détaille la pension et chaque prestation à la carte, avec la date et le nom du soigneur.</span></div>',
   foot:'<button class="btn" data-pv>Aperçu d’une facture</button><button class="btn pri" data-ok>'+ICON('send','sm')+'Créer et envoyer '+n+' factures</button>'});
  $('[data-pv]',sh).onclick=function(){P.toast('Aperçu ouvert : pension d’Ulysse de la Roche, '+F.eur(pTot(D.horse('h01'))),{icon:'eye'})};
  $('[data-ok]',sh).onclick=function(){PS.billed=true;sh.close();P.rerender();P.toast(n+' factures de pension envoyées pour '+F.eur(tot),{icon:'checkc',undo:function(){PS.billed=false;P.rerender()}})}}
function sheetMatch(o){var h=D.horse(o.horse),A=applicants(o),ow=D.member(h.owner);
  var sh=P.sheet({title:'Candidats pour '+h.name,icon:'swap',wide:true,body:function(b){draw(b)}});
  function draw(b){var kept=PS.kept[o.id];b.innerHTML='<div class="hrow wrap" style="--g:6px;margin-bottom:14px"><span class="chip lg">'+o.days+'</span><span class="chip lg">'+o.level+'</span><span class="chip lg num">'+F.eur(o.price)+' par mois</span><span class="chip line lg">Propriétaire : '+nm(ow)+'</span></div>'+
    '<p class="s mut" style="margin-bottom:14px">Stabl classe les candidats selon le niveau demandé, les jours souhaités et le budget. Vous gardez la main sur le choix, avec le propriétaire.</p><div class="stack" style="--g:10px">'+
    A.map(function(a,i){var m=a.m,tr=PS.trial[o.id+m.id],isK=kept===m.id;return '<div class="clp-ap'+(i===0?' best':'')+'"><div class="hrow" style="--g:12px">'+U.av(m,'lg')+'<div class="grow"><div class="b">'+nm(m)+(i===0?' <span class="chip acc" style="margin-left:4px">Meilleur accord</span>':'')+'</div><div class="s mut">'+ANS(m)+' · Galop '+m.galop+' · au club depuis '+m.since+'</div></div>'+U.ring(a.score,a.score+'',a.score>=85?'var(--ok)':a.score>=65?'var(--acc)':'var(--warn)',52)+'</div>'+
      '<div class="clp-cr"><span class="mut">Niveau</span>'+U.bar(a.sl,a.sl===100?'var(--ok)':'var(--warn)')+'<b class="num" style="text-align:right">G'+m.galop+'</b><span class="mut">Jours</span>'+U.bar(a.sd,a.sd===100?'var(--ok)':a.sd?'var(--warn)':'var(--bad)')+'<b style="text-align:right;white-space:nowrap">'+a.days.join(', ')+'</b><span class="mut">Budget</span>'+U.bar(a.sb,a.sb===100?'var(--ok)':'var(--warn)')+'<b class="num" style="text-align:right">'+a.budget+' €</b></div>'+
      '<div class="s mut">« '+a.msg+' »</div><div class="hrow wrap" style="--g:6px">'+(isK?'<span class="chip ok dot lg">Retenu'+fe(m)+', avenant de renouvellement en signature</span><button class="btn sm" data-go="contrats" data-p-open="ct2">Voir le contrat</button>':(tr?'<span class="chip acc dot lg">Essai proposé le samedi 21 novembre à 14 h</span>':'<button class="btn sm pri" data-trial="'+m.id+'">'+ICON('calendar_add','sm')+'Proposer un essai</button>')+'<button class="btn sm" data-keep="'+m.id+'">Retenir et créer le contrat</button><button class="btn sm ghost" data-wr="'+m.id+'">'+ICON('chat','sm')+'Écrire</button>')+'</div></div>'}).join('')+'</div>';P.animate(b)}
  on(sh,'[data-trial]',function(b){var m=D.member(b.getAttribute('data-trial'));PS.trial[o.id+m.id]=1;draw($('.sb',sh));P.toast('Essai proposé à '+m.first+' et à '+ow.first+' : samedi 21 novembre à 14 h',{icon:'calendar_add'})});
  on(sh,'[data-wr]',function(b){sheetMessage([b.getAttribute('data-wr')],'Bonjour {prénom},\n\nVotre candidature pour la demi-pension de '+h.name+' a retenu notre attention.\n\n')});
  on(sh,'[data-keep]',function(b){P.go('contrats',{new:'1',party:b.getAttribute('data-keep'),horse:h.id,tpl:'Demi-pension',amount:o.price})})}
function sheetOffer(){var H=ownersH(),sh=P.sheet({title:'Publier une annonce de demi-pension',icon:'plus',body:'<div class="stack" style="--g:12px"><div class="field"><span>Cheval</span><select class="in">'+H.map(function(h){return '<option>'+h.name+' · '+nm(D.member(h.owner))+'</option>'}).join('')+'</select></div><div class="field"><span>Jours proposés</span><div class="hrow wrap" style="--g:6px">'+DW7.map(function(d,i){return '<button class="tag" aria-pressed="'+(i===2||i===5)+'">'+d+'</button>'}).join('')+'</div></div><div class="g2" style="--g:10px"><div class="field"><span>Niveau minimum</span><select class="in"><option>Galop 4</option><option selected>Galop 5</option><option>Galop 6</option><option>Galop 7</option></select></div><div class="field"><span>Prix par mois</span><input class="in num" value="160 €"></div></div><div class="field"><span>Mot du propriétaire</span><textarea class="in" rows="3">Cheval franc et bien dans sa tête, à l’aise en extérieur.</textarea></div><div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">Visible par les adhérents du club</b><div class="xs mut">Dans leur espace, rubrique Demi-pension</div></div>'+U.tog(true)+'</div></div><div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">Visible sur la page publique</b><div class="xs mut">Les cavaliers extérieurs peuvent candidater</div></div>'+U.tog(false)+'</div></div></div>',foot:'<button class="btn pri" data-ok>Publier l’annonce</button>'});
  $('[data-ok]',sh).onclick=function(){sh.close();P.toast('Annonce publiée, le propriétaire est prévenu',{icon:'checkc'})}}

/* ---------- Club réel : pensions tirées des chevaux de propriétaires et de leurs contrats ---------- */
var MOL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function penCt(h){return D.contracts.filter(function(c){return c.horse===h.id&&c.party===h.owner&&c.status!=='résilié'}).sort(function(a,b){return (b.status==='signé')-(a.status==='signé')})[0]}
/* nature de la ligne (et donc taux de TVA) : celle du forfait de pension du club (20 % par défaut, 5,5 % si le club l'a réglé ainsi) */
function penCat(){var f=(D.forfaits||[]).filter(function(x){return x.kind==='pension'})[0];return f&&+f.vat===5.5?'boarding':'boarding_std'}
function penPrice(h){var c=penCt(h);return +h.pension||(c&&+c.amount)||0}
function pensionsLive(el,ctx){var H=ownersH(),ows={};H.forEach(function(h){ows[h.owner]=1});var nOw=Object.keys(ows).length,boxes=+D.club.boxes||0,used=D.horses.filter(function(h){return h.box}).length,free=Math.max(0,boxes-used),
    tot=sum(H,penPrice),mo=MOL[D.day(0).getMonth()],W=D.boxWait||[],O=D.halfboardOffers||[],mob=ctx.mobile,noPrice=H.filter(function(h){return !penPrice(h)}).length;
  if(['pens','demi','match','wait'].indexOf(PS.tab)<0)PS.tab='pens';
  var h=U.ph('Pensions et demi-pensions',pl(H.length,'cheval','chevaux')+' de '+pl(nOw,'propriétaire')+' · '+pl(D.halfboard.length,'demi-pension')+' en cours'+(boxes?' · '+pl(free,'box libre','boxes libres'):''),
    '<button class="btn" data-a="newct">'+ICON('contract','sm')+'Créer un contrat</button><button class="btn pri" data-a="bill"'+(tot?'':' disabled title="Indiquez d’abord le montant des pensions"')+'>'+ICON('invoice','sm')+'Facturer '+mo+'</button>');
  h+=hks([hk({dom:'argent',tint:true,illu:'foin',mob:mob,icon:'invoice',lab:'Pensions de '+mo,val:F.eur(tot),sub:noPrice?pl(noPrice,'pension sans montant','pensions sans montant'):pl(nOw,'propriétaire'),attr:' data-pj="pens"'}),
    hk({dom:'chevaux',icon:'stable',lab:'Boxes libres',val:boxes?'<span data-count="'+free+'">'+free+'</span><small>/'+boxes+'</small>':'–',sub:boxes?pl(W.length,'demande','demandes')+' en attente':'Nombre de boxes à renseigner',attr:' data-pj="wait"'}),
    hk({dom:'cavaliers',icon:'family',lab:'Demi-pensions',val:'<span data-count="'+D.halfboard.length+'">'+D.halfboard.length+'</span>',sub:'en cours',attr:' data-pj="demi"'}),
    hk({dom:'cavaliers',icon:'horse',lab:'Chevaux en pension',val:'<span data-count="'+H.length+'">'+H.length+'</span>',sub:pl(O.length,'annonce publiée','annonces publiées'),attr:' data-pj="match"'})],mob);
  h+=U.tabs([['pens','Pensions du mois'],['demi','Demi-pensions'],['match','Annonces'],['wait','Liste d’attente · '+W.length]],PS.tab,'data-pt')+'<div data-body style="margin-top:16px"></div>';
  el.innerHTML=h;el.classList.add('cl-pg');
  function emptyCard(i,t,s,b){return '<div class="card">'+U.empty(i,t,s,b||'')+'</div>'}
  function tPens(){if(!H.length)return emptyCard('owner','Aucun cheval de propriétaire','Ajoutez un cheval de propriétaire pour suivre sa pension et la facturer chaque mois.','<button class="btn pri sm" data-a="addh">'+ICON('plus','sm')+'Ajouter un cheval</button>');
    return '<div class="card rise"><div class="ch" style="padding-bottom:12px"><div><h3>Pensions de '+mo+'</h3><div class="xs mut">Montant mensuel du contrat de pension, ou saisi sur la fiche du cheval</div></div></div>'+
      '<div class="tw" style="border-radius:0;border-top:1px solid var(--line)"><table class="tbl clp-tbl"><thead><tr><th>Cheval et propriétaire</th><th>Contrat</th><th class="n">Pension</th></tr></thead><tbody>'+H.map(function(x){var c=penCt(x),p=penPrice(x);return '<tr class="click" data-ph="'+x.id+'"><td><div class="cla-id">'+U.hav(x)+'<div><b>'+E(x.name)+'</b><small>'+(x.box?E(x.box)+' · ':'')+E(nm(D.member(x.owner)))+'</small></div></div></td><td>'+(c?'<span class="chip">'+E(c.title)+'</span> '+U.status(c.status):'<span class="mut s">Aucun contrat</span>')+'</td><td class="n">'+(p?'<b class="num">'+F.eur(p)+'</b>':'<button class="btn sm" data-ph="'+x.id+'">Indiquer le montant</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'+
      '<div class="cf"><span class="s mut grow"><b class="num" style="color:var(--ink)">'+F.eur(tot)+'</b> à facturer pour '+mo+'</span></div></div>'}
  function tDemi(){if(!D.halfboard.length)return emptyCard('family','Aucune demi-pension en cours','Créez un contrat de demi-pension entre un propriétaire et un cavalier : il apparaîtra ici.','<button class="btn pri sm" data-a="newdp">'+ICON('contract','sm')+'Créer un contrat de demi-pension</button>');
    return '<div class="stack rise" style="--g:10px">'+D.halfboard.map(function(d){var x=D.horse(d.horse),rd=D.member(d.rider);return '<div class="clp-hb">'+(x?U.hav(x,'lg'):'')+'<div class="grow"><div class="b ellip">'+E(x?x.name:'Cheval')+'</div><div class="xs mut ellip">'+E(rd?nm(rd):'')+(d.days&&d.days.length?' · '+E([].concat(d.days).join(' et ')):'')+(d.since?' · depuis '+F.dateY(d.since):'')+'</div></div><div style="text-align:right;flex:none">'+(d.price?'<b class="num s">'+F.eur(d.price)+'</b>':'')+(d.status?'<div style="margin-top:4px">'+U.status(d.status)+'</div>':'')+'</div></div>'}).join('')+'</div>'}
  function tMatch(){if(!O.length)return emptyCard('swap','Aucune annonce de demi-pension','Publiez une annonce pour un cheval : les cavaliers du club la voient dans leur espace.');
    return '<div class="g3 rise">'+O.map(function(o){var x=D.horse(o.horse);return '<div class="card clp-of"><div class="hrow" style="--g:12px">'+(x?U.hav(x,'lg'):'')+'<div class="grow"><b class="ellip" style="display:block">'+E(x?x.name:'')+'</b></div></div><div class="hrow wrap" style="--g:6px">'+(o.days?'<span class="chip">'+E(o.days)+'</span>':'')+(o.level?'<span class="chip">'+E(o.level)+'</span>':'')+(o.price?'<span class="chip num">'+F.eur(o.price)+' / mois</span>':'')+'</div><p class="s mut grow">'+E(o.note||'')+'</p></div>'}).join('')+'</div>'}
  function tWait(){if(!W.length)return emptyCard('stable','Aucune demande de pension en attente','Les demandes de box reçues par le club s’afficheront ici, de la plus ancienne à la plus récente.');
    return '<div class="card rise" style="border-top:1px solid var(--line)">'+W.map(function(w,i){return '<div class="cl-row" style="cursor:default"><span class="clp-rk">'+(i+1)+'</span><div class="grow"><div class="b s">'+E(w.name||'')+(w.horse?' <span class="mut" style="font-weight:500">· '+E(w.horse)+'</span>':'')+'</div><div class="xs mut">'+(w.from?'Dès le '+F.dateY(w.from):'')+(w.note?' · '+E(w.note):'')+'</div></div></div>'}).join('')+'</div>'}
  function body(){var b=$('[data-body]',el);b.innerHTML={pens:tPens,demi:tDemi,match:tMatch,wait:tWait}[PS.tab]();P.animate(b)}
  body();
  el.onclick=function(e){var t=e.target,b;
    if(b=t.closest('[data-pt]')){PS.tab=b.getAttribute('data-pt');body();sw($('[data-body]',el));return}
    if(b=t.closest('[data-pj]')){PS.tab=b.getAttribute('data-pj');P.$$('.tabs [data-pt]',el).forEach(function(x){x.setAttribute('aria-selected',x.getAttribute('data-pt')===PS.tab)});body();return}
    if(b=t.closest('[data-ph]')){penSheet(D.horse(b.getAttribute('data-ph')));return}
    if(b=t.closest('[data-a]')){var a=b.getAttribute('data-a');if(b.disabled)return;
      if(a==='newct')P.go('contrats',{new:'1',tpl:'Pension complète'});else if(a==='newdp')P.go('contrats',{new:'1',tpl:'Demi-pension'});
      else if(a==='addh'){if(window.PL&&PL.forms)PL.forms.horse()}else if(a==='bill')billLive(H,mo)}}}
function penSheet(h){if(!h)return;var c=penCt(h);
  var sh=P.sheet({title:'Pension de '+h.name,icon:'owner',body:'<div class="stack" style="--g:14px"><div class="hrow" style="--g:12px">'+U.hav(h,'lg')+'<div class="grow"><b>'+E(h.name)+(h.box?' · box '+E(h.box):'')+'</b><div class="s mut">Propriétaire : '+E(nm(D.member(h.owner)))+'</div></div></div>'+
    '<label class="field"><span>Montant mensuel TTC</span><input class="in num" id="pn-p" inputmode="decimal" value="'+(penPrice(h)||'')+'" placeholder="480"></label>'+
    (c?'<div class="note">'+ICON('contract','sm')+'<span>Contrat : '+E(c.title)+(c.amount?', '+F.eur(c.amount)+' par mois':'')+'.</span></div>':'<div class="note warn">'+ICON('contract','sm')+'<span>Aucun contrat de pension pour ce cheval.</span></div>')+'</div>',
    foot:'<button class="btn" data-ct>'+ICON('contract','sm')+'Contrat de pension</button><button class="btn pri" data-ok>Enregistrer</button>'});
  $('[data-ct]',sh).onclick=function(){sh.close();P.go('contrats',{new:'1',party:h.owner,horse:h.id,tpl:'Pension complète'})};
  $('[data-ok]',sh).onclick=function(){var v=parseFloat(String($('#pn-p',sh).value).replace(',','.'));if(!(v>0)){$('#pn-p',sh).focus();return}h.pension=v;sh.close();P.rerender();P.toast('Pension de '+h.name+' : '+F.eur(v)+' par mois',{icon:'checkc'})}}
function billLive(H,mo){var by={};H.forEach(function(h){var p=penPrice(h);if(!p)return;(by[h.owner]=by[h.owner]||[]).push([h,p])});var ids=Object.keys(by),tot=sum(ids,function(k){return sum(by[k],function(a){return a[1]})});
  var sh=P.sheet({title:'Facturer les pensions de '+mo,icon:'invoice',body:'<div class="card flat" style="padding:4px 14px">'+ids.map(function(k){return fact(E(nm(D.member(k))),F.eur(sum(by[k],function(a){return a[1]})))}).join('')+fact('<b>Total TTC</b>','<b>'+F.eur(tot)+'</b>')+'</div><p class="s mut" style="margin-top:12px">Une facture brouillon est préparée par propriétaire. Vous la vérifiez et l’émettez depuis Facturation.</p>',
    foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>'+ICON('invoice','sm')+'Préparer '+pl(ids.length,'facture')+'</button>'});
  $('[data-x2]',sh).onclick=sh.close;
  $('[data-ok]',sh).onclick=function(){var b=this;b.disabled=true;var due=new Date(D.day(0));due.setDate(due.getDate()+10);
    var jobs=ids.map(function(k){return window.PL&&PL.post?PL.post('/api/invoices',{customer_ref:k,label:'Pension de '+mo,due_date:D.iso(due),lines:by[k].map(function(a){return {label:'Pension de '+a[0].name+', '+mo,unit_price:Math.round(a[1]*100),category:penCat()}})}):Promise.reject(new Error('hors ligne'))});
    Promise.all(jobs.map(function(p){return p.then(function(){return 1},function(){return 0})})).then(function(r){var ok=sum(r);sh.close();if(PL.loadInvoices)PL.loadInvoices().then(function(){P.rerender()}).catch(function(){});
      P.toast(ok===ids.length?pl(ok,'facture brouillon préparée','factures brouillons préparées')+' pour '+F.eur(tot):ok+' facture'+(ok>1?'s':'')+' sur '+ids.length+' préparée'+(ok>1?'s':'')+'. Réessayez pour les autres.',{icon:ok?'checkc':'alert'})})}}

P.mod({id:'pensions',role:'gerant',group:'Club',title:'Pensions',icon:'owner',n:30,phoneTitle:'Pensions',
 render:function(el,ctx){if(!DEMO){pensionsLive(el,ctx);return}
  var H=ownersH(),tot=sum(H,pTot),ex=sum(H,function(h){return xTot(pens(h))}),ows={};H.forEach(function(h){ows[h.owner]=1});var nOw=Object.keys(ows).length,nW=D.boxWait.filter(function(w){return PS.wait[w.id]!=='in'}).length;
  var h=U.ph('Pensions et demi-pensions',H.length+' chevaux de '+nOw+' propriétaires · '+D.halfboard.length+' demi-pensions en cours · '+pl(freeBoxes(),'box libre','boxes libres'),
    '<button class="btn" data-a="newct">'+ICON('contract','sm')+'Créer un contrat</button>'+(PS.billed?'<button class="btn" disabled>'+ICON('check','sm')+'Novembre facturé</button>':'<button class="btn pri" data-a="bill">'+ICON('invoice','sm')+'Facturer novembre</button>'));
  var mob=ctx.mobile,nOff=(D.halfboardOffers||[]).length;
  h+=hks([hk({dom:'argent',tint:true,illu:'foin',mob:mob,icon:'invoice',lab:'Pensions de novembre',val:F.eur(tot),sub:'dont '+F.eur(ex)+' à la carte · '+pl(nOw,'propriétaire'),attr:' data-pj="pens"'}),
    hk({dom:'chevaux',icon:'stable',lab:'Boxes libres',val:'<span data-count="'+freeBoxes()+'">'+freeBoxes()+'</span><small>/'+NBOX+'</small>',sub:pl(nW,'demande','demandes')+' en attente',attr:' data-pj="wait"'}),
    hk({dom:'cavaliers',icon:'family',lab:'Demi-pensions',val:'<span data-count="'+D.halfboard.length+'">'+D.halfboard.length+'</span>',sub:'en cours ce mois-ci',attr:' data-pj="demi"'}),
    hk({dom:'cavaliers',icon:'horse',lab:'Chevaux en pension',val:'<span data-count="'+H.length+'">'+H.length+'</span>',sub:pl(nOff,'annonce publiée','annonces publiées'),attr:' data-pj="match"'})],mob);
  h+=U.tabs([['pens','Pensions du mois'],['demi','Demi-pensions'],['match','Annonces et candidats'],['wait','Liste d’attente · '+nW]],PS.tab,'data-pt')+'<div data-body style="margin-top:16px"></div>';
  el.innerHTML=h;el.classList.add('cl-pg');
  function tPens(){var by={};D.pensionExtras.forEach(function(e){by[e.id]=sum(H,function(hh){return pens(hh).x[e.id]})});var mx=Math.max.apply(null,D.pensionExtras.map(function(e){return by[e.id]*e.price}));
    var rows=H.map(function(hh){var p=pens(hh),q=planOf(p.plan),xs=D.pensionExtras.filter(function(e){return p.x[e.id]});return {h:hh,p:p,q:q,xs:xs}});
    return '<div class="stack rise" style="--g:14px"><div class="g4 clp-plans scroll-x">'+D.pensionPlans.map(function(q){var n=H.filter(function(hh){return pens(hh).plan===q.id}).length;return '<button class="card clp-plan" data-plan="'+q.id+'"><div class="hrow sp"><b>'+q.name+'</b><span class="chip">'+pl(n,'cheval','chevaux')+'</span></div><div class="pr">'+F.eur(q.price)+'<small>par mois</small></div><ul>'+q.inc.slice(0,3).map(function(i){return '<li>'+ICON('check')+'<span>'+i+'</span></li>'}).join('')+'</ul></button>'}).join('')+'</div>'+
     '<div class="clp-cols"><div class="card"><div class="ch" style="padding-bottom:12px"><div><h3>Pensions de novembre</h3><div class="xs mut">Pension et prestations à la carte saisies par l’équipe</div></div>'+(PS.billed?U.chip('Facturé le 17 novembre','ok',true):U.chip('Prêt à facturer','acc',true))+'</div>'+
      (ctx.mobile?'<div style="border-top:1px solid var(--line)">'+rows.map(function(r){return '<div class="cl-row" data-ph="'+r.h.id+'">'+U.hav(r.h)+'<div class="grow"><div class="b s ellip">'+r.h.name+'</div><div class="xs mut ellip">'+nm(D.member(r.h.owner))+(coOf(r.h)?' et '+D.member(coOf(r.h)[1].id).first:'')+(r.h.deal?' · '+(r.h.deal==='pair'?'mise au pair':'commodat'):'')+' · '+r.q.name+'</div></div><div style="text-align:right"><b class="num s">'+F.eur(pTot(r.h))+'</b><div class="xs mut num">'+(xTot(r.p)?'dont '+F.eur(xTot(r.p))+' à la carte':'sans supplément')+'</div></div></div>'}).join('')+'</div>':
       '<div class="tw" style="border-radius:0;border-top:1px solid var(--line)"><table class="tbl clp-tbl"><thead><tr><th>Cheval et propriétaire</th><th>Formule</th><th class="n">À la carte</th><th class="n">Total</th></tr></thead><tbody>'+rows.map(function(r){return '<tr class="click" data-ph="'+r.h.id+'"><td><div class="cla-id">'+U.hav(r.h)+'<div><b>'+r.h.name+'</b><small>'+r.h.box+' · '+nm(D.member(r.h.owner))+(coOf(r.h)?' · copropriété '+coOf(r.h).map(function(c){return c.share}).join(' / '):'')+(r.h.deal?' · '+(r.h.deal==='pair'?'mise au pair':'commodat'):'')+'</small></div></div></td><td><span class="chip '+(r.q.id==='pt'?'navy':r.q.id==='pc'?'acc':'')+'">'+r.q.name+'</span></td><td class="n"><div class="clp-xv '+(xTot(r.p)?'':'mut')+'">'+F.eur(xTot(r.p))+'</div><small class="clp-xc">'+(r.xs.length?r.xs.length+' prestation'+(r.xs.length>1?'s':''):'Aucune')+'</small></td><td class="n b">'+F.eur(pTot(r.h))+'</td></tr>'}).join('')+'<tr class="clp-tot"><td colspan="2">'+H.length+' pensions</td><td class="n">'+F.eur(ex)+'</td><td class="n">'+F.eur(tot)+'</td></tr></tbody></table></div>')+
      '<div class="cf"><span class="s mut grow">'+(ctx.mobile?'<b class="num" style="color:var(--ink)">'+F.eur(tot)+'</b> à facturer':'Prélèvement SEPA le 5 décembre pour '+(nOw-3)+' propriétaires sur '+nOw)+'</span>'+(PS.billed?'<button class="btn sm" data-go="facturation">Voir les factures'+ICON('arrow','sm')+'</button>':'<button class="btn sm pri" data-a="bill">Facturer les '+H.length+' pensions</button>')+'</div></div>'+
     '<div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Mise au pair et commodat</h3></div><div class="cb stack" style="--g:10px"><p class="s mut">Un propriétaire confie son cheval au club, qui l’utilise en reprise contre sa pension. Le commodat est un prêt gratuit, sans pension.</p><div class="hrow wrap" style="--g:6px"><button class="btn sm pri" data-a="pair">'+ICON('contract','sm')+'Contrat de mise au pair</button><button class="btn sm" data-a="commodat">Contrat de commodat</button></div></div></div><div class="card"><div class="ch"><h3>À la carte en novembre</h3><b class="num">'+F.eur(ex)+'</b></div><div class="cb"><div class="cl-bars">'+D.pensionExtras.map(function(e){return '<span>'+e.name.split(' par ')[0].replace('Pose et retrait de couverture','Couverture').replace(' sur ordonnance','')+'</span>'+U.bar(by[e.id]*e.price/mx*100)+'<b class="num" style="text-align:right">'+F.eur(by[e.id]*e.price)+'</b>'}).join('')+'</div></div><div class="cf"><span class="xs mut grow">Tarifs modifiables dans chaque formule</span><button class="btn ghost sm" data-a="addx">'+ICON('plus','sm')+'Saisir une prestation</button></div></div>'+
      '<div class="card"><div class="ch"><h3>Saisies récentes de l’équipe</h3></div><div class="list" style="padding:6px 0">'+[['s05','Douche','Ulysse de la Roche','Hier, 17 h 20'],['s06','Sortie au paddock','Volga','Hier, 14 h 05'],['s04','Travail par un moniteur','Étoile','Hier, 11 h 00'],['s05','Pose de couverture','Whisky','Dim., 19 h 10']].map(function(z){return '<div class="li">'+U.av(z[0],'sm')+'<div class="grow"><div class="t">'+z[1]+' · '+z[2]+'</div><div class="s">'+D.staffer(z[0]).first+' · '+z[3]+'</div></div></div>'}).join('')+'</div></div></div></div></div>'}
  function calCells(dp){var hh=D.horse(dp.horse),out=[];for(var k=0;k<28;k++){var dw=k%7,d=D.day(k-1),ov=PS.cal[dp.id+k],who=ov||(dp.days.indexOf(DW7[dw])>=0?'r':dw===0?'z':'o');if(!ov&&dp.horse==='h01'&&k===6)who='k';out.push({k:k,d:d,who:who,dw:dw})}return out}
  function tDemi(){var dp=D.halfboard.filter(function(d){return d.id===PS.dp})[0],hh=D.horse(dp.horse),ow=D.member(hh.owner),rd=D.member(dp.rider),cells=calCells(dp),cnt={o:0,r:0,z:0,k:0};cells.forEach(function(c){cnt[c.who]++});
    return '<div class="clp-cols b rise"><div class="stack" style="--g:10px">'+D.halfboard.map(function(d){var x=D.horse(d.horse),r=D.member(d.rider);return '<button class="clp-hb" data-manual data-dp="'+d.id+'" aria-pressed="'+(d.id===PS.dp)+'">'+U.hav(x,'lg')+'<div class="grow"><div class="b ellip">'+x.name+'</div><div class="xs mut ellip">'+nm(r)+' · '+d.days.join(' et ')+' · depuis '+F.dateY(d.since)+'</div></div><div style="text-align:right;flex:none"><b class="num s">'+F.eur(d.price)+'</b><div style="margin-top:4px">'+U.status(d.status)+'</div></div></button>'}).join('')+
      '<div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">'+F.eur(sum(D.halfboard,function(d){return d.price}))+' de demi-pensions par mois</b><div class="xs mut">Encaissés par le club et reversés aux propriétaires, moins 10 % de frais de gestion</div></div></div></div></div>'+
     '<div class="card"><div class="ch"><div><h3>Calendrier commun · '+hh.name+'</h3><div class="xs mut">Visible par '+ow.first+' et '+rd.first+' dans leur espace. Touchez un jour pour l’attribuer.</div></div></div><div class="cb stack" style="--g:14px">'+
      (dp.status==='Essai'?'<div class="note">'+ICON('hourglass','sm')+'<span class="grow">Période d’essai jusqu’au 24 novembre. '+rd.first+' a déjà monté une fois.</span><button class="btn sm pri" data-a="okessai" style="flex:none">Valider l’essai</button></div>':'')+
      '<div class="clp-cal">'+DW7.map(function(d){return '<div class="hd">'+d+'</div>'}).join('')+cells.map(function(c){var lab={o:ow.first,r:rd.first,z:'Repos',k:'Concours'}[c.who];return '<button class="clp-d '+c.who+(c.k===1?' td':'')+(c.k<1?' past':'')+'" data-day="'+c.k+'" title="'+F.dateL(c.d)+' : '+lab+'"><span class="num">'+c.d.getDate()+'</span><small>'+lab+'</small></button>'}).join('')+'</div>'+
      '<div class="hrow sp wrap">'+C.legend([[ow.first+', propriétaire · '+(cnt.o+cnt.k)+' j','var(--navy)'],[rd.first+', demi-pension · '+cnt.r+' j','var(--acc)'],['Repos · '+cnt.z+' j','var(--line-2)']])+'</div></div>'+
      '<div class="cf" style="flex-wrap:wrap"><button class="btn sm" data-a="swap">'+ICON('swap','sm')+'Proposer un échange</button><button class="btn sm" data-go="contrats" data-p-open="'+(dp.id==='dp1'?'ct2':'')+'">'+ICON('contract','sm')+'Contrat</button><span class="grow"></span><button class="btn ghost sm" data-go="cheval" data-id="'+hh.id+'">Fiche du cheval</button></div></div></div>'}
  function tMatch(){return '<div class="g3 rise">'+D.halfboardOffers.map(function(o){var hh=D.horse(o.horse),A=applicants(o),kept=PS.kept[o.id];return '<div class="card clp-of"><div class="hrow" style="--g:12px">'+U.hav(hh,'lg')+'<div class="grow"><b class="ellip" style="display:block">'+hh.name+'</b><span class="xs mut">'+hh.breed+' · '+ANS(hh)+' · '+nm(D.member(hh.owner))+'</span></div>'+(kept?U.chip('Pourvue','ok',true):U.chip('En ligne','acc',true))+'</div><div class="hrow wrap" style="--g:6px"><span class="chip">'+o.days+'</span><span class="chip">'+o.level+'</span><span class="chip num">'+F.eur(o.price)+' / mois</span></div><p class="s mut grow">'+o.note+'</p><div class="hrow sp"><span class="hrow" style="--g:8px">'+U.avs(A.map(function(a){return a.m.id}),4)+'<span class="xs mut">Meilleur accord : <b style="color:var(--ink)">'+A[0].score+' %</b></span></span></div><button class="btn '+(kept?'':'pri')+'" data-offer="'+o.id+'">Voir '+pl(A.length,'le candidat','les '+A.length+' candidats').replace(/^\d+ /,'')+'</button></div>'}).join('')+
     '<button class="clp-of add" data-a="offer"><span class="stack" style="--g:8px;align-items:center">'+ICON('plus','lg')+'<b style="color:var(--ink)">Publier une annonce</b><span class="s">Pour un cheval de propriétaire ou un cheval du club</span></span></button></div>'}
  function tWait(){var W=D.boxWait;return '<div class="clp-cols rise"><div class="card"><div class="ch" style="padding-bottom:10px"><div><h3>Demandes de pension</h3><div class="xs mut">Classées par date de demande, la plus ancienne en premier.</div></div><button class="btn sm" data-a="addwait">'+ICON('plus','sm')+'Ajouter</button></div><div style="border-top:1px solid var(--line)">'+W.map(function(w,i){var st=PS.wait[w.id],q=planOf(w.plan),fn=w.name.split(' ');return '<div class="cl-row" style="cursor:default;align-items:flex-start"><span class="clp-rk">'+(i+1)+'</span>'+ini(fn[0],fn[1],w.c)+'<div class="grow"><div class="b s">'+w.name+' <span class="mut" style="font-weight:500">· '+w.horse+'</span></div><div class="xs mut">'+w.breed+' · '+q.name+' dès le '+F.dateY(w.from)+'</div><div class="xs mut" style="margin-top:4px">'+w.note+'</div><div class="hrow wrap" style="--g:6px;margin-top:10px">'+(st?'<span class="chip ok dot lg">Box '+st+' proposé, réponse attendue sous 7 jours</span>':'<button class="btn sm '+(i===0?'pri':'')+'" data-box="'+w.id+'">Proposer un box</button>')+'<button class="btn sm ghost" data-wmsg="'+w.id+'">'+ICON('chat','sm')+'Écrire</button></div></div><span class="xs mut hide-s" style="flex:none">depuis le '+F.date(w.since)+'</span></div>'}).join('')+'</div></div>'+
     '<div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Boxes</h3><button class="btn ghost sm" data-go="ecurie3d">Plan 3D'+ICON('arrow','sm')+'</button></div><div class="cb stack" style="--g:12px"><div class="hrow" style="--g:16px">'+U.ring(Math.round(D.horses.length/NBOX*100),D.horses.length+'/'+NBOX,'var(--acc)',64)+'<div><b>'+pl(freeBoxes(),'box libre','boxes libres')+'</b><div class="s mut">B45 et B46, écurie principale</div></div></div><div class="card flat list">'+[['B45','3,5 × 3,5 m, fenêtre sur la cour','Libre'],['B46','3 × 3,5 m, près de la sellerie','Libre'],['B22','Volga part le 31 décembre','Se libère']].map(function(b){return '<div class="li">'+sq(b[2]==='Libre'?'ok':'warn','stable','sm')+'<div class="grow"><div class="t">Box '+b[0]+'</div><div class="s">'+b[1]+'</div></div>'+U.chip(b[2],b[2]==='Libre'?'ok':'warn')+'</div>'}).join('')+'</div></div></div>'+
      '<div class="note">'+ICON('bulb','sm')+'<span>Avec les 4 demandes en attente, remplir B45 et B46 dès décembre représente <b>'+F.eur(520+690)+' de pension par mois</b>.</span></div></div></div>'}
  function body(){var b=$('[data-body]',el);b.innerHTML={pens:tPens,demi:tDemi,match:tMatch,wait:tWait}[PS.tab]();P.animate(b)}
  body();
  if(ctx.params.offer){var o0=D.halfboardOffers.filter(function(o){return o.id===ctx.params.offer})[0];if(o0)sheetMatch(o0)}
  el.addEventListener('click',function(e){var t=e.target,b;
    if(b=t.closest('[data-pt]')){PS.tab=b.getAttribute('data-pt');body();sw($('[data-body]',el));return}
    if(b=t.closest('[data-pj]')){PS.tab=b.getAttribute('data-pj');P.$$('.tabs [data-pt]',el).forEach(function(x){x.setAttribute('aria-selected',x.getAttribute('data-pt')===PS.tab)});body();var tb=P.$('.tabs',el);if(tb)tb.scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'});return}
    if(b=t.closest('[data-plan]')){sheetPlan(planOf(b.getAttribute('data-plan')));return}
    if(b=t.closest('[data-ph]')){sheetPension(D.horse(b.getAttribute('data-ph')));return}
    if(b=t.closest('[data-dp]')){PS.dp=b.getAttribute('data-dp');body();return}
    if(b=t.closest('[data-day]')){var k=+b.getAttribute('data-day'),dp=D.halfboard.filter(function(d){return d.id===PS.dp})[0],c=calCells(dp)[k],nx={o:'r',r:'z',z:'o',k:'o'}[c.who];PS.cal[dp.id+k]=nx;body();var nb=$('[data-day="'+k+'"]',el);if(nb)nb.classList.add('flip');
      P.toast(F.dateL(c.d).replace(/^./,function(z){return z.toUpperCase()})+' : '+(nx==='z'?'jour de repos':nx==='r'?'attribué à '+D.member(dp.rider).first:'attribué à '+D.member(D.horse(dp.horse).owner).first)+'. Les deux cavaliers sont prévenus.',{icon:'calendar_add',undo:function(){PS.cal[dp.id+k]=c.who;body()}});return}
    if(b=t.closest('[data-offer]')){sheetMatch(D.halfboardOffers.filter(function(o){return o.id===b.getAttribute('data-offer')})[0]);return}
    if(b=t.closest('[data-box]')){var w=D.boxWait.filter(function(z){return z.id===b.getAttribute('data-box')})[0],used=Object.keys(PS.wait).map(function(z){return PS.wait[z]}),bx=used.indexOf('B45')<0?'B45':used.indexOf('B46')<0?'B46':'B22';PS.wait[w.id]=bx;body();P.toast('Box '+bx+' proposé à '+w.name+' avec le contrat de pension à signer',{icon:'send',undo:function(){delete PS.wait[w.id];body()}});return}
    if(b=t.closest('[data-wmsg]')){P.toast('Message envoyé à '+D.boxWait.filter(function(z){return z.id===b.getAttribute('data-wmsg')})[0].name,{icon:'send'});return}
    if(b=t.closest('[data-a]')){var a=b.getAttribute('data-a');
      if(a==='pair'){P.go('contrats',{new:'1',tpl:'Mise au pair'});return}if(a==='commodat'){P.go('contrats',{new:'1',tpl:'Commodat'});return}
      if(a==='bill')sheetBill();else if(a==='newct')P.go('contrats',{new:'1',tpl:'Pension complète'});else if(a==='offer')sheetOffer();
      else if(a==='addx')sheetPension(D.horse('h01'));else if(a==='swap')P.toast('Échange proposé : jeudi 26 contre samedi 28. Réponse attendue des deux cavaliers.',{icon:'swap'});
      else if(a==='okessai'){D.halfboard.filter(function(d){return d.id===PS.dp})[0].status='Actif';body();P.toast('Essai validé. Le contrat de demi-pension part en signature.',{icon:'checkc'})}
      else if(a==='addwait')P.toast('Lien du formulaire de demande de pension copié',{icon:'link'});return}
  })}});

/* =====================================================================
   CONTRATS ET SIGNATURE ÉLECTRONIQUE
   ===================================================================== */
P.css(`
.clc-pend{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 16px;cursor:pointer;transition:background var(--t-1)}
.clc-pend:hover{background:var(--surface-2)}
.clc-pend+.clc-pend{border-top:1px solid var(--line)}
.clc-sg{display:inline-flex;align-items:center;gap:4px}
.clc-sg .s1{position:relative;display:inline-flex}
.clc-sg .s1 em{position:absolute;right:-3px;bottom:-3px;width:13px;height:13px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 2px var(--surface);display:grid;place-items:center;font-style:normal}
.clc-sg .s1 em svg{width:8px;height:8px;stroke:var(--surface);stroke-width:3.4;fill:none}
.clc-sg .s1.w .av{opacity:.5}
.clc-tpl{display:flex;gap:12px;align-items:center;padding:12px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);text-align:left;cursor:pointer;min-width:0;transition:box-shadow var(--t-2),background var(--t-2)}
.clc-tpl:hover{background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.clc-sheet{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:18px;align-items:start}
.clc-paper{background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);border-radius:var(--r-md);padding:26px 28px;font-size:13px;line-height:1.6;color:var(--ink-2)}
.clc-paper h4{font-size:18px;letter-spacing:-.02em;margin-bottom:4px}
.clc-paper h5{font:700 13px var(--f-text);margin:14px 0 2px;color:var(--ink)}
.clc-paper mark{background:var(--acc-pale);color:var(--ink);padding:1px 5px;border-radius:5px;font-weight:600}
.clc-paper .pp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 4px}
.clc-paper .pp div{padding:10px 12px;border-radius:10px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);font-size:13px;line-height:1.45}
.clc-paper .pp b{display:block;color:var(--ink);font-size:13px}
.clc-pad{position:relative;height:190px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1.5px var(--line-2);overflow:hidden;touch-action:none;transition:box-shadow var(--t-2)}
.clc-pad.sig{box-shadow:inset 0 0 0 1.5px var(--acc),var(--ring)}
.clc-pad canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none}
.clc-pad .base{position:absolute;left:24px;right:24px;bottom:46px;border-bottom:1.5px dashed var(--line-2);pointer-events:none}
.clc-pad .base::before{content:"×";position:absolute;left:0;bottom:4px;font:500 18px var(--f-text);color:var(--mut-2)}
.clc-pad .hint{position:absolute;left:0;right:0;bottom:16px;text-align:center;font-size:13px;color:var(--mut);pointer-events:none;transition:opacity var(--t-1)}
.clc-pad.sig .hint,.clc-pad.done .hint{opacity:0}
.clc-pad .ul{position:absolute;left:24px;right:24px;bottom:45px;height:3px;border-radius:2px;background:var(--acc);transform:scaleX(0);transform-origin:left;pointer-events:none}
.clc-pad.done{box-shadow:inset 0 0 0 1.5px var(--acc-line)}
.clc-pad.done .base{opacity:0}
.clc-pad.done .ul{transform:none;transition:transform var(--t-3) var(--e-out)}
.clc-pad.done canvas{pointer-events:none}
.clc-stamp{position:absolute;right:16px;bottom:10px;display:none;align-items:center;gap:8px;padding:6px 11px 6px 9px;border-radius:9px;background:var(--acc-pale);color:var(--acc);font-size:13px;font-weight:700;box-shadow:inset 0 0 0 1.5px var(--acc-line)}
.clc-pad.done .clc-stamp{display:flex;animation:clcstamp 260ms var(--e-spring) 240ms both}
@keyframes clcstamp{from{opacity:0;transform:scale(1.18)}}
.clc-burst{position:absolute;right:22px;bottom:30px;width:0;height:0;pointer-events:none}
.clc-burst i{position:absolute;width:12px;height:12px;margin:-6px;background:var(--acc);clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);opacity:0}
.clc-pad.done .clc-burst i{animation:clcburst 700ms var(--e-out) 420ms both}
@keyframes clcburst{0%{opacity:0;transform:translate(0,0) scale(.2) rotate(0)}25%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25) rotate(90deg)}}
.clc-ti{max-width:300px}
@container main (max-width:1080px){.clc-ti{max-width:210px}}
.clc-who{display:flex;gap:10px;align-items:center;padding:9px 0}
.clc-who+.clc-who{border-top:1px solid var(--line)}
.clc-lvl{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:var(--r-md);background:var(--acc-pale);font-size:13px;color:var(--ink-2)}
.clc-lvl svg.i{color:var(--acc);margin-top:1px}
@container main (max-width:760px){.clc-pend{padding:13px 14px}}
.app.mobile .clc-sheet{grid-template-columns:minmax(0,1fr)}
.app.mobile .clc-paper{padding:18px 16px}
.app.mobile .clc-paper .pp{grid-template-columns:minmax(0,1fr)}
.app.mobile .clc-pad{height:210px}
.app.mobile .clc-pact{width:100%}.app.mobile .clc-pact .btn{flex:1;height:44px}
.clc-sg .s1.w .av{filter:saturate(.35)}
`);
var TPL={'Pension complète':{t:'Contrat de pension complète',h:1,l:'avancée',i:'stable',amt:520,n:14},'Pension pré':{t:'Contrat de pension pré',h:1,l:'avancée',i:'paddock',amt:290,n:3},'Demi-pension':{t:'Contrat de demi-pension',h:1,l:'avancée',i:'swap',amt:180,n:9},'Inscription et règlement intérieur':{t:'Inscription saison 2026-2027 et règlement intérieur',l:'simple',i:'members',amt:780,n:148},'Autorisation parentale et droit à l’image':{t:'Autorisation parentale et droit à l’image',l:'simple',i:'family',n:52},'Mise à disposition d’un cheval':{t:'Mise à disposition d’un cheval',h:1,l:'avancée',i:'horse',n:4},'Vente de cheval':{t:'Contrat de vente d’un cheval',h:1,l:'avancée',i:'euro',n:2},'Location de box':{t:'Contrat de location de box',l:'avancée',i:'key',amt:340,n:3},'Contrat de travail':{t:'Contrat de travail',l:'avancée',i:'team',n:9},'Décharge de responsabilité':{t:'Décharge de responsabilité',l:'simple',i:'shield',n:37}};
var CS={f:'all',n:20};
TPL['Mise au pair']=TPL['Mise au pair']||{t:'Contrat de mise au pair',h:1,l:'avancée',i:'swap',n:2};TPL['Commodat']=TPL['Commodat']||{t:'Contrat de commodat, prêt d’un cheval',h:1,l:'avancée',i:'horse',n:1};
var TPLN=D.templates.concat(['Mise au pair','Commodat'].filter(function(t){return D.templates.indexOf(t)<0}));
(function(){var c2=D.find('contracts','ct2'),c6=D.find('contracts','ct6');if(c2&&!/avenant/i.test(c2.title))c2.title='Avenant de renouvellement, demi-pension';if(c6&&/stage/i.test(c6.title))c6.title='Contrat d’apprentissage BPJEPS, 2e année'})();
function cM(c){if(c._m)return c._m;var t=c.title,staff=c.party&&c.party[0]==='s',lvl=/pension|disposition|vente|travail|stage|box|apprentissage|pair|commodat/i.test(t)?'avancée':'simple',pm=D.member(c.party);
  var ids=c.signers?c.signers.slice():(/décharge|parentale/i.test(t)?[c.party]:[c.party,GER()]);
  if(!c.signers&&c.horse&&pm){var ow=D.horse(c.horse).owner;if(ow&&ow!==c.party)ids.splice(0,0,ow)}
  var done=c.signed?c.signed.slice():(c.status==='signé'?ids.slice():[]);
  var sg=ids.map(function(id){var p=D.person(id),minor=p&&p.minor,x=minor?X(p):null;return {id:id,name:minor?(x.pay.name||D.name(id)):D.name(id),role:id===GER()?'Gérante, pour le club':minor?'Responsable légal de '+p.first:id[0]==='s'?'Salarié':(c.horse&&D.horse(c.horse).owner===id?'Propriétaire':/demi/i.test(t)?'Demi-pensionnaire':'Adhérent'),done:done.indexOf(id)>=0,at:done.indexOf(id)>=0?(c.status==='signé'?F.dateY(c.date):c.signedAt&&c.signedAt[id]?F.dateY(String(c.signedAt[id]).slice(0,10)):P.real()?'':'16 nov. 2026 à 18 h 12'):null}});
  var n=parseInt(c.id.replace(/\D/g,''),10)||7;
  return c._m={lvl:lvl,sg:sg,staff:staff,num:c.num||(P.real()?'CT-'+String(c.date||D.iso(D.today)).slice(0,4)+'-'+String(D.contracts.length-D.contracts.indexOf(c)).padStart(4,'0'):'CT-2026-'+String(140+n).padStart(4,'0')),rem:c.id==='ct3'?1:0,hash:(hsh(c.id+'a').toString(16)+hsh(c.id+'b').toString(16)+hsh(c.id+'c').toString(16)).slice(0,20),seen:c.id==='ct2'||c.id==='ct3'}}
function cPend(c){return cM(c).sg.filter(function(s){return !s.done})}
function sgAv(c,max){var sg=cM(c).sg;return '<span class="clc-sg">'+sg.slice(0,max||4).map(function(s){return '<span class="s1 '+(s.done?'':'w')+'" title="'+E(s.name)+(s.done?' a signé':' doit signer')+'">'+(D.person(s.id)&&!D.person(s.id).minor?U.av(s.id,'sm'):ini(s.name.split(' ')[0],s.name.split(' ')[1]||'','c4','sm'))+(s.done?'<em><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></em>':'')+'</span>'}).join('')+'<span class="xs mut num" style="margin-left:6px">'+sg.filter(function(s){return s.done}).length+' / '+sg.length+'</span></span>'}
function lvlChip(c){return '<span class="chip line" title="Signature en ligne : date, heure et empreinte du document">Signature en ligne</span>'}
/* nom du club dans le texte des contrats : le vrai nom en production (avant : « Écurie des Tilleuls » dans les contrats de tous les clubs) */
function CQ(cap,bare){if(!P.real())return bare?'Écurie des Tilleuls':(cap?'L’':'l’')+'Écurie des Tilleuls';var n=E(D.club&&D.club.name||'le club');return bare?n:'« '+n+' »'}
function cPaper(c){var t=c.title,hh=c.horse&&D.horse(c.horse),m=cM(c),pm=D.person(c.party),k=function(s){return '<mark>'+s+'</mark>'},A,d=F.dateY(c.date);
  if(/apprentissage/i.test(t))A=[['Engagement',''+CQ(1)+' engage '+k(D.name(c.party))+' comme '+k('apprentie BPJEPS activités équestres')+', par un contrat d’apprentissage de deux ans.'],['Formation','La formation alterne avec le '+k('CFA de Rambouillet')+'. Le maître d’apprentissage est '+k('Thomas Roux')+', titulaire du DEJEPS.'],['Durée du travail','La durée hebdomadaire est de '+k('35 heures')+', temps de formation compris, réparties selon le planning de l’équipe.'],['Rémunération','Elle suit le barème légal de l’apprentissage, selon l’âge et l’année de formation.'],['Durée','Du '+k('1er septembre 2025')+' au '+k('31 août 2027')+'. Cet exemplaire, signé le '+k(d)+', ouvre la deuxième année.']];
  else if(/mise au pair/i.test(t))A=[['Objet','Le propriétaire confie '+k(hh?hh.name:'le cheval désigné')+(hh?', '+k((hh.breed||'race non précisée')+', n° SIRE '+(hh.sire||'à compléter')):'')+' au club, qui l’utilise en reprise.'],['Contrepartie','En échange, le club prend en charge '+k('la pension complète, le maréchal et les soins courants')+'. Aucune somme n’est versée.'],['Utilisation','Au plus '+k('2 reprises par jour et 12 heures par semaine')+', suivies dans Stabl avec l’alerte de charge du cheval.'],['Frais vétérinaires','Les soins hors routine restent à la charge du propriétaire, prévenu avant toute intervention non urgente.'],['Durée','À compter du '+k(d)+', préavis d’un mois de part et d’autre.']];
  else if(/commodat/i.test(t))A=[['Objet','Le prêteur met '+k(hh?hh.name:'le cheval désigné')+' gratuitement à disposition de l’emprunteur, selon les articles 1875 et suivants du Code civil.'],['Garde et soins','L’emprunteur assure la garde, la nourriture et les soins du cheval, et le rend en bon état.'],['Assurance','L’emprunteur souscrit une assurance en responsabilité civile couvrant l’usage du cheval.'],['Durée','À compter du '+k(d)+', le prêteur peut reprendre le cheval avec un préavis de quinze jours.']];
  else if(/demi-pension/i.test(t)){var dp=D.halfboard.filter(function(z){return z.horse===c.horse&&z.rider===c.party})[0],dd=dp?dp.days.map(function(z){return DWL[DW7.indexOf(z)]}).join(' et le '):'mardi et le samedi';
    A=[['Objet','Le propriétaire confie '+k(hh.name)+', '+k((hh.breed||'race non précisée')+', n° SIRE '+(hh.sire||'à compléter'))+', en demi-pension au cavalier, dans les installations de '+CQ(0)+'.'],['Jours de monte','Le cavalier dispose du cheval le '+k(dd)+'. Les échanges de jours se font dans le calendrier commun de Stabl.'],['Participation','Le cavalier verse '+k(F.eur(c.amount||180)+' par mois')+', prélevés le 5 par le club pour le compte du propriétaire.'],['Soins et responsabilité','Les frais de vétérinaire et de maréchal restent à la charge du propriétaire. Le cavalier détient une licence FFE en cours de validité, n° '+k(pm.lic)+'.'],['Durée','Le contrat prend effet le '+k(d)+' après un essai de quinze jours. Chaque partie peut y mettre fin avec un préavis d’un mois.']];
    if(/avenant/i.test(t)){A[0]=['Objet','Le présent avenant renouvelle la demi-pension de '+k(hh.name)+', '+k((hh.breed||'race non précisée')+', n° SIRE '+(hh.sire||'à compléter'))+', en place depuis le '+k(dp?F.dateY(dp.since):'1er septembre 2026')+'. Les autres clauses du contrat initial restent inchangées.'];A[A.length-1]=['Durée','L’avenant couvre la saison 2026-2027, jusqu’au '+k('31 août 2027')+'. Chaque partie peut y mettre fin avec un préavis d’un mois.']}}
  else if(/pension|box/i.test(t))A=[['Objet','Le club reçoit en pension '+k(hh?hh.name:'le cheval désigné')+(hh?', '+k((hh.breed||'race non précisée')+', n° SIRE '+(hh.sire||'à compléter'))+', transpondeur '+k(hh.chip||'à compléter'):'')+', logé au '+k('box '+(hh?hh.box:'B45'))+'.'],['Formule et prix','Formule '+k(t.replace('Contrat de ','').replace(/^./,function(z){return z.toUpperCase()}))+' au prix de '+k(F.eur(c.amount||520)+' TTC par mois')+', payable d’avance par prélèvement le 5 du mois.'],['Prestations à la carte','Sorties au paddock, couvertures, douches et travail par un moniteur sont facturés au tarif affiché, selon les saisies de l’équipe.'],['Soins','Le propriétaire autorise le club à appeler le vétérinaire en cas d’urgence. Vaccins et vermifuges suivent le protocole de l’écurie.'],['Durée','Contrat à durée indéterminée à compter du '+k(d)+', préavis de deux mois.']];
  else if(/inscription/i.test(t))A=[['Inscription',k(D.name(c.party))+' est inscrit'+(pm?fe(pm):'')+' pour la saison 2026-2027 en '+k(pm?D.find('forfaits',pm.forfait).name:'forfait annuel')+', pour '+k(F.eur(c.amount||780))+'.'],['Règlement intérieur','Le signataire a lu et accepte le règlement intérieur de '+CQ(0)+', joint au présent document.'],['Licence et assurance','La licence FFE 2027 est prise par le club et comprend l’assurance en responsabilité civile.'],['Absences et rattrapages','Une absence signalée 24 heures à l’avance ouvre droit à un rattrapage dans le trimestre.'],['Données personnelles','Les données servent à la gestion de l’inscription. Elles sont hébergées en France et conservées trois ans après le départ.']];
  else if(/parentale/i.test(t))A=[['Autorisation de pratique','Le responsable légal autorise '+k(D.name(c.party))+' à pratiquer l’équitation et à participer aux sorties du club.'],['Soins d’urgence','Il autorise le club à faire pratiquer les soins d’urgence nécessaires et à être prévenu au '+k(pm?pm.phone:'numéro indiqué')+'.'],['Droit à l’image','Il '+k(pm&&pm.photo?'accepte':'refuse')+' la publication de photos sur le site et les réseaux du club. Ce choix reste modifiable à tout moment.']];
  else if(/travail|stage/i.test(t))A=[['Engagement',''+CQ(1)+' engage '+k(D.name(c.party))+' en qualité de '+k(pm?pm.role:'salarié')+', '+k(pm?pm.contract:'CDD')+'.'],['Durée du travail','La durée hebdomadaire est de '+k((pm?pm.hours:35)+' heures')+', réparties selon le planning de l’équipe.'],['Convention collective','Le contrat relève de la convention collective du personnel des centres équestres.'],['Suivi','Les heures, congés et documents du salarié se gèrent dans l’écran Équipe.']];
  else A=[['Objet',t+' entre '+CQ(0)+' et '+k(D.name(c.party))+(hh?', concernant '+k(hh.name)+', n° SIRE '+k(hh.sire):'')+'.'],['Conditions','Le signataire déclare avoir pris connaissance des règles de sécurité et les accepter. Le port du casque est obligatoire.'],['Durée','Le présent document prend effet le '+k(d)+'.']];
  return '<div class="clc-paper"><div class="eyebrow">'+m.num+' · '+CQ(0,1)+'</div><h4>'+t+'</h4><div class="pp">'+m.sg.map(function(s){return '<div><b>'+s.name+'</b>'+s.role+'</div>'}).join('')+'</div>'+A.map(function(a,i){return '<h5>Article '+(i+1)+' · '+a[0]+'</h5><p>'+a[1]+'</p>'}).join('')+'</div>'}

/* Zone de signature : tracé au doigt ou à la souris, largeur selon la vitesse */
function sigPad(box,o){box.innerHTML='<div class="clc-pad"><div class="base"></div><div class="ul"></div><canvas></canvas><div class="hint">'+o.hint+'</div><div class="clc-burst">'+[[-34,-30],[26,-38],[40,4],[-46,6],[4,-52],[-14,26]].map(function(d){return '<i style="--dx:'+d[0]+'px;--dy:'+d[1]+'px"></i>'}).join('')+'</div><div class="clc-stamp"><span class="strass"></span><span>Signé le '+NOW+'</span></div></div>'+
  '<div class="hrow sp wrap" style="margin-top:10px"><button class="btn ghost sm" data-clear>'+ICON('refresh','sm')+'Effacer</button><span class="hrow wrap clc-pact" style="--g:8px">'+(o.saved?'<button class="btn sm" data-auto>Utiliser ma signature enregistrée</button>':'')+'<button class="btn pri" data-val disabled>'+ICON('sign','sm')+'Valider la signature</button></span></div>';
  var pad=$('.clc-pad',box),cv=$('canvas',box),g=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),W,H,last=null,lw=2.6,drawn=0,locked=false,raf=0;
  function size(){var r=pad.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(pad).getPropertyValue('--ink').trim()||'currentColor'}
  size();
  function pt(e){var r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:e.timeStamp||performance.now()}}
  function seg(p){if(!last){last={x:p.x,y:p.y,t:p.t,mx:p.x,my:p.y};return}var dx=p.x-last.x,dy=p.y-last.y,dt=Math.max(1,p.t-last.t),v=Math.sqrt(dx*dx+dy*dy)/dt,tw=Math.max(1.4,Math.min(3.6,3.7-v*1.5));lw+=(tw-lw)*.3;
    var mx=(last.x+p.x)/2,my=(last.y+p.y)/2;g.lineWidth=lw;g.beginPath();g.moveTo(last.mx,last.my);g.quadraticCurveTo(last.x,last.y,mx,my);g.stroke();drawn+=Math.abs(dx)+Math.abs(dy);last={x:p.x,y:p.y,t:p.t,mx:mx,my:my}}
  function ready(){$('[data-val]',box).disabled=drawn<60}
  cv.addEventListener('pointerdown',function(e){if(locked)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}pad.classList.add('sig');last=null;seg(pt(e));cv._d=true});
  cv.addEventListener('pointermove',function(e){if(!cv._d||locked)return;e.preventDefault();seg(pt(e))});
  function up(){if(cv._d){cv._d=false;last=null;ready()}}cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',up);
  function clear(){cancelAnimationFrame(raf);g.clearRect(0,0,W,H);drawn=0;last=null;pad.classList.remove('sig');ready()}
  $('[data-clear]',box).onclick=clear;
  var au=$('[data-auto]',box);if(au)au.onclick=function(){clear();size();pad.classList.add('sig');var K=[[.1,-.2],[.06,-.8],[0,-.3],[.03,.28],[.12,.15],[.17,-.4],[.2,.1],[.25,-.62],[.27,.15],[.33,-.28],[.37,.1],[.42,-1],[.44,.16],[.5,-.32],[.55,.1],[.6,-.42],[.66,.12],[.72,-.22],[.8,.05],[.95,-.4],[1,-.1],[.72,.44],[.32,.52],[.04,.42]],L=Math.min(W*.56,330),x0=(W-L)/2,my=H-84,pts=[];
    for(var s=0;s<K.length-1;s++){var a=K[Math.max(0,s-1)],b1=K[s],c1=K[s+1],d1=K[Math.min(K.length-1,s+2)];for(var j=0;j<8;j++){var u=j/8,u2=u*u,u3=u2*u,cr=function(q){return .5*(2*b1[q]+(c1[q]-a[q])*u+(2*a[q]-5*b1[q]+4*c1[q]-d1[q])*u2+(3*b1[q]-a[q]-3*c1[q]+d1[q])*u3)};pts.push({x:x0+cr(0)*L,y:my+cr(1)*36})}}
    var N=pts.length-1;
    if(P.RM){pts.forEach(function(p,i){p.t=i*9;seg(p)});last=null;ready();return}
    var i0=0,t0=performance.now();(function st(now){var k=Math.min(N,Math.round((now-t0)/950*N));for(;i0<=k;i0++){var p=pts[i0];p.t=i0*(7+4*Math.sin(i0/6));seg(p)}if(k<N)raf=requestAnimationFrame(st);else{last=null;ready()}})(t0)};
  $('[data-val]',box).onclick=function(){if(locked)return;locked=true;pad.classList.remove('sig');pad.classList.add('done');$('[data-clear]',box).style.display='none';if(au)au.style.display='none';this.parentNode.parentNode.style.justifyContent='flex-end';this.disabled=true;this.innerHTML=ICON('check','sm')+'Signature enregistrée';try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}setTimeout(o.done,P.RM?50:900)}}

function sheetContract(c){var m=cM(c),who=null;
  var sh=P.sheet({title:c.title,icon:'contract',wide:true,body:function(b){b.innerHTML='<div data-top></div><div class="clc-sheet" style="margin-top:14px"><div class="stack" style="--g:14px">'+cPaper(c)+'<div data-sign></div></div><div class="stack" style="--g:14px" data-side></div></div>';top();side();sign()},
   foot:'<span data-foot style="display:contents"></span>',onClose:function(){setTimeout(function(){if(P.state.route==='contrats')P.rerender()},300)}});
  function top(){$('[data-top]',sh).innerHTML='<div class="hrow wrap" style="--g:6px">'+U.status(c.status)+lvlChip(c)+'<span class="chip line mono" style="font-size:13px">'+m.num+'</span>'+(c.horse?'<span class="chip">'+D.horse(c.horse).name+'</span>':'')+(c.amount?'<span class="chip num">'+F.eur(c.amount)+(/pension|box/i.test(c.title)?' / mois':'')+'</span>':'')+'</div>';
    $('[data-foot]',sh).innerHTML='<button class="btn" data-f="pdf">'+ICON('download','sm')+'PDF</button>'+(c.status==='brouillon'?'<button class="btn pri" data-f="send">'+ICON(P.real()?'sign':'send','sm')+(P.real()?'Passer en signature':'Envoyer en signature')+'</button>':c.status==='à signer'?(P.real()?'':'<button class="btn" data-f="rem">'+ICON('bell','sm')+'Relancer '+pl(cPend(c).filter(function(s){return s.id!=='s01'}).length,'signataire').replace(/^1 /,'le ').replace(/^(\d+) /,'les $1 ')+'</button>'):'<button class="btn" data-f="proof">'+ICON('shield','sm')+'Dossier de preuve</button>')}
  function side(){var ev=[['Contrat créé depuis le modèle',F.dateY(c.date)]];if(c.status!=='brouillon')ev.push([P.real()?'Passé en signature':'Envoyé par e-mail',F.dateY(c.date)]);if(!P.real()&&m.seen&&c.status==='à signer')ev.push(['Document ouvert par '+m.sg[0].name.split(' ')[0],'hier à 20 h 47']);for(var i=0;!P.real()&&i<m.rem;i++)ev.push(['Relance envoyée','il y a 2 j']);if(m.remNow)ev.push(['Relance envoyée','à l’instant']);
    m.sg.filter(function(s){return s.done}).forEach(function(s){ev.push([s.name+' a signé',s.at])});if(c.status==='signé')ev.push([P.real()?'Signé par toutes les parties':'Archivé à valeur probante',m.sg[m.sg.length-1].at||F.dateY(c.date)]);
    $('[data-side]',sh).innerHTML='<div><div class="cl-sub">Signataires</div>'+m.sg.map(function(s){return '<div class="clc-who">'+(D.person(s.id)&&!D.person(s.id).minor?U.av(s.id):ini(s.name.split(' ')[0],s.name.split(' ')[1]||'','c4'))+'<div class="grow"><div class="b s ellip">'+s.name+'</div><div class="xs mut">'+s.role+'</div><div class="xs '+(s.done?'okc':'warnc')+' b" style="margin-top:2px">'+(s.done?'Signé le '+s.at:c.status==='brouillon'?'Pas encore envoyé':'En attente')+'</div></div></div>'}).join('')+'</div>'+
     (P.real()?'<div class="clc-lvl">'+ICON('sign','sm')+'<span><b style="color:var(--ink)">Signature sur l’écran</b><br>Chaque signataire signe au doigt ou à la souris ; Stabl note la date et l’heure. La signature avancée avec un prestataire et la signature à distance arrivent plus tard.</span></div>':'<div class="clc-lvl">'+ICON('sign','sm')+'<span><b style="color:var(--ink)">Signature en ligne avec date, heure et empreinte du document</b><br>Chaque signataire signe au doigt ou à la souris ; Stabl note la date, l’heure et l’empreinte du document. La signature avancée par un prestataire (identité vérifiée) arrive bientôt.</span></div>')+
     '<div><div class="cl-sub">Journal de preuve</div><div class="tl">'+ev.map(function(e){return '<div class="ev" style="padding-bottom:12px"><div class="s b">'+e[0]+'</div><div class="xs mut">'+e[1]+'</div></div>'}).join('')+'</div></div>'+
     (c.status==='signé'&&!P.real()?'<div class="note ok">'+ICON('lock','sm')+'<span>Archivé 10 ans, avec la date, l’heure et l’empreinte du document.<br><span class="mono" style="font-size:13px">SHA-256 '+m.hash+'…</span></span></div>':'')}
  function sign(){var z=$('[data-sign]',sh),pend=cPend(c);if(c.status==='brouillon'){z.innerHTML='<div class="note">'+ICON('info','sm')+'<span>Ce contrat est un brouillon. Relisez les champs surlignés, repris des fiches de l’adhérent et du cheval, puis '+(P.real()?'passez-le en signature pour le faire signer sur l’écran':'envoyez-le en signature')+'.</span></div>';return}
    if(!pend.length){z.innerHTML='<div class="note ok pop">'+ICON('checkc','sm')+'<span><b>Contrat signé par toutes les parties.</b> '+(P.real()?'Téléchargez le PDF pour remettre un exemplaire à chacun.':'Chaque signataire a reçu son exemplaire en PDF, l’original est archivé à valeur probante.')+'</span></div>';return}
    if(!who||!pend.some(function(s){return s.id===who}))who=(pend.filter(function(s){return s.id==='s01'})[0]||pend[0]).id;var cur=pend.filter(function(s){return s.id===who})[0],me=who==='s01';
    z.innerHTML='<div class="card flat" style="padding:16px"><div class="hrow sp wrap" style="margin-bottom:12px"><div><b>'+(me?'Votre signature':'Signature sur place')+'</b><div class="xs mut">'+(me?'Signez pour le club, au doigt ou à la souris.':'Tendez la tablette à '+cur.name.split(' ')[0]+'.')+'</div></div>'+(pend.length>1?U.seg(pend.map(function(s){return [s.id,s.id==='s01'?'Moi':s.name.split(' ')[0]]}),who,'data-who'):'')+'</div><div data-pad></div></div>';
    sigPad($('[data-pad]',z),{saved:me,hint:me?(P.real()?'Signez ici':'Signez ici, Claire'):'Signez ici, '+cur.name.split(' ')[0],done:function(){cur.done=true;cur.at=NOW;c.signed=(c.signed||[]).concat([who]);var left=cPend(c).length;if(!left){c.status='signé';c.date=D.iso(D.today)}top();side();
      P.toast(left?'Signature de '+cur.name+' enregistrée. '+pl(left,'signature restante','signatures restantes')+'.':(P.real()?'Contrat signé par tous.':'Contrat signé par tous. Exemplaires envoyés, original archivé.'),{icon:left?'sign':'checkc'});
      if(left)setTimeout(function(){if(sh.isConnected)sign()},P.RM?400:1700);else{var nt=document.createElement('div');nt.className='note ok pop';nt.style.marginTop='12px';nt.innerHTML=ICON('lock','sm')+'<span><b>Contrat signé par toutes les parties.</b> '+(P.real()?'Téléchargez le PDF pour remettre un exemplaire à chacun.':'Chaque signataire reçoit son exemplaire en PDF, l’original est archivé à valeur probante.')+'</span>';z.appendChild(nt)}}})}
  on(sh,'[data-who]',function(b){who=b.getAttribute('data-who');sign()});
  on(sh,'[data-f]',function(b){var a=b.getAttribute('data-f');
    if(a==='pdf')ctPdf(c);
    else if(a==='proof')ctPdf(c,true);
    else if(a==='rem'){m.remNow=1;side();b.disabled=true;b.innerHTML=ICON('check','sm')+'Relance envoyée';P.toast('Relance envoyée par e-mail à '+cPend(c).filter(function(s){return s.id!=='s01'}).map(function(s){return s.name.split(' ')[0]}).join(' et '),{icon:'send'})}
    else if(a==='send'){c.status='à signer';c.date=D.iso(D.today);top();side();sign();P.toast(P.real()?'Contrat prêt à signer sur l’écran':'Contrat envoyé en signature à '+m.sg[0].name,{icon:P.real()?'sign':'send'})}});
  return sh}

function sheetNewContract(pr){pr=pr||{};var step=pr.tpl&&TPL[pr.tpl]?2:1,tp=pr.tpl||null,mode='place';
  var sh=P.sheet({title:'Créer un contrat',icon:'plus',wide:true,body:function(b){draw(b)},foot:'<span data-foot style="display:contents"></span>'});
  function draw(b){b=b||$('.sb',sh);var ft=$('[data-foot]',sh);
    if(step===1){b.innerHTML='<p class="s mut" style="margin-bottom:14px">Choisissez un modèle. Les champs se remplissent seuls à partir des fiches de l’adhérent et du cheval.</p><div class="g2 rise" style="--g:8px">'+TPLN.map(function(t){var T=TPL[t];return '<button class="clc-tpl" data-tp="'+E(t)+'">'+sq('acc',T.i)+'<div class="grow"><b class="s ellip" style="display:block">'+t+'</b><span class="xs mut">'+(P.real()?'Signature sur l’écran':'Signature en ligne · utilisé '+T.n+' fois')+'</span></div>'+ICON('right','sm')+'</button>'}).join('')+'</div>';if(ft)ft.innerHTML='<button class="btn" data-imp>'+ICON('upload','sm')+'Importer un modèle Word ou PDF</button>';P.animate(b);return}
    var T=TPL[tp],party=pr.party||(tp==='Demi-pension'?'m058':T.h?'m001':'m044'),pm=D.person(party),hz=pr.horse||(T.h?(tp==='Demi-pension'?'h29':'h01'):null),amt=pr.amount||T.amt,isStaff=tp==='Contrat de travail';
    b.innerHTML='<div class="hrow" style="--g:10px;margin-bottom:16px"><button class="btn ghost sm" data-bk>'+ICON('back','sm')+'Modèles</button><b class="grow ellip">'+T.t+'</b><span class="chip line">Signature en ligne</span></div>'+
     '<div class="stack" style="--g:12px"><div class="g2" style="--g:10px"><div class="field"><span>'+(isStaff?'Salarié':'Signataire')+'</span><select class="in" data-party>'+(isStaff?D.staff.slice(P.real()?0:1):P.real()?D.members.slice().sort(function(a,b){return nm(a).localeCompare(nm(b),'fr')}):D.members.slice(0,60)).map(function(m){return '<option value="'+m.id+'"'+(m.id===party?' selected':'')+'>'+nm(m)+(m.minor?' (mineur, signature du parent)':'')+'</option>'}).join('')+'</select></div>'+
      (T.h?'<div class="field"><span>Cheval</span><select class="in" data-horse>'+D.horses.map(function(x){return '<option value="'+x.id+'"'+(x.id===hz?' selected':'')+'>'+x.name+' · '+x.box+'</option>'}).join('')+'</select></div>':'<div class="field"><span>Date d’effet</span><input class="in" value="17/11/2026"></div>')+'</div>'+
      '<div class="g2" style="--g:10px">'+(amt?'<div class="field"><span>'+(/pension|box/i.test(tp)?'Prix mensuel TTC':'Montant TTC')+'</span><input class="in num" data-amt value="'+amt+'"></div>':'')+(T.h?'<div class="field"><span>Date d’effet</span><input class="in" value="01/12/2026"></div>':'<div class="field"><span>Durée</span><select class="in"><option>Saison 2026-2027</option><option>Durée indéterminée</option><option>6 mois</option></select></div>')+'</div>'+
      (tp==='Demi-pension'?'<div class="field"><span>Jours de monte</span><div class="hrow wrap" style="--g:6px">'+DW7.map(function(d,i){return '<button class="tag" aria-pressed="'+(i===1||i===5)+'">'+d+'</button>'}).join('')+'</div></div>':'')+
      '<div class="note">'+ICON('checkc','sm')+'<span><b>11 champs déjà remplis</b> : identité et adresse du signataire, licence FFE'+(T.h?', nom, SIRE, transpondeur et box du cheval':'')+', tarif de la formule, coordonnées du club.</span></div>'+
      '<div class="field"><span>Mode de signature</span><div class="stack" style="--g:8px">'+(P.real()?[['place','Sur place','Signature au doigt sur l’écran (tablette, téléphone ou ordinateur). La signature à distance par e-mail arrive plus tard.','sign']]:[['place','Sur place','Signature au doigt sur la tablette de l’accueil','sign'],['dist','À distance','Lien par e-mail, relances automatiques à J+2 et J+5. Pas encore disponible.','send',1]]).map(function(o){return '<button class="cl-opt" data-manual data-md="'+o[0]+'" aria-pressed="'+(o[0]===mode)+'"'+(o[4]?' disabled':'')+'>'+sq('acc',o[3])+'<div class="grow"><b class="s">'+o[1]+'</b><div class="xs mut">'+o[2]+'</div></div>'+(o[4]?P.soon('Pas encore disponible'):'')+'</button>'}).join('')+'</div></div>'+
      '<div class="clc-lvl">'+ICON('shield','sm')+'<span><b style="color:var(--ink)">Signature en ligne avec date, heure et empreinte du document</b><br>'+(T.l==='avancée'?'Pour un engagement important, la signature avancée (identité vérifiée par un prestataire) arrive bientôt. En attendant, la signature en ligne garde la date, l’heure et l’empreinte du document.':'Suffisant pour ce document : rapide, sans pièce d’identité.')+' Archivage pendant 10 ans.</span></div><div class="hrow" style="gap:8px;margin-top:8px;flex-wrap:wrap"><span class="xs mut">Signature avancée par un prestataire (identité vérifiée)</span>'+P.soon('Pas encore disponible')+'</div></div>';
    ft.innerHTML='<button class="btn" data-dr>Enregistrer le brouillon</button><button class="btn pri" data-go2>'+ICON('send','sm')+'Envoyer en signature</button>'}
  function make(st){var T=TPL[tp],party=$('[data-party]',sh).value,hs=$('[data-horse]',sh),am=$('[data-amt]',sh),c={id:(window.PL&&PL.uid?PL.uid('ct'):'ct'+(D.contracts.length+1)),num:P.real()?'CT-'+String(D.iso(D.today)).slice(0,4)+'-'+String(D.contracts.length+1).padStart(4,'0'):undefined,title:T.t+(tp==='Contrat de travail'?', '+D.name(party):''),party:party,status:st,date:D.iso(D.today),signed:[]};if(hs)c.horse=hs.value;if(am)c.amount=parseFloat(am.value)||0;/* signataires figés à la création : propriétaire du cheval, signataire, club ; le contrat n'est « signé » qu'une fois tous passés (avant : dès la signature de l'adhérent) */if(/décharge|parentale/i.test(c.title))c.signers=[party];else{var sg=[party,'s01'],h0=c.horse&&D.horse(c.horse);if(h0&&h0.owner&&h0.owner!==party)sg.unshift(h0.owner);c.signers=sg}D.contracts.unshift(c);return c}
  on(sh,'[data-tp]',function(b){tp=b.getAttribute('data-tp');step=2;draw()});on(sh,'[data-bk]',function(){step=1;draw()});
  on(sh,'[data-md]',function(b){mode=b.getAttribute('data-md');$$('[data-md]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  on(sh,'[data-imp]',function(){if(P.real()){P.toast('L’import de vos propres modèles arrive bientôt. Partez d’un modèle Stabl en attendant.',{icon:'info'});return}P.toast('Modèle importé. Stabl a repéré 9 champs à remplir automatiquement.',{icon:'upload'})});
  on(sh,'[data-dr]',function(){make('brouillon');sh.close();CS.f='all';if(P.state.route==='contrats')P.rerender();else P.go('contrats');P.toast('Brouillon enregistré')});
  on(sh,'[data-go2]',function(){var c=make('à signer'),n=cM(c).sg[0].name;CS.f='all';if(mode==='place'||P.real()){if(P.state.route!=='contrats')P.go('contrats');sheetContract(c)}else{sh.close();if(P.state.route==='contrats')P.rerender();else P.go('contrats');P.toast('Contrat envoyé à '+n+' par e-mail',{icon:'send'})}});
  return sh}

P.mod({id:'contrats',role:'gerant',group:'Finances',title:'Contrats',icon:'contract',n:30,phoneTitle:'Contrats',
 badge:function(){var n=D.contracts.filter(function(c){return c.status==='à signer'}).length;return n?{v:n,hot:true}:null},
 render:function(el,ctx){
  var L=D.contracts,pend=L.filter(function(c){return c.status==='à signer'}),nS=L.filter(function(c){return c.status==='signé'}).length,nW=sum(pend,function(c){return cPend(c).length});
  var arch=P.real()?pl(nS,'contrat signé','contrats signés'):(206+nS)+' contrats archivés à valeur probante';
  var h=U.ph('Contrats',pend.length?pl(pend.length,'contrat attend','contrats attendent')+' '+pl(nW,'signature')+' · '+arch:(L.length||!P.real()?'Tous les contrats sont signés · '+arch:'Créez vos contrats à partir des modèles et faites-les signer sur l’écran.'),
   '<button class="btn" data-a="tpls">'+ICON('folder','sm')+'Modèles</button><button class="btn pri" data-a="new">'+ICON('plus','sm')+'Créer un contrat</button>');
  h+='<div class="stack rise" style="--g:14px"><div class="cl-top"><div class="card"><div class="ch"><h3>En attente de signature</h3>'+(pend.length?(P.real()?'':'<button class="btn ghost sm" data-a="remall">'+ICON('bell','sm')+'Relancer tout le monde</button>'):U.chip(L.length||!P.real()?'Tout est signé':'Aucun contrat','ok',true))+'</div><div style="padding-top:8px">'+
    (pend.length?pend.slice(0,4).map(function(c){var m=cM(c),w=cPend(c),mine=w.some(function(s){return s.id==='s01'});return '<div class="clc-pend" data-ct="'+c.id+'">'+sq('acc',(TPL[Object.keys(TPL).filter(function(k){return TPL[k].t===c.title.split(',')[0]})[0]]||{i:'contract'}).i)+'<div style="min-width:0"><div class="b s ellip">'+c.title+'</div><div class="xs mut ellip">'+(c.horse?D.horse(c.horse).name+' · ':'')+'attend '+w.map(function(s){return s.id==='s01'?'vous':s.name.split(' ')[0]}).join(' et ')+' · envoyé '+F.rel(c.date)+'</div><div style="margin-top:6px">'+sgAv(c)+'</div></div><button class="btn sm '+(mine?'pri':'')+'" data-sgn="'+c.id+'">'+ICON('sign','sm')+(mine?'Signer':'Faire signer')+'</button></div>'}).join(''):U.empty('checkc','Aucune signature en attente','Les nouveaux contrats envoyés apparaissent ici.'))+'</div></div>'+
   (P.real()?'<div class="card" style="display:flex;flex-direction:column"><div class="ch"><h3>Signature</h3><span class="chip line">'+ICON('sign','sm')+'Sur l’écran</span></div><div class="cb stack" style="--g:12px"><div>'+fact('Contrats signés',String(nS))+fact('En attente de signature',String(pend.length))+fact('Brouillons',String(L.filter(function(c){return c.status==='brouillon'}).length))+'</div><p class="xs mut">Les signataires signent au doigt ou à la souris, Stabl note la date et l’heure. La signature avancée par un prestataire et la signature à distance arrivent plus tard.</p></div><div class="cf" style="margin-top:auto"><span class="grow"></span><button class="btn ghost sm" data-a="proof">'+ICON('download','sm')+'Registre</button></div></div>':'<div class="card" style="display:flex;flex-direction:column"><div class="ch"><h3>Signature et preuve</h3><span class="chip line">'+ICON('shield','sm')+'Date, heure et empreinte</span></div><div class="cb stack" style="--g:12px"><div class="hrow" style="--g:18px;align-items:flex-end"><div><div class="xs mut">Délai moyen de signature</div><div class="clf-big" style="font-size:34px">1,8<small>jour</small></div></div><div class="grow">'+C.spark([4.2,3.6,3.9,3.1,2.8,2.9,2.4,2.2,2.0,1.8],'var(--acc)')+'</div></div>'+
    '<div>'+fact('Signés en moins de 48 heures','86 %')+fact('Contrats archivés, conservés 10 ans',(206+nS)+'')+fact('Signature avancée par un prestataire','Bientôt')+'</div></div><div class="cf" style="margin-top:auto"><span class="xs mut grow">Date, heure et empreinte SHA-256 pour chaque document</span><button class="btn ghost sm" data-a="proof">'+ICON('download','sm')+'Registre</button></div></div></div>')+
   '<div class="card cla-box"><div class="cla-tool"><div class="scroll-x">'+'<div class="ar-chips2">'+[['all','Tous',L.length],['à signer','À signer',pend.length],['brouillon','Brouillons'],['signé','Signés'],['team','Équipe']].map(function(c){return '<button class="tag" data-manual data-cf="'+c[0]+'" aria-pressed="'+(CS.f===c[0])+'">'+c[1]+(c[2]!=null?' <b class="num">'+c[2]+'</b>':'')+'</button>'}).join('')+'</div>'+'</div><span class="grow"></span><div class="search hide-s" style="flex:0 1 260px">'+ICON('search','sm')+'<input class="in" id="clc-q" placeholder="Chercher un contrat…"></div></div><div id="clc-list"></div></div>'+
   '<div class="card" id="clc-tpls"><div class="ch"><div><h3>Modèles</h3><div class="xs mut">Un clic crée le contrat avec les champs déjà remplis</div></div>'+(P.real()?'':'<button class="btn sm" data-a="imp">'+ICON('upload','sm')+'Importer un modèle</button>')+'</div><div class="cb"><div class="g3" style="--g:8px">'+TPLN.map(function(t){var T=TPL[t];return '<button class="clc-tpl" data-tpl="'+E(t)+'">'+sq('acc',T.i)+'<div class="grow"><b class="s ellip" style="display:block">'+t+'</b><span class="xs mut">'+(P.real()?'Signature sur l’écran':'Signature en ligne · '+pl(T.n,'contrat'))+'</span></div></button>'}).join('')+'</div></div></div></div>';
  el.innerHTML=h;el.classList.add('cl-pg');var Q='';
  function list(){var l=L.filter(function(c){var m=cM(c);return (CS.f==='all'||(CS.f==='team'?m.staff:c.status===CS.f))&&(!Q||norm(c.title+' '+D.name(c.party)+' '+(c.horse?D.horse(c.horse).name:'')+' '+m.num).indexOf(Q)>=0)}).sort(function(a,b){var o={'à signer':0,'brouillon':1,'signé':2};return o[a.status]-o[b.status]||(a.date<b.date?1:-1)}),box=$('#clc-list',el);
    if(!l.length){box.innerHTML=U.empty('contract','Aucun contrat dans cette vue','Créez un contrat depuis un modèle, il part en signature en deux gestes.','<button class="btn sm pri" data-a="new">Créer un contrat</button>');return}
    var team=CS.f==='team'?'<div class="note" style="margin:0 16px 14px">'+ICON('team','sm')+'<span class="grow">Les contrats de travail se signent ici. Les avenants, les heures et les documents des salariés se gèrent aussi dans l’écran Équipe.</span><button class="btn sm" data-go="equipe" style="flex:none">Ouvrir Équipe</button></div>':'';
    if(ctx.mobile){box.innerHTML=team+'<div style="border-top:1px solid var(--line)">'+l.map(function(c){return '<div class="cl-row" data-ct="'+c.id+'"><div class="grow"><div class="b s ellip">'+c.title+'</div><div class="xs mut ellip">'+D.name(c.party)+(c.horse?' · '+D.horse(c.horse).name:'')+' · '+F.rel(c.date)+'</div><div class="hrow" style="--g:8px;margin-top:6px">'+U.status(c.status)+sgAv(c,3)+'</div></div>'+ICON('right','sm')+'</div>'}).join('')+'</div>';return}
    box.innerHTML=team+'<div class="tw"><table class="tbl"><thead><tr><th>Contrat</th><th>Partie</th><th>Signatures</th><th class="cla-h1">Niveau</th><th>État</th><th class="n">Montant</th><th></th></tr></thead><tbody>'+l.map(function(c){var m=cM(c),p=D.person(c.party);return '<tr class="click" data-ct="'+c.id+'"><td style="padding-left:16px"><div class="cla-id"><div><b class="ellip clc-ti">'+c.title+'</b><small><span class="mono" style="font-size:13px">'+m.num+'</span>'+(c.horse?' · '+D.horse(c.horse).name:'')+' · '+(F.days(c.date)<-6?F.dateY(c.date):F.rel(c.date))+'</small></div></div></td><td><span class="hrow" style="--g:8px;white-space:nowrap">'+U.av(p,'sm')+D.name(c.party)+'</span></td><td>'+sgAv(c)+'</td><td class="cla-h1">'+lvlChip(c)+'</td><td>'+U.status(c.status)+'</td><td class="n">'+(c.amount?F.eur(c.amount):'<span class="mut2">·</span>')+'</td><td class="n">'+(c.status==='à signer'?(P.real()?'<button class="btn sm" data-sgn="'+c.id+'">Signer</button>':'<button class="btn sm" data-rem="'+c.id+'">Relancer</button>'):c.status==='brouillon'?'<button class="btn sm" data-snd="'+c.id+'">'+(P.real()?'Passer en signature':'Envoyer')+'</button>':'<button class="btn sm ghost icon" data-pdf="'+c.id+'" title="Télécharger le PDF">'+ICON('download','sm')+'</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'}
  list();var qi=$('#clc-q',el);if(qi)qi.oninput=function(){Q=norm(this.value.trim());list()};
  var byId=function(id){return L.filter(function(c){return c.id===id})[0]};
  if(ctx.params.new){var pr={party:ctx.params.party,horse:ctx.params.horse,tpl:ctx.params.tpl,amount:ctx.params.amount};ctx.params.new=null;setTimeout(function(){sheetNewContract(pr)},60)}
  else if(ctx.params.open){var oc=byId(ctx.params.open);ctx.params.open=null;if(oc)setTimeout(function(){sheetContract(oc)},60)}
  el.addEventListener('click',function(e){var t=e.target,b;
    if(b=t.closest('[data-rem]')){e.stopPropagation();var c=byId(b.getAttribute('data-rem'));cM(c).remNow=1;b.textContent='Relancé';b.disabled=true;P.toast('Relance envoyée à '+cPend(c).filter(function(s){return s.id!=='s01'}).map(function(s){return s.name.split(' ')[0]}).join(' et ')+' par e-mail et SMS',{icon:'send'});return}
    if(b=t.closest('[data-snd]')){var c2=byId(b.getAttribute('data-snd'));c2.status='à signer';c2.date=D.iso(D.today);P.rerender();if(P.real()){sheetContract(c2);return}P.toast('Contrat envoyé en signature à '+cM(c2).sg[0].name,{icon:'send'});return}
    if(b=t.closest('[data-pdf]')){ctPdf(byId(b.getAttribute('data-pdf')));return}
    if(b=t.closest('[data-sgn]')){sheetContract(byId(b.getAttribute('data-sgn')));return}
    if(b=t.closest('[data-ct]')){sheetContract(byId(b.getAttribute('data-ct')));return}
    if(b=t.closest('[data-cf]')){CS.f=b.getAttribute('data-cf');P.$$('[data-cf]',el).forEach(function(x){x.setAttribute('aria-pressed',x.getAttribute('data-cf')===CS.f)});list();return}
    if(b=t.closest('[data-tpl]')){sheetNewContract({tpl:b.getAttribute('data-tpl')});return}
    if(b=t.closest('[data-a]')){var a=b.getAttribute('data-a');
      if(a==='new')sheetNewContract();else if(a==='tpls')$('#clc-tpls',el).scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'});
      else if(a==='remall'){b.innerHTML=ICON('check','sm')+'Relances envoyées';b.disabled=true;P.toast(pl(nW,'relance envoyée','relances envoyées')+' par e-mail et SMS',{icon:'send'})}
      else if(a==='proof')P.download('registre-des-signatures.csv',[['Référence','Contrat','Partie','Date','État','Montant']].concat(D.contracts.map(function(c){return ['CT-2026-'+String(c.id).replace(/\D/g,'').padStart(4,'0'),c.title,D.name(c.party),c.date||'',c.status||'',c.amount||'']})),null,{msg:'Registre des signatures téléchargé'});else if(a==='imp')P.toast('Modèle importé. Stabl a repéré 9 champs à remplir automatiquement.',{icon:'upload'});return}
  })}});

/* =====================================================================
   BOUTIQUE, STAGES ET CAISSE
   ===================================================================== */
P.css(`
.clb-st{display:flex;flex-direction:column;gap:12px;padding:16px;cursor:pointer;text-align:left;transition:box-shadow var(--t-2),transform var(--t-2) var(--e-out)}
.clb-st:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--line-2),var(--shadow-2)}
.clb-dt{width:54px;border-radius:12px;background:var(--acc-pale);color:var(--acc);text-align:center;padding:7px 0 6px;flex:none;font:700 19px/1 var(--f-display);letter-spacing:-.03em}
.clb-dt small{display:block;font:600 13px var(--f-text);letter-spacing:.06em;text-transform:uppercase;margin-top:3px}
.clb-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:170px;border-radius:var(--r-lg);box-shadow:inset 0 0 0 1.5px var(--line-2);color:var(--mut);text-align:center;cursor:pointer;transition:background var(--t-2);padding:16px}
.clb-add:hover{background:var(--surface)}
.clb-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0}
.clb-sum>div{padding:14px 18px}
.clb-sum>div+div{border-left:1px solid var(--line)}
.clb-sum b{display:block;font:700 24px/1.1 var(--f-display);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.clb-gc{position:relative;border-radius:18px;background:var(--navy);color:var(--navy-ink);padding:20px 22px;aspect-ratio:1.62/1;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;box-shadow:var(--shadow-2);max-width:380px;width:100%}
.clb-gc::after{content:"";position:absolute;right:-70px;top:-70px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--strass) 45%,transparent),transparent 66%);pointer-events:none}
.clb-gc .amt{font:700 44px/1 var(--f-display);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.clb-gc .code{font:500 13px var(--f-mono);letter-spacing:.08em;opacity:.75}
.clb-gc .strass{background:var(--strass);width:14px;height:14px}
.clb-pos{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(320px,1fr);gap:14px;align-items:start}
.clb-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.clb-tile{display:flex;flex-direction:column;justify-content:space-between;gap:10px;min-height:86px;padding:12px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);text-align:left;transition:transform var(--t-1) var(--e-out),box-shadow var(--t-2),background var(--t-2);position:relative}
.clb-tile:hover{box-shadow:inset 0 0 0 1px var(--line-2);background:var(--surface-2)}
.clb-tile:active{transform:scale(.96)}
.clb-tile b{font-size:13px;font-weight:600;line-height:1.25;padding-right:24px}
.clb-tile span{font-size:13px;color:var(--mut);font-variant-numeric:tabular-nums}
.clb-tile em{position:absolute;top:8px;right:8px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--acc);color:var(--acc-ink);font:700 13px var(--f-text);display:grid;place-items:center;animation:pop var(--t-3) var(--e-spring) both}
.clb-tk{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:9px 16px}
.clb-tk+.clb-tk{border-top:1px solid var(--line)}
.clb-pm{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.clb-pm button{height:44px;border-radius:10px;font-size:13px;font-weight:600;box-shadow:inset 0 0 0 1px var(--line-2);display:flex;align-items:center;justify-content:center;gap:6px;color:var(--ink-2);transition:all var(--t-2)}
.clb-pm button[aria-pressed="true"]{background:var(--navy);color:var(--navy-ink);box-shadow:none}
.clb-tpe{width:190px;margin:8px auto 0;border-radius:26px;background:var(--navy);padding:14px 14px 22px;box-shadow:var(--shadow-3);display:flex;flex-direction:column;gap:14px;align-items:center}
.clb-tpe .scr{width:100%;border-radius:14px;background:var(--surface);color:var(--ink);padding:16px 10px;text-align:center;min-height:128px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.clb-tpe .scr b{font:700 24px/1 var(--f-display);letter-spacing:-.03em}
.clb-tpe .keys{display:grid;grid-template-columns:repeat(3,22px);gap:7px}
.clb-tpe .keys i{height:9px;border-radius:3px;background:color-mix(in srgb,var(--navy-ink) 22%,transparent)}
.clb-wav{position:relative;width:38px;height:22px;overflow:hidden;margin-top:4px}
.clb-wav i{position:absolute;left:50%;top:0;border:2px solid var(--acc);border-color:var(--acc) transparent transparent transparent;border-radius:50%;transform:translateX(-50%);opacity:.2;animation:clbwav 1.2s var(--e-in-out) infinite}
.clb-wav i:nth-child(1){width:12px;height:12px;top:14px}.clb-wav i:nth-child(2){width:24px;height:24px;top:7px;animation-delay:.15s}.clb-wav i:nth-child(3){width:36px;height:36px;animation-delay:.3s}
@keyframes clbwav{50%{opacity:1}}
.clb-ok{width:46px;height:46px;border-radius:50%;background:var(--ok);display:grid;place-items:center;animation:pop var(--t-3) var(--e-spring) both}
.clb-ok svg{width:24px;height:24px;fill:none;stroke:var(--surface);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;animation:clbdraw 320ms var(--e-out) 160ms forwards}
@keyframes clbdraw{to{stroke-dashoffset:0}}
.clb-web{border-radius:var(--r-lg);overflow:hidden;box-shadow:inset 0 0 0 1px var(--line),var(--shadow-2);background:var(--surface)}
.clb-web .bar2{display:flex;align-items:center;gap:6px;padding:9px 12px;background:var(--bg-2);border-bottom:1px solid var(--line)}
.clb-web .bar2 i{width:9px;height:9px;border-radius:50%;background:var(--line-2)}
.clb-web .bar2 span{flex:1;margin-left:8px;height:24px;border-radius:7px;background:var(--surface);font:500 13px var(--f-mono);color:var(--mut);display:flex;align-items:center;gap:6px;padding:0 10px;min-width:0;white-space:nowrap;overflow:hidden}
.clb-web .hero{background:var(--navy);color:var(--navy-ink);padding:26px 24px;position:relative;overflow:hidden}
.clb-web .hero h4{color:var(--navy-ink);font-size:24px;letter-spacing:-.03em}
.clb-web .sec{padding:18px 24px;border-top:1px solid var(--line);animation:fade var(--t-3) var(--e-out) both}
.clb-web .sec h5{font:700 14px var(--f-display);letter-spacing:-.01em;margin:0 0 10px}
.clb-web .it{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--line);font-size:13px}
.clb-qr{width:96px;height:96px;color:var(--ink);background:var(--surface);border-radius:10px;padding:8px;box-shadow:inset 0 0 0 1px var(--line);flex:none}
.clb-paybar{display:none}
@container main (max-width:1080px){.clb-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.clb-pos{grid-template-columns:minmax(0,1.2fr) minmax(300px,1fr)}}
@container main (max-width:760px){.clb-pos{grid-template-columns:minmax(0,1fr)}.clb-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.clb-tile{min-height:76px}
 .clb-paybar{display:flex;position:sticky;bottom:8px;z-index:4;margin-top:12px;align-items:center;gap:12px;padding:8px 8px 8px 16px;border-radius:16px;background:var(--navy);color:var(--navy-ink);box-shadow:var(--shadow-3)}
 .clb-sum>div{padding:12px}.clb-sum b{font-size:19px}.clb-web .hero,.clb-web .sec{padding-left:16px;padding-right:16px}}
`);
var BS={tab:'stages',cat:'Favoris',cart:{p09:1,p11:2,p14:1},client:'',method:'Carte',pub:{st:1,ev:1,gc:1,es:1,dp:0,av:1},gc:50,scat:'Tout',sales:null};
function item(id){return D.shopItems.filter(function(p){return p.id===id})[0]}
function cartLines(){/* le panier d'exemple de la démo (p09, p11, p14) n'existe pas dans un vrai club : on ignore les articles introuvables */return Object.keys(BS.cart).filter(function(k){return BS.cart[k]>0&&item(k)}).map(function(k){return {p:item(k),q:BS.cart[k]}})}
function cartTot(){return sum(cartLines(),function(l){return l.p.price*l.q})}
function e2(v){return F.eur(v,v%1!==0)}
function campList(c){return D.members.filter(function(m){return m.forfait!=='f5'&&m.age<19}).sort(function(a,b){return R(a.id,c.id,999)-R(b.id,c.id,999)}).slice(0,c.taken)}
function qr(seed){var n=21,s='',f=function(x,y){var inF=function(ox,oy){var a=x-ox,b=y-oy;return a>=0&&a<7&&b>=0&&b<7?((a===0||a===6||b===0||b===6||(a>1&&a<5&&b>1&&b<5))?1:0):-1},v=inF(0,0);if(v<0)v=inF(14,0);if(v<0)v=inF(0,14);if(v>=0)return v;if((x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12))return 0;return R(seed,x+'.'+y,100)<48};
  for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(f(x,y))s+='<rect x="'+x+'" y="'+y+'" width="1.02" height="1.02"/>';return '<svg class="clb-qr" viewBox="0 0 21 21" fill="currentColor" role="img" aria-label="QR code de la page publique">'+s+'</svg>'}

function sheetCamp(c){var L=campList(c),co=D.staffer(c.coach)||{first:'À préciser',last:''},rev=c.taken*c.price;
  var sh=P.sheet({title:c.title,icon:'holiday',wide:true,body:'<div class="hrow wrap" style="--g:6px;margin-bottom:14px"><span class="chip lg">Du '+F.date(c.from)+' au '+F.dateY(c.to)+'</span><span class="chip lg">'+c.hours+'</span><span class="chip lg">'+c.level+'</span>'+(c.online?'<span class="chip acc dot lg">En vente en ligne</span>':'<span class="chip line lg">Brouillon</span>')+'</div>'+
   '<div class="g2" style="--g:14px"><div class="card flat" style="padding:4px 14px">'+fact('Encadrement',co.first+' '+co.last)+fact('Tarif adhérent',F.eur(c.price))+fact('Tarif extérieur',F.eur(c.price+30)+', licence vacances comprise')+fact('À la journée',F.eur(c.day))+fact('Options',c.opts)+'</div>'+
   '<div class="card flat pad stack" style="--g:10px;padding:14px"><div class="hrow sp"><b>'+c.taken+' inscrits sur '+c.cap+'</b><b class="num">'+F.eur(rev)+'</b></div>'+U.bar(c.taken/c.cap*100,c.taken>=c.cap?'var(--warn)':'')+'<div class="xs mut">'+(c.wait?pl(c.wait,'cavalier')+' en liste d’attente. La place se propose seule si un inscrit annule.':(c.cap-c.taken)+' places restantes. Acompte de 30 % à la réservation, solde 7 jours avant.')+'</div><div class="hrow sp" style="margin-top:4px"><span class="s b">Vente en ligne</span>'+U.tog(c.online)+'</div><div class="hrow sp"><span class="s b">Chèques-vacances et Pass’Sport acceptés</span>'+U.tog(true)+'</div></div></div>'+
   '<div class="cl-sub">Inscrits</div><div class="card flat list">'+L.map(function(m,i){var paid=R(m.id,c.id+'p',10);return '<div class="li click" data-go="adherent" data-id="'+m.id+'">'+U.av(m,'sm')+'<div class="grow"><div class="t">'+nm(m)+'</div><div class="s">'+ANS(m)+' · '+(m.galop?'Galop '+m.galop:'Débutant')+(i%4===1?' · repas du midi':'')+'</div></div><div class="r">'+(paid<6?U.chip('Payé','ok',true):paid<9?U.chip('Acompte','acc',true):U.chip('À régler','warn',true))+'</div></div>'}).join('')+'</div>',
   foot:'<button class="btn" data-f="sheet">'+ICON('doc','sm')+'Feuille d’émargement</button><button class="btn" data-f="msg">'+ICON('chat','sm')+'Écrire aux inscrits</button><button class="btn pri" data-f="add">'+ICON('plus','sm')+'Inscrire un cavalier</button>'});
  on(sh,'[data-f]',function(b){var a=b.getAttribute('data-f');if(a==='sheet')P.download('emargement-'+fname(c.title)+'.pdf',{title:'Feuille d’émargement',sub:c.title+' · du '+F.date(c.from)+' au '+F.dateY(c.to),org:D.club.name,blocks:[{table:{cols:['Cavalier','Âge','Téléphone','Arrivée','Départ'],w:[3,1,2.4,1.6,1.6],rows:L.map(function(m){return [nm(m),m.age!=null?m.age+' ans':'',m.phone||'','','']})}}]},null,{msg:'Feuille d’émargement téléchargée, '+pl(L.length,'cavalier')});else if(a==='msg')sheetMessage(L.map(function(m){return m.id}),'Bonjour {prénom},\n\nQuelques informations pratiques avant le stage « '+c.title+' » : rendez-vous à 9 h 45 au club-house, avec casque, bottes et gants.\n\n');
    else if(c.taken>=c.cap){c.wait++;sh.close();P.rerender();P.toast('Stage complet : cavalier ajouté à la liste d’attente',{icon:'waitlist'})}else{c.taken++;sh.close();P.rerender();P.toast('Cavalier inscrit, lien de paiement de l’acompte envoyé',{icon:'checkc',undo:function(){c.taken--;P.rerender()}})}})}
function sheetNewOffer(kind){var sh=P.sheet({title:kind==='stage'?'Créer un stage':'Créer une offre',icon:'plus',body:'<div class="stack" style="--g:12px"><div class="field"><span>Type</span>'+U.seg([['stage','Stage'],['anniv','Anniversaire'],['bapt','Baptême'],['event','Événement']],kind==='stage'?'stage':'anniv','data-k')+'</div><div class="field"><span>Titre</span><input class="in" data-ot value="'+(kind==='stage'?'Stage de printemps, Galops 3 à 5':'Anniversaire poney')+'"></div><div class="g2" style="--g:10px"><div class="field"><span>Du</span><input class="in" data-of value="12/04/2027" placeholder="jj/mm/aaaa"></div><div class="field"><span>Au</span><input class="in" data-oto value="16/04/2027" placeholder="jj/mm/aaaa"></div></div><div class="g2" style="--g:10px"><div class="field"><span>Places</span><input class="in num" data-oc inputmode="numeric" value="12"></div><div class="field"><span>Prix adhérent</span><input class="in num" data-op inputmode="decimal" value="260 €"></div></div><div class="field"><span>Encadrement</span><select class="in" data-oco><option value="">À préciser</option>'+D.staff.filter(function(s){return /Monit|Apprenti|Coach|Enseign/i.test(s.role||'')}).map(function(s){return '<option value="'+s.id+'">'+s.first+' '+s.last+'</option>'}).join('')+'</select></div><div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">Mettre en vente sur la page publique</b><div class="xs mut">Paiement par carte, acompte de 30 %, liste d’attente automatique</div></div>'+U.tog(true,'of-on')+'</div></div><div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">Bloquer les carrières dans le planning</b><div class="xs mut">Les reprises habituelles sont suspendues sur ces dates</div></div>'+U.tog(true)+'</div></div></div>',foot:'<button class="btn pri" data-ok>Créer et publier</button>'});
  /* l'offre est réellement enregistrée (avant : simple message, rien n'était créé) : stage → D.camps, autre offre → D.clubEvents */
  $('[data-ok]',sh).onclick=function(){var v=function(s){var e=$(s,sh);return e?String(e.value).trim():''},iso=function(t){var m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);return m?m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2):(/^\d{4}-\d{2}-\d{2}$/.test(t)?t:'')},
      ks=$('[data-k][aria-selected="true"]',sh),k=ks?ks.getAttribute('data-k'):kind,
      title=v('[data-ot]'),from=iso(v('[data-of]')),to=iso(v('[data-oto]'))||from,cap=parseInt(v('[data-oc]'),10)||0,price=parseFloat(v('[data-op]').replace(/[^\d,.]/g,'').replace(',','.'))||0,
      on=($('#of-on',sh)||{getAttribute:function(){return 'true'}}).getAttribute('aria-checked')!=='false',id=function(p){return window.PL&&PL.uid?PL.uid(p):p+Date.now().toString(36)};
    if(!title){P.toast('Donnez un titre à l’offre',{icon:'alert'});return}
    if(!from){P.toast('Indiquez la date au format jj/mm/aaaa',{icon:'alert'});return}
    if(k==='stage'){var days=Math.max(1,Math.round((new Date(to)-new Date(from))/864e5)+1);
      D.camps=D.camps||[];D.camps.unshift({id:id('st'),title:title,from:from,to:to,hours:'',level:'',cap:cap,taken:0,wait:0,price:price,day:Math.round(price/days),coach:v('[data-oco]'),online:on,opts:''})}
    else{var KN={anniv:['Anniversaire poney','gift'],bapt:['Baptême poney','child'],event:['Événement','star']}[k]||['Événement','star'];
      D.clubEvents=D.clubEvents||[];D.clubEvents.unshift({id:id('ev'),kind:KN[0],title:title,date:from,time:'',who:'',n:0,cap:cap,price:price,st:on?'En vente en ligne':'Non publié',ok:true,icon:KN[1]})}
    sh.close();P.rerender();P.toast(on?'Offre créée et publiée sur la page du club':'Offre créée',{icon:'checkc'})}}
/* ---------- Clôture de caisse : totaux, comptage, ticket Z non modifiable, attestation ---------- */
var FOND=150,GT0=48210.4;
/* nom du club dans le texte des contrats : le vrai club, jamais celui de la démo */
function GER(){return P.real()&&P.roles.gerant&&P.roles.gerant.who||'s01'}
function CN0(){return P.real()?E(D.club.name||'le club'):'Écurie des Tilleuls'}
function CLE(){return P.real()?'Le club '+CN0():'L’Écurie des Tilleuls'}
function CDE(){return P.real()?'du club '+CN0():'de l’Écurie des Tilleuls'}
function zLines(c){return [[(P.real()?(D.club.name||''):'Écurie des Tilleuls')+' · SIRET '+(D.club.siret||'')],['Clôture journalière '+c.z],['Mardi 17 novembre 2026 à '+c.at],[''],['Ventes',String(c.n)],['Total TTC',e2(c.tot)]].concat(Object.keys(c.by).map(function(k){return ['  '+k,e2(c.by[k])]}),[['Fond de caisse',e2(FOND)],['Espèces attendues',e2(c.expect)],['Espèces comptées',e2(c.counted)],['Écart',(c.gap>0?'+':'')+e2(c.gap)],['Grand total perpétuel',e2(GT0+c.tot)],[''],['Empreinte '+c.hash]])}
function zHtml(c){return '<div class="clb-z">'+zLines(c).map(function(l){return l.length>1?'<div class="hrow sp"><span>'+l[0]+'</span><b>'+l[1]+'</b></div>':'<div>'+(l[0]||'&nbsp;')+'</div>'}).join('')+'</div>'}
function closeDay(after){var S=BS.sales,by={};S.forEach(function(s){by[s.method]=(by[s.method]||0)+s.amount});var tot=sum(S,function(s){return s.amount}),expect=FOND+(by['Espèces']||0);
  var c={z:'Z-2026-11-17',at:'9 h 41',n:S.length,tot:tot,by:by,expect:expect,counted:expect,gap:0,hash:(hsh('z'+tot+S.length).toString(16)+hsh('k'+S.length).toString(16)).slice(0,16)};
  var sh=P.sheet({title:'Clôture du mardi 17 novembre',icon:'lock',wide:true,body:function(b){
    b.innerHTML='<div class="clp-cols b" style="--g:16px"><div class="stack" style="--g:14px"><div><div class="cl-sub">Totaux par moyen de paiement</div><div class="card flat" style="padding:4px 14px">'+Object.keys(by).map(function(k){return fact(k,e2(by[k]))}).join('')+fact('<span style="color:var(--ink);font-weight:600">Total de la journée</span>','<span class="l num">'+e2(tot)+'</span>')+'</div></div>'+
     '<div><div class="cl-sub">Comptage des espèces</div><div class="card flat" style="padding:12px 14px"><div class="g2" style="--g:10px"><div class="field"><span>Fond de caisse</span><div class="in num hrow">'+e2(FOND)+'</div></div><label class="field"><span>Espèces comptées</span><input class="in num" data-cnt inputmode="decimal" value="'+String(expect.toFixed(2)).replace('.',',')+'"></label></div><div class="cl-f" style="margin-top:8px"><span>Attendu dans le tiroir</span><b class="num">'+e2(expect)+'</b></div><div class="cl-f"><span>Écart</span><b class="num okc" data-gap>'+e2(0)+'</b></div></div></div>'+
     '<div class="card flat clb-att"><div class="hrow" style="--g:12px;align-items:flex-start">'+sq('ok','shield')+'<div class="grow"><b class="s">Attestation de conformité</b><div class="xs mut" style="margin-top:2px">Logiciel de caisse conforme à l’article 286 du Code général des impôts : données inaltérables, sécurisées, conservées et archivées. Attestation individuelle de l’éditeur à présenter en cas de contrôle.</div></div></div><button class="btn sm" data-att style="margin-top:10px">'+ICON('download','sm')+'Télécharger l’attestation</button></div></div>'+
     '<div class="stack" style="--g:10px"><div class="cl-sub" style="margin:0">Ticket de clôture</div><div data-zt>'+zHtml(c)+'</div><p class="xs mut">Le ticket Z est signé et chaîné au précédent. Une fois la journée clôturée, il ne peut plus être modifié : une erreur se corrige par une écriture d’annulation le jour suivant.</p></div></div>'},
   foot:'<button class="btn ghost" data-x2>Annuler</button><button class="btn pri" data-ok>'+ICON('lock','sm')+'Clôturer et archiver</button>'});
  sh.addEventListener('input',function(e){if(!e.target.matches('[data-cnt]'))return;c.counted=Math.max(0,parseFloat(String(e.target.value).replace(',','.'))||0);c.gap=Math.round((c.counted-c.expect)*100)/100;var g=$('[data-gap]',sh);g.textContent=(c.gap>0?'+':'')+e2(c.gap);g.className='num '+(c.gap===0?'okc':'warnc');$('[data-zt]',sh).innerHTML=zHtml(c)});
  $('[data-x2]',sh).onclick=sh.close;
  on(sh,'[data-att]',function(){docPdf('attestation-de-conformite-caisse.pdf',$('.sb',sh),'Attestation de conformité','Attestation de conformité téléchargée en PDF')});
  $('[data-ok]',sh).onclick=function(){BS.closed=c;var b=$('.sb',sh);
    b.innerHTML='<div class="clb-done"><span class="orb">'+ICON('lock')+'<span class="strass"></span></span><h3>Journée clôturée</h3><p class="s mut">'+pl(c.n,'vente archivée','ventes archivées')+' pour '+e2(c.tot)+(c.gap?', écart de caisse de '+(c.gap>0?'+':'')+e2(c.gap)+' noté au journal':', aucun écart de caisse')+'. Les écritures partent en comptabilité.</p></div><div style="max-width:420px;margin:0 auto;width:100%"><div class="hrow sp" style="margin-bottom:8px"><span class="cl-sub" style="margin:0">Ticket '+c.z+'</span><span class="chip line">'+ICON('lock','sm')+'Non modifiable</span></div>'+zHtml(c)+'</div>';P.animate(b);
    $('.sf',sh).innerHTML='<button class="btn" data-zdl>'+ICON('download','sm')+'Ticket Z en PDF</button><button class="btn pri" data-end>Terminer</button>';
    $('[data-zdl]',sh).onclick=function(){docPdf('ticket-'+fname(String(c.z))+'.pdf',$('.sb',sh),'Ticket '+c.z,'Ticket '+c.z+' téléchargé')};$('[data-end]',sh).onclick=function(){sh.close();after();P.toast('Journée clôturée, ticket '+c.z+' archivé',{icon:'lock'})}};return sh}

/* ---------- Page publique : formulaire d'inscription et bloc à coller dans un site ---------- */
BS.fields=BS.fields||[['nom','Nom et prénom du cavalier','req',1],['mail','E-mail du payeur','req',1],['naiss','Date de naissance','req',0],['tel','Téléphone','req',0],['niv','Niveau ou dernier galop','opt',0],['cren','Créneau souhaité','req',0],['resp','Responsable légal, pour un mineur','req',0],['sante','Questionnaire de santé','req',0],['img','Droit à l’image','opt',0],['sepa','Mandat de prélèvement SEPA','opt',0],['conn','Comment nous avez-vous connus ?','off',0]];
BS.blk=BS.blk||'inscription';
var FSL={req:'Obligatoire',opt:'Facultatif',off:'Masqué'},FNX={req:'opt',opt:'off',off:'req'};
function formCard(){var vis=BS.fields.filter(function(f){return f[2]!=='off'});
  return '<div class="card"><div class="ch"><div><h3>Formulaire d’inscription</h3><div class="xs mut">Touchez un champ pour le rendre obligatoire, facultatif ou masqué</div></div><button class="btn ghost sm" data-a="fadd">'+ICON('plus','sm')+'Ajouter un champ</button></div><div class="list" style="padding:6px 0">'+
   BS.fields.map(function(f){return '<div class="li"><div class="grow"><div class="t">'+f[1]+'</div>'+(f[3]?'<div class="s">Toujours demandé</div>':'')+'</div><button class="clb-fs '+f[2]+'" data-manual data-fld="'+f[0]+'"'+(f[3]?' disabled':'')+' title="Changer le statut du champ">'+FSL[f[2]]+'</button></div>'}).join('')+'</div>'+
   '<div class="cf"><span class="xs mut grow">'+pl(vis.length,'champ')+', environ '+Math.max(2,Math.round(vis.length*.4))+' minutes à remplir</span><button class="btn sm pri" data-a="fsave">Publier le formulaire</button></div></div>'}
function blkCode(){var k=BS.blk;return E('<div id="stabl-'+k+'"></div>\n<script src="https://tilleuls.stablapp.fr/bloc.js" data-bloc="'+k+'" async><'+'/script>')}
function blkCard(){return '<div class="card"><div class="ch"><div><h3>Bloc pour votre site</h3><div class="xs mut">À coller dans WordPress, Wix ou tout autre site</div></div></div><div class="cb stack" style="--g:12px"><div class="scroll-x">'+U.seg([['inscription','Inscription'],['stages','Stages'],['reservation','Réservation']],BS.blk,'data-blk')+'</div><pre class="clb-code" data-code>'+blkCode()+'</pre><div class="hrow wrap" style="--g:6px"><button class="btn sm pri" data-a="ccopy">'+ICON('copy','sm')+'Copier le code</button><button class="btn sm" data-a="cmail">'+ICON('mail','sm')+'Envoyer à mon webmestre</button></div><span class="xs mut">Le bloc reprend les couleurs du club et se met à jour tout seul quand vous modifiez le formulaire.</span></div></div>'}
function formPreview(){var vis=BS.fields.filter(function(f){return f[2]!=='off'});return '<div class="sec"><h5>S’inscrire en ligne</h5><div class="clb-ff">'+vis.map(function(f){return '<div><span>'+f[1]+(f[2]==='req'?' <b class="acc">*</b>':'')+'</span><i></i></div>'}).join('')+'<span class="btn pri sm" style="pointer-events:none;align-self:flex-start">Envoyer ma demande</span></div></div>'}
function sheetField(after){var req='opt';var sh=P.sheet({title:'Ajouter un champ',icon:'plus',body:'<div class="stack" style="--g:12px"><div class="field"><span>Intitulé du champ</span><input class="in" data-fn placeholder="Exemple : taille du cavalier"></div><div class="field"><span>Type de réponse</span><select class="in"><option>Texte court</option><option>Choix dans une liste</option><option>Case à cocher</option><option>Date</option><option>Document à joindre</option></select></div><div class="field"><span>Statut</span>'+U.seg([['req','Obligatoire'],['opt','Facultatif']],'opt','data-rq')+'</div></div>',foot:'<button class="btn pri" data-ok>Ajouter au formulaire</button>'});
  on(sh,'[data-rq]',function(b){req=b.getAttribute('data-rq')});
  $('[data-ok]',sh).onclick=function(){var n=($('[data-fn]',sh).value||'').trim();if(!n){$('[data-fn]',sh).focus();P.toast('Donnez un intitulé au champ',{icon:'info'});return}BS.fields.push(['x'+Date.now(),E(n),req,0]);sh.close();after();P.toast('Champ « '+E(n)+' » ajouté au formulaire',{icon:'plus'})}}

function payFlow(done){var tot=cartTot(),n=sum(cartLines(),function(l){return l.q}),card=BS.method==='Carte',who=BS.client?nm(D.member(BS.client)):'Client de passage';
  var sh=P.sheet({title:card?'Paiement par carte':'Encaissement',icon:'card',body:function(b){b.innerHTML='<div class="stack" style="--g:14px;align-items:center;text-align:center">'+(card?'<div class="clb-tpe"><div class="scr" data-scr><span class="xs mut">Présentez la carte</span><b class="num">'+e2(tot)+'</b><span class="clb-wav"><i></i><i></i><i></i></span></div><div class="keys">'+'<i></i>'.repeat(12)+'</div></div><p class="s mut" data-msg>Montant envoyé au terminal de l’accueil. En attente de la carte…</p>':'<div class="clb-ok"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></div><div><div class="clf-big">'+e2(tot)+'</div><p class="s mut" style="margin-top:6px">'+BS.method+' · '+who+'</p></div>')+'<div data-after style="width:100%"></div></div>';if(!card)fin();else setTimeout(function(){if(!sh.isConnected)return;$('[data-scr]',sh).innerHTML='<div class="clb-ok"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></div><b class="num">'+e2(tot)+'</b><span class="xs okc b">Paiement accepté</span>';$('[data-msg]',sh).textContent='Carte sans contact · autorisation 482913';fin()},P.RM?100:1900)}});
  function fin(){var t=new Date(D.today),hh=t.getHours()+' h '+String(t.getMinutes()).padStart(2,'0');BS.sales.unshift({t:String(hh).padStart(7,'0'),who:who,what:cartLines().map(function(l){return (l.q>1?l.q+' × ':'')+l.p.name}).join(', '),amount:tot,method:BS.method});cartLines().forEach(function(l){if(l.p.stock!=null)l.p.stock=Math.max(0,l.p.stock-l.q);l.p.sold+=l.q});BS.cart={};
    $('[data-after]',sh).innerHTML='<div class="card flat" style="padding:4px 14px;text-align:left">'+fact('Client',who)+fact('Articles',n)+fact('Ticket','T-2026-11-17-0'+(40+BS.sales.length))+'</div><div class="hrow" style="margin-top:14px"><button class="btn grow" data-rc>'+ICON('mail','sm')+'Envoyer le reçu</button><button class="btn pri grow" data-nv>Nouvelle vente</button></div>';
    $('[data-rc]',sh).onclick=function(){this.innerHTML=ICON('check','sm')+'Reçu envoyé';this.disabled=true;P.toast('Reçu envoyé par e-mail',{icon:'mail'})};$('[data-nv]',sh).onclick=function(){sh.close()};done()}}

P.mod({id:'boutique',role:'gerant',group:'Club',title:'Boutique et stages',icon:'shop',n:70,phoneTitle:'Boutique',
 render:function(el,ctx){
  if(!BS.sales)BS.sales=D.sales.slice();if(ctx.params.tab){BS.tab=ctx.params.tab;ctx.params.tab=null}
  var camps=D.camps,ins=sum(camps,function(c){return c.taken}),day=sum(BS.sales,function(s){return s.amount});
  el.innerHTML=U.ph('Boutique et stages',camps.filter(function(c){return c.online}).length+' stages en vente · '+ins+' inscrits · '+e2(day)+' encaissés à la caisse aujourd’hui',
    '<button class="btn" data-a="new">'+ICON('plus','sm')+'Créer une offre</button><button class="btn pri" data-a="pos">'+ICON('card','sm')+'Ouvrir la caisse</button>')+
   U.tabs([['stages','Stages et vacances'],['events','Anniversaires et événements'],['gift','Cartes cadeaux'],['shop','Sellerie'],['pos','Caisse'],['web','Page publique']],BS.tab,'data-bt')+'<div data-body style="margin-top:16px"></div>';
  el.classList.add('cl-pg');
  function tStages(){var cap=sum(camps,function(c){return c.cap}),rev=sum(camps,function(c){return c.taken*c.price});
    return '<div class="stack rise" style="--g:14px"><div class="cla-hks k3'+(ctx.mobile?' mob':'')+'">'+hk({dom:'argent',tint:true,illu:'trophee',mob:ctx.mobile,icon:'euro',lab:'Recette prévue des stages',val:F.eur(rev),sub:camps.length?pl(camps.length,'stage')+' ouvert'+(camps.length>1?'s':'')+' aux vacances':'Aucun stage ouvert pour l’instant'})+hk({dom:'cavaliers',icon:'members',lab:'Inscrits',val:'<span data-count="'+ins+'">'+ins+'</span>'+(cap?'<small>/'+cap+'</small>':''),sub:cap?pl(cap-ins,'place')+' encore libre'+(cap-ins>1?'s':''):'Les inscriptions apparaîtront ici'})+hk({dom:'cavaliers',icon:'globe',lab:'Réservés en ligne',val:P.real()?'—':'78<small> %</small>',sub:P.real()?'mesuré dès vos premières réservations en ligne':'sans passer par l’accueil'})+'</div>'+
     '<div class="g3">'+camps.map(function(c){var a=new Date(c.from+'T12:00:00'),full=c.taken>=c.cap,co=D.staffer(c.coach)||{first:'Encadrement à préciser',last:''};return '<button class="card clb-st" data-camp="'+c.id+'"><div class="hrow" style="--g:12px;align-items:flex-start"><div class="clb-dt">'+a.getDate()+'<small>'+F.date(c.from).split(' ')[1]+'</small></div><div class="grow"><b style="display:block;line-height:1.25">'+c.title+'</b><span class="xs mut">'+pl(Math.round((new Date(c.to)-new Date(c.from))/864e5)+1,'jour')+' · '+c.level+'</span></div></div>'+
       '<div class="stack" style="--g:6px"><div class="hrow sp s"><span><b class="num">'+c.taken+'</b> <span class="mut">inscrits sur '+c.cap+'</span></span>'+(full?U.chip('Complet · '+c.wait+' en attente','warn'):c.online?U.chip((c.cap-c.taken)+' places','ok'):U.chip('Brouillon','line'))+'</div>'+U.bar(c.taken/c.cap*100,full?'var(--warn)':'')+'</div>'+
       '<div class="hrow sp"><span class="hrow" style="--g:8px">'+U.av(co,'sm')+'<span class="s mut">'+co.first+'</span></span><b class="num">'+F.eur(c.price)+'</b></div></button>'}).join('')+
      '<button class="clb-add" data-a="newst">'+ICON('plus','lg')+'<b style="color:var(--ink)">Créer un stage</b><span class="s">Dates, places, tarifs, options et vente en ligne</span></button></div></div>'}
  function tEvents(){var ev=D.clubEvents.slice().sort(function(a,b){return a.date<b.date?-1:1});
    return '<div class="clp-cols rise"><div class="card"><div class="ch" style="padding-bottom:10px"><h3>À venir</h3><span class="xs mut">'+ev.length+' dates jusqu’à Noël</span></div><div style="border-top:1px solid var(--line)">'+ev.map(function(e){var a=new Date(e.date+'T12:00:00');return '<div class="cl-row" data-ev="'+e.id+'"><div class="clb-dt" style="width:48px;font-size:17px">'+a.getDate()+'<small>'+F.date(e.date).split(' ')[1]+'</small></div><div class="grow"><div class="b s ellip">'+e.title+'</div><div class="xs mut ellip">'+e.kind+' · '+e.time+' · '+e.who+'</div><div class="xs '+(e.ok?'mut':'warnc b')+'" style="margin-top:3px">'+e.st+'</div></div><div style="text-align:right;flex:none"><b class="num s">'+e.n+' / '+e.cap+'</b><div class="xs mut">'+(e.price?F.eur(e.price)+(e.kind==='Baptême poney'?' l’unité':e.kind==='Événement du club'?' le repas':''):'Gratuit')+'</div></div></div>'}).join('')+'</div></div>'+
     '<div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Formules réservables</h3><button class="btn ghost sm" data-a="new">'+ICON('plus','sm')+'Ajouter</button></div><div class="list" style="padding:6px 0">'+[['gift','Anniversaire poney','2 h 30, jusqu’à 12 enfants, goûter compris',220,1],['child','Baptême poney','15 minutes en main, dès 3 ans',12,1],['route','Balade découverte','1 heure en forêt, dès le Galop 2',35,1],['key','Privatisation du club-house','Demi-journée, 40 personnes',150,0]].map(function(f){return '<div class="li">'+sq('acc',f[0],'sm')+'<div class="grow"><div class="t">'+f[1]+' <span class="mut num" style="font-weight:500">· '+F.eur(f[3])+'</span></div><div class="s">'+f[2]+'</div></div>'+U.tog(f[4])+'</div>'}).join('')+'</div><div class="cf"><span class="xs mut">L’interrupteur publie la formule sur la page de réservation du club.</span></div></div>'+
      '<div class="note warn">'+ICON('alert','sm')+'<span class="grow">L’acompte de l’anniversaire de Sacha n’est pas payé, à 11 jours de la date.</span><button class="btn sm" data-a="relev" style="flex:none">Relancer</button></div></div></div>'}
  function tGift(){var G=D.giftcards,out=sum(G,function(g){return g.rest});
    return '<div class="clp-cols b rise"><div class="card"><div class="ch"><h3>Créer une carte cadeau</h3></div><div class="cb stack" style="--g:14px"><div class="clb-gc" style="align-self:center"><div class="hrow sp"><span class="hrow" style="--g:8px">'+LOGO(20,'var(--navy-ink)','var(--strass)')+'<b>Écurie des Tilleuls</b></span><span class="strass"></span></div><div><div class="amt" data-gca>'+BS.gc+' €</div><div class="s" style="opacity:.8;margin-top:4px">Carte cadeau · valable 1 an</div></div><div class="code">TIL-7H5R-26</div></div>'+
      '<div class="field"><span>Montant</span><div class="hrow wrap" style="--g:6px">'+[30,50,100,150,290].map(function(v){return '<button class="tag" data-manual data-gc="'+v+'" aria-pressed="'+(v===BS.gc)+'">'+(v===290?'Carte 10 séances':v+' €')+'</button>'}).join('')+'</div></div>'+
      '<div class="g2" style="--g:10px"><div class="field"><span>Offerte par</span><input class="in" placeholder="Nom de l’acheteur"></div><div class="field"><span>Pour</span><input class="in" placeholder="Prénom du cavalier"></div></div><button class="btn pri" data-a="gcnew">'+ICON('gift','sm')+'Encaisser et envoyer la carte</button><span class="xs mut" style="text-align:center">Envoyée par e-mail en PDF, ou imprimée à l’accueil. Utilisable en ligne et à la caisse.</span></div></div>'+
     '<div class="card"><div class="ch" style="padding-bottom:10px"><div><h3>Cartes en circulation</h3><div class="xs mut">'+F.eur(out)+' restent à utiliser</div></div><span class="chip">'+G.length+' cartes</span></div><div style="border-top:1px solid var(--line)">'+G.map(function(g){return '<div class="cl-row" data-gcd="'+g.code+'">'+sq(g.rest?'acc':'ok','gift')+'<div class="grow"><div class="b s ellip">'+(g.to==='À attribuer'?'À attribuer':'Pour '+g.to)+' <span class="mut" style="font-weight:500">· '+(g.to==='À attribuer'?'achetée par ':'de ')+g.buyer+'</span></div><div class="xs mut"><span class="mono" style="font-size:13px">'+g.code+'</span> · '+F.date(g.date)+' · '+g.msg+'</div><div style="margin-top:7px;max-width:220px">'+U.bar(g.rest/g.amount*100,g.rest?'':'var(--ok)')+'</div></div><div style="text-align:right;flex:none"><b class="num s">'+F.eur(g.rest)+'</b><div class="xs mut num">sur '+F.eur(g.amount)+'</div></div></div>'}).join('')+'</div></div></div>'}
  function tShop(){var I=D.shopItems.filter(function(p){return BS.scat==='Tout'||p.cat===BS.scat}),low=D.shopItems.filter(function(p){return p.stock!=null&&p.stock<p.min});
    return '<div class="stack rise" style="--g:14px">'+(low.length?'<div class="note warn">'+ICON('stock','sm')+'<span class="grow"><b>'+pl(low.length,'article')+' sous le seuil</b> : '+low.map(function(p){return p.name.toLowerCase()+' ('+p.stock+')'}).join(', ')+'.</span><button class="btn sm" data-a="order" style="flex:none">Préparer la commande</button></div>':'')+
     '<div class="card cla-box"><div class="cla-tool"><div class="scroll-x">'+U.seg(['Tout','Sellerie','Séances','Club-house'],BS.scat,'data-sc')+'</div><span class="grow"></span><button class="btn sm" data-a="addp">'+ICON('plus','sm')+'Ajouter un article</button></div>'+
      (ctx.mobile?'<div style="border-top:1px solid var(--line)">'+I.map(function(p){var lw=p.stock!=null&&p.stock<p.min;return '<div class="cl-row" data-prod="'+p.id+'">'+sq(lw?'warn':'acc',p.icon)+'<div class="grow"><div class="b s ellip">'+p.name+'</div><div class="xs '+(lw?'warnc b':'mut')+'">'+(p.stock==null?'Sans stock':p.stock+' en stock')+' · '+p.sold+' vendus</div></div><b class="num s">'+e2(p.price)+'</b></div>'}).join('')+'</div>':
       '<div class="tw"><table class="tbl"><thead><tr><th>Article</th><th>Catégorie</th><th class="n">Prix TTC</th><th class="n">TVA</th><th>Stock</th><th class="n">Vendus en novembre</th><th class="n">Recette</th></tr></thead><tbody>'+I.map(function(p){var lw=p.stock!=null&&p.stock<p.min;return '<tr class="click" data-prod="'+p.id+'"><td style="padding-left:16px"><div class="cla-id">'+sq(lw?'warn':'acc',p.icon,'sm')+'<b>'+p.name+'</b></div></td><td class="mut">'+p.cat+'</td><td class="n">'+e2(p.price)+'</td><td class="n mut">'+String(p.vat).replace('.',',')+' %</td><td>'+(p.stock==null?'<span class="mut">Sans stock</span>':'<div class="hrow" style="--g:10px"><div style="width:70px">'+U.bar(Math.min(100,p.stock/(p.min*3)*100),lw?'var(--warn)':'')+'</div><span class="num '+(lw?'warnc b':'')+'">'+p.stock+'</span></div>')+'</td><td class="n">'+p.sold+'</td><td class="n b">'+F.eur(p.sold*p.price)+'</td></tr>'}).join('')+'</tbody></table></div>')+'</div></div>'}
  function tPos(){var cats=['Favoris','Séances','Sellerie','Club-house'],I=D.shopItems.filter(function(p){return BS.cat==='Favoris'?['p01','p02','p03','p09','p11','p05','p13','p14','p15','p16','p10','p04'].indexOf(p.id)>=0:p.cat===BS.cat}),L=cartLines(),tot=cartTot(),n=sum(L,function(l){return l.q}),vat=sum(L,function(l){return l.p.price*l.q*(1-1/(1+l.p.vat/100))});
    return '<div class="clb-pos"><div class="stack" style="--g:14px">'+(BS.closed?'<div class="note ok">'+ICON('lock','sm')+'<span>Journée clôturée à '+BS.closed.at+', ticket '+BS.closed.z+' archivé. Les nouvelles ventes ouvrent la journée du mercredi 18 novembre.</span></div>':'')+'<div class="hrow sp wrap"><div class="scroll-x">'+U.seg(cats,BS.cat,'data-pc')+'</div>'+(BS.closed?'':'<button class="btn sm only-s" data-a="close">'+ICON('lock','sm')+'Clôturer la journée</button>')+'<button class="btn sm ghost hide-s" data-a="scan">'+ICON('scan','sm')+'Scanner un article</button></div><div class="clb-tiles">'+I.map(function(p){var q=BS.cart[p.id];return '<button class="clb-tile" data-add="'+p.id+'">'+(q?'<em>'+q+'</em>':'')+'<b>'+p.name+'</b><span>'+e2(p.price)+'</span></button>'}).join('')+'</div>'+
      '<div class="card hide-s"><div class="ch" style="padding-bottom:10px"><div><h3>Ventes du jour</h3><div class="xs mut">Journal chaîné et non modifiable, une erreur se corrige par une annulation</div></div>'+(BS.closed?U.chip('Clôturée à '+BS.closed.at,'ok',true):'<button class="btn sm" data-a="close">'+ICON('lock','sm')+'Clôturer la journée</button>')+'</div><div class="list" style="border-top:1px solid var(--line)">'+BS.sales.slice(0,5).map(function(s){return '<div class="li"><span class="s num mut" style="width:54px">'+s.t.replace(/^0+(?=\d)/,'').trim()+'</span><div class="grow"><div class="t ellip">'+s.what+'</div><div class="s">'+s.who+' · '+s.method+'</div></div><b class="num s">'+e2(s.amount)+'</b></div>'}).join('')+'</div></div></div>'+
     '<div class="card" id="clb-ticket"><div class="ch"><h3>Ticket</h3>'+(n?'<button class="btn ghost sm" data-a="clear">Vider</button>':'')+'</div><div class="cb" style="padding-bottom:10px"><select class="in" data-client><option value="">Client de passage</option>'+D.members.slice(0,40).map(function(m){return '<option value="'+m.id+'"'+(BS.client===m.id?' selected':'')+'>'+nm(m)+(m.balance<0?' · doit '+F.eur(-m.balance):'')+'</option>'}).join('')+'</select></div>'+
      (L.length?'<div style="border-top:1px solid var(--line)">'+L.map(function(l){return '<div class="clb-tk"><div style="min-width:0"><div class="b s ellip">'+l.p.name+'</div><div class="xs mut num">'+e2(l.p.price)+' l’unité</div></div><span class="cl-qty"><button data-q="'+l.p.id+'" data-d="-1" title="Retirer">'+ICON('minus','sm')+'</button><b>'+l.q+'</b><button data-q="'+l.p.id+'" data-d="1" title="Ajouter">'+ICON('plus','sm')+'</button></span><b class="num s" style="min-width:56px;text-align:right">'+e2(l.p.price*l.q)+'</b></div>'}).join('')+'</div>':U.empty('bag','Ticket vide','Touchez un article pour l’ajouter.'))+
      '<div class="cb stack" style="--g:12px;border-top:1px solid var(--line)"><div><div class="cl-f"><span>Dont TVA</span><b class="num">'+F.eur(vat,true)+'</b></div><div class="cl-f"><span style="color:var(--ink);font-weight:600">Total</span><b class="clf-big" style="font-size:30px">'+F.eur(tot,true)+'</b></div></div>'+
       '<div class="clb-pm">'+[['Carte','card'],['Espèces','wallet'],['Chèque','doc'],['Chèques-vacances','ticket'],['Carte cadeau','gift'],['Sur le compte','user']].map(function(m){return '<button data-manual data-pm="'+m[0]+'" aria-pressed="'+(BS.method===m[0])+'">'+(m[0].length<9?ICON(m[1],'sm'):'')+m[0]+'</button>'}).join('')+'</div>'+
       '<button class="btn pri lg block" data-a="pay"'+(n?'':' disabled')+'>Encaisser '+F.eur(tot,true)+'</button><span class="xs mut" style="text-align:center">Terminal de carte de l’accueil connecté · reçu par e-mail ou imprimé</span></div></div></div>'+
     (n?'<div class="clb-paybar"><div class="grow"><b class="num">'+F.eur(tot,true)+'</b><div class="xs" style="opacity:.7">'+pl(n,'article')+' · '+BS.method+'</div></div><button class="btn pri lg" data-a="pay">Encaisser</button></div>':'')}
  function tWeb(){var pb=BS.pub,T=[['st','Stages et vacances','Réservation et acompte en ligne'],['ev','Baptêmes et anniversaires','Choix du créneau, paiement à la réservation'],['gc','Cartes cadeaux','Achat et envoi par e-mail'],['es','Séance d’essai','Formulaire, rappel par le club sous 24 h'],['dp','Annonces de demi-pension','Candidature ouverte aux cavaliers extérieurs'],['av','Avis des cavaliers','4,8 sur 5 pour 126 avis vérifiés']];
    return '<div class="clp-cols b rise"><div class="stack" style="--g:14px"><div class="card"><div class="ch"><h3>Adresse de la page</h3>'+U.chip('En ligne','ok',true)+'</div><div class="cb"><div class="hrow" style="--g:14px;align-items:flex-start">'+qr('tilleuls')+'<div class="grow stack" style="--g:8px"><div class="mono ellip" style="padding:9px 10px;border-radius:9px;background:var(--bg-2)">tilleuls.stablapp.fr</div><div class="hrow wrap" style="--g:6px"><button class="btn sm" data-a="copy">'+ICON('copy','sm')+'Copier</button><button class="btn sm" data-a="qr">'+ICON('qr','sm')+'Affiche avec QR code</button></div><span class="xs mut">À coller sur votre site, votre fiche Google et vos réseaux.</span></div></div></div></div>'+
      '<div class="card"><div class="ch"><h3>Ce que le public peut réserver</h3></div><div class="list" style="padding:6px 0">'+T.map(function(t){return '<div class="li"><div class="grow"><div class="t">'+t[1]+'</div><div class="s">'+t[2]+'</div></div><button class="tog" data-manual data-pub="'+t[0]+'" role="switch" aria-checked="'+!!pb[t[0]]+'"></button></div>'}).join('')+'</div></div>'+
      '<div class="card clb-sum"><div><span class="xs mut">Visites en novembre</span><b>412</b></div><div><span class="xs mut">Réservations</span><b>38</b></div><div><span class="xs mut">Recette en ligne</span><b>'+F.eur(4260)+'</b></div></div></div>'+
     '<div class="clb-web" data-web>'+web()+'</div></div>'+'<div class="clp-cols b" style="margin-top:14px">'+formCard()+blkCard()+'</div>'}
  function web(){var pb=BS.pub;return '<div class="bar2"><i></i><i></i><i></i><span>'+ICON('lock','sm')+'tilleuls.stablapp.fr</span></div><div class="hero"><div class="hrow" style="--g:10px;margin-bottom:14px">'+LOGO(22,'var(--navy-ink)','var(--strass)')+'<b>Écurie des Tilleuls</b>'+(pb.av?'<span class="chip" style="margin-left:auto;background:color-mix(in srgb,var(--navy-ink) 14%,transparent);color:var(--navy-ink)">'+ICON('star','sm')+'4,8 · 126 avis</span>':'')+'</div><h4>Montez à cheval à Saint-Arnoult-en-Yvelines</h4><p class="s" style="opacity:.75;margin-top:6px">Club FFE, 46 boxes, manège couvert. Du baby poney au concours.</p><div class="hrow wrap" style="margin-top:16px;--g:8px"><span class="btn pri sm" style="pointer-events:none">Réserver une activité</span>'+(pb.es?'<span class="btn sm" style="pointer-events:none;background:color-mix(in srgb,var(--navy-ink) 14%,transparent);color:var(--navy-ink);box-shadow:none">Demander une séance d’essai</span>':'')+'</div></div>'+
    (pb.st?'<div class="sec"><h5>Stages des vacances de Noël</h5><div class="stack" style="--g:8px">'+D.camps.filter(function(c){return c.online}).slice(0,3).map(function(c){var full=c.taken>=c.cap;return '<div class="it"><div class="grow"><b>'+c.title+'</b><div class="xs mut">Du '+F.date(c.from)+' au '+F.date(c.to)+' · '+c.level+'</div></div><b class="num">'+F.eur(c.price+30)+'</b><span class="chip '+(full?'warn':'acc')+'">'+(full?'Liste d’attente':'Réserver')+'</span></div>'}).join('')+'</div></div>':'')+
    (pb.ev?'<div class="sec"><h5>Baptêmes et anniversaires</h5><div class="g2" style="--g:8px;grid-template-columns:repeat(2,minmax(0,1fr))"><div class="it"><div class="grow"><b>Baptême poney</b><div class="xs mut">Dimanche, 11 h</div></div><b class="num">12 €</b></div><div class="it"><div class="grow"><b>Anniversaire</b><div class="xs mut">Samedi après-midi</div></div><b class="num">220 €</b></div></div></div>':'')+
    (pb.gc?'<div class="sec"><h5>Offrir une carte cadeau</h5><div class="hrow wrap" style="--g:6px">'+['30 €','50 €','100 €','Carte 10 séances'].map(function(v){return '<span class="chip lg">'+v+'</span>'}).join('')+'</div></div>':'')+
    formPreview()+(pb.dp?'<div class="sec"><h5>Demi-pensions disponibles</h5><div class="stack" style="--g:8px">'+D.halfboardOffers.slice(1).map(function(o){return '<div class="it"><div class="grow"><b>'+D.horse(o.horse).name+'</b><div class="xs mut">'+o.days+' · '+o.level+'</div></div><b class="num">'+F.eur(o.price)+' / mois</b></div>'}).join('')+'</div></div>':'')}
  function body(){var b=$('[data-body]',el);b.innerHTML={stages:tStages,events:tEvents,gift:tGift,shop:tShop,pos:tPos,web:tWeb}[BS.tab]();P.animate(b)}
  function setTab(t){BS.tab=t;$$('[data-bt]',el).forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-bt')===t)});body();sw($('[data-body]',el))}
  body();
  el.addEventListener('change',function(e){if(e.target.matches('[data-client]'))BS.client=e.target.value});
  el.addEventListener('click',function(e){var t=e.target,b;
    if(b=t.closest('[data-bt]')){setTab(b.getAttribute('data-bt'));return}
    if(b=t.closest('[data-camp]')){sheetCamp(camps.filter(function(c){return c.id===b.getAttribute('data-camp')})[0]);return}
    if(b=t.closest('[data-ev]')){var ev=D.clubEvents.filter(function(x){return x.id===b.getAttribute('data-ev')})[0],sh=P.sheet({title:ev.title,icon:ev.icon,body:'<div class="card flat" style="padding:4px 14px">'+fact('Type',ev.kind)+fact('Date',F.dateL(ev.date))+fact('Horaire',ev.time)+fact('Réservé par',ev.who)+fact('Participants',ev.n+' sur '+ev.cap)+fact('Tarif',ev.price?F.eur(ev.price):'Gratuit')+fact('Règlement',ev.st)+'</div><div class="cl-sub">Préparation</div><div class="card flat list">'+['Poneys réservés dans le planning','Moniteur affecté : Jade Fontaine','Club-house bloqué de 13 h 30 à 17 h','Goûter commandé'].map(function(k,i){return '<div class="li"><div class="grow t" style="font-weight:500">'+k+'</div>'+U.chk(i<3)+'</div>'}).join('')+'</div>',foot:'<button class="btn" data-m>'+ICON('chat','sm')+'Écrire à la famille</button><button class="btn pri" data-p>'+(ev.ok?'Voir dans le planning':'Relancer l’acompte')+'</button>'});
      $('[data-m]',sh).onclick=function(){sh.close();P.toast('Message envoyé : '+ev.who,{icon:'send'})};$('[data-p]',sh).onclick=function(){if(ev.ok)P.go('planning');else{ev.st='Acompte relancé aujourd’hui';ev.ok=true;sh.close();body();P.toast('Relance de l’acompte envoyée avec un lien de paiement',{icon:'send'})}};return}
    if(b=t.closest('[data-gc]')){BS.gc=+b.getAttribute('data-gc');$$('[data-gc]',el).forEach(function(x){x.setAttribute('aria-pressed',x===b)});var am=$('[data-gca]',el);am.textContent=BS.gc+' €';am.classList.remove('pop');void am.offsetWidth;am.classList.add('pop');return}
    if(b=t.closest('[data-gcd]')){var g=D.giftcards.filter(function(x){return x.code===b.getAttribute('data-gcd')})[0];P.toast('Carte '+g.code+' : '+F.eur(g.rest)+' restants sur '+F.eur(g.amount)+'. Renvoyée par e-mail à '+g.buyer+'.',{icon:'gift'});return}
    if(b=t.closest('[data-sc]')){BS.scat=b.getAttribute('data-sc');body();return}
    if(b=t.closest('[data-prod]')){var p=item(b.getAttribute('data-prod')),s2=P.sheet({title:p.name,icon:p.icon,body:'<div class="stack" style="--g:12px"><div class="g2" style="--g:10px"><div class="field"><span>Prix TTC</span><input class="in num" value="'+e2(p.price)+'"></div><div class="field"><span>TVA</span><select class="in"><option>'+String(p.vat).replace('.',',')+' %</option><option>20 %</option><option>10 %</option><option>5,5 %</option></select></div></div>'+(p.stock==null?'<div class="note">'+ICON('info','sm')+'<span>Cet article est une prestation, il n’a pas de stock.</span></div>':'<div class="card flat" style="padding:12px 14px"><div class="hrow sp"><div><b class="s">Stock</b><div class="xs mut">Seuil d’alerte : '+p.min+'</div></div><span class="cl-qty"><button data-sd="-1" title="Retirer">'+ICON('minus','sm')+'</button><b data-sv>'+p.stock+'</b><button data-sd="1" title="Ajouter">'+ICON('plus','sm')+'</button></span></div></div>')+'<div class="card soft" style="padding:14px"><div class="hrow sp"><div><b class="s">Vendu aussi sur la page publique</b><div class="xs mut">Retrait à l’accueil du club</div></div>'+U.tog(p.cat!=='Club-house')+'</div></div><div class="card flat" style="padding:4px 14px">'+fact('Vendus en novembre',p.sold)+fact('Recette',F.eur(p.sold*p.price))+'</div></div>',foot:'<button class="btn pri" data-ok>Enregistrer</button>'});
      on(s2,'[data-sd]',function(x){p.stock=Math.max(0,p.stock+(+x.getAttribute('data-sd')));$('[data-sv]',s2).textContent=p.stock});$('[data-ok]',s2).onclick=function(){s2.close();body();P.toast('« '+p.name+' » mis à jour')};return}
    if(b=t.closest('[data-pc]')){BS.cat=b.getAttribute('data-pc');body();return}
    if(b=t.closest('[data-add]')){var k=b.getAttribute('data-add');BS.cart[k]=(BS.cart[k]||0)+1;body();return}
    if(b=t.closest('[data-q]')){var k2=b.getAttribute('data-q');BS.cart[k2]=Math.max(0,(BS.cart[k2]||0)+(+b.getAttribute('data-d')));body();return}
    if(b=t.closest('[data-pm]')){BS.method=b.getAttribute('data-pm');body();return}
    if(b=t.closest('[data-fld]')){if(b.disabled)return;var fl=BS.fields.filter(function(f){return f[0]===b.getAttribute('data-fld')})[0];fl[2]=FNX[fl[2]];b.className='clb-fs '+fl[2];b.textContent=FSL[fl[2]];$('[data-web]',el).innerHTML=web();var cf=b.closest('.card').querySelector('.cf .grow'),vis=BS.fields.filter(function(f){return f[2]!=='off'});if(cf)cf.textContent=pl(vis.length,'champ')+', environ '+Math.max(2,Math.round(vis.length*.4))+' minutes à remplir';return}
    if(b=t.closest('[data-blk]')){BS.blk=b.getAttribute('data-blk');$('[data-code]',el).innerHTML=blkCode();return}
    if(b=t.closest('[data-pub]')){var k3=b.getAttribute('data-pub');BS.pub[k3]=BS.pub[k3]?0:1;b.setAttribute('aria-checked',!!BS.pub[k3]);$('[data-web]',el).innerHTML=web();P.toast(BS.pub[k3]?'Rubrique publiée sur la page du club':'Rubrique retirée de la page du club',{icon:'globe'});return}
    if(b=t.closest('[data-a]')){var a=b.getAttribute('data-a');
      if(a==='pos')setTab('pos');else if(a==='new')sheetNewOffer('offre');else if(a==='newst')sheetNewOffer('stage');
      else if(a==='relev'){b.textContent='Relance envoyée';b.disabled=true;P.toast('Relance envoyée à la famille Laurent avec un lien de paiement',{icon:'send'})}
      else if(a==='gcnew'){D.giftcards.unshift({code:'TIL-7H5R-'+(26+D.giftcards.length),amount:BS.gc,rest:BS.gc,buyer:'Client de passage',to:'À attribuer',date:D.iso(D.today),msg:'Carte cadeau'});body();P.toast('Carte cadeau de '+BS.gc+' € encaissée et envoyée par e-mail',{icon:'gift'})}
      else if(a==='order'){b.textContent='Commande préparée';b.disabled=true;P.toast('Commande préparée chez Sellerie du Parc, à valider dans les stocks',{icon:'stock'})}
      else if(a==='addp')P.toast('Nouvel article créé, complétez son prix et son stock',{icon:'plus'});else if(a==='scan')P.toast('Scanner prêt : présentez le code-barres de l’article',{icon:'scan'})
      else if(a==='clear'){var old=BS.cart;BS.cart={};body();P.toast('Ticket vidé',{icon:'trash',undo:function(){BS.cart=old;body()}})}
      else if(a==='pay')payFlow(function(){body()})
      else if(a==='close')closeDay(function(){body()})
      else if(a==='fadd')sheetField(function(){body()});else if(a==='fsave')P.toast('Formulaire publié : '+BS.fields.filter(function(f){return f[2]!=='off'}).length+' champs, en ligne sur la page et dans le bloc du site',{icon:'globe'});else if(a==='ccopy')P.toast('Code copié : collez-le dans une page de votre site',{icon:'copy'});else if(a==='cmail')P.toast('Code envoyé par e-mail à votre webmestre, avec la marche à suivre',{icon:'mail'})
      else if(a==='copy')P.toast('Adresse de la page copiée',{icon:'link'});else if(a==='qr')P.download('affiche-inscriptions.pdf',{title:'Inscrivez-vous en ligne',sub:D.club.name,org:D.club.name,blocks:[{p:'Stages, balades et cours : réservez et payez en ligne en deux minutes.'},{h:'tilleuls.stablapp.fr'},{p:'Scannez le code ou tapez l’adresse dans votre navigateur.'},{kv:[['Téléphone',D.club.phone||''],['Adresse',D.club.address||'']]}]},null,{msg:'Affiche A4 téléchargée'});return}
  })}});

/* =====================================================================
   Palette, assistant et visite guidée
   ===================================================================== */
P.actions.push(
 {role:'gerant',label:'Ajouter un adhérent',icon:'members',run:function(){P.go('adherents');setTimeout(sheetNewMember,80)}},
 {role:'gerant',label:'Prendre les licences FFE en lot',icon:'shield',run:function(){P.go('adherents');setTimeout(function(){sheetLicences()},80)}},
 {role:'gerant',label:'Valider les inscriptions en ligne',icon:'checkc',run:function(){P.go('adherents');setTimeout(sheetSignups,80)}},
 {role:'gerant',label:'Créer un contrat à signer',icon:'contract',run:function(){P.go('contrats',{new:'1'})}},
 {role:'gerant',label:'Facturer les pensions du mois',icon:'invoice',run:function(){PS.tab='pens';P.go('pensions');setTimeout(sheetBill,80)}},
 {role:'gerant',label:'Publier une annonce de demi-pension',icon:'swap',run:function(){PS.tab='match';P.go('pensions');setTimeout(sheetOffer,80)}},
 {role:'gerant',label:'Ouvrir la caisse',icon:'card',run:function(){P.go('boutique',{tab:'pos'})}},
 {role:'gerant',label:'Créer un stage',icon:'holiday',run:function(){P.go('boutique',{tab:'stages'});setTimeout(function(){sheetNewOffer('stage')},80)}});
P.actions.push(
 {role:'gerant',label:'Lancer la campagne de réinscription',icon:'repeat',run:function(){P.go('adherents');setTimeout(function(){sheetCampaign(P.rerender)},80)}},
 {role:'gerant',label:'Ajouter un cavalier de passage',icon:'user',run:function(){P.go('adherents');setTimeout(function(){sheetWalkin(P.rerender)},80)}},
 {role:'gerant',label:'Clôturer la caisse du jour',icon:'lock',run:function(){P.go('boutique',{tab:'pos'});setTimeout(function(){closeDay(P.rerender)},80)}});
P.brain.push(
 {role:'gerant',re:/licen|ffe|certificat|questionnaire/i,reply:function(){var l=D.members.filter(function(m){return !licOK(m)}),ok=l.filter(function(m){return m.cert});if(!l.length)return {text:'Les '+D.members.length+' licences 2027 sont enregistrées. Toutes sont saisies sur FFE Club SIF.'};
   return {text:l.length+' adhérents n’ont pas encore leur licence 2027. '+ok.length+' dossiers sont complets et peuvent partir en lot, '+(l.length-ok.length)+' attendent une pièce de santé.',card:l.slice(0,4).map(function(m){return '<div class="hrow sp"><span class="s">'+nm(m)+'</span>'+(m.cert?U.chip('Prêt','ok'):U.chip('Santé à fournir','warn'))+'</div>'}).join(''),
    actions:[{label:'Préparer le lot de '+ok.length,run:function(){P.go('adherents');setTimeout(function(){sheetLicences()},80);return 'Lot ouvert'}},{label:'Voir ces adhérents',run:function(){AS.seg='lic';P.go('adherents');return 'Segment affiché'}}]}}},
 {role:'gerant',re:/demi.?pension|candidat|mise en relation/i,reply:function(){var o=D.halfboardOffers[1],A=applicants(o),b=A[0];return {text:D.halfboard.length+' demi-pensions sont en cours pour '+F.eur(sum(D.halfboard,function(d){return d.price}))+' par mois, et '+D.halfboardOffers.length+' annonces sont en ligne. Pour '+D.horse(o.horse).name+', le meilleur accord est '+nm(b.m)+' : Galop '+b.m.galop+', '+b.days.join(' et ')+', budget de '+b.budget+' €.',
    card:A.slice(0,3).map(function(a){return '<div class="hrow sp"><span class="s">'+nm(a.m)+'</span><b class="s num">'+a.score+' %</b></div>'}).join(''),
    actions:[{label:'Proposer un essai à '+b.m.first,run:function(){PS.trial[o.id+b.m.id]=1;P.toast('Essai proposé à '+b.m.first+' : samedi 21 novembre à 14 h');return 'Essai proposé'}},{label:'Voir les candidats',run:function(){PS.tab='match';P.go('pensions',{offer:o.id});return 'Ouvert'}}]}}},
 {role:'gerant',re:/contrat|signature|signer|sign[ée]/i,reply:function(){var p=D.contracts.filter(function(c){return c.status==='à signer'});if(!p.length)return {text:'Tous les contrats sont signés et archivés.'};
   return {text:pl(p.length,'contrat attend','contrats attendent')+' une signature. Le plus ancien a été envoyé '+F.rel(p[p.length-1].date)+'.',card:p.map(function(c){return '<div class="hrow sp"><span class="s ellip">'+c.title+'</span><span class="xs mut" style="flex:none">'+cPend(c).map(function(s){return s.id==='s01'?'vous':s.name.split(' ')[0]}).join(', ')+'</span></div>'}).join(''),
    actions:[{label:'Relancer les signataires',run:function(){P.toast('Relances envoyées par e-mail',{icon:'send'});return 'Relances envoyées'}},{label:'Ouvrir les contrats',run:function(){CS.f='à signer';P.go('contrats');return 'Ouvert'}}]}}},
 {role:'gerant',re:/pension|box libre|liste d.attente/i,reply:function(){var H=ownersH();return {text:H.length+' chevaux sont en pension. Novembre représente '+F.eur(sum(H,pTot))+', dont '+F.eur(sum(H,function(h){return xTot(pens(h))}))+' de prestations à la carte. '+pl(freeBoxes(),'box est libre','boxes sont libres')+' et '+D.boxWait.length+' demandes attendent.',actions:[{label:'Facturer novembre',run:function(){PS.tab='pens';P.go('pensions');setTimeout(sheetBill,80);return 'Facturation ouverte'}},{label:'Voir la liste d’attente',run:function(){PS.tab='wait';P.go('pensions');return 'Ouvert'}}]}}},
 {role:'gerant',re:/stage|anniversaire|boutique|caisse|carte cadeau/i,reply:function(){var c=D.camps;return {text:sum(c,function(x){return x.taken})+' cavaliers sont inscrits aux '+c.length+' stages. « '+c[1].title+' » est complet avec '+c[1].wait+' cavaliers en attente, « '+c[4].title+' » n’est pas encore en vente.',card:c.slice(0,4).map(function(x){return '<div class="hrow sp"><span class="s ellip">'+x.title+'</span><b class="s num" style="flex:none">'+x.taken+' / '+x.cap+'</b></div>'}).join(''),actions:[{label:'Voir les stages',run:function(){P.go('boutique',{tab:'stages'});return 'Ouvert'}},{label:'Ouvrir la caisse',run:function(){P.go('boutique',{tab:'pos'});return 'Caisse ouverte'}}]}}});
P.tourSteps.push({route:'contrats',title:'Un contrat signé au doigt, archivé pour dix ans',text:'Choisissez un modèle : les champs se remplissent seuls depuis les fiches. Le signataire reçoit un lien ou signe sur la tablette de l’accueil, et l’original part en archivage à valeur probante.'});

/* =====================================================================
   Couche Paddock (manche 3) : hiérarchie, tailles, cartes au téléphone
   ===================================================================== */
P.css(`
/* bento de synthèse des adhérents */
.cla-hks{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:14px}
.cla-hks.k3{grid-template-columns:minmax(0,1.5fr) repeat(2,minmax(0,1fr))}
.cla-hks.k3>.cla-hk:first-child .cla-hk-lab{padding-right:70px}.cla-hks.k3 .cla-hk-illu{right:10px;top:8px}
.ar-chips2{display:flex;gap:8px}.ar-chips2 .tag{flex:none}.ar-chips2 .tag b{opacity:.6;font-weight:600}
.cla-hks.k4{grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));margin-bottom:22px}
.cla-hks.mob{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.cla-hks.k4>.cla-hk:first-child .cla-hk-lab{padding-right:70px}
.cla-hks.k4 .cla-hk-illu{right:10px;top:8px}
.cla-hks.mob .cla-hk-main,.cla-hks.mob>.cla-hk:first-child{grid-column:1/-1}.cla-hks.mob:not(.k3)>.cla-hk:last-child{grid-column:1/-1}
.cla-hk{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:22px 24px;text-align:left;min-width:0;position:relative;overflow:hidden;transition:transform var(--t-2) var(--e-out),box-shadow var(--t-2)}
button.cla-hk:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--line-2),var(--shadow-2)}
.cla-hk-lab{display:flex;align-items:center;gap:10px;font:600 15px/1.3 var(--f-text);color:var(--mut)}
.cla-hk.tint .cla-hk-lab{color:inherit;opacity:.85}
.cla-hk .big{font-size:52px;line-height:.95}
.cla-hk .big small{font:700 22px var(--f-display);color:var(--mut);margin-left:3px;letter-spacing:-.01em}
.cla-hk-s{display:flex;align-items:center;gap:4px;font-size:14.5px;font-weight:600;color:var(--d-ink,var(--acc-deep));margin-top:auto}
.cla-hk.tint .cla-hk-s{font-weight:500;color:inherit;opacity:.85}
.cla-hk-s svg.i{width:18px;height:18px;transition:transform var(--t-2) var(--e-out)}
button.cla-hk:hover .cla-hk-s svg.i{transform:translateX(3px)}
.cla-hk-bar{width:100%}.cla-hk-bar .bar{height:8px}
.cla-hk-main{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:end;gap:26px;padding-right:118px}
.cla-hk-l{display:flex;flex-direction:column;gap:10px;min-width:0}
.cla-hk-main .big{font-size:76px}
.cla-hk-illu{position:absolute;right:14px;top:12px}
.cla-gh{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(7,minmax(0,1fr));gap:6px;align-items:end;height:128px;min-width:0}
.cla-gh button{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;min-width:0;border-radius:10px;color:inherit;padding:0}
.cla-gh i{display:block;width:100%;max-width:30px;height:var(--h);min-height:6px;border-radius:8px 8px 4px 4px;background:var(--d);opacity:.85;transform-origin:bottom;animation:clagh var(--t-4) var(--e-spring) both;animation-delay:calc(var(--i)*45ms + 120ms);transition:opacity var(--t-1),transform var(--t-2) var(--e-out)}
.cla-gh button:hover i{opacity:1;transform:scaleY(1.04)}
.cla-gh b{font:700 13px/1 var(--f-text);order:-1;opacity:.8}
.cla-gh span{font-size:13px;font-weight:600;opacity:.75;white-space:nowrap}
@keyframes clagh{from{transform:scaleY(0)}}
@container main (max-width:1180px){.cla-hks.k4:not(.mob){grid-template-columns:repeat(2,minmax(0,1fr))}}
@container main (max-width:1180px){.cla-hks:not(.mob){grid-template-columns:repeat(2,minmax(0,1fr))}.cla-hks:not(.mob) .cla-hk-main{grid-column:1/-1}}
@container main (max-width:760px){.cla-hk{padding:18px}.cla-hk .big{font-size:40px}
 .cla-hk-main{grid-template-columns:minmax(0,1fr);gap:16px;padding-right:18px}.cla-hk-main .big{font-size:56px}.cla-gh{height:96px;gap:4px}.cla-hk-illu{right:10px;top:10px}
 .cla-hk-lab{font-size:14px;gap:8px}.cla-hk-lab .ico{display:none}}

/* liste des adhérents : aérée, lisible */
.cla-box{overflow:visible}
.cla-tool{padding:20px 22px 14px;gap:12px}
.cla-tool .search .in{height:48px;font-size:15px}
.cla-segs{padding:0 22px 16px;gap:8px}
.cla-segs .tag{height:auto;min-height:40px}
.cla-segs .tag b{font-size:13.5px}
.cla-pins{padding:0 22px 16px}
.cla-pc{height:40px;font-size:14px}
.cla-box .tbl td{height:68px;padding-top:10px;padding-bottom:10px}
.cla-box .tbl td,.cla-box .tbl th{padding-left:12px;padding-right:12px}.cla-box .tbl td:first-child,.cla-box .tbl th:first-child{padding-left:22px}.cla-box .tbl td:last-child,.cla-box .tbl th:last-child{padding-right:22px}
.cla-box .tbl td:first-child,.cla-box .tbl th:first-child{width:52px}
.cla-box .tbl th svg.i{width:16px;height:16px}
.cla-id{gap:14px}.cla-id .av{width:42px;height:42px;font-size:14.5px}
.cla-id b{font-size:15.5px}
.cla-id small{font-size:13.5px;margin-top:2px}
.cla-d3{gap:6px}.cla-d3 i{width:32px;height:32px;border-radius:10px}.cla-d3 svg.i{width:18px;height:18px}
.cla-rest{gap:7px;min-width:150px}.cla-rest .bar{height:6px}
.cla-pin{width:38px;height:38px;border-radius:11px}.cla-pin svg.i{width:19px;height:19px}
.cla-c{padding:16px;border-radius:20px;gap:14px}
.cla-c .mt2{margin-top:8px;gap:8px}
.cla-grid{gap:12px;padding:6px 22px 22px}
.cla-fam{padding:18px;border-radius:20px}
.cl-bulk{padding:8px 8px 8px 18px;border-radius:18px;gap:4px}
.cl-bulk b{font-size:14.5px}
.cl-bulk button{height:42px;padding:0 14px;border-radius:12px;font-size:14px}
.cl-bulk button svg.i{width:19px;height:19px}
.cla-in{padding:14px 22px}
.cla-doc{padding:12px 0;font-size:14.5px}
.cl-f{font-size:14.5px;padding:10px 0}
.cl-sub{font-size:13px}
.cl-qty button{width:38px;height:38px}
.cl-qty b{font-size:15px}
.cl-opt{padding:14px 16px;border-radius:16px}
.cl-row{padding:14px 22px}
@container main (max-width:760px){
 .cla-tool{padding:14px 14px 10px}.cla-segs{padding:0 14px 12px}.cla-pins{padding:0 14px 12px}
 .cla-grid{gap:10px;padding:4px 12px 12px}
 .cla-c{box-shadow:inset 0 0 0 1px var(--line);border-radius:20px;padding:14px;min-height:84px;background:var(--surface)}.cla-c+.cla-c{border-top:0}
 .cla-c .av.lg{width:52px;height:52px}
 .cla-fam{box-shadow:inset 0 0 0 1px var(--line);border-radius:20px;border-top:0;padding:16px}
 .cla-box{background:var(--surface-2);box-shadow:none}
 .cla-box .cf{background:transparent}
 .cl-bulk{border-radius:18px}}

/* fiche adhérent : en-tête teinté cavaliers */
.clf-hero.card{background:var(--rd-bg);box-shadow:none;padding:26px 28px;gap:22px}
.clf-hero h1{font-size:38px}
.clf-hero .av.xl{width:84px;height:84px;font-size:28px;box-shadow:0 0 0 4px var(--surface)}
.clf-hero .s.mut{color:color-mix(in srgb,var(--rd-ink) 75%,transparent)}
@container main (max-width:760px){.clf-hero.card{padding:18px;gap:14px}.clf-hero h1{font-size:28px}.clf-hero .av.xl{width:64px;height:64px;font-size:22px}.clf-hero .acts{display:grid;grid-template-columns:44px minmax(0,1fr) minmax(0,1fr) 44px;flex-wrap:nowrap}.clf-hero .acts .btn{min-width:0;padding-inline:10px}}
@container main (max-width:560px){.clf-gal .g span{font-size:0}.clf-gal .g span::after{content:attr(data-s);font-size:13px}}
/* téléphone : actions d'en-tête côte à côte, sous-titres des cartes sur deux lignes */
.app.mobile .cl-pg .ph .acts{flex-wrap:nowrap}
.cla-sm{display:none}.app.mobile .cla-sm{display:inline}.app.mobile .cla-lg{display:none}
.app.mobile .cl-pg .ph .acts .btn{flex:1 1 0;min-width:0}
@container main (max-width:760px){.cla-c .xs.mut.ellip{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}}
`);
})();
