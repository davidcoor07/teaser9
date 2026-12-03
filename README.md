# Rumbo

Web con mapa real que calcula la ruta más rápida entre las 50 capitales de provincia de España (o desde tu ubicación), con kilómetros y tiempo estimado. En el trayecto Granada → Madrid (A-44 y A-4) va mostrando puntos de interés de siete categorías: historia, gastronomía, datos curiosos, fauna y flora, geografía, sociología y leyendas urbanas.

Funciona con el GPS del móvil. Si vas por la ruta, sigue tu avance por la carretera. Si te alejas más de 1,5 km, te avisa y muestra los puntos que tengas cerca. Al tocar un punto del mapa se abre una ficha pequeña con su descripción y una foto.

**Modo de prueba:** para probar la app sin estar en la ruta, añade `#demo` al final de la dirección (por ejemplo `https://tu-usuario.github.io/rumbo/#demo`). Aparece un vehículo simulado con botón de reproducir y velocidad. Ese modo no se ve si no escribes `#demo`.

Además:

- Lee las fichas en voz alta (narración automática opcional).
- Mantiene la pantalla encendida durante el viaje.
- Se puede instalar en el móvil como una app (PWA).
- Genera su propio código QR con la dirección donde la publiques.

## Rutas por toda España

En el buscador puedes escribir como origen «Tu ubicación» o cualquier capital o provincia (sin tildes, en castellano o en la lengua cooficial: «Vizcaya», «Bizkaia» o «Bilbao» valen igual). La app pide la ruta a OSRM y muestra los kilómetros y el tiempo. El tiempo se corrige con `factorTiempo` de `js/config.js`.

- Si el origen es «Tu ubicación», la ruta se recalcula sola cuando te sales de ella.
- Los puntos de interés solo se avisan si están a menos de `maxDistanciaPuntoKm` de la ruta. Por ahora todos están en el trayecto Granada–Madrid.
- Para Baleares y Canarias la app avisa de que hay trayecto en barco. Si el servicio no encuentra ruta por carretera, lo dice.
- Las capitales están en `data/provincias.json`.

## Estructura

```
index.html              Página principal
css/styles.css          Estilos (modo claro y oscuro)
js/config.js            Ajustes: origen, destino, mapas, motor de rutas, distancias de aviso
js/app.js               Lógica de la aplicación
data/pois.json          Los 40 puntos de interés (edítalos aquí)
data/provincias.json    Las 50 capitales de provincia (nombre y coordenadas)
data/ruta-respaldo.json Trazado aproximado por si falla el cálculo de ruta online
manifest.webmanifest    Datos para instalarla como app
sw.js                   Guarda la app para que abra sin cobertura
icons/                  Iconos de la app
```

## Probarla en tu ordenador

Necesita un servidor local, porque al abrir `index.html` con doble clic el navegador bloquea la carga de los datos. Desde la carpeta del proyecto:

```bash
python3 -m http.server 8000
```

Después abre http://localhost:8000. El GPS funciona en `localhost`, pero en el ordenador la ubicación será aproximada.

## Publicarla gratis (GitHub Pages)

1. Crea una cuenta en github.com y un repositorio nuevo, por ejemplo `rumbo`.
2. Sube todos los archivos de esta carpeta con «Add file → Upload files».
3. Ve a **Settings → Pages**. En «Source» elige la rama `main` y la carpeta `/ (root)`. Guarda.
4. En uno o dos minutos estará en `https://TU-USUARIO.github.io/rumbo/`.

GitHub Pages sirve la web con HTTPS, que es obligatorio para que el móvil permita usar el GPS.

Otras opciones igual de sencillas: **Netlify Drop** (arrastras la carpeta a app.netlify.com/drop) o **Cloudflare Pages**.

## El código QR

El botón de QR de la propia web genera el código con la dirección donde esté publicada, así que siempre apunta al sitio correcto. Para imprimirlo:

1. Abre la web publicada y pulsa el botón QR.
2. Haz una captura del código.

También puedes usar cualquier generador de QR con tu URL de GitHub Pages.

## Editar los puntos de interés

Cada punto de `data/pois.json` tiene esta forma:

```json
{
  "categoria": "historia",
  "titulo": "Batalla de Bailén",
  "lugar": "Bailén",
  "lat": 38.093,
  "lon": -3.776,
  "texto": "El 19 de julio de 1808...",
  "wikipedia": "Batalla de Bailén",
  "foto": ""
}
```

- `wikipedia`: título exacto del artículo en es.wikipedia.org. La foto de la ficha sale de ahí. Si el artículo no tiene foto, la app usa la del artículo con foto más cercano al punto.
- `foto`: si quieres una foto propia, súbela al repositorio (por ejemplo, a una carpeta `img`) y escribe aquí su ruta, como `"img/bailen.jpg"`. Tiene prioridad sobre Wikipedia.

Valores válidos para `categoria`: `historia`, `gastronomia`, `curiosos`, `fauna`, `geografia`, `sociologia`, `leyendas`.

La app calcula sola en qué kilómetro de la ruta cae cada punto. Para sacar coordenadas, haz clic derecho sobre un lugar en Google Maps u OpenStreetMap y copia la latitud y la longitud.

Los textos actuales son un borrador. Conviene revisarlos, sobre todo los de leyendas y datos curiosos.

## Servicios externos y límites

| Pieza | Servicio actual | Antes de abrirla al público |
|---|---|---|
| Mapa | Teselas de OpenStreetMap (sin clave) | Solo para uso moderado según su política. Para mucho tráfico: MapTiler, Stadia Maps (con clave gratuita) o teselas propias. Se cambia en `tiles.url` de `js/config.js`. |
| Ruta | Servidor de demostración de OSRM | **No admite uso en producción.** Cambia `routingUrl` en `js/config.js` por OSRM propio, OpenRouteService o GraphHopper. Si el servicio falla, la app usa el trazado de respaldo. |
| Fotos | API de Wikipedia (imágenes de Wikimedia Commons) | Gratis. Cada foto enlaza a su página de Commons, donde figuran el autor y la licencia. |
| Librerías | Leaflet y qrcode-generator desde cdnjs | Sin límites prácticos. |

La atribución «© OpenStreetMap» debe seguir visible en el mapa.

## Próximos pasos posibles

- **Cualquier dirección**: buscador con Nominatim o Photon (no solo capitales) y puntos obtenidos de Wikipedia (búsqueda por coordenadas), OpenStreetMap (Overpass) e iNaturalist.
- **Más contenido**: una base de datos (por ejemplo, Supabase con PostGIS) y un pequeño panel para añadir y revisar puntos.
- **Narración mejorada**: voces sintéticas de mejor calidad y audios pregrabados.
