'use client';
import { useState } from 'react';
import { activarPush } from '@/components/PwaPush';
export default function BotaoPush() {
  const [m, setM] = useState('');
  return <div style={{ margin: '16px 0' }}><button className="btn btn-outline" type="button" onClick={async () => { try { await activarPush(); setM('Notificações activadas neste dispositivo.'); } catch (e) { setM(e.message || 'Não foi possível activar.'); } }}>Activar notificações neste dispositivo</button>{m && <p className="u-caption" role="status">{m}</p>}</div>;
}
