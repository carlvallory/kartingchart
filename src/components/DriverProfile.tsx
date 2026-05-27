import React, { useState, useEffect } from 'react';
import { getRaces, getTracks, getDrivers } from '../services/db';
import type { Race, Driver, Track, RaceResult } from '../types';
import { Clock, Medal, Zap, Navigation, ArrowLeft, TrendingDown, Trophy } from 'lucide-react';

interface DriverProfileProps {
  driverId: string;
  onBack: () => void;
}

export const DriverProfile: React.FC<DriverProfileProps> = ({ driverId, onBack }) => {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [driverRaces, setDriverRaces] = useState<{ race: Race; result: RaceResult }[]>([]);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; label: string; time: number; date: string } | null>(null);

  useEffect(() => {
    const allDrivers = getDrivers();
    const currentDriver = allDrivers.find(d => d.id === driverId) || null;
    setDriver(currentDriver);

    const allTracks = getTracks();
    setTracks(allTracks);

    const allRaces = getRaces();

    // Filter races where this driver participated, sort chronological
    const participantRaces = allRaces
      .filter(r => r.results.some(res => res.driverId === driverId))
      .map(r => ({
        race: r,
        result: r.results.find(res => res.driverId === driverId)!
      }))
      .sort((a, b) => new Date(a.race.date).getTime() - new Date(b.race.date).getTime());

    setDriverRaces(participantRaces);
  }, [driverId]);

  if (!driver) {
    return (
      <div className="card text-center" style={{ padding: '40px' }}>
        <p>No se pudo cargar el perfil del piloto.</p>
        <button className="btn btn-secondary" onClick={onBack} style={{ marginTop: '15px' }}>
          Volver
        </button>
      </div>
    );
  }

  // Calculate statistics
  const totalRaces = driverRaces.length;
  
  const bestLapOverall = totalRaces > 0
    ? Math.min(...driverRaces.map(dr => dr.result.bestLap))
    : 0;

  const avgPosition = totalRaces > 0
    ? (driverRaces.reduce((sum, dr) => sum + dr.result.position, 0) / totalRaces).toFixed(1)
    : '0';

  const podiums = driverRaces.filter(dr => dr.result.position <= 3).length;
  const victories = driverRaces.filter(dr => dr.result.position === 1).length;

  const getTrackName = (trackId: string) => {
    return tracks.find(t => t.id === trackId)?.name || 'Pista Desconocida';
  };

  // Prepare custom SVG telemetry chart data
  // Only display if we have at least 2 races to draw a line
  const chartHeight = 200;
  const chartWidth = 550;
  const paddingX = 40;
  const paddingY = 30;

  const getChartCoordinates = () => {
    if (totalRaces < 2) return { points: [], minTime: 0, maxTime: 0 };
    
    // We plot the bestLap of the driver chronologically
    const times = driverRaces.map(dr => dr.result.bestLap);
    const minTime = Math.min(...times) - 0.5;
    const maxTime = Math.max(...times) + 0.5;
    const timeRange = maxTime - minTime;

    const points = driverRaces.map((dr, index) => {
      // spread X coordinates evenly
      const x = paddingX + (index / (totalRaces - 1)) * (chartWidth - paddingX * 2);
      // invert Y coordinate (lower time is better, so it should be higher on screen)
      const y = chartHeight - paddingY - ((dr.result.bestLap - minTime) / timeRange) * (chartHeight - paddingY * 2);
      return { x, y, time: dr.result.bestLap, label: dr.race.name, date: dr.race.date };
    });

    return { points, minTime, maxTime };
  };

  const { points, minTime, maxTime } = getChartCoordinates();

  // Create path command for SVG line
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header Profile Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <button className="btn btn-secondary" onClick={onBack} style={{ padding: '8px 12px' }}>
          <ArrowLeft size={16} /> Volver
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="avatar" style={{ width: '48px', height: '48px', backgroundColor: driver.avatarColor, fontSize: '1.2rem' }}>
            {driver.name[0]}{driver.lastName[0]}
          </div>
          <div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>{driver.name} {driver.lastName}</h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Historial y estadísticas de piloto</div>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '20px'
      }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Carreras Totales</span>
            <Trophy size={18} style={{ color: 'var(--secondary)' }} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{totalRaces}</div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Mejor Vuelta Histórica</span>
            <Clock size={18} style={{ color: 'var(--primary)' }} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary)' }} className="glow-text-primary">
            {bestLapOverall > 0 ? `${bestLapOverall.toFixed(2)}s` : '--'}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Puesto Promedio</span>
            <Medal size={18} style={{ color: 'var(--accent)' }} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>#{avgPosition}</div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Podios / Victorias</span>
            <Zap size={18} style={{ color: 'var(--danger)' }} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>
            {podiums} <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 500 }}>/ {victories} W</span>
          </div>
        </div>
      </div>

      {/* Analytics: Chart and PBs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.5fr 1fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* Left: Custom SVG Chart */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px', overflow: 'hidden' }}>
          <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingDown size={18} style={{ color: 'var(--primary)' }} /> Evolución de Rendimiento (Vuelta Rápida)
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Gráfico cronológico de mejor tiempo de vuelta. Valores inferiores indican mayor velocidad.</p>
          
          {totalRaces < 2 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: `${chartHeight}px`, border: '1px dashed var(--border-light)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Se necesitan al menos 2 carreras registradas para generar el gráfico de evolución.
            </div>
          ) : (
            <div style={{ position: 'relative', width: '100%' }}>
              <svg 
                viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
                style={{ width: '100%', height: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-sm)' }}
              >
                {/* Definitions for Glow Gradients */}
                <defs>
                  <linearGradient id="glowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
                  const val = minTime + r * (maxTime - minTime);
                  const y = chartHeight - paddingY - r * (chartHeight - paddingY * 2);
                  return (
                    <g key={i}>
                      <line 
                        x1={paddingX} 
                        y1={y} 
                        x2={chartWidth - paddingX} 
                        y2={y} 
                        stroke="var(--border-light)" 
                        strokeWidth="1" 
                        strokeDasharray="4,4" 
                      />
                      <text 
                        x={paddingX - 10} 
                        y={y + 4} 
                        fill="var(--text-muted)" 
                        fontSize="10" 
                        textAnchor="end"
                      >
                        {val.toFixed(1)}s
                      </text>
                    </g>
                  );
                })}

                {/* Vertical marker lines for points */}
                {points.map((p, i) => (
                  <line 
                    key={i} 
                    x1={p.x} 
                    y1={paddingY} 
                    x2={p.x} 
                    y2={chartHeight - paddingY} 
                    stroke="rgba(255,255,255,0.02)" 
                    strokeWidth="1" 
                  />
                ))}

                {/* Shading Area under the line */}
                {points.length > 0 && (
                  <path
                    d={`${linePath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`}
                    fill="url(#glowGrad)"
                  />
                )}

                {/* Glowing Main Line */}
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ filter: 'drop-shadow(0px 2px 5px var(--primary-glow))' }}
                />

                {/* Circles for points */}
                {points.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredPoint?.time === p.time ? '7' : '4'}
                    fill="var(--bg-surface-elevated)"
                    stroke="var(--primary)"
                    strokeWidth={hoveredPoint?.time === p.time ? '3' : '2'}
                    style={{ cursor: 'pointer', transition: 'var(--transition-fast)' }}
                    onMouseEnter={() => setHoveredPoint(p)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                ))}
              </svg>

              {/* Chart Tooltip Overlay */}
              {hoveredPoint && (
                <div style={{
                  position: 'absolute',
                  left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                  top: `${(hoveredPoint.y / chartHeight) * 100 - 30}%`,
                  transform: 'translate(-50%, -100%)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--primary)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '6px 12px',
                  boxShadow: 'var(--shadow-md)',
                  zIndex: 10,
                  pointerEvents: 'none',
                  fontSize: '0.8rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  whiteSpace: 'nowrap'
                }} className="animate-fade-in">
                  <span style={{ fontWeight: 'bold' }}>{hoveredPoint.label}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{hoveredPoint.date}</span>
                  <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{hoveredPoint.time.toFixed(2)}s</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Personal Bests by Track */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <h3 style={{ fontSize: '1.2rem' }}>Mejores Tiempos por Pista</h3>
          
          {totalRaces === 0 ? (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
              Sin datos de pistas.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {tracks.map(track => {
                // Find driver's best lap on this specific track
                const trackRaces = driverRaces.filter(dr => dr.race.trackId === track.id);
                if (trackRaces.length === 0) return null;
                
                const bestTrackLap = Math.min(...trackRaces.map(tr => tr.result.bestLap));
                const averageTrackLap = (trackRaces.reduce((sum, tr) => sum + tr.result.averageLap, 0) / trackRaces.length).toFixed(2);
                
                return (
                  <div key={track.id} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Navigation size={14} style={{ color: 'var(--secondary)' }} /> {track.name}
                    </h4>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '0.85rem' }}>
                      <div>
                        <div style={{ color: 'var(--text-secondary)' }}>Récord Personal:</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>{bestTrackLap.toFixed(2)}s</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ color: 'var(--text-secondary)' }}>Promedio General:</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700 }}>{averageTrackLap}s</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Race History Table */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <h3 style={{ fontSize: '1.3rem' }}>Historial Completo de Carreras</h3>
        
        {totalRaces === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
            Este piloto aún no ha participado en ninguna carrera.
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Pista / Local</th>
                  <th>Nombre de Carrera</th>
                  <th>Auto / Kart</th>
                  <th>Posición</th>
                  <th>Mejor Vuelta</th>
                  <th>Promedio</th>
                </tr>
              </thead>
              <tbody>
                {driverRaces.map((dr, index) => (
                  <tr key={index}>
                    <td>{dr.race.date}</td>
                    <td>{getTrackName(dr.race.trackId)}</td>
                    <td style={{ fontWeight: 600 }}>{dr.race.name}</td>
                    <td><span className="badge badge-secondary">Kart {dr.result.kartNumber}</span></td>
                    <td>
                      <span className={`badge ${dr.result.position === 1 ? 'badge-accent' : dr.result.position <= 3 ? 'badge-primary' : 'badge-secondary'}`}>
                        #{dr.result.position}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{dr.result.bestLap.toFixed(2)}s</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{dr.result.averageLap.toFixed(2)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
