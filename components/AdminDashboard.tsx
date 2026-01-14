
import React, { useMemo, useState } from 'react';
import { OT, Status, Priority, UserRole, User } from '../types';
import OTCard from './OTCard';
import { STATUS_COLORS } from '../constants';
import MecanicoDashboard from './MecanicoDashboard';
import UserManagement from './UserManagement';

interface AdminDashboardProps {
  ots: OT[];
  onCreateClick: () => void;
  onOTClick: (ot: OT) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  currentUser: User;
  users: User[];
  onUpdateUser: (userId: string, newRole: UserRole) => void;
  onCreateUser: (newUser: Omit<User, 'id'>) => void;
  onDeleteUser: (userId: string) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  ots,
  onCreateClick,
  onOTClick,
  onRefresh,
  isLoading,
  currentUser,
  users,
  onUpdateUser,
  onCreateUser,
  onDeleteUser
}) => {
  const [filter, setFilter] = useState<string>('TODAS');
  const [searchQuery, setSearchQuery] = useState('');
  const [impersonatedMecanico, setImpersonatedMecanico] = useState<string | null>(null);
  const [showUserManagement, setShowUserManagement] = useState(false);

  const mecanicosDisponibles = users.filter(u => u.rol === UserRole.MECANICO);

  const stats = useMemo(() => {
    return {
      abiertas: ots.filter(ot => ot.estado === Status.ABIERTA).length,
      proceso: ots.filter(ot => ot.estado === Status.EN_PROCESO).length,
      urgentes: ots.filter(ot => ot.prioridad === Priority.URGENTE && ot.estado !== Status.TERMINADA).length,
      mecanicos: ots.reduce((acc: any, ot) => {
        const names = Array.isArray(ot.mecanico_asignado)
          ? ot.mecanico_asignado
          : String(ot.mecanico_asignado).split(',').map(s => s.trim()).filter(Boolean);
        names.forEach(n => {
          if (ot.estado !== Status.TERMINADA) acc[n] = (acc[n] || 0) + 1;
        });
        return acc;
      }, {})
    };
  }, [ots]);

  const filteredOts = useMemo(() => {
    return ots.filter(ot => {
      const matchesFilter = filter === 'TODAS' ||
        (filter === 'URGENTES' && ot.prioridad === Priority.URGENTE) ||
        (filter === 'PROCESO' && ot.estado === Status.EN_PROCESO) ||
        (filter === 'PENDIENTES' && ot.estado === Status.PENDIENTE_INGRESO);

      const search = searchQuery.toLowerCase();
      const matchesSearch = ot.patente.toLowerCase().includes(search) ||
        ot.cliente.toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    }).sort((a, b) => {
      const priorityWeight = { [Priority.URGENTE]: 0, [Priority.ALTA]: 1, [Priority.MEDIA]: 2, [Priority.BAJA]: 3 };
      return priorityWeight[a.prioridad] - priorityWeight[b.prioridad];
    });
  }, [ots, filter, searchQuery]);

  // Función para filtrar OTs cuando el admin está en modo "Ver como mecánico"
  const getOtsForImpersonated = (mecanicoNombre: string) => {
    return ots.filter(ot => {
      const assigned = String(ot.mecanico_asignado || '').toLowerCase();
      const me = mecanicoNombre.toLowerCase().trim();
      return assigned.includes(me);
    });
  };

  if (impersonatedMecanico) {
    return (
      <div className="space-y-4">
        <div className="bg-blue-600 p-4 text-white flex justify-between items-center animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-4">
            <span className="text-xl">👁️</span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Modo Espejo Activo</p>
              <h3 className="font-bold">Viendo como: <span className="uppercase">{impersonatedMecanico}</span></h3>
            </div>
          </div>
          <button
            onClick={() => setImpersonatedMecanico(null)}
            className="bg-white text-blue-600 px-4 py-2 rounded-xl font-black text-[10px] uppercase shadow-lg active:scale-95 transition-all"
          >
            Volver a Admin
          </button>
        </div>
        <MecanicoDashboard
          ots={getOtsForImpersonated(impersonatedMecanico)}
          onOTClick={onOTClick}
          onRefresh={onRefresh}
          isLoading={isLoading}
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 space-y-8 animate-in fade-in duration-700">

      {/* Selector de Modo Espejo para Admin/Supervisor */}
      <div className="bg-white p-4 rounded-3xl border border-blue-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Auditoría: Ver como mecánico</p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {mecanicosDisponibles.map(m => (
            <button
              key={m.id}
              onClick={() => setImpersonatedMecanico(m.nombre)}
              className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-600 hover:text-blue-700 rounded-xl text-[10px] font-bold transition-all uppercase"
            >
              {m.nombre}
            </button>
          ))}
        </div>
      </div>

      {currentUser.rol === UserRole.ADMIN && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowUserManagement(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
            <span className="text-xs font-black uppercase tracking-widest">Gestionar Equipo</span>
          </button>
        </div>
      )}

      {/* KPI Header Section */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/60 backdrop-blur-md p-6 rounded-[2rem] border border-white/40 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
          <div className="absolute right-0 top-0 w-24 h-24 bg-blue-100/50 rounded-bl-[4rem] transition-colors group-hover:bg-blue-200/50"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3 bg-blue-100 rounded-2xl text-blue-600 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
            </div>
          </div>
          <p className="text-4xl font-black text-slate-800 tracking-tighter relative z-10">{stats.abiertas}</p>
          <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest relative z-10">Órdenes Abiertas</p>
        </div>

        <div className="bg-white/60 backdrop-blur-md p-6 rounded-[2rem] border border-white/40 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
          <div className="absolute right-0 top-0 w-24 h-24 bg-yellow-100/50 rounded-bl-[4rem] transition-colors group-hover:bg-yellow-200/50"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3 bg-yellow-100 rounded-2xl text-yellow-600 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            </div>
          </div>
          <p className="text-4xl font-black text-slate-800 tracking-tighter relative z-10">{stats.proceso}</p>
          <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest relative z-10">En Proceso</p>
        </div>

        <div className="bg-red-600 p-6 rounded-[2rem] shadow-xl shadow-red-100 text-white relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-white/20 rounded-2xl">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              </div>
              <span className="text-[10px] font-black opacity-60 uppercase tracking-widest">Atención</span>
            </div>
            <p className="text-4xl font-black tracking-tighter">{stats.urgentes}</p>
            <p className="text-xs font-bold opacity-80 mt-1 uppercase">Críticas / Urgentes</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
        </div>

        {/* Load Balance Section */}
        <div className="bg-slate-900 p-6 rounded-[2rem] shadow-xl text-white">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Carga Mecánicos</p>
          <div className="space-y-2 max-h-24 overflow-y-auto custom-scrollbar pr-2">
            {Object.entries(stats.mecanicos).map(([name, count]: any) => (
              <div key={name} className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-slate-300 truncate mr-2">{name}</span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${count > 3 ? 'bg-red-500' : 'bg-blue-600'}`}>{count} OT</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Control Panel */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white/60 backdrop-blur-md p-2 rounded-[2rem] border border-white/40 shadow-sm sticky top-24 z-30">
          <div className="flex items-center gap-2 w-full lg:w-auto p-2">
            <div className="relative flex-1 lg:w-80 group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </span>
              <input
                type="text"
                placeholder="Buscar patente o cliente..."
                className="w-full bg-slate-100/50 border-none p-4 pl-12 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all outline-none placeholder:text-slate-400"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className={`p-4 rounded-2xl bg-white text-slate-500 hover:text-blue-600 shadow-sm hover:shadow transition-all active:scale-90 ${isLoading ? 'opacity-50' : ''}`}
            >
              <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 w-full lg:w-auto overflow-x-auto pb-2 lg:pb-0 px-2 sm:px-0">
            {['TODAS', 'URGENTES', 'PROCESO', 'PENDIENTES'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${filter === f ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-900/20' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* OT Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredOts.length > 0 ? (
            filteredOts.map(ot => (
              <div key={ot.id_ot} className="hover:translate-y-[-4px] transition-transform duration-300">
                <OTCard ot={ot} onClick={() => onOTClick(ot)} />
              </div>
            ))
          ) : (
            <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-4xl grayscale opacity-50">📋</span>
              </div>
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Sin coincidencias</h3>
              <p className="text-slate-400 font-bold text-sm mt-1 mb-8">No encontramos órdenes que coincidan con tu búsqueda.</p>
              <button
                onClick={() => { setFilter('TODAS'); setSearchQuery(''); }}
                className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-200"
              >
                Ver todo el tablero
              </button>
            </div>
          )}
        </div>
      </div>

      {showUserManagement && (
        <UserManagement
          users={users}
          onUpdateUser={onUpdateUser}
          onCreateUser={onCreateUser}
          onDeleteUser={onDeleteUser}
          onClose={() => setShowUserManagement(false)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
