import { useState, useEffect, useRef } from 'react';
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

function matchesCategory(transcript: string, catName: string): boolean {
  const t = norm(transcript);
  const c = norm(catName);
  const words = t.split(/\s+/).filter(Boolean);
  if (t.includes(c)) return true;
  if (words.includes(c)) return true;
  if (c.endsWith('s') && (t.includes(c.slice(0, -1)) || words.includes(c.slice(0, -1)))) return true;
  for (const w of words) {
    if (w.endsWith('s') && (c === w.slice(0, -1) || c.startsWith(w.slice(0, -1)))) return true;
  }
  if (words.some(w => w.length >= 4 && c.startsWith(w))) return true;
  if (c.length >= 4 && words.some(w => w.startsWith(c) || (c.startsWith(w) && w.length >= 4))) return true;
  return false;
}

const PAYMENT_KEYWORDS = [
  { keywords: ['tarjeta', 'credito', 'debito', 'visa', 'master', 'mastercard'], id: 'tarjeta' },
  { keywords: ['yape', 'plin'], id: 'yape' },
  { keywords: ['efectivo', 'cash', 'billete', 'contado', 'plata'], id: 'efectivo' },
];

// Spanish number words → value
const WORD_NUMS: Record<string, number> = {
  'cero':0,'un':1,'uno':1,'una':1,'dos':2,'tres':3,'cuatro':4,'cinco':5,'seis':6,
  'siete':7,'ocho':8,'nueve':9,'diez':10,'once':11,'doce':12,'trece':13,
  'catorce':14,'quince':15,'dieciseis':16,'diecisiete':17,'dieciocho':18,'diecinueve':19,
  'veinte':20,'veintiun':21,'veintiuno':21,'veintidos':22,'veintitres':23,
  'veinticuatro':24,'veinticinco':25,'veintiseis':26,'veintisiete':27,
  'veintiocho':28,'veintinueve':29,
  'treinta':30,'cuarenta':40,'cincuenta':50,'sesenta':60,
  'setenta':70,'ochenta':80,'noventa':90,
  'cien':100,'ciento':100,'doscientos':200,'trescientos':300,
  'cuatrocientos':400,'quinientos':500,'seiscientos':600,
  'setecientos':700,'ochocientos':800,'novecientos':900,'mil':1000,
};

function parseSpanishAmount(text: string): number | undefined {
  const t = norm(text);

  // 1. Digits first: "20 soles", "35.50", "20,50"
  const digitMatch = t.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:nuevos?\s+)?soles?|(\d+(?:[.,]\d{1,2})?)/);
  if (digitMatch) {
    const raw = (digitMatch[1] ?? digitMatch[2]).replace(',', '.');
    const v = parseFloat(raw);
    if (v > 0) return v;
  }

  // 2. Word-based: "veinte soles", "treinta y cinco soles con cincuenta centavos"
  const solesMatch = t.match(/(.+?)\s+(?:nuevos?\s+)?soles?/);
  const sourceStr = solesMatch ? solesMatch[1] : t;
  const words = sourceStr.split(/\s+/).filter(w => w !== 'y' && w !== 'con');

  let total = 0;
  let hasWord = false;
  for (const w of words) {
    if (w in WORD_NUMS) { total += WORD_NUMS[w]; hasWord = true; }
  }

  // Cents: "con cincuenta" → .50
  const centMatch = t.match(/con\s+(\w+)/);
  if (centMatch && centMatch[1] in WORD_NUMS) {
    total += WORD_NUMS[centMatch[1]] / 100;
  }

  return hasWord && total > 0 ? total : undefined;
}

function parseTranscript(text: string, categories: Category[]): Parsed {
  const amount = parseSpanishAmount(text);
  const sorted = [...categories].sort((a, b) => b.name.length - a.name.length);
  let category: string | undefined;
  for (const c of sorted) {
    if (matchesCategory(text, c.name)) { category = c.name; break; }
  }
  const tn = norm(text);
  let paymentMethod: string | undefined;
  for (const { keywords, id } of PAYMENT_KEYWORDS) {
    if (keywords.some(k => tn.includes(norm(k)))) { paymentMethod = id; break; }
  }
  return { amount, category, paymentMethod, note: text.trim() || undefined };
}

const PAYMENT_LABELS: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', yape: 'Yape' };

type SpeechRec = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type SpeechRecognitionEvent = {
  results: { [i: number]: { [j: number]: { transcript: string } }; length: number };
};
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  }
}

function getSpeechAPI(): (new () => SpeechRec) | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

export default function VoiceCapture({ categories, onConfirm, onClose }: Props) {
  const [state, setState] = useState<'idle' | 'requesting' | 'listening' | 'done' | 'error'>('idle');
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [parsed, setParsed] = useState<Parsed>({});
  const [dots, setDots] = useState('');
  const recRef = useRef<SpeechRec | null>(null);

  useEffect(() => {
    if (state !== 'listening') return;
    const iv = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400);
    return () => clearInterval(iv);
  }, [state]);

  useEffect(() => {
    return () => { recRef.current?.abort(); };
  }, []);

  const startRecognition = () => {
    const SpeechAPI = getSpeechAPI();
    if (!SpeechAPI) {
      setErrorMsg('Reconocimiento de voz no soportado en este dispositivo.');
      setState('error');
      return;
    }

    const rec = new SpeechAPI();
    rec.lang = 'es-PE';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setTranscript(text);
    };

    rec.onerror = (e) => {
      if (e.error === 'no-speech') {
        setState('done');
      } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setErrorMsg('Permiso de micrófono denegado. Actívalo en la configuración de tu navegador o del sistema.');
        setState('error');
      } else if (e.error === 'network') {
        setErrorMsg('Sin conexión. El reconocimiento de voz necesita internet activo. Verifica tu red e intenta de nuevo.');
        setState('error');
      } else if (e.error === 'audio-capture') {
        setErrorMsg('No se pudo acceder al micrófono. Verifica que no esté en uso por otra aplicación.');
        setState('error');
      } else {
        setErrorMsg(`Error al reconocer voz (${e.error}). Intenta recargar la página.`);
        setState('error');
      }
    };

    rec.onend = () => setState(prev => prev === 'listening' ? 'done' : prev);

    recRef.current = rec;
    rec.start();
    setState('listening');
  };

  const handleStart = async () => {
    setTranscript('');
    setParsed({});
    setErrorMsg('');
    setState('requesting');

    // iOS WKWebView: getUserMedia triggers the microphone permission dialog.
    // Without this, webkitSpeechRecognition silently fails on first run.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
    } catch {
      setErrorMsg('Permiso de micrófono denegado. Actívalo en la configuración de tu navegador o del sistema.');
      setState('error');
      return;
    }

    // Wait for OS to release the mic before SpeechRecognition claims it (needed on mobile)
    await new Promise(r => setTimeout(r, 200));
    startRecognition();
  };

  const handleStop = () => {
    recRef.current?.stop();
  };

  useEffect(() => {
    if (state === 'done' && transcript) {
      setParsed(parseTranscript(transcript, categories));
    }
  }, [state, transcript, categories]);

  const restart = () => {
    recRef.current?.abort();
    recRef.current = null;
    setTranscript('');
    setParsed({});
    setErrorMsg('');
    setState('idle');
  };

  const btnPrimary: React.CSSProperties = { padding: '10px 22px', borderRadius: 10, border: 'none', background: 'var(--primary)', color: 'var(--panel)', fontWeight: 600, fontSize: 15, cursor: 'pointer', flex: 1 };
  const btnSecondary: React.CSSProperties = { padding: '10px 22px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', fontWeight: 600, fontSize: 15, cursor: 'pointer', flex: 1 };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 100, padding: 'var(--app-px)' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--panel)', borderRadius: 20, padding: 28, width: '100%', maxWidth: 480, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 'var(--safe-bottom)' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>Agregar por voz</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: 'var(--textMuted)', padding: '0 4px' }}>×</button>
        </div>

        {state === 'idle' && (
          <>
            <div style={{ fontSize: 14, color: 'var(--textMuted)', textAlign: 'center', lineHeight: 1.6 }}>
              Di algo como:<br />
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>"Veinte soles, comida, efectivo"</span>
            </div>
            <button style={{ ...btnPrimary, flex: 'none' }} onClick={handleStart}>
              🎙️ Iniciar grabación
            </button>
          </>
        )}

        {state === 'requesting' && (
          <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--textMuted)', padding: '10px 0' }}>
            Solicitando permiso de micrófono...
          </div>
        )}

        {state === 'listening' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 16px' }}>
                <div style={{ position: 'absolute', inset: -10, borderRadius: '50%', border: '2px solid var(--primary)', opacity: 0.35, animation: 'pulseDot 1.2s ease-in-out infinite' }} />
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="var(--panel)">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="var(--panel)" strokeWidth="2" fill="none" strokeLinecap="round"/>
                    <line x1="12" y1="19" x2="12" y2="23" stroke="var(--panel)" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="8" y1="23" x2="16" y2="23" stroke="var(--panel)" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>
              <div style={{ fontSize: 14, color: 'var(--primary)', fontWeight: 600 }}>Escuchando{dots}</div>
            </div>

            {transcript ? (
              <div style={{ background: 'var(--panelAlt)', borderRadius: 10, padding: '12px 16px', fontSize: 15, color: 'var(--text)', fontStyle: 'italic' }}>
                "{transcript}"
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--textMuted)', textAlign: 'center' }}>Habla ahora...</div>
            )}

            <button style={{ ...btnSecondary, flex: 'none' }} onClick={handleStop}>⏹ Detener</button>
          </>
        )}

        {state === 'done' && (
          <>
            <div style={{ background: 'var(--panelAlt)', borderRadius: 10, padding: '10px 14px', fontSize: 14, color: 'var(--text)', fontStyle: 'italic' }}>
              "{transcript || 'Sin audio detectado'}"
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--textMuted)', letterSpacing: '0.06em', marginBottom: 8 }}>DATOS EXTRAÍDOS</div>
              {[
                { label: 'Monto',     value: parsed.amount != null ? `S/ ${parsed.amount.toFixed(2)}` : '— (no detectado)', ok: parsed.amount != null },
                { label: 'Categoría', value: parsed.category ?? '— (elige en el formulario)',                               ok: !!parsed.category },
                { label: 'Método',    value: parsed.paymentMethod ? PAYMENT_LABELS[parsed.paymentMethod] ?? parsed.paymentMethod : '— (queda Efectivo)', ok: !!parsed.paymentMethod },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--textMuted)', fontWeight: 600 }}>{row.label}</span>
                  <span style={{ color: row.ok ? 'var(--text)' : 'var(--textMuted)', fontStyle: row.ok ? 'normal' : 'italic' }}>{row.value}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button style={btnSecondary} onClick={restart}>Reintentar</button>
              <button
                style={{ ...btnPrimary, opacity: parsed.amount == null ? 0.6 : 1, cursor: parsed.amount == null ? 'not-allowed' : 'pointer' }}
                onClick={() => onConfirm(parsed)} disabled={parsed.amount == null}>
                Usar datos
              </button>
            </div>
          </>
        )}

        {state === 'error' && (
          <>
            <div style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6, textAlign: 'center' }}>⚠️ {errorMsg}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button style={btnSecondary} onClick={onClose}>Cerrar</button>
              <button style={btnPrimary} onClick={restart}>Reintentar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
