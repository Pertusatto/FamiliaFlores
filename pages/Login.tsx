
import React, { useState, useEffect } from 'react';
import { UserRole, UserStatus, User } from '../types';
import { mockService } from '../services/mockService';
import { authService } from '../services/authService';
import { X, UserPlus, KeyRound, Mail, User as UserIcon, Loader2, Globe, Image as ImageIcon, CheckCircle, ArrowLeft, RefreshCw, LogIn } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Verification Screen State
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [resendStatus, setResendStatus] = useState('');

  // Modals State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [modalMessage, setModalMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Forms State
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPassword, setReqPassword] = useState('');
  const [reqConfirmPassword, setReqConfirmPassword] = useState('');
  const [reqRole, setReqRole] = useState<UserRole>(UserRole.FAMILIA);
  const [reqPhoto, setReqPhoto] = useState<File | null>(null);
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
          if(err.code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || err.message?.includes('api-key-not-valid')) {
             setError("Error de configuración: API Key inválida. Contacte al administrador.");
          } else {
             setError('Error al iniciar sesión con Google.');
          }
      } finally {
          setLoading(false);
      }
  };

  // Wrapper for Modal Google Signup to handle errors in modal context
  const handleGoogleSignup = async () => {
      setLoading(true);
      setModalMessage(null);
      try {
          const user = await authService.loginWithGoogle();
          handleLoginSuccess(user);
      } catch (err: any) {
          console.error(err);
          setModalMessage({ type: 'error', text: 'Error al conectar con Google.' });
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
            // Handle verification error specifically
            if (firebaseErr.message === 'auth/email-not-verified') {
                setVerificationEmail(email);
                setShowVerification(true);
                setLoading(false);
                return;
            }

            if (firebaseErr.code === 'auth/invalid-credential' || firebaseErr.code === 'auth/user-not-found' || firebaseErr.code === 'auth/wrong-password') {
               setError('Contraseña o correo incorrectos');
               setLoading(false);
               return;
            } 
            
            console.warn("Firebase Auth Error:", firebaseErr);
        }

        // FALLBACK TO MOCK SERVICE (Only if Firebase failed for non-credential reasons)
        const user = await mockService.login(email, password);
        if (user) {
          handleLoginSuccess(user);
        } else {
          setError('Contraseña o correo incorrectos');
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
        let avatarUrl = '';
        if (reqPhoto) {
             avatarUrl = await mockService.uploadFile(reqPhoto);
        }

        // Try Firebase Registration
        await authService.register(reqName, reqEmail, reqPassword, reqRole, avatarUrl);
        
        // On success, show verification screen
        closeModal();
        setVerificationEmail(reqEmail);
        // We set password in state temporarily to allow resend if needed
        setEmail(reqEmail);
        setPassword(reqPassword);
        setShowVerification(true);
        
    } catch (err: any) {
        if (err.code === 'auth/email-already-in-use') {
             setModalMessage({ type: 'error', text: 'El correo ya está registrado. ¿Iniciar sesión?' });
             return;
        }

        // Fallback for Demo Mode (Mock Service)
        const users = await mockService.getUsers();
        if(users.find(u => u.email === reqEmail)) {
            setModalMessage({ type: 'error', text: 'El correo ya está registrado.' });
            return;
        }
        await mockService.addUser({
            id: Date.now().toString(),
            name: reqName,
            email: reqEmail,
            password: reqPassword,
            role: reqRole,
            status: reqRole === UserRole.ADMIN ? UserStatus.PENDING : UserStatus.ACTIVE,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(reqName)}&background=random`
        });
        
        // Success in demo mode - close modal and prep login
        closeModal();
        setEmail(reqEmail);
        setPassword(reqPassword);
        setError('¡Cuenta creada (Modo Demo)! Por favor inicia sesión.');
    }

    setReqName('');
    setReqEmail('');
    setReqPassword('');
    setReqConfirmPassword('');
    setReqPhoto(null);
  };

  const handleResendVerification = async () => {
      if(!verificationEmail || !password) {
          setResendStatus("Ingresa tu contraseña en el login para reenviar.");
          return;
      }
      setResendStatus("Enviando...");
      try {
          await authService.resendVerificationEmail(verificationEmail, password);
          setResendStatus("¡Correo enviado de nuevo!");
      } catch (e) {
          setResendStatus("Error al reenviar. Intenta iniciar sesión de nuevo.");
      }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;

    try {
        await authService.resetPassword(forgotEmail);
        setModalMessage({ type: 'success', text: 'Si el correo existe, recibirás un enlace para restablecer tu contraseña.' });
    } catch (err: any) {
        console.error(err);
        if (err.code === 'auth/invalid-email') {
             setModalMessage({ type: 'error', text: 'Correo electrónico inválido.' });
        } else {
             // For security reasons, often best not to reveal if user exists, but can handle specific codes if needed
             setModalMessage({ type: 'error', text: 'Hubo un error al enviar la solicitud.' });
        }
    }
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
      setReqPhoto(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 relative">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl overflow-hidden border border-stone-100 relative z-10">
        
        {/* Header Section */}
        <div className="bg-rose-50 py-12 px-8 text-center border-b border-rose-100 flex flex-col items-center relative group">
          <div className="w-32 h-32 mb-6 rounded-full bg-white p-2 shadow-lg border-4 border-white overflow-hidden flex items-center justify-center relative">
             {logoUrl ? <img src={logoUrl} alt="Familia Flores" className="w-full h-full object-cover rounded-full" /> : <div className="animate-pulse bg-gray-200 w-full h-full rounded-full"></div>}
          </div>
          
          <h1 className="text-4xl font-serif font-bold text-stone-800 mb-2 tracking-wide">Familia Flores</h1>
          <p className="text-stone-500 text-xs tracking-[0.2em] uppercase">Portal Privado</p>
        </div>
        
        <div className="p-10">
          {showVerification ? (
              // VERIFICATION SCREEN
              <div className="flex flex-col items-center text-center animate-[fadeIn_0.3s_ease-out]">
                  <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
                      <Mail className="w-10 h-10 text-emerald-500 animate-pulse"/>
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">Verifica tu Correo</h3>
                  <p className="text-stone-500 text-sm mb-6 leading-relaxed">
                      Hemos enviado un enlace de confirmación a <br/>
                      <span className="font-bold text-stone-700">{verificationEmail}</span>.
                      <br/>Por favor, revisa tu bandeja de entrada (y spam).
                  </p>

                  <div className="w-full space-y-3">
                      <button 
                        onClick={() => setShowVerification(false)}
                        className="w-full bg-stone-900 text-white py-3 rounded-2xl font-bold hover:bg-black transition-colors flex items-center justify-center"
                      >
                          <LogIn className="w-4 h-4 mr-2"/> Ir a Iniciar Sesión
                      </button>
                      <button 
                        onClick={handleResendVerification}
                        className="w-full bg-white border border-stone-200 text-stone-600 py-3 rounded-2xl font-bold hover:bg-stone-50 transition-colors flex items-center justify-center"
                      >
                          <RefreshCw className="w-4 h-4 mr-2"/> Reenviar Correo
                      </button>
                  </div>
                  {resendStatus && <p className="text-xs text-rose-500 font-bold mt-4">{resendStatus}</p>}
              </div>
          ) : (
              // LOGIN SCREEN
              <>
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

                    {error && <div className="text-emerald-700 bg-emerald-50 p-4 rounded-xl text-sm text-center font-bold border border-emerald-100">{error}</div>}
                    {error && !error.includes('creada') && <div className="text-red-700 bg-red-50 p-4 rounded-xl text-sm text-center font-bold border border-red-100 -mt-10">{error}</div>}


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
              </>
          )}
        </div>
      </div>
      
      {/* Request Account Modal */}
      {showRequestModal && (
          <div className="absolute inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]">
              <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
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
                          {modalMessage.type === 'error' && (
                              <button onClick={() => setModalMessage(null)} className="mt-4 block w-full py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200">Intentar de nuevo</button>
                          )}
                      </div>
                  ) : (
                      <>
                        <button 
                            type="button" 
                            onClick={handleGoogleSignup}
                            disabled={loading}
                            className="w-full bg-white border border-stone-200 text-stone-700 py-3 rounded-2xl font-bold flex items-center justify-center hover:bg-stone-50 transition-colors shadow-sm mb-6"
                        >
                            {loading ? <Loader2 className="animate-spin w-5 h-5"/> : (
                                <>
                                    <Globe className="w-5 h-5 mr-3 text-blue-500" /> 
                                    Registrarse con Google
                                </>
                            )}
                        </button>

                        <div className="relative flex py-2 items-center mb-6">
                            <div className="flex-grow border-t border-stone-100"></div>
                            <span className="flex-shrink-0 mx-4 text-stone-300 text-xs font-bold uppercase">O con correo</span>
                            <div className="flex-grow border-t border-stone-100"></div>
                        </div>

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
                          
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2 ml-1">Categoría</label>
                              <div className="grid grid-cols-2 gap-2">
                                  {Object.values(UserRole).map(role => (
                                      <button
                                        key={role}
                                        type="button"
                                        onClick={() => setReqRole(role)}
                                        className={`py-2 rounded-lg text-xs font-bold uppercase transition-all ${reqRole === role ? 'bg-stone-800 text-white shadow-md' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}
                                      >
                                          {role}
                                      </button>
                                  ))}
                              </div>
                          </div>

                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2 ml-1">Foto de Perfil (Opcional)</label>
                              <label className="flex items-center justify-center p-4 bg-stone-50 rounded-xl border-2 border-dashed border-stone-200 cursor-pointer hover:bg-stone-100 transition-colors">
                                  <ImageIcon className="w-5 h-5 text-stone-400 mr-2"/>
                                  <span className="text-sm text-stone-500 font-bold">{reqPhoto ? reqPhoto.name : 'Subir Imagen'}</span>
                                  <input type="file" className="hidden" accept="image/*" onChange={e => setReqPhoto(e.target.files ? e.target.files[0] : null)} />
                              </label>
                          </div>

                          <button type="submit" className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-black transition-colors shadow-lg">
                              Registrarse
                          </button>
                      </form>
                      </>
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
                          {modalMessage.type === 'error' && (
                              <button onClick={() => setModalMessage(null)} className="mt-4 block w-full py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200">Intentar de nuevo</button>
                          )}
                      </div>
                  ) : (
                      <form className="space-y-4" onSubmit={handleForgotPassword}>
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
