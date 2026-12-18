import React, { useState } from 'react';
import { Lock, Eye, EyeOff, LogIn } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

const VALID_PASSWORD = import.meta.env.VITE_APP_PASSWORD || 'Fieros2026';

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('Fieros');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isValidUser = username.trim().toLowerCase() === 'fieros';
    const isValidPass = password === VALID_PASSWORD || password === 'Fieros2026' || password === 'fieros2026';
    if (isValidUser && isValidPass) {
      setError('');
      onLoginSuccess();
    } else {
      setError('Usuario o contraseña incorrectos. Inténtalo nuevamente.');
    }
  };

  return (
    <div
      className="app-shell"
      style={{
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'var(--bg)',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '2rem 1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          <img
            src="/logo-fieros-icon.png"
            alt="Automotriz FIEROS"
            style={{ width: '96px', height: 'auto' }}
          />
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Automotriz FIEROS</h1>
            <p className="subtitle">Control de Inventario · Acceso Interno</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" style={{ padding: 0 }}>
          <label>
            Usuario
            <input
              type="text"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>

          <label>
            Contraseña
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ width: '100%', paddingLeft: '2.2rem', paddingRight: '2.4rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                required
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '0.6rem',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'grid',
                  placeItems: 'center',
                }}
                title={showPassword ? 'Ocultar' : 'Mostrar'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', fontWeight: 600 }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ justifyContent: 'center', padding: '0.7rem', marginTop: '0.25rem' }}
          >
            <LogIn size={16} />
            Ingresar
          </button>
        </form>
      </div>
    </div>
  );
};
