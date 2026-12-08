(function(){
  var cont=document.getElementById('loading');
  var fill=document.getElementById('nv-barra-fill'),pct=document.getElementById('nv-barra-pct');
  if(!cont||!fill)return;
  var v=0,fin=false;
  function set(x){v=x;fill.style.width=v+'%';pct.textContent=Math.round(v)+'%';fill.parentNode.setAttribute('aria-valuenow',Math.round(v))}
  var t=setInterval(function(){if(!fin)set(v+(92-v)*0.04)},120);
  function terminar(){if(fin)return;fin=true;clearInterval(t);set(100);mo.disconnect()}
  function oculto(){
    if(!document.body.contains(cont))return true;
    var cs=getComputedStyle(cont);
    return cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0';
  }
  var mo=new MutationObserver(function(){if(oculto())terminar()});
  mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
})();
