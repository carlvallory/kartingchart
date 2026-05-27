import React, { useState, useEffect } from 'react';
import { getDrivers, getTracks, addRace, addDriver, addTrack } from '../services/db';
import { performOCR, getSimulatedParsedResults } from '../services/ocr';
import type { Driver, Track, RaceResult } from '../types';
import { Upload, Plus, Check, Loader2, Play, AlertCircle, AlertTriangle } from 'lucide-react';

interface ScannerProps {
  onNavigate: (tab: string) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onNavigate }) => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  
  // Race Metadata
  const [raceName, setRaceName] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState('');
  const [raceDate, setRaceDate] = useState(new Date().toISOString().split('T')[0]);

  // OCR state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [parsedResults, setParsedResults] = useState<RaceResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals / Inline Adds
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverLastName, setNewDriverLastName] = useState('');

  const [showAddTrack, setShowAddTrack] = useState(false);
  const [newTrackName, setNewTrackName] = useState('');
  const [newTrackLocation, setNewTrackLocation] = useState('');
  const [newTrackLength, setNewTrackLength] = useState('');

  useEffect(() => {
    setDrivers(getDrivers());
    const fetchedTracks = getTracks();
    setTracks(fetchedTracks);
    if (fetchedTracks.length > 0) {
      setSelectedTrackId(fetchedTracks[0].id);
    }
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setErrorMsg(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRunOCR = async () => {
    if (!imageFile) return;
    setIsProcessing(true);
    setOcrProgress(0);
    setErrorMsg(null);

    try {
      const ocrResult = await performOCR(imageFile, (progress) => {
        setOcrProgress(progress);
      });
      
      if (ocrResult.results.length === 0) {
        setErrorMsg('El escaneo finalizó pero no se detectaron filas de cronometraje claras. Intenta con otra foto o usa los datos de prueba.');
      } else {
        setParsedResults(ocrResult.results);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Ocurrió un error al procesar el OCR local. Puedes reintentar o usar el simulador de prueba.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadDemo = () => {
    setErrorMsg(null);
    setParsedResults(getSimulatedParsedResults());
    setRaceName('Carrera de Prueba (Demo OCR)');
    if (tracks.length > 0) {
      setSelectedTrackId(tracks[0].id);
    }
  };

  const handleResultChange = (index: number, key: keyof RaceResult, value: any) => {
    const updated = [...parsedResults];
    updated[index] = {
      ...updated[index],
      [key]: value
    };
    setParsedResults(updated);
  };

  const handleAddDriverInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverName.trim() || !newDriverLastName.trim()) return;

    const newDr = addDriver(newDriverName.trim(), newDriverLastName.trim());
    setDrivers(getDrivers()); // reload list
    setNewDriverName('');
    setNewDriverLastName('');
    setShowAddDriver(false);
    
    // Automatically pre-fill the first unassigned result with this new driver
    const firstUnassignedIdx = parsedResults.findIndex(r => r.driverId === null);
    if (firstUnassignedIdx !== -1) {
      handleResultChange(firstUnassignedIdx, 'driverId', newDr.id);
    }
  };

  const handleAddTrackInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackName.trim() || !newTrackLocation.trim()) return;

    const length = parseFloat(newTrackLength) || 0;
    const newTr = addTrack(newTrackName.trim(), newTrackLocation.trim(), length);
    setTracks(getTracks());
    setSelectedTrackId(newTr.id);
    setNewTrackName('');
    setNewTrackLocation('');
    setNewTrackLength('');
    setShowAddTrack(false);
  };

  const handleSaveRace = () => {
    if (!raceName.trim()) {
      alert('Por favor, introduce un nombre para la carrera.');
      return;
    }
    if (!selectedTrackId) {
      alert('Por favor, selecciona una pista.');
      return;
    }

    addRace(raceName.trim(), selectedTrackId, raceDate, parsedResults);
    onNavigate('dashboard');
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Title */}
      <div>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Escanear Nueva Carrera</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Sube una foto de la pantalla o del ticket de tiempos para digitalizarla.</p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: parsedResults.length > 0 ? '1fr' : '1.5fr 1fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* Left: Input & OCR execution */}
        {parsedResults.length === 0 && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ fontSize: '1.2rem' }}>Selecciona tu Imagen</h3>
            
            {/* Upload Area */}
            <div style={{
              border: '2px dashed var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '40px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'rgba(255,255,255,0.01)',
              transition: 'var(--transition-smooth)',
              position: 'relative'
            }}
            onClick={() => document.getElementById('image-upload-input')?.click()}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-light)'}
            >
              <input
                id="image-upload-input"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageChange}
              />
              
              {imagePreview ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    style={{ maxHeight: '250px', maxWidth: '100%', borderRadius: 'var(--radius-sm)', objectFit: 'contain' }} 
                  />
                  <span style={{ fontSize: '0.9rem', color: 'var(--primary)', fontWeight: 600 }}>Foto seleccionada. Toca para cambiar.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                  <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-full)', color: 'var(--text-secondary)' }}>
                    <Upload size={32} />
                  </div>
                  <div>
                    <h4 style={{ fontWeight: 600 }}>Cargar foto del ticket o pantalla</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Soporta formatos PNG, JPG o captura directa en celular</p>
                  </div>
                </div>
              )}
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px', 
                background: 'rgba(239, 68, 68, 0.1)', 
                border: '1px solid rgba(239, 68, 68, 0.2)', 
                color: 'var(--danger)', 
                padding: '12px', 
                borderRadius: 'var(--radius-md)',
                fontSize: '0.9rem'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Run Buttons */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button 
                className="btn btn-primary" 
                onClick={handleRunOCR}
                disabled={!imageFile || isProcessing}
                style={{ flex: 1 }}
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={18} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                    <span>Procesando OCR Local ({ocrProgress}%)</span>
                  </>
                ) : (
                  <>
                    <Play size={18} />
                    <span>Iniciar Escaneo OCR</span>
                  </>
                )}
              </button>
              
              <button 
                className="btn btn-secondary" 
                onClick={handleLoadDemo}
                disabled={isProcessing}
              >
                Cargar Demo de Prueba
              </button>
            </div>
            
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>Nota: El procesamiento se ejecuta en el navegador (100% privado, no se envían imágenes a ningún servidor).</span>
            </div>
          </div>
        )}

        {/* Right Info: Why Demo is useful (only visible before scan) */}
        {parsedResults.length === 0 && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--primary)' }} className="glow-text-primary">¿No tienes un ticket a mano?</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Usa el botón **"Cargar Demo de Prueba"** para simular la detección OCR de forma instantánea. 
            </p>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Esto te cargará una tabla con tiempos reales, te permitirá asociar tus amigos a los autos y guardar la carrera en tu base de datos para ver el funcionamiento completo del sistema de manera inmediata.
            </p>
          </div>
        )}

        {/* OCR Result Table & Verification Wizard (only shown when results exist) */}
        {parsedResults.length > 0 && (
          <div className="card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.3rem' }}>Asistente de Registro de Carrera</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Verifica los datos del ticket y asocia el piloto que manejó cada auto.</p>
              </div>
              <button className="btn btn-secondary" onClick={() => setParsedResults([])} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                Volver a Escanear
              </button>
            </div>

            {/* Race details Form */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '15px', 
              background: 'rgba(255,255,255,0.02)', 
              padding: '15px', 
              borderRadius: 'var(--radius-md)', 
              border: '1px solid var(--border-light)' 
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nombre de la Carrera</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ej. Carrera con Amigos Viernes"
                  value={raceName}
                  onChange={e => setRaceName(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Pista / Local</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    className="form-select"
                    style={{ flex: 1 }}
                    value={selectedTrackId}
                    onChange={e => setSelectedTrackId(e.target.value)}
                  >
                    {tracks.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.location})</option>
                    ))}
                  </select>
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    style={{ padding: '10px' }}
                    onClick={() => setShowAddTrack(true)}
                    title="Agregar Nueva Pista"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Fecha de Carrera</label>
                <input
                  type="date"
                  className="form-input"
                  value={raceDate}
                  onChange={e => setRaceDate(e.target.value)}
                />
              </div>
            </div>

            {/* Inline Add Track Form */}
            {showAddTrack && (
              <form onSubmit={handleAddTrackInline} className="card" style={{ background: 'var(--bg-surface-elevated)', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <h4 style={{ fontSize: '1rem', color: 'var(--primary)' }}>Registrar Nueva Pista</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Nombre de la pista"
                      value={newTrackName}
                      onChange={e => setNewTrackName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Ubicación (Ej. San Lorenzo)"
                      value={newTrackLocation}
                      onChange={e => setNewTrackLocation(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      placeholder="Longitud en km (Ej. 0.85)"
                      value={newTrackLength}
                      onChange={e => setNewTrackLength(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddTrack(false)} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>Guardar Pista</button>
                </div>
              </form>
            )}

            {/* Table of Results */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ fontSize: '1.1rem' }}>Tabla Detectada</h4>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.85rem', color: 'var(--primary)' }}
                onClick={() => setShowAddDriver(true)}
              >
                <Plus size={14} /> Crear Nuevo Piloto
              </button>
            </div>

            {/* Inline Add Driver Form */}
            {showAddDriver && (
              <form onSubmit={handleAddDriverInline} className="card" style={{ background: 'var(--bg-surface-elevated)', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <h4 style={{ fontSize: '1rem', color: 'var(--primary)' }}>Crear Nuevo Piloto</h4>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Nombre"
                    value={newDriverName}
                    onChange={e => setNewDriverName(e.target.value)}
                    required
                    style={{ flex: 1 }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Apellido"
                    value={newDriverLastName}
                    onChange={e => setNewDriverLastName(e.target.value)}
                    required
                    style={{ flex: 1 }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddDriver(false)} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>Crear Piloto</button>
                </div>
              </form>
            )}

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Posición</th>
                    <th style={{ width: '100px' }}>Nº Auto/Kart</th>
                    <th>Piloto Asignado</th>
                    <th>Mejor Vuelta (s)</th>
                    <th>Promedio (s)</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedResults.map((res, index) => (
                    <tr key={index}>
                      <td>
                        <input
                          type="number"
                          className="form-input"
                          style={{ width: '60px', padding: '6px', textAlign: 'center' }}
                          value={res.position}
                          onChange={e => handleResultChange(index, 'position', parseInt(e.target.value, 10) || 0)}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          style={{ width: '80px', padding: '6px', textAlign: 'center', fontWeight: 'bold' }}
                          value={res.kartNumber}
                          onChange={e => handleResultChange(index, 'kartNumber', e.target.value)}
                        />
                      </td>
                      <td>
                        <select
                          className="form-select"
                          style={{ width: '100%', padding: '6px' }}
                          value={res.driverId || ''}
                          onChange={e => handleResultChange(index, 'driverId', e.target.value || null)}
                        >
                          <option value="">-- Sin asignar (Descartar del historial) --</option>
                          {drivers.map(d => (
                            <option key={d.id} value={d.id}>{d.name} {d.lastName}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="form-input"
                          style={{ width: '100px', padding: '6px', color: 'var(--primary)', fontWeight: 600 }}
                          value={res.bestLap}
                          onChange={e => handleResultChange(index, 'bestLap', parseFloat(e.target.value) || 0)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="form-input"
                          style={{ width: '100px', padding: '6px' }}
                          value={res.averageLap}
                          onChange={e => handleResultChange(index, 'averageLap', parseFloat(e.target.value) || 0)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Save Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button className="btn btn-secondary" onClick={() => setParsedResults([])}>
                Cancelar Registro
              </button>
              <button className="btn btn-primary" onClick={handleSaveRace}>
                <Check size={18} />
                Guardar Carrera y Tiempos
              </button>
            </div>
            
          </div>
        )}

      </div>
    </div>
  );
};
