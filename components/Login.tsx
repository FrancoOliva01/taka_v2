
import React from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  users: User[];
}

const Login: React.FC<LoginProps> = ({ onLogin, users }) => {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-500/30">
            <span className="text-white text-3xl font-black">TT</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">TruckTrack</h1>
          <p className="text-slate-500">Gestión de Taller</p>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Selecciona tu usuario</p>
          {users.map(user => (
            <button
              key={user.id}
              onClick={() => onLogin(user)}
              className="w-full text-left p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-between group transition-all"
            >
              <div>
                <p className="font-bold text-slate-700 group-hover:text-blue-600 transition-colors">{user.nombre}</p>
                <p className="text-xs text-slate-400">{user.rol}</p>
              </div>
              <span className="text-slate-300 group-hover:text-blue-400 group-hover:translate-x-1 transition-all">→</span>
            </button>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          Versión Operativa 1.0.0
        </p>
      </div>
    </div>
  );
};

export default Login;
