'use client';
import { useEffect } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';

const CFG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const VAPID = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

// Pede a permissão só por gesto do utilizador (activarPush) — nunca ao abrir o site. Se já foi dada, renova o token em silêncio.
export async function activarPush() {
  if (!CFG.apiKey || !VAPID || !('serviceWorker' in navigator) || !('Notification' in window)) throw new Error('Notificações não disponíveis neste dispositivo.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Permissão recusada.');
  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
  const app = getApps()[0] || initializeApp(CFG);
  const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/firebase-cloud-messaging-push-scope' });
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
  if (!token) throw new Error('Token vazio.');
  await request('POST', '/notifications/device-token', { body: { token, platform: window.matchMedia?.('(display-mode: standalone)').matches ? 'pwa' : 'web' } });
  return token;
}

export default function PwaPush() {
  const { logado } = useSession();
  useEffect(() => { if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  useEffect(() => { if (logado && typeof Notification !== 'undefined' && Notification.permission === 'granted') activarPush().catch(() => {}); }, [logado]);
  return null;
}
