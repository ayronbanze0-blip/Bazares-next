import { cld } from '@/lib/format';

// Porta de storeAvatar() do vanilla (app.js): foto, ou ícone de loja com cor derivada do nome; selo de verificada a partir de 26 px.
const CORES = [
  { bg: 'var(--b-50)', fg: 'var(--b-600)' }, { bg: '#FDECE3', fg: '#C2530F' }, { bg: '#FCE4EC', fg: '#BE185D' }, { bg: '#EDE7F6', fg: '#7C3AED' },
  { bg: '#E0F2F1', fg: '#0F766E' }, { bg: '#FEF3C7', fg: '#B45309' }, { bg: '#E3F2FD', fg: '#0369A1' }, { bg: '#FDECEA', fg: '#B91C1C' },
];
export default function AvatarLoja({ nome = '', size = 38, foto = null, verificada = false }) {
  let inner;
  if (foto) inner = <img src={cld(foto, size * 2)} alt="" className="avatar" loading="lazy" decoding="async" style={{ width: size, height: size, objectFit: 'cover' }} />;
  else {
    const ic = Math.round(size * 0.52);
    let h = 0; for (let i = 0; i < nome.length; i++) h = (h + nome.charCodeAt(i) * (i + 1)) % 997;
    const c = CORES[h % CORES.length];
    inner = (
      <div className="avatar store-avatar" style={{ width: size, height: size, background: c.bg, color: c.fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={ic} height={ic} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9.5 4.2 3h15.6l1.2 6.5" /><path d="M3 9.5a2.3 2.3 0 0 0 4.4 1 2.3 2.3 0 0 0 4.4 0 2.3 2.3 0 0 0 4.4 0 2.3 2.3 0 0 0 4.4-1" />
          <path d="M4.5 10.2V20a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-9.8" /><path d="M9.5 21v-5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V21" />
        </svg>
      </div>
    );
  }
  if (!verificada || size < 26) return inner;
  const b = Math.max(13, Math.round(size * 0.32));
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>{inner}
      <span style={{ position: 'absolute', bottom: -1, right: -1, width: b, height: b, borderRadius: '50%', background: 'var(--b-500)', border: '2px solid var(--surf)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
        <svg width={Math.round(b * 0.6)} height={Math.round(b * 0.6)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
      </span>
    </div>
  );
}
