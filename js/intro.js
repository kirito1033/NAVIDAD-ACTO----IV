(function(){
  var intro=document.getElementById('intro');
  if(!intro)return;
  var $=function(id){return document.getElementById(id)};
  var tar=$('nv-tarjeta'),msg=$('nv-msg'),ayu=$('nv-ayuda'),qr=$('nv-qr');
  var bM=$('nv-ver-msg'),bA=$('nv-ver-ayuda'),bQ=$('nv-ver-qr');
  var tit=$('nv-tit2'),etq=$('nv-etq');
  var nieve=intro.querySelector('.nv-nieve');
  var T={msg:[tit.textContent,etq.textContent],ayuda:['Cómo armar tu Navidad','GUÍA RÁPIDA'],qr:['Comparte esta Navidad','ESCANEA EL CÓDIGO']};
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
    msg.hidden=modo!=='msg';ayu.hidden=modo!=='ayuda';qr.hidden=modo!=='qr';
    tit.textContent=T[modo][0];etq.textContent=T[modo][1];
    tar.hidden=false;
    bM.setAttribute('aria-expanded',modo==='msg');
    bA.setAttribute('aria-expanded',modo==='ayuda');
    bQ.setAttribute('aria-expanded',modo==='qr');
  }
  bM.onclick=function(){abrir('msg')};
  bA.onclick=function(){abrir('ayuda')};
  bQ.onclick=function(){abrir('qr')};
  $('nv-cerrar').onclick=function(){tar.hidden=true};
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
