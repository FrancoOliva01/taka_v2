
import React, { useMemo } from 'react';
import { OT, Status, Priority } from '../types';
import OTCard from './OTCard';

interface AdminDashboardProps {
  ots: OT[];
  onCreateClick: () => void;
  onOTClick: (ot: OT) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  ots, 
  onCreateClick, 
  onOTClick, 
  onRefresh,
  isLoading 
}) => {
  const stats = useMemo(() => {
    return {
      abiertas: ots.filter(ot => ot.estado === Status.ABIERTA).length,
      proceso: ots.filter(ot => ot.estado === Status.EN_PROCESO).length,
      urgentes: ots.filter(ot => ot.prioridad === Priority.URGENTE && ot.estado !== Status.TERMINADA).length,
    };
  }, [ots]);

  const sortedOts = useMemo(() => {
    const priorityWeight = {
      [Priority.URGENTE]: 0,
      [Priority.ALTA]: 1,
      [Priority.MEDIA]: 2,
      [Priority.BAJA]: 3,
    };
    return [...ots].sort((a, b) => priorityWeight[a.prioridad] - priorityWeight[b.prioridad]);
  }, [ots]);

  return (
    <div className="p-4 sm:p-8 space-y-8">
      {/* Stats Grid - Adaptable */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center sm:items-start">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-1">Órdenes Abiertas</p>
          <p className="text-4xl font-black text-slate-800">{stats.abiertas}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center sm:items-start">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-1">En Reparación</p>
          <p className="text-4xl font-black text-yellow-500">{stats.proceso}</p>
        </div>
        <div className="bg-red-600 p-6 rounded-3xl shadow-lg shadow-red-200 flex flex-col items-center sm:items-start text-white">
          <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-80">Críticas / Urgentes</p>
          <p className="text-4xl font-black">{stats.urgentes}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Tablero de Control</h2>
            <button 
              onClick={onRefresh}
              disabled={isLoading}
              className={`p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-all active:scale-90 ${isLoading ? 'opacity-50' : ''}`}
              title="Actualizar lista"
            >
              <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
            </button>
          </div>
          <div className="flex gap-2 text-xs font-bold text-slate-400">
             <span className="bg-slate-200 px-2 py-1 rounded">Total: {ots.length}</span>
          </div>
        </div>
        
        {/* Grid adaptable para OT Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {sortedOts.length > 0 ? (
            sortedOts.map(ot => (
              <OTCard key={ot.id_ot} ot={ot} onClick={() => onOTClick(ot)} />
            ))
          ) : (
            <div className="col-span-full py-20 text-center text-slate-400 border-4 border-dashed border-slate-200 rounded-[40px]">
              <span className="text-6xl block mb-4">📋</span>
              <p className="text-lg font-bold">No hay órdenes registradas actualmente</p>
              <button onClick={onCreateClick} className="mt-4 text-blue-600 font-black underline">Crear la primera ahora</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
