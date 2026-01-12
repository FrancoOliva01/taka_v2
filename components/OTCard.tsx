
import React from 'react';
import { OT, Priority, Status } from '../types';
import { PRIORITY_COLORS, STATUS_COLORS } from '../constants';

interface OTCardProps {
  ot: OT;
  onClick: () => void;
}

const OTCard: React.FC<OTCardProps> = ({ ot, onClick }) => {
  // Manejar si viene como string separado por comas o array
  const mecanicos = Array.isArray(ot.mecanico_asignado) 
    ? ot.mecanico_asignado 
    : ot.mecanico_asignado.split(',').map(s => s.trim()).filter(Boolean);

  return (
    <div 
      onClick={onClick}
      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm active:bg-slate-50 transition active:scale-[0.98] cursor-pointer hover:border-blue-300 group"
    >
      <div className="flex justify-between items-start mb-3">
        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[ot.prioridad]}`}>
          {ot.prioridad}
        </span>
        <span className="text-xs font-mono text-slate-400 font-bold group-hover:text-blue-500">{ot.id_ot}</span>
      </div>

      <div className="mb-3">
        <h4 className="font-black text-slate-800 text-lg leading-tight uppercase line-clamp-1">{ot.patente} <span className="text-slate-300 font-light">|</span> {ot.vehiculo}</h4>
        <p className="text-slate-500 text-sm font-medium">{ot.cliente}</p>
      </div>

      <div className="bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100 group-hover:bg-blue-50/30 transition-colors">
        <p className="text-slate-700 text-sm line-clamp-2 italic">"{ot.trabajo}"</p>
      </div>

      <div className="flex justify-between items-end pt-2 border-t border-slate-50">
        <div className="space-y-1">
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Asignados:</p>
          <div className="flex -space-x-2">
            {mecanicos.length > 0 ? mecanicos.map((m, idx) => (
              <div 
                key={idx} 
                title={m}
                className="w-7 h-7 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600 shadow-sm"
              >
                {m.charAt(0)}
              </div>
            )) : <span className="text-[10px] text-slate-300 italic">Sin asignar</span>}
          </div>
        </div>
        <span className={`text-[10px] font-black px-3 py-1.5 rounded-lg shadow-sm border ${STATUS_COLORS[ot.estado]}`}>
          {ot.estado.toUpperCase()}
        </span>
      </div>
    </div>
  );
};

export default OTCard;
