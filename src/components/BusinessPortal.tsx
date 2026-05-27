import React, { useState } from 'react';
import { addRace, addDriver, getDrivers } from '../services/db';
import { Play, CheckCircle2, ShieldAlert, Cpu, Share2, Award, Zap, Code, ArrowRight } from 'lucide-react';

interface BusinessPortalProps {
  onNavigate: (tab: string) => void;
}

export const BusinessPortal: React.FC<BusinessPortalProps> = ({ onNavigate }) => {
  const [activeSubTab, setActiveSubTab] = useState<'benefits' | 'api'>('benefits');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResponse, setSimulationResponse] = useState<string | null>(null);
  const [newRaceId, setNewRaceId] = useState<string | null>(null);

  const mockPayload = {
    trackId: "t2",
    raceName: "Copa de Campeones Nocturna",
    date: new Date().toISOString().split('T')[0],
    results: [
      { position: 1, kartNumber: "12", driverName: "Sofía Pérez", bestLap: 21.02, averageLap: 21.90 },
      { position: 2, kartNumber: "5", driverName: "Carlos Vallory", bestLap: 21.35, averageLap: 22.40 },
      { position: 3, kartNumber: "11", driverName: "Esteban González", bestLap: 21.95, averageLap: 23.10 },
      { position: 4, kartNumber: "9", driverName: "Diego Benítez", bestLap: 22.10, averageLap: 23.50 }
    ]
  };

  const [payloadText, setPayloadText] = useState(JSON.stringify(mockPayload, null, 2));

  const handleSimulateRequest = () => {
    setIsSimulating(true);
    setSimulationResponse(null);
    setNewRaceId(null);

    // Simulate network delay
    setTimeout(() => {
      try {
        const parsed = JSON.parse(payloadText);
        
        if (!parsed.trackId || !parsed.raceName || !Array.isArray(parsed.results)) {
          throw new Error("Formato inválido: se requieren campos trackId, raceName y results");
        }

        // Process integration
        const currentDrivers = getDrivers();
        const finalResults = parsed.results.map((res: any) => {
          // Find or create driver by name
          const nameParts = res.driverName.split(' ');
          const name = nameParts[0] || 'Piloto';
          const lastName = nameParts.slice(1).join(' ') || 'Nuevo';
          
          let driverObj = currentDrivers.find(
            d => d.name.toLowerCase() === name.toLowerCase() && d.lastName.toLowerCase() === lastName.toLowerCase()
          );

          if (!driverObj) {
            // Driver does not exist, auto-create it (simulating API register desk)
            driverObj = addDriver(name, lastName);
          }

          return {
            position: res.position,
            kartNumber: res.kartNumber,
            driverId: driverObj.id,
            bestLap: res.bestLap,
            averageLap: res.averageLap
          };
        });

        // Add the race to DB
        const createdRace = addRace(parsed.raceName, parsed.trackId, parsed.date || new Date().toISOString().split('T')[0], finalResults);

        setNewRaceId(createdRace.id);
        setSimulationResponse(JSON.stringify({
          status: "success",
          message: "Carrera integrada exitosamente.",
          data: {
            raceId: createdRace.id,
            driversProcessed: parsed.results.length,
            autoCreatedDrivers: parsed.results.length - parsed.results.filter((r: any) => {
              const nameParts = r.driverName.split(' ');
              return currentDrivers.some(
                d => d.name.toLowerCase() === nameParts[0]?.toLowerCase() && 
                     d.lastName.toLowerCase() === nameParts.slice(1).join(' ')?.toLowerCase()
              );
            }).length
          }
        }, null, 2));
      } catch (err: any) {
        setSimulationResponse(JSON.stringify({
          status: "error",
          message: err.message || "Fallo al parsear JSON"
        }, null, 2));
      } finally {
        setIsSimulating(false);
      }
    }, 1200);
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Title */}
      <div>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Integración Automática para Locales</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Propuesta tecnológica y simulador de conexión con software de cronometraje local.</p>
      </div>

      {/* Internal Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-light)' }}>
        <button 
          onClick={() => setActiveSubTab('benefits')}
          className={`tab-btn ${activeSubTab === 'benefits' ? 'active' : ''}`}
        >
          Presentación y Propuesta
        </button>
        <button 
          onClick={() => setActiveSubTab('api')}
          className={`tab-btn ${activeSubTab === 'api' ? 'active' : ''}`}
        >
          Simulador de Webhook API (Prueba de Concepto)
        </button>
      </div>

      {/* Tab 1: Proposal and Benefits */}
      {activeSubTab === 'benefits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Pitch intro */}
          <div className="card" style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ padding: '16px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)', borderRadius: 'var(--radius-full)' }}>
              <Cpu size={32} />
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>¿Cómo funciona en el local de karting?</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px', lineHeight: 1.6 }}>
                En lugar de que los clientes anoten sus tiempos a mano o guarden papeles impresos que se pierden, el software de la pista (como SMS Timing, KartingManager, etc.) puede configurarse para enviar un paquete de datos en formato JSON/XML de forma automática cada vez que se finaliza una carrera.
              </p>
            </div>
          </div>

          {/* Benefits Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--secondary)' }}>
                <Share2 size={20} />
                <h4 style={{ fontWeight: 700 }}>100% Online e Instantáneo</h4>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Al cruzar la bandera a cuadros, la carrera se sube a la nube. El piloto escanea un código QR en la pista, ingresa su nombre y ve sus posiciones, récords históricos y evolución inmediatamente en su teléfono.
              </p>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Award size={20} />
                <h4 style={{ fontWeight: 700 }}>Fidelización y Torneos</h4>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Permite a los locales crear torneos automáticamente, mantener un ranking mensual/anual de los mejores tiempos y premiar a los pilotos más rápidos. Esto incentiva a los clientes a regresar para mejorar sus marcas.
              </p>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent)' }}>
                <Zap size={20} />
                <h4 style={{ fontWeight: 700 }}>Red Nacional de Pistas</h4>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                La aplicación diferencia los récords por pista. Un piloto puede correr en Asunción, Luque o Ciudad del Este, y sus estadísticas se unificarán en su mismo perfil, permitiéndole comparar tiempos por cada circuito de forma segmentada.
              </p>
            </div>

          </div>

          {/* Technical Implementation details */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Especificación Técnica</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Para locales de karting interesados, proveeremos un webhook REST simple. Al finalizar la carrera, su servidor local ejecuta un request POST con los datos básicos. No es necesario realizar instalaciones de hardware costosas; se integra mediante scripts en bash/python sobre el mismo software que genera la impresión en papel.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setActiveSubTab('api')}>
                Ver Demo del Webhook <ArrowRight size={16} />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* Tab 2: Interactive API Simulator */}
      {activeSubTab === 'api' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'start' }}>
          
          {/* Left: Input Payload */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={18} style={{ color: 'var(--secondary)' }} /> Simulador de Petición HTTP
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Edita los nombres o tiempos a continuación y presiona el botón para simular cómo el software de cronometraje de la pista enviaría los resultados directamente.
              </p>
            </div>

            {/* Simulated request details */}
            <div style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
              <div><span style={{ color: '#10b981', fontWeight: 'bold' }}>POST</span> https://api.kartingchart.com/v1/races/webhook</div>
              <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Header: <span style={{ color: 'var(--text-secondary)' }}>X-Track-Token: token_luque_123</span></div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>JSON Payload (Cuerpo de la Petición)</label>
              <textarea
                className="form-input"
                style={{ 
                  fontFamily: 'monospace', 
                  fontSize: '0.85rem', 
                  minHeight: '260px', 
                  background: '#090d16', 
                  color: '#a7f3d0',
                  lineHeight: '1.5',
                  resize: 'vertical'
                }}
                value={payloadText}
                onChange={e => setPayloadText(e.target.value)}
              />
            </div>

            <button 
              className="btn btn-primary" 
              onClick={handleSimulateRequest}
              disabled={isSimulating}
            >
              {isSimulating ? "Transmitiendo paquete..." : "Simular Envío de Carrera (POST)"}
            </button>
          </div>

          {/* Right: API Response / Terminal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Terminal Card */}
            <div className="card" style={{ background: '#070a13', border: '1px solid var(--border-light)', minHeight: '300px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>CONSOLA DE RESPUESTA DEL SERVIDOR</span>
                <span style={{ 
                  width: '10px', 
                  height: '10px', 
                  borderRadius: 'var(--radius-full)', 
                  background: isSimulating ? 'var(--accent)' : simulationResponse ? '#10b981' : 'var(--text-muted)' 
                }} />
              </div>

              {isSimulating ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '10px', color: 'var(--text-secondary)' }}>
                  <Play size={24} className="animate-pulse" style={{ animation: 'pulse 1.5s infinite', color: 'var(--accent)' }} />
                  <span style={{ fontSize: '0.85rem', fontFamily: 'monospace' }}>POST /v1/races/webhook...</span>
                </div>
              ) : simulationResponse ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '0.85rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                    <CheckCircle2 size={16} /> STATUS: 201 CREATED
                  </div>
                  <pre style={{ 
                    fontFamily: 'monospace', 
                    fontSize: '0.8rem', 
                    color: '#94a3b8', 
                    whiteSpace: 'pre-wrap',
                    background: 'rgba(0,0,0,0.2)',
                    padding: '10px',
                    borderRadius: 'var(--radius-sm)',
                    flex: 1
                  }}>
                    {simulationResponse}
                  </pre>
                  
                  {newRaceId && (
                    <div style={{ 
                      background: 'rgba(16, 185, 129, 0.05)', 
                      border: '1px solid rgba(16, 185, 129, 0.2)', 
                      padding: '12px', 
                      borderRadius: 'var(--radius-md)', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '10px' 
                    }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        <strong>¡Integración Similada con Éxito!</strong> Se ha creado la carrera y registrado los tiempos mapeándolos por nombre.
                      </div>
                      <button 
                        className="btn btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => onNavigate('dashboard')}
                      >
                        Ir al Dashboard a Ver Carrera
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)', fontSize: '0.85rem', fontFamily: 'monospace', textAlign: 'center', padding: '20px' }}>
                  Presiona el botón de envío en el simulador para realizar un POST ficticio y ver la respuesta de la base de datos local.
                </div>
              )}
            </div>

            {/* Explanation card */}
            <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <ShieldAlert size={20} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Mecanismo de Auto-mapeo</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                  En el simulador, el webhook de la pista envía nombres legibles (ej: "Esteban González"). 
                  El sistema busca si el piloto ya existe en tu base de datos local para asignarle la carrera. Si no existe, lo crea automáticamente al instante para que no tengas que mapear nada manualmente.
                </p>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
