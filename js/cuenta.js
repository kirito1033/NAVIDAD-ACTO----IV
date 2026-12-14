(function(){
  var el=document.getElementById('nv-cuenta');
  function p(x){return String(x).padStart(2,'0')}
  function estado(largo){
    var n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=n.getDate();
    if(m===11&&d===24)return largo?'¡Hoy es Nochebuena! Falta muy poco para Navidad':'¡Hoy es Nochebuena!';
    if(m===11&&d===25)return largo?'¡Feliz Navidad! Que disfrutes este día mágico':'¡Feliz Navidad!';
    var obj=new Date(y,11,24);
    if(n>=new Date(y,11,26))obj=new Date(y+1,11,24);
    var diff=obj-n,dias=Math.floor(diff/864e5),h=Math.floor(diff%864e5/36e5),mi=Math.floor(diff%36e5/6e4),s=Math.floor(diff%6e4/1e3);
    if(largo)return 'Faltan '+dias+(dias===1?' día ':' días ')+p(h)+':'+p(mi)+':'+p(s)+' para Nochebuena';
    return 'Navidad: '+dias+'d '+p(h)+'h '+p(mi)+'m '+p(s)+'s';
  }
  window.NavidadCuenta=estado;
  if(!el)return;
  function tick(){el.textContent=estado(true)}
  tick();setInterval(tick,1000);
})();
