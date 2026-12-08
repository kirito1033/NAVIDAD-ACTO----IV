# Navidad 3D 🎄

Una pequeña escena navideña interactiva hecha con **Three.js**: decora el árbol, arma el pesebre, pide un deseo, toca a los bailarines para ver fotos y crea tu propio mensaje.

**Demo:** https://kirito1033.github.io/NAVIDAD-ACTO----IV/

<!-- Agrega capturas en docs/ y enlázalas aquí: ![Intro](docs/intro.png) -->

## Características
- Escena 3D con árbol decorable, casa y pesebre.
- Contador de adornos colocados y recompensa (confeti, estrellas y récord) al terminar el árbol.
- Al tocar a los bailarines se abre un visor con las fotos de la carpeta `fotos/`.
- Nieve, luces y brillo (bloom) configurables.
- Pantalla gigante que reproduce videos propios.
- Mensajes navideños y editor de mensaje propio.
- Música de fondo con botón de silencio.
- Cuenta regresiva a Nochebuena (24 de diciembre).
- Código QR para compartir en tarjetas físicas.
- Barra de progreso de carga y modo de movimiento reducido.

## Estructura
```
index.html      Página principal (intro + escena)
css/            Estilos (style, mensajes, extras, mejoras, fotos)
js/             Lógica (main, objetos3d, bailarines, pantalla, intro, musica, carga, cuenta, fotos, regalos)
fotos/          Fotos del visor (fotos.json + LEEME.txt)
videos/         Videos de la pantalla gigante (videos.json + LEEME.txt)
audio/          Música de fondo (navidad.mp3, opcional)
img/            qr.svg y preview.jpg (imagen para compartir)
```

## Cómo ejecutarlo en local
Usa un servidor estático (los módulos ES no funcionan con file://):
```bash
python -m http.server 8000
# abre http://localhost:8000
```

## Cómo agregar fotos
1. Copia tus fotos (.jpg, .png, .webp...) a la carpeta `fotos/` (idealmente menos de 500 KB cada una).
2. Escribe sus nombres en `fotos/fotos.json`, por ejemplo: `["familia.jpg", {"src": "navidad.jpg", "texto": "Navidad 2026"}]`.
3. Haz commit y push; GitHub Pages se actualiza solo.

Si la carpeta está vacía, al tocar a los bailarines aparece un aviso con estas instrucciones.

## Cómo agregar videos
1. Copia tus videos (.mp4, idealmente menos de 10 MB cada uno) a la carpeta `videos/`.
2. Escribe sus nombres en `videos/videos.json`, por ejemplo: `["saludo.mp4", "familia.mp4"]`.
3. Haz commit y push.

Más detalles en `videos/LEEME.txt`.

## Cómo agregar música
Sube un archivo `audio/navidad.mp3`. Si existe, aparece el botón **Música** arriba a la derecha; si no, el botón queda oculto.

## Imagen para compartir (WhatsApp)
Sube `img/preview.jpg` (1200x630) para que la vista previa del enlace se vea bien.

## Nota técnica: visor de fotos
`index.html` usa el import map para redirigir `./js/bailarines.js` a `js/bailarines_fotos.js`, que envuelve el módulo original (`bailarines.js?orig`) y abre el visor al tocar a los bailarines. Así no hace falta modificar `main.js`.

## Créditos
- Three.js (https://threejs.org), versión 0.160.
- Desarrollo: Sebastian (kirito1033).
