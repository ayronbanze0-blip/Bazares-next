'use client';
import { useRouter } from 'next/navigation';
import FiltrosActivos from '@/components/ui/FiltrosActivos';
import Icone from '@/components/Icone';
import { posicaoActual, erroGeo } from '@/lib/mapa';
import { avisar } from '@/lib/avisos';

const url = (p) => { const s = new URLSearchParams(Object.entries(p).filter(([k, v]) => v && k !== 'pagina')).toString(); return `/produtos${s ? `?${s}` : ''}`; };

export default function FiltrosExtra({ base }) {
  const router = useRouter(), perto = base.ordem === 'distance';
  const sem = (...ks) => () => router.push(url({ ...base, ...Object.fromEntries(ks.map((k) => [k, ''])) }));
  const chips = [
    base.local && { rotulo: base.local, remover: sem('local') },
    (base.min || base.max) && { rotulo: `${base.min || 0} – ${base.max || '∞'} MT`, remover: sem('min', 'max') },
    base.estado && { rotulo: base.estado, remover: sem('estado') },
    base.aval && { rotulo: `${base.aval}+ estrelas`, remover: sem('aval') },
    base.stock && { rotulo: 'Com stock', remover: sem('stock') },
    base.verif && { rotulo: 'Lojas verificadas', remover: sem('verif') },
    perto && { rotulo: 'Perto de mim', remover: sem('ordem', 'lat', 'lng') },
  ].filter(Boolean);
  // Localização arredondada a ~1 km: chega para ordenar e não expõe a morada no endereço.
  async function aqui() {
    try { const p = await posicaoActual(); router.push(url({ ...base, ordem: 'distance', lat: p.lat.toFixed(2), lng: p.lng.toFixed(2) })); }
    catch (e) { avisar(erroGeo(e), 'warn'); }
  }
  return (
    <div style={{ margin: '8px 0' }}>
      {!perto && <button type="button" className="btn btn-soft btn-sm" onClick={aqui}><Icone n="pin" s={15} w={2} /> Perto de mim</button>}
      <FiltrosActivos filtros={chips} limparTudo={() => router.push(url({ q: base.q, categoria: base.categoria }))} />
    </div>
  );
}
