(function(){
  var intro=document.getElementById('intro');
  if(!intro)return;
  var $=function(id){return document.getElementById(id)};
  var tar=$('nv-tarjeta'),msg=$('nv-msg'),ayu=$('nv-ayuda'),qr=$('nv-qr');
  var bM=$('nv-ver-msg'),bA=$('nv-ver-ayuda'),bQ=$('nv-ver-qr'),bCer=$('nv-cerrar');
  var tit=$('nv-tit2'),etq=$('nv-etq');
  var nieve=intro.querySelector('.nv-nieve');
  var T={msg:[tit.textContent,etq.textContent],ayuda:['Cómo armar tu Navidad','GUÍA RÁPIDA'],qr:['Comparte esta Navidad','ESCANEA EL CÓDIGO']};
  var ultimoFoco=null;
  var reducir=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var n=reducir?15:60;
  for(var i=0;i<n;i++){
    var s=document.createElement('i');
    s.style.left=Math.random()*100+'%';
    s.style.animationDuration=(6+Math.random()*10)+'s';
    s.style.animationDelay=(-Math.random()*14)+'s';
    var z=2+Math.random()*4;s.style.width=s.style.height=z+'px';
    s.style.opacity=.3+Math.random()*.6;nieve.appendChild(s);
  }
  function abrir(modo){
    ultimoFoco=document.activeElement;
    msg.hidden=modo!=='msg';ayu.hidden=modo!=='ayuda';qr.hidden=modo!=='qr';
    tit.textContent=T[modo][0];etq.textContent=T[modo][1];
    tar.hidden=false;
    bM.setAttribute('aria-expanded',modo==='msg');
    bA.setAttribute('aria-expanded',modo==='ayuda');
    bQ.setAttribute('aria-expanded',modo==='qr');
    bCer.focus();
  }
  function cerrar(){
    if(tar.hidden)return;
    tar.hidden=true;
    bM.setAttribute('aria-expanded','false');
    bA.setAttribute('aria-expanded','false');
    bQ.setAttribute('aria-expanded','false');
    if(ultimoFoco&&ultimoFoco.focus)ultimoFoco.focus();
  }
  bM.onclick=function(){abrir('msg')};
  bA.onclick=function(){abrir('ayuda')};
  bQ.onclick=function(){abrir('qr')};
  bCer.onclick=cerrar;
  document.addEventListener('keydown',function(e){
    if(!document.body.contains(intro)||tar.hidden)return;
    if(e.key==='Escape'){e.preventDefault();cerrar();}
    else if(e.key==='Tab'){
      var f=tar.querySelectorAll('button,a[href],input,textarea,[tabindex]:not([tabindex="-1"])');
      if(!f.length)return;
      var first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  $('nv-pantalla').onclick=function(){
    if(document.fullscreenElement)document.exitFullscreen();
    else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();
  };
  $('nv-entrar').onclick=function(){
    document.dispatchEvent(new CustomEvent('nv:entrar'));
    intro.classList.add('nv-salir');
    setTimeout(function(){intro.remove()},900);
  };
})();
