import '@/app/styles/vanilla/pages/termos.css';

import { TERMOS } from '@/lib/legal';
export const metadata = { title: 'Termos de Uso', description: 'As regras que regem o uso da plataforma Sokofy.', alternates: { canonical: '/termos' } };
export default function Termos() { return <div dangerouslySetInnerHTML={{ __html: TERMOS }} />; }
