// Envuelve js/bailarines.js: al tocar a los bailarines abre el visor de fotos.
// index.html redirige './js/bailarines.js' a este archivo con el import map.
export * from './bailarines.js?orig';
import { crearBailarines as crearOriginal } from './bailarines.js?orig';

export function crearBailarines(opts) {
  const b = crearOriginal(opts);
  const clicOriginal = b.clic;
  b.clic = function () {
    if (clicOriginal) clicOriginal.apply(b, arguments);
    if (window.NavidadFotos) window.NavidadFotos.abrir();
  };
  return b;
}
