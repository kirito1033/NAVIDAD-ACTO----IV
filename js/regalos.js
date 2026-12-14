(function(){
  var CLAVE='nv-record-adornos';
  var FRASES=['Cada adorno que pusiste es un recuerdo que se queda encendido.','Tu árbol ya brilla más que la estrella del pesebre.','Hoy el árbol tiene tu sello. Feliz Navidad.','Los mejores regalos son los que se arman con cariño, como este árbol.','Que cada luz de este árbol te devuelva una sonrisa.','Árbol terminado: ahora toca disfrutar el chocolate caliente.'];
  var chip=document.createElement('div');
  chip.id='nv-contador';chip.className='nv-contador';chip.hidden=true;chip.setAttribute('aria-live','polite');
  document.body.appendChild(chip);
  function total(){var s=document.querySelector('#goals small');var m=s&&/(\d+)/.exec(s.textContent);return m?+m[1]:0}
  function visible(){var g=document.getElementById('goals');return !!(g&&g.offsetParent!==null)}
  var ultimo=-1;
  setInterval(function(){
    var v=visible();chip.hidden=!v;if(!v)return;
    var n=total();
    if(n!==ultimo){
      chip.textContent=n+(n===1?' adorno colocado':' adornos colocados');
      if(ultimo>=0){chip.classList.remove('nv-pop');void chip.offsetWidth;chip.classList.add('nv-pop')}
      ultimo=n;
    }
  },400);
  function guardados(){try{return JSON.parse(localStorage.getItem('xmasDecos3')||'[]').length}catch(e){return total()}}
  function confeti(){
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var cols=['#ff4d4d','#ffd36b','#4aa8ff','#59ff7a','#ff6ad5','#ffffff'],fr=document.createDocumentFragment(),els=[];
    for(var i=0;i<70;i++){
      var s=document.createElement('i');s.className='nv-conf';
      s.style.left=Math.random()*100+'vw';s.style.background=cols[i%cols.length];
      s.style.animationDuration=(2.6+Math.random()*2.4)+'s';s.style.animationDelay=(Math.random()*.9)+'s';
      s.style.transform='rotate('+Math.floor(Math.random()*360)+'deg)';
      fr.appendChild(s);els.push(s);
    }
    document.body.appendChild(fr);
    setTimeout(function(){els.forEach(function(e){e.remove()})},7000);
  }
  function premiar(){
    var previo=document.activeElement;
    var n=guardados(),mejor=0;
    try{mejor=+localStorage.getItem(CLAVE)||0;if(n>mejor){localStorage.setItem(CLAVE,String(n));mejor=n}}catch(e){}
    var est=n>=30?'★★★':n>=15?'★★':'★';
    var w=document.createElement('div');w.className='nv-premio';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','Árbol terminado');
    w.innerHTML='<div class="nv-premio-caja"><div class="nv-premio-est">'+est+'</div><h2>¡Tu árbol está listo!</h2><p class="nv-premio-n">Colocaste <b>'+n+'</b> adornos</p><p class="nv-premio-f">'+FRASES[Math.floor(Math.random()*FRASES.length)]+'</p><p class="nv-premio-r">Tu récord: '+mejor+' adornos</p><button type="button">Seguir disfrutando</button></div>';
    var btn=w.querySelector('button');
    function cerrar(){w.remove();document.removeEventListener('keydown',tecla);if(previo&&previo.focus)previo.focus();}
    function tecla(e){
      if(e.key==='Escape'){e.preventDefault();cerrar();}
      else if(e.key==='Tab'){e.preventDefault();btn.focus();}
    }
    btn.onclick=cerrar;
    w.addEventListener('click',function(e){if(e.target===w)cerrar()});
    document.addEventListener('keydown',tecla);
    document.body.appendChild(w);btn.focus();
    confeti();
    if(window.NavidadSonidos)window.NavidadSonidos.confeti();
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('#gDone');
    if(!b||b.disabled)return;
    setTimeout(premiar,700);
  });
})();
