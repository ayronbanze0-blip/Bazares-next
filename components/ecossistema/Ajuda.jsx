// Como funciona, por módulo (proposta 16). Só descreve o que a app já faz.
const TEXTOS = {
  ads: [['Como pago?', 'Por dia, com o saldo da carteira.'], ['E se for rejeitado?', 'O dinheiro volta à carteira.'], ['As estimativas são garantidas?', 'Não. Vêm das suas campanhas anteriores.']],
  jobs: [['Quanto tempo fica a vaga?', '30 dias.'], ['Como acompanho a candidatura?', 'Em "Minhas vagas", pelo estado.']],
  events: [['Como recebo?', 'O líquido é repassado depois do evento, descontada a comissão.'], ['Como valido bilhetes?', 'Leia o QR ou escreva o código.']],
  learn: [['Onde fica o que comprei?', 'Na Biblioteca.'], ['O que vê quem não comprou?', 'Só a descrição.']],
  services: [['Como peço um preço?', 'Toque em "Pedir orçamento": o pedido segue pelo chat.'], ['O pagamento é protegido aqui?', 'O pedido de orçamento é só uma mensagem. Combine e confirme antes de pagar.']],
  promote: [['O que é promover?', 'Dar mais destaque a algo que já publicou.'], ['Como pago?', 'Com o saldo da carteira, ou com uma promoção grátis do Pro.']],
  pro: [['Renova sozinho?', 'Não.']],
  verificacao: [['A taxa garante o selo?', 'Não. Paga a análise e não é devolvida se o pedido for recusado.']],
};
export default function Ajuda({ modulo }) {
  return (
    <details className="sv-card">
      <summary><b>Como funciona</b></summary>
      {(TEXTOS[modulo] || []).map(([p, r]) => <div key={p}><h4>{p}</h4><p className="sv-meta">{r}</p></div>)}
    </details>
  );
}
