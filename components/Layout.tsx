import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Menu, X, Home, Users, BookOpen, Map, Calendar, Settings, LogOut, Image as ImageIcon, Gamepad2, Mic2 } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, currentPage, onNavigate }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return <>{children}</>;

  const NavItem = ({ page, icon: Icon, label, restrictedTo }: { page: string, icon: any, label: string, restrictedTo?: UserRole[] }) => {
    if (restrictedTo && !restrictedTo.includes(user.role)) return null;
    
    // Visitante restrictions
    if (user.role === UserRole.VISITANTE && (page === 'genealogy' || page === 'album' || page === 'admin' || page === 'games' || page === 'gabinete')) return null;
    // Colaborador restrictions
    if (user.role === UserRole.COLABORADOR && (page === 'album' || page === 'genealogy' || page === 'admin' || page === 'games' || page === 'gabinete')) return null;

    const isActive = currentPage === page;
    return (
      <button
        onClick={() => {
          onNavigate(page);
          setSidebarOpen(false);
        }}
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

  const LogoIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
      {/* Background Circle */}
      <circle cx="50" cy="50" r="48" fill="#FFF1F2" />
      
      {/* Building Shape - Pink House */}
      <path d="M25 35 L75 35 V85 H25 V35 Z" fill="#FBCFE8" /> {/* Main body rose-200 */}
      
      {/* Roof */}
      <path d="M22 35 L50 15 L78 35" fill="#FDA4AF" stroke="#F43F5E" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M25 35 L75 35" stroke="#FFFFFF" strokeWidth="2"/>

      {/* White Trim / Quoins */}
      <rect x="25" y="35" width="4" height="50" fill="#FFFFFF" opacity="0.8"/>
      <rect x="71" y="35" width="4" height="50" fill="#FFFFFF" opacity="0.8"/>
      
      {/* Horizontal Trim Lines */}
      <line x1="29" y1="55" x2="71" y2="55" stroke="#FFFFFF" strokeWidth="2" />

      {/* Top Windows */}
      <rect x="35" y="40" width="10" height="12" fill="#78350F" rx="1"/>
      <rect x="55" y="40" width="10" height="12" fill="#78350F" rx="1"/>
      {/* Top Balconies */}
      <rect x="34" y="50" width="12" height="4" fill="#000000" rx="1"/>
      <rect x="54" y="50" width="12" height="4" fill="#000000" rx="1"/>

      {/* Bottom Windows/Doors */}
      <rect x="35" y="62" width="10" height="18" fill="#92400E" rx="1"/> {/* Wooden Door/Shutter */}
      <rect x="55" y="62" width="10" height="18" fill="#92400E" rx="1"/>

      {/* Main Balconies (Ironwork) */}
      <path d="M33 72 H47 V80 H33 Z" fill="none" stroke="#1F2937" strokeWidth="1"/>
      <path d="M35 72 V80 M38 72 V80 M41 72 V80 M44 72 V80" stroke="#1F2937" strokeWidth="0.5"/>
      
      <path d="M53 72 H67 V80 H53 Z" fill="none" stroke="#1F2937" strokeWidth="1"/>
      <path d="M55 72 V80 M58 72 V80 M61 72 V80 M64 72 V80" stroke="#1F2937" strokeWidth="0.5"/>

      {/* Tree (Optional hints of green on side) */}
      <path d="M20 60 Q15 65 20 70 Q10 75 20 80" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
    </svg>
  );

  return (
    <div className="min-h-screen bg-stone-50 flex font-sans text-zinc-800">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 w-full bg-zinc-900 z-20 px-6 py-4 flex justify-between items-center shadow-md">
        <div className="flex items-center space-x-3">
           <div className="w-8 h-8 rounded-full bg-white p-0.5 overflow-hidden">
             <LogoIcon className="w-full h-full" />
           </div>
           <span className="font-serif text-xl font-bold text-white">Familia Flores</span>
        </div>
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 text-white">
          {isSidebarOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar - White Stucco Style */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-white transform transition-transform duration-500 ease-out lg:translate-x-0 lg:static lg:h-screen lg:flex lg:flex-col shadow-2xl lg:shadow-xl shadow-zinc-200/50 rounded-r-[2.5rem] lg:rounded-r-none border-r border-zinc-100
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="flex flex-col items-center justify-center py-8 border-b border-zinc-50">
          <div className="w-28 h-28 mb-4 rounded-full bg-rose-50 p-2 flex items-center justify-center shadow-sm overflow-hidden border-4 border-white">
             <LogoIcon className="w-full h-full drop-shadow-sm" />
          </div>
          <span className="font-serif text-2xl font-bold tracking-wide text-zinc-900">Familia Flores</span>
          <span className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] mt-1">Portal Privado</span>
        </div>

        {/* User Profile */}
        <div className="px-6 py-6">
          <div className="flex items-center space-x-4 bg-zinc-50 p-4 rounded-3xl border border-zinc-100">
            <img src={user.avatar} alt="Profile" className="w-12 h-12 rounded-full border-2 border-white shadow-sm object-cover" />
            <div>
              <p className="text-sm font-bold text-zinc-900 font-serif">{user.name}</p>
              <p className="text-xs text-rose-600 font-bold uppercase tracking-widest">{user.role.toLowerCase()}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 space-y-1">
          <NavItem page="home" icon={Home} label="Inicio" />
          <NavItem page="genealogy" icon={Users} label="Árbol Genealógico" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} />
          <NavItem page="album" icon={ImageIcon} label="Álbum Familiar" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} />
          <NavItem page="memories" icon={BookOpen} label="Memorias" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} />
          <NavItem page="games" icon={Gamepad2} label="Juegos" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} />
          <NavItem page="gabinete" icon={Mic2} label="Gabinete AI" restrictedTo={[UserRole.ADMIN, UserRole.FAMILIA]} />
          <NavItem page="losvelez" icon={Map} label="Los Vélez" />
          <NavItem page="estancias" icon={Calendar} label="Estancias" />
          <NavItem page="admin" icon={Settings} label="Administración" restrictedTo={[UserRole.ADMIN]} />
        </nav>

        <div className="p-6 border-t border-zinc-50">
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
      <main className="flex-1 pt-24 lg:pt-0 min-h-screen overflow-y-auto bg-stone-50 lg:p-6">
        <div className="max-w-7xl mx-auto lg:rounded-[2.5rem] min-h-[calc(100vh-3rem)]">
          {children}
        </div>
      </main>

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