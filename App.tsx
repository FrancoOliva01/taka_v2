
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
  const [selectedOT, setSelectedOT] = useState<OT | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);

  const GET_DATA_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c5771805-8443-4d72-af1b-e855eaaeff9e';
  const UPDATE_OT_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/83d3f040-5bec-4441-b16c-089f29407696';

  const fetchOTs = useCallback(async (isRetry = false) => {
    if (!isRetry) {
      setIsLoading(true);
      setError(null);
    }
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000); 
      
      const url = `${GET_DATA_WEBHOOK}?t=${Date.now()}&r=${Math.random()}`;

      const response = await fetch(url, { 
        method: 'GET',
        signal: controller.signal,
        headers: { 
          'Accept': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        },
        mode: 'cors',
        credentials: 'omit'
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Servidor respondió con código ${response.status}`);
      }

      const data = await response.json();
      
      if (Array.isArray(data)) {
        const normalizedData = data.map((item: any) => ({
          id_ot: String(item.id_ot || item.ID || item['ID'] || item.row_number || Math.floor(Math.random() * 10000)),
          cliente: item.cliente || item['Cliente'] || 'Sin Cliente',
          vehiculo: item.vehiculo || item['Vehículo'] || 'Sin Vehículo',
          patente: item.patente || item['Patente'] || 'S/P',
          trabajo: item.trabajo || item['Trabajo'] || 'Sin detalle',
          prioridad: (item.prioridad || item['Prioridad'] || Priority.MEDIA) as Priority,
          estado: (item.estado || item['Estado'] || Status.ABIERTA) as Status,
          mecanico_asignado: item.mecanico_asignado || item['Mecánico Asignado'] || item['mecanico'] || '',
          fecha_inicio: item.fecha_inicio || item['Fecha de Inicio'] || new Date().toLocaleDateString('es-AR'),
          fecha_fin: item.fecha_fin || item['Fecha de Fin'] || '',
          observaciones: item.observaciones || item['Observaciones'] || ''
        }));
        setOts(normalizedData);
        setError(null);
        retryCountRef.current = 0;
      } else {
        setOts([]);
      }
    } catch (err: any) {
      console.error("Fetch Error:", err);
      if (retryCountRef.current < 1) {
        retryCountRef.current++;
        setTimeout(() => fetchOTs(true), 1500);
        return;
      }
      let mensajeError = "No se pudo conectar con el servidor.";
      if (err.name === 'AbortError') mensajeError = "Tiempo de espera agotado.";
      else if (err.message.includes('Failed to fetch')) mensajeError = "Error de conexión/CORS.";
      setError(mensajeError);
    } finally {
      if (!isRetry) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchOTs();
      const interval = setInterval(() => fetchOTs(true), 120000);
      return () => clearInterval(interval);
    }
  }, [currentUser, fetchOTs]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setView('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedOT(null);
    setView('dashboard');
    setOts([]);
  };

  const handleCreateOTSuccess = () => {
    setView('dashboard');
    setTimeout(() => fetchOTs(), 2000); 
  };

  const navigateToDetail = (ot: OT) => {
    setSelectedOT(ot);
    setView('detail');
  };

  const handleUpdateOT = async (updatedOT: OT, avanceData?: any) => {
    setIsLoading(true);
    try {
      const response = await fetch(UPDATE_OT_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        body: JSON.stringify({
          id_ot: updatedOT.id_ot,
          nuevo_estado: updatedOT.estado,
          usuario_accion: currentUser?.nombre,
          ...avanceData,
          fecha_actualizacion: new Date().toLocaleString('es-AR')
        }),
      });
      if (response.ok) {
        await fetchOTs();
        setView('dashboard');
        setSelectedOT(null);
      } else {
        alert("Error al actualizar la OT.");
      }
    } catch (e) {
      alert("Error de red.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentUser) return <Login onLogin={handleLogin} users={USERS} />;

  const filterMecanicoOts = (allOts: OT[]) => {
    return allOts.filter(ot => {
      const asignados = String(ot.mecanico_asignado).split(',').map(s => s.trim());
      return asignados.includes(currentUser.nombre);
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-slate-900 text-white p-4 sticky top-0 z-50 flex justify-center shadow-lg">
        <div className="w-full max-w-5xl flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 p-2 rounded-xl">
               <h1 className="text-xl font-black tracking-tighter text-white">TT</h1>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold leading-none">TruckTrack</h1>
              <p className="text-[10px] text-blue-400 uppercase font-black mt-1">
                {isLoading ? 'Sincronizando...' : 'Conectado'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => fetchOTs()} 
              disabled={isLoading} 
              className={`p-3 bg-slate-800 rounded-xl border border-slate-700 transition-all active:scale-90 ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-700'}`}
              title="Refrescar datos"
            >
              <svg className={`w-5 h-5 text-blue-400 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
            <button onClick={handleLogout} className="p-3 bg-red-950/30 text-red-500 rounded-xl border border-red-900/50 hover:bg-red-900/40 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="bg-amber-600 text-white p-2 text-[10px] sm:text-xs font-black text-center uppercase tracking-widest z-40 animate-pulse">
          ⚠️ {error}
        </div>
      )}

      <main className="flex-1 flex justify-center p-0 sm:p-4">
        <div className="w-full max-w-5xl bg-slate-50 sm:rounded-[2rem] sm:border border-slate-200 overflow-hidden flex flex-col shadow-inner relative">
          <div className="flex-1 overflow-y-auto pb-24 custom-scrollbar">
            {isLoading && ots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Obteniendo Órdenes de Trabajo...</p>
              </div>
            ) : (
              <>
                {currentUser.rol === UserRole.ADMIN && (
                  <AdminDashboard 
                    ots={ots} 
                    onCreateClick={() => setView('create')} 
                    onOTClick={navigateToDetail} 
                    onRefresh={() => fetchOTs()}
                    isLoading={isLoading}
                  />
                )}
                {currentUser.rol === UserRole.MECANICO && (
                  <MecanicoDashboard 
                    ots={filterMecanicoOts(ots)} 
                    onOTClick={navigateToDetail} 
                    onRefresh={() => fetchOTs()}
                    isLoading={isLoading}
                  />
                )}
                
                {/* Modales sobre el contenido principal */}
                {view === 'create' && (
                  <CreateOTForm 
                    onCancel={() => setView('dashboard')} 
                    onSubmit={handleCreateOTSuccess} 
                    mecanicos={USERS.filter(u => u.rol === UserRole.MECANICO)} 
                  />
                )}
                
                {view === 'detail' && selectedOT && (
                  <div className="absolute inset-0 bg-slate-50 z-20">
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

      {view === 'dashboard' && currentUser.rol === UserRole.ADMIN && !isLoading && (
        <div className="fixed bottom-6 right-6 z-40">
          <button onClick={() => setView('create')} className="flex items-center gap-3 bg-blue-600 text-white font-black p-5 rounded-3xl shadow-2xl border-4 border-white transition-all active:scale-95 hover:bg-blue-700">
            <span className="text-3xl leading-none">+</span>
            <span className="uppercase tracking-widest text-sm">Nueva OT</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
