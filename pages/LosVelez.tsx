import React, { useState, useEffect } from 'react';
import { UserRole, User, LosVelezContent } from '../types';
import { dbService } from '../services/database';
import { Edit3, Save, X, Image as ImageIcon } from 'lucide-react';

interface LosVelezProps {
  user: User;
}

export const LosVelez: React.FC<LosVelezProps> = ({ user }) => {
  const [content, setContent] = useState<LosVelezContent>({
      title: 'Cargando...', description: '', heroImage: '', highlights: []
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<LosVelezContent>(content);

  useEffect(() => {
      const loadContent = async () => {
          const data = await dbService.getVelezContent();
          setContent(data);
          setEditData(data);
      }
      loadContent();
  }, []);

  const canEdit = user.role === UserRole.ADMIN;

  const handleSave = async () => {
    await dbService.updateVelezContent(editData);
    setContent(editData);
    setIsEditing(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = URL.createObjectURL(e.target.files[0]);
      setEditData({...editData, heroImage: url});
    }
  };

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
          <button onClick={() => { setEditData(content); setIsEditing(true); }} className="absolute top-6 right-6 bg-white/20 backdrop-blur text-white p-3 rounded-full hover:bg-white hover:text-stone-900 transition-all">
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
              <h2 className="text-2xl font-serif font-bold text-zinc-900 mb-6">Historia y Legado</h2>
              {isEditing ? (
                <textarea 
                  value={editData.description}
                  onChange={e => setEditData({...editData, description: e.target.value})}
                  className="w-full h-40 p-4 rounded-2xl border border-rose-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 text-zinc-700"
                />
              ) : (
                <p className="text-zinc-700 leading-loose text-lg font-light font-serif">
                  {content.description}
                </p>
              )}
           </div>

           {/* Highlights Editable */}
           <div>
              <h3 className="text-xl font-bold text-zinc-800 mb-6 px-2 font-serif">Puntos de Interés</h3>
              <div className="space-y-4">
                {(isEditing ? editData.highlights : content.highlights).map((h, i) => (
                  <div key={i} className="flex items-start bg-white border border-zinc-100 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
                    <span className="w-3 h-3 mt-2 bg-rose-400 rounded-full mr-5 flex-shrink-0"></span>
                    <div className="w-full">
                       {isEditing ? (
                         <div className="space-y-2">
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