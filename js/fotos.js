(function(){
  var RUTA='fotos/',EXT=/\.(jpe?g|png|webp|gif|avif)$/i;
  var lista=null,idx=-1,timer=null,visor,img,cap,cont,toastT,fallos=0,ultimoFoco=null;
  function cargar(){
    if(lista)return Promise.resolve(lista);
    return fetch(RUTA+'fotos.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return[]}).then(function(d){
      lista=(Array.isArray(d)?d:[]).map(function(x){return typeof x==='string'?{src:x,texto:''}:x}).filter(function(x){return x&&typeof x.src==='string'&&EXT.test(x.src)});
      return lista;
    });
  }
  function url(f){return /^(https?:)?\/\//.test(f.src)?f.src:RUTA+f.src}
  function aviso(t){
    var d=document.getElementById('nv-toast');
    if(!d){d=document.createElement('div');d.id='nv-toast';d.className='nv-toast';d.setAttribute('role','status');document.body.appendChild(d)}
    d.textContent=t;d.classList.add('nv-on');clearTimeout(toastT);toastT=setTimeout(function(){d.classList.remove('nv-on')},4200);
  }
  function crear(){
    if(visor)return;
    visor=document.createElement('div');visor.className='nv-visor';visor.id='nv-visor';visor.hidden=true;
    visor.setAttribute('role','dialog');visor.setAttribute('aria-modal','true');visor.setAttribute('aria-label','Fotos');
    visor.innerHTML='<button class="nv-v-cerrar" type="button" aria-label="Cerrar">×</button><button class="nv-v-prev" type="button" aria-label="Foto anterior">‹</button><figure><img alt="Foto de la Navidad"><figcaption></figcaption></figure><button class="nv-v-next" type="button" aria-label="Foto siguiente">›</button><div class="nv-v-cont"></div>';
    document.body.appendChild(visor);
    img=visor.querySelector('img');cap=visor.querySelector('figcaption');cont=visor.querySelector('.nv-v-cont');
    visor.querySelector('.nv-v-cerrar').onclick=cerrar;
    visor.querySelector('.nv-v-prev').onclick=function(e){e.stopPropagation();ir(-1)};
    visor.querySelector('.nv-v-next').onclick=function(e){e.stopPropagation();ir(1)};
    visor.addEventListener('click',function(e){if(e.target===visor)cerrar()});
    var x0=null;
    visor.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
    visor.addEventListener('touchend',function(e){if(x0===null)return;var d=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(d)>50)ir(d<0?1:-1)},{passive:true});
    document.addEventListener('keydown',function(e){
      if(!visor||visor.hidden)return;
      if(e.key==='Escape'){e.preventDefault();cerrar();}
      else if(e.key==='ArrowRight')ir(1);
      else if(e.key==='ArrowLeft')ir(-1);
      else if(e.key==='Tab'){
        var btns=visor.querySelectorAll('button');
        if(!btns.length)return;
        var first=btns[0],last=btns[btns.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    });
    img.onload=function(){fallos=0};
    img.onerror=function(){if(++fallos<lista.length)ir(1);else{cerrar();aviso('No se pudieron cargar las fotos. Revisa fotos/fotos.json')}};
  }
  function mostrar(){
    var f=lista[idx];img.src=url(f);cap.textContent=f.texto||'';
    cont.textContent=(idx+1)+' / '+lista.length;
    if(lista.length>1){var n=new Image();n.src=url(lista[(idx+1)%lista.length])}
  }
  function programar(){clearInterval(timer);if(lista&&lista.length>1)timer=setInterval(function(){idx=(idx+1)%lista.length;mostrar()},5000)}
  function ir(d){idx=(idx+d+lista.length)%lista.length;mostrar();programar()}
  function cerrar(){
    if(!visor||visor.hidden)return;
    visor.hidden=true;clearInterval(timer);
    if(ultimoFoco&&ultimoFoco.focus)ultimoFoco.focus();
  }
  function abrir(){
    cargar().then(function(l){
      if(!l.length){aviso('Agrega tus fotos en la carpeta fotos/ y escribe sus nombres en fotos/fotos.json');return}
      ultimoFoco=document.activeElement;
      crear();
      idx=idx<0?Math.floor(Math.random()*l.length):(idx+1)%l.length;
      fallos=0;visor.hidden=false;mostrar();programar();
      visor.querySelector('.nv-v-cerrar').focus();
    });
  }
  window.NavidadFotos={abrir:abrir,cerrar:cerrar};
})();
