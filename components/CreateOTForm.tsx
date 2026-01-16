
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Priority, OT, User, Status } from '../types';
import { VEHICLE_TYPES, COMMON_JOBS, PRIORITY_COLORS } from '../constants';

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
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Partial<OT>>({
    cliente: '',
    patente: '', // Optional now
    prioridad: Priority.MEDIA,
    estado: Status.PENDIENTE_INGRESO,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const [selectedVehicleType, setSelectedVehicleType] = useState('');
  const [otherVehicleDetail, setOtherVehicleDetail] = useState('');
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [otherJob, setOtherJob] = useState('');
  const [isListening, setIsListening] = useState(false);

  const suggestionsRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const CREATE_OT_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c4ef0b9d-4bdd-4592-a90f-a9803a8a20d4';

  // --- SPEECH RECOGNITION SETUP ---
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'es-AR';
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setOtherJob(prev => {
          // Capitalize first letter
          const cleanTranscript = transcript.charAt(0).toUpperCase() + transcript.slice(1);
          return prev ? `${prev} ${cleanTranscript}.` : `${cleanTranscript}.`;
        });
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // --- DEBOUNCE & CLIENT SEARCH ---
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const filteredClientes = useMemo(() => {
    const query = debouncedSearchTerm.trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (query.length < 1) return [];

    const searchWords = query.split(/\s+/);

    return clientesSugeridos
      .filter(c => {
        const clienteNorm = String(c).toLowerCase()
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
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

  // --- FORM LOGIC ---

  const toggleJob = (job: string) => {
    setSelectedJobs(prev => {
      const newSelection = prev.includes(job) ? prev.filter(j => j !== job) : [...prev, job];

      // Append to description automatically if added
      if (!prev.includes(job)) {
        setOtherJob(current => current ? `${current} - ${job}` : `- ${job}`);
      }
      return newSelection;
    });
  };

  const toggleMecanico = (nombre: string) => {
    const current = formData.mecanico_asignado || [];
    const isSelected = current.includes(nombre);
    const newSelection = isSelected
      ? current.filter(n => n !== nombre)
      : [...current, nombre];

    setFormData(prev => ({ ...prev, mecanico_asignado: newSelection }));
  };

  const handleSubmit = async () => {
    const finalVehicle = selectedVehicleType === 'Otro'
      ? (otherVehicleDetail.trim() ? `OTRO: ${otherVehicleDetail}` : 'OTRO')
      : selectedVehicleType;

    let finalJobs = otherJob.trim();
    if (!finalJobs && selectedJobs.length > 0) {
      finalJobs = selectedJobs.join(', ');
    }

    // Validation: Patente removed from required list
    if (!formData.cliente || !selectedVehicleType || !finalJobs || (formData.mecanico_asignado?.length === 0)) {
      alert("Faltan campos obligatorios (*)");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(CREATE_OT_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          vehiculo: finalVehicle,
          trabajo: finalJobs,
          mecanico_asignado: formData.mecanico_asignado?.join(', '),
          fecha_inicio: new Date().toLocaleDateString('es-AR'),
          estado: Status.PENDIENTE_INGRESO,
          creado_por: 'Admin App'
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

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  // --- RENDERS ---

  // STEP 1: VEHICLE TYPE
  const renderStep1 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter text-center">Tipo de Vehículo</h3>
      <div className="grid grid-cols-2 gap-4">
        {VEHICLE_TYPES.map(type => (
          <button
            key={type}
            onClick={() => { setSelectedVehicleType(type); nextStep(); }}
            className={`p-6 rounded-2xl border-2 font-black uppercase text-sm tracking-widest transition-all ${selectedVehicleType === type ? 'bg-blue-600 border-blue-600 text-white shadow-xl scale-105' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-400 hover:text-blue-600'}`}
          >
            {type}
          </button>
        ))}
      </div>
      <div className="flex justify-center mt-4">
        <button onClick={onCancel} className="text-red-400 font-bold uppercase text-xs hover:text-red-600">Cancelar</button>
      </div>
    </div>
  );

  // STEP 2: PRIORITY
  const renderStep2 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter text-center">Prioridad</h3>
      <div className="grid grid-cols-1 gap-3">
        {Object.values(Priority).map(p => (
          <button
            key={p}
            onClick={() => { setFormData({ ...formData, prioridad: p }); nextStep(); }}
            className={`p-6 rounded-2xl border-2 font-black uppercase text-lg tracking-widest transition-all flex justify-between items-center ${formData.prioridad === p ? 'ring-4 ring-offset-2 ring-slate-200 transform scale-[1.02]' : 'opacity-90 hover:opacity-100'
              } ${PRIORITY_COLORS[p]}`}
          >
            <span>{p}</span>
            {formData.prioridad === p && <span>✓</span>}
          </button>
        ))}
      </div>
      <button onClick={prevStep} className="w-full py-4 text-slate-400 font-bold uppercase text-xs">← Volver</button>
    </div>
  );

  // STEP 3: DETAILS
  const renderStep3 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300 max-h-[75vh] overflow-y-auto custom-scrollbar pb-10">
      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter text-center">Detalles</h3>

      <div className="space-y-5">

        {/* If 'Otro' vehicle, show detail input */}
        {selectedVehicleType === 'Otro' && (
          <div className="bg-white p-4 rounded-2xl border border-blue-200 ring-2 ring-blue-50 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-sm">
            <label className="block text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Especifique Vehículo *</label>
            <input
              autoFocus
              type="text"
              className="w-full text-xl font-black text-slate-900 uppercase placeholder:text-slate-300 outline-none"
              placeholder="Ej: Tractor, Grúa, etc."
              value={otherVehicleDetail}
              onChange={e => setOtherVehicleDetail(e.target.value)}
            />
          </div>
        )}

        {/* Patente input */}
        <div className="bg-white p-4 rounded-2xl border border-slate-300 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-sm">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Patente (Opcional)</label>
          <input
            type="text"
            className="w-full text-3xl font-black text-slate-900 uppercase placeholder:text-slate-200 outline-none text-center tracking-widest"
            placeholder="AA 123 BB"
            value={formData.patente}
            onChange={e => setFormData({ ...formData, patente: e.target.value.toUpperCase() })}
          />
        </div>

        {/* Cliente Typehead */}
        <div className="relative" ref={suggestionsRef}>
          <div className="bg-white p-4 rounded-2xl border border-slate-300 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-sm">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cliente *</label>
            <input
              type="text"
              className="w-full text-lg font-bold text-slate-800 outline-none"
              placeholder="Buscar o escribir nuevo..."
              value={formData.cliente}
              onFocus={() => { if (formData.cliente) setShowClientSuggestions(true); }}
              onChange={e => {
                const val = e.target.value;
                setFormData({ ...formData, cliente: val });
                setSearchTerm(val);
                setShowClientSuggestions(true);
              }}
            />
            <div className="absolute right-6 top-1/2 mt-2 -translate-y-1/2 flex items-center gap-3 pointer-events-none">
              {(isLoadingClientes || searchTerm !== debouncedSearchTerm) && (
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              )}
            </div>
          </div>
          {showClientSuggestions && (formData.cliente?.length || 0) > 0 && (
            <div className="absolute z-[100] w-full mt-2 bg-white border-2 border-blue-500 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.2)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {filteredClientes.length > 0 ? (
                <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
                  {filteredClientes.map((cliente, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="w-full text-left px-6 py-4 hover:bg-blue-50 border-b border-slate-50 flex items-center gap-3 group"
                      onClick={() => {
                        setFormData({ ...formData, cliente });
                        setSearchTerm(cliente);
                        setShowClientSuggestions(false);
                      }}
                    >
                      <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-500">{cliente.charAt(0)}</span>
                      <span className="font-bold text-sm text-slate-700 uppercase">{cliente}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center">
                  <p className="text-xs text-slate-400 mb-2">No encontrado</p>
                  <button onClick={() => setShowClientSuggestions(false)} className="px-4 py-2 bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase">Usar "{formData.cliente}"</button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Trabajo Section */}
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Trabajos (Tocar para agregar)</label>
          <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {COMMON_JOBS.slice(0, 8).map(job => (
              <button
                key={job}
                type="button"
                onClick={() => toggleJob(job)}
                className={`whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-bold uppercase transition-all border ${selectedJobs.includes(job) ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-400'}`}
              >
                {selectedJobs.includes(job) ? '✓ ' : '+ '}{job}
              </button>
            ))}
          </div>

          <div className="relative mt-2">
            <div className={`bg-white p-4 rounded-2xl border transition-all ${isListening ? 'border-red-400 ring-4 ring-red-100' : 'border-slate-300 focus-within:ring-4 focus-within:ring-blue-100'}`}>
              <textarea
                rows={3}
                className="w-full font-bold text-slate-700 outline-none resize-none placeholder:text-slate-300 text-sm bg-transparent"
                placeholder="Detalle los trabajos a realizar..."
                value={otherJob}
                onChange={e => setOtherJob(e.target.value)}
              />
              <button
                type="button"
                onClick={toggleMic}
                className={`absolute right-3 bottom-3 p-3 rounded-xl transition-all shadow-sm flex items-center gap-2 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 text-slate-400 hover:bg-blue-100 hover:text-blue-600'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                {isListening && <span className="text-[10px] font-black uppercase">Escuchando...</span>}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4 pt-4 pb-20">
        <button onClick={prevStep} className="flex-1 py-4 bg-slate-100 rounded-xl font-bold text-slate-500 uppercase text-xs">Volver</button>
        <button
          onClick={nextStep}
          disabled={
            !formData.cliente ||
            (!otherJob && selectedJobs.length === 0) ||
            (selectedVehicleType === 'Otro' && !otherVehicleDetail.trim())
          }
          className={`flex-1 py-4 bg-slate-900 text-white rounded-xl font-black uppercase text-xs tracking-widest shadow-lg ${(!formData.cliente || (!otherJob && selectedJobs.length === 0) || (selectedVehicleType === 'Otro' && !otherVehicleDetail.trim()))
              ? 'opacity-50'
              : 'hover:scale-105 active:scale-95'}`}
        >
          Siguiente
        </button>
      </div>
    </div>
  );

  // STEP 4: ASSIGN
  const renderStep4 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter text-center">Asignar Mecánico</h3>

      <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto">
        {mecanicos.map(m => (
          <button
            key={m.id}
            onClick={() => toggleMecanico(m.nombre)}
            className={`p-4 rounded-xl border-2 text-center transition-all ${formData.mecanico_asignado?.includes(m.nombre) ? 'border-blue-500 bg-blue-50' : 'border-slate-100 bg-white'}`}
          >
            <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center font-black mb-2 ${formData.mecanico_asignado?.includes(m.nombre) ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
              {m.nombre.charAt(0)}
            </div>
            <p className={`font-bold text-xs uppercase ${formData.mecanico_asignado?.includes(m.nombre) ? 'text-blue-700' : 'text-slate-600'}`}>{m.nombre}</p>
          </button>
        ))}
      </div>

      <div className="flex gap-4 pt-4 border-t border-slate-100">
        <button onClick={prevStep} className="flex-1 py-4 bg-slate-100 rounded-xl font-bold text-slate-500 uppercase text-xs">Volver</button>
        <button
          onClick={handleSubmit}
          className="flex-[2] py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-black uppercase text-sm tracking-widest shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all"
        >
          {isSubmitting ? 'Creando...' : 'CONFIRMAR OT'}
        </button>
      </div>
    </div>
  );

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

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-10 space-y-10">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </div>

      </div>
    </div>
  );
};

export default CreateOTForm;
