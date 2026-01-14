import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface UserManagementProps {
    users: User[];
    onUpdateUser: (userId: string, newRole: UserRole) => void;
    onCreateUser: (newUser: Omit<User, 'id'>) => void;
    onDeleteUser: (userId: string) => void;
    onClose: () => void;
}

const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateUser, onCreateUser, onDeleteUser, onClose }) => {
    const [newUserName, setNewUserName] = useState('');
    const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.MECANICO);
    const [newUserPassword, setNewUserPassword] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const handleCreate = () => {
        if (newUserName.trim() && newUserPassword.trim()) {
            onCreateUser({
                nombre: newUserName,
                rol: newUserRole,
                password: newUserPassword
            });
            setNewUserName('');
            setNewUserPassword('');
            setNewUserRole(UserRole.MECANICO);
            setIsCreating(false);
        }
    };

    const handleDelete = (user: User) => {
        if (window.confirm(`¿Estás seguro de que deseas eliminar a ${user.nombre}? Esta acción no se puede deshacer.`)) {
            onDeleteUser(user.id);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white/90 backdrop-blur-md w-full max-w-2xl rounded-3xl p-8 shadow-2xl animate-fade-in-up border border-white/20">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Gestión de Equipo</h2>
                        <p className="text-slate-500 font-medium">Administra los roles, crea y elimina usuarios</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                {/* Create User Section */}
                <div className="mb-8">
                    {!isCreating ? (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="w-full py-3 rounded-2xl border-2 border-dashed border-slate-300 text-slate-400 font-bold hover:border-indigo-400 hover:text-indigo-500 hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                            Crear Nuevo Usuario
                        </button>
                    ) : (
                        <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-xl shadow-indigo-100/50 space-y-4 animate-fade-in-up">
                            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-2">Nuevo Usuario</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Nombre</label>
                                    <input
                                        type="text"
                                        value={newUserName}
                                        onChange={(e) => setNewUserName(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="Ej: Juan Perez"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Rol</label>
                                    <select
                                        value={newUserRole}
                                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                                    >
                                        <option value={UserRole.ADMIN}>ADMINISTRADOR</option>
                                        <option value={UserRole.SUPERVISOR}>SUPERVISOR</option>
                                        <option value={UserRole.MECANICO}>MECÁNICO</option>
                                    </select>
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">PIN / Contraseña</label>
                                    <input
                                        type="text"
                                        value={newUserPassword}
                                        onChange={(e) => setNewUserPassword(e.target.value)}
                                        maxLength={4}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none font-mono tracking-widest"
                                        placeholder="0000"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    onClick={() => setIsCreating(false)}
                                    className="px-4 py-2 text-slate-400 font-bold hover:text-slate-600 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleCreate}
                                    disabled={!newUserName || !newUserPassword}
                                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    Crear Usuario
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                    {users.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-4 bg-white/50 rounded-2xl border border-slate-200">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-black text-white ${user.rol === UserRole.ADMIN ? 'bg-indigo-500' :
                                    user.rol === UserRole.SUPERVISOR ? 'bg-purple-500' : 'bg-slate-500'
                                    }`}>
                                    {user.nombre.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{user.nombre}</h3>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ID: {user.id}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <select
                                    value={user.rol}
                                    onChange={(e) => onUpdateUser(user.id, e.target.value as UserRole)}
                                    className="bg-slate-100 border border-slate-200 text-slate-700 text-sm rounded-xl focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 font-bold outline-none cursor-pointer hover:bg-slate-200 transition-colors"
                                    disabled={user.id === '1'} // Prevent changing main admin for safety
                                >
                                    <option value={UserRole.ADMIN}>ADMINISTRADOR</option>
                                    <option value={UserRole.SUPERVISOR}>SUPERVISOR</option>
                                    <option value={UserRole.MECANICO}>MECÁNICO</option>
                                </select>

                                {user.id !== '1' && (
                                    <button
                                        onClick={() => handleDelete(user)}
                                        className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                        title="Eliminar usuario"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200/50 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 transition-all hover:scale-105 active:scale-95"
                    >
                        Guardar y Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UserManagement;
