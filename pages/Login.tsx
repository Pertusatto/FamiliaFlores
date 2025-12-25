import React, { useState, useEffect } from 'react';
import { UserRole, UserStatus, User } from '../types';
import { mockService } from '../services/mockService';
import { authService } from '../services/authService';
import { X, UserPlus, KeyRound, Mail, User as UserIcon, Loader2, Globe } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [modalMessage, setModalMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Forms State
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPassword, setReqPassword] = useState('');
  const [reqConfirmPassword, setReqConfirmPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');

  useEffect(() => {
    mockService.getLogoUrl().then(setLogoUrl);
  }, []);

  const handleLoginSuccess = (user: User) => {
      if (user.status === UserStatus.SUSPENDED) {
          setError('Tu cuenta ha sido suspendida temporalmente. Contacta al administrador.');
          return;
      }
      onLogin(user);
  };

  const handleGoogleLogin = async () => {
      setLoading(true);
      setError('');
      try {
          const user = await authService.loginWithGoogle();
          handleLoginSuccess(user);
      } catch (err: any) {
          console.error(err);
          // Fallback to mock logic mostly irrelevant for Google, but handle API key error gracefully
          if(err.code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || err.message?.includes('api-key-not-valid')) {
             setError("Error de configuración: API Key inválida. Contacte al administrador.");
          } else {
             setError('Error al iniciar sesión con Google.');
          }
      } finally {
          setLoading(false);
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
        // TRY FIREBASE FIRST
        try {
            const user = await authService.loginWithEmail(email, password);
            handleLoginSuccess(user);
            return;
        } catch (firebaseErr: any) {
            // Handle specific Firebase configuration errors gracefully
            if (firebaseErr.code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || 
                firebaseErr.message?.includes('api-key-not-valid') ||
                firebaseErr.code === 'auth/operation-not-allowed') {
               console.warn("Firebase config invalid, falling back to mock.");
               // Fall through to Mock Service
            } else if (firebaseErr.code === 'auth/invalid-credential' || firebaseErr.code === 'auth/user-not-found' || firebaseErr.code === 'auth/wrong-password') {
               // This is a genuine login error, but we fall through to mock service check just in case it's a mock user
            } else {
                console.warn("Firebase Auth Error:", firebaseErr);
            }
        }

        // FALLBACK TO MOCK SERVICE
        const user = await mockService.login(email, password);
        if (user) {
          handleLoginSuccess(user);
        } else {
          setError('Credenciales incorrectas o usuario no encontrado.');
        }
    } catch (err) {
        setError('Error de conexión.');
    } finally {
        setLoading(false);
    }
  };

  const handleRequestAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!reqName || !reqEmail || !reqPassword) return;

    if(reqPassword !== reqConfirmPassword) {
        setModalMessage({ type: 'error', text: 'Las contraseñas no coinciden.' });
        return;
    }

    try {
        // Try Firebase Registration
        await authService.register(reqName, reqEmail, reqPassword);
        setModalMessage({ type: 'success', text: '¡Cuenta creada! Espera la aprobación del administrador.' });
        
        // Notify Admin (Mock)
        await mockService.sendAdminNotification(
            `Nueva Solicitud de Acceso: ${reqName}`,
            `El usuario ${reqName} (${reqEmail}) se ha registrado mediante Firebase.`
        );
    } catch (err: any) {
        // If Firebase fails (e.g. config error), use Mock
        const users = await mockService.getUsers();
        if(users.find(u => u.email === reqEmail)) {
            setModalMessage({ type: 'error', text: 'Este correo electrónico ya está registrado.' });
            return;
        }
        await mockService.addUser({
            id: Date.now().toString(),
            name: reqName,
            email: reqEmail,
            password: reqPassword,
            role: UserRole.FAMILIA,
            status: UserStatus.PENDING,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(reqName)}&background=random`
        });
        setModalMessage({ type: 'success', text: '¡Solicitud enviada! (Modo Demo)' });
    }

    setReqName('');
    setReqEmail('');
    setReqPassword('');
    setReqConfirmPassword('');
  };

  const closeModal = () => {
      setShowRequestModal(false);
      setShowForgotModal(false);
      setModalMessage(null);
      setReqName('');
      setReqEmail('');
      setReqPassword('');
      setReqConfirmPassword('');
      setForgotEmail('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 relative">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl overflow-hidden border border-stone-100 relative z-10">
        <div className="bg-rose-50 py-12 px-8 text-center border-b border-rose-100 flex flex-col items-center relative group">
          <div className="w-32 h-32 mb-6 rounded-full bg-white p-2 shadow-lg border-4 border-white overflow-hidden flex items-center justify-center relative">
             {logoUrl ? <img src={logoUrl} alt="Familia Flores" className="w-full h-full object-cover rounded-full" /> : <div className="animate-pulse bg-gray-200 w-full h-full rounded-full"></div>}
          </div>
          
          <h1 className="text-4xl font-serif font-bold text-stone-800 mb-2 tracking-wide">Familia Flores</h1>
          <p className="text-stone-500 text-xs tracking-[0.2em] uppercase">Portal Privado</p>
        </div>
        
        <div className="p-10">
          <div className="mb-6">
              <button 
                type="button" 
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full bg-white border border-stone-200 text-stone-700 py-3 rounded-2xl font-bold flex items-center justify-center hover:bg-stone-50 transition-colors shadow-sm mb-4"
              >
                  {loading ? <Loader2 className="animate-spin w-5 h-5"/> : (
                      <>
                        <Globe className="w-5 h-5 mr-3 text-blue-500" /> 
                        Acceder con Google
                      </>
                  )}
              </button>
              
              <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-stone-100"></div>
                  <span className="flex-shrink-0 mx-4 text-stone-300 text-xs font-bold uppercase">O usa tu correo</span>
                  <div className="flex-grow border-t border-stone-100"></div>
              </div>
          </div>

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
                required
                className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 focus:border-rose-300 outline-none transition-all text-stone-700"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && <div className="text-red-700 bg-red-50 p-4 rounded-xl text-sm text-center font-bold border border-red-100">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg shadow-stone-200 flex items-center justify-center"
            >
              {loading ? <Loader2 className="animate-spin w-6 h-6"/> : 'Entrar'}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-stone-100 text-center">
            <p className="text-stone-400 text-sm mb-4">¿Aún no tienes acceso?</p>
            <button 
                onClick={() => setShowRequestModal(true)}
                className="text-sm text-stone-800 font-bold hover:text-rose-600 hover:underline font-serif flex items-center justify-center w-full"
            >
                <UserPlus className="w-4 h-4 mr-2" /> Crear Cuenta
            </button>
          </div>
        </div>
      </div>
      
      {/* Request Account Modal */}
      {showRequestModal && (
          <div className="absolute inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative">
                  <button onClick={closeModal} className="absolute top-6 right-6 text-stone-400 hover:text-stone-800"><X size={20}/></button>
                  
                  <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                          <UserPlus className="w-8 h-8 text-rose-500"/>
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Crear Cuenta</h3>
                      <p className="text-stone-500 text-sm mt-2">Únete al portal familiar.</p>
                  </div>

                  {modalMessage ? (
                      <div className={`p-4 rounded-xl mb-6 text-sm font-bold text-center ${modalMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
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
                          <div className="relative">
                              <KeyRound className="absolute left-4 top-3.5 w-5 h-5 text-stone-400"/>
                              <input 
                                  required
                                  type="password"
                                  value={reqPassword}
                                  onChange={e => setReqPassword(e.target.value)}
                                  placeholder="Elige una contraseña"
                                  className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-900 placeholder-stone-400"
                              />
                          </div>
                          <div className="relative">
                              <KeyRound className="absolute left-4 top-3.5 w-5 h-5 text-stone-400"/>
                              <input 
                                  required
                                  type="password"
                                  value={reqConfirmPassword}
                                  onChange={e => setReqConfirmPassword(e.target.value)}
                                  placeholder="Confirma la contraseña"
                                  className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-900 placeholder-stone-400"
                              />
                          </div>
                          <button type="submit" className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-black transition-colors">
                              Registrarse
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
                      <form className="space-y-4">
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
                          <button type="button" onClick={() => setModalMessage({ type: 'success', text: 'Función en mantenimiento.' })} className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-black transition-colors">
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