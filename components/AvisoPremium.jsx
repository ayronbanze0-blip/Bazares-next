'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

export default function AvisoPremium() {
  const router = useRouter();
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    const abrir = (e) => setMsg(e.detail || 'Esta funcionalidade é exclusiva da Conta Premium.');
    window.addEventListener('sokofy:premium', abrir);
    return () => window.removeEventListener('sokofy:premium', abrir);
  }, []);
  if (msg === null) return null;
  return (
    <Camada rotulo="Funcionalidade Premium" fechar={() => setMsg(null)}>
      <div style={{ textAlign: 'center', padding: '8px 4px' }}>
        <div style={{ width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg,#F59E0B,#F97316)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: '#fff' }}><Icone n="star" s={24} w={2} /></div>
        <h3 className="u-mb-8">Funcionalidade Premium</h3>
        <p style={{ fontSize: 13, color: 'var(--t3)', lineHeight: 1.6, marginBottom: 18 }}>{msg}</p>
        <button type="button" className="btn btn-primary btn-block" style={{ background: 'var(--g-green)', marginBottom: 8 }} onClick={() => { setMsg(null); router.push('/premium'); }}><Icone n="star" s={16} w={2} /> Ver Conta Premium</button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setMsg(null)}>Agora não</button>
      </div>
    </Camada>
  );
}
