import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./services/firebase";
import { dbService } from "./services/database";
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
import { User, UserRole, UserStatus } from './types';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('home');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch extended profile from Firestore
        const profile = await dbService.getUserProfile(firebaseUser.uid);
        if (profile) {
            setUser(profile);
        } else {
            // Fallback for demo/first login if profile doesn't exist yet
            // In a real app, registration would create this doc
            const fallbackUser: User = {
                id: firebaseUser.uid,
                name: firebaseUser.email?.split('@')[0] || 'Usuario',
                email: firebaseUser.email || '',
                role: UserRole.VISITANTE,
                status: UserStatus.ACTIVE,
                avatar: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${firebaseUser.email}`
            };
            setUser(fallbackUser);
            // Optionally auto-create the doc
            dbService.addUser(fallbackUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = (email: string) => {
     // Triggered by Login component, but state is handled by onAuthStateChanged
     // We just reset page
     setCurrentPage('home');
  };

  const handleLogout = async () => {
    await dbService.logout();
    setCurrentPage('login');
  };

  const navigate = (page: string) => {
    setCurrentPage(page);
  };

  if (loading) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-stone-50">
              <Loader2 className="w-10 h-10 text-rose-500 animate-spin"/>
          </div>
      )
  }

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
      case 'losvelez':
        return <LosVelez user={user} />;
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
    >
      {renderPage()}
    </Layout>
  );
}