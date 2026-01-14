
import React, { useState } from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  users: User[];
}

const Login: React.FC<LoginProps> = ({ onLogin, users }) => {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleUserSelect = (user: User) => {
    setSelectedUser(user);
    setPin('');
    setError(false);
  };

  const handlePinSubmit = () => {
    if (selectedUser && pin === (selectedUser.password || '0000')) {
      onLogin(selectedUser);
    } else {
      setError(true);
      setPin('');
      setTimeout(() => setError(false), 500);
    }
  };

  const handlePinChange = (value: string) => {
    if (value.length <= 4 && /^\d*$/.test(value)) {
      setPin(value);
      setError(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-900 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>
      </div>

      <div className="glass-dark w-full max-w-md rounded-[2.5rem] p-8 sm:p-12 relative z-10 animate-fade-in-up transition-all duration-500">
        <div className="text-center mb-10">
          {selectedUser ? (
            <>
              <button
                onClick={() => setSelectedUser(null)}
                className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl mb-6 shadow-2xl shadow-blue-500/30 ring-1 ring-white/10 transition-all duration-500 scale-75 mb-2"
              >
                <span className="text-3xl font-black text-white">{selectedUser.nombre.charAt(0)}</span>
              </button>
              <h1 className="text-3xl font-black text-white tracking-tight mb-2">
                Hola, {selectedUser.nombre.split(' ')[0]}
              </h1>
              <p className="text-slate-400 font-medium tracking-wide text-sm uppercase">
                Ingresa tu PIN de acceso
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center animate-in zoom-in duration-500">
              <img
                src="/taka_logo.png"
                alt="TAKA Soluciones"
                className="w-64 h-auto object-contain drop-shadow-2xl mb-6 hover:scale-105 transition-transform duration-500"
              />
            </div>
          )}
        </div>

        {!selectedUser ? (
          <div className="space-y-4 animate-fade-in">
            <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4 text-center">Selecciona tu perfil</p>
            {users.map((user, idx) => (
              <button
                key={user.id}
                onClick={() => handleUserSelect(user)}
                className="w-full text-left p-4 bg-slate-800/50 hover:bg-blue-600/20 border border-slate-700 hover:border-blue-500/50 rounded-2xl flex items-center justify-between group transition-all duration-300 active:scale-[0.98]"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-black border-2 transition-colors ${user.rol === 'ADMIN' ? 'bg-slate-700 border-slate-600 text-slate-300 group-hover:border-blue-400 group-hover:text-white' : 'bg-slate-700 border-slate-600 text-slate-300 group-hover:border-blue-400 group-hover:text-white'}`}>
                    {user.nombre.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-slate-200 group-hover:text-white transition-colors">{user.nombre}</p>
                    <p className="text-[10px] uppercase font-black tracking-wider text-slate-500 group-hover:text-blue-300">{user.rol}</p>
                  </div>
                </div>
                <span className="text-slate-500 group-hover:text-blue-400 group-hover:translate-x-1 transition-all">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex justify-center gap-4 mb-8">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${pin.length > i
                    ? 'bg-blue-500 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] scale-110'
                    : error
                      ? 'bg-red-500/20 border-red-500 animate-pulse'
                      : 'bg-transparent border-slate-600'
                    }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4 max-w-[280px] mx-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => {
                    const newPin = pin + num;
                    if (newPin.length <= 4) {
                      setPin(newPin);
                      if (newPin.length === 4) {
                        // Small delay to show the last dot filled before submitting
                        setTimeout(() => {
                          if (selectedUser && newPin === (selectedUser.password || '0000')) {
                            onLogin(selectedUser);
                          } else {
                            setError(true);
                            setPin('');
                            setTimeout(() => setError(false), 500);
                          }
                        }, 100);
                      }
                    }
                  }}
                  className="w-16 h-16 rounded-2xl bg-slate-800/50 hover:bg-slate-700 border border-slate-700 text-white text-xl font-bold transition-all active:scale-95 active:bg-blue-600 active:border-blue-500 items-center justify-center flex"
                >
                  {num}
                </button>
              ))}
              <div className="col-start-2">
                <button
                  onClick={() => {
                    const newPin = pin + '0';
                    if (newPin.length <= 4) {
                      setPin(newPin);
                      if (newPin.length === 4) {
                        setTimeout(() => {
                          if (selectedUser && newPin === (selectedUser.password || '0000')) {
                            onLogin(selectedUser);
                          } else {
                            setError(true);
                            setPin('');
                            setTimeout(() => setError(false), 500);
                          }
                        }, 100);
                      }
                    }
                  }}
                  className="w-16 h-16 rounded-2xl bg-slate-800/50 hover:bg-slate-700 border border-slate-700 text-white text-xl font-bold transition-all active:scale-95 active:bg-blue-600 active:border-blue-500 items-center justify-center flex"
                >
                  0
                </button>
              </div>
              <div className="col-start-3">
                <button
                  onClick={() => setPin(pin.slice(0, -1))}
                  className="w-16 h-16 rounded-2xl bg-slate-800/30 hover:bg-red-500/20 border border-slate-700 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all active:scale-95 items-center justify-center flex"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z"></path></svg>
                </button>
              </div>
            </div>

            <button
              onClick={() => setSelectedUser(null)}
              className="w-full text-center text-xs font-bold text-slate-500 uppercase tracking-widest hover:text-blue-400 transition-colors mt-4"
            >
              Cancelar
            </button>
          </div>
        )}

        <div className="mt-12 text-center">
          <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
            System v1.0.0 &bull; Secure Access
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
