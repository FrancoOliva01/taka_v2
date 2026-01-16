
import React, { useMemo, useState } from 'react';
import { OT, Status, Priority, UserRole, User } from '../types';
import OTCard from './OTCard';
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
  onLogout: () => void; // Added logout prop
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
  onDeleteUser,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [filter, setFilter] = useState<string>('TODAS');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showUserManagement, setShowUserManagement] = useState(false);
  const [impersonatedMecanico, setImpersonatedMecanico] = useState<string | null>(null);

  const mecanicosDisponibles = users.filter(u => u.rol === UserRole.MECANICO);

  // --- STATS CALCULATION ---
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

  // --- FILTERING LOGIC ---
  const filteredOts = useMemo(() => {
    let baseList = ots;

    // Tab Filter
    if (activeTab === 'active') {
      baseList = ots.filter(ot => ot.estado !== Status.TERMINADA);
    } else {
      baseList = ots.filter(ot => ot.estado === Status.TERMINADA);
    }

    return baseList.filter(ot => {
      // Secondary Filters (only for active tab typically, but good to have)
      const matchesFilter = filter === 'TODAS' ||
        (filter === 'URGENTES' && ot.prioridad === Priority.URGENTE) ||
        (filter === 'PROCESO' && ot.estado === Status.EN_PROCESO) ||
        (filter === 'PENDIENTES' && ot.estado === Status.PENDIENTE_INGRESO);

      const search = searchQuery.toLowerCase();
      const matchesSearch = ot.patente.toLowerCase().includes(search) ||
        ot.cliente.toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    }).sort((a, b) => {
      // Sort logic
      if (activeTab === 'history') {
        // Sort by ID descend (newest first assuming ID correlates or just flip)
        return b.id_ot.localeCompare(a.id_ot);
      }
      const priorityWeight = { [Priority.URGENTE]: 0, [Priority.ALTA]: 1, [Priority.MEDIA]: 2, [Priority.BAJA]: 3 };
      return priorityWeight[a.prioridad] - priorityWeight[b.prioridad];
    });
  }, [ots, filter, searchQuery, activeTab]);

  // --- IMPERSONATION LOGIC ---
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
    <div className="min-h-screen bg-slate-50 relative">

      {/* HEADER / TOP BAR */}
      <div className="sticky top-0 z-40 px-4 py-4 flex justify-between items-center bg-slate-50/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          {/* Hamburger Menu Button */}
          <button onClick={() => setIsDrawerOpen(true)} className="p-3 bg-white shadow-md border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all active:scale-95">
            <svg className="w-6 h-6 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>
        </div>

        {/* Create Button (Floating Action Button style in mobile, regular in desktop) */}
        <button
          onClick={onCreateClick}
          className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-200 hover:shadow-xl hover:bg-blue-700 active:scale-95 transition-all flex items-center gap-2"
        >
          <span className="text-xl leading-none">+</span> <span className="hidden sm:inline">Nueva Orden</span>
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

              {/* User Profile */}
              <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/10">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-xl font-black border-2 border-slate-800 shadow-lg">
                  {currentUser.nombre.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-lg leading-tight">{currentUser.nombre}</p>
                  <p className="text-[10px] uppercase font-black text-blue-400 tracking-widest">{currentUser.rol}</p>
                </div>
              </div>

              {/* Menu Items */}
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

                <button
                  onClick={() => { setShowUserManagement(true); setIsDrawerOpen(false); }}
                  className="w-full text-left p-4 rounded-xl hover:bg-white/10 transition-all flex items-center gap-4 group"
                >
                  <span className="p-2 bg-blue-600/20 text-blue-400 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                  </span>
                  <span className="font-bold text-slate-300 group-hover:text-white">Gestionar Equipo</span>
                </button>

                {/* Future Config Items */}
                <button className="w-full text-left p-4 rounded-xl hover:bg-white/10 transition-all flex items-center gap-4 group opacity-50 cursor-not-allowed">
                  <span className="p-2 bg-slate-700/50 text-slate-400 rounded-lg">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  </span>
                  <span className="font-bold text-slate-500">Configuración (Próx)</span>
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

      <div className="p-4 sm:p-8 space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto">

        {/* KPI Header - Simplified (Hidden in History Mode or maybe keep small) */}
        {activeTab === 'active' && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Simple Stats Cards */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-3xl font-black text-slate-800">{stats.abiertas}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Abiertas</p>
            </div>
            <div className="bg-yellow-50 p-5 rounded-2xl border border-yellow-100 shadow-sm">
              <p className="text-3xl font-black text-yellow-700">{stats.proceso}</p>
              <p className="text-[10px] font-bold text-yellow-600/70 uppercase tracking-widest">En Proceso</p>
            </div>
            <div className="bg-red-50 p-5 rounded-2xl border border-red-100 shadow-sm">
              <p className="text-3xl font-black text-red-700">{stats.urgentes}</p>
              <p className="text-[10px] font-bold text-red-600/70 uppercase tracking-widest">Urgentes</p>
            </div>
            {/* Mini Load Balance */}
            <div className="bg-slate-900 p-4 rounded-2xl shadow-lg text-white max-h-32 overflow-y-auto">
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Carga</p>
              {Object.entries(stats.mecanicos).map(([name, count]: any) => (
                <div key={name} className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold text-slate-300 truncate w-20">{name}</span>
                  <span className="text-[9px] font-black">{count}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TABS & FILTERS */}
        <div className="space-y-4">
          {/* Main Tabs */}
          <div className="flex p-1 bg-slate-200/50 rounded-2xl w-full sm:w-fit">
            <button
              onClick={() => setActiveTab('active')}
              className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'active' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Activas
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Terminadas (Historial)
            </button>
          </div>

          {/* Controls Bar */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="relative w-full lg:w-96 group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </span>
              <input
                type="text"
                placeholder="Buscar patente, cliente..."
                className="w-full bg-white border border-slate-200 p-4 pl-12 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {activeTab === 'active' && (
              <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full lg:w-auto">
                {['TODAS', 'URGENTES', 'PROCESO'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap ${filter === f ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-400'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* OT Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
          {filteredOts.length > 0 ? (
            filteredOts.map(ot => (
              <div key={ot.id_ot} className={`${activeTab === 'history' ? 'opacity-80 grayscale hover:grayscale-0' : ''} transition-all`}>
                <OTCard ot={ot} onClick={() => onOTClick(ot)} />
              </div>
            ))
          ) : (
            <div className="col-span-full py-32 text-center">
              <span className="text-4xl grayscale opacity-30 block mb-4">📭</span>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">No hay órdenes en esta vista</p>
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
