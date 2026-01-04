
import React, { useState, useEffect } from 'react';
import { mockService } from '../services/mockService';
import { UserRole, UserStatus, User, ContactMessage, VisitLog, GlobalSettings } from '../types';
import { Trash2, UserCheck, ShieldAlert, UserX, Plus, X, Search, Clock, Check, Users, Mail, Send, Eye, MessageSquare, Edit2, Save, Wrench, Image as ImageIcon, Camera, BarChart3, CalendarDays, CalendarRange, Calendar, Palette } from 'lucide-react';

export const Admin: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [visits, setVisits] = useState<VisitLog[]>([]);
  const [visitStats, setVisitStats] = useState({ total: 0, today: 0 });
  const [activeTab, setActiveTab] = useState<'USERS' | 'PENDING' | 'NEWSLETTER' | 'MESSAGES' | 'SETTINGS' | 'STATS'>('USERS');
  const [isCreating, setIsCreating] = useState(false);
  const [newUser, setNewUser] = useState({
      name: '',
      email: '',
      role: UserRole.FAMILIA
  });
  const [searchTerm, setSearchTerm] = useState('');
  
  // Edit User State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<{name: string, role: UserRole}>({ name: '', role: UserRole.FAMILIA });

  // Newsletter State
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewContent, setPreviewContent] = useState('');
  
  // State for approving a pending user
  const [approvingUser, setApprovingUser] = useState<string | null>(null);
  const [approveRole, setApproveRole] = useState<UserRole>(UserRole.FAMILIA);

  // Stats View State
  const [statsView, setStatsView] = useState<'DAILY' | 'MONTHLY' | 'YEARLY'>('DAILY');

  // Settings State
  const [currentLogo, setCurrentLogo] = useState('');
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>({});

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    try {
        const userData = await mockService.getUsers();
        setUsers(userData);
        const msgData = await mockService.getAdminMessages();
        setMessages(msgData);
        const logo = await mockService.getLogoUrl();
        setCurrentLogo(logo);
        
        // Fetch optimized stats
        const stats = await mockService.getVisitStats();
        setVisitStats(stats);
        
        // Still fetch detailed logs for charts (in a real app, this might be paginated or fetched separately)
        const visitsData = await mockService.getVisits();
        setVisits(visitsData);
        
        const settings = await mockService.getGlobalSettings();
        setGlobalSettings(settings);
    } catch (error) {
        console.error("Error refreshing admin data:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Seguro que quieres eliminar este usuario?')) {
      await mockService.deleteUser(id);
      refreshData();
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: UserStatus) => {
      const newStatus = currentStatus === UserStatus.ACTIVE ? UserStatus.SUSPENDED : UserStatus.ACTIVE;
      const action = newStatus === UserStatus.SUSPENDED ? 'suspender' : 'activar';
      
      if(window.confirm(`¿Estás seguro de que quieres ${action} el acceso a este usuario?`)) {
          await mockService.updateUserStatus(id, newStatus);
          refreshData();
      }
  };

  const handleApprove = async (id: string) => {
      await mockService.updateUserStatus(id, UserStatus.ACTIVE);
      await mockService.updateUserRole(id, approveRole);
      refreshData();
      setApprovingUser(null);
  };

  const handleVerifyEmail = async (id: string) => {
      if(window.confirm("¿Confirmar manualmente el correo de este usuario? Podrá acceder sin verificar su email.")) {
          await mockService.verifyUserEmail(id);
          refreshData();
      }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!newUser.name || !newUser.email) return;

      // 1. Create User in DB (Pre-approved as ACTIVE since Admin is inviting)
      await mockService.addUser({
          id: Date.now().toString(),
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          status: UserStatus.ACTIVE, // Auto-activate invited users
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newUser.name)}&background=random`,
          newsletterSubscribed: true,
          password: 'password', // Placeholder, they should use Google or Reset Password
          emailVerified: true // Auto-verify invited users
      });

      // 2. Trigger Email Client
      const appLink = window.location.origin;
      const subject = "Invitación al Portal Familia Flores";
      const body = `Hola ${newUser.name},

Te he invitado al portal privado de la Familia Flores.

Puedes acceder aquí: ${appLink}

Por favor, inicia sesión usando tu cuenta de Google o regístrate con este correo electrónico.

Bienvenido/a,
La Administración`;

      window.location.href = `mailto:${newUser.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      refreshData();
      setIsCreating(false);
      setNewUser({ name: '', email: '', role: UserRole.FAMILIA });
  };

  const handleEditUser = (user: User) => {
      setEditingUser(user);
      setEditForm({ name: user.name, role: user.role });
  };

  const handleSaveEditUser = async () => {
      if(!editingUser || !editForm.name) return;
      await mockService.updateUser({
          id: editingUser.id,
          name: editForm.name,
          role: editForm.role
      });
      setEditingUser(null);
      refreshData();
  };

  const handleGeneratePreview = () => {
      const content = mockService.generateNewsletterPreview();
      setPreviewContent(content);
      setShowPreview(true);
  };

  const handleSendNewsletter = async () => {
      setShowPreview(false);
      setNewsletterStatus('Enviando boletín...');
      const result = await mockService.sendMonthlyNewsletter(previewContent);
      if(result.success) {
          setNewsletterStatus(`¡Enviado exitosamente a ${result.count} suscriptores!`);
          setTimeout(() => setNewsletterStatus(null), 4000);
      } else {
          setNewsletterStatus('Error al enviar.');
      }
  };

  const handleDeleteMessage = async (id: string) => {
      if(window.confirm('¿Eliminar este mensaje?')) {
          await mockService.deleteAdminMessage(id);
          refreshData();
      }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newUrl = await mockService.uploadFile(file);
      await mockService.updateLogoUrl(newUrl);
      refreshData();
    }
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const newUrl = await mockService.uploadFile(file);
          
          const currentBackgrounds = globalSettings.uploadedBackgrounds || [];
          const newBackgrounds = currentBackgrounds.includes(newUrl) ? currentBackgrounds : [...currentBackgrounds, newUrl];
          
          const newSettings = { 
              ...globalSettings, 
              backgroundImage: newUrl,
              uploadedBackgrounds: newBackgrounds
          };
          
          await mockService.updateGlobalSettings(newSettings);
          refreshData();
      }
  };

  const handleSelectBackground = async (url: string) => {
      await mockService.updateGlobalSettings({ ...globalSettings, backgroundImage: url });
      refreshData();
  };

  const handleDeleteBackground = async (url: string) => {
      if (!window.confirm("¿Eliminar este fondo de la galería?")) return;

      const newBackgrounds = globalSettings.uploadedBackgrounds?.filter(u => u !== url) || [];
      let currentBg = globalSettings.backgroundImage;
      
      // If deleting currently active background, reset active
      if (currentBg === url) currentBg = undefined;

      await mockService.updateGlobalSettings({ 
          ...globalSettings, 
          backgroundImage: currentBg, 
          uploadedBackgrounds: newBackgrounds 
      });
      refreshData();
  };

  const handleBackgroundColorChange = async (color: string) => {
      await mockService.updateGlobalSettings({ ...globalSettings, backgroundColor: color, backgroundImage: undefined });
      refreshData();
  };

  const filteredUsers = users.filter(u => 
    (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (activeTab === 'USERS' ? u.status !== UserStatus.PENDING : u.status === UserStatus.PENDING)
  );

  // --- STATS LOGIC ---
  const getStatsData = () => {
      const now = new Date();
      let data = [];

      if (statsView === 'DAILY') {
          // Last 30 days
          for (let i = 29; i >= 0; i--) {
              const d = new Date();
              d.setDate(now.getDate() - i);
              const dateKey = d.toISOString().split('T')[0];
              const dayVisits = visits.filter(v => v.timestamp.startsWith(dateKey));
              data.push({
                  label: d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
                  fullDate: dateKey,
                  count: dayVisits.length,
                  unique: new Set(dayVisits.map(v => v.userId)).size
              });
          }
      } else if (statsView === 'MONTHLY') {
          // Last 12 months
          for (let i = 11; i >= 0; i--) {
              const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
              const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
              const monthVisits = visits.filter(v => v.timestamp.startsWith(monthKey));
              data.push({
                  label: d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }),
                  fullDate: monthKey,
                  count: monthVisits.length,
                  unique: new Set(monthVisits.map(v => v.userId)).size
              });
          }
      } else if (statsView === 'YEARLY') {
          // Last 5 years
          for (let i = 4; i >= 0; i--) {
              const year = now.getFullYear() - i;
              const yearKey = `${year}`;
              const yearVisits = visits.filter(v => v.timestamp.startsWith(yearKey));
              data.push({
                  label: year.toString(),
                  fullDate: yearKey,
                  count: yearVisits.length,
                  unique: new Set(yearVisits.map(v => v.userId)).size
              });
          }
      }
      return data;
  };

  const stats = getStatsData();
  const maxVisits = Math.max(...stats.map(s => s.count), 1);

  return (
    <div className="space-y-8 p-6">
      <div className="flex flex-col md:flex-row justify-between items-end border-b border-stone-200 pb-6 gap-4">
        <div>
           <h2 className="text-4xl font-serif font-bold text-stone-900">Administración</h2>
           <p className="text-stone-500 mt-2 font-light">Gestión de usuarios y permisos del sistema.</p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto items-center flex-wrap">
             <div className="flex bg-white rounded-full border border-stone-200 p-1 shadow-sm mr-2 flex-wrap">
                 <button onClick={() => setActiveTab('USERS')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'USERS' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Users size={14}/> Activos
                 </button>
                 <button onClick={() => setActiveTab('PENDING')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'PENDING' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Clock size={14}/> Solicitudes
                     {users.filter(u => u.status === UserStatus.PENDING).length > 0 && (
                         <span className="bg-rose-500 text-white text-[10px] px-1.5 rounded-full">{users.filter(u => u.status === UserStatus.PENDING).length}</span>
                     )}
                 </button>
                 <button onClick={() => setActiveTab('MESSAGES')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'MESSAGES' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Mail size={14}/> Mensajes
                     {messages.length > 0 && (
                         <span className="bg-rose-500 text-white text-[10px] px-1.5 rounded-full">{messages.length}</span>
                     )}
                 </button>
                 <button onClick={() => setActiveTab('STATS')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'STATS' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <BarChart3 size={14}/> Estadísticas
                 </button>
                 <button onClick={() => setActiveTab('NEWSLETTER')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'NEWSLETTER' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Send size={14}/> Boletín
                 </button>
                 <button onClick={() => setActiveTab('SETTINGS')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'SETTINGS' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Wrench size={14}/> Configuración
                 </button>
             </div>
             
             {activeTab !== 'NEWSLETTER' && activeTab !== 'MESSAGES' && activeTab !== 'SETTINGS' && activeTab !== 'STATS' && (
                <div className="relative flex-1 md:max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                        type="text"
                        placeholder="Buscar..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                </div>
             )}
            
            {activeTab === 'USERS' && (
                <button 
                    onClick={() => setIsCreating(true)}
                    className="bg-stone-900 text-white px-6 py-3 rounded-full shadow-lg hover:bg-black text-sm font-bold flex items-center transition-all transform hover:scale-105 whitespace-nowrap"
                >
                <Plus className="w-4 h-4 mr-2"/> Invitación
                </button>
            )}
        </div>
      </div>

      {activeTab === 'STATS' && (
          <div className="space-y-8">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
                      <h4 className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">Visitas Totales</h4>
                      {/* Uses server-side aggregated count */}
                      <p className="text-4xl font-serif font-bold text-stone-900">{visitStats.total}</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
                      <h4 className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">Usuarios Únicos (Total)</h4>
                      <p className="text-4xl font-serif font-bold text-stone-900">{new Set(visits.map(v => v.userId)).size}</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
                      <h4 className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">Hoy</h4>
                      {/* Uses server-side aggregated count */}
                      <p className="text-4xl font-serif font-bold text-rose-500">
                          {visitStats.today}
                      </p>
                  </div>
              </div>

              {/* Chart */}
              <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-stone-100">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                      <h3 className="text-xl font-serif font-bold text-stone-800">
                          Actividad {statsView === 'DAILY' ? 'Diaria' : statsView === 'MONTHLY' ? 'Mensual' : 'Anual'}
                      </h3>
                      
                      <div className="flex bg-stone-100 rounded-xl p-1">
                          <button 
                            onClick={() => setStatsView('DAILY')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center transition-colors ${statsView === 'DAILY' ? 'bg-white shadow text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}
                          >
                              <CalendarDays className="w-4 h-4 mr-2"/> Diario
                          </button>
                          <button 
                            onClick={() => setStatsView('MONTHLY')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center transition-colors ${statsView === 'MONTHLY' ? 'bg-white shadow text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}
                          >
                              <CalendarRange className="w-4 h-4 mr-2"/> Mensual
                          </button>
                          <button 
                            onClick={() => setStatsView('YEARLY')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center transition-colors ${statsView === 'YEARLY' ? 'bg-white shadow text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}
                          >
                              <Calendar className="w-4 h-4 mr-2"/> Anual
                          </button>
                      </div>
                  </div>

                  <div className="w-full overflow-x-auto">
                      <div className="flex items-end justify-between h-64 gap-2 md:gap-4 min-w-[600px] md:min-w-0">
                          {stats.map((item, idx) => (
                              <div key={idx} className="flex flex-col items-center w-full group">
                                  <div className="relative w-full flex justify-center items-end h-full">
                                      <div 
                                        className="w-full max-w-[40px] bg-rose-200 rounded-t-lg group-hover:bg-rose-400 transition-colors relative cursor-default"
                                        style={{ height: `${(item.count / maxVisits) * 100}%`, minHeight: '4px' }}
                                      >
                                          {/* Tooltip */}
                                          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-lg pointer-events-none">
                                              <span className="font-bold">{item.count} visitas</span>
                                              <span className="block text-[10px] opacity-80 font-normal">({item.unique} usuarios)</span>
                                          </div>
                                      </div>
                                  </div>
                                  <span className="text-[10px] text-stone-400 font-bold mt-3 rotate-0 sm:rotate-0 whitespace-nowrap">
                                      {item.label}
                                  </span>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>

              {/* Recent Logs List */}
              <div className="bg-white rounded-[2.5rem] shadow-sm border border-stone-100 overflow-hidden">
                  <div className="p-8 border-b border-stone-50">
                      <h3 className="font-serif font-bold text-xl text-zinc-800">Últimas Conexiones</h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                      <table className="min-w-full divide-y divide-stone-100">
                          <thead className="bg-stone-50 sticky top-0">
                              <tr>
                                  <th className="px-6 py-3 text-left text-xs font-bold text-stone-400 uppercase tracking-widest">Usuario</th>
                                  <th className="px-6 py-3 text-left text-xs font-bold text-stone-400 uppercase tracking-widest">Rol</th>
                                  <th className="px-6 py-3 text-right text-xs font-bold text-stone-400 uppercase tracking-widest">Fecha</th>
                              </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-stone-50">
                              {[...visits].reverse().slice(0, 50).map(visit => (
                                  <tr key={visit.id} className="hover:bg-stone-50 transition-colors">
                                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-stone-700">{visit.userName}</td>
                                      <td className="px-6 py-4 whitespace-nowrap text-xs text-stone-500 uppercase">{visit.role}</td>
                                      <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-400 text-right">
                                          {new Date(visit.timestamp).toLocaleString()}
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>
      )}

      {activeTab === 'SETTINGS' && (
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-stone-100 p-10">
              <h3 className="text-2xl font-serif font-bold text-stone-900 mb-8">Configuración General</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Logo Settings */}
                  <div className="bg-stone-50 p-8 rounded-3xl border border-stone-200 flex flex-col items-center text-center">
                      <div className="w-40 h-40 bg-white rounded-full flex items-center justify-center shadow-lg mb-6 overflow-hidden border-4 border-white relative group">
                          {currentLogo ? (
                              <img src={currentLogo} className="w-full h-full object-cover" alt="Logo Actual"/>
                          ) : (
                              <div className="w-full h-full bg-stone-200 animate-pulse"></div>
                          )}
                      </div>
                      <h4 className="font-bold text-stone-800 text-lg mb-2">Logo Principal</h4>
                      <p className="text-stone-500 text-sm mb-6">Este logo se muestra en la pantalla de inicio, login y barra lateral.</p>
                      
                      <label className="bg-zinc-900 text-white px-6 py-3 rounded-xl font-bold text-sm cursor-pointer hover:bg-black transition-colors flex items-center shadow-lg">
                          <Camera className="w-4 h-4 mr-2"/> Cambiar Logo
                          <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload}/>
                      </label>
                  </div>

                  {/* Background Settings */}
                  <div className="bg-stone-50 p-8 rounded-3xl border border-stone-200 flex flex-col items-center text-center">
                      <div className="w-40 h-40 bg-white rounded-2xl flex items-center justify-center shadow-lg mb-6 overflow-hidden border-4 border-white relative group">
                          {globalSettings.backgroundImage ? (
                              <img src={globalSettings.backgroundImage} className="w-full h-full object-cover" alt="Fondo Actual"/>
                          ) : (
                              <div className="w-full h-full" style={{ backgroundColor: globalSettings.backgroundColor || '#fafaf9' }}></div>
                          )}
                      </div>
                      <h4 className="font-bold text-stone-800 text-lg mb-2">Fondo de Pantalla</h4>
                      <p className="text-stone-500 text-sm mb-6">Personaliza el aspecto general de la aplicación.</p>
                      
                      <div className="flex flex-col gap-4 w-full items-center">
                          <label className="bg-white border border-stone-300 text-stone-700 px-6 py-3 rounded-xl font-bold text-sm cursor-pointer hover:bg-stone-50 transition-colors flex items-center shadow-sm">
                              <ImageIcon className="w-4 h-4 mr-2"/> Subir Nuevo Fondo
                              <input type="file" className="hidden" accept="image/*" onChange={handleBackgroundUpload}/>
                          </label>
                          
                          <div className="flex gap-2 mt-2">
                              {[ '#fafaf9', '#fff1f2', '#eff6ff', '#1c1917' ].map(color => (
                                  <button 
                                    key={color}
                                    onClick={() => handleBackgroundColorChange(color)}
                                    className={`w-8 h-8 rounded-full border-2 ${globalSettings.backgroundColor === color && !globalSettings.backgroundImage ? 'border-zinc-900 scale-110' : 'border-white shadow-sm'}`}
                                    style={{ backgroundColor: color }}
                                    title={color}
                                  />
                              ))}
                              <button 
                                onClick={() => handleBackgroundColorChange('#fafaf9')}
                                className="text-xs font-bold text-stone-400 hover:text-stone-600 underline ml-2"
                              >
                                  Reset
                              </button>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Uploaded Backgrounds Gallery */}
              {globalSettings.uploadedBackgrounds && globalSettings.uploadedBackgrounds.length > 0 && (
                  <div className="mt-10 pt-10 border-t border-stone-100">
                      <h4 className="text-xl font-serif font-bold text-stone-800 mb-6">Galería de Fondos</h4>
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-4">
                          {globalSettings.uploadedBackgrounds.map((bgUrl, idx) => (
                              <div 
                                key={idx} 
                                className={`relative group rounded-xl overflow-hidden cursor-pointer border-2 transition-all aspect-video ${globalSettings.backgroundImage === bgUrl ? 'border-zinc-900 shadow-md ring-2 ring-zinc-200' : 'border-transparent hover:border-zinc-300'}`}
                                onClick={() => handleSelectBackground(bgUrl)}
                              >
                                  <img src={bgUrl} className="w-full h-full object-cover" alt={`Fondo ${idx}`}/>
                                  
                                  {globalSettings.backgroundImage === bgUrl && (
                                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                          <Check className="w-8 h-8 text-white drop-shadow-md"/>
                                      </div>
                                  )}

                                  <button 
                                      onClick={(e) => { e.stopPropagation(); handleDeleteBackground(bgUrl); }}
                                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-sm"
                                      title="Eliminar fondo"
                                  >
                                      <X size={12}/>
                                  </button>
                              </div>
                          ))}
                      </div>
                  </div>
              )}
          </div>
      )}

      {activeTab === 'NEWSLETTER' && (
          <div className="bg-white rounded-[2.5rem] shadow-xl border border-stone-100 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              
              <div className="p-12 text-center relative z-10">
                  <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Mail className="w-10 h-10 text-rose-500"/>
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">Boletín Mensual de Actividad</h3>
                  <p className="text-zinc-500 max-w-lg mx-auto mb-8 leading-relaxed">
                      Esta herramienta genera un resumen con las nuevas <strong>Memorias, Árbol Genealógico y Álbum</strong>, y lo envía por correo electrónico a todos los familiares suscritos.
                  </p>
                  
                  {newsletterStatus ? (
                      <div className="inline-block px-8 py-4 bg-zinc-900 text-white rounded-xl font-bold animate-[fadeIn_0.5s_ease-out]">
                          {newsletterStatus}
                      </div>
                  ) : (
                      <div className="flex justify-center gap-4">
                          <button 
                            onClick={handleGeneratePreview}
                            className="bg-white border-2 border-zinc-200 text-zinc-700 px-8 py-4 rounded-full font-bold hover:bg-zinc-50 transition-all flex items-center"
                          >
                              <Eye className="w-5 h-5 mr-2"/> Vista Previa
                          </button>
                      </div>
                  )}
                  
                  <div className="mt-10 grid grid-cols-3 gap-4 max-w-2xl mx-auto border-t border-zinc-100 pt-8">
                      <div className="text-center">
                          <p className="text-3xl font-serif font-bold text-zinc-900">{users.filter(u => u.newsletterSubscribed && u.status === UserStatus.ACTIVE).length}</p>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Suscriptores</p>
                      </div>
                      <div className="text-center border-l border-zinc-100">
                          <p className="text-3xl font-serif font-bold text-zinc-900">Mensual</p>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Frecuencia</p>
                      </div>
                      <div className="text-center border-l border-zinc-100">
                          <p className="text-3xl font-serif font-bold text-zinc-900">Auto</p>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Contenido</p>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {activeTab === 'MESSAGES' && (
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-stone-100 overflow-hidden">
              <div className="p-8 border-b border-stone-50">
                  <h3 className="font-serif font-bold text-xl text-zinc-800">Mensajes de la Comunidad</h3>
              </div>
              <div className="divide-y divide-stone-50">
                  {messages.length === 0 ? (
                      <div className="p-12 text-center text-stone-400 italic">No hay mensajes nuevos.</div>
                  ) : (
                      messages.map(msg => (
                          <div key={msg.id} className="p-6 hover:bg-stone-50 transition-colors">
                              <div className="flex justify-between items-start mb-3">
                                  <div className="flex items-center space-x-3">
                                      <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 font-bold shrink-0">
                                          {(msg.fromUserName || '?')[0]}
                                      </div>
                                      <div>
                                          <p className="font-bold text-stone-800 text-sm">{msg.fromUserName || 'Usuario Desconocido'}</p>
                                          <p className="text-xs text-stone-400">{msg.fromUserEmail || 'Sin correo'}</p>
                                      </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                      <span className="text-xs text-stone-400 font-bold">{new Date(msg.date).toLocaleDateString()}</p>
                                      <button onClick={() => handleDeleteMessage(msg.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                                          <Trash2 size={16}/>
                                      </button>
                                  </div>
                              </div>
                              <div className="pl-14">
                                  <p className="font-bold text-stone-700 text-sm mb-1">{msg.subject}</p>
                                  <p className="text-stone-500 text-sm leading-relaxed">{msg.message}</p>
                              </div>
                          </div>
                      ))
                  )}
              </div>
          </div>
      )}

      {(activeTab === 'USERS' || activeTab === 'PENDING') && (
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-stone-100 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-100">
                    <thead className="bg-stone-50">
                    <tr>
                        <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Usuario</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Rol</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Estado</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Email</th>
                        <th className="px-8 py-6 text-right text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Acciones</th>
                    </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-stone-50">
                    {filteredUsers.map(u => (
                        <tr key={u.id} className="hover:bg-rose-50/30 transition-colors group">
                            <td className="px-8 py-6 whitespace-nowrap">
                                <div className="flex items-center">
                                <img className="h-12 w-12 rounded-full border-2 border-white shadow-sm" src={u.avatar} alt="" />
                                <div className="ml-4">
                                    <div className="text-base font-bold text-stone-800 font-serif">{u.name}</div>
                                    <div className="text-sm text-stone-500">{u.email}</div>
                                </div>
                                </div>
                            </td>
                            <td className="px-8 py-6 whitespace-nowrap">
                                {activeTab === 'PENDING' && approvingUser === u.id ? (
                                    <div className="flex items-center gap-2">
                                        <select 
                                            value={approveRole} 
                                            onChange={(e) => setApproveRole(e.target.value as UserRole)}
                                            className="text-xs border rounded p-1 bg-white"
                                        >
                                            {Object.values(UserRole).map(role => <option key={role} value={role}>{role}</option>)}
                                        </select>
                                        <button onClick={() => handleApprove(u.id)} className="text-emerald-600 hover:bg-emerald-50 p-1 rounded"><Check size={16}/></button>
                                        <button onClick={() => setApprovingUser(null)} className="text-zinc-400 hover:bg-zinc-50 p-1 rounded"><X size={16}/></button>
                                    </div>
                                ) : (
                                    <span className={`px-4 py-1 inline-flex text-xs leading-5 font-bold rounded-full uppercase tracking-wide
                                    ${u.role === UserRole.ADMIN ? 'bg-stone-100 text-stone-600' : 
                                        u.role === UserRole.FAMILIA ? 'bg-rose-100 text-rose-800' :
                                        u.role === UserRole.COLABORADOR ? 'bg-orange-100 text-orange-800' :
                                        'bg-blue-100 text-blue-600'}`}>
                                    {u.role}
                                    </span>
                                )}
                            </td>
                            <td className="px-8 py-6 whitespace-nowrap">
                                {u.status === UserStatus.ACTIVE ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                        <UserCheck className="w-3 h-3 mr-1" /> {u.status}
                                    </span>
                                ) : u.status === UserStatus.PENDING ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800">
                                        <Clock className="w-3 h-3 mr-1" /> Solicitud
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                                        <UserX className="w-3 h-3 mr-1" /> {u.status}
                                    </span>
                                )}
                            </td>
                            <td className="px-8 py-6 whitespace-nowrap">
                                {u.emailVerified ? (
                                    <span className="text-emerald-600 flex items-center text-xs font-bold"><Check size={14} className="mr-1"/> Verificado</span>
                                ) : (
                                    <button onClick={() => handleVerifyEmail(u.id)} className="text-orange-500 hover:text-orange-700 hover:underline flex items-center text-xs font-bold">
                                        <ShieldAlert size={14} className="mr-1"/> Verificar Manual
                                    </button>
                                )}
                            </td>
                            <td className="px-8 py-6 whitespace-nowrap text-right text-sm font-medium">
                                <div className="flex justify-end space-x-3">
                                    {u.role !== UserRole.ADMIN && (
                                        <>
                                            {activeTab === 'PENDING' ? (
                                                <>
                                                    {approvingUser !== u.id && (
                                                        <button 
                                                            onClick={() => { setApprovingUser(u.id); setApproveRole(UserRole.FAMILIA); }}
                                                            className="px-4 py-2 bg-zinc-900 text-white rounded-full text-xs font-bold hover:bg-black transition-colors"
                                                        >
                                                            Aprobar
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={() => handleDelete(u.id)} 
                                                        className="px-4 py-2 border border-red-200 text-red-500 rounded-full text-xs font-bold hover:bg-red-50 transition-colors"
                                                    >
                                                        Rechazar
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button 
                                                        onClick={() => handleEditUser(u)} 
                                                        className="p-2 text-stone-400 hover:text-zinc-800 hover:bg-zinc-50 rounded-full transition-colors"
                                                        title="Editar Usuario"
                                                    >
                                                        <Edit2 className="w-5 h-5" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleToggleStatus(u.id, u.status)} 
                                                        className={`p-2 rounded-full transition-colors ${u.status === UserStatus.ACTIVE ? 'text-stone-400 hover:text-orange-600 hover:bg-orange-50' : 'text-stone-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                                                        title={u.status === UserStatus.ACTIVE ? "Suspender Acceso" : "Activar Acceso"}
                                                    >
                                                        {u.status === UserStatus.ACTIVE ? <ShieldAlert className="w-5 h-5" /> : <UserCheck className="w-5 h-5"/>}
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(u.id)} 
                                                        className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                                        title="Eliminar Usuario"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </>
                                            )}
                                        </>
                                    )}
                                    {u.role === UserRole.ADMIN && (
                                        <span className="text-stone-300 italic text-xs py-2 px-3">Principal</span>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-8 py-6 text-center text-stone-400 italic">No se encontraron registros.</td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>
        </div>
      )}

      {/* Create User Modal */}
      {isCreating && (
          <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-6 md:p-10 max-w-md w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-8">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Invitar Usuario</h3>
                      <button onClick={() => setIsCreating(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X className="w-5 h-5"/></button>
                  </div>
                  <form onSubmit={handleCreateUser} className="space-y-6">
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre Completo</label>
                          <input 
                              required
                              value={newUser.name}
                              onChange={e => setNewUser({...newUser, name: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none"
                              placeholder="Ej. María García"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Correo Electrónico</label>
                          <input 
                              required
                              type="email"
                              value={newUser.email}
                              onChange={e => setNewUser({...newUser, email: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none"
                              placeholder="ejemplo@email.com"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Rol</label>
                          <div className="grid grid-cols-2 gap-2">
                              {Object.values(UserRole).map(role => (
                                  <button
                                    key={role}
                                    type="button"
                                    onClick={() => setNewUser({...newUser, role})}
                                    className={`py-3 rounded-xl text-xs font-bold uppercase transition-all ${newUser.role === role ? 'bg-stone-800 text-white shadow-md' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
                                  >
                                      {role}
                                  </button>
                              ))}
                          </div>
                      </div>
                      <div className="p-4 bg-rose-50 rounded-xl text-xs text-rose-700 font-bold border border-rose-100">
                          Al hacer clic en "Invitar", se abrirá tu aplicación de correo para enviar las credenciales.
                      </div>
                      <div className="pt-4 flex gap-4">
                          <button type="button" onClick={() => setIsCreating(false)} className="flex-1 py-4 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button type="submit" className="flex-1 py-4 bg-stone-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black transition-colors">Invitar</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
          <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl">
                  <div className="flex justify-between items-center mb-8">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Editar Usuario</h3>
                      <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X className="w-5 h-5"/></button>
                  </div>
                  <div className="space-y-6">
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre Completo</label>
                          <input 
                              required
                              value={editForm.name}
                              onChange={e => setEditForm({...editForm, name: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Rol</label>
                          <div className="grid grid-cols-2 gap-2">
                              {Object.values(UserRole).map(role => (
                                  <button
                                    key={role}
                                    type="button"
                                    onClick={() => setEditForm({...editForm, role})}
                                    className={`py-3 rounded-xl text-xs font-bold uppercase transition-all ${editForm.role === role ? 'bg-stone-800 text-white shadow-md' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
                                  >
                                      {role}
                                  </button>
                              ))}
                          </div>
                      </div>
                      <div className="pt-4 flex gap-4">
                          <button onClick={() => setEditingUser(null)} className="flex-1 py-4 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button onClick={handleSaveEditUser} className="flex-1 py-4 bg-stone-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black transition-colors">Guardar</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
          <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
                  <button onClick={() => setShowPreview(false)} className="absolute top-6 right-6 text-stone-400 hover:text-stone-800"><X size={20}/></button>
                  
                  <div className="text-center mb-6 border-b border-stone-100 pb-4">
                      <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-2">
                          <Eye className="w-6 h-6 text-rose-500"/>
                      </div>
                      <h3 className="text-xl font-serif font-bold text-stone-800">Vista Previa del Boletín</h3>
                      <p className="text-xs text-stone-400 uppercase tracking-widest">Contenido a enviar</p>
                  </div>

                  <div className="bg-stone-50 p-6 rounded-2xl text-stone-700 font-serif whitespace-pre-wrap leading-relaxed text-sm border border-stone-200">
                      {previewContent}
                  </div>

                  <div className="mt-8 flex justify-end gap-3">
                      <button onClick={() => setShowPreview(false)} className="px-6 py-3 text-stone-500 font-bold hover:text-stone-800">
                          Volver
                      </button>
                      <button onClick={handleSendNewsletter} className="bg-rose-600 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-rose-700 transition-all flex items-center">
                          <Send className="w-4 h-4 mr-2"/> Enviar Ahora
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
