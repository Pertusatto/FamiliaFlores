
import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { Menu, X, Home, Users, BookOpen, Map, Calendar, Settings, LogOut, Image as ImageIcon, Gamepad2, Mic2, Landmark, Camera, Mail, HeartHandshake, User as UserIcon, Trash2, Save, Info } from 'lucide-react';
import { mockService } from '../services/mockService';
import { authService } from '../services/authService';
import { RichText } from './RichText';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
  onUserUpdate?: (user: User) => void;
}

const NavItem = ({ 
    page, 
    icon: Icon, 
    label, 
    restrictedTo, 
    userRole, 
    isActive, 
    onClick 
}: { 
    page: string, 
    icon: any, 
    label: string, 
    restrictedTo?: UserRole[], 
    userRole: UserRole, 
    isActive: boolean, 
    onClick: () => void 
}) => {
    if (restrictedTo && !restrictedTo.includes(userRole)) {
        return null;
    }

    return (
      <button
        onClick={onClick}
        className={`flex items-center w-full px-6 py-4 text-sm font-medium transition-all duration-300 rounded-2xl mb-2 ${
          isActive 
            ? 'bg-zinc-900 text-white shadow-lg shadow-zinc-200' 
            : 'text-zinc-500 hover:bg-rose-50 hover:text-rose-900'
        }`}
      >
        <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-rose-300' : 'text-zinc-400'}`} />
        <span className="tracking-wide font-serif">{label}</span>
      </button>
    );
};

export const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, currentPage, onNavigate, onUserUpdate }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [globalSettings, setGlobalSettings] = useState<{backgroundColor?: string, backgroundImage?: string, footerDisclaimer?: string}>({});
  
  // Profile Modal State
  const [isProfileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });

  useEffect(() => {
      const fetchData = async () => {
          try {
              const [logo, settings] = await Promise.all([
                  mockService.getLogoUrl(),
                  mockService.getGlobalSettings()
              ]);
              setLogoUrl(logo);
              setGlobalSettings(settings);
          } catch (e) {
              console.warn('Failed to load layout settings:', e);
          }
      };
      
      fetchData();
      window.addEventListener('ff-settings-updated', fetchData);
      return () => window.removeEventListener('ff-settings-updated', fetchData);
  }, []);

  useEffect(() => {
      if (user) {
          setProfileForm({ name: user.name, email: user.email });
      }
  }, [user]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const file = e.target.files[0];
        const newUrl = await mockService.uploadFile(file);
        await mockService.updateLogoUrl(newUrl);
        setLogoUrl(newUrl);
        window.dispatchEvent(new Event('ff-settings-updated'));
      } catch (err: any) {
        console.error('Logo upload failed:', err);
        alert(err?.message || 'Error al subir el logo.');
      } finally {
        e.target.value = '';
      }
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (user && e.target.files && e.target.files[0]) {
      try {
        const file = e.target.files[0];
        const newUrl = await mockService.uploadFile(file);
        await mockService.updateUserAvatar(user.id, newUrl);
        try {
          await authService.updateCurrentUserProfile({ photoURL: newUrl });
        } catch (authErr) {
          console.warn('Could not sync avatar to Auth profile:', authErr);
        }
        if (onUserUpdate) onUserUpdate({ ...user, avatar: newUrl });
      } catch (err: any) {
        console.error('Avatar upload failed:', err);
        alert(err?.message || 'Error al subir la foto de perfil.');
      } finally {
        e.target.value = '';
      }
    }
  };

  const handleSaveProfile = async () => {
      if (!user) return;
      const trimmedName = profileForm.name.trim();
      if (!trimmedName) {
          alert('El nombre no puede estar vacío.');
          return;
      }
      try {
          await mockService.updateUser({
              id: user.id,
              name: trimmedName,
          });
          try {
              await authService.updateCurrentUserProfile({ displayName: trimmedName });
          } catch (authErr) {
              console.warn('Could not sync displayName to Auth profile:', authErr);
          }
          if (onUserUpdate) {
              onUserUpdate({ ...user, name: trimmedName });
          }
          setProfileModalOpen(false);
      } catch (err: any) {
          console.error('Profile save failed:', err);
          alert(err?.message || 'Error al guardar tu perfil.');
      }
  };

  const handleDeleteAccount = async () => {
      if (!user) return;
      if (window.confirm("¿Estás seguro de que quieres eliminar tu cuenta permanentemente? Esta acción no se puede deshacer y borrará todos tus datos.")) {
          try {
              // 1. Delete Auth Account FIRST so requires-recent-login doesn't orphan/destroy the Firestore profile
              await authService.deleteAccount();
              // 2. Clean up Firestore profile (best effort)
              try {
                  await mockService.deleteUser(user.id);
              } catch (dbErr) {
                  console.warn('Auth account deleted, but Firestore profile cleanup failed:', dbErr);
              }
              
              setProfileModalOpen(false);
              onLogout();
          } catch (e: any) {
              console.error(e);
              if (e.code === 'auth/requires-recent-login') {
                  alert("Por seguridad, debes volver a iniciar sesión antes de eliminar tu cuenta.");
                  setProfileModalOpen(false);
                  onLogout();
              } else {
                  alert("Hubo un error al eliminar la cuenta. Contacta al administrador.");
              }
          }
      }
  };

  if (!user) return <>{children}</>;

  const handleNavClick = (page: string) => {
      onNavigate(page);
      setSidebarOpen(false);
  };

  const containerStyle = {
      backgroundColor: globalSettings.backgroundColor || '#fafaf9',
      backgroundImage: globalSettings.backgroundImage ? `url(${globalSettings.backgroundImage})` : 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
  };

  return (
    <div className="min-h-screen flex font-sans text-zinc-800 transition-colors duration-500" style={containerStyle}>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 w-full bg-zinc-900 z-20 px-6 py-4 flex justify-between items-center shadow-md">
        <div className="flex items-center space-x-3">
           <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden">
             {logoUrl && <img src={logoUrl} alt="Familia Flores" className="w-full h-full object-cover" />}
           </div>
           <span className="font-serif text-xl font-bold text-white">Familia Flores</span>
        </div>
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 text-white">
          {isSidebarOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar - White Stucco Style */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-72 h-dvh max-h-screen flex flex-col overflow-hidden bg-white transform transition-transform duration-500 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen shadow-2xl lg:shadow-xl shadow-zinc-200/50 rounded-r-[2.5rem] lg:rounded-r-none border-r border-zinc-100
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="shrink-0 flex flex-col items-center justify-center py-6 lg:py-8 border-b border-zinc-50 relative group">
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="relative">
            <div className="w-24 h-24 lg:w-28 lg:h-28 mb-3 lg:mb-4 rounded-full bg-rose-50 p-1 flex items-center justify-center shadow-sm border-2 border-white overflow-hidden">
              {logoUrl ? <img src={logoUrl} alt="Familia Flores" className="w-full h-full object-cover rounded-full" /> : <div className="w-full h-full bg-gray-200 animate-pulse"></div>}
            </div>
            
            {/* Admin Edit Logo Button */}
            {user.role === UserRole.ADMIN && (
              <label className="absolute bottom-3 lg:bottom-4 right-0 p-2 bg-white rounded-full shadow-md border border-zinc-100 cursor-pointer hover:bg-zinc-50 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0">
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleLogoUpload}
                />
                <Camera className="w-4 h-4 text-zinc-500" />
              </label>
            )}
          </div>
          
          <span className="font-serif text-2xl font-bold tracking-wide text-zinc-900">Familia Flores</span>
          <span className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] mt-1">Portal Privado</span>
        </div>

        {/* User Profile */}
        <div className="shrink-0 px-6 py-4 lg:py-6">
          <div className="relative group/profile">
              <div 
                className="flex items-center space-x-4 bg-zinc-50 p-4 rounded-3xl border border-zinc-100 cursor-pointer hover:bg-zinc-100 transition-colors"
                onClick={() => setProfileModalOpen(true)}
              >
                <div className="relative">
                    <img src={user.avatar} alt="Profile" className="w-12 h-12 rounded-full border-2 border-white shadow-sm object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-zinc-900 font-serif truncate">{user.name}</p>
                  <p className="text-xs text-rose-600 font-bold uppercase tracking-widest">{user.role.toLowerCase()}</p>
                </div>
                <Settings className="w-4 h-4 text-zinc-300 group-hover/profile:text-zinc-500 transition-colors"/>
              </div>
              
              {/* Quick Avatar Edit Button (Hover only) */}
              <label className="absolute top-4 left-4 w-12 h-12 flex items-center justify-center bg-black/40 text-white rounded-full opacity-0 group-hover/profile:opacity-100 cursor-pointer transition-opacity z-10" onClick={e => e.stopPropagation()}>
                    <Camera size={16} />
                    <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleAvatarUpload}
                    />
              </label>
          </div>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-2 space-y-1 touch-pan-y">
          <NavItem page="home" icon={Home} label="Inicio" userRole={user.role} isActive={currentPage === 'home'} onClick={() => handleNavClick('home')} />
          <NavItem page="genealogy" icon={Users} label="Árbol Genealógico" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'genealogy'} onClick={() => handleNavClick('genealogy')} />
          <NavItem page="familia" icon={HeartHandshake} label="Comunidad" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'familia'} onClick={() => handleNavClick('familia')} />
          <NavItem page="album" icon={ImageIcon} label="Álbum Familiar" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'album'} onClick={() => handleNavClick('album')} />
          <NavItem page="memories" icon={BookOpen} label="Memorias" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'memories'} onClick={() => handleNavClick('memories')} />
          <NavItem page="games" icon={Gamepad2} label="Reto Familiar" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'games'} onClick={() => handleNavClick('games')} />
          <NavItem page="gabinete" icon={Mic2} label="Gabinete AI" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} userRole={user.role} isActive={currentPage === 'gabinete'} onClick={() => handleNavClick('gabinete')} />
          <NavItem page="losvelez" icon={Map} label="Los Vélez" userRole={user.role} isActive={currentPage === 'losvelez'} onClick={() => handleNavClick('losvelez')} />
          <NavItem page="estancias" icon={Calendar} label="Estancias" userRole={user.role} isActive={currentPage === 'estancias'} onClick={() => handleNavClick('estancias')} />
          <NavItem page="fundacion" icon={Landmark} label="Fundación" userRole={user.role} isActive={currentPage === 'fundacion'} onClick={() => handleNavClick('fundacion')} />
          <NavItem page="admin" icon={Settings} label="Administración" restrictedTo={[UserRole.ADMIN]} userRole={user.role} isActive={currentPage === 'admin'} onClick={() => handleNavClick('admin')} />
        </nav>

        <div className="shrink-0 p-4 lg:p-6 border-t border-zinc-50 bg-white">
          <button 
            onClick={onLogout}
            className="flex items-center w-full px-6 py-3 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 rounded-2xl transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            <span className="font-serif">Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pt-24 lg:pt-0 min-h-screen overflow-y-auto lg:p-6 relative z-0 flex flex-col">
        <div className="max-w-7xl mx-auto lg:rounded-[2.5rem] min-h-[calc(100vh-3rem)] flex flex-col">
          <div className="flex-1">
            {children}
          </div>
          
          {/* Global Footer Disclaimer */}
          {globalSettings.footerDisclaimer && (
              <div className="mt-12 mb-6 px-8 text-center">
                  <div className="max-w-3xl mx-auto">
                      <div className="h-px bg-zinc-200 mb-6 w-full opacity-50"></div>
                      <div className="flex justify-center mb-2 text-zinc-300">
                          <Info size={16} />
                      </div>
                      <p className="text-[10px] text-zinc-400 font-medium leading-relaxed uppercase tracking-wider">
                          {globalSettings.footerDisclaimer}
                      </p>
                  </div>
              </div>
          )}
        </div>
      </main>

      {/* Profile Modal */}
      {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-8 sm:p-10 max-w-md w-full shadow-2xl max-h-[90dvh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-8">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Mi Perfil</h3>
                      <button onClick={() => setProfileModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X className="w-5 h-5"/></button>
                  </div>
                  
                  <div className="space-y-6">
                      <div className="flex justify-center mb-6">
                          <div className="relative">
                              <img src={user.avatar} className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"/>
                              <label className="absolute bottom-0 right-0 bg-stone-900 text-white p-2 rounded-full cursor-pointer hover:scale-110 transition-transform shadow-md">
                                  <Camera size={14}/>
                                  <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload}/>
                              </label>
                          </div>
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre</label>
                          <input 
                              value={profileForm.name} 
                              onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none font-bold text-stone-800"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Correo</label>
                          <input 
                              value={profileForm.email} 
                              readOnly
                              disabled
                              className="w-full p-4 bg-stone-100 rounded-2xl border-none outline-none text-stone-500 cursor-not-allowed"
                          />
                      </div>

                      <button onClick={handleSaveProfile} className="w-full py-4 bg-stone-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black transition-colors flex justify-center items-center">
                          <Save className="w-4 h-4 mr-2"/> Guardar Cambios
                      </button>

                      <div className="pt-6 border-t border-stone-100 mt-6">
                          <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-4">Zona de Peligro</h4>
                          <button onClick={handleDeleteAccount} className="w-full py-3 border border-red-200 text-red-500 rounded-2xl font-bold hover:bg-red-50 transition-colors flex justify-center items-center">
                              <Trash2 className="w-4 h-4 mr-2"/> Eliminar Cuenta
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-zinc-900/20 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};
