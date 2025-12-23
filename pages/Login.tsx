import React, { useState } from 'react';
import { UserRole, UserStatus } from '../types';
import { mockService } from '../services/mockService';

interface LoginProps {
  onLogin: (email: string) => void;
}

const FamilyCrest = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    {/* Empty Logo */}
  </svg>
);

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('admin@flores.com'); // Default for demo
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = mockService.login(email);
    if (user) {
      if (user.status === UserStatus.SUSPENDED) {
          setError('Tu cuenta ha sido suspendida temporalmente. Contacta al administrador.');
          return;
      }
      onLogin(email);
    } else {
      setError('Usuario no encontrado. Intenta con los usuarios de prueba.');
    }
  };

  // Helper for demo purposes to quick-fill credentials
  const fillCredentials = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl overflow-hidden border border-stone-100">
        <div className="bg-rose-50 py-12 px-8 text-center border-b border-rose-100 flex flex-col items-center">
          <div className="w-32 h-32 mb-6 rounded-full bg-white p-4 shadow-lg border-4 border-white overflow-hidden flex items-center justify-center">
             <FamilyCrest className="w-full h-full drop-shadow-lg" />
          </div>
          <h1 className="text-4xl font-serif font-bold text-stone-800 mb-2 tracking-wide">Familia Flores</h1>
          <p className="text-stone-500 text-xs tracking-[0.2em] uppercase">Portal Privado</p>
        </div>
        
        <div className="p-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-stone-600 mb-2 font-serif">Correo Electrónico</label>
              <input
                type="email"
                required
                className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 focus:border-rose-300 outline-none transition-all text-stone-700"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div>
               <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-stone-600 font-serif">Contraseña</label>
                  <button type="button" className="text-xs text-rose-600 hover:text-rose-800 hover:underline">¿Olvidaste tu contraseña?</button>
               </div>
              <input
                type="password"
                className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 focus:border-rose-300 outline-none transition-all text-stone-700"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Cualquier contraseña funciona en demo"
              />
            </div>

            {error && <div className="text-red-700 bg-red-50 p-4 rounded-xl text-sm text-center font-bold border border-red-100">{error}</div>}

            <button
              type="submit"
              className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg shadow-stone-200"
            >
              Entrar
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-stone-100">
            <p className="text-xs text-center text-stone-400 mb-6 uppercase tracking-widest">Usuarios de Prueba</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => fillCredentials('admin@flores.com')} className="text-xs bg-stone-50 p-3 rounded-xl hover:bg-stone-100 text-stone-600 border border-stone-200 font-serif">Admin</button>
              <button onClick={() => fillCredentials('carlos@flores.com')} className="text-xs bg-stone-50 p-3 rounded-xl hover:bg-stone-100 text-stone-600 border border-stone-200 font-serif">Familia</button>
              <button onClick={() => fillCredentials('elena@guest.com')} className="text-xs bg-stone-50 p-3 rounded-xl hover:bg-stone-100 text-stone-600 border border-stone-200 font-serif">Visitante</button>
              <button onClick={() => fillCredentials('mario@work.com')} className="text-xs bg-stone-50 p-3 rounded-xl hover:bg-stone-100 text-stone-600 border border-stone-200 font-serif">Colaborador</button>
            </div>
            <div className="mt-8 text-center">
                <button className="text-sm text-stone-800 font-bold hover:text-rose-700 hover:underline font-serif">Solicitar Cuenta</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};