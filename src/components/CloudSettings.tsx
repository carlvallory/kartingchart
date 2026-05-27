import React, { useState } from 'react';
import type { FirebaseConfig } from '../services/firebase';
import {
  saveAndConnectFirebase,
  disconnectFirebase,
  isFirebaseConnected,
  FIREBASE_CONFIG_KEY,
} from '../services/firebase';
import { migrateLocalToCloud, fetchCloudDataOnce } from '../services/db';
import {
  Cloud,
  CloudOff,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Copy,
  Trash2,
} from 'lucide-react';

interface CloudSettingsProps {
  onConnected: () => void;
  onDisconnected: () => void;
}

type ConnectionStatus = 'idle' | 'connecting' | 'success' | 'error';

const PLACEHOLDER_CONFIG = `{
  "apiKey": "AIzaSy...",
  "authDomain": "mi-proyecto.firebaseapp.com",
  "projectId": "mi-proyecto",
  "storageBucket": "mi-proyecto.appspot.com",
  "messagingSenderId": "123456789012",
  "appId": "1:123456789012:web:abc123def456"
}`;

const FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;

export const CloudSettings: React.FC<CloudSettingsProps> = ({ onConnected, onDisconnected }) => {
  const [configText, setConfigText] = useState(() => {
    const saved = localStorage.getItem(FIREBASE_CONFIG_KEY);
    return saved || '';
  });
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [rulesCopied, setRulesCopied] = useState(false);
  const [migrateOption, setMigrateOption] = useState<'upload' | 'download' | 'none'>('upload');

  const currentlyConnected = isFirebaseConnected();

  const handleConnect = async () => {
    setStatus('connecting');
    setErrorMsg('');

    try {
      const config: FirebaseConfig = JSON.parse(configText);
      if (!config.projectId || !config.apiKey) throw new Error('Faltan campos obligatorios (apiKey, projectId).');

      const ok = await saveAndConnectFirebase(config);
      if (!ok) throw new Error('No se pudo inicializar Firebase con estas credenciales.');

      // Handle data migration strategy
      if (migrateOption === 'upload') {
        await migrateLocalToCloud();
      } else if (migrateOption === 'download') {
        await fetchCloudDataOnce();
      }

      setStatus('success');
      onConnected();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Error desconocido. Revisa el JSON de configuración.');
      setStatus('error');
    }
  };

  const handleDisconnect = () => {
    disconnectFirebase();
    setStatus('idle');
    setConfigText('');
    onDisconnected();
  };

  const copyRules = () => {
    navigator.clipboard.writeText(FIRESTORE_RULES).then(() => {
      setRulesCopied(true);
      setTimeout(() => setRulesCopied(false), 2500);
    });
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '800px', margin: '0 auto' }}>

      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{
            padding: '10px',
            background: currentlyConnected ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)',
            color: currentlyConnected ? 'var(--primary)' : 'var(--text-muted)',
            borderRadius: 'var(--radius-md)',
          }}>
            {currentlyConnected ? <Cloud size={26} /> : <CloudOff size={26} />}
          </div>
          <div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Sincronización en la Nube</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Conecta tu grupo a una base de datos Firebase Firestore para sincronizar resultados en tiempo real entre todos los dispositivos.
            </p>
          </div>
        </div>

        {/* Connection Status Badge */}
        <div style={{ marginTop: '10px' }}>
          {currentlyConnected ? (
            <span className="badge badge-primary" style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
              <Wifi size={13} /> Conectado a Firebase Firestore
            </span>
          ) : (
            <span className="badge" style={{ background: 'rgba(100,116,139,0.15)', color: 'var(--text-muted)', border: '1px solid rgba(100,116,139,0.2)', display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
              <WifiOff size={13} /> Modo Offline (localStorage)
            </span>
          )}
        </div>
      </div>

      {/* Step-by-step guide */}
      {!currentlyConnected && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            Cómo configurar Firebase gratis (5 minutos)
          </h3>

          {[
            {
              step: '1',
              title: 'Crea un proyecto en Firebase',
              body: 'Abre la consola de Google Firebase, presiona "Agregar proyecto", ingresa un nombre (ej. "kartingchart") y sigue los pasos.',
              link: 'https://console.firebase.google.com',
              linkLabel: 'Abrir Consola de Firebase →',
            },
            {
              step: '2',
              title: 'Activa Firestore Database',
              body: 'Dentro del proyecto, ve a "Firestore Database" → "Crear base de datos". Elige modo de Producción o Prueba (para empezar usa Prueba, o aplica las reglas de abajo).',
            },
            {
              step: '3',
              title: 'Registra una aplicación Web',
              body: 'En la página de inicio del proyecto, haz clic en el ícono </> (Web). Dale un nombre (ej. "kartingchart-web") y copia el objeto "firebaseConfig" que aparece.',
            },
            {
              step: '4',
              title: 'Pega la configuración aquí abajo',
              body: 'Copia el JSON de configuración completo en el campo de abajo y presiona "Conectar y Sincronizar".',
            },
          ].map(item => (
            <div key={item.step} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
              <div style={{
                minWidth: '32px', height: '32px',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                borderRadius: 'var(--radius-full)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, fontSize: '0.85rem', color: '#fff', flexShrink: 0,
              }}>
                {item.step}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, marginBottom: '4px' }}>{item.title}</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.body}</div>
                {item.link && (
                  <a href={item.link} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--secondary)', fontSize: '0.85rem', marginTop: '6px', textDecoration: 'none', fontWeight: 600 }}>
                    {item.linkLabel} <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          ))}

          {/* Firestore Security Rules collapsible */}
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
            <button
              onClick={() => setShowRules(!showRules)}
              className="btn btn-secondary"
              style={{ padding: '6px 14px', fontSize: '0.85rem', width: '100%', justifyContent: 'space-between' }}
            >
              <span>Reglas de Seguridad de Firestore recomendadas</span>
              {showRules ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showRules && (
              <div className="animate-fade-in" style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Copia estas reglas en la sección <strong>Firestore → Reglas</strong> de tu proyecto para que cualquier usuario de tu grupo pueda leer y escribir sin autenticación (ideal para uso entre amigos):
                </p>
                <div style={{ position: 'relative' }}>
                  <pre style={{
                    background: '#070a13', border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)', padding: '14px',
                    fontSize: '0.8rem', color: '#a7f3d0', overflowX: 'auto', lineHeight: 1.6,
                  }}>
                    {FIRESTORE_RULES}
                  </pre>
                  <button
                    onClick={copyRules}
                    className="btn btn-secondary"
                    style={{ position: 'absolute', top: '8px', right: '8px', padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    {rulesCopied ? <><CheckCircle2 size={12} /> Copiado</> : <><Copy size={12} /> Copiar</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Configuration form */}
      {!currentlyConnected && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Pegar configuración de Firebase</h3>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Objeto <code style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>firebaseConfig</code> (JSON)</label>
            <textarea
              className="form-input"
              style={{
                fontFamily: 'monospace', fontSize: '0.85rem',
                minHeight: '180px', background: '#090d16',
                color: '#a7f3d0', lineHeight: 1.6, resize: 'vertical',
              }}
              placeholder={PLACEHOLDER_CONFIG}
              value={configText}
              onChange={e => setConfigText(e.target.value)}
            />
          </div>

          {/* Migration options */}
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '10px' }}>
              Al conectar, ¿qué quieres hacer con los datos?
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {([
                { value: 'upload', label: '⬆️  Subir mis datos locales a la nube (recomendado al conectar por primera vez)', },
                { value: 'download', label: '⬇️  Descargar datos de la nube (si ya hay datos en Firebase y quiero obtenerlos)', },
                { value: 'none', label: '⏭️  No hacer nada, solo conectar', },
              ] as const).map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.88rem', padding: '10px 12px', borderRadius: 'var(--radius-md)', background: migrateOption === opt.value ? 'rgba(16,185,129,0.07)' : 'rgba(255,255,255,0.02)', border: `1px solid ${migrateOption === opt.value ? 'rgba(16,185,129,0.3)' : 'var(--border-light)'}`, transition: 'var(--transition-fast)' }}>
                  <input
                    type="radio"
                    name="migrate"
                    value={opt.value}
                    checked={migrateOption === opt.value}
                    onChange={() => setMigrateOption(opt.value)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Status Messages */}
          {status === 'error' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: 'var(--danger)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '0.88rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {status === 'success' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: 'var(--primary)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '0.88rem' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>¡Conexión exitosa! Todos tus dispositivos ahora están sincronizados en tiempo real.</span>
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={handleConnect}
            disabled={status === 'connecting' || !configText.trim()}
            style={{ alignSelf: 'flex-start' }}
          >
            {status === 'connecting' ? (
              <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Conectando...</>
            ) : (
              <><Cloud size={16} /> Conectar y Sincronizar</>
            )}
          </button>
        </div>
      )}

      {/* Connected state management */}
      {currentlyConnected && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <CheckCircle2 size={24} style={{ color: 'var(--primary)' }} />
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary)' }}>Sincronización activa en tiempo real</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                Las carreras, pilotos y récords se actualizan automáticamente en todos los dispositivos conectados al mismo proyecto de Firebase.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(0,0,0,0.2)', padding: '14px', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 6px var(--primary-glow)', animation: 'pulse 2s infinite' }} />
              <span>Escuchando cambios en <strong style={{ color: 'var(--text-primary)' }}>drivers</strong>, <strong style={{ color: 'var(--text-primary)' }}>tracks</strong>, <strong style={{ color: 'var(--text-primary)' }}>races</strong></span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Proyecto: <code style={{ background: 'rgba(255,255,255,0.05)', padding: '1px 5px', borderRadius: '3px' }}>
                {JSON.parse(localStorage.getItem(FIREBASE_CONFIG_KEY) || '{}').projectId || '—'}
              </code>
            </div>
          </div>

          <button
            onClick={handleDisconnect}
            className="btn btn-secondary"
            style={{ alignSelf: 'flex-start', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.3)' }}
          >
            <Trash2 size={15} /> Desconectar y volver a modo local
          </button>
        </div>
      )}

      {/* Pulse animation inline style */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};
