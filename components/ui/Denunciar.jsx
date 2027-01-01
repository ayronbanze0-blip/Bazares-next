'use client';
import { useState } from 'react';
import { FolhaDenuncia } from '@/components/social/Moderacao';

export default function Denunciar({ tipo, id }) {
  const [aberta, setAberta] = useState(false);
  return (<>
    <button type="button" className="mk-perigo" onClick={() => setAberta(true)}>Denunciar</button>
    {aberta && <FolhaDenuncia tipo={tipo} id={id} fechar={() => setAberta(false)} />}
  </>);
}
