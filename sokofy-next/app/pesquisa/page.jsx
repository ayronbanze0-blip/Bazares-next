import '@/app/styles/vanilla/pages/pesquisa.css';

import { Suspense } from 'react';
import PesquisaView from '@/components/marketplace/PesquisaView';
export const metadata = { title: 'Pesquisar', robots: { index: false, follow: true } };
// Pesquisa = search.html do www (ronda 208c). Pesquisa no cliente (como o original): separadores, ordenação, guardadas e voz.
export default function Pesquisa() { return <Suspense fallback={null}><PesquisaView /></Suspense>; }
