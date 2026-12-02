/* Stabl · accueil v2 (aperçu). Héros épinglé : les anciens outils entrent dans Stabl au défilement ;
   vignettes des six blocs qui ne jouent qu’à l’écran ; carrousel des cinq espaces. */
(function(){
'use strict';
var D=document,$=function(s,c){return (c||D).querySelector(s)},$$=function(s,c){return [].slice.call((c||D).querySelectorAll(s))};
var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function cl(x){return x<0?0:x>1?1:x}
function lerp(a,b,t){return a+(b-a)*t}
function eio(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function eo(t){return 1-Math.pow(1-t,3)}

/* ---------- Héros ---------- */
(function(){var sec=$('#h2');if(!sec||RM)return;
  var pin=$('#h2Pin'),txt=$('#h2Txt'),dev=$('#h2Dev'),fin=$('#h2Fin'),dock=$('#h2Dock'),suite=$('#h2Suite'),ots=$$('[data-ot]',sec),pills=$$('li',dock),nav=$('#nav'),an=$('.annonce');
  ots.forEach(function(o,i){o.style.setProperty('--n',i)});
  sec.classList.add('h2-on');
  /* place de départ des outils : [x, y, rotation]. Grand écran : de part et d’autre du titre (fractions de la scène).
     Petit écran : en nuage sous le texte (x en fraction, y en pixels depuis le haut du nuage). */
  var GR=[[.085,.17,-8],[.128,.47,6],[.078,.78,-5],[.915,.19,7],[.872,.5,-6],[.922,.8,5]];
  var PT=[[.17,34,-8],[.5,22,4],[.83,38,7],[.32,128,6],[.68,132,-6],[.5,236,-3]];
  var W,H,pli,dw,dh,x0,y0,y1,P=[],gr,ow,oh,navH,p=-1,raf=0;
  function mesure(){W=pin.clientWidth;H=pin.clientHeight;gr=W>=1000;navH=nav?nav.offsetHeight:64;pli=H-(an?an.offsetHeight:0);
    var cap=fin.offsetHeight+(gr?26:16),dk=dock.offsetHeight+(gr?30:18),lib=H-cap-dk-(gr?30:16);
    if(W>=700){dw=Math.min(W*.9,1080,(lib-36)*1.6);dh=dw/1.6+36}else{dh=Math.min(lib,620);dw=(dh-14)*786/1704+14}
    dev.style.width=dw+'px';x0=(W-dw)/2;y1=cap+(lib-dh)/2+4;
    fin.style.top=Math.max(10,y1-cap+(gr?4:2))+'px';dock.style.top=(y1+dh+(gr?20:12))+'px';
    var bas=txt.offsetTop+txt.offsetHeight;ow=ots[0].offsetWidth;oh=ots[0].offsetHeight;
    if(gr){y0=Math.max(bas+30,Math.min(bas+46,pli-170));P=GR.map(function(g){return [g[0]*W,g[1]*pli,g[2]]});
      /* écran étroit : on serre les outils contre les bords */
      var mx=ow/2+10;P.forEach(function(q){q[0]=q[0]<W/2?Math.max(mx,q[0]):Math.min(W-mx,q[0])})}
    else{var haut=Math.max(bas+12,Math.min(bas+18,pli-150));y0=haut+300;P=PT.map(function(g){return [g[0]*W,haut+g[1]+oh/2,g[2]]})}
    p=-1;rendu()}
  function rendu(){raf=0;var r=sec.getBoundingClientRect(),q=cl((navH-r.top)/Math.max(1,sec.offsetHeight-H));if(q===p)return;p=q;
    var t1=cl(p/.2);txt.style.opacity=(1-t1).toFixed(3);txt.style.transform='translate3d(0,'+(-70*t1).toFixed(1)+'px,0) scale('+(1-.05*t1).toFixed(3)+')';txt.style.pointerEvents=t1>.5?'none':'';
    if(suite)suite.style.opacity=(1-cl(p/.06)).toFixed(2);
    var td=eio(cl((p-.03)/.37)),dy=lerp(y0,y1,td),sc=lerp(gr?.86:.9,1,td);
    dev.style.transform='translate3d('+x0.toFixed(1)+'px,'+dy.toFixed(1)+'px,0) perspective(1400px) rotateX('+((gr?12:6)*(1-td)).toFixed(2)+'deg) scale('+sc.toFixed(4)+')';
    var cx=W/2,cy=dy+dh*(gr?.46:.4),gl=0;
    ots.forEach(function(o,i){var e=eio(cl((p-.26-i*.04)/.22)),a=P[i];
      /* trajectoire en arc : l’outil s’élève un peu avant de plonger dans l’écran */
      var x=lerp(a[0],cx,e),y=lerp(a[1],cy,e)-Math.sin(e*Math.PI)*(gr?70:40),s=1-.8*e,op=e<.78?1:1-(e-.78)/.22;
      if(e>.6&&e<1)gl=Math.max(gl,Math.sin((e-.6)/.4*Math.PI));
      o.style.opacity=op.toFixed(3);o.style.transform='translate3d('+(x-ow/2).toFixed(1)+'px,'+(y-oh/2).toFixed(1)+'px,0) rotate('+(a[2]*(1-e)+e*18*(i%2?1:-1)).toFixed(2)+'deg) scale('+s.toFixed(3)+')'});
    dev.style.setProperty('--gl',gl.toFixed(3));
    var tf=eo(cl((p-.62)/.1));fin.style.opacity=tf.toFixed(3);fin.style.transform='translate3d(0,'+(14*(1-tf)).toFixed(1)+'px,0)';
    pills.forEach(function(l,k){var t=eo(cl((p-.68-k*.02)/.08));l.style.opacity=t.toFixed(3);l.style.transform='translate3d(0,'+(18*(1-t)).toFixed(1)+'px,0) scale('+(.8+.2*t).toFixed(3)+')';l.style.pointerEvents=t>.5?'':'none'})}
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(rendu)},{passive:true});
  var tr=0;addEventListener('resize',function(){clearTimeout(tr);tr=setTimeout(mesure,80)});
  mesure();if(D.fonts&&D.fonts.ready)D.fonts.ready.then(mesure);addEventListener('load',mesure)})();

/* ---------- Six blocs : les vignettes ne jouent qu’à l’écran ---------- */
(function(){var bs=$$('.bc');if(!bs.length)return;
  if(!('IntersectionObserver' in window)){bs.forEach(function(b){b.classList.add('vu')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('vu',e.isIntersecting)})},{threshold:.25});
  bs.forEach(function(b){io.observe(b)})})();

/* ---------- Cinq espaces : carrousel ---------- */
(function(){var r=$('#e2R');if(!r)return;var cs=$$('.e2-c',r),pts=$$('#e2Pts i'),bp=$('#e2P'),bs=$('#e2S'),cur=-1,raf=0;
  function pas(){return cs.length>1?cs[1].offsetLeft-cs[0].offsetLeft:r.clientWidth}
  function maj(){raf=0;var max=r.scrollWidth-r.clientWidth,i=max<=2?0:Math.round(r.scrollLeft/max*(cs.length-1));
    bp.disabled=r.scrollLeft<4;bs.disabled=r.scrollLeft>max-4;if(i===cur)return;cur=i;pts.forEach(function(x,k){x.classList.toggle('on',k===i)})}
  r.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(maj)},{passive:true});addEventListener('resize',maj);
  bp.addEventListener('click',function(){r.scrollBy({left:-pas(),behavior:RM?'auto':'smooth'})});
  bs.addEventListener('click',function(){r.scrollBy({left:pas(),behavior:RM?'auto':'smooth'})});
  r.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();bs.click()}else if(e.key==='ArrowLeft'){e.preventDefault();bp.click()}});
  maj()})();
})();
