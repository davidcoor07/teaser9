/* Configuración de Rumbo. Cambia aquí proveedores y parámetros sin tocar app.js. */
window.RUMBO_CONFIG = {
  origen:  { nombre: "Granada", lat: 37.1773, lon: -3.5986 },
  destino: { nombre: "Madrid",  lat: 40.4168, lon: -3.7038 },

  // Motor de rutas compatible con OSRM. El servidor público de demostración
  // sirve para pruebas; para un uso real, instala OSRM propio o usa un proveedor
  // (OpenRouteService, GraphHopper, Mapbox...). Si falla, se usa data/ruta-respaldo.json.
  routingUrl: "https://router.project-osrm.org/route/v1/driving/{lon1},{lat1};{lon2},{lat2}?overview=full&geometries=geojson",
  routingTimeoutMs: 7000,

  // Teselas del mapa. Las de OpenStreetMap no necesitan clave, pero son para uso
  // moderado (política: operations.osmfoundation.org/policies/tiles). En modo oscuro
  // se oscurecen con un filtro CSS. Para mucho tráfico, usa un proveedor con clave
  // (MapTiler, Stadia Maps...) y pon aquí su dirección.
  tiles: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  },

  a44FinKm: 96,          // km en que la A-44 enlaza con la A-4 (Bailén)
  avisoAntesKm: 9,       // a cuántos km de un punto salta su ficha
  maxDesvioRutaKm: 1.5,  // más lejos que esto, el GPS se considera fuera de ruta
  radioFueraRutaKm: 8    // fuera de ruta, puntos que saltan por cercanía directa
};
