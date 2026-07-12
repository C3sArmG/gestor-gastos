import { useState } from 'react';
import type { FormEvent } from 'react';
import type { CSSProperties } from 'react';

interface Props {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string, name: string) => Promise<void>;
}

export default function AuthScreen({ onLogin, onRegister }: Props) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        await onLogin(email, password);
      } else {
        if (!name.trim()) { setError('El nombre es requerido'); setLoading(false); return; }
        await onRegister(email, password, name.trim());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: CSSProperties = {
    width: '100%', padding: '12px 14px', borderRadius: 10,
    border: '1.5px solid var(--border)', background: 'var(--panelAlt)',
    color: 'var(--text)', fontSize: 15, outline: 'none',
    boxSizing: 'border-box',
  };
  const labelStyle: CSSProperties = {
    fontSize: 12, fontWeight: 700, color: 'var(--textMuted)',
    letterSpacing: '0.06em', marginBottom: 6, display: 'block',
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--auth-pad)', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif' }}>
      {/* Logo / Title */}
      <div style={{ textAlign: 'center', marginBottom: 'var(--auth-logo-mb)' }}>
        <div style={{ fontSize: 36, marginBottom: 8 }}>💸</div>
        <div style={{ fontSize: 'var(--auth-title-fs)', fontWeight: 800, color: 'var(--text)' }}>Gestor de Gastos</div>
        <div style={{ fontSize: 14, color: 'var(--textMuted)', marginTop: 4 }}>Control financiero personal</div>
      </div>

      {/* Card */}
      <div style={{ background: 'var(--panel)', borderRadius: 18, padding: 'var(--auth-card-pad)', width: '100%', maxWidth: 420, boxShadow: 'var(--shadow)' }}>
        {/* Tab switcher */}
        <div style={{ display: 'flex', background: 'var(--panelAlt)', borderRadius: 10, padding: 4, gap: 4, marginBottom: 28 }}>
          {(['login', 'register'] as const).map(t => (
            <button key={t} onClick={() => { setTab(t); setError(''); }}
              style={{ flex: 1, padding: '9px 0', border: 'none', borderRadius: 7, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                background: t === tab ? 'var(--primary)' : 'transparent',
                color: t === tab ? 'var(--panel)' : 'var(--textMuted)' }}>
              {t === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {tab === 'register' && (
            <div>
              <label style={labelStyle}>NOMBRE</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="Tu nombre" required style={inputStyle} />
            </div>
          )}
          <div>
            <label style={labelStyle}>EMAIL</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="tu@email.com" required autoComplete="email" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>CONTRASEÑA</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder={tab === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
              required minLength={6} autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              style={inputStyle} />
          </div>

          {error && (
            <div style={{ fontSize: 13, color: '#B5716B', background: '#B5716B18', borderRadius: 8, padding: '10px 14px' }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            style={{ padding: '13px', borderRadius: 10, border: 'none', background: 'var(--primary)', color: 'var(--panel)', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, marginTop: 4 }}>
            {loading ? 'Cargando...' : tab === 'login' ? 'Entrar' : 'Registrarse'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--textMuted)' }}>
          {tab === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
          <button onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); }}
            style={{ border: 'none', background: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
            {tab === 'login' ? 'Regístrate' : 'Inicia sesión'}
          </button>
        </p>
      </div>
    </div>
  );
}
