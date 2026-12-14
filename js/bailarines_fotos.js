// Envuelve js/bailarines.js: al tocar a los bailarines lanza chispas y abre el visor de fotos.
export * from './bailarines.js?orig';
import { crearBailarines as crearOriginal } from './bailarines.js?orig';

export function crearBailarines(opts) {
  const b = crearOriginal(opts);
  window.__bailarines = b;
  const clicOriginal = b.clic;
  b.clic = function (pt) {
    if (clicOriginal) clicOriginal.apply(b, arguments);
    if (pt) document.dispatchEvent(new CustomEvent('nv:bailarines-clic', { detail: { point: pt } }));
    if (window.NavidadSonidos) window.NavidadSonidos.destello();
    if (window.NavidadFotos) window.NavidadFotos.abrir();
  };
  return b;
}
