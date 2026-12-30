'use client';
import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { limparCache } from '@/lib/api';

// Puxar para actualizar: limpa a cache curta, pede de novo o que é do servidor e volta a montar a página.
export default function Actualizavel({ children }) {
  const [n, setN] = useState(0), router = useRouter();
  useEffect(() => {
    const f = () => { limparCache(); router.refresh(); setN((v) => v + 1); };
    window.addEventListener('sokofy:actualizar', f);
    return () => window.removeEventListener('sokofy:actualizar', f);
  }, [router]);
  return <Fragment key={n}>{children}</Fragment>;
}
