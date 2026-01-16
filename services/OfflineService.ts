// Servicio para manejar operaciones offline
interface QueuedAction {
    id: string;
    type: 'CREATE_OT' | 'UPDATE_OT' | 'CREATE_AVANCE';
    data: any;
    timestamp: number;
    retries: number;
}

class OfflineService {
    private readonly QUEUE_KEY = 'offline_queue';
    private readonly MAX_RETRIES = 3;

    // Agregar acción a la cola
    queueAction(type: QueuedAction['type'], data: any): void {
        const queue = this.getQueue();
        const action: QueuedAction = {
            id: `${type}_${Date.now()}_${Math.random()}`,
            type,
            data,
            timestamp: Date.now(),
            retries: 0
        };

        queue.push(action);
        localStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));

        console.log(`✅ Acción guardada offline: ${type}`);
    }

    // Obtener cola
    getQueue(): QueuedAction[] {
        try {
            const stored = localStorage.getItem(this.QUEUE_KEY);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.error('Error reading queue', e);
            return [];
        }
    }

    // Procesar cola cuando vuelva la conexión
    async processQueue(
        handlers: {
            CREATE_OT?: (data: any) => Promise<void>;
            UPDATE_OT?: (data: any) => Promise<void>;
            CREATE_AVANCE?: (data: any) => Promise<void>;
        }
    ): Promise<void> {
        const queue = this.getQueue();
        if (queue.length === 0) return;

        console.log(`🔄 Procesando ${queue.length} acciones pendientes...`);

        const remaining: QueuedAction[] = [];

        for (const action of queue) {
            try {
                const handler = handlers[action.type];
                if (handler) {
                    await handler(action.data);
                    console.log(`✅ Procesada: ${action.type}`);
                } else {
                    console.warn(`⚠️ No hay handler para: ${action.type}`);
                    remaining.push(action);
                }
            } catch (error) {
                console.error(`❌ Error procesando ${action.type}:`, error);

                // Reintentar si no superó el máximo
                if (action.retries < this.MAX_RETRIES) {
                    remaining.push({ ...action, retries: action.retries + 1 });
                } else {
                    console.error(`❌ Acción descartada después de ${this.MAX_RETRIES} intentos`);
                }
            }
        }

        // Actualizar cola con acciones pendientes
        localStorage.setItem(this.QUEUE_KEY, JSON.stringify(remaining));

        if (remaining.length > 0) {
            console.log(`⚠️ ${remaining.length} acciones aún pendientes`);
        } else {
            console.log('✅ Todas las acciones procesadas');
        }
    }

    // Limpiar cola
    clearQueue(): void {
        localStorage.removeItem(this.QUEUE_KEY);
    }

    // Verificar si hay conexión
    isOnline(): boolean {
        return navigator.onLine;
    }

    // Obtener tamaño de la cola
    getQueueSize(): number {
        return this.getQueue().length;
    }
}

export const offlineService = new OfflineService();
export default offlineService;
