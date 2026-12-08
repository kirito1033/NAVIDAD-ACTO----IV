(function(){
  var SRC='audio/navidad.mp3';
  var btn=document.getElementById('nv-musica');
  if(!btn)return;
  var a=new Audio();a.loop=true;a.volume=.5;
  var silencio=localStorage.getItem('nv-silencio')==='1';
  var ok=false;
  function pintar(){
    var on=ok&&!silencio&&!a.paused;
    btn.textContent=on?'Música: encendida':'Música: apagada';
    btn.setAttribute('aria-pressed',on);
  }
  var probe=new Audio();probe.preload='metadata';
  probe.addEventListener('loadedmetadata',function(){ok=true;a.src=SRC;btn.hidden=false;pintar()});
  probe.addEventListener('error',function(){btn.hidden=true});
  probe.src=SRC;
  function reproducir(){if(!ok||silencio)return;a.play().then(pintar).catch(pintar)}
  btn.onclick=function(){
    if(a.paused||silencio){silencio=false;localStorage.setItem('nv-silencio','0');a.play().then(pintar).catch(pintar)}
    else{silencio=true;localStorage.setItem('nv-silencio','1');a.pause();pintar()}
  };
  document.addEventListener('nv:entrar',reproducir);
})();
