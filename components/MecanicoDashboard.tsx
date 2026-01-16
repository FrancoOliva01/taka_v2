
import React, { useState } from 'react';
import { OT, Status, Priority } from '../types';
import OTCard from './OTCard';

interface MecanicoDashboardProps {
  ots: OT[];
  onOTClick: (ot: OT) => void;
  onRefresh?: () => void;
  onUpdateStatus?: (ot: OT, nextStatus: Status) => void;
  isLoading?: boolean;
}

const MecanicoDashboard: React.FC<MecanicoDashboardProps> = ({
  ots,
  onOTClick,
  onRefresh,
  onUpdateStatus,
  isLoading
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [startingOTId, setStartingOTId] = useState<string | null>(null);

  // Divide OTs by status
  const currentOts = ots.filter(ot => ot.estado !== Status.TERMINADA);
  const finishedOts = ots.filter(ot => ot.estado === Status.TERMINADA);

  // Determine which list to show based on tab
  const displayedOts = activeTab === 'active' ? currentOts : finishedOts;

  const handleStartWork = async (ot: OT) => {
    if (!onUpdateStatus) return;
    setStartingOTId(ot.id_ot);
    // Simulamos delay o esperamos a la actualizacion
    try {
      console.log("Intentando iniciar trabajo webhook:", ot.id_ot);

      // 1. Notificar Webhook de Inicio (Fecha Real)
      // Usamos no-cors temporalmente para probar si el servidor recibe la petición aunque no responda headers
      fetch('https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/05ed92df-b427-4881-b248-32054c426e47', {
        method: 'POST',
        // mode: 'no-cors', // Uncomment if strictly testing connectivity ignoring response
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_ot: ot.id_ot,
          fecha_inicio_real: new Date().toLocaleString('es-AR'),
          accion: 'INICIO_TRABAJO'
        })
      })
        .then(res => {
          console.log("Webhook response status:", res.status);
          if (!res.ok) return res.text().then(t => console.error("Webhook error text:", t));
          console.log("Webhook success");
        })
        .catch(err => console.error("CRITICAL ERROR webhook start:", err));

      // 2. Actualizar Estado App
      await onUpdateStatus(ot, Status.ABIERTA);
    } catch (error) {
      console.error("Error al iniciar trabajo", error);
    } finally {
      setStartingOTId(null);
    }
  };

  const isLocked = (status: Status) => {
    return status === Status.PENDIENTE_INGRESO || status === Status.INGRESADO;
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-in fade-in duration-500 pb-24">

      {/* HEADER & TABS Container */}
      <div className="space-y-6 sticky top-20 z-30 bg-white/80 backdrop-blur-md -mx-4 px-4 py-4 border-b border-slate-200">
        {/* TABS */}
        <div className="flex p-1 bg-slate-100 rounded-2xl w-full">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'active' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Mis Pendientes ({currentOts.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Historial
          </button>
        </div>
      </div>

      {/* Main List */}
      <section className="space-y-4">
        {activeTab === 'active' && (
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-3">
              <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Trabajo Activo</h3>
            </div>
            <button onClick={onRefresh} className={`p-2 bg-slate-100 rounded-full ${isLoading ? 'animate-spin' : ''}`}>
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedOts.length > 0 ? (
            displayedOts.map(ot => {
              const locked = isLocked(ot.estado) && activeTab === 'active'; // Only lock in active view

              return (
                <div key={ot.id_ot} className="relative group">
                  <div className={`transition-all duration-500 transform ${locked ? 'blur-sm scale-[0.98] grayscale-[0.5] opacity-80 pointer-events-none select-none' : 'active:scale-[0.98] cursor-pointer'} ${activeTab === 'history' ? 'grayscale opacity-80' : ''}`}>
                    <OTCard ot={ot} onClick={locked ? undefined : () => onOTClick(ot)} />
                  </div>

                  {/* START WORK OVERLAY (Only for Locked items in Active Tab) */}
                  {locked && (
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                      <button
                        onClick={() => handleStartWork(ot)}
                        disabled={startingOTId === ot.id_ot}
                        className="bg-blue-600 text-white p-4 rounded-full shadow-2xl shadow-blue-500/50 hover:bg-blue-500 hover:scale-110 active:scale-90 transition-all border-4 border-white flex flex-col items-center gap-2 group/btn"
                      >
                        {startingOTId === ot.id_ot ? (
                          <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                          <>
                            <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                          </>
                        )}
                      </button>
                      <span className="absolute mt-24 text-[10px] uppercase font-black text-slate-800 bg-white/90 px-3 py-1 rounded-full shadow-sm tracking-widest backdrop-blur-sm">
                        Comenzar Trabajo
                      </span>
                    </div>
                  )}

                  {/* STATUS BADGES */}
                  {!locked && (
                    <div className="absolute -top-2 -right-1 flex gap-2 z-10">
                      {ot.estado === Status.EN_PROCESO && (
                        <span className="bg-yellow-400 text-slate-900 text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white animate-pulse">
                          En Proceso
                        </span>
                      )}
                      {ot.estado === Status.ESPERA_REPUESTO && (
                        <span className="bg-orange-500 text-white text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white">
                          Faltan Repuestos
                        </span>
                      )}
                      {ot.estado === Status.ABIERTA && activeTab === 'active' && (
                        <span className="bg-blue-600 text-white text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white">
                          Abierta
                        </span>
                      )}
                      {activeTab === 'history' && (
                        <span className="bg-green-600 text-white text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white">
                          Terminada
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="col-span-full py-24 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
              <span className="text-5xl block mb-4 grayscale opacity-40">
                {activeTab === 'active' ? '🚚' : '🗄️'}
              </span>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter">
                {activeTab === 'active' ? 'Todo listo' : 'Historial vacío'}
              </h3>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest px-10 mt-2">
                {activeTab === 'active' ? 'No tienes tareas pendientes.' : 'Aún no has terminado ningún trabajo.'}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default MecanicoDashboard;
