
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

  // Endpoint específico para el reporte de avance de mecánicos
  const MECANICO_AVANCE_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/f8a50643-b1de-43a7-aae5-ad19c6b6e9bc';

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const updatedOT: OT = {
      ...ot,
      estado: avance.estado,
      observaciones: avance.observaciones ? `${ot.observaciones || ''}\n- ${avance.observaciones}` : ot.observaciones,
      fecha_fin: avance.estado === Status.TERMINADA ? new Date().toISOString().split('T')[0] : ot.fecha_fin
    };

    try {
      // Intentamos enviar primero al webhook específico de avances para mecánicos
      const response = await fetch(MECANICO_AVANCE_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_ot: ot.id_ot,
          patente: ot.patente,
          mecanico: ot.mecanico_asignado,
          nuevo_estado: avance.estado,
          horas_trabajadas: avance.horas,
          detalle_avance: avance.trabajo,
          repuestos_usados: avance.repuestos,
          nota_mecanico: avance.observaciones,
          fecha_reporte: new Date().toLocaleString('es-AR')
        }),
      });

      if (response.ok) {
        // Si el reporte de avance se guardó, llamamos al onUpdate de App para refrescar la lista general
        await onUpdate(updatedOT, { 
          from_avance_form: true 
        });
      } else {
        alert("Error al sincronizar el avance. Intente nuevamente.");
      }
    } catch (err) {
      alert("Error de conexión al reportar avance.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">← Volver</button>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight italic">Orden {ot.id_ot}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info Principal */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Unidad Asignada</p>
                <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">{ot.patente}</h3>
                <p className="text-lg text-slate-500 font-bold">{ot.vehiculo}</p>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-xs font-black border shadow-sm ${PRIORITY_COLORS[ot.prioridad]}`}>
                PRIORIDAD {ot.prioridad.toUpperCase()}
              </span>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-inner">
              <p className="text-xs font-black text-slate-400 uppercase mb-3 tracking-widest">Trabajo Solicitado</p>
              <p className="text-slate-800 font-semibold text-lg leading-relaxed">{ot.trabajo}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-4">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cliente</p>
                <p className="font-bold text-slate-700 text-lg uppercase">{ot.cliente}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ingreso</p>
                <p className="font-bold text-slate-700 text-lg">{ot.fecha_inicio}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar de Acciones */}
        <div className="space-y-4">
          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Estado Actual</p>
            <div className={`text-center py-3 rounded-xl font-black text-sm mb-6 ${STATUS_COLORS[ot.estado]}`}>
              {ot.estado.toUpperCase()}
            </div>
            <div className="space-y-4 border-t border-slate-800 pt-4 relative z-10">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase">Mecánicos</p>
                <p className="font-bold text-blue-400 text-sm">{ot.mecanico_asignado}</p>
              </div>
            </div>
            <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl"></div>
          </div>

          {!showForm && (
            <button 
              onClick={() => setShowForm(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-blue-200 active:scale-[0.98] transition flex justify-center items-center gap-4 text-xl border-4 border-white"
            >
              <span className="text-2xl">📋</span> CARGAR AVANCE
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="animate-in fade-in slide-in-from-top-6 duration-500">
          <form onSubmit={handleUpdate} className="bg-white border-4 border-blue-600 p-8 rounded-[3rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] space-y-8">
            <div className="flex justify-between items-center border-b-2 border-slate-50 pb-6">
              <div>
                <h3 className="text-2xl font-black uppercase text-slate-900 tracking-tighter">Reporte de Avance</h3>
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mt-1">Registrando en Orden #{ot.id_ot}</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)} className="p-3 bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-2xl transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-3 ml-1 tracking-widest">Horas Dedicadas *</label>
                  <input 
                    required
                    type="number" 
                    step="0.5"
                    className="w-full bg-white border-2 border-slate-200 p-5 rounded-2xl text-slate-900 font-black text-2xl outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all text-center"
                    placeholder="0.0"
                    value={avance.horas || ''}
                    onChange={e => setAvance({...avance, horas: parseFloat(e.target.value)})}
                  />
                </div>
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-3 ml-1 tracking-widest">Estado Post-Trabajo</label>
                  <select 
                    className="w-full bg-white border-2 border-slate-200 p-5 rounded-2xl text-slate-900 font-black outline-none appearance-none cursor-pointer uppercase text-sm tracking-widest"
                    value={avance.estado}
                    onChange={e => setAvance({...avance, estado: e.target.value as Status})}
                  >
                    {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-3 ml-1 tracking-widest">Repuestos / Materiales</label>
                  <textarea 
                    rows={2}
                    className="w-full bg-white border-2 border-slate-200 p-5 rounded-2xl text-slate-800 font-bold outline-none focus:border-blue-500 transition-all text-sm"
                    placeholder="¿Qué materiales se usaron?"
                    value={avance.repuestos}
                    onChange={e => setAvance({...avance, repuestos: e.target.value})}
                  />
                </div>
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-3 ml-1 tracking-widest">Detalle del Trabajo *</label>
                  <textarea 
                    required
                    rows={2}
                    className="w-full bg-white border-2 border-slate-200 p-5 rounded-2xl text-slate-800 font-bold outline-none focus:border-blue-500 transition-all text-sm"
                    placeholder="Describe qué tareas realizaste..."
                    value={avance.trabajo}
                    onChange={e => setAvance({...avance, trabajo: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className={`w-full bg-slate-900 hover:bg-black text-white font-black py-7 rounded-[2rem] shadow-2xl active:scale-95 transition-all text-xl uppercase tracking-[0.2em] flex items-center justify-center gap-4 ${isSubmitting ? 'opacity-50' : ''}`}
            >
              {isSubmitting ? (
                <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>ENVIAR REPORTE</span>
                  <span className="text-2xl">→</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default OTDetail;
