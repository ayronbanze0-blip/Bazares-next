import '@/app/styles/vanilla/pages/regras_vendedor.css';

import { REGRAS } from '@/lib/legal';
export const metadata = { title: 'Regras e Boas Práticas do Bazar', description: 'O que pode e não pode fazer ao vender na Sokofy.', alternates: { canonical: '/regras-vendedor' } };
// Regras para vendedores = seller-guidelines.html do www (ronda 208c).
export default function Regras() { return <div dangerouslySetInnerHTML={{ __html: REGRAS }} />; }
