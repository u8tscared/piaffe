/* Stabl · comportements communs à toutes les pages du site : thème, menu et méga menu, questions, rappel,
   mentions, pied (logo géant), chiffres qui comptent, apparitions. Aucune icône ici : tout le HTML est déjà construit. */
(function(){
'use strict';
var D=document,R=D.documentElement,$=function(s,c){return (c||D).querySelector(s)},$$=function(s,c){return [].slice.call((c||D).querySelectorAll(s))};
var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
var MAIL='contact@stablapp.fr';
R.classList.add('js');
function fr(n){return n.toLocaleString('fr-FR')}

/* ---------- Thème ---------- */
(function(){var b=$('#theme');if(!b)return;var t=null;try{t=localStorage.getItem('stabl:site:theme')}catch(e){}
  function sombre(){return R.getAttribute('data-theme')?R.getAttribute('data-theme')==='dark':matchMedia('(prefers-color-scheme:dark)').matches}
  function lab(){b.setAttribute('aria-label',sombre()?'Passer en thème clair':'Passer en thème sombre')}
  if(t==='dark'||t==='light')R.setAttribute('data-theme',t);lab();
  b.addEventListener('click',function(){var n=sombre()?'light':'dark';R.setAttribute('data-theme',n);try{localStorage.setItem('stabl:site:theme',n)}catch(e){}lab()})})();

/* ---------- Menu, méga menu ---------- */
(function(){var n=$('#nav'),b=$('#burger');if(!n)return;
  var mob=matchMedia('(max-width:1180px)'),bts=$$('.mm-b',n),tm=0;
  function fermeMM(sauf){bts.forEach(function(x){if(x!==sauf){x.setAttribute('aria-expanded','false');x.parentNode.classList.remove('ouvert')}})}
  function ouvre(x,o){fermeMM(o?x:null);x.setAttribute('aria-expanded',o);x.parentNode.classList.toggle('ouvert',o);n.classList.toggle('mm-on',!!$('.mm-g.ouvert',n))}
  function ferme(){n.classList.remove('ouvert');R.classList.remove('nav-fixe');if(b){b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Ouvrir le menu')}fermeMM();n.classList.remove('mm-on')}
  bts.forEach(function(x){var g=x.parentNode;
    x.addEventListener('click',function(e){e.preventDefault();ouvre(x,x.getAttribute('aria-expanded')!=='true')});
    /* au survol sur ordinateur, avec un petit délai pour ne pas ouvrir en passant */
    g.addEventListener('pointerenter',function(e){if(mob.matches||e.pointerType!=='mouse')return;clearTimeout(tm);tm=setTimeout(function(){ouvre(x,true)},90)});
    g.addEventListener('pointerleave',function(e){if(mob.matches||e.pointerType!=='mouse')return;clearTimeout(tm);tm=setTimeout(function(){ouvre(x,false)},160)})});
  if(b)b.addEventListener('click',function(){var o=n.classList.toggle('ouvert');R.classList.toggle('nav-fixe',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');if(!o)fermeMM()});
  $$('#navL a').forEach(function(a){a.addEventListener('click',ferme)});
  D.addEventListener('click',function(e){if(!n.contains(e.target))fermeMM(),n.classList.remove('mm-on')});
  D.addEventListener('keydown',function(e){if(e.key==='Escape'){var o=$('.mm-g.ouvert .mm-b',n);ferme();if(o)o.focus()}});
  mob.addEventListener&&mob.addEventListener('change',ferme);
  addEventListener('scroll',function(){n.classList.toggle('sc',scrollY>20)},{passive:true})})();

/* ---------- Questions : accordéons (aussi ceux ajoutés plus tard) ---------- */
D.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.qr>button');if(!b)return;var q=b.parentNode,o=!q.classList.contains('ouvert');q.classList.toggle('ouvert',o);b.setAttribute('aria-expanded',o)});

/* ---------- Formulaire de rappel : envoi à Stabl, la messagerie en secours ---------- */
(function(){var f=$('#ctF'),n=$('#ctN');if(!f)return;
  D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-offre]');if(!a)return;var m=f.elements.msg;if(!m.value.trim())m.value='Je souhaite démarrer l’essai gratuit de la formule '+a.dataset.offre+'.'});
  f.addEventListener('submit',function(e){e.preventDefault();var el=f.elements,ko=[];
    ['nom','tel'].forEach(function(k){var v=el[k].value.trim(),bon=k==='tel'?/\d{2}.*\d{2}.*\d{2}/.test(v):v.length>1;el[k].parentNode.classList.toggle('err',!bon);if(!bon)ko.push(el[k])});
    if(ko.length){n.className='ct-n ko';n.textContent='Indiquez au moins votre nom et votre numéro de téléphone.';ko[0].focus();return}
    var club=el.club.value.trim(),corps=['Bonjour,','','Je souhaite être rappelé au sujet de Stabl.','','Nom : '+el.nom.value.trim(),'Établissement : '+(club||'non précisé'),'Téléphone : '+el.tel.value.trim(),'E-mail : '+(el.mail.value.trim()||'non précisé'),'Moment préféré : '+el.quand.value];
    if(el.msg.value.trim())corps.push('','Message :',el.msg.value.trim());
    corps.push('','Page : '+location.pathname);
    var sujet='Demande de rappel'+(club?' : '+club:''),mail=el.mail.value.trim(),bt=f.querySelector('[type=submit]');
    function messagerie(){location.href='mailto:'+MAIL+'?subject='+encodeURIComponent(sujet)+'&body='+encodeURIComponent(corps.join('\n'));
      n.className='ct-n ok';n.textContent='Votre messagerie s’ouvre : il ne reste qu’à envoyer. Sinon, écrivez-nous à '+MAIL+'.'}
    if(!window.fetch||mail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){messagerie();return}
    if(bt)bt.disabled=true;n.className='ct-n';n.textContent='Envoi en cours…';
    fetch('https://app.stablapp.fr/api/contact',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({name:el.nom.value.trim(),email:mail,phone:el.tel.value.trim(),subject:sujet,message:corps.join('\n'),source:'site',site_web:''})})
      .then(function(r){if(!r.ok)throw r;n.className='ct-n ok';n.textContent='Merci, votre demande est bien arrivée. Nous vous rappelons très vite.';f.reset()})
      .catch(messagerie).then(function(){if(bt)bt.disabled=false})})})();

/* ---------- Mentions légales : ouvertes par le lien ---------- */
(function(){var d=$('#mentions'),l=$('#mlLien');if(!d)return;function ouvre(){if(location.hash==='#mentions')d.open=true}
  if(l)l.addEventListener('click',function(){d.open=true});addEventListener('hashchange',ouvre);ouvre()})();

/* ---------- Pied : le logo géant monte, et s’éclaire sous le curseur ---------- */
(function(){var g=$('#pdGeant');if(!g)return;var l=$('.pd-g-lum',g),f=$('#pied');
  if(RM||!('IntersectionObserver' in window))g.classList.add('in');
  else new IntersectionObserver(function(es,o){if(es[0].isIntersecting){g.classList.add('in');o.disconnect()}},{threshold:.2}).observe(g);
  if(RM||!matchMedia('(hover:hover)').matches)return;var raf=0,x=0,y=0;
  f.addEventListener('pointermove',function(e){x=e.clientX;y=e.clientY;if(raf)return;raf=requestAnimationFrame(function(){raf=0;var r=l.getBoundingClientRect();
    l.style.setProperty('--mx',((x-r.left)/r.width*100).toFixed(1)+'%');l.style.setProperty('--my',((y-r.top)/r.height*100).toFixed(1)+'%')})})})();

/* ---------- Chiffres qui comptent ---------- */
function compte(el){var v=+el.dataset.c,u=(el.dataset.u||'').replace(' ',' ');if(RM||!v){el.textContent=fr(v)+u;return}var t0=0,d=1100;
  function pas(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,4);el.textContent=fr(Math.round(v*e))+u;if(k<1)requestAnimationFrame(pas)}
  el.textContent='0'+u;requestAnimationFrame(pas)}
window.stablCompte=compte;

/* ---------- Mensuel ou annuel (tarifs rendus au build) ---------- */
(function(){var b=$('#bascule'),o=$('#offres');if(!b||!o||o.dataset.js)return;
  $$('button',b).forEach(function(x){x.addEventListener('click',function(){var an=x.dataset.p==='a';b.classList.toggle('annuel',an);o.classList.toggle('annuel',an);$$('button',b).forEach(function(y){y.setAttribute('aria-pressed',y===x)})})})})();

/* ---------- Héros : la grande fenêtre se redresse au défilement ---------- */
(function(){var w=$('.hx-win');if(!w||RM)return;var raf=0;
  function maj(){raf=0;var r=w.getBoundingClientRect(),h=innerHeight,p=Math.min(1,Math.max(0,(h-r.top)/(h*.85)));w.style.setProperty('--p',p.toFixed(3))}
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(maj)},{passive:true});addEventListener('resize',maj);maj()})();

/* ---------- Apparitions ---------- */
(function(){var els=$$('[data-r],.scene');
  if(!('IntersectionObserver' in window)||RM){els.forEach(function(e){e.classList.add('in')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);$$('[data-c]',e.target).forEach(compte)}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
  els.forEach(function(e){io.observe(e)})})();
})();
