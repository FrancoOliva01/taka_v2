
import React from 'react';
import { OT, Priority, Status } from '../types';
import { PRIORITY_COLORS, STATUS_COLORS } from '../constants';

interface OTCardProps {
  ot: OT;
  onClick: () => void;
}

const OTCard: React.FC<OTCardProps> = ({ ot, onClick }) => {
  const mecanicos = Array.isArray(ot.mecanico_asignado) 
    ? ot.mecanico_asignado 
    : ot.mecanico_asignado.split(',').map(s => s.trim()).filter(Boolean);

  const isWorking = ot.estado === Status.ABIERTA || ot.estado === Status.EN_PROCESO;

  return (
    <div 
      onClick={onClick}
      className={`bg-white border-2 rounded-[2rem] p-5 shadow-sm active:bg-slate-50 transition-all active:scale-[0.97] cursor-pointer hover:shadow-xl hover:shadow-blue-100/50 group ${isWorking ? 'border-blue-500' : 'border-slate-200'}`}
    >
      <div className="flex justify-between items-start mb-4">
        <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-lg border shadow-sm ${PRIORITY_COLORS[ot.prioridad]}`}>
          {ot.prioridad}
        </span>
        <span className="text-xs font-mono text-slate-400 font-black group-hover:text-blue-600 transition-colors">#{ot.id_ot}</span>
      </div>

      <div className="mb-4">
        <h4 className="font-black text-slate-800 text-xl leading-none uppercase mb-1">{ot.patente}</h4>
        <p className="text-slate-400 text-sm font-bold truncate uppercase tracking-tight">{ot.cliente}</p>
      </div>

      <div className={`p-4 rounded-2xl mb-5 transition-colors ${isWorking ? 'bg-blue-50 border border-blue-100' : 'bg-slate-50 border border-slate-100'}`}>
        <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-2">Tarea a realizar:</p>
        <p className={`text-sm font-bold leading-relaxed ${isWorking ? 'text-blue-900' : 'text-slate-600'}`}>
          {ot.trabajo}
        </p>
      </div>

      <div className="flex justify-between items-center pt-4 border-t border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {mecanicos.slice(0, 3).map((m, idx) => (
              <div 
                key={idx} 
                className="w-8 h-8 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-md uppercase"
              >
                {m.charAt(0)}
              </div>
            ))}
            {mecanicos.length > 3 && (
              <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-500">
                +{mecanicos.length - 3}
              </div>
            )}
          </div>
        </div>
        
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-black text-[10px] uppercase shadow-sm ${STATUS_COLORS[ot.estado]}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${ot.estado === Status.EN_PROCESO ? 'bg-yellow-500 animate-pulse' : 'bg-current'}`}></span>
          {ot.estado}
        </div>
      </div>
    </div>
  );
};

export default OTCard;
