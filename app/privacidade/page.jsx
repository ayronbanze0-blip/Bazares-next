import '@/app/styles/vanilla/pages/privacidade.css';

import { PRIVACIDADE } from '@/lib/legal';
export const metadata = { title: 'Política de Privacidade', description: 'Como a Sokofy recolhe, usa e protege os seus dados pessoais.', alternates: { canonical: '/privacidade' } };
export default function Privacidade() { return <div dangerouslySetInnerHTML={{ __html: PRIVACIDADE }} />; }
