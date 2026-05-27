import { useState, useEffect, useRef } from 'react';
import { initializeDB, importSerializedRace, subscribeToCloud } from './services/db';
import { tryInitFirebase } from './services/firebase';
import { Dashboard } from './components/Dashboard';
import { Scanner } from './components/Scanner';
import { DriverProfile } from './components/DriverProfile';
import { TrackStats } from './components/TrackStats';
import { BusinessPortal } from './components/BusinessPortal';
import { CloudSettings } from './components/CloudSettings';
import { Flag, Gauge, LayoutDashboard, Compass, Cpu, Menu, X, Cloud, WifiOff } from 'lucide-react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [tabParams, setTabParams] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);
  // Bump this counter to force re-renders on real-time cloud updates
  const [syncTick, setSyncTick] = useState(0);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const startCloudSync = () => {
    // Cancel any previous subscription
    if (unsubscribeRef.current) unsubscribeRef.current();

    unsubscribeRef.current = subscribeToCloud(() => {
      // Each cloud update bumps syncTick, which causes Dashboard/TrackStats to re-read from localStorage
      setSyncTick(t => t + 1);
    });

    setCloudConnected(true);
  };

  const stopCloudSync = () => {
    if (unsubscribeRef.current) { unsubscribeRef.current(); unsubscribeRef.current = null; }
    setCloudConnected(false);
  };

  useEffect(() => {
    // 1. Seed local DB
    initializeDB();

    // 2. Try to restore a saved Firebase connection
    const restored = tryInitFirebase();
    if (restored) startCloudSync();

    // 3. Handle URL-based share import
    const urlParams = new URLSearchParams(window.location.search);
    const shareData = urlParams.get('share');
    if (shareData) {
      const imported = importSerializedRace(shareData);
      if (imported) {
        alert(`🏁 ¡Carrera "${imported.name}" importada con éxito!\nSe añadieron los tiempos y se actualizaron los récords de la pista.`);
        window.history.replaceState({}, document.title, window.location.pathname);
        setActiveTab('dashboard');
      } else {
        alert('❌ Error al importar la carrera compartida. El enlace podría ser inválido.');
      }
    }

    return () => { if (unsubscribeRef.current) unsubscribeRef.current(); };
  }, []);

  const navigateTo = (tab: string, params: any = null) => {
    setActiveTab(tab);
    setTabParams(params);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard key={syncTick} onNavigate={navigateTo} />;
      case 'scanner':
        return <Scanner onNavigate={navigateTo} />;
      case 'drivers':
        return tabParams?.driverId ? (
          <DriverProfile key={tabParams.driverId} driverId={tabParams.driverId} onBack={() => navigateTo('dashboard')} />
        ) : (
          <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
            <h3 style={{ marginBottom: '10px' }}>Selecciona un Piloto</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Utiliza el buscador del dashboard para acceder a un perfil de piloto.</p>
            <button className="btn btn-primary" onClick={() => navigateTo('dashboard')} style={{ marginTop: '15px' }}>
              Volver al Dashboard
            </button>
          </div>
        );
      case 'tracks':
        return <TrackStats key={syncTick} initialTrackId={tabParams?.trackId} />;
      case 'business':
        return <BusinessPortal onNavigate={navigateTo} />;
      case 'cloud':
        return (
          <CloudSettings
            onConnected={() => startCloudSync()}
            onDisconnected={() => stopCloudSync()}
          />
        );
      default:
        return <Dashboard onNavigate={navigateTo} />;
    }
  };

  const navItems = [
    { tab: 'dashboard', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
    { tab: 'scanner', icon: <Gauge size={16} />, label: 'Escanear Ticket' },
    { tab: 'tracks', icon: <Compass size={16} />, label: 'Pistas y Récords' },
    { tab: 'business', icon: <Cpu size={16} />, label: 'Integración B2B' },
    {
      tab: 'cloud',
      icon: cloudConnected
        ? <Cloud size={16} style={{ color: 'var(--primary)' }} />
        : <WifiOff size={16} />,
      label: cloudConnected ? 'Nube Activa' : 'Nube',
      highlight: cloudConnected,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      <header style={{
        background: 'var(--bg-surface)',
        borderBottom: '1px solid ' + 'var(--border-light)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        padding: '14px 0',
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>

          <div onClick={() => navigateTo('dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none' }}>
            <div style={{
              background: 'var(--primary)',
              color: '#ffffff', padding: '8px', borderRadius: 'var(--radius-sm)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Flag size={20} />
            </div>
            <div>
              <h1 style={{
                fontSize: '1.3rem', fontWeight: 700, letterSpacing: '-0.01em',
                fontFamily: 'var(--font-heading)',
                color: 'var(--text-primary)',
              }}>
                KartingChart
              </h1>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Telemetría & Tiempos
              </div>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="desktop-only" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {navItems.map(item => (
              <button
                key={item.tab}
                onClick={() => navigateTo(item.tab)}
                className={`btn ${activeTab === item.tab ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  padding: '8px 14px', fontSize: '0.82rem',
                  ...(item.highlight && activeTab !== item.tab ? {
                    color: 'var(--primary)',
                    background: 'rgba(95,122,80,0.10)',
                  } : {}),
                }}
              >
                {item.icon}
                <span>{item.label}</span>
                {/* Pulse dot when cloud is connected and tab not active */}
                {item.highlight && activeTab !== item.tab && (
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 4px var(--primary-glow)', animation: 'pulse 2s infinite' }} />
                )}
              </button>
            ))}
          </nav>

          {/* Mobile hamburger */}
          <button
            className="mobile-only"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-only animate-fade-in" style={{
          position: 'fixed', top: '73px', left: 0, right: 0, bottom: 0,
          background: 'var(--bg-base)', zIndex: 40, padding: '20px',
          display: 'flex', flexDirection: 'column', gap: '12px',
        }}>
          {navItems.map(item => (
            <button
              key={item.tab}
              onClick={() => navigateTo(item.tab)}
              className={`btn ${activeTab === item.tab ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                width: '100%', justifyContent: 'flex-start', padding: '12px',
                ...(item.highlight && activeTab !== item.tab ? { color: 'var(--primary)', borderColor: 'rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.07)' } : {}),
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <main style={{ flex: 1, padding: '40px 0' }}>
        <div className="container">
          {renderActiveTab()}
        </div>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-light)', padding: '24px 0', background: 'var(--bg-surface)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
          <div>&copy; 2026 KartingChart App. Diseñado para pilotos entusiastas.</div>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            {cloudConnected ? (
              <span style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem' }}>
                <Cloud size={13} /> Firebase activo
              </span>
            ) : (
              <span>Modo offline</span>
            )}
            <span>•</span>
            <span style={{ color: 'var(--primary)', cursor: 'pointer' }} onClick={() => navigateTo('business')}>Soporte API Pistas</span>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        .desktop-only { display: flex; }
        .mobile-only { display: none; }
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
          .mobile-only { display: flex !important; }
        }
      `}</style>
    </div>
  );
}

export default App;
