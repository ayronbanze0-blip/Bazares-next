'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { slugCat } from '@/lib/categorias';

// Banners geridos pelo admin (GET /banners?placement=EXPLORE). Impressão (1× por banner e sessão) e clique contados no backend.
// Sem banners ou sem rede, não mostra nada.
function destino(b) {
  const v = b.linkValue || '';
  if (b.linkType === 'PRODUCT' && v) return { href: `/produto/${encodeURIComponent(v)}` };
  if (b.linkType === 'BAZAR' && v) return { href: `/loja/${encodeURIComponent(v)}` };
  if (b.linkType === 'CATEGORY' && v) return { href: `/produtos?categoria=${slugCat(v)}` };
  if (b.linkType === 'URL' && /^https?:\/\//i.test(v)) return { externo: v };
  return null;
}
export default function BannersExplorar() {
  const [l, setL] = useState([]);
  const vistos = useRef(new Set());
  useEffect(() => {
    let v = true;
    request('GET', '/banners', { params: { placement: 'EXPLORE' } }).then((r) => {
      if (!v) return;
      const lista = (r?.data?.banners || r?.data?.items || []).filter((b) => b?.id && b.imageUrl);
      setL(lista);
      lista.forEach((b) => { let novo = true; try { const k = `bz_banner_imp_${b.id}`; if (sessionStorage.getItem(k)) novo = false; else sessionStorage.setItem(k, '1'); } catch {} if (novo && !vistos.current.has(b.id)) { vistos.current.add(b.id); request('POST', `/banners/${encodeURIComponent(b.id)}/impression`, { body: {} }).catch(() => {}); } });
    }).catch(() => {});
    return () => { v = false; };
  }, []);
  if (!l.length) return null;
  const clique = (b) => { request('POST', `/banners/${encodeURIComponent(b.id)}/click`, { body: {} }).catch(() => {}); };
  return (
    <div style={{ display: 'flex', gap: 10, overflowX: 'auto', scrollSnapType: 'x mandatory', margin: '8px 0' }} aria-label="Destaques">
      {l.map((b) => {
        const d = destino(b), img = <img loading="lazy" decoding="async" src={cld(b.imageUrl, 900)} alt={b.title || 'Destaque'} style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 12 }} />;
        const est = { flex: '0 0 88%', maxWidth: 520, scrollSnapAlign: 'start' };
        if (d?.href) return <Link key={b.id} href={d.href} style={est} onClick={() => clique(b)}>{img}</Link>;
        if (d?.externo) return <a key={b.id} href={d.externo} target="_blank" rel="noopener noreferrer" style={est} onClick={() => clique(b)}>{img}</a>;
        return <div key={b.id} style={est}>{img}</div>;
      })}
    </div>
  );
}
