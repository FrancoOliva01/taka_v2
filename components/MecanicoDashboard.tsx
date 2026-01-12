
import React from 'react';
import { OT, Status, Priority } from '../types';
import OTCard from './OTCard';

interface MecanicoDashboardProps {
  ots: OT[];
  onOTClick: (ot: OT) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

const MecanicoDashboard: React.FC<MecanicoDashboardProps> = ({ ots, onOTClick, onRefresh, isLoading }) => {
  const pendingOts = ots.filter(ot => ot.estado !== Status.TERMINADA);
  const finishedOts = ots.filter(ot => ot.estado === Status.TERMINADA);

  return (
    <div className="p-4 space-y-6">
      <div className="bg-blue-600 text-white p-6 rounded-3xl shadow-lg shadow-blue-200 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-black mb-1">Mis Tareas</h2>
          <p className="text-blue-100 opacity-90 text-sm">Tienes {pendingOts.length} órdenes pendientes</p>
        </div>
        <button 
          onClick={onRefresh}
          disabled={isLoading}
          className={`p-3 bg-blue-500 rounded-2xl hover:bg-blue-400 transition-all active:scale-90 ${isLoading ? 'opacity-50' : ''}`}
        >
          <svg className={`w-6 h-6 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest px-2">Pendientes por Prioridad</h3>
        <div className="space-y-3">
          {pendingOts.length > 0 ? (
            pendingOts.map(ot => (
              <OTCard key={ot.id_ot} ot={ot} onClick={() => onOTClick(ot)} />
            ))
          ) : (
            <div className="py-10 text-center text-slate-400 italic">
              ¡Buen trabajo! No tienes órdenes pendientes.
            </div>
          )}
        </div>
      </div>

      {finishedOts.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest px-2">Completadas hoy</h3>
          <div className="space-y-3 opacity-60 grayscale">
            {finishedOts.map(ot => (
              <OTCard key={ot.id_ot} ot={ot} onClick={() => onOTClick(ot)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MecanicoDashboard;
