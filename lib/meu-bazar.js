'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';

// O bazar do utilizador, como o vanilla: GET /bazars/me (o /auth/me não garante `user.bazar`).
// undefined = ainda a carregar; null = sem bazar.
export function useMeuBazar() {
  const { logado, user } = useSession();
  const [bazar, setBazar] = useState(undefined);
  useEffect(() => {
    if (!logado) { setBazar(null); return; }
    let vivo = true;
    request('GET', '/bazars/me', { ttl: 60000 })
      .then((r) => vivo && setBazar(r?.data?.bazar || (r?.data?.bazars || [])[0] || user?.bazar || null))
      .catch(() => vivo && setBazar(user?.bazar || null));
    return () => { vivo = false; };
  }, [logado, user?.bazar]);
  return bazar;
}
