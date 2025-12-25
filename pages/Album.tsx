import React, { useState, useEffect } from 'react';
import { User, UserRole, MediaItem, MediaFolder, MediaType, TreeMember, FolderCategory } from '../types';
import { mockService } from '../services/mockService';
import { Folder, Image as ImageIcon, Video, FileText, Music, Plus, ArrowLeft, Trash2, X, Tag, Upload, CheckCircle, Filter, Calendar, Type, LayoutGrid, Edit2, Save, Search, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { RichText } from '../components/RichText';

interface AlbumProps {
  user: User;
}

type SortOption = 'NAME' | 'DATE' | 'CATEGORY';

export const Album: React.FC<AlbumProps> = ({ user }) => {
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [viewingItem, setViewingItem] = useState<MediaItem | null>(null);
  
  // Sorting & Search State
  const [sortBy, setSortBy] = useState<SortOption>('DATE');
  const [searchTerm, setSearchTerm] = useState('');

  // Upload/Create State
  const [isUploading, setIsUploading] = useState(false);
  const [newMediaType, setNewMediaType] = useState<MediaType>(MediaType.PHOTO);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaDesc, setNewMediaDesc] = useState('');
  const [taggedMembers, setTaggedMembers] = useState<string[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);

  // Folder Creation & Editing State
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [editingFolder, setEditingFolder] = useState<MediaFolder | null>(null);
  
  // Folder Form Data
  const [folderFormName, setFolderFormName] = useState('');
  const [folderFormDesc, setFolderFormDesc] = useState('');
  const [folderFormCategory, setFolderFormCategory] = useState<string>(FolderCategory.GENERAL);
  const [folderFormTags, setFolderFormTags] = useState('');
  const [folderFormMembers, setFolderFormMembers] = useState<string[]>([]);
  
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  // Edit Media State
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => {
    refreshData();
    setSearchTerm(''); // Clear search when changing folders
  }, [currentFolder]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!viewingItem) return;
      if (e.key === 'ArrowRight') handleNext(e);
      if (e.key === 'ArrowLeft') handlePrev(e);
      if (e.key === 'Escape') setViewingItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingItem, media]); // Re-bind if media changes or viewing item changes

  const refreshData = () => {
    setFolders(mockService.getFolders());
    setMedia(mockService.getMedia(currentFolder || undefined));
    setTreeMembers(mockService.getTreeMembers());
  };

  // --- Logic Helpers ---

  const canManage = (uploaderId?: string) => {
      return isAdmin || (uploaderId === user.id);
  };

  const getSortedAndFilteredFolders = () => {
      let filtered = folders.filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase()) || f.category.toLowerCase().includes(searchTerm.toLowerCase()));
      
      return filtered.sort((a, b) => {
          if (sortBy === 'NAME') return a.name.localeCompare(b.name);
          if (sortBy === 'DATE') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (sortBy === 'CATEGORY') return a.category.localeCompare(b.category);
          return 0;
      });
  };

  const getFilteredMedia = () => {
      return media.filter(m => 
          m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
          m.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.taggedMemberIds?.some(tid => {
              const member = treeMembers.find(tm => tm.id === tid);
              return member?.name.toLowerCase().includes(searchTerm.toLowerCase());
          })
      );
  };

  // --- Lightbox Navigation ---
  const handleNext = (e: any) => {
    e.stopPropagation();
    if (!viewingItem) return;
    const items = getFilteredMedia();
    const currentIndex = items.findIndex(m => m.id === viewingItem.id);
    const nextIndex = (currentIndex + 1) % items.length;
    setViewingItem(items[nextIndex]);
  };

  const handlePrev = (e: any) => {
    e.stopPropagation();
    if (!viewingItem) return;
    const items = getFilteredMedia();
    const currentIndex = items.findIndex(m => m.id === viewingItem.id);
    const prevIndex = (currentIndex - 1 + items.length) % items.length;
    setViewingItem(items[prevIndex]);
  };

  // --- Handlers ---

  const openCreateFolderModal = () => {
      setFolderFormName('');
      setFolderFormDesc('');
      setFolderFormCategory(FolderCategory.GENERAL);
      setFolderFormTags('');
      setFolderFormMembers([]);
      setIsCustomCategory(false);
      setIsCreatingFolder(true);
  };

  const openEditFolderModal = (folder: MediaFolder, e: React.MouseEvent) => {
      e.stopPropagation();
      setEditingFolder(folder);
      setFolderFormName(folder.name);
      setFolderFormDesc(folder.description || '');
      setFolderFormCategory(folder.category);
      setFolderFormTags(folder.tags?.join(', ') || '');
      setFolderFormMembers(folder.taggedMemberIds || []);
      setIsCustomCategory(!Object.values(FolderCategory).includes(folder.category as any));
  };

  const handleSaveFolder = () => {
    if(!folderFormName) return;
    
    const tagsArray = folderFormTags.split(',').map(t => t.trim()).filter(t => t);

    if (editingFolder) {
        // Update
        const updatedFolder: MediaFolder = {
            ...editingFolder,
            name: folderFormName,
            description: folderFormDesc,
            category: folderFormCategory,
            tags: tagsArray,
            taggedMemberIds: folderFormMembers
        };
        mockService.updateFolder(updatedFolder);
        setEditingFolder(null);
    } else {
        // Create
        mockService.addFolder({
            id: Date.now().toString(),
            name: folderFormName,
            description: folderFormDesc,
            category: folderFormCategory,
            tags: tagsArray,
            taggedMemberIds: folderFormMembers,
            uploaderId: user.id,
            createdAt: new Date().toISOString(),
            parentId: currentFolder || undefined
        });
        setIsCreatingFolder(false);
    }
    refreshData();
  };

  const handleDeleteFolder = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if(window.confirm("¿Eliminar carpeta y todo su contenido? Esta acción no se puede deshacer.")) {
          mockService.deleteFolder(id);
          refreshData();
      }
  };

  const handleUpload = () => {
    if(!newMediaUrl || !newMediaTitle) return;
    mockService.addMedia({
      id: Date.now().toString(),
      type: newMediaType,
      url: newMediaUrl,
      title: newMediaTitle,
      description: newMediaDesc,
      folderId: currentFolder || undefined,
      uploaderId: user.id,
      taggedMemberIds: taggedMembers,
      createdAt: new Date().toISOString()
    });
    refreshData();
    setIsUploading(false);
    resetUploadForm();
  };

  const handleSaveEditMedia = () => {
      if(!editingItem) return;
      mockService.updateMedia(editingItem);
      refreshData();
      setEditingItem(null);
      setViewingItem(null);
  };

  const resetUploadForm = () => {
    setNewMediaUrl('');
    setNewMediaTitle('');
    setNewMediaDesc('');
    setTaggedMembers([]);
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = await mockService.uploadFile(file);
      setNewMediaUrl(url);
      if(!newMediaTitle) setNewMediaTitle(file.name);
    }
  };

  const handleDeleteMedia = (id: string, e?: React.MouseEvent) => {
    if(e) e.stopPropagation();
    if(window.confirm("¿Borrar este archivo permanentemente?")) {
      mockService.deleteMedia(id);
      setViewingItem(null); 
      setEditingItem(null);
      refreshData();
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
      const allMedia = mockService.getAllMedia();
      return allMedia.filter(m => m.folderId === folderId && m.type === MediaType.PHOTO).slice(0, 4);
  };

  const getCurrentFolderDetails = () => folders.find(f => f.id === currentFolder);

  return (
    <div className="space-y-8 p-6">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center space-x-4">
           {currentFolder && (
             <button onClick={() => setCurrentFolder(null)} className="p-3 rounded-full hover:bg-stone-100 text-stone-500 bg-white shadow-sm border border-stone-100">
               <ArrowLeft />
             </button>
           )}
           <div>
               <h2 className="text-3xl font-serif font-bold text-stone-800">
                {currentFolder ? getCurrentFolderDetails()?.name : 'Álbum Familiar'}
               </h2>
               {currentFolder && (
                   <div className="flex flex-col mt-1">
                        <div className="flex gap-2 mb-1">
                            <span className="text-xs text-stone-400 font-bold uppercase tracking-widest bg-stone-100 px-2 py-1 rounded-md">
                                {getCurrentFolderDetails()?.category}
                            </span>
                            {/* Folder Tags */}
                            {getCurrentFolderDetails()?.tags?.map(t => (
                                <span key={t} className="text-xs bg-white border border-stone-200 text-stone-500 px-2 py-1 rounded-md font-bold">#{t}</span>
                            ))}
                        </div>
                        {getCurrentFolderDetails()?.description && (
                            <RichText className="text-sm text-stone-500 italic whitespace-pre-wrap" text={getCurrentFolderDetails()!.description!} />
                        )}
                   </div>
               )}
           </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
            {/* Search Bar */}
            <div className="relative flex-1 xl:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input 
                    type="text" 
                    placeholder={currentFolder ? "Buscar en carpeta..." : "Buscar carpetas..."}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
            </div>

            {/* Sorting */}
            {!currentFolder && (
                <div className="flex bg-white rounded-full border border-stone-200 p-1 shadow-sm">
                    <button onClick={() => setSortBy('DATE')} className={`p-2 rounded-full transition-all ${sortBy === 'DATE' ? 'bg-stone-100 text-stone-800' : 'text-stone-400 hover:text-stone-600'}`} title="Por Fecha"><Calendar className="w-4 h-4"/></button>
                    <button onClick={() => setSortBy('NAME')} className={`p-2 rounded-full transition-all ${sortBy === 'NAME' ? 'bg-stone-100 text-stone-800' : 'text-stone-400 hover:text-stone-600'}`} title="Alfabético"><Type className="w-4 h-4"/></button>
                    <button onClick={() => setSortBy('CATEGORY')} className={`p-2 rounded-full transition-all ${sortBy === 'CATEGORY' ? 'bg-stone-100 text-stone-800' : 'text-stone-400 hover:text-stone-600'}`} title="Por Categoría"><LayoutGrid className="w-4 h-4"/></button>
                </div>
            )}
            
            {/* Actions */}
            {(isAdmin || user.role === UserRole.FAMILIA) && (
                <>
                {!currentFolder && (
                     <button onClick={openCreateFolderModal} className="flex items-center px-5 py-3 bg-white border border-stone-200 rounded-full text-stone-600 hover:bg-stone-50 shadow-sm font-bold text-sm">
                        <Plus className="w-4 h-4 mr-2"/> Carpeta
                     </button>
                )}
                <button onClick={() => setIsUploading(true)} className="flex items-center px-6 py-3 bg-stone-800 text-white rounded-full hover:bg-stone-900 shadow-md font-bold text-sm">
                    <Upload className="w-4 h-4 mr-2"/> Subir
                </button>
                </>
            )}
        </div>
      </div>

      {/* Folders Grid (Root only) */}
      {!currentFolder && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {getSortedAndFilteredFolders().map(folder => {
            const previews = getFolderPreviews(folder.id);
            return (
                <div key={folder.id} className="group relative">
                    <button 
                    onClick={() => setCurrentFolder(folder.id)}
                    className="flex flex-col items-center w-full"
                    >
                    <div className="relative w-full aspect-square bg-white rounded-[2rem] border border-stone-200 shadow-sm hover:shadow-xl hover:border-rose-200 transition-all overflow-hidden p-2">
                        {previews.length > 0 ? (
                            <div className="grid grid-cols-2 gap-1 w-full h-full rounded-2xl overflow-hidden">
                                {previews.map((p) => (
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
                        {/* Tab Effect */}
                        <div className="absolute top-0 right-0 w-8 h-8 bg-stone-100 rounded-bl-2xl -z-10"></div>
                    </div>
                    
                    <span className="font-bold text-stone-600 group-hover:text-rose-900 mt-3 text-center">{folder.name}</span>
                    <div className="flex flex-wrap justify-center gap-1 mt-1">
                        <span className="text-[10px] text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">{folder.category}</span>
                    </div>
                    </button>

                    {/* Folder Admin Controls */}
                    {canManage(folder.uploaderId) && (
                        <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            <button 
                                onClick={(e) => openEditFolderModal(folder, e)} 
                                className="p-2 bg-white rounded-full shadow-md text-stone-400 hover:text-stone-800"
                                title="Editar Carpeta"
                            >
                                <Edit2 className="w-4 h-4"/>
                            </button>
                            <button 
                                onClick={(e) => handleDeleteFolder(folder.id, e)} 
                                className="p-2 bg-white rounded-full shadow-md text-stone-400 hover:text-red-500"
                                title="Eliminar Carpeta"
                            >
                                <Trash2 className="w-4 h-4"/>
                            </button>
                        </div>
                    )}
                </div>
            );
          })}
        </div>
      )}

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {getFilteredMedia().map(item => (
          <div key={item.id} onClick={() => setViewingItem(item)} className="group bg-white rounded-[2rem] overflow-hidden cursor-pointer shadow-sm border border-stone-100 hover:shadow-xl transition-all flex flex-col h-full relative">
             {/* Preview Container */}
             <div className="relative w-full aspect-square bg-stone-50 overflow-hidden">
                {item.type === MediaType.PHOTO ? (
                  <img src={item.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={item.title}/>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {getIcon(item.type)}
                  </div>
                )}
             </div>
             
             {/* Details Footer */}
             <div className="p-5 flex flex-col flex-1">
               <div className="flex justify-between items-start mb-2">
                   <h3 className="text-stone-800 font-bold font-serif truncate w-full pr-2" title={item.title}>{item.title}</h3>
               </div>
               
               {item.description && (
                   <div className="text-stone-500 text-xs line-clamp-2 font-serif italic mb-3 flex-1">
                       <RichText text={item.description} />
                   </div>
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

            {/* Item Permissions Overlay (Hover) */}
            {canManage(item.uploaderId) && (
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteMedia(item.id); }} 
                        className="p-2 bg-white/90 backdrop-blur rounded-full text-stone-500 hover:text-red-500 hover:bg-red-50 shadow-sm"
                    >
                        <Trash2 className="w-4 h-4"/>
                    </button>
                </div>
            )}
          </div>
        ))}
        {media.length === 0 && currentFolder && (
            <div className="col-span-full py-12 text-center text-stone-400 italic">Esta carpeta está vacía. ¡Sube algunos recuerdos!</div>
        )}
      </div>

      {/* Lightbox / View Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-stone-900/95 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setViewingItem(null)}>
          
          {/* Previous Button */}
          <button 
            onClick={handlePrev} 
            className="absolute left-4 lg:left-10 text-white/50 hover:text-white p-4 transition-colors z-[60]"
          >
            <ChevronLeft size={48}/>
          </button>

          {/* Next Button */}
          <button 
            onClick={handleNext} 
            className="absolute right-4 lg:right-10 text-white/50 hover:text-white p-4 transition-colors z-[60]"
          >
            <ChevronRight size={48}/>
          </button>

          <div className="max-w-6xl w-full bg-transparent rounded-3xl overflow-hidden flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <div className="w-full flex justify-end mb-4 gap-4">
               {/* Controls in Lightbox */}
               {canManage(viewingItem.uploaderId) && (
                   <>
                   <button onClick={() => setEditingItem(viewingItem)} className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-white font-bold text-sm transition-colors">
                       <Edit2 className="w-4 h-4 mr-2"/> Editar
                   </button>
                   <button onClick={() => handleDeleteMedia(viewingItem.id)} className="flex items-center px-4 py-2 bg-red-500/20 hover:bg-red-500/40 rounded-full text-red-200 font-bold text-sm transition-colors">
                       <Trash2 className="w-4 h-4 mr-2"/> Borrar
                   </button>
                   </>
               )}
               <button onClick={() => setViewingItem(null)} className="p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"><X/></button>
            </div>
            
            {/* Media Content */}
            <div className="max-h-[60vh] w-full flex justify-center mb-6 relative">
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

            {/* Info Box */}
            <div className="bg-white/10 backdrop-blur-md p-8 rounded-[2rem] w-full max-w-3xl border border-white/10 text-center">
               <h3 className="font-serif font-bold text-3xl text-white mb-4">{viewingItem.title}</h3>
               
               {viewingItem.description && (
                   <div className="bg-black/20 p-4 rounded-xl mb-6 inline-block w-full">
                       <p className="text-rose-100 font-serif italic text-lg leading-relaxed">
                           <RichText text={`"${viewingItem.description}"`} />
                       </p>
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

      {/* Edit Media Modal */}
      {editingItem && (
         <div className="fixed inset-0 z-[60] bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                 <h3 className="text-2xl font-serif font-bold text-stone-800 mb-6">Editar Detalles</h3>
                 <div className="space-y-4">
                     <div>
                        <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Título</label>
                        <input value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200"/>
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Descripción</label>
                        <textarea value={editingItem.description || ''} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 h-24 resize-none"/>
                     </div>
                     
                     {/* Tagging Section */}
                     <div>
                         <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Etiquetar Familiares</label>
                         <select 
                            onChange={(e) => {
                                const val = e.target.value;
                                const currentTags = editingItem.taggedMemberIds || [];
                                if (val && !currentTags.includes(val)) {
                                    setEditingItem({
                                        ...editingItem,
                                        taggedMemberIds: [...currentTags, val]
                                    });
                                }
                                e.target.value = "";
                            }} 
                            className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 text-sm"
                         >
                            <option value="">Seleccionar familiar...</option>
                            {treeMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                         </select>
                         <div className="flex flex-wrap gap-2 mt-4">
                            {(editingItem.taggedMemberIds || []).map(id => (
                                <span key={id} className="flex items-center text-xs bg-rose-50 text-rose-800 px-3 py-1 rounded-full border border-rose-100 font-bold">
                                    {treeMembers.find(m => m.id === id)?.name}
                                    <button 
                                        onClick={() => setEditingItem({
                                            ...editingItem,
                                            taggedMemberIds: (editingItem.taggedMemberIds || []).filter(tid => tid !== id)
                                        })} 
                                        className="ml-2 hover:text-red-500"
                                    >
                                        <X className="w-3 h-3"/>
                                    </button>
                                </span>
                            ))}
                         </div>
                     </div>

                     <div className="flex justify-end gap-3 mt-6">
                         <button onClick={() => setEditingItem(null)} className="px-6 py-3 text-stone-500 font-bold">Cancelar</button>
                         <button onClick={handleSaveEditMedia} className="px-8 py-3 bg-stone-800 text-white rounded-full font-bold flex items-center"><Save className="w-4 h-4 mr-2"/> Guardar</button>
                     </div>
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
                    {/* Cloud Readiness: This input accepts files. In a real environment, the onChange handler would initiate a multipart upload. */}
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

      {/* Create / Edit Folder Modal */}
      {(isCreatingFolder || editingFolder) && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="bg-white rounded-[2rem] p-10 max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh]">
             <h3 className="text-2xl font-serif font-bold text-stone-800 mb-6">{editingFolder ? 'Editar Carpeta' : 'Nueva Carpeta'}</h3>
             
             <div className="space-y-4">
                 <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre</label>
                    <input value={folderFormName} onChange={e => setFolderFormName(e.target.value)} placeholder="Ej. Verano 2024" className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200"/>
                 </div>

                 <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Descripción</label>
                    <textarea value={folderFormDesc} onChange={e => setFolderFormDesc(e.target.value)} placeholder="¿Qué contiene esta carpeta?" className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 h-24 resize-none"/>
                 </div>
                 
                 <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Categoría</label>
                    {!isCustomCategory ? (
                        <div className="space-y-2">
                             <select 
                                value={folderFormCategory} 
                                onChange={(e) => setFolderFormCategory(e.target.value)}
                                className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200"
                            >
                                {Object.values(FolderCategory).map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                            {isAdmin && (
                                <button onClick={() => { setIsCustomCategory(true); setFolderFormCategory(''); }} className="text-xs text-rose-500 font-bold underline">
                                    + Crear categoría personalizada
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <input 
                                value={folderFormCategory}
                                onChange={(e) => setFolderFormCategory(e.target.value)}
                                placeholder="Nombre de categoría..."
                                className="w-full p-4 bg-stone-50 rounded-2xl border border-rose-200 focus:ring-2 focus:ring-rose-200"
                                autoFocus
                            />
                             <button onClick={() => { setIsCustomCategory(false); setFolderFormCategory(FolderCategory.GENERAL); }} className="text-xs text-stone-500 font-bold underline">
                                Cancelar y usar lista
                            </button>
                        </div>
                    )}
                 </div>

                 <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Etiquetas (Texto)</label>
                    <input value={folderFormTags} onChange={e => setFolderFormTags(e.target.value)} placeholder="ej. playa, viaje, fiesta (separado por comas)" className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200"/>
                 </div>

                 <div>
                    <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Etiquetar Miembros del Árbol</label>
                    <select onChange={(e) => {
                       if(e.target.value && !folderFormMembers.includes(e.target.value)) setFolderFormMembers([...folderFormMembers, e.target.value])
                    }} className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 mb-2">
                       <option value="">Seleccionar familiar...</option>
                       {treeMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <div className="flex flex-wrap gap-2">
                       {folderFormMembers.map(id => (
                          <span key={id} className="flex items-center text-xs bg-rose-50 text-rose-800 px-3 py-1 rounded-full border border-rose-100 font-bold">
                             {treeMembers.find(m => m.id === id)?.name}
                             <button onClick={() => setFolderFormMembers(folderFormMembers.filter(tid => tid !== id))} className="ml-2 hover:text-red-500"><X className="w-3 h-3"/></button>
                          </span>
                       ))}
                    </div>
                 </div>
             </div>

             <div className="flex justify-end gap-2 mt-8">
               <button onClick={() => { setIsCreatingFolder(false); setEditingFolder(null); }} className="px-4 py-2 text-stone-500 font-bold">Cancelar</button>
               <button onClick={handleSaveFolder} className="px-8 py-3 bg-stone-800 text-white rounded-full font-bold">{editingFolder ? 'Guardar Cambios' : 'Crear'}</button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};