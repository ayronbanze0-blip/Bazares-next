'use client';
import { useEffect, useRef, useState } from 'react';
import Camada from '@/components/ui/Camada';
import { Chips } from '@/components/business/Folhas';
import { MODELOS, PADRAO, desenhoDe, guardarDesenho, apagarDesenho, carregarImagem, desenharBilhete } from '@/lib/bilhete';
import { Cores, Imagem, exportar } from '@/components/criacao/Desenho';
import { confirmar } from '@/lib/camadas';
import { avisar } from '@/lib/avisos';
import { origemPublica } from '@/lib/partilhar';

// Um só componente para o bilhete de quem comprou e para o convite do organizador.
function Desenho({ dados, desenho, refe }) {
  const local = useRef(null), ref = refe || local;
  useEffect(() => {
    let vivo = true;
    Promise.all([carregarImagem(desenho.imagem || dados.imagemEvento), document.fonts?.ready]).then(([img]) => {
      if (vivo && ref.current) desenharBilhete(ref.current, dados, desenho, img);
    });
    return () => { vivo = false; };
  }, [dados, desenho, ref]);
  return <canvas ref={ref} className="bil" role="img" aria-label={`${dados.titulo}, ${dados.local || ''}${dados.codigo ? `, código ${dados.codigo}` : ''}${dados.usado ? ', já usado' : ''}`} />;
}

const dadosDe = (t) => ({ titulo: t.event.title, inicio: t.event.startsAt, local: t.event.place, nome: t.type ? `${t.name} · ${t.type}` : t.name, preco: t.price, codigo: t.usedAt ? '' : t.code, qr: t.usedAt ? '' : t.code, usado: !!t.usedAt, imagemEvento: t.event.imageUrl, legenda: t.usedAt ? 'Este bilhete já foi usado' : 'Mostre este código à entrada' });
const dadosConvite = (e) => ({ titulo: e.title, inicio: e.startsAt, local: e.place, nome: '', preco: e.price, codigo: '', qr: `${origemPublica()}/eventos?abrir=${e.id}`, imagemEvento: e.imageUrl, legenda: 'Leia o código para garantir o seu lugar' });

function Editor({ chave, dados, inicial, mudar, fechar, convite }) {
  const [d, setD] = useState(inicial);
  const tela = useRef(null);
  const aplicar = (parte) => {
    const n = { ...d, ...parte }; setD(n); mudar(n);
    if (!guardarDesenho(chave, n)) avisar('Sem espaço para guardar o desenho neste aparelho.', 'warn');
  };
  const repor = () => { apagarDesenho(chave); setD({ ...PADRAO }); mudar({ ...PADRAO }); };
  return (
    <Camada titulo={convite ? 'Convite e desenho' : 'Personalizar bilhete'} fechar={fechar}>
      <div className="bil-editor" data-sem-aviso="">
        <Desenho dados={dados} desenho={d} refe={tela} />
        <h4>Modelo</h4>
        <Chips opcoes={MODELOS} valor={d.modelo} mudar={(modelo) => aplicar({ modelo })} />
        <h4>Cores</h4>
        <Cores valor={d.tema} mudar={(tema) => aplicar({ tema })} />
        <h4>Imagem</h4>
        <Imagem tem={!!d.imagem} escolher={(imagem) => aplicar({ imagem, modelo: d.modelo === 'simples' ? 'classico' : d.modelo })} retirar={() => aplicar({ imagem: '' })} />
        {(d.imagem || dados.imagemEvento) && d.modelo !== 'simples' && <label className="fl-campo">Posição da imagem<input type="range" min="0" max="100" value={d.posicao} onChange={(ev) => aplicar({ posicao: Number(ev.target.value) })} /></label>}
        <label className="fl-campo">Mensagem (opcional)<input value={d.mensagem} maxLength={80} placeholder={convite ? 'Ex.: Traga os amigos' : 'Ex.: Até lá!'} onChange={(ev) => aplicar({ mensagem: ev.target.value })} /></label>
        {!convite && <label className="bil-op"><input type="checkbox" checked={d.nome} onChange={(ev) => aplicar({ nome: ev.target.checked })} /> Mostrar o nome</label>}
        {dados.preco != null && <label className="bil-op"><input type="checkbox" checked={d.preco} onChange={(ev) => aplicar({ preco: ev.target.checked })} /> Mostrar o preço</label>}
        <div className="sv-botoes">
          <button type="button" className="btn btn-primary" onClick={() => exportar(tela.current, dados.titulo)}>Descarregar</button>
          <button type="button" className="btn btn-ghost" onClick={() => exportar(tela.current, dados.titulo, true)}>Partilhar</button>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={repor}>Repor o desenho original</button>
        <p className="fl-texto">{convite ? 'O convite leva um QR que abre a página do evento. O desenho fica guardado neste aparelho; os compradores ainda não o vêem nos bilhetes deles.' : 'O desenho fica guardado neste aparelho. A entrada é validada pelo código, não pelo desenho.'}</p>
      </div>
    </Camada>
  );
}

export function MeuBilhete({ t }) {
  const [dados] = useState(() => dadosDe(t));
  const [desenho, setDesenho] = useState(null);
  const [editar, setEditar] = useState(false);
  const tela = useRef(null);
  const chave = `t:${t.id}`;
  useEffect(() => { setDesenho(desenhoDe(t.event, chave, `e:${t.event.id || t.eventId}`)); }, [t, chave]);
  if (!desenho) return null;
  const sair = async (partilhar) => {
    if (partilhar && !t.usedAt && !(await confirmar('A imagem leva o código de entrada. Quem a receber pode entrar no seu lugar.', { titulo: 'Partilhar bilhete?', confirmar: 'Partilhar' }))) return;
    exportar(tela.current, t.event.title, partilhar);
  };
  return (
    <div className="bil-bloco">
      <Desenho dados={dados} desenho={desenho} refe={tela} />
      <div className="sv-botoes">
        <button type="button" className="btn btn-primary" onClick={() => setEditar(true)}>Personalizar</button>
        <button type="button" className="btn btn-ghost" onClick={() => sair(false)}>Descarregar</button>
        <button type="button" className="btn btn-ghost" onClick={() => sair(true)}>Partilhar</button>
      </div>
      {editar && <Editor chave={chave} dados={dados} inicial={desenho} mudar={setDesenho} fechar={() => setEditar(false)} />}
    </div>
  );
}

export function ConviteEvento({ e, fechar }) {
  const [dados] = useState(() => dadosConvite(e));
  const [desenho, setDesenho] = useState(() => desenhoDe(e, `e:${e.id}`));
  return <Editor convite chave={`e:${e.id}`} dados={dados} inicial={desenho} mudar={setDesenho} fechar={fechar} />;
}
