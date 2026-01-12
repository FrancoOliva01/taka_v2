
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
      const response = await fetch('https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook-test/c4ef0b9d-4bdd-4592-a90f-a9803a8a20d4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          vehiculo: finalVehicle,
          trabajo: finalJobs,
          fecha_inicio: new Date().toLocaleDateString('es-AR'),
          patente: formData.patente || 'S/P',
          mecanico_asignado: selectedMecanicos.join(', ') // Enviamos como string separado por comas
        }),
      });

      if (!response.ok) throw new Error(`Error: ${response.status}`);

      alert("Órden creada exitosamente.");
      onSubmit();
      
    } catch (error) {
      console.error('Error:', error);
      alert('Error al conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={onCancel} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">←</button>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Nueva Orden de Trabajo</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Cliente *</label>
            <input 
              required
              type="text" 
              className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
              placeholder="Nombre de la empresa"
              value={formData.cliente}
              onChange={e => setFormData({...formData, cliente: e.target.value})}
            />
          </section>

          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Tipo de vehículo *</label>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {VEHICLE_TYPES.map(type => (
                <label key={type} className={`flex items-center gap-2 p-3 rounded-xl border transition cursor-pointer ${selectedVehicleType === type ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-transparent hover:border-slate-300'}`}>
                  <input type="radio" name="vehicle" checked={selectedVehicleType === type} onChange={() => setSelectedVehicleType(type)} className="w-4 h-4 text-blue-600" />
                  <span className={`text-xs font-bold ${selectedVehicleType === type ? 'text-blue-700' : 'text-slate-600'}`}>{type}</span>
                </label>
              ))}
            </div>
            {selectedVehicleType === 'Otro' && (
              <input 
                required
                type="text" 
                className="w-full bg-blue-50 border border-blue-200 p-4 rounded-xl outline-none font-bold text-blue-900"
                placeholder="Especifique Vehículo..."
                value={otherVehicle}
                onChange={e => setOtherVehicle(e.target.value)}
              />
            )}
          </section>

          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Patente (Opcional)</label>
            <input 
              type="text" 
              className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl uppercase font-mono text-xl tracking-widest text-center focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="ABC 123" 
              value={formData.patente} 
              onChange={e => setFormData({...formData, patente: e.target.value.toUpperCase()})} 
            />
          </section>

          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Prioridad *</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(Priority).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFormData({...formData, prioridad: p})}
                  className={`p-3 rounded-xl border transition-all font-bold text-xs ${formData.prioridad === p ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Mecánicos Responsables *</label>
            <p className="text-[10px] text-slate-400 mb-3 uppercase font-bold italic">Seleccione todos los que trabajarán en la OT</p>
            <div className="grid grid-cols-2 gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
              {mecanicos.map(m => (
                <label key={m.id} className={`flex items-center gap-2 p-3 rounded-xl border transition cursor-pointer ${selectedMecanicos.includes(m.nombre) ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-transparent hover:border-slate-300'}`}>
                  <input type="checkbox" checked={selectedMecanicos.includes(m.nombre)} onChange={() => toggleMecanico(m.nombre)} className="w-4 h-4 rounded text-blue-600" />
                  <span className={`text-[10px] font-bold ${selectedMecanicos.includes(m.nombre) ? 'text-blue-700' : 'text-slate-600'}`}>{m.nombre}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Estado Inicial *</label>
            <div className="grid grid-cols-1 gap-2">
              {[Status.PENDIENTE_INGRESO, Status.INGRESADO, Status.ABIERTA].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFormData({...formData, estado: st})}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${formData.estado === st ? 'border-blue-600 bg-blue-50' : 'border-slate-100 bg-slate-50'}`}
                >
                  <p className={`font-black text-xs uppercase ${formData.estado === st ? 'text-blue-700' : 'text-slate-700'}`}>{st}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Trabajos *</label>
            <div className="space-y-2 max-h-[180px] overflow-y-auto pr-2 custom-scrollbar">
              {COMMON_JOBS.map(job => (
                <label key={job} className={`flex items-start gap-3 p-3 rounded-xl border transition cursor-pointer ${selectedJobs.includes(job) ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-transparent hover:border-slate-300'}`}>
                  <input type="checkbox" checked={selectedJobs.includes(job)} onChange={() => toggleJob(job)} className="mt-1 w-4 h-4 rounded text-blue-600" />
                  <span className={`text-[10px] font-semibold ${selectedJobs.includes(job) ? 'text-blue-700' : 'text-slate-600'}`}>{job}</span>
                </label>
              ))}
            </div>
            {selectedJobs.includes('Otro') && (
              <textarea 
                required
                className="w-full bg-blue-50 border border-blue-200 p-4 rounded-xl outline-none text-sm font-bold text-blue-900 mt-4"
                placeholder="Detalle del trabajo..."
                value={otherJob}
                onChange={e => setOtherJob(e.target.value)}
                rows={2}
              />
            )}
          </section>
        </div>

        <div className="md:col-span-2 pt-6">
          <button 
            type="submit" 
            disabled={isSubmitting} 
            className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-6 rounded-2xl shadow-xl shadow-blue-200 active:scale-95 transition-all text-xl uppercase ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isSubmitting ? 'SINCRONIZANDO...' : 'CREAR ORDEN DE TRABAJO'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateOTForm;
