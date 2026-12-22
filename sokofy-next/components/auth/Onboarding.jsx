'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Folha from '@/components/financeiro/Folha';
import SelectFolha from '@/components/ui/SelectFolha';

const ORIGENS = ['Facebook', 'WhatsApp', 'Amigo ou familiar', 'Google', 'Outro'];

// Boas-vindas depois do registo (PUT /users/me/onboarding). Aparece uma vez, enquanto a conta não tiver `onboardedAt`;
// "Agora não" também regista (com corpo vazio) para não voltar a perguntar.
export default function Onboarding() {
  const { user, recarregar } = useSession();
  const [aberto, setAberto] = useState(false), [loja, setLoja] = useState(null), [origem, setOrigem] = useState(''), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  useEffect(() => { if (user && !user.onboardedAt) setAberto(true); }, [user]);
  if (!aberto) return null;
  async function enviar(corpo) {
    if (ocupado) return;
    setOcupado(true); setErro('');
    try { await request('PUT', '/users/me/onboarding', { body: corpo }); setAberto(false); recarregar?.(); }
    catch (e) { setOcupado(false); setErro(e?.message || 'Não foi possível guardar.'); }
  }
  const concluir = () => { const b = {}; if (loja !== null) b.hasPhysicalStore = loja; if (origem) b.referralSource = origem; enviar(b); };
  return (
    <Folha titulo="Bem-vindo ao Sokofy" sub="Só mais um instante: ajude-nos a conhecê-lo melhor." fechar={() => enviar({})}>
      <p style={{ fontWeight: 600, margin: '0 0 8px' }}>Já tem uma loja física? <span className="u-caption">(opcional)</span></p>
      <div style={{ display: 'flex', gap: 9, marginBottom: 16 }}>
        {[[true, 'Sim'], [false, 'Não']].map(([v, t]) => <button key={t} type="button" className={loja === v ? 'btn btn-primary' : 'btn btn-outline'} style={{ flex: 1 }} aria-pressed={loja === v} onClick={() => setLoja(v)}>{t}</button>)}
      </div>
      <div className="fg"><label htmlFor="ob-origem">Onde ouviu falar do Sokofy?</label>
        <SelectFolha titulo="Onde ouviu falar do Sokofy?" id="ob-origem" value={origem} onChange={(e) => setOrigem(e.target.value)}><option value="">Seleccione (opcional)</option>{ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}</SelectFolha></div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <div style={{ display: 'flex', gap: 9 }}>
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={ocupado} onClick={concluir}>{ocupado ? 'A guardar…' : 'Concluir'}</button>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} disabled={ocupado} onClick={() => enviar({})}>Agora não</button>
      </div>
    </Folha>
  );
}
