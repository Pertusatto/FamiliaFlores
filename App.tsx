import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Estancias } from './pages/Estancias';
import { Genealogy } from './pages/Genealogy';
import { Memories } from './pages/Memories';
import { LosVelez } from './pages/LosVelez';
import { Admin } from './pages/Admin';
import { Album } from './pages/Album'; 
import { Games } from './pages/Games';
import { Gabinete } from './pages/Gabinete'; 
import { Fundacion } from './pages/Fundacion'; 
import { FamilyDirectory } from './pages/FamilyDirectory'; // New Import
import { User, UserRole } from './types';
import { mockService } from './services/mockService';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState('home');

  const handleLogin = (validatedUser: User) => {
    setUser(validatedUser);
    setCurrentPage('home');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentPage('login');
  };

  const navigate = (page: string) => {
    setCurrentPage(page);
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
  };

  // Auth Guard: If not logged in, show Login
  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Routing Logic
  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home user={user} onNavigate={navigate} />;
      case 'estancias':
        return <Estancias user={user} />;
      case 'genealogy':
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <Genealogy />;
      case 'memories':
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <Memories user={user} />;
      case 'album':
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <Album user={user} />;
      case 'games':
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <Games user={user} />;
      case 'gabinete':
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <Gabinete user={user} />;
      case 'familia': // New Route
        if (user.role === UserRole.VISITANTE || user.role === UserRole.COLABORADOR) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Familia</div>;
        return <FamilyDirectory user={user} />;
      case 'losvelez':
        return <LosVelez user={user} />;
      case 'fundacion':
        return <Fundacion user={user} />;
      case 'admin':
        if (user.role !== UserRole.ADMIN) return <div className="p-8 text-center text-rose-500 font-bold bg-white rounded-3xl">Acceso Restringido a Administradores</div>;
        return <Admin />;
      default:
        return <Home user={user} onNavigate={navigate} />;
    }
  };

  return (
    <Layout 
      user={user} 
      onLogout={handleLogout} 
      currentPage={currentPage} 
      onNavigate={navigate}
      onUserUpdate={handleUserUpdate}
    >
      {renderPage()}
    </Layout>
  );
}