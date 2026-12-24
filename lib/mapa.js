// Mapas grátis, sem chave: MapLibre GL + OpenFreeMap (mosaicos) + Nominatim (moradas). Porta de public/js/maps.js (Bazares).
// Só corre no browser. Se o CDN falhar, quem chama cai num fallback (a localização continua a funcionar em texto).
export const CENTRO_MAPUTO = { lat: -25.9692, lng: 32.5732 };
const JS = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', CSS = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
const ESTILO = 'https://tiles.openfreemap.org/styles/liberty', NOMINATIM = 'https://nominatim.openstreetmap.org';
let carregando = null;

export function carregarMapLibre() {
  if (carregando) return carregando;
  carregando = new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('sem browser'));
    if (window.maplibregl) return resolve(window.maplibregl);
    if (!document.querySelector('link[data-maplibre-css]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.setAttribute('data-maplibre-css', '1'); document.head.appendChild(l); }
    const t = setTimeout(() => reject(new Error('Tempo esgotado a carregar o motor do mapa.')), 8000);
    const s = document.createElement('script'); s.src = JS; s.async = true;
    s.onload = () => { clearTimeout(t); resolve(window.maplibregl); };
    s.onerror = () => { clearTimeout(t); reject(new Error('Falha ao carregar o motor do mapa.')); };
    document.head.appendChild(s);
  }).catch((e) => { carregando = null; throw e; });
  return carregando;
}

// Mapa pequeno com um pin (arrastável). Devolve { map, marker, mover(lat,lng), aoSoltar(cb), remover() }.
export async function criarMapaPin(el, { lat, lng, arrastavel = false, zoom = 15 } = {}) {
  const ml = await carregarMapLibre();
  const c = lat != null && lng != null ? { lat, lng } : CENTRO_MAPUTO;
  const map = new ml.Map({ container: el, style: ESTILO, center: [c.lng, c.lat], zoom, attributionControl: true });
  map.dragRotate.disable(); map.touchZoomRotate.disableRotation();
  const marker = new ml.Marker({ draggable: arrastavel, color: '#12A02A' }).setLngLat([c.lng, c.lat]).addTo(map);
  let cb = null;
  if (arrastavel) marker.on('dragend', () => { const p = marker.getLngLat(); cb?.({ lat: p.lat, lng: p.lng }); });
  return { map, marker, mover(la, ln) { marker.setLngLat([ln, la]); map.panTo([ln, la]); }, aoSoltar(f) { cb = f; }, remover() { try { map.remove(); } catch {} } };
}

// Sugestões de moradas (Nominatim, só Moçambique por omissão). Quem chama faz o debounce (~550 ms: o serviço público limita a ~1 pedido/s).
export async function procurarLugares(q, { pais = 'mz', sinal } = {}) {
  const p = new URLSearchParams({ format: 'json', q, addressdetails: '1', limit: '5' });
  if (pais) p.set('countrycodes', pais);
  const r = await fetch(`${NOMINATIM}/search?${p}`, { signal: sinal, headers: { 'Accept-Language': 'pt' } });
  return (await r.json()).map((x) => ({ lat: parseFloat(x.lat), lng: parseFloat(x.lon), nome: x.display_name }));
}

// Posição actual. Tenta GPS preciso e, se falhar por tempo ou sinal, repete com menos precisão. Permissão recusada não se repete.
export function posicaoActual() {
  const tenta = (opts) => new Promise((ok, no) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return no({ message: 'unsupported' });
    navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, opts);
  });
  return tenta({ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }).catch((e) => { if (e?.code === 1) throw e; return tenta({ enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }); });
}
export function erroGeo(e) {
  if (e?.message === 'unsupported') return 'Este navegador não suporta localização automática. Escreva a morada ou arraste o pin no mapa.';
  return { 1: 'Permissão de localização recusada. Active a localização para este site nas definições do navegador e tente novamente.', 2: 'Não foi possível determinar a sua posição agora. Verifique se o GPS/localização do telemóvel está ligado.', 3: 'A localização demorou demasiado a responder. Tente de novo num sítio com melhor sinal, ou arraste o pin no mapa.' }[e?.code] || 'Não foi possível obter a sua localização. Pode arrastar o pin no mapa.';
}
