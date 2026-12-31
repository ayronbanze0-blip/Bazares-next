'use client';
import { useEffect } from 'react';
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
  const decidir = async (u) => {
    if (await perguntar(`Atribuir já o selo a ${u.name}?`)) correr(() => request('POST', `/verification/${u.id}`, { body: { approve: true } }), 'Atribuído.');
  };
  return (<>
    <h2>Selos a atribuir</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.users?.length && <p className="sv-meta">Não há pedidos.</p>}
    {d?.users?.map((u) => (
      <article key={u.id} className="sv-card">
        <div className="sv-topo"><div><h3>{u.name}</h3><small>{u.email}</small></div></div>
        <div className="sv-botoes">
          <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => decidir(u)}>Atribuir já</button>
        </div>
      </article>
    ))}
  </>);
}

export default function Verificacao() {
  const { user } = useSession();
  const { d: s, erro, carregar } = useDados('/verification/me');
  const [pagar, folha] = usePagamento();
  const minutos = s?.minutes || 10;
  // Enquanto se espera, o ecrã actualiza-se sozinho.
  useEffect(() => { if (!s?.pending) return; const t = setInterval(carregar, 30000); return () => clearInterval(t); }, [s?.pending, carregar]);
  const pedir = () => pagar({
    titulo: 'Verificação da conta', detalhe: 'Pagamento único', preco: s.price,
    nota: `O selo é atribuído automaticamente cerca de ${minutos} minutos depois do pagamento.`,
    enviar: () => request('POST', '/verification', { body: {} }), sucesso: `Pagamento recebido. O selo aparece dentro de cerca de ${minutos} minutos.`, depois: carregar,
  });
  return (
    <Pagina icone="shield" titulo="Conta verificada, mais confiança" frase="Os clientes vêem o selo de vendedor verificado." preco={s && !s.verified ? `Verificação: ${mt(s.price)}` : null}
      passos={['Pague a verificação', 'Aguarde cerca de 10 minutos', 'Recebe o selo']}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.verified ? <><Etiqueta tom="bom"><Icone n="check" s={13} w={2.6} /> Verificada</Etiqueta><p>A sua conta está verificada.</p></>
            : s.pending ? <><Etiqueta tom="aviso">A atribuir</Etiqueta><p>Pagamento recebido. O selo aparece dentro de cerca de {minutos} minutos.</p></>
              : <><p>O selo é atribuído automaticamente cerca de {minutos} minutos depois do pagamento.</p><button type="button" className="btn btn-primary btn-block" onClick={pedir}>Pedir verificação · {mt(s.price)}</button></>}
        </div>
      )}
      {user?.role === 'ADMIN' && <Pedidos />}
      <Ajuda modulo="verificacao" />
      {folha}
    </Pagina>
  );
}
