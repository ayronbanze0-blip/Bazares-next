'use client';
import Ajuda from '@/components/ecossistema/Ajuda';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import { Pagina, Estado, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

function Pedidos() {
  const { d, erro, carregar } = useDados('/verification/pending');
  const { ocupado, msg, correr } = useAccao(carregar);
  const decidir = async (u, approve) => {
    if (await perguntar(`${approve ? 'Aprovar' : 'Recusar'} ${u.name}?`, { perigo: !approve })) correr(() => request('POST', `/verification/${u.id}`, { body: { approve } }), approve ? 'Aprovado.' : 'Recusado.');
  };
  return (<>
    <h2>Pedidos por analisar</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.users?.length && <p className="sv-meta">Não há pedidos.</p>}
    {d?.users?.map((u) => (
      <article key={u.id} className="sv-card">
        <div className="sv-topo"><div><h3>{u.name}</h3><small>{u.email}</small></div></div>
        <div className="sv-botoes">
          <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => decidir(u, true)}>Aprovar</button>
          <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => decidir(u, false)}>Recusar</button>
        </div>
      </article>
    ))}
  </>);
}

export default function Verificacao() {
  const { user } = useSession();
  const { d: s, erro, carregar } = useDados('/verification/me');
  const [pagar, folha] = usePagamento();
  const pedir = () => pagar({
    titulo: 'Análise de verificação', detalhe: 'Pagamento único', preco: s.price,
    nota: 'Esta taxa paga a análise. Não garante aprovação e não é devolvida se o pedido for recusado.',
    enviar: () => request('POST', '/verification', { body: {} }), sucesso: 'Pedido enviado. Recebe uma notificação com a resposta.', depois: carregar,
  });
  return (
    <Pagina icone="shield" titulo="Conta verificada, mais confiança" frase="Os clientes vêem o selo de vendedor verificado." preco={s && !s.verified ? `Análise: ${mt(s.price)}` : null}
      passos={['Peça e pague a análise', 'A equipa analisa a conta', 'Recebe a resposta']}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.verified ? <><Etiqueta tom="bom"><Icone n="check" s={13} w={2.6} /> Verificada</Etiqueta><p>A sua conta está verificada.</p></>
            : s.pending ? <><Etiqueta tom="aviso">Em análise</Etiqueta><p>Já recebemos o pedido. Não precisa de fazer mais nada.</p></>
              : <><p>A taxa paga a análise. Não garante aprovação e não é devolvida se o pedido for recusado.</p><button type="button" className="btn btn-primary btn-block" onClick={pedir}>Pedir verificação · {mt(s.price)}</button></>}
        </div>
      )}
      {user?.role === 'ADMIN' && <Pedidos />}
      <Ajuda modulo="verificacao" />
      {folha}
    </Pagina>
  );
}
