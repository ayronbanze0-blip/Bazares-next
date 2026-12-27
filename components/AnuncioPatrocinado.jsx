'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';

export default function AnuncioPatrocinado() {
  const [ad, setAd] = useState(null);
  useEffect(() => { request('GET', '/ads/serve').then((r) => setAd(r.data.ad)).catch(() => {}); }, []);
  if (!ad) return null;
  return (
    <a href={ad.link} target="_blank" rel="noopener noreferrer sponsored" onClick={() => { request('POST', `/ads/${ad.id}/click`, { body: {} }).catch(() => {}); }}
      style={{ display: 'grid', gap: 6, margin: 16, padding: 12, border: '1px solid #8884', borderRadius: 12, color: 'inherit', textDecoration: 'none' }}>
      <small>Patrocinado</small>
      {ad.imageUrl && <img src={ad.imageUrl} alt="" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />}
      <strong>{ad.title}</strong>
      <span>{ad.text}</span>
    </a>
  );
}
