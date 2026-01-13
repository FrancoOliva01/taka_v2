
import React, { useState } from 'react';
import { Priority, OT, User, Status } from '../types';
import { VEHICLE_TYPES, COMMON_JOBS } from '../constants';

interface CreateOTFormProps {
  onCancel: () => void;
  onSubmit: () => void;
  mecanicos: User[];
}

const CreateOTForm: React.FC<CreateOTFormProps> = ({ onCancel, onSubmit, mecanicos }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMecanicos, setSelectedMecanicos] = useState<string[]>([]);
  const [formData, setFormData] = useState<Partial<OT>>({
    cliente: '',
    patente: '',
    prioridad: Priority.MEDIA,
    estado: Status.PENDIENTE_INGRESO,
  });

  const [selectedVehicleType, setSelectedVehicleType] = useState('');
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [otherVehicle, setOtherVehicle] = useState('');
  const [otherJob, setOtherJob] = useState('');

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
    let jobsList = selectedJobs.filter(j => j !== 'Otro');
    let finalJobs = jobsList.join(', ');
    
    if (selectedJobs.includes('Otro')) {
      const extraDetail = otherJob ? ` (DETALLE: ${otherJob})` : ' (Otro sin especificar)';
      finalJobs += (finalJobs ? ' | ' : '') + extraDetail;
    }

    if (!formData.cliente || !selectedVehicleType || (selectedJobs.length === 0 && !otherJob) || selectedMecanicos.length === 0) {
      alert("Por favor completa los campos obligatorios (*) y asigna al menos un responsable");
      return;
    }

    setIsSubmitting(true);

    try {
      const CREATE_WEBHOOK_URL = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/c4ef0b9d-4bdd-4592-a90f-a9803a8a20d4';
      
      const response = await fetch(CREATE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente: formData.cliente,
          vehiculo: finalVehicle,
          patente: formData.patente || 'S/P',
          trabajo: finalJobs,
          prioridad: formData.prioridad,
          estado: formData.estado,
          mecanico_asignado: selectedMecanicos.join(', '),
          fecha_inicio: new Date().toLocaleDateString('es-AR'),
          timestamp: new Date().toISOString()
        }),
      });

      if (!response.ok) throw new Error(`Error en el servidor: ${response.status}`);

      alert("Órden creada exitosamente.");
      onSubmit();
      
    } catch (error) {
      console.error('Error al crear OT:', error);
      alert('Error al conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-slate-50 w-full max-w-5xl h-full sm:h-[90vh] sm:rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500">
        
        {/* Header Fijo */}
        <header className="bg-white border-b border-slate-200 p-5 sm:p-7 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="bg-slate-900 text-white p-2 rounded-xl">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 uppercase tracking-tighter">Nueva Orden de Trabajo</h2>
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase tracking-widest">Complete los datos del ingreso</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-all active:scale-90">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </header>

        {/* Cuerpo con Scroll */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-10 space-y-10">
          
          {/* SECCION 1: IDENTIFICACION */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-sm">1</span>
              <h3 className="font-black text-slate-700 uppercase tracking-wider text-sm">Identificación del Cliente y Vehículo</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1 tracking-widest">Nombre del Cliente *</label>
                <input 
                  required
                  type="text" 
                  className="w-full bg-white border-2 border-slate-100 p-4 rounded-2xl focus:border-blue-500 focus:ring-0 outline-none transition font-bold text-slate-800"
                  placeholder="Empresa o Particular"
                  value={formData.cliente}
                  onChange={e => setFormData({...formData, cliente: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1 tracking-widest">Patente / Dominio</label>
                <input 
                  type="text" 
                  className="w-full bg-white border-2 border-slate-100 p-4 rounded-2xl focus:border-blue-500 focus:ring-0 outline-none transition font-mono font-bold text-center text-xl tracking-widest uppercase text-slate-700"
                  placeholder="ABC 123"
                  value={formData.patente}
                  onChange={e => setFormData({...formData, patente: e.target.value.toUpperCase()})}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-3 ml-1 tracking-widest">Tipo de Vehículo *</label>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_TYPES.map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedVehicleType(type)}
                    className={`px-6 py-3 rounded-xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${selectedVehicleType === type ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {selectedVehicleType === 'Otro' && (
                <input 
                  required
                  type="text" 
                  className="w-full mt-3 bg-blue-50 border-2 border-blue-100 p-4 rounded-xl outline-none font-bold text-blue-900 animate-in slide-in-from-top-2"
                  placeholder="Especifique el tipo de vehículo..."
                  value={otherVehicle}
                  onChange={e => setOtherVehicle(e.target.value)}
                />
              )}
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* SECCION 2: GESTION OPERATIVA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-sm">2</span>
                <h3 className="font-black text-slate-700 uppercase tracking-wider text-sm">Asignación y Prioridad</h3>
              </div>
              
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-3 ml-1 tracking-widest">Prioridad de Trabajo *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.values(Priority).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormData({...formData, prioridad: p})}
                      className={`p-3 rounded-xl border-2 transition-all font-black text-[10px] uppercase tracking-widest ${formData.prioridad === p ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-3 ml-1 tracking-widest">Mecánicos Responsables *</label>
                <div className="flex flex-wrap gap-2">
                  {mecanicos.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMecanico(m.nombre)}
                      className={`px-4 py-3 rounded-xl border-2 transition-all font-bold text-[10px] uppercase flex items-center gap-2 ${selectedMecanicos.includes(m.nombre) ? 'bg-green-50 border-green-500 text-green-700 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}
                    >
                      <div className={`w-3 h-3 rounded-full ${selectedMecanicos.includes(m.nombre) ? 'bg-green-500' : 'bg-slate-200'}`}></div>
                      {m.nombre}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-2 invisible md:visible">
                <h3 className="font-black text-slate-700 uppercase tracking-wider text-sm">Estado de Ingreso</h3>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-3 ml-1 tracking-widest">Estado Actual del Vehículo *</label>
                <div className="space-y-2">
                  {[Status.PENDIENTE_INGRESO, Status.INGRESADO, Status.ABIERTA].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFormData({...formData, estado: st})}
                      className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${formData.estado === st ? 'border-blue-600 bg-blue-50' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                    >
                      <span className={`font-black text-xs uppercase tracking-widest ${formData.estado === st ? 'text-blue-700' : 'text-slate-500'}`}>{st}</span>
                      {formData.estado === st && <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px]">✓</div>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* SECCION 3: TRABAJOS (EL CORE) */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-sm">3</span>
              <h3 className="font-black text-slate-700 uppercase tracking-wider text-sm">Tareas y Trabajos Solicitados</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {COMMON_JOBS.map(job => (
                <button
                  key={job}
                  type="button"
                  onClick={() => toggleJob(job)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${selectedJobs.includes(job) ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-100' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'}`}
                >
                  <div className={`mt-0.5 min-w-[18px] h-[18px] rounded border-2 flex items-center justify-center transition-colors ${selectedJobs.includes(job) ? 'bg-white border-white text-blue-600' : 'border-slate-200 bg-slate-50'}`}>
                    {selectedJobs.includes(job) && <span className="text-[10px] font-black">✓</span>}
                  </div>
                  <span className={`text-[11px] font-bold leading-tight uppercase ${selectedJobs.includes(job) ? 'text-white' : 'text-slate-700'}`}>{job}</span>
                </button>
              ))}
            </div>

            {selectedJobs.includes('Otro') && (
              <div className="animate-in zoom-in-95 duration-200">
                <label className="block text-[10px] font-black text-blue-500 uppercase mb-3 ml-1 tracking-widest">Especifique el trabajo adicional</label>
                <textarea 
                  required
                  className="w-full bg-blue-50 border-2 border-blue-100 p-5 rounded-[2rem] outline-none text-base font-bold text-blue-900 shadow-inner min-h-[120px]"
                  placeholder="Describa el problema o el trabajo solicitado con el mayor detalle posible..."
                  value={otherJob}
                  onChange={e => setOtherJob(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Footer de Accion */}
          <div className="pt-10 pb-6">
            <button 
              type="submit" 
              disabled={isSubmitting} 
              className={`w-full group bg-slate-900 hover:bg-black text-white font-black py-7 rounded-[2rem] shadow-2xl active:scale-95 transition-all text-xl uppercase tracking-[0.2em] flex items-center justify-center gap-4 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Sincronizando...</span>
                </>
              ) : (
                <>
                  <span>CREAR ORDEN DE TRABAJO</span>
                  <span className="text-2xl group-hover:translate-x-2 transition-transform">→</span>
                </>
              )}
            </button>
            <p className="text-center text-[10px] text-slate-400 font-bold uppercase mt-6 tracking-widest">Los datos se guardarán automáticamente en Google Sheets</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateOTForm;
