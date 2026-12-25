
import React, { useState, useEffect } from 'react';
import { User, MediaItem, MediaFolder, MediaType, FolderCategory, TreeMember } from '../types';
import { mockService } from '../services/mockService';
import { Folder, Image as ImageIcon, Video, Plus, ArrowLeft, Upload, Trash2, MoreVertical, X, FolderPlus, FileText, ChevronLeft, ChevronRight, Download, PlayCircle, RefreshCw, Search, Edit2, Check, UserPlus, Users, Music, Tag } from 'lucide-react';
import { ShareButton } from '../components/ShareButton';

interface AlbumProps {
  user: User;
}

export const Album: React.FC<AlbumProps> = ({ user }) => {
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);
  const [currentFolder, setCurrentFolder] = useState<MediaFolder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Search State
  const [searchTerm, setSearchTerm] = useState('');

  // For previews in root view & global search
  const [allMediaForPreviews, setAllMediaForPreviews] = useState<MediaItem[]>([]);

  // Modals
  const [isCreateFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderCategory, setNewFolderCategory] = useState<FolderCategory>(FolderCategory.GENERAL);
  
  // Lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isEditingMedia, setIsEditingMedia] = useState(false);
  
  // Edit Form State
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTaggedIds, setEditTaggedIds] = useState<string[]>([]);
  const [editFreeTags, setEditFreeTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Slideshow State
  const [isSlideshowMode, setIsSlideshowMode] = useState(false);
  const [slideshowImages, setSlideshowImages] = useState<MediaItem[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isSlideshowFinished, setIsSlideshowFinished] = useState(false);

  useEffect(() => {
    refreshData();
  }, [currentFolder]);

  // Sync editing state when opening lightbox
  useEffect(() => {
      if (lightboxIndex !== null && displayedMedia[lightboxIndex]) {
          const m = displayedMedia[lightboxIndex];
          setEditTitle(m.title);
          setEditDescription(m.description || '');
          setEditTaggedIds(m.taggedMemberIds || []);
          setEditFreeTags(m.tags || []);
          setIsEditingMedia(false);
      }
  }, [lightboxIndex]);

  // Slideshow Timer
  useEffect(() => {
      let interval: any;
      if (isSlideshowMode && !isSlideshowFinished && slideshowImages.length > 0) {
          interval = setInterval(() => {
              setCurrentSlideIndex(prev => {
                  if (prev + 1 >= slideshowImages.length) {
                      setIsSlideshowFinished(true);
                      return prev;
                  }
                  return prev + 1;
              });
          }, 4000); // 4s interval
      }
      return () => clearInterval(interval);
  }, [isSlideshowMode, isSlideshowFinished, slideshowImages]);

  const refreshData = async () => {
    setIsLoading(true);
    try {
        const members = await mockService.getTreeMembers();
        setTreeMembers(members);

        if (currentFolder) {
            const m = await mockService.getMedia(currentFolder.id);
            setMedia(m);
        } else {
            const f = await mockService.getFolders();
            setFolders(f);
            const all = await mockService.getAllMedia();
            setAllMediaForPreviews(all);
        }
    } catch (err) {
        console.error('Error loading album data:', err);
    } finally {
        setIsLoading(false);
    }
  };

  const handleCreateFolder = async () => {
      if(!newFolderName.trim()) return;
      try {
          await mockService.addFolder({
              id: Date.now().toString(),
              name: newFolderName.trim(),
              category: newFolderCategory,
              createdAt: new Date().toISOString(),
              uploaderId: user.id
          });
          setCreateFolderOpen(false);
          setNewFolderName('');
          refreshData();
      } catch (err) {
          console.error('Error creating folder:', err);
          alert('Error al crear la carpeta.');
      }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if(e.target.files && e.target.files.length > 0) {
          setIsLoading(true);
          setUploadProgress(0);
          const files: File[] = Array.from(e.target.files);
          
          try {
              for(const file of files) {
                  // Upload with progress callback
                  const url = await mockService.uploadFile(file, (progress) => {
                      setUploadProgress(Math.round(progress));
                  });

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
                      createdAt: new Date().toISOString(),
                      tags: [] // Initialize tags empty
                  });
              }
              setUploadProgress(0); // Reset after success
              await refreshData();
          } catch (error: any) {
              console.error("Upload failed", error);
              alert(error.message || "Error al subir archivos. Verifica tu conexión o el tamaño del archivo.");
          } finally {
              setIsLoading(false);
              setUploadProgress(0);
              e.target.value = '';
          }
      }
  };

  const handleDeleteMedia = async (id: string) => {
      if(window.confirm("¿Eliminar este archivo?")) {
          try {
              await mockService.deleteMedia(id);
              refreshData();
          } catch (err) {
              console.error('Error deleting media:', err);
              alert('Error al eliminar el archivo.');
          }
      }
  };

  const handleDeleteFolder = async (id: string) => {
      if(window.confirm("¿Eliminar carpeta y su contenido?")) {
          try {
              await mockService.deleteFolder(id);
              refreshData();
          } catch (err) {
              console.error('Error deleting folder:', err);
              alert('Error al eliminar la carpeta.');
          }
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

  const handleSaveMediaChanges = async () => {
      if (lightboxIndex === null) return;
      const originalMedia = displayedMedia[lightboxIndex];
      
      const updatedMedia = {
          ...originalMedia,
          title: editTitle,
          description: editDescription,
          taggedMemberIds: editTaggedIds,
          tags: editFreeTags // Save free text tags separately
      };

      try {
          await mockService.updateMedia(updatedMedia);
          setIsEditingMedia(false);
          refreshData(); // Refresh list to show new info
      } catch (err) {
          console.error('Error updating media:', err);
          alert('Error al guardar cambios.');
      }
  };

  const handleAddMemberTag = (memberId: string) => {
      if (memberId && !editTaggedIds.includes(memberId)) {
          setEditTaggedIds([...editTaggedIds, memberId]);
      }
  };

  const handleRemoveMemberTag = (memberId: string) => {
      setEditTaggedIds(editTaggedIds.filter(id => id !== memberId));
  };

  const handleAddFreeTag = () => {
      if (tagInput.trim() && !editFreeTags.includes(tagInput.trim())) {
          setEditFreeTags([...editFreeTags, tagInput.trim()]);
          setTagInput('');
      }
  };

  const handleRemoveFreeTag = (tag: string) => {
      setEditFreeTags(editFreeTags.filter(t => t !== tag));
  };

  // --- Filtering Logic ---
  const getDisplayedMedia = () => {
      const lowerSearch = searchTerm.toLowerCase();
      
      const filterFn = (m: MediaItem) => {
          // 1. Title Search
          const titleMatch = (m.title || '').toLowerCase().includes(lowerSearch);
          
          // 2. Free Tags Search
          const tagMatch = Array.isArray(m.tags) && m.tags.some(t => (t || '').toLowerCase().includes(lowerSearch));
          
          // 3. Family Member Name Search (Resolve IDs)
          const memberMatch = m.taggedMemberIds?.some(id => {
              const member = treeMembers.find(tm => tm.id === id);
              return (member?.name || '').toLowerCase().includes(lowerSearch);
          });

          return titleMatch || tagMatch || memberMatch;
      };

      if (currentFolder) {
          if (!searchTerm) return media;
          return media.filter(filterFn);
      } else {
          // In root view
          if (!searchTerm) return []; // Don't show media in root unless searching
          return allMediaForPreviews.filter(filterFn);
      }
  };

  const getDisplayedFolders = () => {
      if (currentFolder) return []; // Don't show folders inside a folder
      if (!searchTerm) return folders;
      return folders.filter(f => (f.name || '').toLowerCase().includes(searchTerm.toLowerCase()));
  };

  const displayedMedia = getDisplayedMedia();
  const displayedFolders = getDisplayedFolders();

  const startSlideshow = () => {
      const photosOnly = displayedMedia.filter(m => m.type === MediaType.PHOTO);

      if (photosOnly.length === 0) {
          alert("No hay fotos visibles para la presentación.");
          return;
      }
      setSlideshowImages(photosOnly);
      setCurrentSlideIndex(0);
      setIsSlideshowFinished(false);
      setIsSlideshowMode(true);
  };

  return (
    <div className="p-6 space-y-6">
       {/* Header */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
           <div className="flex flex-col">
               <h2 className="text-4xl font-serif font-bold text-zinc-900 flex items-center">
                   {currentFolder ? (
                       <button onClick={() => { setCurrentFolder(null); setSearchTerm(''); }} className="mr-4 p-2 hover:bg-zinc-100 rounded-full transition-colors">
                           <ArrowLeft className="w-8 h-8"/>
                       </button>
                   ) : <ImageIcon className="w-8 h-8 mr-4 text-rose-500"/>}
                   {currentFolder ? currentFolder.name : 'Álbum Familiar'}
               </h2>
               <p className="text-zinc-500 mt-1 ml-1 text-sm">
                   {currentFolder 
                        ? `${displayedMedia.length} archivos` 
                        : (searchTerm ? `Resultados: ${displayedMedia.length} archivos` : 'Colección de recuerdos')}
               </p>
           </div>

           <div className="flex gap-3 flex-wrap items-center w-full md:w-auto">
               {/* Search Bar */}
               <div className="relative flex-1 md:w-64">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400"/>
                   <input 
                     type="text" 
                     placeholder={currentFolder ? "Buscar en esta carpeta..." : "Buscar etiquetas, personas..."}
                     value={searchTerm}
                     onChange={e => setSearchTerm(e.target.value)}
                     className="w-full pl-10 pr-4 py-3 bg-white border border-zinc-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 shadow-sm"
                   />
               </div>

               <button 
                  onClick={startSlideshow} 
                  disabled={displayedMedia.filter(m => m.type === MediaType.PHOTO).length === 0}
                  className="px-6 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-full hover:bg-zinc-50 flex items-center shadow-sm disabled:opacity-50"
               >
                   <PlayCircle className="w-5 h-5 mr-2 text-rose-500"/> Presentación
               </button>

               {!currentFolder && !searchTerm && (
                   <button onClick={() => setCreateFolderOpen(true)} className="px-6 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-full hover:bg-zinc-50 flex items-center shadow-sm">
                       <FolderPlus className="w-5 h-5 mr-2"/> Nueva Carpeta
                   </button>
               )}
               
               {/* Upload Button or Progress Bar */}
               {uploadProgress > 0 ? (
                   <div className="px-6 py-3 bg-zinc-100 text-zinc-500 font-bold rounded-full flex items-center shadow-inner cursor-wait min-w-[140px]">
                       <div className="flex flex-col w-full">
                           <span className="text-[10px] uppercase tracking-wider mb-1 flex justify-between">
                               <span>Subiendo...</span>
                               <span>{uploadProgress}%</span>
                           </span>
                           <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                               <div className="h-full bg-rose-500 transition-all duration-300" style={{width: `${uploadProgress}%`}}></div>
                           </div>
                       </div>
                   </div>
               ) : (
                   <label className={`px-6 py-3 bg-zinc-900 text-white font-bold rounded-full hover:bg-black flex items-center shadow-lg cursor-pointer ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                       {isLoading ? <RefreshCw className="w-5 h-5 mr-2 animate-spin"/> : <Upload className="w-5 h-5 mr-2"/>} 
                       Subir
                       <input type="file" multiple className="hidden" accept="image/*,video/*,application/pdf,audio/*" onChange={handleFileUpload} disabled={isLoading}/>
                   </label>
               )}
           </div>
       </div>

       {/* Folders View (Only if root and no filtered media search overwrites it, or if filtering folders) */}
       {!currentFolder && displayedFolders.length > 0 && (
           <div className="mb-8">
               {searchTerm && <h4 className="font-bold text-zinc-400 mb-4 uppercase tracking-widest text-xs">Carpetas Encontradas</h4>}
               <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                   {displayedFolders.map(folder => {
                       const preview = getFolderPreview(folder.id);
                       return (
                           <div key={folder.id} className="group cursor-pointer" onClick={() => { setCurrentFolder(folder); setSearchTerm(''); }}>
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
               </div>
           </div>
       )}

       {/* Media Grid View */}
       {(currentFolder || searchTerm) && (
           <div>
               {searchTerm && !currentFolder && <h4 className="font-bold text-zinc-400 mb-4 uppercase tracking-widest text-xs">Archivos Encontrados</h4>}
               <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                   {displayedMedia.map((item, idx) => (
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
                           {item.type === MediaType.AUDIO && (
                               <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-50 p-4 text-center">
                                   <Music className="w-10 h-10 text-zinc-400 mb-2"/>
                                   <span className="text-xs font-bold text-zinc-600 line-clamp-2">{item.title}</span>
                               </div>
                           )}

                           <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-2">
                               <button onClick={(e) => { e.stopPropagation(); handleDeleteMedia(item.id); }} className="p-2 bg-white/20 hover:bg-red-500 hover:text-white text-white rounded-full backdrop-blur-sm transition-colors">
                                   <Trash2 className="w-4 h-4"/>
                               </button>
                           </div>
                           {/* Show title on hover for media */}
                           <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                               <p className="text-white text-[10px] truncate">{item.title}</p>
                           </div>
                       </div>
                   ))}
                   {displayedMedia.length === 0 && (
                       <div className="col-span-full py-20 text-center text-zinc-400 italic">
                           {searchTerm ? 'No se encontraron archivos.' : 'Carpeta vacía. Sube algunas fotos.'}
                       </div>
                   )}
               </div>
           </div>
       )}
       
       {/* Empty State Root */}
       {!currentFolder && !searchTerm && displayedFolders.length === 0 && (
           <div className="col-span-full py-20 text-center text-zinc-400 italic border-2 border-dashed border-zinc-200 rounded-[2.5rem]">
               No hay carpetas. ¡Crea una para empezar!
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

       {/* Lightbox with Z-Index Fix and Editing */}
       {lightboxIndex !== null && displayedMedia.length > 0 && (
           <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4">
               
               <button 
                   onClick={() => setLightboxIndex(null)} 
                   className="absolute top-4 right-4 p-4 text-white/50 hover:text-white z-[110]"
               >
                   <X size={32}/>
               </button>
               
               <div className="w-full h-full flex items-center justify-center relative" onClick={e => e.stopPropagation()}>
                   {displayedMedia[lightboxIndex].type === MediaType.PHOTO && (
                       <img src={displayedMedia[lightboxIndex].url} className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"/>
                   )}
                   {displayedMedia[lightboxIndex].type === MediaType.VIDEO && (
                       <video src={displayedMedia[lightboxIndex].url} controls autoPlay className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"/>
                   )}
                   {displayedMedia[lightboxIndex].type === MediaType.DOCUMENT && (
                        <div className="bg-white p-8 rounded-[2rem] text-center max-w-md w-full relative">
                            <FileText className="w-20 h-20 text-rose-400 mx-auto mb-4"/>
                            <h3 className="text-xl font-bold text-zinc-900 mb-2 truncate px-4">{displayedMedia[lightboxIndex].title}</h3>
                            <p className="text-zinc-400 mb-6 text-xs">Previsualización de documento no disponible.</p>
                            <a 
                                href={displayedMedia[lightboxIndex].url} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="inline-flex items-center px-6 py-3 bg-zinc-900 text-white rounded-full text-sm font-bold hover:bg-black transition-colors"
                            >
                                <Download className="w-4 h-4 mr-2"/> Abrir Documento
                            </a>
                        </div>
                   )}
                   {displayedMedia[lightboxIndex].type === MediaType.AUDIO && (
                        <div className="bg-white p-8 rounded-[2rem] text-center max-w-md w-full relative">
                            <Music className="w-20 h-20 text-rose-400 mx-auto mb-4"/>
                            <h3 className="text-xl font-bold text-zinc-900 mb-2 truncate px-4">{displayedMedia[lightboxIndex].title}</h3>
                            <audio src={displayedMedia[lightboxIndex].url} controls className="w-full mt-4"/>
                        </div>
                   )}
                   
                   {!isEditingMedia && (
                       <>
                           <button 
                             onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + displayedMedia.length) % displayedMedia.length); }}
                             className="absolute left-4 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all"
                           >
                               <ChevronLeft size={48}/>
                           </button>
                           <button 
                             onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % displayedMedia.length); }}
                             className="absolute right-4 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all"
                           >
                               <ChevronRight size={48}/>
                           </button>
                       </>
                   )}
               </div>
               
               {/* Footer / Edit Controls */}
               <div className="absolute bottom-6 left-0 right-0 text-center text-white px-4" onClick={e => e.stopPropagation()}>
                   {isEditingMedia ? (
                       <div className="max-w-md mx-auto bg-black/80 p-6 rounded-2xl backdrop-blur-md border border-white/20">
                           <input 
                               value={editTitle}
                               onChange={(e) => setEditTitle(e.target.value)}
                               className="w-full bg-transparent border-b border-white/30 text-white font-bold text-center mb-4 focus:outline-none focus:border-white p-2"
                               placeholder="Título del archivo"
                           />
                           
                           <textarea
                               value={editDescription}
                               onChange={(e) => setEditDescription(e.target.value)}
                               className="w-full bg-white/10 rounded-lg text-white text-sm mb-4 focus:outline-none p-3 resize-none border border-white/10"
                               placeholder="Descripción libre..."
                               rows={3}
                           />

                           {/* TAGGING: Family Members */}
                           <div className="mb-4 text-left">
                                <label className="text-xs text-white/50 uppercase font-bold mb-2 block flex items-center">
                                    <Users className="w-3 h-3 mr-1"/> Personas
                                </label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {editTaggedIds.map(id => {
                                        const m = treeMembers.find(member => member.id === id);
                                        return m ? (
                                            <span key={id} className="inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold bg-rose-500/80 text-white">
                                                {m.name}
                                                <button onClick={() => handleRemoveMemberTag(id)} className="ml-1 hover:text-rose-200"><X size={10}/></button>
                                            </span>
                                        ) : null;
                                    })}
                                </div>
                                <select 
                                    className="w-full p-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:outline-none focus:border-rose-500"
                                    onChange={(e) => {
                                        handleAddMemberTag(e.target.value);
                                        e.target.value = "";
                                    }}
                                >
                                    <option value="" className="text-black">Añadir familiar...</option>
                                    {treeMembers
                                        .filter(m => !editTaggedIds.includes(m.id))
                                        .sort((a,b) => a.name.localeCompare(b.name))
                                        .map(m => (
                                            <option key={m.id} value={m.id} className="text-black">{m.name}</option>
                                        ))
                                    }
                                </select>
                           </div>

                           {/* TAGGING: Free Text */}
                           <div className="mb-4 text-left">
                                <label className="text-xs text-white/50 uppercase font-bold mb-2 block flex items-center">
                                    <Tag className="w-3 h-3 mr-1"/> Etiquetas / Temas
                                </label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {editFreeTags.map((tag, idx) => (
                                        <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold bg-blue-500/80 text-white">
                                            {tag}
                                            <button onClick={() => handleRemoveFreeTag(tag)} className="ml-1 hover:text-blue-200"><X size={10}/></button>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input 
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddFreeTag()}
                                        className="w-full p-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 placeholder-white/30"
                                        placeholder="Escribe y pulsa Enter..."
                                    />
                                    <button onClick={handleAddFreeTag} className="bg-white/10 p-2 rounded-lg hover:bg-white/20 text-white"><Plus size={16}/></button>
                                </div>
                           </div>

                           <div className="flex gap-2 justify-center">
                               <button onClick={() => setIsEditingMedia(false)} className="px-4 py-2 rounded-full text-xs font-bold text-white/70 hover:bg-white/10">Cancelar</button>
                               <button onClick={handleSaveMediaChanges} className="px-6 py-2 bg-rose-600 rounded-full text-xs font-bold hover:bg-rose-500 flex items-center">
                                   <Check size={14} className="mr-1"/> Guardar
                               </button>
                           </div>
                       </div>
                   ) : (
                       <div className="relative group max-w-xl mx-auto">
                           <div className="flex items-center justify-center gap-2">
                               <h3 className="text-xl font-bold font-serif">{displayedMedia[lightboxIndex].title}</h3>
                               <button 
                                   onClick={() => setIsEditingMedia(true)}
                                   className="text-white/30 hover:text-white transition-colors"
                               >
                                   <Edit2 size={16}/>
                               </button>
                           </div>
                           
                           {displayedMedia[lightboxIndex].description && (
                               <p className="text-sm text-white/80 italic mt-2">{displayedMedia[lightboxIndex].description}</p>
                           )}

                           <div className="flex justify-center flex-wrap gap-2 mt-3">
                               {/* Display Family Tags */}
                               {displayedMedia[lightboxIndex].taggedMemberIds?.map((id, i) => {
                                   const m = treeMembers.find(tm => tm.id === id);
                                   return m ? (
                                     <span key={`member-${i}`} className="px-2 py-0.5 bg-rose-500/40 border border-rose-500/50 rounded-md text-[10px] font-bold">{m.name}</span>
                                   ) : null;
                               })}
                               {/* Display Free Tags */}
                               {displayedMedia[lightboxIndex].tags?.map((tag, i) => (
                                   <span key={`tag-${i}`} className="px-2 py-0.5 bg-blue-500/40 border border-blue-500/50 rounded-md text-[10px] font-bold">{tag}</span>
                               ))}
                           </div>
                           
                           <p className="text-sm opacity-60 uppercase tracking-widest mt-2">{lightboxIndex + 1} / {displayedMedia.length}</p>
                           
                           <div className="flex items-center justify-center gap-4 mt-4 flex-wrap">
                               <a 
                                 href={displayedMedia[lightboxIndex].url} 
                                 download 
                                 className="inline-flex items-center text-xs font-bold opacity-70 hover:opacity-100 transition-opacity"
                               >
                                   <Download className="w-4 h-4 mr-1"/> Descargar Original
                               </a>
                               <ShareButton
                                   variant="pill"
                                   dark
                                   title={displayedMedia[lightboxIndex].title}
                                   text={displayedMedia[lightboxIndex].description || displayedMedia[lightboxIndex].title}
                                   url={displayedMedia[lightboxIndex].url}
                                   downloadUrl={displayedMedia[lightboxIndex].url}
                                   downloadFilename={displayedMedia[lightboxIndex].title}
                                   label="Compartir"
                               />
                           </div>
                       </div>
                   )}
               </div>
           </div>
       )}

       {/* Slideshow Overlay */}
       {isSlideshowMode && (
           <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-center animate-[fadeIn_0.5s_ease-out]">
               <button 
                   onClick={() => setIsSlideshowMode(false)} 
                   className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[110]"
               >
                   <X size={24}/>
               </button>

               {!isSlideshowFinished ? (
                   <div className="w-full h-full flex flex-col items-center justify-center relative">
                       <div className="absolute inset-0 p-4 flex items-center justify-center">
                           <img 
                               key={currentSlideIndex}
                               src={slideshowImages[currentSlideIndex].url} 
                               className="max-w-full max-h-[85vh] object-contain animate-[zoomIn_4s_ease-out]" 
                               alt="Slideshow"
                           />
                       </div>
                       <div className="absolute bottom-10 left-0 right-0 text-center z-10 p-4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                           <p className="text-xl font-bold font-serif">{slideshowImages[currentSlideIndex].title}</p>
                           <p className="text-xs font-bold text-white/70 uppercase tracking-widest mt-1">
                               {currentSlideIndex + 1} / {slideshowImages.length}
                           </p>
                       </div>
                       
                       {/* Navigation Controls for Slideshow */}
                       <button 
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setCurrentSlideIndex(prev => (prev - 1 + slideshowImages.length) % slideshowImages.length); 
                            }} 
                            className="absolute left-4 p-4 text-white/50 hover:text-white bg-black/20 rounded-full hover:bg-black/50 transition-all z-20"
                       >
                           <ChevronLeft size={32}/>
                       </button>
                       <button 
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setCurrentSlideIndex(prev => (prev + 1) % slideshowImages.length); 
                            }} 
                            className="absolute right-4 p-4 text-white/50 hover:text-white bg-black/20 rounded-full hover:bg-black/50 transition-all z-20"
                       >
                           <ChevronRight size={32}/>
                       </button>

                   </div>
               ) : (
                   <div className="text-center p-8 animate-[fadeIn_0.5s_ease-out]">
                       <h3 className="text-4xl font-serif font-bold mb-4">Fin de la presentación</h3>
                       <div className="flex gap-4 justify-center flex-wrap">
                           <button 
                               onClick={() => { setCurrentSlideIndex(0); setIsSlideshowFinished(false); }}
                               className="px-8 py-3 bg-white text-black rounded-full font-bold flex items-center hover:bg-gray-200 transition-colors"
                           >
                               <RefreshCw className="w-4 h-4 mr-2"/> Ver de nuevo
                           </button>
                           <button 
                               onClick={() => setIsSlideshowMode(false)}
                               className="px-8 py-3 border border-white/30 text-white rounded-full font-bold hover:bg-white/10 transition-colors"
                           >
                               Cerrar
                           </button>
                       </div>
                   </div>
               )}
           </div>
       )}
    </div>
  );
};
