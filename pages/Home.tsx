
import React, { useState, useEffect } from 'react';
import { User, UserRole, Announcement } from '../types';
import { mockService } from '../services/mockService';
import { Edit2, Save, Calendar as CalIcon, MapPin, Trash2, Plus, Image as ImageIcon, Gamepad2, Search, Users, Mic2, BookOpen, Landmark, HeartHandshake } from 'lucide-react';
import { RichText } from '../components/RichText';

interface HomeProps {
  user: User;
  onNavigate: (page: string) => void;
}

export const Home: React.FC<HomeProps> = ({ user, onNavigate }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    refreshAnnouncements();
  }, []);

  const refreshAnnouncements = async () => {
      const data = await mockService.getAnnouncements();
      setAnnouncements(data);
  };

  const isAdmin = user.role === UserRole.ADMIN;

  // Filter for GENERAL announcements + Search
  const filteredAnnouncements = announcements.filter(a => {
    const isGeneral = a.type === 'GENERAL' || !a.type;
    const matchesSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          a.message.toLowerCase().includes(searchTerm.toLowerCase());
    return isGeneral && matchesSearch;
  });

  const handleEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setEditTitle(ann.title);
    setEditMessage(ann.message);
  };

  const handleSave = async (id: string) => {
    await mockService.updateAnnouncement(id, editMessage, editTitle);
    refreshAnnouncements();
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    if(window.confirm("¿Eliminar este anuncio permanentemente?")) {
      await mockService.deleteAnnouncement(id);
      refreshAnnouncements();
    }
  };

  const handleAdd = async () => {
    if (!newTitle || !newMessage) return;
    await mockService.addAnnouncement({
      id: Date.now().toString(),
      title: newTitle,
      message: newMessage,
      date: new Date().toISOString().split('T')[0],
      type: 'GENERAL'
    });
    refreshAnnouncements();
    setIsAdding(false);
    setNewTitle('');
    setNewMessage('');
  };

  // --- Tile Configuration ---
  const tiles = [
      { 
          id: 'estancias', icon: CalIcon, label: 'Reservar', sub: 'Estancias', 
          bg: 'bg-rose-50', text: 'text-rose-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA, UserRole.VISITANTE, UserRole.COLABORADOR] 
      },
      { 
          id: 'losvelez', icon: MapPin, label: 'Los Vélez', sub: 'Entorno', 
          bg: 'bg-orange-50', text: 'text-orange-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA, UserRole.VISITANTE, UserRole.COLABORADOR] 
      },
      { 
          id: 'fundacion', icon: Landmark, label: 'Fundación', sub: 'Legado', 
          bg: 'bg-stone-100', text: 'text-stone-600', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA, UserRole.VISITANTE, UserRole.COLABORADOR] 
      },
      { 
          id: 'album', icon: ImageIcon, label: 'Álbum', sub: 'Fotos', 
          bg: 'bg-blue-50', text: 'text-blue-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'genealogy', icon: Users, label: 'Árbol', sub: 'Genealogía', 
          bg: 'bg-emerald-50', text: 'text-emerald-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'memories', icon: BookOpen, label: 'Memorias', sub: 'Historias', 
          bg: 'bg-amber-50', text: 'text-amber-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'games', icon: Gamepad2, label: 'Reto', sub: 'Trivia', 
          bg: 'bg-purple-50', text: 'text-purple-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'gabinete', icon: Mic2, label: 'Gabinete AI', sub: 'Asistente', 
          bg: 'bg-pink-50', text: 'text-pink-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'familia', icon: HeartHandshake, label: 'Comunidad', sub: 'Directorio', 
          bg: 'bg-cyan-50', text: 'text-cyan-700', 
          allowedRoles: [UserRole.ADMIN, UserRole.FAMILIA] 
      },
      { 
          id: 'admin', icon: Edit2, label: 'Gestión', sub: 'Admin', 
          bg: 'bg-stone-800', text: 'text-white', 
          allowedRoles: [UserRole.ADMIN] 
      }
  ];

  const visibleTiles = tiles.filter(tile => tile.allowedRoles.includes(user.role));

  return (
    <div className="space-y-10 p-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-rose-50 via-white to-orange-50 p-12 shadow-sm border border-stone-100">
        <div className="relative z-10">
            <h1 className="text-5xl md:text-6xl font-serif font-bold mb-4 text-stone-800">
               Bienvenido a Casa, <br/>
               <span className="text-rose-400">{user.name.split(' ')[0]}</span>
            </h1>
            <p className="text-stone-500 max-w-2xl text-xl font-light leading-relaxed mt-6">
            Conecta con tu historia, comparte recuerdos y disfruta del legado de los Flores en Los Vélez.
            </p>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-100/50 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
      </div>

      {/* Quick Access */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {visibleTiles.map((item) => (
          <button 
            key={item.id}
            onClick={() => onNavigate(item.id)} 
            className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group text-left"
          >
            <div className={`w-16 h-16 ${item.bg} rounded-full flex items-center justify-center ${item.text} mb-6`}>
              <item.icon className="w-7 h-7"/>
            </div>
            <h3 className="font-bold text-stone-800 text-xl font-serif">{item.label}</h3>
            <p className="text-stone-400 mt-1 text-sm">{item.sub}</p>
          </button>
        ))}
      </div>

      {/* Announcements */}
      <div className="bg-white rounded-[2.5rem] border border-stone-100 p-10 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-orange-200 to-rose-200"></div>

        <div className="flex flex-col md:flex-row items-center justify-between mb-10 pb-6 border-b border-stone-100 gap-4">
          <div>
            <h2 className="text-3xl font-serif font-bold text-stone-800">Tablón de Anuncios</h2>
            <p className="text-stone-400 mt-2">Novedades y noticias familiares</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
             <div className="relative flex-1 sm:w-64">
               <input 
                 type="text" 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 placeholder="Buscar noticias..."
                 className="w-full pl-10 pr-4 py-3 bg-stone-50 rounded-full text-sm font-bold text-stone-600 focus:ring-2 focus:ring-rose-200 focus:outline-none"
               />
               <Search className="w-4 h-4 text-stone-400 absolute left-4 top-3.5"/>
             </div>
             {isAdmin && !isAdding && (
               <button onClick={() => setIsAdding(true)} className="flex items-center justify-center bg-stone-800 text-white px-6 py-3 rounded-full text-sm font-bold hover:bg-stone-700 transition-colors shadow-lg">
                 <Plus className="w-4 h-4 mr-2" /> Nuevo
               </button>
             )}
          </div>
        </div>

        {isAdding && (
          <div className="mb-10 bg-stone-50 p-8 rounded-[2rem] border border-stone-200">
            <input 
              className="w-full mb-4 p-4 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-200 font-serif font-bold text-xl bg-white" 
              placeholder="Título del anuncio"
              value={newTitle} onChange={e => setNewTitle(e.target.value)}
            />
            <textarea 
              className="w-full mb-6 p-4 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-200 min-h-[120px] bg-white text-stone-600" 
              placeholder="Escribe el mensaje aquí..."
              value={newMessage} onChange={e => setNewMessage(e.target.value)}
            />
            <div className="flex justify-end space-x-4">
              <button onClick={() => setIsAdding(false)} className="px-6 py-3 text-stone-500 hover:text-stone-800 font-bold">Cancelar</button>
              <button onClick={handleAdd} className="bg-stone-800 text-white px-8 py-3 rounded-full hover:bg-black transition-colors font-bold">Publicar</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8">
          {filteredAnnouncements.map((ann) => (
            <div key={ann.id} className="group relative bg-stone-50 p-8 rounded-[2rem] hover:bg-rose-50/50 transition-colors border border-transparent hover:border-rose-100">
              <div className="flex justify-between items-start mb-4">
                 {editingId === ann.id ? (
                   <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="font-bold text-2xl font-serif text-stone-800 bg-white border p-2 rounded-lg w-full mr-6"/>
                 ) : (
                   <h3 className="font-bold text-2xl font-serif text-stone-800">{ann.title}</h3>
                 )}
                <span className="text-xs font-bold text-rose-400 uppercase tracking-widest border border-rose-100 px-3 py-1 rounded-full bg-white">{new Date(ann.date).toLocaleDateString()}</span>
              </div>
              
              {editingId === ann.id ? (
                <div className="mt-4">
                  <textarea 
                    value={editMessage}
                    onChange={(e) => setEditMessage(e.target.value)}
                    className="w-full p-4 border border-stone-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-stone-300"
                    rows={4}
                  />
                  <div className="flex justify-end space-x-3 mt-4">
                    <button onClick={() => setEditingId(null)} className="text-sm text-stone-500 hover:text-stone-800 uppercase font-bold tracking-wide">Cancelar</button>
                    <button onClick={() => handleSave(ann.id)} className="flex items-center text-sm bg-stone-800 text-white px-6 py-2 rounded-full hover:bg-black transition-colors">
                      <Save className="w-4 h-4 mr-2" /> Guardar
                    </button>
                  </div>
                </div>
              ) : (
                <RichText className="text-stone-600 leading-relaxed text-lg whitespace-pre-wrap" text={ann.message} />
              )}

              {isAdmin && editingId !== ann.id && (
                <div className="absolute top-6 right-20 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                   <button onClick={() => handleEdit(ann)} className="p-2 text-stone-400 hover:text-stone-800 bg-white rounded-full shadow-sm"><Edit2 className="w-4 h-4" /></button>
                   <button onClick={() => handleDelete(ann.id)} className="p-2 text-stone-400 hover:text-red-600 bg-white rounded-full shadow-sm"><Trash2 className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          ))}
          {filteredAnnouncements.length === 0 && (
              <p className="text-stone-400 italic text-center py-8">No se encontraron noticias.</p>
          )}
        </div>
      </div>
    </div>
  );
};
