import React, { useState, useEffect } from 'react';
import { User, MediaItem, MediaFolder, MediaType, FolderCategory } from '../types';
import { mockService } from '../services/mockService';
import { Folder, Image as ImageIcon, Video, Plus, ArrowLeft, Upload, Trash2, MoreVertical, X, FolderPlus, FileText, ChevronLeft, ChevronRight, Download } from 'lucide-react';

interface AlbumProps {
  user: User;
}

export const Album: React.FC<AlbumProps> = ({ user }) => {
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [currentFolder, setCurrentFolder] = useState<MediaFolder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // For previews in root view
  const [allMediaForPreviews, setAllMediaForPreviews] = useState<MediaItem[]>([]);

  // Modals
  const [isCreateFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderCategory, setNewFolderCategory] = useState<FolderCategory>(FolderCategory.GENERAL);
  
  // Lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    refreshData();
  }, [currentFolder]);

  const refreshData = async () => {
    setIsLoading(true);
    try {
        if (currentFolder) {
            const m = await mockService.getMedia(currentFolder.id);
            setMedia(m);
        } else {
            const f = await mockService.getFolders();
            setFolders(f);
            const all = await mockService.getAllMedia();
            setAllMediaForPreviews(all);
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleCreateFolder = async () => {
      if(!newFolderName) return;
      await mockService.addFolder({
          id: Date.now().toString(),
          name: newFolderName,
          category: newFolderCategory,
          createdAt: new Date().toISOString(),
          uploaderId: user.id
      });
      setCreateFolderOpen(false);
      setNewFolderName('');
      refreshData();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if(e.target.files && e.target.files.length > 0) {
          setIsLoading(true);
          const files: File[] = Array.from(e.target.files);
          
          for(const file of files) {
              const url = await mockService.uploadFile(file);
              let type = MediaType.PHOTO;
              if(file.type.startsWith('video')) type = MediaType.VIDEO;
              if(file.type.includes('pdf')) type = MediaType.DOCUMENT;
              if(file.type.startsWith('audio')) type = MediaType.AUDIO;

              await mockService.addMedia({
                  id: Date.now().toString() + Math.random(),
                  type,
                  url,
                  title: file.name,
                  folderId: currentFolder?.id,
                  uploaderId: user.id,
                  createdAt: new Date().toISOString()
              });
          }
          refreshData();
      }
  };

  const handleDeleteMedia = async (id: string) => {
      if(window.confirm("¿Eliminar este archivo?")) {
          await mockService.deleteMedia(id);
          refreshData();
      }
  };

  const handleDeleteFolder = async (id: string) => {
      if(window.confirm("¿Eliminar carpeta y su contenido?")) {
          await mockService.deleteFolder(id);
          refreshData();
      }
  };

  const getFolderPreview = (folderId: string) => {
      const folderMedia = allMediaForPreviews.filter(m => m.folderId === folderId);
      if(folderMedia.length > 0) {
          const cover = folderMedia.find(m => m.type === MediaType.PHOTO) || folderMedia[0];
          return cover.url;
      }
      return null;
  };

  return (
    <div className="p-6 space-y-6">
       {/* Header */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
           <div>
               <h2 className="text-4xl font-serif font-bold text-zinc-900 flex items-center">
                   {currentFolder ? (
                       <button onClick={() => setCurrentFolder(null)} className="mr-4 p-2 hover:bg-zinc-100 rounded-full transition-colors">
                           <ArrowLeft className="w-8 h-8"/>
                       </button>
                   ) : <ImageIcon className="w-8 h-8 mr-4 text-rose-500"/>}
                   {currentFolder ? currentFolder.name : 'Álbum Familiar'}
               </h2>
               <p className="text-zinc-500 mt-1 ml-1">
                   {currentFolder ? `${media.length} archivos` : 'Colección de recuerdos'}
               </p>
           </div>

           <div className="flex gap-3">
               {!currentFolder && (
                   <button onClick={() => setCreateFolderOpen(true)} className="px-6 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-full hover:bg-zinc-50 flex items-center shadow-sm">
                       <FolderPlus className="w-5 h-5 mr-2"/> Nueva Carpeta
                   </button>
               )}
               <label className="px-6 py-3 bg-zinc-900 text-white font-bold rounded-full hover:bg-black flex items-center shadow-lg cursor-pointer">
                   <Upload className="w-5 h-5 mr-2"/> Subir Fotos
                   <input type="file" multiple className="hidden" accept="image/*,video/*" onChange={handleFileUpload}/>
               </label>
           </div>
       </div>

       {/* Folders View */}
       {!currentFolder && (
           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
               {folders.map(folder => {
                   const preview = getFolderPreview(folder.id);
                   return (
                       <div key={folder.id} className="group cursor-pointer" onClick={() => setCurrentFolder(folder)}>
                           <div className="aspect-square bg-zinc-100 rounded-2xl border border-zinc-200 mb-3 overflow-hidden relative shadow-sm group-hover:shadow-md transition-all">
                               {preview ? (
                                   <img src={preview} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"/>
                               ) : (
                                   <div className="w-full h-full flex items-center justify-center text-zinc-300">
                                       <Folder className="w-16 h-16"/>
                                   </div>
                               )}
                               
                               <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }}
                                     className="p-2 bg-white/90 text-red-500 rounded-full hover:bg-white"
                                   >
                                       <Trash2 className="w-4 h-4"/>
                                   </button>
                               </div>
                           </div>
                           <h4 className="font-bold text-zinc-800 text-lg leading-tight group-hover:text-rose-600 transition-colors">{folder.name}</h4>
                           <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">{folder.category}</span>
                       </div>
                   );
               })}
               {folders.length === 0 && (
                   <div className="col-span-full py-20 text-center text-zinc-400 italic border-2 border-dashed border-zinc-200 rounded-[2.5rem]">
                       No hay carpetas. ¡Crea una para empezar!
                   </div>
               )}
           </div>
       )}

       {/* Media Grid View */}
       {currentFolder && (
           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
               {media.map((item, idx) => (
                   <div key={item.id} className="group relative aspect-square bg-zinc-100 rounded-2xl overflow-hidden cursor-pointer" onClick={() => setLightboxIndex(idx)}>
                       {item.type === MediaType.PHOTO && <img src={item.url} className="w-full h-full object-cover"/>}
                       {item.type === MediaType.VIDEO && (
                           <div className="w-full h-full relative">
                               <video src={item.url} className="w-full h-full object-cover"/>
                               <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                   <div className="w-10 h-10 bg-white/30 backdrop-blur rounded-full flex items-center justify-center">
                                       <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1"></div>
                                   </div>
                               </div>
                           </div>
                       )}
                       {item.type === MediaType.DOCUMENT && (
                           <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-50 p-4 text-center">
                               <FileText className="w-10 h-10 text-zinc-400 mb-2"/>
                               <span className="text-xs font-bold text-zinc-600 line-clamp-2">{item.title}</span>
                           </div>
                       )}

                       <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-2">
                           <button onClick={(e) => { e.stopPropagation(); handleDeleteMedia(item.id); }} className="p-2 bg-white/20 hover:bg-red-500 hover:text-white text-white rounded-full backdrop-blur-sm transition-colors">
                               <Trash2 className="w-4 h-4"/>
                           </button>
                       </div>
                   </div>
               ))}
               {media.length === 0 && (
                   <div className="col-span-full py-20 text-center text-zinc-400 italic">
                       Carpeta vacía. Sube algunas fotos.
                   </div>
               )}
           </div>
       )}

       {/* Create Folder Modal */}
       {isCreateFolderOpen && (
           <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
               <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full shadow-2xl">
                   <h3 className="text-2xl font-serif font-bold text-zinc-800 mb-6">Nueva Carpeta</h3>
                   <input 
                     value={newFolderName}
                     onChange={e => setNewFolderName(e.target.value)}
                     placeholder="Nombre de la carpeta"
                     className="w-full p-4 bg-zinc-50 rounded-xl border-none mb-4 focus:ring-2 focus:ring-rose-200 outline-none font-bold"
                     autoFocus
                   />
                   <div className="grid grid-cols-2 gap-2 mb-6">
                       {Object.values(FolderCategory).map(cat => (
                           <button
                             key={cat} 
                             onClick={() => setNewFolderCategory(cat)}
                             className={`p-2 rounded-lg text-xs font-bold uppercase transition-all ${newFolderCategory === cat ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-500'}`}
                           >
                               {cat}
                           </button>
                       ))}
                   </div>
                   <div className="flex gap-3">
                       <button onClick={() => setCreateFolderOpen(false)} className="flex-1 py-3 text-zinc-500 font-bold hover:text-zinc-800">Cancelar</button>
                       <button onClick={handleCreateFolder} className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold shadow-lg hover:bg-rose-700">Crear</button>
                   </div>
               </div>
           </div>
       )}

       {/* Lightbox */}
       {lightboxIndex !== null && currentFolder && media.length > 0 && (
           <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4" onClick={() => setLightboxIndex(null)}>
               <button onClick={() => setLightboxIndex(null)} className="absolute top-4 right-4 p-4 text-white/50 hover:text-white"><X size={32}/></button>
               
               <div className="w-full h-full flex items-center justify-center relative" onClick={e => e.stopPropagation()}>
                   {media[lightboxIndex].type === MediaType.PHOTO && (
                       <img src={media[lightboxIndex].url} className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"/>
                   )}
                   {media[lightboxIndex].type === MediaType.VIDEO && (
                       <video src={media[lightboxIndex].url} controls autoPlay className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"/>
                   )}
                   
                   <button 
                     onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + media.length) % media.length); }}
                     className="absolute left-4 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all"
                   >
                       <ChevronLeft size={48}/>
                   </button>
                   <button 
                     onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % media.length); }}
                     className="absolute right-4 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all"
                   >
                       <ChevronRight size={48}/>
                   </button>
               </div>
               
               <div className="absolute bottom-6 left-0 right-0 text-center text-white">
                   <h3 className="text-xl font-bold font-serif mb-1">{media[lightboxIndex].title}</h3>
                   <p className="text-sm opacity-60 uppercase tracking-widest">{lightboxIndex + 1} / {media.length}</p>
                   <a 
                     href={media[lightboxIndex].url} 
                     download 
                     onClick={(e) => e.stopPropagation()}
                     className="inline-flex items-center mt-4 text-xs font-bold opacity-50 hover:opacity-100 transition-opacity"
                   >
                       <Download className="w-4 h-4 mr-1"/> Descargar Original
                   </a>
               </div>
           </div>
       )}
    </div>
  );
};