
import React, { useState, useEffect } from 'react';
import { User, UserRole, Announcement, Bulletin } from '../types';
import { mockService } from '../services/mockService';
import { Edit2, Save, Calendar as CalIcon, MapPin, Trash2, Plus, Image as ImageIcon, Gamepad2, Search, Users, Mic2, BookOpen, Landmark, HeartHandshake, FileText, ChevronDown, ChevronUp, Lock, Sparkles, Loader2, Copy, Download, Check } from 'lucide-react';
import { RichText } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';

interface HomeProps {
  user: User;
  onNavigate: (page: string) => void;
}

export const Home: React.FC<HomeProps> = ({ user, onNavigate }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [bulletins, setBulletins] = useState<Bulletin[]>([]);
  
  // Announcement Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');

  // Bulletin View State
  const [expandedBulletinId, setExpandedBulletinId] = useState<string | null>(null);

  // Bulletin Edit State
  const [editingBulletinId, setEditingBulletinId] = useState<string | null>(null);
  const [tempBulletinTitle, setTempBulletinTitle] = useState('');
  const [tempBulletinContent, setTempBulletinContent] = useState('');

  // Bulletin Add State
  const [isAddingBulletin, setIsAddingBulletin] = useState(false);
  const [newBulletinTitle, setNewBulletinTitle] = useState('');
  const [newBulletinContent, setNewBulletinContent] = useState('');
  
  // Bulletin AI Generation
  const [isGeneratingBulletin, setIsGeneratingBulletin] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
      try {
          const annData = await mockService.getAnnouncements();
          setAnnouncements(annData);
          const bulData = await mockService.getBulletins();
          setBulletins(bulData);
      } catch (err) {
          console.error('Error loading home data:', err);
      }
  };

  const isAdmin = user.role === UserRole.ADMIN;

  // Filter for GENERAL announcements + Search
  const filteredAnnouncements = announcements.filter(a => {
    const isGeneral = a.type === 'GENERAL' || !a.type;
    const matchesSearch = (a.title || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (a.message || '').toLowerCase().includes(searchTerm.toLowerCase());
    return isGeneral && matchesSearch;
  });

  const handleEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setEditTitle(ann.title);
    setEditMessage(ann.message);
  };

  const handleSave = async (id: string) => {
    try {
        await mockService.updateAnnouncement(id, editMessage, editTitle);
        refreshData();
        setEditingId(null);
    } catch (err) {
        console.error(err);
        alert('Error al guardar el anuncio.');
    }
  };

  const handleDelete = async (id: string) => {
    if(window.confirm("¿Eliminar este anuncio permanentemente?")) {
      try {
          await mockService.deleteAnnouncement(id);
          refreshData();
      } catch (err) {
          console.error(err);
          alert('Error al eliminar el anuncio.');
      }
    }
  };

  const handleAdd = async () => {
    if (!newTitle || !newMessage) return;
    try {
        await mockService.addAnnouncement({
          id: Date.now().toString(),
          title: newTitle,
          message: newMessage,
          date: new Date().toISOString().split('T')[0],
          type: 'GENERAL'
        });
        refreshData();
        setIsAdding(false);
        setNewTitle('');
        setNewMessage('');
    } catch (err) {
        console.error(err);
        alert('Error al publicar el anuncio.');
    }
  };

  // --- BULLETIN LOGIC ---

  const handleGenerateBulletinAI = async () => {
      setIsGeneratingBulletin(true);
      try {
          // Gather Context
          const recentAnnouncements = announcements.slice(0, 5).map(a => `${a.title}: ${a.message}`).join('\n');
          const posts = await mockService.getPosts();
          const recentPosts = posts.slice(0, 5).map(p => `Memoria de ${p.authorName}: ${p.title}`).join('\n');
          
          const prompt = `Actúa como el asistente del portal de la Familia Flores. Genera un borrador de boletín mensual con un tono factual, neutral y directo (no formal).
          
          Datos recientes del portal:
          Anuncios:
          ${recentAnnouncements}
          
          Memorias y actividad reciente:
          ${recentPosts}
          
          Instrucciones:
          - Título sugerido: "Resumen - [Mes Actual]"
          - Estructura:
            1. Resumen breve de novedades (hechos concretos).
            2. Listado de historias o memorias nuevas (si las hay).
            3. Recomendaciones específicas para animar a la familia a subir más contenido (ej. "Subid fotos del verano", "Completad el árbol genealógico", "Compartid recetas").
          - Tono: Informativo, neutral, sin florituras excesivas.
          - Si no hay datos suficientes, céntrate en las recomendaciones para reactivar el portal.
          - Devuelve el resultado en JSON válido: { "title": "...", "content": "..." }`;

          const res = await fetch('/api/gemini/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ model: 'gemini-3-flash-preview', contents: prompt })
          });
          if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              throw new Error(err.error || 'Error al generar boletín con IA.');
          }
          const data = await res.json();
          const text: string = data.text || '';
          if (text) {
              const cleanedText = text.replace(/```json|```/g, '').trim();
              const json = JSON.parse(cleanedText);
              setNewBulletinTitle(json.title || 'Boletín Familiar');
              setNewBulletinContent(json.content || '');
          }
      } catch (e: any) {
          console.error("AI Gen Failed", e);
          alert(e?.message || "Error al generar boletín con IA.");
      } finally {
          setIsGeneratingBulletin(false);
      }
  };

  const handleAddBulletin = async () => {
      if (!newBulletinTitle || !newBulletinContent) return;
      try {
          await mockService.addBulletin({
              id: Date.now().toString(),
              title: newBulletinTitle,
              content: newBulletinContent,
              date: new Date().toISOString().split('T')[0]
          });
          refreshData();
          setIsAddingBulletin(false);
          setNewBulletinTitle('');
          setNewBulletinContent('');
      } catch (err) {
          console.error(err);
          alert('Error al guardar el boletín.');
      }
  };

  const handleStartEditBulletin = (bulletin: Bulletin) => {
      setEditingBulletinId(bulletin.id);
      setTempBulletinTitle(bulletin.title);
      setTempBulletinContent(bulletin.content);
      // Ensure expanded to edit
      setExpandedBulletinId(bulletin.id);
  };

  const handleSaveEditBulletin = async () => {
      if (editingBulletinId && tempBulletinTitle && tempBulletinContent) {
          const updated: Bulletin = {
              id: editingBulletinId,
              title: tempBulletinTitle,
              content: tempBulletinContent,
              date: bulletins.find(b => b.id === editingBulletinId)?.date || new Date().toISOString()
          };
          try {
              await mockService.updateBulletin(updated);
              setEditingBulletinId(null);
              refreshData();
          } catch (err) {
              console.error(err);
              alert('Error al actualizar el boletín.');
          }
      }
  };

  const handleDeleteBulletin = async (id: string) => {
      if(window.confirm("¿Eliminar este boletín?")) {
          try {
              await mockService.deleteBulletin(id);
              refreshData();
          } catch (err) {
              console.error(err);
              alert('Error al eliminar el boletín.');
          }
      }
  };

  const handleCopyBulletin = (content: string, id: string) => {
      navigator.clipboard.writeText(content);
      setCopyStatus(id);
      setTimeout(() => setCopyStatus(null), 2000);
  };

  const handleDownloadBulletin = (bulletin: Bulletin) => {
      const element = document.createElement("a");
      const file = new Blob([`${bulletin.title}\n\n${bulletin.content}\n\n--- Familia Flores Portal ---`], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = `boletin_flores_${bulletin.date}.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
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
        {visibleTiles.map((item) => {
          const isFamilyOnly = !item.allowedRoles.includes(UserRole.VISITANTE) && !item.allowedRoles.includes(UserRole.COLABORADOR) && item.id !== 'admin';
          return (
            <button 
                key={item.id}
                onClick={() => onNavigate(item.id)} 
                className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group text-left relative overflow-hidden"
            >
                {isFamilyOnly && (
                    <div className="absolute top-0 right-0 bg-rose-50 text-rose-500 text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-widest border-b border-l border-rose-100 flex items-center gap-1">
                        <Lock size={10} className="mb-0.5" /> Solo Familia
                    </div>
                )}
                <div className={`w-16 h-16 ${item.bg} rounded-full flex items-center justify-center ${item.text} mb-6`}>
                <item.icon className="w-7 h-7"/>
                </div>
                <h3 className="font-bold text-stone-800 text-xl font-serif">{item.label}</h3>
                <p className="text-stone-400 mt-1 text-sm">{item.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Announcements & Bulletins Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Announcements */}
          <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-stone-100 p-10 shadow-sm relative overflow-hidden">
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

                  {editingId !== ann.id && (
                    <div className="mt-5 pt-4 border-t border-stone-200/60 flex items-center justify-between gap-3">
                      <ShareButton
                        variant="pill"
                        title={ann.title}
                        text={ann.message}
                        label="Compartir"
                      />
                      {isAdmin && (
                        <div className="flex space-x-2">
                           <button onClick={() => handleEdit(ann)} className="p-2 text-stone-400 hover:text-stone-800 bg-white rounded-full shadow-sm" title="Editar"><Edit2 className="w-4 h-4" /></button>
                           <button onClick={() => handleDelete(ann.id)} className="p-2 text-stone-400 hover:text-red-600 bg-white rounded-full shadow-sm" title="Eliminar"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {filteredAnnouncements.length === 0 && (
                  <p className="text-stone-400 italic text-center py-8">No se encontraron noticias.</p>
              )}
            </div>
          </div>

          {/* Bulletins Sidebar */}
          <div className="bg-white rounded-[2.5rem] border border-stone-100 p-8 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                      <div className="bg-blue-50 p-3 rounded-full mr-3">
                          <FileText className="w-6 h-6 text-blue-500"/>
                      </div>
                      <div>
                          <h3 className="font-serif font-bold text-xl text-stone-800">Boletines</h3>
                          <p className="text-xs text-stone-400 uppercase tracking-widest">Resúmenes Mensuales</p>
                      </div>
                  </div>
                  {isAdmin && (
                      <button 
                        onClick={() => setIsAddingBulletin(true)} 
                        className="bg-stone-900 text-white p-2 rounded-full hover:bg-black transition-colors"
                        title="Añadir Boletín"
                      >
                          <Plus className="w-4 h-4"/>
                      </button>
                  )}
              </div>

              {isAddingBulletin && (
                  <div className="mb-6 bg-blue-50 p-4 rounded-xl border border-blue-100 animate-[fadeIn_0.3s_ease-out]">
                      <div className="flex justify-between mb-3">
                          <h4 className="text-blue-800 text-xs font-bold uppercase">Nuevo Boletín</h4>
                          {isGeneratingBulletin ? (
                              <span className="text-blue-500 text-xs font-bold flex items-center"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Generando...</span>
                          ) : (
                              <button 
                                onClick={handleGenerateBulletinAI}
                                className="text-rose-500 text-xs font-bold flex items-center hover:text-rose-700 bg-white px-2 py-1 rounded-full shadow-sm"
                              >
                                  <Sparkles className="w-3 h-3 mr-1"/> Generar con AI
                              </button>
                          )}
                      </div>
                      <input 
                        className="w-full mb-2 p-2 rounded-lg border-none focus:ring-1 focus:ring-blue-300 text-sm font-bold placeholder-blue-300"
                        placeholder="Título (Ej. Enero 2024)"
                        value={newBulletinTitle}
                        onChange={e => setNewBulletinTitle(e.target.value)}
                      />
                      <textarea 
                        className="w-full mb-3 p-2 rounded-lg border-none focus:ring-1 focus:ring-blue-300 text-sm h-32 resize-none placeholder-blue-300"
                        placeholder="Resumen del mes..."
                        value={newBulletinContent}
                        onChange={e => setNewBulletinContent(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                          <button onClick={() => setIsAddingBulletin(false)} className="text-xs text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button onClick={handleAddBulletin} className="bg-blue-500 text-white text-xs px-4 py-2 rounded-lg font-bold hover:bg-blue-600">Guardar</button>
                      </div>
                  </div>
              )}

              <div className="flex-1 space-y-4 overflow-y-auto max-h-[500px] pr-2">
                  {bulletins.map(bulletin => (
                      <div key={bulletin.id} className="bg-stone-50 rounded-2xl p-5 border border-stone-100 hover:bg-blue-50/30 hover:border-blue-100 transition-all group">
                          {/* Header of Bulletin Card */}
                          <div 
                            className="flex justify-between items-start cursor-pointer"
                            onClick={() => setExpandedBulletinId(expandedBulletinId === bulletin.id ? null : bulletin.id)}
                          >
                              <div className="flex-1">
                                  {editingBulletinId === bulletin.id ? (
                                      <input 
                                        value={tempBulletinTitle}
                                        onChange={e => setTempBulletinTitle(e.target.value)}
                                        onClick={e => e.stopPropagation()}
                                        className="font-bold text-stone-800 mb-1 w-full bg-white border border-blue-200 rounded p-1 text-sm"
                                      />
                                  ) : (
                                      <h4 className="font-bold text-stone-800 mb-1">{bulletin.title}</h4>
                                  )}
                                  <p className="text-xs text-stone-400">{new Date(bulletin.date).toLocaleDateString()}</p>
                              </div>
                              <button className="text-stone-300 group-hover:text-blue-400 transition-colors ml-2">
                                  {expandedBulletinId === bulletin.id ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
                              </button>
                          </div>
                          
                          {/* Expanded Content */}
                          {expandedBulletinId === bulletin.id && (
                              <div className="mt-4 pt-4 border-t border-stone-200 animate-[fadeIn_0.3s_ease-out]">
                                  {editingBulletinId === bulletin.id ? (
                                      <div className="space-y-2">
                                          <textarea 
                                            value={tempBulletinContent}
                                            onChange={e => setTempBulletinContent(e.target.value)}
                                            className="w-full h-40 p-2 text-sm bg-white border border-blue-200 rounded focus:outline-none"
                                          />
                                          <div className="flex justify-end gap-2">
                                              <button onClick={() => setEditingBulletinId(null)} className="text-xs text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                                              <button onClick={handleSaveEditBulletin} className="bg-blue-500 text-white text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-blue-600">Guardar</button>
                                          </div>
                                      </div>
                                  ) : (
                                      <>
                                          <div className="prose prose-sm text-stone-600 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                              <RichText text={bulletin.content} />
                                          </div>
                                          
                                          {/* Action Toolbar */}
                                          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                                              <div className="flex gap-2">
                                                  <button 
                                                    onClick={() => handleCopyBulletin(bulletin.content, bulletin.id)}
                                                    className="text-stone-400 hover:text-blue-500 p-1.5 rounded-md hover:bg-blue-50 transition-colors"
                                                    title="Copiar texto"
                                                  >
                                                      {copyStatus === bulletin.id ? <Check size={14} className="text-emerald-500"/> : <Copy size={14}/>}
                                                  </button>
                                                  <button 
                                                    onClick={() => handleDownloadBulletin(bulletin)}
                                                    className="text-stone-400 hover:text-blue-500 p-1.5 rounded-md hover:bg-blue-50 transition-colors"
                                                    title="Descargar archivo"
                                                  >
                                                      <Download size={14}/>
                                                  </button>
                                                  <ShareButton
                                                    variant="icon"
                                                    title={bulletin.title}
                                                    text={bulletin.content}
                                                  />
                                              </div>

                                              {isAdmin && (
                                                  <div className="flex gap-2">
                                                      <button 
                                                        onClick={() => handleStartEditBulletin(bulletin)}
                                                        className="text-xs font-bold text-stone-400 hover:text-blue-500 flex items-center px-2 py-1 hover:bg-blue-50 rounded-md transition-colors"
                                                      >
                                                          <Edit2 className="w-3 h-3 mr-1"/> Editar
                                                      </button>
                                                      <button 
                                                        onClick={(e) => { e.stopPropagation(); handleDeleteBulletin(bulletin.id); }}
                                                        className="text-xs font-bold text-stone-400 hover:text-red-500 flex items-center px-2 py-1 hover:bg-red-50 rounded-md transition-colors"
                                                      >
                                                          <Trash2 className="w-3 h-3 mr-1"/> Borrar
                                                      </button>
                                                  </div>
                                              )}
                                          </div>
                                      </>
                                  )}
                              </div>
                          )}
                      </div>
                  ))}
                  {bulletins.length === 0 && (
                      <div className="text-center py-8 text-stone-400 italic text-sm">
                          No hay boletines publicados aún.
                      </div>
                  )}
              </div>
          </div>
      </div>
    </div>
  );
};
