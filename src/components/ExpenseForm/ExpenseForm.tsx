import { useState, useEffect, lazy, Suspense } from 'react';
import type { FormEvent } from 'react';
import type { Expense, Category } from '../../types';
import { SWATCH_PALETTE, PAYMENT_METHODS } from '../../utils/theme';

const VoiceCapture = lazy(() => import('./VoiceCapture'));
const PhotoCapture = lazy(() => import('./PhotoCapture'));

interface Props {
  categories: Category[];
  onSubmit: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
}

const todayStr = () => new Date().toISOString().split('T')[0];

export default function ExpenseForm({ categories, onSubmit }: Props) {
  const [amount, setAmount] = useState('');
  const [catName, setCatName] = useState('');
  const [paymentId, setPaymentId] = useState('efectivo');
  const [date, setDate] = useState(todayStr());
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [captureMode, setCaptureMode] = useState<'none' | 'voice' | 'photo'>('none');
  const [catOpen, setCatOpen] = useState(false);

  useEffect(() => {
    if (categories.length > 0 && !catName) setCatName(categories[0].name);
  }, [categories, catName]);

  useEffect(() => {
    if (!catOpen) return;
    const close = () => setCatOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [catOpen]);

  const addDisabled = !(parseFloat(amount) > 0) || submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    setSubmitting(true);
    try {
      await onSubmit({
        category: catName,
        description: note.trim() || 'Sin descripción',
        amount: Math.round(amt * 100) / 100,
        date,
        notes: note.trim() || undefined,
        paymentMethod: paymentId,
      });
      setAmount('');
      setNote('');
      setCatName(categories[0]?.name ?? '');
      setPaymentId('efectivo');
      setDate(todayStr());
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2200);
    } finally {
      setSubmitting(false);
    }
  };

  const applyCapture = (data: { amount?: number; category?: string; paymentMethod?: string; note?: string }) => {
    if (data.amount != null) setAmount(String(data.amount));
    if (data.category) setCatName(data.category);
    if (data.paymentMethod) setPaymentId(data.paymentMethod);
    if (data.note) setNote(data.note);
    setCaptureMode('none');
  };

  const inputBase: React.CSSProperties = {
    width: '100%', padding: '10px 12px', borderRadius: 8,
    border: '1px solid var(--border)', background: 'var(--panelAlt)',
    color: 'var(--text)', fontSize: 16,
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ maxWidth: 640, width: '100%' }}>
        <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6, textAlign: 'center', color: 'var(--text)' }}>Agregar gasto</div>
        <div style={{ fontSize: 14, color: 'var(--textMuted)', marginBottom: 20, textAlign: 'center' }}>Registra un nuevo movimiento en segundos</div>

        {/* Capture shortcuts */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
          <button type="button" onClick={() => setCaptureMode('voice')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, border: '1.5px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
              <line x1="12" y1="19" x2="12" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="8" y1="23" x2="16" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Por voz
          </button>
          <button type="button" onClick={() => setCaptureMode('photo')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, border: '1.5px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            Por foto
          </button>
        </div>

        <div style={{ background: 'var(--panel)', borderRadius: 16, padding: 'var(--form-pad)', boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 22, animation: 'fadeInUp 0.35s ease' }}>
          <form onSubmit={handleSubmit} style={{ display: 'contents' }}>

            {/* Amount */}
            <div>
              <div style={{ fontSize: 13, color: 'var(--textMuted)', marginBottom: 8, fontWeight: 600, textAlign: 'center' }}>MONTO</div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
                <div style={{ fontSize: 22, color: 'var(--textMuted)' }}>S/</div>
                <input
                  type="number" value={amount} onChange={e => setAmount(e.target.value)}
                  placeholder="0.00" min="0.01" step="0.01"
                  style={{ fontSize: 36, fontWeight: 700, border: 'none', borderBottom: '2px solid var(--border)', background: 'transparent', color: 'var(--text)', padding: '6px 0', width: '100%', maxWidth: 200, textAlign: 'center' }}
                />
              </div>
            </div>

            {/* Category dropdown */}
            <div>
              <div style={{ fontSize: 13, color: 'var(--textMuted)', marginBottom: 10, fontWeight: 600 }}>CATEGORÍA</div>
              <div style={{ position: 'relative' }} onMouseDown={e => e.stopPropagation()}>
                <button type="button" onClick={() => setCatOpen(p => !p)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 14px', borderRadius: 10,
                    border: `1.5px solid ${categories.find(c => c.name === catName)?.color ?? 'var(--border)'}`,
                    background: 'var(--panelAlt)', cursor: 'pointer', fontSize: 14,
                    color: 'var(--text)', justifyContent: 'space-between',
                  }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {categories.find(c => c.name === catName)?.emoji
                      ? <span style={{ fontSize: 16 }}>{categories.find(c => c.name === catName)!.emoji}</span>
                      : <div style={{ width: 10, height: 10, borderRadius: '50%', background: categories.find(c => c.name === catName)?.color ?? 'var(--border)', flexShrink: 0 }} />
                    }
                    <span style={{ fontWeight: 600 }}>{catName || 'Selecciona categoría'}</span>
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    style={{ transform: catOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                {catOpen && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 20,
                    background: 'var(--panel)', borderRadius: 10, boxShadow: 'var(--shadow)',
                    border: '1px solid var(--border)', maxHeight: 240, overflowY: 'auto',
                  }}>
                    {categories.map(c => (
                      <button key={c.name} type="button"
                        onClick={() => { setCatName(c.name); setCatOpen(false); }}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                          padding: '11px 14px', border: 'none', cursor: 'pointer', fontSize: 14,
                          background: c.name === catName ? 'var(--panelAlt)' : 'transparent',
                          color: 'var(--text)', textAlign: 'left',
                        }}>
                        {c.emoji
                          ? <span style={{ fontSize: 16 }}>{c.emoji}</span>
                          : <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
                        }
                        <span style={{ fontWeight: c.name === catName ? 700 : 400 }}>{c.name}</span>
                        {c.name === catName && <span style={{ marginLeft: 'auto', color: 'var(--primary)', fontSize: 12 }}>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Payment method */}
            <div>
              <div style={{ fontSize: 13, color: 'var(--textMuted)', marginBottom: 10, fontWeight: 600 }}>MÉTODO DE PAGO</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {PAYMENT_METHODS.map(p => {
                  const selected = p.id === paymentId;
                  return (
                    <button key={p.id} type="button" onClick={() => setPaymentId(p.id)}
                      style={{
                        padding: '10px 16px', borderRadius: 10,
                        border: '1.5px solid var(--border)',
                        background: selected ? 'var(--primary)' : 'var(--panelAlt)',
                        cursor: 'pointer', fontSize: 14, fontWeight: 600,
                        color: selected ? 'var(--panel)' : 'var(--text)',
                      }}>
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date + Note */}
            <div style={{ display: 'grid', gridTemplateColumns: 'var(--form-grid)', gap: 16, overflow: 'hidden' }}>
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: 13, color: 'var(--textMuted)', marginBottom: 8, fontWeight: 600 }}>FECHA</div>
                <div style={{ position: 'relative', ...inputBase, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <span style={{ color: 'var(--text)', fontSize: 14, pointerEvents: 'none', userSelect: 'none' }}>
                    {new Date(date + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', border: 'none', background: 'transparent' }} />
                </div>
              </div>
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: 13, color: 'var(--textMuted)', marginBottom: 8, fontWeight: 600 }}>NOTA (OPCIONAL)</div>
                <input type="text" value={note} onChange={e => setNote(e.target.value)}
                  placeholder="Ej. Supermercado" style={{ ...inputBase, minWidth: 0 }} />
              </div>
            </div>

            <button type="submit" disabled={addDisabled}
              style={{
                marginTop: 6, padding: 14, borderRadius: 10, border: 'none',
                background: addDisabled ? 'var(--primaryLight)' : 'var(--primary)',
                color: 'var(--panel)', fontSize: 15, fontWeight: 600, cursor: addDisabled ? 'not-allowed' : 'pointer',
                opacity: addDisabled ? 0.7 : 1,
              }}>
              {submitting ? 'Agregando...' : 'Agregar gasto'}
            </button>

            {justAdded && (
              <div style={{ fontSize: 14, color: 'var(--primary)', fontWeight: 600, textAlign: 'center' }}>
                ✓ Gasto agregado correctamente
              </div>
            )}
          </form>
        </div>

        {/* Color palette reference (for Categories settings) */}
        <div style={{ display: 'none' }}>
          {SWATCH_PALETTE.map(c => <span key={c} style={{ background: c }} />)}
        </div>
      </div>

      {/* Capture modals */}
      <Suspense fallback={null}>
        {captureMode === 'voice' && (
          <VoiceCapture
            categories={categories}
            onConfirm={applyCapture}
            onClose={() => setCaptureMode('none')}
          />
        )}
        {captureMode === 'photo' && (
          <PhotoCapture
            categories={categories}
            onConfirm={applyCapture}
            onClose={() => setCaptureMode('none')}
          />
        )}
      </Suspense>
    </div>
  );
}
