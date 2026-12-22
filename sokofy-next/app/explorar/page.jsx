import '@/app/styles/vanilla/pages/explorar.css';

import ExplorarView from '@/components/home/ExplorarView';

// Explorar = explorar.html do www (ronda 208c). Toda a página vive em ExplorarView (mesmo DOM/CSS do original).
export const metadata = { title: 'Descobrir', description: 'Descubra os produtos, lojas e ofertas mais populares do momento no Sokofy, o marketplace social de Moçambique.', alternates: { canonical: '/explorar' } };

export default function Explorar() {
  return <><h1 className="sr-only">Explorar</h1><ExplorarView /></>;
}
