
import React from 'react';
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
  // Mostramos todas las órdenes que no estén terminadas para el trabajo diario
  const currentOts = ots.filter(ot => ot.estado !== Status.TERMINADA);

  // Órdenes terminadas recientemente para referencia
  const recentlyFinished = ots.filter(ot => ot.estado === Status.TERMINADA);

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-in fade-in duration-500">
      {/* Panel de Estado del Operario */}
      <div className="group bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 sm:p-8 rounded-[2.5rem] shadow-2xl flex justify-between items-center relative overflow-hidden transition-all hover:scale-[1.01]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-600/30 transition-colors duration-700"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl translate-y-1/4 -translate-x-1/4"></div>

        <div className="relative z-10">
          <h2 className="text-3xl font-black mb-2 uppercase tracking-tighter italic">Mi Taller</h2>
          <div className="flex gap-4 mt-2">
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm border border-white/5">
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(59,130,246,1)]"></span>
              <p className="text-blue-100 text-[10px] font-black uppercase tracking-widest leading-none">
                {currentOts.length} Vehículos Asignados
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className={`p-4 bg-white/10 rounded-2xl hover:bg-white/20 border border-white/10 transition-all active:scale-90 relative z-10 group-hover:rotate-12 ${isLoading ? 'opacity-50' : ''}`}
        >
          <svg className={`w-6 h-6 text-white ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
        </button>
      </div>

      {/* LISTA DE TRABAJO COMPLETA */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Mis Órdenes de Trabajo</h3>
          </div>
          <span className="text-[9px] font-black text-slate-400 uppercase italic">Selecciona para cargar avance</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentOts.length > 0 ? (
            currentOts.map(ot => (
              <div key={ot.id_ot} className="relative transition-all transform active:scale-[0.98]">
                <OTCard ot={ot} onClick={() => onOTClick(ot)} />

                {/* Badge de estado mejorado para mecánicos */}
                <div className="absolute -top-2 -right-1 flex gap-2">
                  {ot.estado === Status.EN_PROCESO && (
                    <span className="bg-yellow-400 text-slate-900 text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white animate-bounce">
                      En Proceso
                    </span>
                  )}
                  {ot.estado === Status.ABIERTA && (
                    <span className="bg-blue-600 text-white text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white">
                      Abierta
                    </span>
                  )}
                  {(ot.estado === Status.INGRESADO || ot.estado === Status.PENDIENTE_INGRESO) && (
                    <span className="bg-slate-200 text-slate-600 text-[9px] font-black px-3 py-1 rounded-lg shadow-lg uppercase border-2 border-white">
                      En espera
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-24 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
              <span className="text-5xl block mb-4 grayscale opacity-40">🚛</span>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Sin pendientes</h3>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest px-10">No tienes órdenes asignadas actualmente.</p>
            </div>
          )}
        </div>
      </section>

      {/* HISTORIAL RÁPIDO */}
      {recentlyFinished.length > 0 && (
        <section className="space-y-4 pt-8 border-t border-slate-200 opacity-60">
          <div className="flex items-center gap-3 px-2">
            <div className="w-2 h-6 bg-green-500 rounded-full"></div>
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Terminadas recientemente</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 grayscale hover:grayscale-0 transition-all">
            {recentlyFinished.slice(0, 4).map(ot => (
              <div
                key={ot.id_ot}
                onClick={() => onOTClick(ot)}
                className="bg-white p-4 rounded-2xl text-center border border-slate-200 shadow-sm cursor-pointer active:scale-95"
              >
                <p className="font-black text-slate-800 uppercase text-[10px]">{ot.patente}</p>
                <p className="text-[8px] font-bold text-green-600 uppercase">Lista</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default MecanicoDashboard;
