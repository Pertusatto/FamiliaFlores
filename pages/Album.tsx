import React, { useState, useEffect } from 'react';
import { User, UserRole, MediaItem, MediaFolder, MediaType, TreeMember } from '../types';
import { dbService } from '../services/database';
import { Folder, Image as ImageIcon, Video, FileText, Music, Plus, ArrowLeft, MoreVertical, Trash2, X, Tag, Upload, CheckCircle } from 'lucide-react';

interface AlbumProps {
  user: User;
}

export const Album: React.FC<AlbumProps> = ({ user }) => {
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [allMedia, setAllMedia] = useState<MediaItem[]>([]); // For previews
  const [viewingItem, setViewingItem] = useState<MediaItem | null>(null);
  
  const [isUploading, setIsUploading] = useState(false);
  const [newMediaType, setNewMediaType] = useState<MediaType>(MediaType.PHOTO);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaDesc, setNewMediaDesc] = useState('');
  const [taggedMembers, setTaggedMembers] = useState<string[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);

  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => {
    const unsubFolders = dbService.subscribeToFolders(setFolders);
    const unsubMedia = dbService.subscribeToMedia((items) => {
        setAllMedia(items);
        setMedia(currentFolder ? items.filter(i => i.folderId === currentFolder) : items.filter(i => !i.folderId));
    });
    const unsubTree = dbService.subscribeToTreeMembers(setTreeMembers);
    return () => { unsubFolders(); unsubMedia(); unsubTree(); }
  }, [currentFolder]);

  // When currentFolder changes, filter existing data locally or refetch
  // We already filter in the subscription for simplicity, but let's ensure immediate UI update
  useEffect(() => {
     setMedia(currentFolder ? allMedia.filter(i => i.folderId === currentFolder) : allMedia.filter(i => !i.folderId));
  }, [currentFolder, allMedia]);

  const handleCreateFolder = async () => {
    if(!newFolderName) return;
    await dbService.addFolder({
      id: '',
      name: newFolderName,
      parentId: currentFolder || undefined
    });
    setIsCreatingFolder(false);
    setNewFolderName('');
  };

  const handleUpload = async () => {
    if(!newMediaUrl || !newMediaTitle) return;
    await dbService.addMedia({
      id: '',
      type: newMediaType,
      url: newMediaUrl, // In real app, this should be a Storage URL
      title: newMediaTitle,
      description: newMediaDesc,
      folderId: currentFolder || undefined,
      uploaderId: user.id,
      taggedMemberIds: taggedMembers,
      createdAt: new Date().toISOString()
    });
    setIsUploading(false);
    resetUploadForm();
  };

  const resetUploadForm = () => {
    setNewMediaUrl('');
    setNewMediaTitle('');
    setNewMediaDesc('');
    setTaggedMembers([]);
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setNewMediaUrl(url);
      if(!newMediaTitle) setNewMediaTitle(file.name);
    }
  };

  const handleDeleteMedia = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if(window.confirm("¿Borrar este archivo?")) {
      await dbService.deleteMedia(id);
    }
  };

  const getIcon = (type: MediaType) => {
    switch(type) {
      case MediaType.VIDEO: return <Video className="w-12 h-12 text-rose-300"/>;
      case MediaType.AUDIO: return <Music className="w-12 h-12 text-rose-300"/>;
      case MediaType.DOCUMENT: return <FileText className="w-12 h-12 text-rose-300"/>;
      default: return <ImageIcon className="w-12 h-12 text-rose-300"/>;
    }
  };

  const getFolderPreviews = (folderId: string) => {
      return allMedia.filter(m => m.folderId === folderId && m.type === MediaType.PHOTO).slice(0, 4);
  };

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
           {currentFolder && (
             <button onClick={() => setCurrentFolder(null)} className="p-3 rounded-full hover:bg-stone-100 text-stone-500 bg-white shadow-sm border border-stone-100">
               <ArrowLeft />
             </button>
           )}
           <h2 className="text-3xl font-serif font-bold text-stone-800">
             {currentFolder ? folders.find(f => f.id === currentFolder)?.name : 'Álbum Familiar'}
           </h2>
        </div>
        <div className="flex space-x-3">
          {(isAdmin || user.role === UserRole.FAMILIA) && (
            <>
              <button onClick={() => setIsCreatingFolder(true)} className="flex items-center px-6 py-3 bg-white border border-stone-200 rounded-full text-stone-600 hover:bg-stone-50 shadow-sm font-bold text-sm">
                <Plus className="w-4 h-4 mr-2"/> Carpeta
              </button>
              <button onClick={() => setIsUploading(true)} className="flex items-center px-6 py-3 bg-stone-800 text-white rounded-full hover:bg-stone-900 shadow-md font-bold text-sm">
                <Plus className="w-4 h-4 mr-2"/> Subir
              </button>
            </>
          )}
        </div>
      </div>

      {/* Folders Grid */}
      {!currentFolder && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {folders.map(folder => {
            const previews = getFolderPreviews(folder.id);
            return (
                <button 
                key={folder.id} 
                onClick={() => setCurrentFolder(folder.id)}
                className="flex flex-col items-center group"
                >
                <div className="relative w-full aspect-square bg-white rounded-[2rem] border border-stone-200 shadow-sm hover:shadow-xl hover:border-rose-200 transition-all overflow-hidden p-2">
                    {previews.length > 0 ? (
                        <div className="grid grid-cols-2 gap-1 w-full h-full rounded-2xl overflow-hidden">
                            {previews.map((p, idx) => (
                                <img key={p.id} src={p.url} className={`w-full h-full object-cover ${previews.length === 1 ? 'col-span-2 row-span-2' : ''}`} alt="" />
                            ))}
                            {previews.length < 4 && Array(4 - previews.length).fill(0).map((_, i) => (
                                <div key={i} className="bg-stone-50"></div>
                            ))}
                        </div>
                    ) : (
                        <div className="w-full h-full bg-stone-50 rounded-2xl flex items-center justify-center">
                            <Folder className="w-16 h-16 text-rose-100 fill-rose-50"/>
                        </div>
                    )}
                    
                    {/* Folder Tab Effect */}
                    <div className="absolute top-0 right-0 w-8 h-8 bg-stone-100 rounded-bl-2xl -z-10"></div>
                </div>
                <span className="font-bold text-stone-600 group-hover:text-rose-900 mt-3">{folder.name}</span>
                <span className="text-xs text-stone-400">{allMedia.filter(m => m.folderId === folder.id).length} archivos</span>
                </button>
            );
          })}
        </div>
      )}

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {media.map(item => (
          <div key={item.id} onClick={() => setViewingItem(item)} className="group bg-white rounded-[2rem] overflow-hidden cursor-pointer shadow-sm border border-stone-100 hover:shadow-xl transition-all flex flex-col h-full">
             {/* Preview Container */}
             <div className="relative w-full aspect-square bg-stone-50 overflow-hidden">
                {item.type === MediaType.PHOTO ? (
                  <img src={item.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={item.title}/>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {getIcon(item.type)}
                  </div>
                )}
                {/* Admin Actions */}
                {isAdmin && (
                  <button onClick={(e) => handleDeleteMedia(item.id, e)} className="absolute top-3 right-3 p-2 bg-white/80 backdrop-blur-md rounded-full text-stone-500 hover:text-red-500 hover:bg-red-50 transition-all shadow-sm opacity-0 group-hover:opacity-100">
                    <Trash2 className="w-4 h-4"/>
                  </button>
                )}
             </div>
             
             {/* Details Footer */}
             <div className="p-5 flex flex-col flex-1">
               <div className="flex justify-between items-start mb-2">
                   <h3 className="text-stone-800 font-bold font-serif truncate w-full pr-2" title={item.title}>{item.title}</h3>
               </div>
               
               {item.description && (
                   <p className="text-stone-500 text-xs line-clamp-2 font-serif italic mb-3 flex-1">{item.description}</p>
               )}
               {!item.description && <div className="flex-1"></div>}
               
               <div className="flex items-center justify-between mt-auto pt-3 border-t border-stone-50">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">
                      {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                  
                  {item.taggedMemberIds && item.taggedMemberIds.length > 0 && (
                     <div className="flex items-center text-rose-500 text-xs font-bold" title={`${item.taggedMemberIds.length} familiares etiquetados`}>
                       <Tag className="w-3 h-3 mr-1"/> {item.taggedMemberIds.length}
                     </div>
                   )}
               </div>
             </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-stone-900/95 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setViewingItem(null)}>
          <div className="max-w-6xl w-full bg-transparent rounded-3xl overflow-hidden flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <div className="w-full flex justify-end mb-4">
               <button onClick={() => setViewingItem(null)} className="p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"><X/></button>
            </div>
            
            <div className="max-h-[60vh] w-full flex justify-center mb-6">
               {viewingItem.type === MediaType.PHOTO && <img src={viewingItem.url} className="max-h-full object-contain rounded-lg shadow-2xl"/>}
               {viewingItem.type === MediaType.VIDEO && <video controls src={viewingItem.url} className="max-h-full w-full rounded-lg"/>}
               {viewingItem.type === MediaType.AUDIO && <audio controls src={viewingItem.url} className="w-full max-w-md"/>}
               {viewingItem.type === MediaType.DOCUMENT && (
                 <div className="text-white text-center bg-white/5 p-10 rounded-3xl border border-white/10 w-full max-w-md">
                   <FileText className="w-24 h-24 mx-auto mb-6 text-rose-300"/>
                   <a href={viewingItem.url} target="_blank" rel="noreferrer" className="inline-block px-8 py-3 bg-white text-stone-900 rounded-full font-bold hover:bg-rose-50 transition-colors">Abrir Documento</a>
                 </div>
               )}
            </div>

            <div className="bg-white/10 backdrop-blur-md p-8 rounded-[2rem] w-full max-w-3xl border border-white/10 text-center">
               <h3 className="font-serif font-bold text-3xl text-white mb-4">{viewingItem.title}</h3>
               
               {viewingItem.description && (
                   <div className="bg-black/20 p-4 rounded-xl mb-6 inline-block w-full">
                       <p className="text-rose-100 font-serif italic text-lg leading-relaxed">"{viewingItem.description}"</p>
                   </div>
               )}

               {viewingItem.taggedMemberIds && viewingItem.taggedMemberIds.length > 0 && (
                <div className="flex flex-col items-center gap-3">
                   <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Familiares en este recuerdo</span>
                   <div className="flex flex-wrap gap-2 justify-center">
                    {viewingItem.taggedMemberIds.map(tid => {
                        const m = treeMembers.find(tm => tm.id === tid);
                        return m ? <span key={tid} className="px-4 py-1 bg-rose-500/20 rounded-full text-sm font-bold text-rose-100 border border-rose-500/30">{m.name}</span> : null
                    })}
                   </div>
                </div>
               )}
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploading && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-10 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-3xl font-serif font-bold text-stone-800 mb-8">Subir Archivo</h3>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Tipo de Archivo</label>
                <div className="flex gap-2 p-1 bg-stone-50 rounded-2xl">
                  {[MediaType.PHOTO, MediaType.VIDEO, MediaType.AUDIO, MediaType.DOCUMENT].map(t => (
                    <button key={t} onClick={() => { setNewMediaType(t); setNewMediaUrl(''); }} className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${newMediaType === t ? 'bg-white text-rose-600 shadow-sm' : 'text-stone-400 hover:text-stone-600'}`}>{t}</button>
                  ))}
                </div>
              </div>
              
              <div>
                 <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Archivo</label>
                 <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-stone-200 rounded-2xl cursor-pointer hover:bg-stone-50 transition-colors bg-white">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {newMediaUrl ? (
                            <>
                                <CheckCircle className="w-8 h-8 text-emerald-500 mb-2" />
                                <p className="text-sm font-bold text-emerald-600">Archivo seleccionado</p>
                            </>
                        ) : (
                            <>
                                <Upload className="w-8 h-8 text-stone-300 mb-2" />
                                <p className="text-sm font-bold text-stone-500">Click para examinar</p>
                            </>
                        )}
                    </div>
                    <input 
                        type="file" 
                        className="hidden" 
                        onChange={handleFileSelect}
                        accept={
                            newMediaType === MediaType.PHOTO ? "image/*" :
                            newMediaType === MediaType.VIDEO ? "video/*" :
                            newMediaType === MediaType.AUDIO ? "audio/*" :
                            ".pdf,.doc,.docx,.txt"
                        }
                    />
                </label>
              </div>

              <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Título</label>
                  <input value={newMediaTitle} onChange={e => setNewMediaTitle(e.target.value)} placeholder="Ej. Vacaciones 1999" className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200"/>
              </div>

              <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Descripción (Opcional)</label>
                  <textarea 
                    value={newMediaDesc} 
                    onChange={e => setNewMediaDesc(e.target.value)} 
                    placeholder="Cuéntanos más sobre este documento o foto..." 
                    className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 h-24 resize-none"
                  />
              </div>
              
              <div>
                 <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Etiquetar Familiares (Árbol)</label>
                 <select onChange={(e) => {
                   if(e.target.value && !taggedMembers.includes(e.target.value)) setTaggedMembers([...taggedMembers, e.target.value])
                 }} className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200">
                   <option value="">Seleccionar familiar...</option>
                   {treeMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                 </select>
                 <div className="flex flex-wrap gap-2 mt-4">
                   {taggedMembers.map(id => (
                     <span key={id} className="flex items-center text-xs bg-rose-50 text-rose-800 px-3 py-1 rounded-full border border-rose-100 font-bold">
                       {treeMembers.find(m => m.id === id)?.name}
                       <button onClick={() => setTaggedMembers(taggedMembers.filter(tid => tid !== id))} className="ml-2 hover:text-red-500"><X className="w-3 h-3"/></button>
                     </span>
                   ))}
                 </div>
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-10">
              <button onClick={() => setIsUploading(false)} className="px-6 py-3 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
              <button onClick={handleUpload} disabled={!newMediaUrl} className="px-8 py-3 bg-stone-800 text-white rounded-full font-bold shadow-lg hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Modal */}
      {isCreatingFolder && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="bg-white rounded-[2rem] p-10 max-w-sm w-full shadow-2xl">
             <h3 className="text-2xl font-serif font-bold text-stone-800 mb-6">Nueva Carpeta</h3>
             <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Nombre de la carpeta" className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 mb-8"/>
             <div className="flex justify-end gap-2">
               <button onClick={() => setIsCreatingFolder(false)} className="px-4 py-2 text-stone-500 font-bold">Cancelar</button>
               <button onClick={handleCreateFolder} className="px-8 py-3 bg-stone-800 text-white rounded-full font-bold">Crear</button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};