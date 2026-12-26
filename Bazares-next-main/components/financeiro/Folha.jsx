'use client';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Janela inferior dos fluxos de dinheiro (e de mais 20 ecrãs). Agora é a folha do vanilla (.sheet-panel.mdl): puxador, cabeçalho fixo,
// corpo que rola sozinho, Esc/toque fora/arrastar fecham, foco preso e devolvido, scroll da página bloqueado. A API não mudou.
export default function Folha({ titulo, sub, fechar, rodape, grande, children }) {
  return <Camada variante="sheet" titulo={titulo} sub={sub} fechar={fechar} rodape={rodape} grande={grande}>{children}</Camada>;
}

export const Resultado = ({ ok, titulo, texto, fechar }) => (
  <div style={{ textAlign: 'center', padding: '12px 0' }} role="status">
    <div className={`dlg-ico${ok ? '' : ' dlg-ico--danger'}`}><Icone n={ok ? 'checkCircle' : 'close'} s={26} w={2} /></div>
    <h3 className="dlg-title">{titulo}</h3><p className="dlg-msg" style={{ marginBottom: 14 }}>{texto}</p>
    <button type="button" className="btn btn-primary" onClick={fechar}>Concluir</button>
  </div>
);

// Campo de PIN: só dígitos, até 6, texto escondido.
export function CampoPin({ id, label = 'PIN da carteira', valor, mudar }) {
  return <div className="fg"><label htmlFor={id}>{label}</label><input id={id} type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} autoComplete="off" placeholder="••••" value={valor} onChange={(e) => mudar(e.target.value.replace(/\D/g, '').slice(0, 6))} /></div>;
}
