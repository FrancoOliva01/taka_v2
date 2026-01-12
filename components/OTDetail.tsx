
import React, { useState } from 'react';
import { OT, UserRole, Status, Priority } from '../types';
import { PRIORITY_COLORS, STATUS_COLORS } from '../constants';

interface OTDetailProps {
  ot: OT;
  userRole: UserRole;
  onBack: () => void;
  onUpdate: (updatedOT: OT, avanceData?: any) => void;
}

const OTDetail: React.FC<OTDetailProps> = ({ ot, userRole, onBack, onUpdate }) => {
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avance, setAvance] = useState({
    horas: 0,
    trabajo: '',
    repuestos: '',
    observaciones: '',
    estado: ot.estado,
  });

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const updatedOT: OT = {
      ...ot,
      estado: avance.estado,
      observaciones: avance.observaciones ? `${ot.observaciones || ''}\n- ${avance.observaciones}` : ot.observaciones,
      fecha_fin: avance.estado === Status.TERMINADA ? new Date().toISOString().split('T')[0] : ot.fecha_fin
    };

    // Pasamos los datos específicos del avance para que el webhook los procese
    await onUpdate(updatedOT, {
      horas_trabajadas: avance.horas,
      detalle_avance: avance.trabajo,
      repuestos_usados: avance.repuestos,
      nota_mecanico: avance.observaciones
    });
    
    setIsSubmitting(false);
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">← Volver</button>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Orden {ot.id_ot}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info Principal */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Vehículo Identificado</p>
                <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">{ot.patente}</h3>
                <p className="text-lg text-slate-500 font-bold">{ot.vehiculo}</p>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-xs font-black border shadow-sm ${PRIORITY_COLORS[ot.prioridad]}`}>
                PRIORIDAD {ot.prioridad.toUpperCase()}
              </span>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <p className="text-xs font-black text-slate-400 uppercase mb-3 tracking-widest">Trabajo Solicitado / Diagnóstico</p>
              <p className="text-slate-800 font-semibold text-lg leading-relaxed">{ot.trabajo}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-4">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cliente</p>
                <p className="font-bold text-slate-700 text-lg">{ot.cliente}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fecha de Ingreso</p>
                <p className="font-bold text-slate-700 text-lg">{ot.fecha_inicio}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar de Estado */}
        <div className="space-y-4">
          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Estado Operativo</p>
            <div className={`text-center py-3 rounded-xl font-black text-sm mb-6 ${STATUS_COLORS[ot.estado]}`}>
              {ot.estado.toUpperCase()}
            </div>
            <div className="space-y-4 border-t border-slate-800 pt-4">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase">Mecánico Asignado</p>
                <p className="font-bold text-blue-400">{ot.mecanico_asignado}</p>
              </div>
            </div>
          </div>

          {!showForm && (
            <button 
              onClick={() => setShowForm(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-5 rounded-2xl shadow-xl shadow-blue-200 active:scale-[0.98] transition flex justify-center items-center gap-3 text-lg"
            >
              <span>🛠️</span> CARGAR AVANCE
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-500">
          <form onSubmit={handleUpdate} className="bg-white border-2 border-blue-500 p-8 rounded-[40px] shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h3 className="text-xl font-black uppercase text-blue-600 tracking-tighter">Registrar Avance de Trabajo</h3>
              <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-red-500 font-bold text-sm uppercase tracking-widest transition-colors">Cancelar x</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-1">Horas Trabajadas *</label>
                  <input 
                    required
                    type="number" 
                    step="0.5"
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-slate-800 font-bold outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ej: 2.5"
                    value={avance.horas || ''}
                    onChange={e => setAvance({...avance, horas: parseFloat(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-1">Estado de la Orden</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-slate-800 font-bold outline-none appearance-none cursor-pointer"
                    value={avance.estado}
                    onChange={e => setAvance({...avance, estado: e.target.value as Status})}
                  >
                    {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-1">Repuestos Utilizados</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-slate-800 font-bold outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Filtros, elásticos, pernos..."
                    value={avance.repuestos}
                    onChange={e => setAvance({...avance, repuestos: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-1">Trabajo Realizado / Notas</label>
                  <textarea 
                    required
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl text-slate-800 font-bold outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="¿Qué se hizo en este turno?"
                    value={avance.trabajo}
                    onChange={e => setAvance({...avance, trabajo: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className={`w-full bg-slate-900 hover:bg-black text-white font-black py-6 rounded-2xl shadow-xl active:scale-95 transition-all text-xl uppercase tracking-widest ${isSubmitting ? 'opacity-50' : ''}`}
            >
              {isSubmitting ? 'SINCRONIZANDO...' : 'CONFIRMAR Y GUARDAR'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default OTDetail;
