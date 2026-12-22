import '@/app/styles/vanilla/pages/comparar.css';

import { Suspense } from 'react';
import CompararView from '@/components/home/CompararView';
export const metadata = { title: 'Comparar produtos', robots: { index: false, follow: true } };
// Comparar = comparar.html do www (ronda 208c).
export default function Page() { return <Suspense fallback={null}><CompararView /></Suspense>; }
