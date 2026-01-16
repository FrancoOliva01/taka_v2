
import { User, UserRole } from '../types';

// Interface for User Service (Contract)
export interface IUserService {
    getAllUsers(): Promise<User[]>;
    createUser(user: Omit<User, 'id'>): Promise<User>;
    updateUser(userId: string, updates: Partial<User>): Promise<void>;
    deleteUser(userId: string): Promise<void>;
}

// Webhook Basada en n8n
class WebhookUserService implements IUserService {
    private USER_WEBHOOK_URL = 'https://elasticos-taka-n8n.rayf2t.easypanel.host/webhook/524f8c2b-712d-4984-a5ce-c7d31a67566e';

    // Función auxiliar para normalizar Roles
    private normalizeRole(rol: string): UserRole {
        const r = String(rol).trim().toLowerCase();
        if (r.includes('admin') || r === 'administrador') return UserRole.ADMIN;
        if (r.includes('super')) return UserRole.SUPERVISOR;
        if (r === 'mecanico' || r === 'mecánico') return UserRole.MECANICO;
        // Default fallback
        return UserRole.MECANICO;
    }

    // Función auxiliar para normalizar Activo
    private normalizeBoolean(val: any): boolean {
        // En Sheets a veces viene como "TRUE", "True", true (bool) o 1
        if (val === true) return true;
        if (val === false) return false;
        if (String(val).toUpperCase() === 'TRUE') return true;
        if (String(val).toUpperCase() === 'FALSE') return false;
        return true; // Default activo si hay dudas
    }

    // Función auxiliar para des-normalizar Roles (App -> Sheet)
    private denormalizeRole(rol: UserRole | undefined): string {
        if (!rol) return 'Mecánico';
        switch (rol) {
            case UserRole.ADMIN: return 'Administrador';
            case UserRole.SUPERVISOR: return 'Supervisor';
            case UserRole.MECANICO: return 'Mecánico';
            default: return 'Mecánico';
        }
    }

    private toSheetFormat(user: Partial<User>) {
        return {
            id_mecanico: user.id,
            nombre: user.nombre,
            rol: this.denormalizeRole(user.rol), // Enviamos formato bonito al sheet
            contrasera: user.password,
            activo: user.activo
        };
    }

    async getAllUsers(): Promise<User[]> {
        try {
            console.log("Fetching users from webhook...");
            const response = await fetch(this.USER_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'read' })
            });

            if (!response.ok) throw new Error('Network response was not ok');
            const data = await response.json();
            console.log("Users fetched raw:", data);

            const rawUsers = Array.isArray(data) ? data : (data.users || data.data || []);

            return rawUsers.map((u: any) => ({
                id: String(u.id_mecanico || u.id || u.ID || u.Id),
                nombre: u.nombre || u.Nombre || u.name,
                // Aplicamos normalización de Rol
                rol: this.normalizeRole(u.rol || u.Rol || u.role),
                // Aseguramos que el password sea string para que la comparación estricta (===) funcione
                password: String(u.contrasera || u.password || u.Password || '0000'),
                // Aplicamos normalización de Boolean
                activo: u.activo !== undefined ? this.normalizeBoolean(u.activo) : true
            })).filter((u: User) => u.id && u.nombre && u.id !== 'undefined' && u.activo !== false);

        } catch (error) {
            console.error('Error fetching users:', error);
            return [];
        }
    }

    async createUser(userData: Omit<User, 'id'>): Promise<User> {
        const newId = `MEC-${Math.floor(Math.random() * 10000)}`;
        const newUser: User = { ...userData, id: newId, activo: true };

        await fetch(this.USER_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'create',
                ...this.toSheetFormat(newUser)
            })
        });

        return newUser;
    }

    async updateUser(userId: string, updates: Partial<User>): Promise<void> {
        await fetch(this.USER_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update',
                id: userId,
                ...this.toSheetFormat(updates)
            })
        });
    }

    async deleteUser(userId: string): Promise<void> {
        await fetch(this.USER_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update',
                id: userId,
                activo: false
            })
        });
    }
}

export const userService = new WebhookUserService();
