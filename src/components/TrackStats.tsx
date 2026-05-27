import React, { useState, useEffect } from 'react';
import { getTracks, getRaces, getDrivers } from '../services/db';
import type { Track, Race, Driver } from '../types';
import { Trophy, Navigation, Compass, RefreshCw } from 'lucide-react';

interface TrackStatsProps {
  initialTrackId?: string;
}

export const TrackStats: React.FC<TrackStatsProps> = ({ initialTrackId }) => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState('');
  const [races, setRaces] = useState<Race[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  
  // H2H Comparison States
  const [driverAId, setDriverAId] = useState('');
  const [driverBId, setDriverBId] = useState('');

  useEffect(() => {
    const allTracks = getTracks();
    setTracks(allTracks);
    
    if (initialTrackId) {
      setSelectedTrackId(initialTrackId);
    } else if (allTracks.length > 0) {
      setSelectedTrackId(allTracks[0].id);
    }

    setRaces(getRaces());
    const allDrivers = getDrivers();
    setDrivers(allDrivers);
    if (allDrivers.length >= 2) {
      setDriverAId(allDrivers[0].id);
      setDriverBId(allDrivers[1].id);
    }
  }, [initialTrackId]);

  const selectedTrack = tracks.find(t => t.id === selectedTrackId);
  const trackRaces = races.filter(r => r.trackId === selectedTrackId);

  // Calculate track leaderboard: Best lap time per driver on this track
  const getLeaderboard = () => {
    if (!selectedTrackId) return [];

    const bestLapsMap: { [driverId: string]: { bestLap: number; averageLap: number; racesCount: number; lastDate: string } } = {};

    trackRaces.forEach(race => {
      race.results.forEach(res => {
        if (!res.driverId) return;
        
        const existing = bestLapsMap[res.driverId];
        if (!existing) {
          bestLapsMap[res.driverId] = {
            bestLap: res.bestLap,
            averageLap: res.averageLap,
            racesCount: 1,
            lastDate: race.date
          };
        } else {
          bestLapsMap[res.driverId] = {
            bestLap: Math.min(existing.bestLap, res.bestLap),
            averageLap: existing.averageLap + res.averageLap, // sum for now, divide later
            racesCount: existing.racesCount + 1,
            lastDate: new Date(race.date) > new Date(existing.lastDate) ? race.date : existing.lastDate
          };
        }
      });
    });

    // Convert map to array and compute averages
    const leaderboard = Object.keys(bestLapsMap).map(drvId => {
      const data = bestLapsMap[drvId];
      const driverObj = drivers.find(d => d.id === drvId);
      return {
        driverId: drvId,
        name: driverObj ? `${driverObj.name} ${driverObj.lastName}` : 'Piloto Desconocido',
        avatarColor: driverObj?.avatarColor || '#ccc',
        bestLap: data.bestLap,
        averageLap: data.averageLap / data.racesCount,
        racesCount: data.racesCount,
        lastDate: data.lastDate
      };
    });

    // Sort by bestLap ascending (lower is better)
    return leaderboard.sort((a, b) => a.bestLap - b.bestLap);
  };

  const leaderboard = getLeaderboard();

  // H2H stats calculation
  const getDriverStatsOnTrack = (driverId: string) => {
    const drRaces = trackRaces.filter(r => r.results.some(res => res.driverId === driverId));
    const results = drRaces.map(r => r.results.find(res => res.driverId === driverId)!);
    
    if (results.length === 0) return null;

    const bestLap = Math.min(...results.map(r => r.bestLap));
    const avgLap = results.reduce((sum, r) => sum + r.averageLap, 0) / results.length;
    const avgPos = results.reduce((sum, r) => sum + r.position, 0) / results.length;
    const totalRacesCount = results.length;

    return { bestLap, avgLap, avgPos, totalRacesCount };
  };

  const statsA = getDriverStatsOnTrack(driverAId);
  const statsB = getDriverStatsOnTrack(driverBId);
  const driverA = drivers.find(d => d.id === driverAId);
  const driverB = drivers.find(d => d.id === driverBId);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Selector and Main Info */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Estadísticas y Tiempos de Pistas</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Selecciona una pista para ver el récord histórico y comparar pilotos.</p>
          </div>
          <select 
            className="form-select"
            value={selectedTrackId}
            onChange={e => setSelectedTrackId(e.target.value)}
            style={{ minWidth: '240px' }}
          >
            {tracks.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        {selectedTrack && (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px', 
            borderTop: '1px solid var(--border-light)',
            paddingTop: '20px',
            marginTop: '5px' 
          }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Ubicación</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Navigation size={16} style={{ color: 'var(--secondary)' }} />
                {selectedTrack.location}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Longitud</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Compass size={16} style={{ color: 'var(--secondary)' }} />
                {selectedTrack.lengthKm > 0 ? `${selectedTrack.lengthKm} km` : 'No especificada'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Récord Absoluto</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '4px', color: 'var(--primary)' }} className="glow-text-primary">
                {selectedTrack.recordLapTime < 999 ? `${selectedTrack.recordLapTime.toFixed(2)}s` : '--'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Dueño del Récord</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '4px' }}>
                {selectedTrack.recordHolderName || 'Sin registrar'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grid Layout: Leaderboard vs H2H */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* Left: Track Leaderboard */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <h3 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Trophy size={20} style={{ color: 'var(--accent)' }} /> Tabla de Tiempos Históricos
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Los mejores tiempos de vuelta de cada piloto en esta pista.</p>

          {leaderboard.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
              Aún no hay tiempos registrados en esta pista.
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pos</th>
                    <th>Piloto</th>
                    <th>Mejor Vuelta</th>
                    <th>Promedio General</th>
                    <th>Races</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row, index) => (
                    <tr key={index}>
                      <td>
                        <span className={`badge ${index === 0 ? 'badge-accent' : index === 1 ? 'badge-primary' : 'badge-secondary'}`}>
                          #{index + 1}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="avatar" style={{ width: '24px', height: '24px', backgroundColor: row.avatarColor, fontSize: '0.75rem' }}>
                            {row.name.split(' ')[0][0]}{row.name.split(' ')[1]?.[0] || ''}
                          </div>
                          <span style={{ fontWeight: 600 }}>{row.name}</span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{row.bestLap.toFixed(2)}s</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{row.averageLap.toFixed(2)}s</td>
                      <td>{row.racesCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Head to Head Comparison */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <h3 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={20} style={{ color: 'var(--secondary)' }} /> Comparación Cara a Cara
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Elige dos pilotos para comparar su rendimiento en la pista seleccionada.</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Piloto A</label>
              <select 
                className="form-select"
                value={driverAId}
                onChange={e => setDriverAId(e.target.value)}
              >
                {drivers.map(d => (
                  <option key={d.id} value={d.id}>{d.name} {d.lastName}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Piloto B</label>
              <select 
                className="form-select"
                value={driverBId}
                onChange={e => setDriverBId(e.target.value)}
              >
                {drivers.map(d => (
                  <option key={d.id} value={d.id}>{d.name} {d.lastName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparison Cards Visualizer */}
          {(!statsA || !statsB) ? (
            <div style={{ border: '1px dashed var(--border-light)', borderRadius: 'var(--radius-md)', padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Ambos pilotos deben tener al menos una carrera registrada en esta pista para comparar.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '10px' }}>
              
              {/* Header Titles */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr', textAlign: 'center', fontSize: '0.9rem', fontWeight: 'bold' }}>
                <span style={{ color: driverA?.avatarColor }}>{driverA?.name}</span>
                <span style={{ color: 'var(--text-muted)' }}>vs</span>
                <span style={{ color: driverB?.avatarColor }}>{driverB?.name}</span>
              </div>

              {/* Best Lap row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>{statsA.bestLap.toFixed(2)}s</span>
                  <strong>Mejor Vuelta</strong>
                  <span>{statsB.bestLap.toFixed(2)}s</span>
                </div>
                {/* Horizontal Progress bar for visual comparison */}
                <div style={{ display: 'flex', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  {/* Smaller lap is better, so calculate share based on reciprocal or simply mapping ratios */}
                  <div style={{ 
                    width: `${(statsB.bestLap / (statsA.bestLap + statsB.bestLap)) * 100}%`, 
                    background: statsA.bestLap <= statsB.bestLap ? 'var(--primary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                  <div style={{ 
                    width: `${(statsA.bestLap / (statsA.bestLap + statsB.bestLap)) * 100}%`, 
                    background: statsB.bestLap < statsA.bestLap ? 'var(--primary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                </div>
              </div>

              {/* Avg Lap row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>{statsA.avgLap.toFixed(2)}s</span>
                  <strong>Promedio de Vuelta</strong>
                  <span>{statsB.avgLap.toFixed(2)}s</span>
                </div>
                <div style={{ display: 'flex', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${(statsB.avgLap / (statsA.avgLap + statsB.avgLap)) * 100}%`, 
                    background: statsA.avgLap <= statsB.avgLap ? 'var(--primary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                  <div style={{ 
                    width: `${(statsA.avgLap / (statsA.avgLap + statsB.avgLap)) * 100}%`, 
                    background: statsB.avgLap < statsA.avgLap ? 'var(--primary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                </div>
              </div>

              {/* Avg Position row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>#{statsA.avgPos.toFixed(1)}</span>
                  <strong>Posición Promedio</strong>
                  <span>#{statsB.avgPos.toFixed(1)}</span>
                </div>
                <div style={{ display: 'flex', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  {/* Lower position (e.g. 1) is better. Ratio calculated by invert position scale */}
                  <div style={{ 
                    width: `${(statsB.avgPos / (statsA.avgPos + statsB.avgPos)) * 100}%`, 
                    background: statsA.avgPos <= statsB.avgPos ? 'var(--secondary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                  <div style={{ 
                    width: `${(statsA.avgPos / (statsA.avgPos + statsB.avgPos)) * 100}%`, 
                    background: statsB.avgPos < statsA.avgPos ? 'var(--secondary)' : 'rgba(255,255,255,0.15)',
                    transition: 'var(--transition-smooth)'
                  }} />
                </div>
              </div>

              {/* Races Count row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>{statsA.totalRacesCount}</span>
                  <strong>Total de Carreras</strong>
                  <span>{statsB.totalRacesCount}</span>
                </div>
                <div style={{ display: 'flex', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${(statsA.totalRacesCount / (statsA.totalRacesCount + statsB.totalRacesCount)) * 100}%`, 
                    background: 'var(--accent)',
                    transition: 'var(--transition-smooth)'
                  }} />
                  <div style={{ 
                    width: `${(statsB.totalRacesCount / (statsA.totalRacesCount + statsB.totalRacesCount)) * 100}%`, 
                    background: 'var(--accent)',
                    opacity: 0.6,
                    transition: 'var(--transition-smooth)'
                  }} />
                </div>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
};
