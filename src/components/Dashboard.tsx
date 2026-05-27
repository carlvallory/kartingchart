import React, { useState, useEffect } from 'react';
import { getRaces, getDrivers, getTracks, serializeRaceForSharing } from '../services/db';
import type { Race, Driver, Track } from '../types';
import { Trophy, Calendar, MapPin, Users, Compass, Search as SearchIcon, ArrowRight, Zap, Share2 } from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string, params?: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [races, setRaces] = useState<Race[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRace, setSelectedRace] = useState<Race | null>(null);
  const [shareSuccessId, setShareSuccessId] = useState<string | null>(null);

  const handleShareRace = (race: Race) => {
    const serialized = serializeRaceForSharing(race, drivers);
    const shareUrl = `${window.location.origin}${window.location.pathname}?share=${serialized}`;
    
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShareSuccessId(race.id);
      setTimeout(() => setShareSuccessId(null), 3000);
    }).catch(err => {
      console.error("Could not copy sharing URL", err);
      // Fallback
      prompt("Copia este enlace para compartir la carrera:", shareUrl);
    });
  };

  useEffect(() => {
    setRaces(getRaces().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setDrivers(getDrivers());
    setTracks(getTracks());
  }, []);

  const getTrackName = (trackId: string) => {
    const track = tracks.find(t => t.id === trackId);
    return track ? track.name : 'Pista Desconocida';
  };

  const getDriverName = (driverId: string | null) => {
    if (!driverId) return 'Sin asignar';
    const driver = drivers.find(d => d.id === driverId);
    return driver ? `${driver.name} ${driver.lastName}` : 'Desconocido';
  };

  // Stats calculation
  const totalRaces = races.length;
  const totalDrivers = drivers.length;
  const totalTracks = tracks.length;

  // Find best lap overall across all registered races
  let bestLapOverall = 999.9;
  let bestLapHolder = '';
  let bestLapTrack = '';

  races.forEach(race => {
    const trackName = getTrackName(race.trackId);
    race.results.forEach(res => {
      if (res.driverId && res.bestLap < bestLapOverall) {
        bestLapOverall = res.bestLap;
        bestLapTrack = trackName;
        const dr = drivers.find(d => d.id === res.driverId);
        bestLapHolder = dr ? `${dr.name} ${dr.lastName}` : '';
      }
    });
  });

  const filteredDrivers = searchQuery.trim() === ''
    ? []
    : drivers.filter(d => 
        `${d.name} ${d.lastName}`.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Hero Header */}
      <div className="card" style={{ 
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(59, 130, 246, 0.05) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        gap: '15px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-primary"><Zap size={14} /> Telemetría Online</span>
        </div>
        <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Registra y compara tus tiempos de <span style={{ color: 'var(--primary)' }} className="glow-text-primary">Karting</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '700px', fontSize: '1.05rem' }}>
          Escanea la impresión de tus tiempos al terminar la carrera, asocia los números de kart con tus amigos y compara el rendimiento histórico en cada pista de forma gratuita.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '10px' }}>
          <button className="btn btn-primary" onClick={() => onNavigate('scanner')}>
            Escanear Carrera (OCR)
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate('business')}>
            ¿Eres dueño de pista? Probar API
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px'
      }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Carreras Registradas</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{totalRaces}</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ padding: '12px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--secondary)', borderRadius: 'var(--radius-md)' }}>
            <Users size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pilotos Activos</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{totalDrivers}</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ padding: '12px', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent)', borderRadius: 'var(--radius-md)' }}>
            <Compass size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pistas Registradas</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{totalTracks}</div>
          </div>
        </div>

        {bestLapOverall < 999 ? (
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px', gridColumn: 'span 1' }}>
            <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: 'var(--radius-md)' }}>
              <Zap size={28} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Récord Absoluto</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{bestLapOverall.toFixed(2)}s</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Por {bestLapHolder} ({bestLapTrack})</div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Main Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* Left: Recent Races */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={20} /> Historial de Carreras Recientes
          </h3>
          
          {races.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              Aún no hay carreras registradas. ¡Escanea tu primer ticket para comenzar!
            </div>
          ) : (
            races.map(race => {
              const winnerResult = race.results.find(r => r.position === 1);
              const track = tracks.find(t => t.id === race.trackId);
              
              return (
                <div key={race.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{race.name}</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        <MapPin size={14} />
                        <span>{track?.name}</span>
                        <span>•</span>
                        <span>{race.date}</span>
                      </div>
                    </div>
                    <span className="badge badge-secondary">{race.results.length} Pilotos</span>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <span>Ganador: <strong style={{ color: 'var(--text-primary)' }}>{getDriverName(winnerResult?.driverId || null)}</strong></span>
                      <span>Mejor Vuelta: <strong style={{ color: 'var(--primary)' }} className="glow-text-primary">{winnerResult?.bestLap.toFixed(2)}s</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => setSelectedRace(selectedRace?.id === race.id ? null : race)}
                        style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                      >
                        {selectedRace?.id === race.id ? 'Ocultar Detalles' : 'Ver Tabla'}
                      </button>
                      
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => handleShareRace(race)}
                        style={{ padding: '6px 12px', fontSize: '0.85rem', color: shareSuccessId === race.id ? 'var(--primary)' : 'var(--text-secondary)' }}
                        title="Compartir enlace para sincronizar con amigos"
                      >
                        <Share2 size={14} />
                        <span>{shareSuccessId === race.id ? '¡Copiado!' : 'Compartir'}</span>
                      </button>
                    </div>

                    <button 
                      className="btn btn-primary" 
                      onClick={() => onNavigate('tracks', { trackId: race.trackId })}
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    >
                      Ver Pista <ArrowRight size={14} />
                    </button>
                  </div>

                  {/* Collapsible Race Details */}
                  {selectedRace?.id === race.id && (
                    <div className="table-container animate-fade-in" style={{ marginTop: '15px' }}>
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Pos</th>
                            <th>Kart</th>
                            <th>Piloto</th>
                            <th>Mejor Vuelta</th>
                            <th>Promedio</th>
                          </tr>
                        </thead>
                        <tbody>
                          {race.results.map((res, i) => {
                            const dr = drivers.find(d => d.id === res.driverId);
                            return (
                              <tr key={i} style={{ background: res.driverId === 'd1' ? 'rgba(59, 130, 246, 0.05)' : '' }}>
                                <td>
                                  <span className={`badge ${res.position === 1 ? 'badge-accent' : res.position <= 3 ? 'badge-primary' : 'badge-secondary'}`}>
                                    #{res.position}
                                  </span>
                                </td>
                                <td>Kart {res.kartNumber}</td>
                                <td>
                                  {res.driverId ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <div 
                                        className="avatar" 
                                        style={{ width: '24px', height: '24px', fontSize: '0.7rem', backgroundColor: dr?.avatarColor || '#ccc' }}
                                      >
                                        {dr?.name[0]}{dr?.lastName[0]}
                                      </div>
                                      <span 
                                        onClick={() => onNavigate('drivers', { driverId: res.driverId })}
                                        style={{ cursor: 'pointer', textDecoration: 'underline', color: 'var(--secondary)' }}
                                      >
                                        {dr?.name} {dr?.lastName}
                                      </span>
                                    </div>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Sin asignar</span>
                                  )}
                                </td>
                                <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{res.bestLap.toFixed(2)}s</td>
                                <td style={{ color: 'var(--text-secondary)' }}>{res.averageLap.toFixed(2)}s</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right: Driver search & leaderboard */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Driver Search Card */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <SearchIcon size={18} /> Buscar Piloto
            </h3>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                style={{ width: '100%', paddingLeft: '40px' }}
                placeholder="Nombre o apellido..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <SearchIcon 
                size={18} 
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} 
              />
            </div>

            {searchQuery.trim() !== '' && (
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '8px', 
                background: 'var(--bg-surface-elevated)', 
                padding: '10px', 
                borderRadius: 'var(--radius-md)',
                maxHeight: '200px',
                overflowY: 'auto'
              }}>
                {filteredDrivers.length === 0 ? (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '10px' }}>
                    No se encontraron pilotos.
                  </div>
                ) : (
                  filteredDrivers.map(dr => (
                    <div 
                      key={dr.id} 
                      onClick={() => onNavigate('drivers', { driverId: dr.id })}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '10px', 
                        padding: '8px', 
                        borderRadius: 'var(--radius-sm)', 
                        cursor: 'pointer',
                        transition: 'var(--transition-fast)'
                      }}
                      className="search-item"
                    >
                      <div className="avatar" style={{ width: '30px', height: '30px', backgroundColor: dr.avatarColor, fontSize: '0.85rem' }}>
                        {dr.name[0]}{dr.lastName[0]}
                      </div>
                      <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{dr.name} {dr.lastName}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quick List of Friends */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem' }}>Lista de Pilotos</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {drivers.map(dr => {
                // Count races for this driver
                const driverRacesCount = races.filter(r => r.results.some(res => res.driverId === dr.id)).length;
                return (
                  <div 
                    key={dr.id} 
                    onClick={() => onNavigate('drivers', { driverId: dr.id })}
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      padding: '10px', 
                      background: 'rgba(255,255,255,0.02)', 
                      borderRadius: 'var(--radius-md)', 
                      border: '1px solid var(--border-light)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="avatar" style={{ width: '32px', height: '32px', backgroundColor: dr.avatarColor, fontSize: '0.85rem' }}>
                        {dr.name[0]}{dr.lastName[0]}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{dr.name} {dr.lastName}</span>
                    </div>
                    <span className="badge badge-secondary" style={{ fontSize: '0.7rem' }}>{driverRacesCount} carreras</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
