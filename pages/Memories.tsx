
import React, { useState, useEffect, useRef } from 'react';
import { User, Post, TreeMember, MediaType, MediaItem, MediaFolder, FolderCategory, Comment } from '../types';
import { mockService } from '../services/mockService';
import { RichText } from '../components/RichText';
import { Heart, MessageSquare, Plus, Trash2, Tag, Sparkles, Loader2, Edit2, Upload, FileText, Video, Image as ImageIcon, X, Users, UserPlus, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { GoogleGenAI, Type } from '@google/genai';

interface MemoriesProps {
  user: User;
}

export const Memories: React.FC<MemoriesProps> = ({ user }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Create/Edit State
  const [isCreating, setIsCreating] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  
  // Form Fields
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  
  // Media State
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [currentMediaUrl, setCurrentMediaUrl] = useState('');
  const [currentMediaType, setCurrentMediaType] = useState<MediaType>(MediaType.PHOTO);
  const [mediaDescription, setMediaDescription] = useState('');
  const [mediaTaggedIds, setMediaTaggedIds] = useState<string[]>([]);
  
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Interactions State
  const [expandedCommentPostId, setExpandedCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  
  // Content Expansion State
  const [expandedContentIds, setExpandedContentIds] = useState<string[]>([]);

  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => { 
      refreshData();
  }, []);

  const refreshData = async () => {
      try {
          const p = await mockService.getPosts(user.role);
          // Sort posts by date descending
          const sortedPosts = (p || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          const m = await mockService.getTreeMembers();
          setPosts(sortedPosts);
          setTreeMembers(m || []);
      } catch (err) {
          console.error("Error loading Memories data:", err);
          setPosts([]);
      }
  };

  const resetForm = () => {
      setNewTitle('');
      setNewContent('');
      setNewTags('');
      setMediaFile(null);
      setCurrentMediaUrl('');
      setCurrentMediaType(MediaType.PHOTO);
      setMediaDescription('');
      setMediaTaggedIds([]);
      setEditingPostId(null);
      setIsCreating(false);
  };

  const handleEnhance = async () => {
      if (!newContent) return;
      setIsEnhancing(true);
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Mejora el siguiente texto para una memoria familiar. 
              Corige ortografía, mejora la gramática y dale un tono cálido y familiar, manteniendo la naturalidad de la anécdota. Evita que suene demasiado literario o artificial.
              
              Título original: ${newTitle}
              Texto original: ${newContent}`,
              config: { 
                  responseMimeType: "application/json",
                  responseSchema: {
                      type: Type.OBJECT,
                      properties: {
                          title: { type: Type.STRING },
                          content: { type: Type.STRING }
                      }
                  }
              }
          });
          
          const result = JSON.parse(response.text || '{}');
          if (result.title) setNewTitle(result.title);
          if (result.content) setNewContent(result.content);
      } catch (e) {
          console.error("AI Enhance failed", e);
          alert("No se pudo conectar con la IA para mejorar el texto.");
      } finally {
          setIsEnhancing(false);
      }
  };

  const handleCreateOrUpdate = async () => {
      if(!newTitle || !newContent) return;
      setIsUploading(true);
      
      try {
          let finalMediaUrl = currentMediaUrl;
          let finalMediaType = currentMediaType;

          if (mediaFile) {
              finalMediaUrl = await mockService.uploadFile(mediaFile);
              if (mediaFile.type.startsWith('video')) finalMediaType = MediaType.VIDEO;
              else if (mediaFile.type.includes('pdf')) finalMediaType = MediaType.DOCUMENT;
              else finalMediaType = MediaType.PHOTO;

              // --- SAVE TO ALBUM "MEMORIAS" FOLDER ---
              try {
                  const folders = await mockService.getFolders();
                  let memoryFolder = folders.find(f => f.name === "Memorias");

                  if (!memoryFolder) {
                      memoryFolder = {
                          id: Date.now().toString(),
                          name: "Memorias",
                          category: FolderCategory.HISTORIA,
                          description: "Archivos multimedia adjuntos a las historias de la sección Memorias.",
                          createdAt: new Date().toISOString(),
                          uploaderId: 'SYSTEM'
                      };
                      await mockService.addFolder(memoryFolder);
                  }

                  const newMediaItem: MediaItem = {
                      id: Date.now().toString() + Math.random(),
                      type: finalMediaType,
                      url: finalMediaUrl,
                      title: newTitle || mediaFile.name,
                      description: mediaDescription || `Adjunto a la memoria: "${newTitle || 'Sin título'}"`,
                      folderId: memoryFolder.id,
                      uploaderId: user.id,
                      taggedMemberIds: mediaTaggedIds,
                      tags: mediaTaggedIds.map(id => treeMembers.find(m => m.id === id)?.name || '').filter(Boolean),
                      createdAt: new Date().toISOString()
                  };

                  await mockService.addMedia(newMediaItem);
              } catch (albumErr) {
                  console.error("Error saving backup copy to Album/Memorias:", albumErr);
                  // We continue execution even if album backup fails
              }
          } 
          // If we are editing and have a media URL but no new file, we try to update the existing media metadata
          else if (editingPostId && currentMediaUrl) {
              const existingMedia = await mockService.getMediaByUrl(currentMediaUrl);
              if (existingMedia) {
                  await mockService.updateMedia({
                      ...existingMedia,
                      description: mediaDescription || existingMedia.description,
                      taggedMemberIds: mediaTaggedIds,
                      tags: mediaTaggedIds.map(id => treeMembers.find(m => m.id === id)?.name || '').filter(Boolean)
                  });
              }
          }

          const tagsArray = newTags.split(',').map(t => t.trim()).filter(t => t);

          if (editingPostId) {
              // Update existing
              const existingPost = posts.find(p => p.id === editingPostId);
              if (existingPost) {
                  await mockService.updatePost({
                      ...existingPost,
                      title: newTitle,
                      content: newContent,
                      tags: tagsArray,
                      mediaUrl: finalMediaUrl,
                      mediaType: finalMediaType
                  });
              }
          } else {
              // Create new
              await mockService.addPost({
                  id: Date.now().toString(),
                  userId: user.id,
                  authorName: user.name,
                  title: newTitle,
                  content: newContent,
                  tags: tagsArray,
                  date: new Date().toISOString(),
                  isPublic: true,
                  mediaType: finalMediaType,
                  mediaUrl: finalMediaUrl,
                  comments: [],
                  likes: []
              });
          }
          
          resetForm();
          refreshData();
      } catch (error) {
          console.error("Error saving post:", error);
          alert("Hubo un error al guardar la memoria.");
      } finally {
          setIsUploading(false);
      }
  };

  const handleEdit = async (post: Post) => {
      setEditingPostId(post.id);
      setNewTitle(post.title);
      setNewContent(post.content);
      setNewTags(post.tags ? post.tags.join(', ') : '');
      setCurrentMediaUrl(post.mediaUrl || '');
      setCurrentMediaType(post.mediaType || MediaType.PHOTO);
      
      // Load media metadata if available
      if (post.mediaUrl) {
          const media = await mockService.getMediaByUrl(post.mediaUrl);
          if (media) {
              setMediaDescription(media.description || '');
              setMediaTaggedIds(media.taggedMemberIds || []);
          }
      } else {
          setMediaDescription('');
          setMediaTaggedIds([]);
      }

      setIsCreating(true);
      
      // Scroll to top to show form
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleDelete = async (id: string) => {
      if(window.confirm('¿Borrar esta memoria?')) {
          await mockService.deletePost(id);
          refreshData();
      }
  };

  const handleLike = async (post: Post) => {
      // Optimistic update could be added here for UI speed, but simple refresh for now
      await mockService.toggleLikePost(post.id, user.id);
      refreshData();
  };

  const handleToggleComments = (postId: string) => {
      if (expandedCommentPostId === postId) {
          setExpandedCommentPostId(null);
      } else {
          setExpandedCommentPostId(postId);
          setCommentText('');
      }
  };

  const toggleContentExpansion = (postId: string) => {
      setExpandedContentIds(prev => 
          prev.includes(postId) 
              ? prev.filter(id => id !== postId) 
              : [...prev, postId]
      );
  };

  const handleSubmitComment = async (postId: string) => {
      if (!commentText.trim()) return;
      setIsSubmittingComment(true);
      try {
          const comment: Comment = {
              id: Date.now().toString(),
              userId: user.id,
              userName: user.name,
              content: commentText,
              createdAt: new Date().toISOString()
          };
          await mockService.addCommentToPost(postId, comment);
          setCommentText('');
          refreshData();
      } catch (error) {
          console.error("Failed to add comment", error);
      } finally {
          setIsSubmittingComment(false);
      }
  };

  const handleAddTag = (memberId: string) => {
      if (memberId && !mediaTaggedIds.includes(memberId)) {
          setMediaTaggedIds([...mediaTaggedIds, memberId]);
      }
  };

  const handleRemoveTag = (memberId: string) => {
      setMediaTaggedIds(mediaTaggedIds.filter(id => id !== memberId));
  };

  const filteredPosts = posts.filter(p => {
      const s = searchTerm.toLowerCase();
      const titleMatch = (p.title || '').toLowerCase().includes(s);
      const contentMatch = (p.content || '').toLowerCase().includes(s);
      const tagsMatch = Array.isArray(p.tags) && p.tags.some(t => (t || '').toLowerCase().includes(s));
      return titleMatch || contentMatch || tagsMatch;
  });

  return (
    <div className="p-6 space-y-8" ref={topRef}>
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-4xl font-serif font-bold text-zinc-900">Memorias</h2>
           <p className="text-zinc-500 mt-1">Historias y anécdotas de la familia.</p>
        </div>
        {!isCreating && (
            <button 
            onClick={() => setIsCreating(true)} 
            className="bg-zinc-900 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center transition-transform hover:scale-105"
            >
                <Plus className="w-5 h-5 mr-2"/> Escribir Memoria
            </button>
        )}
      </div>

      {isCreating && (
          <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-rose-100 animate-in fade-in slide-in-from-top-4 relative">
              <h3 className="font-bold text-xl mb-6">{editingPostId ? 'Editar Historia' : 'Nueva Historia'}</h3>
              
              <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Contenido</span>
                  <button 
                    onClick={handleEnhance}
                    disabled={isEnhancing || !newContent}
                    className="text-xs font-bold text-rose-500 flex items-center hover:text-rose-700 disabled:opacity-50"
                  >
                      {isEnhancing ? <Loader2 className="w-3 h-3 mr-1 animate-spin"/> : <Sparkles className="w-3 h-3 mr-1"/>}
                      Mejorar con AI
                  </button>
              </div>

              <input 
                  className="w-full mb-4 p-4 rounded-xl bg-zinc-50 border-none focus:ring-2 focus:ring-rose-200 font-serif text-lg font-bold placeholder-zinc-400"
                  placeholder="Título de la memoria"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
              />
              <textarea 
                  className="w-full mb-4 p-4 rounded-xl bg-zinc-50 border-none focus:ring-2 focus:ring-rose-200 h-40 resize-none placeholder-zinc-400"
                  placeholder="Escribe aquí tu historia..."
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
              />
              <input 
                  className="w-full mb-6 p-4 rounded-xl bg-zinc-50 border-none focus:ring-2 focus:ring-rose-200 text-sm placeholder-zinc-400"
                  placeholder="Etiquetas (separadas por coma)"
                  value={newTags}
                  onChange={e => setNewTags(e.target.value)}
              />

              {/* Media Upload Section */}
              <div className="mb-6 p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">Multimedia (Opcional)</span>
                  <div className="flex items-center gap-4 mb-4">
                      <label className="cursor-pointer flex items-center px-4 py-3 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-colors shadow-sm">
                          <Upload className="w-4 h-4 mr-2 text-zinc-500"/>
                          <span className="text-sm font-bold text-zinc-600">
                              {mediaFile ? mediaFile.name : (currentMediaUrl ? 'Cambiar Archivo' : 'Subir Foto/Video/Doc')}
                          </span>
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*,video/*,application/pdf" 
                            onChange={e => setMediaFile(e.target.files ? e.target.files[0] : null)}
                          />
                      </label>
                      {currentMediaUrl && !mediaFile && (
                          <span className="text-xs text-emerald-600 font-bold flex items-center">
                              Actual: {currentMediaType}
                          </span>
                      )}
                      {(mediaFile || currentMediaUrl) && (
                          <button 
                            onClick={() => { setMediaFile(null); setCurrentMediaUrl(''); setMediaDescription(''); setMediaTaggedIds([]); }}
                            className="p-2 text-red-400 hover:bg-red-50 rounded-full"
                          >
                              <X className="w-4 h-4"/>
                          </button>
                      )}
                  </div>

                  {(mediaFile || currentMediaUrl) && (
                      <div className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
                          <textarea
                              className="w-full p-3 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 placeholder-zinc-400"
                              placeholder="Descripción del archivo (opcional)..."
                              value={mediaDescription}
                              onChange={e => setMediaDescription(e.target.value)}
                              rows={2}
                          />
                          
                          <div className="bg-white p-4 rounded-xl border border-zinc-200">
                              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 flex items-center">
                                  <Users className="w-3 h-3 mr-1"/> Etiquetar Familiares en el archivo
                              </label>
                              
                              <div className="flex flex-wrap gap-2 mb-3">
                                  {mediaTaggedIds.length > 0 ? (
                                      mediaTaggedIds.map(id => {
                                          const m = treeMembers.find(member => member.id === id);
                                          return m ? (
                                              <span key={id} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                                                  {m.name}
                                                  <button onClick={() => handleRemoveTag(id)} className="ml-2 hover:text-rose-900"><X size={12}/></button>
                                              </span>
                                          ) : null;
                                      })
                                  ) : (
                                      <span className="text-xs text-zinc-300 italic">Sin etiquetas</span>
                                  )}
                              </div>

                              <div className="relative">
                                  <UserPlus className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400"/>
                                  <select 
                                      className="w-full pl-10 p-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-200"
                                      onChange={(e) => {
                                          handleAddTag(e.target.value);
                                          e.target.value = "";
                                      }}
                                  >
                                      <option value="">Buscar familiar...</option>
                                      {treeMembers
                                          .filter(m => !mediaTaggedIds.includes(m.id))
                                          .sort((a,b) => a.name.localeCompare(b.name))
                                          .map(m => (
                                              <option key={m.id} value={m.id}>{m.name}</option>
                                          ))
                                      }
                                  </select>
                              </div>
                          </div>
                      </div>
                  )}
              </div>

              <div className="flex justify-end gap-4 pt-4 border-t border-zinc-50">
                  <button onClick={resetForm} className="px-6 py-3 text-zinc-500 font-bold hover:bg-zinc-50 rounded-xl transition-colors">Cancelar</button>
                  <button 
                    onClick={handleCreateOrUpdate} 
                    disabled={isUploading}
                    className="px-8 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg disabled:opacity-50 flex items-center"
                  >
                      {isUploading && <Loader2 className="w-4 h-4 mr-2 animate-spin"/>}
                      {editingPostId ? 'Guardar Cambios' : 'Publicar'}
                  </button>
              </div>
          </div>
      )}

      <div className="grid gap-6">
          <input 
              className="w-full p-4 rounded-full border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-rose-200"
              placeholder="Buscar historias..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
          />
          
          {filteredPosts.map(post => {
              const isExpanded = expandedContentIds.includes(post.id);
              // Simple check for "long" text. 400 chars is roughly a paragraph or two.
              const isLongText = (post.content && post.content.length > 400);

              return (
              <div key={post.id} className="bg-white p-8 rounded-[2.5rem] border border-zinc-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-3">
                           <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center font-serif font-bold text-zinc-500">
                               {post.authorName ? post.authorName[0] : '?'}
                           </div>
                           <div>
                               <p className="font-bold text-zinc-800 text-sm">{post.authorName || 'Anónimo'}</p>
                               <p className="text-xs text-zinc-400">{post.date ? new Date(post.date).toLocaleDateString() : ''}</p>
                           </div>
                      </div>
                      
                      {/* Controls */}
                      {(user.id === post.userId || user.role === 'ADMIN') && (
                          <div className="flex gap-1">
                              <button onClick={() => handleEdit(post)} className="text-zinc-300 hover:text-zinc-800 hover:bg-zinc-50 p-2 rounded-full transition-colors">
                                  <Edit2 className="w-4 h-4"/>
                              </button>
                              <button onClick={() => handleDelete(post.id)} className="text-zinc-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors">
                                  <Trash2 className="w-4 h-4"/>
                              </button>
                          </div>
                      )}
                  </div>
                  
                  <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">{post.title}</h3>
                  
                  <div className={`prose prose-zinc mb-4 text-zinc-600 leading-relaxed whitespace-pre-wrap relative ${!isExpanded && isLongText ? 'max-h-48 overflow-hidden' : ''}`}>
                      <RichText text={post.content || ''}/>
                      {!isExpanded && isLongText && (
                          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
                      )}
                  </div>

                  {isLongText && (
                      <button 
                          onClick={() => toggleContentExpansion(post.id)}
                          className="flex items-center text-rose-500 font-bold text-sm mb-6 hover:text-rose-700 transition-colors"
                      >
                          {isExpanded ? (
                              <>Leer menos <ChevronUp className="w-4 h-4 ml-1"/></>
                          ) : (
                              <>Leer más <ChevronDown className="w-4 h-4 ml-1"/></>
                          )}
                      </button>
                  )}
                  
                  {post.mediaUrl && (
                      <div className="mb-6 rounded-2xl overflow-hidden bg-zinc-50 border border-zinc-100">
                          {post.mediaType === MediaType.VIDEO ? (
                              <video src={post.mediaUrl} controls className="w-full max-h-[500px] object-contain"/>
                          ) : post.mediaType === MediaType.DOCUMENT ? (
                              <div className="p-6 flex items-center justify-center bg-zinc-50">
                                  <a href={post.mediaUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-4 bg-white border border-zinc-200 rounded-xl hover:border-rose-300 transition-colors group">
                                      <div className="p-2 bg-rose-50 rounded-lg group-hover:bg-rose-100 transition-colors">
                                          <FileText className="w-6 h-6 text-rose-500"/>
                                      </div>
                                      <span className="font-bold text-zinc-700 text-sm">Ver Documento Adjunto</span>
                                  </a>
                              </div>
                          ) : (
                              <div className="flex justify-center bg-black/5">
                                <img src={post.mediaUrl} alt="Media" className="max-w-full max-h-[500px] object-contain"/>
                              </div>
                          )}
                      </div>
                  )}

                  <div className="flex items-center gap-3 flex-wrap">
                      {Array.isArray(post.tags) && post.tags.map(tag => (
                          <span key={tag} className="px-3 py-1 bg-zinc-50 text-zinc-500 rounded-full text-xs font-bold flex items-center">
                              <Tag className="w-3 h-3 mr-1 opacity-50"/> {tag}
                          </span>
                      ))}
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-zinc-50 flex flex-col gap-4">
                      {/* Action Buttons */}
                      <div className="flex gap-6 text-zinc-400">
                          <button 
                            onClick={() => handleLike(post)}
                            className="flex items-center hover:text-rose-500 transition-colors space-x-2"
                          >
                              <Heart className={`w-5 h-5 ${post.likes?.includes(user.id) ? 'fill-rose-500 text-rose-500' : ''}`}/>
                              <span className="text-sm font-bold">{post.likes?.length || 0}</span>
                          </button>
                          <button 
                            onClick={() => handleToggleComments(post.id)}
                            className={`flex items-center hover:text-zinc-600 transition-colors space-x-2 ${expandedCommentPostId === post.id ? 'text-zinc-800' : ''}`}
                          >
                              <MessageSquare className="w-5 h-5"/>
                              <span className="text-sm font-bold">{post.comments?.length || 0}</span>
                          </button>
                      </div>

                      {/* Comments Section */}
                      {expandedCommentPostId === post.id && (
                          <div className="bg-zinc-50 rounded-2xl p-4 animate-[fadeIn_0.2s_ease-out]">
                              {/* Existing Comments */}
                              <div className="space-y-4 mb-4 max-h-60 overflow-y-auto pr-2">
                                  {post.comments && post.comments.length > 0 ? (
                                      post.comments.map(comment => (
                                          <div key={comment.id} className="bg-white p-3 rounded-xl border border-zinc-100 shadow-sm">
                                              <div className="flex justify-between items-baseline mb-1">
                                                  <span className="text-xs font-bold text-zinc-800">{comment.userName}</span>
                                                  <span className="text-[10px] text-zinc-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                              </div>
                                              <p className="text-sm text-zinc-600 leading-relaxed">{comment.content}</p>
                                          </div>
                                      ))
                                  ) : (
                                      <p className="text-xs text-zinc-400 italic text-center py-2">Sé el primero en comentar.</p>
                                  )}
                              </div>

                              {/* New Comment Input */}
                              <div className="flex gap-2">
                                  <input 
                                      className="flex-1 p-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                                      placeholder="Escribe un comentario..."
                                      value={commentText}
                                      onChange={e => setCommentText(e.target.value)}
                                      onKeyDown={e => e.key === 'Enter' && handleSubmitComment(post.id)}
                                  />
                                  <button 
                                    onClick={() => handleSubmitComment(post.id)}
                                    disabled={!commentText.trim() || isSubmittingComment}
                                    className="p-3 bg-zinc-900 text-white rounded-xl hover:bg-black transition-colors disabled:opacity-50"
                                  >
                                      {isSubmittingComment ? <Loader2 className="w-4 h-4 animate-spin"/> : <Send className="w-4 h-4"/>}
                                  </button>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          )})}
          {filteredPosts.length === 0 && (
              <div className="text-center py-20 text-zinc-400 italic">No se encontraron historias.</div>
          )}
      </div>
    </div>
  );
};
