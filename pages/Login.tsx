import React, { useState } from 'react';
import { dbService } from '../services/database';
import { CheckCircle, ArrowLeft, Loader2 } from 'lucide-react';

interface LoginProps {
  onLogin: (email: string) => void;
}

type ViewState = 'LOGIN' | 'FORGOT' | 'REQUEST' | 'REGISTER';

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [view, setView] = useState<ViewState>('LOGIN');
  
  // Login State
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Request State
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqReason, setReqReason] = useState('');
  
  // Feedback State
  const [successMsg, setSuccessMsg] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
        await dbService.login(email, password);
        onLogin(email); // Parent handles redirection via Auth state
    } catch (err: any) {
        if(err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
             setError('Credenciales incorrectas.');
        } else {
             setError('Error al iniciar sesión. Verifica tu conexión.');
             console.error(err);
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setIsLoading(true);
      try {
          await dbService.register(email, password, name);
          onLogin(email); // Automatically logs in after register
      } catch (err: any) {
          console.error(err);
          if (err.code === 'auth/email-already-in-use') {
              setError('Este correo ya está registrado.');
          } else if (err.code === 'auth/weak-password') {
              setError('La contraseña debe tener al menos 6 caracteres.');
          } else if (err.code === 'auth/configuration-not-found' || err.code === 'auth/operation-not-allowed') {
              setError('⚠️ Error de Configuración: Debes habilitar "Email/Password" en la consola de Firebase > Authentication > Sign-in method.');
          } else {
              setError('Error al registrarse: ' + err.message);
          }
      } finally {
          setIsLoading(false);
      }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
        await dbService.resetPassword(email);
        setSuccessMsg(`Se ha enviado un enlace de recuperación a ${email}`);
        setTimeout(() => {
            setSuccessMsg('');
            setView('LOGIN');
        }, 4000);
    } catch (err) {
        setError('Error al enviar correo.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
        await dbService.addAccountRequest({
            name: reqName,
            email: reqEmail,
            reason: reqReason
        });
        setSuccessMsg('Solicitud enviada al administrador. Te avisaremos pronto.');
        setTimeout(() => {
            setSuccessMsg('');
            setView('LOGIN');
            setReqName('');
            setReqEmail('');
            setReqReason('');
        }, 3000);
    } catch(err) {
        setError('Error al enviar solicitud.');
    } finally {
        setIsLoading(false);
    }
  };

  const LogoIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="48" fill="#FFF1F2" />
      <path d="M25 35 L75 35 V85 H25 V35 Z" fill="#FBCFE8" /> 
      <path d="M22 35 L50 15 L78 35" fill="#FDA4AF" stroke="#F43F5E" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M25 35 L75 35" stroke="#FFFFFF" strokeWidth="2"/>
      <rect x="25" y="35" width="4" height="50" fill="#FFFFFF" opacity="0.8"/>
      <rect x="71" y="35" width="4" height="50" fill="#FFFFFF" opacity="0.8"/>
      <line x1="29" y1="55" x2="71" y2="55" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="35" y="40" width="10" height="12" fill="#78350F" rx="1"/>
      <rect x="55" y="40" width="10" height="12" fill="#78350F" rx="1"/>
      <rect x="34" y="50" width="12" height="4" fill="#000000" rx="1"/>
      <rect x="54" y="50" width="12" height="4" fill="#000000" rx="1"/>
      <rect x="35" y="62" width="10" height="18" fill="#92400E" rx="1"/> 
      <rect x="55" y="62" width="10" height="18" fill="#92400E" rx="1"/>
      <path d="M33 72 H47 V80 H33 Z" fill="none" stroke="#1F2937" strokeWidth="1"/>
      <path d="M35 72 V80 M38 72 V80 M41 72 V80 M44 72 V80" stroke="#1F2937" strokeWidth="0.5"/>
      <path d="M53 72 H67 V80 H53 Z" fill="none" stroke="#1F2937" strokeWidth="1"/>
      <path d="M55 72 V80 M58 72 V80 M61 72 V80 M64 72 V80" stroke="#1F2937" strokeWidth="0.5"/>
      <path d="M20 60 Q15 65 20 70 Q10 75 20 80" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
    </svg>
  );

  if (successMsg) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
            <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl p-10 text-center border border-stone-100">
                <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-6" />
                <h2 className="text-2xl font-serif font-bold text-stone-800 mb-2">¡Todo listo!</h2>
                <p className="text-stone-500">{successMsg}</p>
            </div>
        </div>
      );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl overflow-hidden border border-stone-100 transition-all duration-300">
        
        {/* Header - Changes based on view */}
        <div className="bg-rose-50 py-10 px-8 text-center border-b border-rose-100 flex flex-col items-center relative">
          {view !== 'LOGIN' && (
              <button onClick={() => {setView('LOGIN'); setError('');}} className="absolute top-6 left-6 p-2 text-stone-400 hover:text-stone-800 bg-white/50 rounded-full">
                  <ArrowLeft size={20}/>
              </button>
          )}
          <div className="w-24 h-24 mb-4 rounded-full bg-white p-2 shadow-lg border-4 border-white overflow-hidden">
             <LogoIcon className="w-full h-full object-cover" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-stone-800 mb-1 tracking-wide">
              {view === 'LOGIN' && 'Familia Flores'}
              {view === 'REGISTER' && 'Crear Cuenta'}
              {view === 'FORGOT' && 'Recuperar Contraseña'}
              {view === 'REQUEST' && 'Solicitar Acceso'}
          </h1>
          <p className="text-stone-500 text-[10px] tracking-[0.2em] uppercase">
              {view === 'LOGIN' ? 'Portal Privado' : 'Gestión de Cuenta'}
          </p>
        </div>
        
        <div className="p-10">
          
          {/* LOGIN FORM */}
          {view === 'LOGIN' && (
            <>
                <form onSubmit={handleLoginSubmit} className="space-y-6">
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
                        <button type="button" onClick={() => {setView('FORGOT'); setError('');}} className="text-xs text-rose-600 hover:text-rose-800 hover:underline">¿Olvidaste tu contraseña?</button>
                    </div>
                    <input
                        type="password"
                        className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 focus:border-rose-300 outline-none transition-all text-stone-700"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    </div>

                    {error && <div className="text-red-700 bg-red-50 p-4 rounded-xl text-sm text-center font-bold border border-red-100">{error}</div>}

                    <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg shadow-stone-200 flex items-center justify-center"
                    >
                    {isLoading ? <Loader2 className="animate-spin w-5 h-5"/> : 'Entrar'}
                    </button>
                </form>

                <div className="mt-8 text-center pt-8 border-t border-stone-100">
                    <p className="text-xs text-stone-400 mb-4">¿No tienes credenciales?</p>
                    <div className="flex flex-col gap-3">
                        <button onClick={() => {setView('REGISTER'); setError('');}} className="text-sm font-bold text-rose-600 hover:text-rose-800 hover:underline">Registrarse (Primer usuario será Admin)</button>
                        <button onClick={() => {setView('REQUEST'); setError('');}} className="text-xs text-stone-500 hover:text-stone-800 hover:underline">Solicitar Acceso Manual</button>
                    </div>
                </div>
            </>
          )}

          {/* REGISTER FORM */}
          {view === 'REGISTER' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                   <div>
                    <label className="block text-sm font-bold text-stone-600 mb-2 font-serif">Nombre Completo</label>
                    <input
                        type="text"
                        required
                        className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                   </div>
                   <div>
                    <label className="block text-sm font-bold text-stone-600 mb-2 font-serif">Correo Electrónico</label>
                    <input
                        type="email"
                        required
                        className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                   </div>
                   <div>
                    <label className="block text-sm font-bold text-stone-600 mb-2 font-serif">Contraseña</label>
                    <input
                        type="password"
                        required
                        className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                   </div>

                   {error && <div className="text-red-700 bg-red-50 p-4 rounded-xl text-sm text-center font-bold border border-red-100">{error}</div>}

                   <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg flex items-center justify-center"
                   >
                    {isLoading ? <Loader2 className="animate-spin w-5 h-5"/> : 'Crear Cuenta'}
                   </button>
              </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {view === 'FORGOT' && (
              <form onSubmit={handleResetSubmit} className="space-y-6">
                   <p className="text-sm text-stone-500 mb-4 leading-relaxed">
                       Introduce tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
                   </p>
                   <div>
                    <label className="block text-sm font-bold text-stone-600 mb-2 font-serif">Correo Electrónico</label>
                    <input
                        type="email"
                        required
                        className="w-full px-6 py-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                   </div>
                   <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg flex items-center justify-center"
                    >
                    {isLoading ? <Loader2 className="animate-spin w-5 h-5"/> : 'Enviar Enlace'}
                   </button>
              </form>
          )}

          {/* REQUEST ACCOUNT FORM */}
          {view === 'REQUEST' && (
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                   <p className="text-sm text-stone-500 mb-4 leading-relaxed">
                       El portal es privado. Envía una solicitud al administrador para que verifique tu identidad y cree tu cuenta manualmente.
                   </p>
                   <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre Completo</label>
                    <input
                        type="text"
                        required
                        className="w-full p-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={reqName}
                        onChange={(e) => setReqName(e.target.value)}
                    />
                   </div>
                   <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Correo Electrónico</label>
                    <input
                        type="email"
                        required
                        className="w-full p-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700"
                        value={reqEmail}
                        onChange={(e) => setReqEmail(e.target.value)}
                    />
                   </div>
                   <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Motivo / Parentesco</label>
                    <textarea
                        required
                        rows={2}
                        className="w-full p-4 border border-stone-200 rounded-2xl bg-stone-50 focus:ring-2 focus:ring-rose-200 outline-none text-stone-700 resize-none"
                        placeholder="Soy hijo de..."
                        value={reqReason}
                        onChange={(e) => setReqReason(e.target.value)}
                    />
                   </div>
                   <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-stone-800 text-white py-4 rounded-2xl font-serif font-bold text-lg hover:bg-stone-900 transition-colors shadow-lg mt-2 flex items-center justify-center"
                    >
                    {isLoading ? <Loader2 className="animate-spin w-5 h-5"/> : 'Enviar Solicitud'}
                   </button>
              </form>
          )}

        </div>
      </div>
    </div>
  );
};