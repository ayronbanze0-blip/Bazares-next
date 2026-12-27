'use client';
import { useVoltar } from '@/lib/useVoltar';
import { useEffect, useRef, useState } from 'react';

// Lê um QR: plugin nativo (ML Kit, só na app Android) → BarcodeDetector do browser → mensagem a pedir os 6 dígitos.
// Chama aoLer(texto) ou aoLer(null) se cancelar. Nunca envia imagens para fora do telemóvel.
export default function LeitorQr({ aoLer, fechar }) {
  const video = useRef(null);
  const cb = useRef(aoLer);
  cb.current = aoLer;
  useVoltar(() => { cb.current(null); fechar?.(); });
  const [msg, setMsg] = useState('A abrir a câmara…');
  const [sem, setSem] = useState(false);

  useEffect(() => {
    let parar = false, stream = null, timer = null;
    (async () => {
      const BS = window.Capacitor?.Plugins?.BarcodeScanner;
      if (BS) {
        try {
          const perm = await BS.requestPermissions();
          if (perm?.camera && perm.camera !== 'granted' && perm.camera !== 'limited') { setSem(true); return setMsg('Sem permissão da câmara. Active-a nas definições do telemóvel ou use os 6 dígitos.'); }
          const mod = await BS.isGoogleBarcodeScannerModuleAvailable?.();
          if (mod && mod.available === false) { BS.installGoogleBarcodeScannerModule?.().catch(() => {}); setSem(true); return setMsg('A preparar o leitor de QR… tente de novo daqui a instantes.'); }
          const res = await BS.scan({ formats: ['QR_CODE'] });
          if (!parar) cb.current(res?.barcodes?.[0]?.rawValue || null);
        } catch { if (!parar) cb.current(null); }
        return;
      }
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { setSem(true); return setMsg('Este telemóvel não lê QR aqui. Peça ao comprador os 6 dígitos.'); }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (parar) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play();
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        setMsg('Aponte para o QR do comprador');
        timer = setInterval(async () => {
          try { const f = await det.detect(video.current); if (f?.[0]?.rawValue && !parar) { parar = true; clearInterval(timer); cb.current(f[0].rawValue); } } catch { /* tenta no próximo ciclo */ }
        }, 250);
      } catch { setSem(true); setMsg('Não consegui abrir a câmara. Use os 6 dígitos.'); }
    })();
    return () => { parar = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className="es-leitor" role="dialog" aria-modal="true" aria-label="Ler QR do comprador">
      {!sem && <video ref={video} playsInline muted />}
      <p role="status">{msg}</p>
      <button type="button" className="btn btn-outline" onClick={() => { cb.current(null); fechar?.(); }}>{sem ? 'Voltar' : 'Cancelar'}</button>
    </div>
  );
}
