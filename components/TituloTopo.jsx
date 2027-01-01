'use client';
import { useEffect } from 'react';
import { porTitulo } from '@/lib/titulo-topo';

export default function TituloTopo({ nome }) {
  useEffect(() => { porTitulo(nome); return () => porTitulo(''); }, [nome]);
  return null;
}
