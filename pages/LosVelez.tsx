import React, { useState, useEffect } from 'react';
import { UserRole, User, LosVelezContent } from '../types';
import { mockService } from '../services/mockService';
import { Edit3, Save, X, Image as ImageIcon, Search, Plus, Trash2 } from 'lucide-react';
import { RichText } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';

interface LosVelezProps {
  user: User;
}

export const LosVelez: React.FC<LosVelezProps> = ({ user }) => {
  const [content, setContent] = useState<LosVelezContent>({
      title: '', description: '', heroImage: '', highlights: []
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<LosVelezContent>({
      title: '', description: '', heroImage: '', highlights: []
  });
  const [searchTerm, setSearchTerm] = useState('');

  const canEdit = user.role === UserRole.ADMIN;

  useEffect(() => {
    refreshContent();
  }, []);

  const refreshContent = async () => {
      try {
          const data = await mockService.getVelezContent();
          setContent(data);
          setEditData(data);
      } catch (err) {
          console.error('Error loading Los Velez content:', err);
      }
  };

  const handleSave = async () => {
    try {
        await mockService.updateVelezContent(editData);
        setContent(editData);
        setIsEditing(false);
    } catch (err) {
        console.error(err);
        alert('Error al guardar cambios.');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
          const url = await mockService.uploadFile(e.target.files[0]);
          setEditData({...editData, heroImage: url});
      } catch (err) {
          console.error(err);
          alert('Error al subir la imagen.');
      } finally {
          e.target.value = '';
      }
    }
  };

  const addHighlight = () => {
      setEditData({
          ...editData,
          highlights: [...editData.highlights, { title: 'Nuevo Punto', desc: 'Descripción...' }]
      });
  };

  const deleteHighlight = (index: number) => {
      const newHighlights = [...editData.highlights];
      newHighlights.splice(index, 1);
      setEditData({ ...editData, highlights: newHighlights });
  };

  const filteredHighlights = (isEditing ? editData.highlights : content.highlights || []).filter(h => 
    (h.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (h.desc || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-12 p-6">
      {/* Hero */}
      <div className="relative h-96 rounded-[2.5rem] overflow-hidden shadow-2xl border border-zinc-100 group">
        <img 
          src={isEditing ? editData.heroImage : content.heroImage} 
          alt="Vélez Blanco" 
          className="w-full h-full object-cover opacity-90 transition-transform duration-1000 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 via-transparent to-transparent flex flex-col justify-end p-12">
           {isEditing ? (
             <input 
               value={editData.title} 
               onChange={e => setEditData({...editData, title: e.target.value})}
               className="text-5xl md:text-6xl font-serif font-bold text-white bg-transparent border-b border-white/50 focus:outline-none placeholder-white/50"
             />
           ) : (
             <h1 className="text-5xl md:text-6xl font-serif font-bold text-white drop-shadow-md tracking-wide mb-2">{content.title}</h1>
           )}
           <div className="w-24 h-1 bg-rose-500 rounded-full mt-4"></div>
        </div>
        
        {/* Edit Controls */}
        {canEdit && !isEditing && (
          <button onClick={() => { setEditData(content); setIsEditing(true); setSearchTerm(''); }} className="absolute top-6 right-6 bg-white/20 backdrop-blur text-white p-3 rounded-full hover:bg-white hover:text-stone-900 transition-all">
            <Edit3 className="w-5 h-5"/>
          </button>
        )}

        {isEditing && (
             <div className="absolute top-6 right-6 flex flex-col gap-2">
                 <label className="cursor-pointer bg-white text-zinc-800 p-3 rounded-full hover:bg-rose-50 shadow-lg flex items-center gap-2 text-sm font-bold">
                     <ImageIcon className="w-4 h-4"/>
                     <span>Cambiar Foto</span>
                     <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload}/>
                 </label>
             </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Info Text */}
        <div className="space-y-8">
           <div className="bg-rose-50 p-10 rounded-[2.5rem]">
              <div className="flex items-center justify-between gap-4 mb-6">
                  <h2 className="text-2xl font-serif font-bold text-zinc-900">Historia y Legado</h2>
                  {!isEditing && (
                      <ShareButton
                          variant="pill"
                          title={content.title || 'Los Vélez'}
                          text={content.description || 'Descubre Los Vélez y el legado de la Familia Flores.'}
                          label="Compartir"
                      />
                  )}
              </div>
              {isEditing ? (
                <textarea 
                  value={editData.description}
                  onChange={e => setEditData({...editData, description: e.target.value})}
                  className="w-full h-40 p-4 rounded-2xl border border-rose-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 text-zinc-700"
                />
              ) : (
                <RichText className="text-zinc-700 leading-loose text-lg font-light font-serif whitespace-pre-wrap" text={content.description} />
              )}
           </div>

           {/* Highlights Editable */}
           <div>
              <div className="flex justify-between items-center mb-6 px-2">
                  <h3 className="text-xl font-bold text-zinc-800 font-serif">Puntos de Interés</h3>
                  {!isEditing && (
                      <div className="relative w-48">
                         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-400" />
                         <input 
                            type="text" 
                            placeholder="Buscar..." 
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 bg-white border border-zinc-200 rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-rose-200"
                         />
                      </div>
                  )}
              </div>

              <div className="space-y-4">
                {filteredHighlights.map((h, i) => (
                  <div key={i} className="flex items-start bg-white border border-zinc-100 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow relative">
                    <span className="w-3 h-3 mt-2 bg-rose-400 rounded-full mr-5 flex-shrink-0"></span>
                    <div className="w-full">
                       {isEditing ? (
                         <div className="space-y-2 pr-8">
                           <input 
                             value={h.title} 
                             onChange={e => {
                               const newH = [...editData.highlights];
                               newH[i].title = e.target.value;
                               setEditData({...editData, highlights: newH});
                             }}
                             className="w-full font-bold border-b border-zinc-200 focus:outline-none bg-transparent"
                           />
                           <input 
                             value={h.desc} 
                             onChange={e => {
                               const newH = [...editData.highlights];
                               newH[i].desc = e.target.value;
                               setEditData({...editData, highlights: newH});
                             }}
                             className="w-full text-sm text-zinc-500 border-b border-zinc-200 focus:outline-none bg-transparent"
                           />
                           <button 
                                onClick={() => deleteHighlight(i)}
                                className="absolute top-4 right-4 text-zinc-300 hover:text-red-500 transition-colors"
                           >
                               <Trash2 className="w-4 h-4"/>
                           </button>
                         </div>
                       ) : (
                         <>
                           <strong className="block text-zinc-900 font-serif text-lg mb-1">{h.title}</strong>
                           <span className="text-zinc-500">{h.desc}</span>
                         </>
                       )}
                    </div>
                  </div>
                ))}
                {isEditing && (
                    <button onClick={addHighlight} className="w-full py-4 border-2 border-dashed border-zinc-200 rounded-3xl text-zinc-400 font-bold hover:bg-zinc-50 hover:text-zinc-600 flex items-center justify-center">
                        <Plus className="w-4 h-4 mr-2"/> Añadir Punto de Interés
                    </button>
                )}
                {filteredHighlights.length === 0 && !isEditing && (
                    <p className="text-zinc-400 italic text-center py-4">No se encontraron puntos de interés.</p>
                )}
              </div>
           </div>

           {isEditing && (
             <div className="flex gap-4 pt-4">
               <button onClick={handleSave} className="flex-1 bg-zinc-900 text-white py-4 rounded-full font-bold hover:bg-black transition-colors flex justify-center items-center gap-2 shadow-lg"><Save size={18}/> Guardar Cambios</button>
               <button onClick={() => setIsEditing(false)} className="px-6 py-4 border border-zinc-200 rounded-full font-bold text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800"><X size={18}/></button>
             </div>
           )}
        </div>

        {/* Map */}
        <div className="bg-zinc-100 p-3 rounded-[2.5rem] h-[600px] shadow-inner">
           <iframe 
             width="100%" 
             height="100%" 
             className="rounded-[2rem] grayscale hover:grayscale-0 transition-all duration-700 shadow-sm"
             frameBorder="0" 
             scrolling="no" 
             marginHeight={0} 
             marginWidth={0} 
             src="https://maps.google.com/maps?q=Velez+Blanco,+Almeria&t=&z=14&ie=UTF8&iwloc=&output=embed"
             title="Mapa Velez Blanco"
            >
           </iframe>
        </div>
      </div>
    </div>
  );
};