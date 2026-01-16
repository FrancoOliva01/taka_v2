
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, UserRole, OT, Status, Priority } from './types';
import { USERS } from './constants';
import { userService } from './services/UserService';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import MecanicoDashboard from './components/MecanicoDashboard';
import CreateOTForm from './components/CreateOTForm';
import OTDetail from './components/OTDetail';

const App: React.FC = () => {
  // User State Management via Service
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<'dashboard' | 'create' | 'detail'>('dashboard');
  const [ots, setOts] = useState<OT[]>([]);
  const [clientesBaseDatos, setClientesBaseDatos] = useState<string[]>([]);
  const [selectedOT, setSelectedOT] = useState<OT | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true); // Loading state for users
  const [isLoadingClientes, setIsLoadingClientes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const GET_DATA_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c5771805-8443-4d72-af1b-e855eaaeff9e';
  const UPDATE_OT_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/83d3f040-5bec-4441-b16c-089f29407696';
  const GET_CLIENTES_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/ccb66eb2-4099-4b42-8ea3-0e69747f4a5d';

  // Load Users on Mount
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const data = await userService.getAllUsers();
        setUsers(data);
      } catch (e) {
        console.error("Failed to load users", e);
      } finally {
        setIsLoadingUsers(false);
      }
    };
    loadUsers();
  }, []);

  const handleUpdateUserRole = async (userId: string, newRole: UserRole) => {
    // Optimistic Update
    const previousUsers = [...users];
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, rol: newRole } : u));

    try {
      await userService.updateUser(userId, { rol: newRole });
    } catch (e) {
      // Revert on error
      setUsers(previousUsers);
      alert("Error al actualizar usuario");
    }
  };

  const handleCreateUser = async (newUser: Omit<User, 'id'>) => {
    try {
      const createdUser = await userService.createUser(newUser);
      setUsers(prev => [...prev, createdUser]);
    } catch (e) {
      alert("Error al crear usuario");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser?.id) {
      alert("No puedes eliminarte a ti mismo");
      return;
    }
    const previousUsers = [...users];
    setUsers(prev => prev.filter(u => u.id !== userId));

    try {
      await userService.deleteUser(userId);
    } catch (e) {
      setUsers(previousUsers);
      alert("Error al eliminar usuario");
    }
  };

  const fetchClientesMaster = useCallback(async () => {
    setIsLoadingClientes(true);
    try {
      const response = await fetch(`${GET_CLIENTES_WEBHOOK}?t=${Date.now()}`);
      if (!response.ok) throw new Error("Error cargando clientes");
      const data = await response.json();

      let masterList: string[] = [];
      const extractNames = (items: any[]): string[] => {
        return items.flatMap(item => {
          if (typeof item === 'string') return [item];
          if (typeof item === 'object' && item !== null) {
            const potentialValues = [item.razon_social, item.razonSocial, item.cliente, item.nombre, item.Nombre, item.Cliente, item.Empresa, item.empresa];
            return potentialValues.filter(v => typeof v === 'string' && v.trim().length > 0);
          }
          return [];
        }).filter(Boolean) as string[];
      };

      if (Array.isArray(data)) masterList = extractNames(data);
      else if (data.clientes && Array.isArray(data.clientes)) masterList = extractNames(data.clientes);
      else if (data.data && Array.isArray(data.data)) masterList = extractNames(data.data);

      const cleanList = Array.from(new Set(masterList))
        .map(c => String(c).trim())
        .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

      setClientesBaseDatos(cleanList);
    } catch (err) {
      console.error("Error en fetchClientesMaster:", err);
    } finally {
      setIsLoadingClientes(false);
    }
  }, []);

  const fetchOts = useCallback(async (isRetry = false) => {
    if (!isRetry) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const response = await fetch(`${GET_DATA_WEBHOOK}?t=${Date.now()}`);
      const data = await response.json();
      const rawOts = Array.isArray(data) ? data : (data.ots || data.data || []);

      const normalizedOts = rawOts.map((item: any) => ({
        id_ot: String(item.id_ot || item.ID || item.row_number || Math.floor(Math.random() * 10000)),
        cliente: item.cliente || item['Cliente'] || 'Sin Cliente',
        vehiculo: item.vehiculo || item['Vehículo'] || 'Sin Vehículo',
        patente: item.patente || item['Patente'] || 'S/P',
        trabajo: item.trabajo || item['Trabajo'] || 'Sin detalle',
        prioridad: (item.prioridad || Priority.MEDIA) as Priority,
        estado: (item.estado || Status.ABIERTA) as Status,
        mecanico_asignado: item.mecanico_asignado || '',
        fecha_inicio: item.fecha_inicio || new Date().toLocaleDateString('es-AR'),
      }));

      setOts(normalizedOts);
    } catch (err) {
      setError("Error de conexión con el tablero.");
    } finally {
      if (!isRetry) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchOts();
      const interval = setInterval(() => fetchOts(true), 120000);
      return () => clearInterval(interval);
    }
  }, [currentUser, fetchOts]);

  const handleUpdateOT = async (updatedOT: OT, avanceData?: any) => {
    setIsLoading(true);
    try {
      const response = await fetch(UPDATE_OT_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_ot: updatedOT.id_ot,
          nuevo_estado: updatedOT.estado,
          usuario_accion: currentUser?.nombre,
          ...avanceData,
          fecha_actualizacion: new Date().toLocaleString('es-AR')
        }),
      });
      if (response.ok) {
        await fetchOts();
        if (view === 'detail') {
          setView('dashboard');
          setSelectedOT(null);
        }
      } else {
        alert("Error al actualizar.");
      }
    } catch (e) {
      alert("Error de red.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickStatusUpdate = async (ot: OT, nextStatus: Status) => {
    const updatedOT = { ...ot, estado: nextStatus };
    setOts(prev => prev.map(o => o.id_ot === ot.id_ot ? { ...o, estado: nextStatus } : o));

    await handleUpdateOT(updatedOT, {
      detalle_avance: `Trabajo iniciado por mecánico: ${currentUser?.nombre}`,
      nota_mecanico: 'Apertura de orden desde tablero móvil'
    });
  };

  const filterOtsForMecanico = useCallback((mecanicoNombre: string) => {
    if (!mecanicoNombre) return [];
    return ots.filter(ot => {
      const assigned = String(ot.mecanico_asignado || '').toLowerCase();
      const me = mecanicoNombre.toLowerCase().trim();
      return assigned.includes(me);
    });
  }, [ots]);

  const handleLogin = (user: User) => { setCurrentUser(user); setView('dashboard'); };
  const handleLogout = () => { setCurrentUser(null); setSelectedOT(null); setView('dashboard'); };
  const handleOpenCreateForm = () => { setView('create'); fetchClientesMaster(); };

  if (isLoadingUsers) return <div className="min-h-screen flex items-center justify-center bg-slate-100"><div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div></div>;

  if (!currentUser) return <Login onLogin={handleLogin} users={users} />;

  const isManagementRole = currentUser.rol === UserRole.ADMIN || currentUser.rol === UserRole.SUPERVISOR;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-100 via-zinc-100 to-indigo-50 font-sans text-slate-900 pb-20 sm:pb-0">
      <header className="fixed top-2 sm:top-6 left-2 sm:left-6 right-2 sm:right-6 z-50 rounded-2xl glass-dark p-3 sm:p-4 flex justify-center shadow-2xl transition-all duration-300 animate-fade-in-up">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-8 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/taka_logo.png"
              alt="TAKA Soluciones"
              className="h-12 w-auto object-contain hover:opacity-90 transition-opacity"
            />
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => fetchOts()} disabled={isLoading} className="p-2.5 sm:p-3 bg-slate-800/50 hover:bg-slate-700 rounded-xl transition-all active:scale-95 border border-white/10 group">
              <svg className={`w-5 h-5 text-blue-400 group-hover:text-blue-300 transition-colors ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
            <button onClick={handleLogout} className="p-2.5 sm:p-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl border border-red-500/20 transition-all active:scale-95">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up">
          <div className="bg-red-500/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-xl border border-red-400/50 flex items-center gap-3">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <span className="text-xs font-black uppercase tracking-widest">{error}</span>
          </div>
        </div>
      )}

      <main className="flex-1 flex justify-center pt-24 sm:pt-32 p-4 animate-fade-in">
        <div className="w-full max-w-7xl relative flex flex-col">
          <div className="flex-1 overflow-y-auto pb-24 custom-scrollbar">
            {isLoading && ots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest text-center tracking-[0.2em]">Cargando Sistema...</p>
              </div>
            ) : (
              <>
                {isManagementRole && view === 'dashboard' && (
                  <AdminDashboard
                    ots={ots}
                    onCreateClick={handleOpenCreateForm}
                    onOTClick={(ot) => { setSelectedOT(ot); setView('detail'); }}
                    onRefresh={() => fetchOts()}
                    isLoading={isLoading}
                    currentUser={currentUser}
                    users={users}
                    onUpdateUser={handleUpdateUserRole}
                    onCreateUser={handleCreateUser}
                    onDeleteUser={handleDeleteUser}
                    onLogout={handleLogout}
                  />
                )}
                {currentUser.rol === UserRole.MECANICO && view === 'dashboard' && (
                  <MecanicoDashboard
                    ots={filterOtsForMecanico(currentUser.nombre)}
                    onOTClick={(ot) => { setSelectedOT(ot); setView('detail'); }}
                    onRefresh={() => fetchOts()}
                    onUpdateStatus={handleQuickStatusUpdate}
                    isLoading={isLoading}
                  />
                )}
                {view === 'create' && (
                  <CreateOTForm
                    onCancel={() => setView('dashboard')}
                    onSubmit={() => { setView('dashboard'); fetchOts(); }}
                    mecanicos={users.filter(u => u.rol === UserRole.MECANICO)}
                    clientesSugeridos={clientesBaseDatos}
                    isLoadingClientes={isLoadingClientes}
                  />
                )}
                {view === 'detail' && selectedOT && (
                  <div className="absolute inset-0 bg-slate-50 z-20 overflow-y-auto">
                    <OTDetail
                      ot={selectedOT}
                      userRole={currentUser.rol}
                      onBack={() => setView('dashboard')}
                      onUpdate={handleUpdateOT}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {view === 'dashboard' && isManagementRole && (
        <div className="fixed bottom-6 right-6 z-40 animate-fade-in-up">
          <button onClick={handleOpenCreateForm} className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black p-5 pr-8 rounded-full shadow-2xl shadow-blue-500/40 border-4 border-white/20 transition-all active:scale-95 hover:scale-105 hover:from-blue-500 hover:to-indigo-500 group">
            <span className="bg-white/20 p-1 rounded-full"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg></span>
            <span className="uppercase tracking-widest text-sm group-hover:tracking-[0.2em] transition-all">Nueva OT</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
