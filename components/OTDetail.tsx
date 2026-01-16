

import React, { useState, useEffect, useRef } from 'react';
import { OT, UserRole, Status, Priority } from '../types';
import { PRIORITY_COLORS, STATUS_COLORS } from '../constants';
import Toast from './Toast';

interface OTDetailProps {
  ot: OT;
  userRole: UserRole;
  onBack: () => void;
  onUpdate: (updatedOT: OT, avanceData?: any) => void;
}

const OTDetail: React.FC<OTDetailProps> = ({ ot, userRole, onBack, onUpdate }) => {
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdminChangingStatus, setIsAdminChangingStatus] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const recognitionRef = useRef<any>(null);

  // State del formulario de avance (Mecánico)
  const [avance, setAvance] = useState<{
    horas: number | string;
    trabajo: string;
    repuestos: string;
    observaciones: string;
    estado: Status;
  }>({
    horas: '', // Empezamos vacío para que no moleste el 0
    trabajo: '',
    repuestos: '',
    observaciones: '',
    estado: Status.EN_PROCESO, // Por defecto "En Proceso"
  });

  // Endpoint específico para el reporte de avance de mecánicos
  const MECANICO_AVANCE_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/f8a50643-b1de-43a7-aae5-ad19c6b6e9bc';
  const START_WORK_WEBHOOK = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/05ed92df-b427-4881-b248-32054c426e47';

  // Opciones de Estado disponibles para Mecánicos
  const MECHANIC_STATUS_OPTIONS = [
    { value: Status.EN_PROCESO, label: 'En Proceso', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    { value: Status.ESPERA_REPUESTO, label: 'Espera Repuesto', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    { value: Status.TERMINADA, label: 'Terminado', color: 'bg-green-100 text-green-800 border-green-200' },
  ];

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
        setAvance(prev => {
          const cleanTranscript = transcript.charAt(0).toUpperCase() + transcript.slice(1);
          return {
            ...prev,
            trabajo: prev.trabajo ? `${prev.trabajo} ${cleanTranscript}.` : `${cleanTranscript}.`
          };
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


  // Admin Actions (Solo cambio de estado)
  const handleAdminStatusChange = async (newStatus: Status) => {
    if (!confirm(`¿Cambiar estado a ${newStatus}?`)) return;

    setIsAdminChangingStatus(true);
    try {
      // Si el admin pone estado ABIERTA, disparamos webhook de inicio
      if (newStatus === Status.ABIERTA) {
        fetch(START_WORK_WEBHOOK, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_ot: ot.id_ot,
            fecha_inicio_real: new Date().toLocaleString('es-AR'),
            accion: 'INICIO_TRABAJO_ADMIN'
          })
        }).catch(e => console.error("Webhook start error", e));
      }

      const updatedOT = { ...ot, estado: newStatus };
      if (newStatus === Status.TERMINADA) {
        updatedOT.fecha_fin = new Date().toISOString().split('T')[0];
      }
      await onUpdate(updatedOT, {
        nota_admin: `Cambio de estado manual por Admin a ${newStatus}`
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsAdminChangingStatus(false);
    }
  };


  // Cargar borrador al abrir el formulario
  useEffect(() => {
    if (showForm) {
      const draftKey = `draft_avance_${ot.id_ot}`;
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft);
          setAvance(draft);
          setToast({ message: 'Borrador recuperado', type: 'info' });
        } catch (e) {
          console.error('Error loading draft', e);
        }
      }
    }
  }, [showForm, ot.id_ot]);

  // Guardar borrador automáticamente
  useEffect(() => {
    if (showForm && (avance.trabajo || avance.repuestos || avance.horas > 0)) {
      const draftKey = `draft_avance_${ot.id_ot}`;
      localStorage.setItem(draftKey, JSON.stringify(avance));
    }
  }, [avance, showForm, ot.id_ot]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const updatedOT: OT = {
      ...ot,
      estado: avance.estado,
      observaciones: avance.observaciones ? `${ot.observaciones || ''}\n- ${avance.observaciones}` : ot.observaciones,
      fecha_fin: avance.estado === Status.TERMINADA ? new Date().toISOString().split('T')[0] : ot.fecha_fin
    };

    try {
      // Intentamos enviar primero al webhook específico de avances para mecánicos
      const response = await fetch(MECANICO_AVANCE_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_ot: ot.id_ot,
          patente: ot.patente,
          mecanico: ot.mecanico_asignado,
          nuevo_estado: avance.estado,
          horas_trabajadas: Number(avance.horas) || 0,
          detalle_avance: avance.trabajo,
          repuestos_usados: avance.repuestos,
          nota_mecanico: avance.observaciones,
          fecha_reporte: new Date().toLocaleString('es-AR')
        }),
      });

      if (response.ok) {
        // Limpiar borrador
        localStorage.removeItem(`draft_avance_${ot.id_ot}`);

        // Mostrar toast de éxito
        setToast({ message: '¡Avance registrado con éxito!', type: 'success' });

        // Esperar un poco para que se vea el toast
        await new Promise(resolve => setTimeout(resolve, 1500));

        await onUpdate(updatedOT, { from_avance_form: true });
        setShowForm(false);

        // Resetear formulario
        setAvance({
          horas: '',
          trabajo: '',
          repuestos: '',
          observaciones: '',
          estado: Status.EN_PROCESO,
        });
      } else {
        setToast({ message: 'Error al sincronizar. Intente nuevamente.', type: 'error' });
      }
    } catch (err) {
      setToast({ message: 'Error de conexión. Verifique su internet.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (showForm) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [showForm]);

  return (
    <div className="min-h-full bg-slate-50 pb-20">

      {/* HEADER SIMPLIFICADO */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
        </button>
        <div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1">Orden de Trabajo</p>
          <h2 className="text-xl font-black text-slate-800 tracking-tighter leading-none">#{ot.id_ot}</h2>
        </div>
        <div className="ml-auto">
          <span className={`px-3 py-1 rounded-full text-[10px] font-black border shadow-sm uppercase ${PRIORITY_COLORS[ot.prioridad]}`}>
            {ot.prioridad}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-6 max-w-3xl mx-auto">

        {/* INFO PRINCIPAL COMPACTA */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200 relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <div>
              <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Vehículo / Unidad</p>
              <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{ot.patente}</h3>
              <p className="text-lg text-slate-500 font-bold">{ot.vehiculo}</p>
            </div>
            <div className="pt-4 border-t border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Trabajo a realizar</p>
              <p className="text-slate-800 font-bold text-lg leading-snug">{ot.trabajo}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cliente</p>
                <p className="font-bold text-slate-700 text-sm">{ot.cliente}</p>
              </div>
            </div>
          </div>
          {/* Decorative BG */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-[100px] -z-0"></div>
        </div>

        {/* ESTADO ACTUAL */}
        <div className="bg-slate-900 text-white rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-center mb-6 relative z-10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Estado Actual</p>
            <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${STATUS_COLORS[ot.estado]}`}>
              {ot.estado}
            </div>
          </div>

          {/* ACTION AREA - DEPENDS ON ROLE */}
          <div className="relative z-10">
            {userRole === UserRole.ADMIN || userRole === UserRole.SUPERVISOR ? (
              <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/5">
                <p className="text-[10px] font-bold text-slate-300 uppercase mb-3 text-center">Cambiar Estado (Admin)</p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.values(Status) as Status[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleAdminStatusChange(s)}
                      disabled={ot.estado === s || isAdminChangingStatus}
                      className={`py-2 rounded-lg text-[10px] font-black uppercase transition-all ${ot.estado === s ? 'bg-white text-slate-900 opacity-50' : 'bg-slate-800 hover:bg-blue-600 text-white border border-slate-700'}`}
                    >
                      {s === Status.ESPERA_REPUESTO ? 'Espera Rep.' : s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              // MECANICO VIEW
              <button
                onClick={() => setShowForm(true)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-900/50 active:scale-95 transition-all flex items-center justify-center gap-3 group"
              >
                <span className="p-1 bg-white/20 rounded-full"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg></span>
                <span className="uppercase tracking-widest text-sm">Cargar Avance</span>
              </button>
            )}
          </div>

          {/* Avatar Pile */}
          <div className="mt-6 pt-4 border-t border-white/10 relative z-10">
            <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Equipo Asignado</p>
            <p className="text-sm font-bold text-blue-300">{ot.mecanico_asignado}</p>
          </div>
        </div>

      </div>

      {/* FULL SCREEN MODAL - CARGAR AVANCE */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col animate-in slide-in-from-bottom duration-300">
          {/* Modal Header */}
          <div className="bg-white px-6 py-4 border-b border-slate-200 flex justify-between items-center shadow-sm shrink-0">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-2 -ml-2 text-slate-400 hover:text-slate-600 font-bold uppercase text-xs flex items-center gap-1"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
              Cancelar
            </button>
            <div className="text-right">
              <p className="text-[10px] font-black uppercase text-blue-500 tracking-widest">Nueva Actividad</p>
              <p className="font-bold text-slate-800 text-sm">Orden #{ot.id_ot}</p>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 pb-32 custom-scrollbar">
            <form id="avance-form" onSubmit={handleUpdate} className="max-w-md mx-auto space-y-8">

              {/* Status Selection - Big Cards */}
              <div className="space-y-3">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Estado Resultante</label>
                <div className="grid grid-cols-1 gap-3">
                  {MECHANIC_STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setAvance({ ...avance, estado: option.value })}
                      className={`relative p-4 rounded-2xl border-2 text-left transition-all ${avance.estado === option.value ? 'border-blue-500 bg-white shadow-xl scale-[1.02] z-10' : 'border-transparent bg-white shadow-sm hover:bg-slate-50 opacity-60 grayscale'}`}
                    >
                      <div className={`w-3 h-3 rounded-full mb-2 ${option.value === Status.TERMINADA ? 'bg-green-500' : (option.value === Status.ESPERA_REPUESTO ? 'bg-orange-500' : 'bg-yellow-500')}`}></div>
                      <p className="font-black text-slate-800 uppercase text-lg">{option.label}</p>

                      {avance.estado === option.value && (
                        <div className="absolute top-4 right-4 text-blue-600">
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inputs */}
              <div className="space-y-6">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Horas Trabajadas</label>
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => setAvance(p => ({ ...p, horas: Math.max(0, (Number(p.horas) || 0) - 0.5) }))} className="w-10 h-10 rounded-xl bg-slate-100 font-black text-slate-500 text-xl">-</button>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="0.0"
                      className="w-full text-center text-3xl font-black text-slate-800 outline-none"
                      value={avance.horas}
                      onFocus={(e) => e.target.select()}
                      onChange={e => setAvance({ ...avance, horas: e.target.value })}
                    />
                    <button type="button" onClick={() => setAvance(p => ({ ...p, horas: (Number(p.horas) || 0) + 0.5 }))} className="w-10 h-10 rounded-xl bg-blue-100 font-black text-blue-600 text-xl">+</button>
                  </div>
                </div>

                <div className="relative">
                  <div className={`bg-white p-4 rounded-2xl border transition-all ${isListening ? 'border-red-400 ring-4 ring-red-100' : 'border-slate-200 focus-within:ring-2 focus-within:ring-blue-100 shadow-sm'}`}>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Detalle del Trabajo *</label>
                    <textarea
                      required
                      rows={3}
                      className="w-full font-bold text-slate-700 outline-none resize-none placeholder:text-slate-300 text-sm bg-transparent"
                      placeholder="Describí qué hiciste..."
                      value={avance.trabajo}
                      onChange={e => setAvance({ ...avance, trabajo: e.target.value })}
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

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Repuestos Usados</label>
                  <textarea
                    rows={2}
                    className="w-full font-bold text-slate-700 outline-none resize-none placeholder:text-slate-300 text-sm"
                    placeholder="Listar repuestos..."
                    value={avance.repuestos}
                    onChange={e => setAvance({ ...avance, repuestos: e.target.value })}
                  />
                </div>
              </div>

            </form>
          </div>

          {/* Fixed Footer Action - MEJORADO */}
          <div className="bg-gradient-to-t from-white via-white to-transparent border-t-2 border-slate-200 p-4 sm:p-6 shrink-0 shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
            {/* Indicador de campos requeridos */}
            {!avance.trabajo && (
              <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2">
                <svg className="w-4 h-4 text-yellow-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                <span className="text-xs font-bold text-yellow-800">Completá el detalle del trabajo</span>
              </div>
            )}

            <button
              form="avance-form"
              type="submit"
              disabled={isSubmitting || !avance.trabajo}
              className={`w-full font-black py-5 rounded-2xl shadow-2xl transition-all text-base sm:text-lg uppercase tracking-widest flex items-center justify-center gap-3 ${isSubmitting || !avance.trabajo
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-blue-500/50 active:scale-95 hover:scale-[1.02]'
                }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                  <span>Confirmar Avance</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default OTDetail;
