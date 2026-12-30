'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Folha from '@/components/financeiro/Folha';

const PERGUNTAS = [
  ['intent', 'O que quer fazer primeiro?', [['BUY', 'Comprar e descobrir'], ['SELL', 'Vender ou divulgar']]],
  ['accountType', 'Como vai usar o Sokofy?', ['Pessoa', 'Loja', 'Restaurante', 'Empresa', 'Prestador de serviços', 'Organização', 'Outro']],
  ['hasPhysicalStore', 'Tem um espaço físico?', [[true, 'Sim'], [false, 'Não']]],
  ['province', 'Em que província está?', ['Maputo Cidade', 'Maputo', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa']],
  ['referralSource', 'Onde ouviu falar do Sokofy?', ['Facebook', 'WhatsApp', 'Amigo ou familiar', 'Google', 'Outro']],
];

// Aparece uma vez, enquanto a conta não tiver `onboardedAt`. «Agora não» também regista.
export default function Onboarding() {
  const { user, recarregar } = useSession();
  const [aberto, setAberto] = useState(false), [passo, setPasso] = useState(0), [r, setR] = useState({});
  const [outro, setOutro] = useState(''), [nome, setNome] = useState(''), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  useEffect(() => { if (user && !user.onboardedAt) setAberto(true); }, [user]);
  if (!aberto) return null;
  const [chave, titulo, opcoes] = PERGUNTAS[passo];
  const negocio = r.accountType && r.accountType !== 'Pessoa';
  async function enviar(corpo, comEmpresa) {
    if (ocupado) return;
    setOcupado(true); setErro('');
    try {
      const tipo = corpo.accountType === 'Outro' ? outro.trim() || 'Outro' : corpo.accountType;
      // Só cria o perfil da empresa se ainda não existir, para não apagar dados já preenchidos.
      if (comEmpresa && negocio && nome.trim() && !(await request('GET', '/business/me'))?.data?.perfil) await request('PUT', '/business/me', { body: { nome: nome.trim(), tipo, provincia: corpo.province || '' } });
      await request('PUT', '/users/me/onboarding', { body: { ...corpo, ...(tipo && { accountType: tipo }) } });
      setAberto(false); recarregar?.();
    } catch (e) { setOcupado(false); setErro(e?.message || 'Não foi possível guardar.'); }
  }
  const ultimo = passo === PERGUNTAS.length - 1;
  return (
    <Folha grande titulo="Bem-vindo ao Sokofy" sub={`Pergunta ${passo + 1} de ${PERGUNTAS.length}`} fechar={() => enviar({})}
      rodape={<div className="u-flex-g9" style={{ width: '100%' }}>
        <button type="button" className="btn btn-ghost" style={{ flex: 1 }} disabled={ocupado} onClick={() => (passo ? setPasso(passo - 1) : enviar({}))}>{passo ? 'Voltar' : 'Agora não'}</button>
        <button type="button" className="btn btn-primary" style={{ flex: 2 }} disabled={ocupado || r[chave] === undefined} onClick={() => (ultimo ? enviar(r, true) : setPasso(passo + 1))}>{ocupado ? 'A guardar…' : ultimo ? 'Concluir' : 'Continuar'}</button>
      </div>}>
      <progress value={passo + 1} max={PERGUNTAS.length} style={{ width: '100%' }} />
      <h3>{titulo}</h3>
      {opcoes.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <button key={t} type="button" className={`btn btn-block ${r[chave] === v ? 'btn-primary' : 'btn-ghost'}`} style={{ marginBottom: 8 }} aria-pressed={r[chave] === v} onClick={() => setR({ ...r, [chave]: v })}>{t}</button>; })}
      {chave === 'accountType' && r.accountType === 'Outro' && <div className="fg"><label htmlFor="ob-outro">Que tipo?</label><input id="ob-outro" value={outro} maxLength={60} onChange={(e) => setOutro(e.target.value)} /></div>}
      {chave === 'accountType' && negocio && <div className="fg"><label htmlFor="ob-nome">Nome do estabelecimento (opcional)</label><input id="ob-nome" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} /></div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
    </Folha>
  );
}
