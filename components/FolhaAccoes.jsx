'use client';
import ItemFolha from '@/components/ui/ItemFolha';
import { useState } from 'react';
import Folha from '@/components/financeiro/Folha';
import { partilharLigacao } from '@/lib/partilhar';

// Botão que abre uma folha de acções sobre um item (favorito, loja).
export default function FolhaAccoes({ titulo, sub, href, abrir = 'Abrir', remover, children }) {
  const [aberta, setAberta] = useState(false), [confirmar, setConfirmar] = useState(false);
  const fechar = () => { setAberta(false); setConfirmar(false); };
  return (<>
    <button type="button" className="btn btn-soft btn-sm" aria-label={`Opções de ${titulo}`} onClick={() => setAberta(true)}>Opções</button>
    {aberta && <Folha titulo={titulo} sub={sub} fechar={fechar}>
      {children}
      <ItemFolha ico="compass" titulo={abrir} texto="Ver todos os detalhes" href={href} />
      <ItemFolha ico="plus" titulo="Partilhar" texto="Enviar a ligação a alguém" onClick={() => partilharLigacao(titulo, href)} />
      {remover && <ItemFolha ico="trash" perigo titulo={confirmar ? 'Toque de novo para remover' : 'Remover dos favoritos'} texto="Sai da sua lista de guardados" onClick={() => { if (!confirmar) return setConfirmar(true); fechar(); remover(); }} />}
    </Folha>}
  </>);
}
