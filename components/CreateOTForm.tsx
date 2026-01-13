
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Priority, OT, User, Status } from '../types';
import { VEHICLE_TYPES, COMMON_JOBS } from '../constants';

interface CreateOTFormProps {
  onCancel: () => void;
  onSubmit: () => void;
  mecanicos: User[];
  clientesSugeridos: string[];
  isLoadingClientes?: boolean;
}

const CreateOTForm: React.FC<CreateOTFormProps> = ({ 
  onCancel, 
  onSubmit, 
  mecanicos, 
  clientesSugeridos,
  isLoadingClientes 
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMecanicos, setSelectedMecanicos] = useState<string[]>([]);
  const [formData, setFormData] = useState<Partial<OT>>({
    cliente: '',
    patente: '',
    prioridad: Priority.MEDIA,
    estado: Status.PENDIENTE_INGRESO,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const [selectedVehicleType, setSelectedVehicleType] = useState('');
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [otherVehicle, setOtherVehicle] = useState('');
  const [otherJob, setOtherJob] = useState('');
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Debounce logic: Actualiza el término de búsqueda real 300ms después de que el usuario deja de escribir
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Filtrado Robusto con lógica de búsqueda flexible (Fuzzy-ish)
  const filteredClientes = useMemo(() => {
    const query = debouncedSearchTerm.trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    if (query.length < 1) return [];

    // Dividimos la búsqueda en palabras para permitir búsqueda flexible (ej: "taka elastico" encuentra "Elasticos Taka")
    const searchWords = query.split(/\s+/);

    return clientesSugeridos
      .filter(c => {
        const clienteNorm = String(c).toLowerCase()
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        
        // El cliente debe contener TODAS las palabras de la búsqueda en cualquier orden
        return searchWords.every(word => clienteNorm.includes(word));
      })
      .slice(0, 12);
  }, [debouncedSearchTerm, clientesSugeridos]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowClientSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleJob = (job: string) => {
    setSelectedJobs(prev => 
      prev.includes(job) ? prev.filter(j => j !== job) : [...prev, job]
    );
  };

  const toggleMecanico = (nombre: string) => {
    setSelectedMecanicos(prev => 
      prev.includes(nombre) ? prev.filter(n => n !== nombre) : [...prev, nombre]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalVehicle = selectedVehicleType === 'Otro' ? `OTRO: ${otherVehicle}` : selectedVehicleType;
    let finalJobs = selectedJobs.filter(j => j !== 'Otro').join(', ');
    if (selectedJobs.includes('Otro')) finalJobs += (finalJobs ? ' | ' : '') + otherJob;

    if (!formData.cliente || !selectedVehicleType || (selectedJobs.length === 0 && !otherJob) || selectedMecanicos.length === 0) {
      alert("Faltan campos obligatorios (*)");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c4ef0b9d-4bdd-4592-a90f-a9803a8a20d4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          vehiculo: finalVehicle,
          trabajo: finalJobs,
          mecanico_asignado: selectedMecanicos.join(', '),
          fecha_inicio: new Date().toLocaleDateString('es-AR')
        }),
      });
      if (response.ok) {
        alert("¡OT Creada con éxito!");
        onSubmit();
      } else {
        alert("Error al guardar en el servidor");
      }
    } catch (error) {
      alert('Error de red. Verifique su conexión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4 bg-slate-900/80 backdrop-blur-sm">
      <div className="bg-slate-50 w-full max-w-5xl h-full sm:h-[95vh] sm:rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 duration-500">
        
        <header className="bg-white border-b border-slate-200 p-6 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4"></path></svg>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 uppercase tracking-tighter">Nueva Orden</h2>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isLoadingClientes ? 'bg-orange-500 animate-pulse' : 'bg-green-500'}`}></span>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                  {isLoadingClientes ? 'Actualizando base de datos...' : `Empresas y Particulares: ${clientesSugeridos.length}`}
                </p>
              </div>
            </div>
          </div>
          <button onClick={onCancel} className="p-3 bg-slate-100 hover:bg-red-100 hover:text-red-500 text-slate-400 rounded-2xl transition-all">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-10 space-y-10">
          
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200"></div>
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">1. Identificación</h3>
              <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 relative" ref={suggestionsRef}>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-2 ml-1 tracking-widest">Buscador de Razón Social / Particular *</label>
                <div className="relative group">
                  <input 
                    required
                    type="text" 
                    autoComplete="off"
                    className="w-full bg-white border-2 border-slate-100 p-5 rounded-2xl focus:border-blue-500 focus:bg-blue-50/50 outline-none transition-all font-bold text-slate-800 shadow-sm text-lg"
                    placeholder="Escriba Empresa o Nombre..."
                    value={formData.cliente}
                    onFocus={() => { if (formData.cliente) setShowClientSuggestions(true); }}
                    onChange={e => {
                      const val = e.target.value;
                      setFormData({...formData, cliente: val});
                      setSearchTerm(val);
                      setShowClientSuggestions(true);
                    }}
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-3">
                    {(isLoadingClientes || searchTerm !== debouncedSearchTerm) && (
                      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                  </div>
                </div>

                {showClientSuggestions && (formData.cliente?.length || 0) > 0 && (
                  <div className="absolute z-[100] w-full mt-2 bg-white border-2 border-blue-500 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.2)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    {filteredClientes.length > 0 ? (
                      <div className="max-h-[350px] overflow-y-auto custom-scrollbar">
                        <div className="bg-blue-600 px-6 py-3 text-[10px] font-black text-white uppercase tracking-widest flex justify-between items-center">
                          <span>Resultados ({filteredClientes.length})</span>
                          <span className="text-[9px] opacity-70">Búsqueda flexible activa</span>
                        </div>
                        {filteredClientes.map((cliente, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="w-full text-left px-6 py-5 hover:bg-blue-50 border-b border-slate-50 last:border-0 transition-all flex items-center justify-between group"
                            onClick={() => {
                              setFormData({...formData, cliente});
                              setSearchTerm(cliente);
                              setShowClientSuggestions(false);
                            }}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-slate-100 group-hover:bg-blue-100 rounded-xl flex items-center justify-center text-xs font-black text-slate-500 group-hover:text-blue-600 transition-colors uppercase">
                                {cliente.charAt(0)}
                              </div>
                              <span className="font-bold text-sm uppercase tracking-tight text-slate-700 group-hover:text-blue-700">{cliente}</span>
                            </div>
                            <svg className="w-5 h-5 text-slate-200 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7"></path></svg>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center bg-slate-50">
                        {searchTerm === debouncedSearchTerm ? (
                          <>
                            <p className="text-lg font-black text-slate-800 mb-1 italic">"{formData.cliente}"</p>
                            <p className="text-sm font-medium text-slate-500 mb-4 leading-relaxed">No encontrado en registros</p>
                            <button 
                              type="button"
                              className="px-8 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black transition-all shadow-lg"
                              onClick={() => setShowClientSuggestions(false)}
                            >
                              Confirmar como Nuevo Cliente
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center justify-center gap-3 py-4">
                            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Buscando...</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-2 ml-1 tracking-widest">Patente / Dominio</label>
                <input 
                  type="text" 
                  className="w-full bg-white border-2 border-slate-100 p-5 rounded-2xl focus:border-blue-500 outline-none transition-all font-mono font-bold text-center text-2xl tracking-[0.2em] uppercase text-slate-700 shadow-sm"
                  placeholder="ABC 123"
                  value={formData.patente}
                  onChange={e => setFormData({...formData, patente: e.target.value.toUpperCase()})}
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-[10px] font-black text-slate-500 uppercase ml-1 tracking-widest">Tipo de Vehículo *</label>
              <div className="flex flex-wrap gap-3">
                {VEHICLE_TYPES.map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedVehicleType(type)}
                    className={`px-8 py-4 rounded-2xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${selectedVehicleType === type ? 'bg-slate-900 border-slate-900 text-white shadow-xl scale-105' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-300'}`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200"></div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">2. Logística</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>

              <div className="space-y-4">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Prioridad *</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(Priority).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormData({...formData, prioridad: p})}
                      className={`p-4 rounded-2xl border-2 transition-all font-black text-[10px] uppercase ${formData.prioridad === p ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-400'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Personal Asignado *</label>
                <div className="flex flex-wrap gap-2">
                  {mecanicos.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMecanico(m.nombre)}
                      className={`px-5 py-3 rounded-xl border-2 transition-all font-bold text-[10px] uppercase flex items-center gap-2 ${selectedMecanicos.includes(m.nombre) ? 'bg-green-600 border-green-600 text-white shadow-md' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'}`}
                    >
                      {m.nombre}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200"></div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">3. Estado inicial</h3>
                <div className="h-px flex-1 bg-slate-200"></div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {[Status.PENDIENTE_INGRESO, Status.INGRESADO, Status.ABIERTA].map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFormData({...formData, estado: st})}
                    className={`p-5 rounded-[1.5rem] border-2 text-left transition-all flex items-center justify-between ${formData.estado === st ? 'border-blue-600 bg-blue-50 text-blue-700 font-black' : 'border-slate-100 bg-white text-slate-400'}`}
                  >
                    <span className="text-xs uppercase tracking-widest">{st}</span>
                    <div className={`w-4 h-4 rounded-full border-2 ${formData.estado === st ? 'bg-blue-600 border-blue-600 shadow-sm' : 'border-slate-200'}`}></div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-6 pb-20">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200"></div>
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">4. Trabajos</h3>
              <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {COMMON_JOBS.map(job => (
                <button
                  key={job}
                  type="button"
                  onClick={() => toggleJob(job)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all flex items-start gap-4 ${selectedJobs.includes(job) ? 'bg-blue-600 border-blue-600 text-white shadow-xl' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'}`}
                >
                  <div className={`mt-1 w-4 h-4 rounded-md border-2 shrink-0 ${selectedJobs.includes(job) ? 'bg-white border-white' : 'border-slate-200'}`}></div>
                  <span className="text-[11px] font-bold uppercase leading-tight">{job}</span>
                </button>
              ))}
            </div>

            {(selectedJobs.includes('Otro') || selectedJobs.length === 0) && (
              <textarea 
                required
                className="w-full bg-white border-2 border-slate-100 p-6 rounded-[2rem] outline-none text-base font-bold text-slate-700 shadow-inner min-h-[150px] focus:border-blue-500 transition-all"
                placeholder="Escriba aquí los detalles del trabajo solicitado..."
                value={otherJob}
                onChange={e => setOtherJob(e.target.value)}
              />
            )}
          </section>
        </form>

        <footer className="shrink-0 p-6 sm:px-10 bg-white border-t border-slate-200">
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting} 
            className={`w-full group bg-blue-600 hover:bg-blue-700 text-white font-black py-7 rounded-3xl shadow-2xl shadow-blue-200 active:scale-95 transition-all text-xl uppercase tracking-[0.25em] flex items-center justify-center gap-5 ${isSubmitting ? 'opacity-50' : ''}`}
          >
            {isSubmitting ? 'GUARDANDO...' : 'CREAR NUEVA ORDEN →'}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default CreateOTForm;
