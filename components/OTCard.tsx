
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
      className={`relative bg-white/80 backdrop-blur-sm border rounded-[2rem] p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 group cursor-pointer active:scale-[0.98] overflow-hidden ${isWorking ? 'border-blue-500/50 ring-4 ring-blue-500/5' : 'border-white/60'}`}
    >
      {isWorking && <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-500/10 to-transparent rounded-bl-[4rem]"></div>}

      <div className="flex justify-between items-start mb-5 relative z-10">
        <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-lg border shadow-sm tracking-widest ${PRIORITY_COLORS[ot.prioridad]}`}>
          {ot.prioridad}
        </span>
        <span className="text-[10px] font-mono text-slate-400 font-bold group-hover:text-blue-600 transition-colors bg-slate-100 px-2 py-1 rounded-md">ID: {ot.id_ot}</span>
      </div>

      <div className="mb-6 relative z-10">
        <h4 className="font-black text-slate-800 text-2xl leading-none uppercase mb-2 tracking-tight group-hover:text-indigo-900 transition-colors">{ot.patente}</h4>
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 rounded-full bg-slate-300"></div>
          <p className="text-slate-500 text-xs font-bold truncate uppercase tracking-widest ">{ot.cliente}</p>
        </div>
      </div>

      <div className={`p-4 rounded-2xl mb-6 transition-all relative z-10 ${isWorking ? 'bg-blue-50/50 border border-blue-100/50' : 'bg-slate-50/80 border border-slate-100'}`}>
        <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-1.5 opacity-80">Tarea:</p>
        <p className={`text-sm font-semibold leading-relaxed line-clamp-2 ${isWorking ? 'text-blue-900' : 'text-slate-600'}`}>
          {ot.trabajo}
        </p>
      </div>

      <div className="flex justify-between items-center pt-5 border-t border-slate-100 relative z-10">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-3 transition-all group-hover:space-x-[-8px]">
            {mecanicos.slice(0, 3).map((m, idx) => (
              <div
                key={idx}
                className="w-9 h-9 rounded-full bg-slate-800 border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-md uppercase ring-2 ring-transparent group-hover:ring-blue-100 transition-all"
                title={m}
              >
                {m.charAt(0)}
              </div>
            ))}
            {mecanicos.length > 3 && (
              <div className="w-9 h-9 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-500 shadow-sm">
                +{mecanicos.length - 3}
              </div>
            )}
            {mecanicos.length === 0 && (
              <span className="text-[10px] font-bold text-slate-300 uppercase italic pl-1">Sin asignar</span>
            )}
          </div>
        </div>

        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-black text-[9px] uppercase shadow-sm tracking-wider ${STATUS_COLORS[ot.estado]}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${ot.estado === Status.EN_PROCESO ? 'bg-yellow-500 animate-pulse' : 'bg-current'}`}></span>
          {ot.estado}
        </div>
      </div>
    </div>
  );
};

export default OTCard;
