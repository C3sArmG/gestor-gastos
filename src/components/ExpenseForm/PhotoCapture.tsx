import { useState, useRef } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import type { Category } from '../../types';

interface Parsed {
  amount?: number;
  category?: string;
  paymentMethod?: string;
  note?: string;
}

interface Props {
  categories: Category[];
  onConfirm: (data: Parsed) => void;
  onClose: () => void;
}

function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function parseOCR(text: string, categories: Category[]): Parsed {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const fix = (s: string) => s.replace(/[oO]/g, '0').replace(/[lI]/g, '1').replace(',', '.');

  let amount: number | undefined;
  const amtKeywords = ['total', 'importe', 'monto', 'cobrar', 'pagar', 'neto', 'subtotal'];
  for (const line of lines) {
    if (amtKeywords.some(k => line.toLowerCase().includes(k))) {
      const m = fix(line).match(/(\d+\.\d{1,2})/);
      if (m) { const v = parseFloat(m[1]); if (v > 0 && v < 100000) { amount = v; break; } }
    }
  }
  if (!amount) {
    const soles = fix(text).match(/[Ss]\/\s*(\d+\.?\d{0,2})/);
    if (soles) { const v = parseFloat(soles[1]); if (v > 0 && v < 100000) amount = v; }
  }
  if (!amount) {
    const nums = [...fix(text).matchAll(/(\d+\.\d{2})/g)]
      .map(m => parseFloat(m[1])).filter(v => v > 0 && v < 100000).sort((a, b) => b - a);
    if (nums.length) amount = nums[0];
  }

  const t = norm(text);
  let category: string | undefined;
  const sorted = [...categories].sort((a, b) => b.name.length - a.name.length);
  for (const c of sorted) {
    const cn = norm(c.name);
    if (t.includes(cn)) { category = c.name; break; }
    const base = cn.replace(/s$/, '');
    if (base.length >= 4 && t.includes(base)) { category = c.name; break; }
  }

  let paymentMethod: string | undefined;
  if (/visa|mastercard|master|credito|debito|tarjeta/.test(t)) paymentMethod = 'tarjeta';
  else if (/yape|plin/.test(t)) paymentMethod = 'yape';
  else if (/efectivo|cash/.test(t)) paymentMethod = 'efectivo';

  return { amount, category, paymentMethod };
}

const PAYMENT_LABELS: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', yape: 'Yape' };

export default function PhotoCapture({ categories, onConfirm, onClose }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [state, setState] = useState<'select' | 'processing' | 'done' | 'error'>('select');
  const [parsed, setParsed] = useState<Parsed>({});
  const [, setErrorMsg] = useState('');
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setImageFromBase64 = (b64: string) => {
    const dataUri = `data:image/jpeg;base64,${b64}`;
    setPreview(dataUri);
    setBase64(b64);
    setParsed({});
    setState('select');
  };

  const setImageFromFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      // result is "data:image/...;base64,<b64>"
      const b64 = result.split(',')[1];
      setPreview(result);
      setBase64(b64);
      setParsed({});
      setState('select');
    };
    reader.readAsDataURL(file);
  };

  const takePhoto = async () => {
    try {
      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });
      if (photo.base64String) setImageFromBase64(photo.base64String);
    } catch (e: unknown) {
      const msg = String(e instanceof Error ? e.message : e).toLowerCase();
      // Silently ignore explicit user cancellation
      if (msg.includes('cancel') || msg.includes('dismiss') || msg.includes('denied photos')) return;
      // Any other failure (plugin not linked, bridge error, permission, etc.)
      // → immediately open file input, which opens the camera natively on iOS
      fileInputRef.current?.click();
    }
  };

  const handleAnalyze = async () => {
    if (!base64) return;
    setState('processing');
    setProgress(0);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker(['spa', 'eng'], 1, {
        logger: (m: { status: string; progress?: number }) => {
          if (m.status === 'recognizing text' && m.progress != null) {
            setProgress(Math.round(m.progress * 100));
          }
        },
      });
      const dataUri = `data:image/jpeg;base64,${base64}`;
      const { data: { text } } = await worker.recognize(dataUri);
      await worker.terminate();
      const result = parseOCR(text, categories);
      setParsed(result);
      setState('done');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar la imagen.');
      setState('error');
    }
  };

  const reset = () => {
    setPreview(null); setBase64(null);
    setParsed({}); setErrorMsg('');
    setState('select');
  };

  const btn = (primary?: boolean): React.CSSProperties => ({
    padding: '10px 22px', borderRadius: 10, flex: 1, fontWeight: 600, fontSize: 15, cursor: 'pointer',
    border: primary ? 'none' : '1px solid var(--border)',
    background: primary ? 'var(--primary)' : 'var(--panelAlt)',
    color: primary ? 'var(--panel)' : 'var(--text)',
  });

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 100, padding: 'var(--app-px)' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--panel)', borderRadius: 20, padding: 28, width: '100%', maxWidth: 480, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 'var(--safe-bottom)' }}>

        {/* Hidden fallback file input */}
        <input ref={fileInputRef} type="file" accept="image/*" capture="environment"
          style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) setImageFromFile(f); e.target.value = ''; }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>Agregar por foto</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: 'var(--textMuted)', padding: '0 4px' }}>×</button>
        </div>

        {/* Preview / placeholder */}
        <div
          onClick={() => { if (state !== 'processing') takePhoto(); }}
          style={{ width: '100%', height: 200, borderRadius: 12, overflow: 'hidden', background: 'var(--panelAlt)', border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: state === 'processing' ? 'default' : 'pointer', position: 'relative' }}>
          {preview ? (
            <img src={preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', height: '100%' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--textMuted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              <div style={{ fontSize: 14, color: 'var(--textMuted)' }}>Toca para abrir la cámara</div>
              <div style={{ fontSize: 12, color: 'var(--textMuted)' }}>Apunta al comprobante o boleta</div>
            </div>
          )}
          {state === 'processing' && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, border: '3px solid rgba(255,255,255,0.9)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>Analizando{progress > 0 ? ` ${progress}%` : '...'}</div>
            </div>
          )}
        </div>

        {state === 'processing' && progress > 0 && (
          <div style={{ height: 4, background: 'var(--panelAlt)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--primary)', borderRadius: 2, transition: 'width 0.3s ease' }} />
          </div>
        )}

        {state === 'done' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--textMuted)', letterSpacing: '0.06em', marginBottom: 8 }}>DATOS EXTRAÍDOS</div>
            {[
              { label: 'Monto',     value: parsed.amount != null ? `S/ ${parsed.amount.toFixed(2)}` : '— (ingrésalo manualmente)', ok: parsed.amount != null },
              { label: 'Categoría', value: parsed.category ?? '— (elige en el formulario)',                                        ok: !!parsed.category },
              { label: 'Método',    value: parsed.paymentMethod ? PAYMENT_LABELS[parsed.paymentMethod] ?? parsed.paymentMethod : '—', ok: !!parsed.paymentMethod },
            ].map(row => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--textMuted)', fontWeight: 600 }}>{row.label}</span>
                <span style={{ color: row.ok ? 'var(--text)' : 'var(--textMuted)', fontStyle: row.ok ? 'normal' : 'italic', maxWidth: '58%', textAlign: 'right' }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          {state === 'select' && !preview && (
            <button style={{ ...btn(true), flex: 'none', width: '100%' }} onClick={takePhoto}>📷 Abrir cámara</button>
          )}
          {state === 'select' && preview && (
            <>
              <button style={btn()} onClick={takePhoto}>Nueva foto</button>
              <button style={btn(true)} onClick={handleAnalyze}>Analizar</button>
            </>
          )}
          {state === 'done' && (
            <>
              <button style={btn()} onClick={reset}>Nueva foto</button>
              <button style={btn(true)} onClick={() => onConfirm(parsed)}>Usar datos</button>
            </>
          )}
          {state === 'error' && (
            <button style={{ ...btn(true), flex: 'none', width: '100%' }} onClick={reset}>Reintentar</button>
          )}
        </div>
      </div>
    </div>
  );
}
