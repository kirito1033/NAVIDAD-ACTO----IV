(function(){
  var el=document.getElementById('nv-cuenta');
  if(!el)return;
  function p(x){return String(x).padStart(2,'0')}
  function tick(){
    var n=new Date(),y=n.getFullYear();
    if(n.getMonth()===11&&n.getDate()===24){el.textContent='¡Hoy es Nochebuena!';return}
    if(n.getMonth()===11&&n.getDate()===25){el.textContent='¡Feliz Navidad!';return}
    var o=new Date(y,11,24);
    if(n>=o)o=new Date(y+1,11,24);
    var d=o-n,dias=Math.floor(d/864e5),h=Math.floor(d%864e5/36e5),m=Math.floor(d%36e5/6e4),s=Math.floor(d%6e4/1e3);
    el.textContent='Faltan '+dias+(dias===1?' día ':' días ')+p(h)+':'+p(m)+':'+p(s)+' para Nochebuena';
  }
  tick();setInterval(tick,1000);
})();
