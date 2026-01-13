
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, UserRole, OT, Status, Priority } from './types';
import { USERS } from './constants';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import MecanicoDashboard from './components/MecanicoDashboard';
import CreateOTForm from './components/CreateOTForm';
import OTDetail from './components/OTDetail';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<'dashboard' | 'create' | 'detail'>('dashboard');
  const [ots, setOts] = useState<OT[]>([]);
  const [clientesBaseDatos, setClientesBaseDatos] = useState<string[]>([]);
  const [selectedOT, setSelectedOT] = useState<OT | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingClientes, setIsLoadingClientes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const GET_DATA_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c5771805-8443-4d72-af1b-e855eaaeff9e';
  const UPDATE_OT_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/83d3f040-5bec-4441-b16c-089f29407696';
  const GET_CLIENTES_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/ccb66eb2-4099-4b42-8ea3-0e69747f4a5d';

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
      // Búsqueda más robusta: permite nombres parciales o dentro de listas separadas por coma
      return assigned.includes(me);
    });
  }, [ots]);

  const handleLogin = (user: User) => { setCurrentUser(user); setView('dashboard'); };
  const handleLogout = () => { setCurrentUser(null); setSelectedOT(null); setView('dashboard'); };
  const handleOpenCreateForm = () => { setView('create'); fetchClientesMaster(); };

  if (!currentUser) return <Login onLogin={handleLogin} users={USERS} />;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans text-slate-900">
      <header className="bg-slate-900 text-white p-4 sticky top-0 z-50 flex justify-center shadow-lg">
        <div className="w-full max-w-5xl flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-500/20">
               <h1 className="text-xl font-black tracking-tighter text-white">TT</h1>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold leading-none">TruckTrack</h1>
              <p className="text-[10px] text-blue-400 uppercase font-black mt-1">
                {currentUser.rol === UserRole.ADMIN ? 'Gestión Central' : `Operario: ${currentUser.nombre}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => fetchOts()} disabled={isLoading} className="p-3 bg-slate-800 rounded-xl hover:bg-slate-700 transition-all active:scale-90">
              <svg className={`w-5 h-5 text-blue-400 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
            <button onClick={handleLogout} className="p-3 bg-red-950/20 text-red-500 rounded-xl border border-red-900/30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </div>
      </header>

      {error && <div className="bg-red-600 text-white p-2 text-center text-[10px] font-black uppercase tracking-widest">⚠️ {error}</div>}

      <main className="flex-1 flex justify-center p-0 sm:p-4">
        <div className="w-full max-w-5xl bg-slate-50 sm:rounded-[2rem] sm:border border-slate-200 overflow-hidden flex flex-col shadow-inner relative">
          <div className="flex-1 overflow-y-auto pb-24 custom-scrollbar">
            {isLoading && ots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest text-center tracking-[0.2em]">Cargando Sistema...</p>
              </div>
            ) : (
              <>
                {currentUser.rol === UserRole.ADMIN && view === 'dashboard' && (
                  <AdminDashboard 
                    ots={ots} 
                    onCreateClick={handleOpenCreateForm} 
                    onOTClick={(ot) => { setSelectedOT(ot); setView('detail'); }} 
                    onRefresh={() => fetchOts()}
                    isLoading={isLoading}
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
                    mecanicos={USERS.filter(u => u.rol === UserRole.MECANICO)} 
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

      {view === 'dashboard' && currentUser.rol === UserRole.ADMIN && (
        <div className="fixed bottom-6 right-6 z-40">
          <button onClick={handleOpenCreateForm} className="flex items-center gap-3 bg-blue-600 text-white font-black p-5 rounded-3xl shadow-2xl border-4 border-white transition-all active:scale-95 hover:bg-blue-700">
            <span className="text-3xl leading-none">+</span>
            <span className="uppercase tracking-widest text-sm">Nueva OT</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
