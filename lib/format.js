// Portado de js/app.js (fmtMT, timeAgo, shortLocation, plural, cldImg). Puro, corre no servidor e no browser.
export const mt = (n) => Number(n || 0).toLocaleString('pt-MZ', { useGrouping: 'always' }) + '\u00A0MT';
export const plural = (n, um, varios) => { n = Number(n) || 0; return `${n} ${n === 1 ? um : varios || um + 's'}`; };

export function timeAgo(d) {
  const t = new Date(d).getTime();
  if (!d || Number.isNaN(t)) return '';
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return 'agora mesmo';
  const m = Math.floor(s / 60); if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60); if (h < 24) return `há ${h}h`;
  const dd = Math.floor(h / 24); if (dd === 1) return 'há 1 dia'; if (dd < 7) return `há ${dd} dias`;
  const w = Math.floor(dd / 7); if (w === 1) return 'há 1 semana'; if (w < 5) return `há ${w} semanas`;
  const mo = Math.floor(dd / 30); if (mo === 1) return 'há 1 mês'; if (mo < 12) return `há ${mo} meses`;
  const y = Math.floor(dd / 365); return y === 1 ? 'há 1 ano' : `há ${y} anos`;
}

export function shortLocation(loc) {
  const parts = String(loc || '').split(',').map((x) => x.trim()).filter(Boolean)
    .filter((x) => !/^(distrito|zona|bairro|quarteir)/i.test(x) && !/^[\d\s\-\/]+$/.test(x) && !/^mo[çc]ambique$/i.test(x))
    .map((x) => x.replace(/^(cidade|prov[ií]ncia|munic[ií]pio)\s+d[eao]\s+/i, ''));
  const out = [];
  parts.forEach((x) => { if (!out.some((o) => o.toLowerCase() === x.toLowerCase())) out.push(x); });
  return out.slice(0, 2).join(', ') || String(loc || '');
}

// Cloudinary: redimensiona no CDN (mesma receita do cldImg do vanilla, sem o modo poupança de dados, que é do browser).
export function cld(url, w) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url || '';
  if (typeof window !== 'undefined' && window.__bzPoupar) return url.replace('/upload/', `/upload/w_${Math.max(160, Math.round(w * 0.6))},q_auto:eco,f_auto,c_limit/`); // ligação lenta ou poupança de dados (Mente.rede)
  // `dpr_auto` sem Client Hints vale 1.0 (imagem desfocada em ecrãs de telemóvel): pede-se 1,5× os px (equilíbrio entre nitidez e dados), até 1600, sem ampliar (c_limit).
  const px = Math.round(Math.min(w * 1.5, Math.max(w, 1600)));
  return url.replace('/upload/', `/upload/w_${px},q_auto:${w <= 1000 ? 'good' : 'best'},f_auto,c_limit/`);
}

export const logoDaLoja = (b) => {
  if (!b) return null;
  const o = b.seller || b.owner || b.user || null;
  return b.logoUrl || b.logo_url || b.imageUrl || b.image_url || (o && (o.avatarUrl || o.avatar_url || o.photoUrl)) || b.sellerAvatarUrl || b.ownerAvatarUrl || null;
};

// Miniatura de um vídeo do Cloudinary (cldVideoPoster do vanilla): 1.º fotograma em .jpg.
export function cldPoster(url, w) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return '';
  const [base, query] = url.replace('/upload/', `/upload/so_0,w_${w},q_auto:good,f_auto,c_limit/`).split('?');
  return base.replace(/\.\w+$/, '') + '.jpg' + (query ? '?' + query : '');
}
