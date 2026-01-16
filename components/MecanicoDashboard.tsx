
import React, { useState } from 'react';
import { OT, Status, Priority } from '../types';
import OTCard from './OTCard';

interface MecanicoDashboardProps {
  ots: OT[];
  onOTClick: (ot: OT) => void;
  onRefresh?: () => void;
  onUpdateStatus?: (ot: OT, nextStatus: Status) => void;
  isLoading?: boolean;
  onLogout?: () => void;
}

const MecanicoDashboard: React.FC<MecanicoDashboardProps> = ({
  ots,
  onOTClick,
  onRefresh,
  onUpdateStatus,
  isLoading,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [startingOTId, setStartingOTId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Added logout prop to the interface if not there, but let's assume we need onLogout
  // Let's check props again. Props are in lines 6-12. No onLogout.
  // I should add onLogout to props.

  // Divide OTs by status
  const currentOts = ots.filter(ot => ot.estado !== Status.TERMINADA);
  const finishedOts = ots.filter(ot => ot.estado === Status.TERMINADA);

  // Determine which list to show based on tab
  const displayedOts = activeTab === 'active' ? currentOts : finishedOts;

  const handleStartWork = async (ot: OT) => {
    if (!onUpdateStatus) return;
    setStartingOTId(ot.id_ot);

    try {
      console.log("Intentando iniciar trabajo webhook:", ot.id_ot);

      // 1. Actualizar Estado App PRIMERO (optimistic update)
      await onUpdateStatus(ot, Status.ABIERTA);

      // 2. Notificar Webhook de Inicio (en segundo plano)
      fetch('https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/05ed92df-b427-4881-b248-32054c426e47', {
        method: 'POST',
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
    <div className="min-h-screen bg-slate-50 relative">
      {/* HEADER / TOP BAR - Minimalista para Mecánico */}
      <div className="sticky top-0 z-40 px-4 py-4 flex justify-between items-center bg-slate-50/50 backdrop-blur-sm">
        <button onClick={() => setIsDrawerOpen(true)} className="p-3 bg-white shadow-md border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all active:scale-95">
          <svg className="w-6 h-6 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>
      </div>

      {/* DRAWER / SIDEBAR */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)}></div>
          <div className="relative bg-slate-900 text-white w-80 h-full shadow-2xl p-8 flex flex-col justify-between animate-in slide-in-from-left duration-300">
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black italic tracking-tighter">MENÚ</h2>
                <button onClick={() => setIsDrawerOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>

              <nav className="space-y-2">
                <button
                  onClick={() => { onRefresh?.(); setIsDrawerOpen(false); }}
                  className="w-full text-left p-4 rounded-xl hover:bg-white/10 transition-all flex items-center gap-4 group"
                >
                  <span className="p-2 bg-blue-600/20 text-blue-400 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                  </span>
                  <span className="font-bold text-slate-300 group-hover:text-white">Actualizar Lista</span>
                </button>
              </nav>
            </div>

            <button
              onClick={onLogout}
              className="w-full p-4 rounded-2xl bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/20 transition-all font-black uppercase tracking-widest text-xs flex justify-center gap-2"
            >
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      )}

      <div className="p-4 sm:p-6 space-y-6 animate-in fade-in duration-500 pb-24">

        {/* HEADER & TABS Container */}
        <div className="space-y-6 sticky top-0 z-30 bg-slate-50/80 backdrop-blur-md -mx-4 px-4 py-4 border-b border-slate-200">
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
    </div>
  );
};

export default MecanicoDashboard;
