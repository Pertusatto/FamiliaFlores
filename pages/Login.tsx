import React, { useState } from 'react';
import { UserRole, UserStatus, User } from '../types';
import { mockService } from '../services/mockService';
import { X, UserPlus, KeyRound, Mail, User as UserIcon, CheckCircle, AlertCircle, Edit2, Save } from 'lucide-react';

interface LoginProps {
  onLogin: (email: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [logoUrl, setLogoUrl] = useState(mockService.getLogoUrl());

  // Modals State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [modalMessage, setModalMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Logo Edit State
  const [isEditingLogo, setIsEditingLogo] = useState(false);
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminAuth, setShowAdminAuth] = useState(false);

  // Forms State
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = mockService.login(email);
    
    // For demo purposes, we accept any password if the user exists
    if (user) {
      if (user.status === UserStatus.SUSPENDED) {
          setError('Tu cuenta ha sido suspendida temporalmente. Contacta al administrador.');
          return;
      }
      if (user.status === UserStatus.PENDING) {
          setError('Tu solicitud está pendiente de aprobación por el administrador.');
          return;
      }
      onLogin(email);
    } else {
      setError('Usuario no encontrado. Por favor solicita una cuenta.');
    }
  };

  const handleRequestAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if(!reqName || !reqEmail) return;

    const users = mockService.getUsers();
    if(users.find(u => u.email === reqEmail)) {
        setModalMessage({ type: 'error', text: 'Este correo electrónico ya está registrado.' });
        return;
    }

    const newUser: User = {
        id: Date.now().toString(),
        name: reqName,
        email: reqEmail,
        role: UserRole.FAMILIA, // Default role, admin can change later
        status: UserStatus.PENDING, // Changed to Pending
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(reqName)}&background=random`
    };

    mockService.addUser(newUser);
    setModalMessage({ type: 'success', text: '¡Solicitud enviada! El administrador revisará tu petición.' });
    setReqName('');
    setReqEmail('');
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const user = mockService.getUsers().find(u => u.email === forgotEmail);
    
    if(user && user.status === UserStatus.ACTIVE) {
        // In a real app, send email. Here we simulate it for the user.
        setModalMessage({ type: 'success', text: `Hemos enviado un recordatorio a ${forgotEmail}. (Demo: Tu contraseña es 'password123')` });
    } else if (user && (user.status === UserStatus.SUSPENDED || user.status === UserStatus.PENDING)) {
        setModalMessage({ type: 'error', text: 'Esta cuenta no está activa. Contacta con administración.' });
    } else {
        setModalMessage({ type: 'error', text: 'No encontramos ninguna cuenta activa con este correo.' });
    }
  };

  const closeModal = () => {
      setShowRequestModal(false);
      setShowForgotModal(false);
      setModalMessage(null);
      setReqName('');
      setReqEmail('');
      setForgotEmail('');
  };

  const handleLogoEditClick = () => {
      if(isEditingLogo) {
          setIsEditingLogo(false);
          setShowAdminAuth(false);
          setAdminPassword('');
      } else {
          setShowAdminAuth(true);
      }
  };

  const verifyAdminAndEdit = () => {
      if(adminPassword === 'admin') {
          setShowAdminAuth(false);
          setIsEditingLogo(true);
          setNewLogoUrl(logoUrl);
      } else {
          alert('Contraseña incorrecta');
      }
  };

  const saveLogo = () => {
      if(newLogoUrl) {
          mockService.updateLogoUrl(newLogoUrl);
          setLogoUrl(newLogoUrl);
          setIsEditingLogo(false);
      }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 relative">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl overflow-hidden border border-stone-100 relative z-10">
        <div className="bg-rose-50 py-12 px-8 text-center border-b border-rose-100 flex flex-col items-center relative group">
          <div className="w-32 h-32 mb-6 rounded-full bg-white p-2 shadow-lg border-4 border-white overflow-hidden flex items-center justify-center relative">
             <img src={logoUrl} alt="Familia Flores" className="w-full h-full object-cover rounded-full" />
             <button 
                onClick={handleLogoEditClick}
                className="absolute bottom-1 right-1 bg-white shadow-md p-1.5 rounded-full text-stone-400 hover:text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Editar Logo (Admin)"
             >
                 <Edit2 size={12}/>
             </button>
          </div>
          
          {/* Logo Edit Interface */}
          {showAdminAuth && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur z-20 flex flex-col items-center justify-center p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h4 className="font-bold text-stone-800 mb-2">Acceso Admin</h4>
                  <input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} className="border p-2 rounded mb-2 w-full text-center" placeholder="Contraseña"/>
                  <button onClick={verifyAdminAndEdit} className="bg-stone-900 text-white px-4 py-2 rounded text-xs font-bold w-full">Verificar</button>
                  <button onClick={() => setShowAdminAuth(false)} className="mt-2 text-xs text-stone-400 underline">Cancelar</button>
              </div>
          )}
          
          {isEditingLogo && (
               <div className="absolute inset-0 bg-white/95 backdrop-blur z-20 flex flex-col items-center justify-center p-6 animate-[fadeIn_0.2s_ease-out]">
                  <h4 className="font-bold text-stone-800 mb-2">Nuevo URL del Logo</h4>
                  <input value={newLogoUrl} onChange={e => setNewLogoUrl(e.target.value)} className="border p-2 rounded mb-2 w-full text-xs" placeholder="https://..."/>
                  <button onClick={saveLogo} className="bg-rose-500 text-white px-4 py-2 rounded text-xs font-bold w-full flex items-center justify-center"><Save size={12} className="mr-2"/> Guardar</button>
                  <button onClick={() => setIsEditingLogo(false)} className="mt-2 text-xs text-stone-400 underline">Cancelar</button>
              </div>
          )}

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
                placeholder="nombre@familia.com"
              />
            </div>
            
            <div>
               <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-stone-600 font-serif">Contraseña</label>
                  <button type="button" onClick={() => setShowForgotModal(true)} className="text-xs text-rose-600 hover:text-rose-800 hover:underline font-bold">
                      ¿Olvidaste tu contraseña?
                  </button>
               </div>
              <input
                type="password"
                className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 focus:border-rose-300 outline-none transition-all text-stone-700"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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

          <div className="mt-10 pt-8 border-t border-stone-100 text-center">
            <p className="text-stone-400 text-sm mb-4">¿Aún no tienes acceso?</p>
            <button 
                onClick={() => setShowRequestModal(true)}
                className="text-sm text-stone-800 font-bold hover:text-rose-600 hover:underline font-serif flex items-center justify-center w-full"
            >
                <UserPlus className="w-4 h-4 mr-2" /> Solicitar Cuenta
            </button>
          </div>
        </div>
      </div>

      {/* --- MODALS --- */}
      
      {/* Request Account Modal */}
      {showRequestModal && (
          <div className="absolute inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative">
                  <button onClick={closeModal} className="absolute top-6 right-6 text-stone-400 hover:text-stone-800"><X size={20}/></button>
                  
                  <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                          <UserPlus className="w-8 h-8 text-rose-500"/>
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Solicitar Acceso</h3>
                      <p className="text-stone-500 text-sm mt-2">Únete al portal familiar.</p>
                  </div>

                  {modalMessage ? (
                      <div className={`p-4 rounded-xl mb-6 text-sm font-bold text-center ${modalMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                          {modalMessage.type === 'success' ? <CheckCircle className="w-8 h-8 mx-auto mb-2"/> : <AlertCircle className="w-8 h-8 mx-auto mb-2"/>}
                          {modalMessage.text}
                          {modalMessage.type === 'success' && (
                              <button onClick={closeModal} className="mt-4 block w-full py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">Cerrar</button>
                          )}
                      </div>
                  ) : (
                      <form onSubmit={handleRequestAccount} className="space-y-4">
                          <div className="relative">
                              <UserIcon className="absolute left-4 top-3.5 w-5 h-5 text-stone-400"/>
                              <input 
                                  required
                                  value={reqName}
                                  onChange={e => setReqName(e.target.value)}
                                  placeholder="Nombre Completo"
                                  className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-900 placeholder-stone-400"
                              />
                          </div>
                          <div className="relative">
                              <Mail className="absolute left-4 top-3.5 w-5 h-5 text-stone-400"/>
                              <input 
                                  required
                                  type="email"
                                  value={reqEmail}
                                  onChange={e => setReqEmail(e.target.value)}
                                  placeholder="Correo Electrónico"
                                  className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-900 placeholder-stone-400"
                              />
                          </div>
                          <button type="submit" className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-black transition-colors">
                              Enviar Solicitud
                          </button>
                      </form>
                  )}
              </div>
          </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
          <div className="absolute inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative">
                  <button onClick={closeModal} className="absolute top-6 right-6 text-stone-400 hover:text-stone-800"><X size={20}/></button>
                  
                  <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <KeyRound className="w-8 h-8 text-stone-500"/>
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Recuperar Clave</h3>
                      <p className="text-stone-500 text-sm mt-2">Te enviaremos un recordatorio.</p>
                  </div>

                  {modalMessage ? (
                      <div className={`p-4 rounded-xl mb-6 text-sm font-bold text-center ${modalMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                          {modalMessage.text}
                          {modalMessage.type === 'success' && (
                              <button onClick={closeModal} className="mt-4 block w-full py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">Entendido</button>
                          )}
                      </div>
                  ) : (
                      <form onSubmit={handleForgotPassword} className="space-y-4">
                          <div className="relative">
                              <Mail className="absolute left-4 top-3.5 w-5 h-5 text-stone-400"/>
                              <input 
                                  required
                                  type="email"
                                  value={forgotEmail}
                                  onChange={e => setForgotEmail(e.target.value)}
                                  placeholder="Tu Correo Electrónico"
                                  className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none"
                              />
                          </div>
                          <button type="submit" className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-black transition-colors">
                              Recordar Contraseña
                          </button>
                      </form>
                  )}
              </div>
          </div>
      )}
    </div>
  );
};