import '@/app/styles/vanilla/pages/suporte.css';
import { SUPORTE } from '@/lib/legal';
export const metadata = { title: 'Ajuda e Suporte', description: 'Perguntas frequentes e contactos de suporte da Sokofy.', alternates: { canonical: '/suporte' } };
export default function Suporte() { return <div dangerouslySetInnerHTML={{ __html: SUPORTE }} />; }
