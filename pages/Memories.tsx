import React, { useState, useEffect, useRef } from 'react';
import { User, Post, MediaType, Comment } from '../types';
import { mockService } from '../services/mockService';
import { Edit2, Trash2, Plus, Search, Heart, MessageSquare, Save, X, Image as ImageIcon, User as UserIcon } from 'lucide-react';
import { RichText } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';

interface MemoriesProps {
  user: User;
}

const CollapsibleContent = ({ text }: { text: string }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const MAX_LENGTH = 300;
    const shouldTruncate = text.length > MAX_LENGTH;

    return (
        <div className="prose prose-zinc prose-p:text-zinc-600 prose-p:leading-relaxed mb-6">
            <RichText text={isExpanded || !shouldTruncate ? text : text.slice(0, MAX_LENGTH) + '...'} />
            {shouldTruncate && (
                <button 
                    onClick={() => setIsExpanded(!isExpanded)} 
                    className="block mt-2 text-rose-500 hover:text-rose-700 font-bold text-xs uppercase tracking-widest"
                >
                    {isExpanded ? 'Leer menos' : 'Leer más'}
                </button>
            )}
        </div>
    );
};

export const Memories: React.FC<MemoriesProps> = ({ user }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  
  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formTags, setFormTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [formMediaUrl, setFormMediaUrl] = useState('');
  const [formMediaType, setFormMediaType] = useState<MediaType>(MediaType.PHOTO);
  
  // Comment State
  const [commentInputs, setCommentInputs] = useState<{[postId: string]: string}>({});

  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    try {
        const data = await mockService.getPosts();
        setPosts(data.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    } catch (err) {
        console.error('Error loading memories:', err);
    }
  };

  const handleCreate = async () => {
    if (!formTitle || !formContent) return;
    
    const newPost: Post = {
        id: Date.now().toString(),
        userId: user.id,
        authorName: user.name,
        title: formTitle,
        content: formContent,
        tags: formTags,
        mediaUrl: formMediaUrl || '',
        mediaType: formMediaUrl ? formMediaType : undefined,
        date: new Date().toISOString(),
        isPublic: true,
        likes: [],
        comments: []
    };

    try {
        await mockService.addPost(newPost);
        resetForm();
        refreshData();
    } catch (err) {
        console.error('Error creating memory:', err);
        alert('Error al publicar la memoria.');
    }
  };

  const handleUpdate = async () => {
    if (!editingPostId || !formTitle || !formContent) return;
    
    const post = posts.find(p => p.id === editingPostId);
    if (!post) return;

    const updatedPost: Post = {
        ...post,
        title: formTitle,
        content: formContent,
        tags: formTags,
        mediaUrl: formMediaUrl || '',
        mediaType: formMediaUrl ? formMediaType : post.mediaType
    };

    try {
        await mockService.updatePost(updatedPost);
        resetForm();
        refreshData();
    } catch (err) {
        console.error('Error updating memory:', err);
        alert('Error al guardar cambios de la memoria.');
    }
  };

  const handleDelete = async (id: string) => {
      if(window.confirm("¿Borrar esta memoria?")) {
          try {
              await mockService.deletePost(id);
              refreshData();
          } catch (err) {
              console.error('Error deleting memory:', err);
              alert('Error al borrar la memoria.');
          }
      }
  };

  const startEdit = (post: Post) => {
      setEditingPostId(post.id);
      setFormTitle(post.title);
      setFormContent(post.content);
      setFormTags(post.tags || []);
      setFormMediaUrl(post.mediaUrl || '');
      setFormMediaType(post.mediaType || MediaType.PHOTO);
      setIsCreating(true);
      topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const resetForm = () => {
      setIsCreating(false);
      setEditingPostId(null);
      setFormTitle('');
      setFormContent('');
      setFormTags([]);
      setFormMediaUrl('');
      setTagInput('');
  };

  const handleLike = async (postId: string) => {
      try {
          await mockService.toggleLikePost(postId, user.id);
          refreshData();
      } catch (err) {
          console.error('Error toggling like:', err);
      }
  };

  const handleComment = async (postId: string) => {
      const content = commentInputs[postId];
      if(!content) return;

      const newComment: Comment = {
          id: Date.now().toString(),
          userId: user.id,
          userName: user.name,
          content: content,
          createdAt: new Date().toISOString()
      };

      try {
          await mockService.addCommentToPost(postId, newComment);
          setCommentInputs({...commentInputs, [postId]: ''});
          refreshData();
      } catch (err) {
          console.error('Error adding comment:', err);
          alert('Error al publicar comentario.');
      }
  };

  const handleAddTag = () => {
      if(tagInput && !formTags.includes(tagInput)) {
          setFormTags([...formTags, tagInput]);
          setTagInput('');
      }
  };

  const removeTag = (tag: string) => {
      setFormTags(formTags.filter(t => t !== tag));
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if(e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          try {
              const url = await mockService.uploadFile(file);
              setFormMediaUrl(url);
              if (file.type.startsWith('video')) setFormMediaType(MediaType.VIDEO);
              else setFormMediaType(MediaType.PHOTO);
          } catch (err) {
              console.error('Error uploading media:', err);
              alert('Error al subir archivo multimedia.');
          } finally {
              e.target.value = '';
          }
      }
  };

  const filteredPosts = posts.filter(p => {
      const s = searchTerm.toLowerCase();
      const titleMatch = (p.title || '').toLowerCase().includes(s);
      const contentMatch = (p.content || '').toLowerCase().includes(s);
      const tagsMatch = Array.isArray(p.tags) && p.tags.some(t => (t || '').toLowerCase().includes(s));
      const authorMatch = (p.authorName || '').toLowerCase().includes(s);
      return titleMatch || contentMatch || tagsMatch || authorMatch;
  });

  return (
    <div className="p-6 space-y-8" ref={topRef}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
              <h2 className="text-4xl font-serif font-bold text-zinc-900">Memorias</h2>
              <p className="text-zinc-500 mt-1">Historias y anécdotas de la familia.</p>
          </div>
          
          <div className="flex gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400"/>
                   <input 
                     type="text" 
                     placeholder="Buscar historias..."
                     value={searchTerm}
                     onChange={e => setSearchTerm(e.target.value)}
                     className="w-full pl-10 pr-4 py-3 bg-white border border-zinc-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-amber-200 shadow-sm"
                   />
               </div>
               {!isCreating && (
                   <button onClick={() => setIsCreating(true)} className="bg-zinc-900 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-black transition-colors flex items-center whitespace-nowrap">
                       <Plus className="w-4 h-4 mr-2"/> Escribir Memoria
                   </button>
               )}
          </div>
      </div>

      {isCreating && (
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-amber-100 animate-in fade-in slide-in-from-top-4">
              <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-serif font-bold text-zinc-800">{editingPostId ? 'Editar Memoria' : 'Nueva Memoria'}</h3>
                  <button onClick={resetForm} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500"><X size={20}/></button>
              </div>

              <div className="space-y-6">
                  <input 
                      className="w-full p-4 text-xl font-serif font-bold border-b border-zinc-200 focus:outline-none focus:border-amber-400 bg-transparent placeholder-zinc-300" 
                      placeholder="Título de la historia"
                      value={formTitle}
                      onChange={e => setFormTitle(e.target.value)}
                  />
                  
                  <textarea 
                      className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-amber-200 min-h-[200px] resize-none text-zinc-700 leading-relaxed"
                      placeholder="Escribe aquí tu recuerdo..."
                      value={formContent}
                      onChange={e => setFormContent(e.target.value)}
                  />

                  <div className="flex flex-col md:flex-row gap-6">
                      <div className="flex-1">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Etiquetas</label>
                          <div className="flex flex-wrap gap-2 mb-2">
                              {formTags.map(tag => (
                                  <span key={tag} className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold flex items-center">
                                      {tag}
                                      <button onClick={() => removeTag(tag)} className="ml-1 hover:text-amber-900"><X size={12}/></button>
                                  </span>
                              ))}
                          </div>
                          <div className="flex gap-2">
                              <input 
                                  value={tagInput}
                                  onChange={e => setTagInput(e.target.value)}
                                  onKeyDown={e => e.key === 'Enter' && handleAddTag()}
                                  className="flex-1 p-2 bg-zinc-50 border border-zinc-200 rounded-lg text-sm focus:outline-none"
                                  placeholder="Añadir etiqueta..."
                              />
                              <button onClick={handleAddTag} className="bg-zinc-200 text-zinc-600 p-2 rounded-lg hover:bg-zinc-300"><Plus size={16}/></button>
                          </div>
                      </div>

                      <div className="flex-1">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Multimedia (Opcional)</label>
                          {formMediaUrl ? (
                              <div className="relative w-full h-32 bg-zinc-100 rounded-xl overflow-hidden group">
                                  {formMediaType === MediaType.VIDEO ? (
                                      <video src={formMediaUrl} className="w-full h-full object-cover"/>
                                  ) : (
                                      <img src={formMediaUrl} className="w-full h-full object-cover"/>
                                  )}
                                  <button onClick={() => setFormMediaUrl('')} className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-red-500"><X size={14}/></button>
                              </div>
                          ) : (
                              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-300 rounded-xl cursor-pointer hover:bg-zinc-50 hover:border-zinc-400 transition-colors">
                                  <ImageIcon className="text-zinc-300 mb-2"/>
                                  <span className="text-xs text-zinc-400 font-bold">Subir Foto/Video</span>
                                  <input type="file" className="hidden" accept="image/*,video/*" onChange={handleMediaUpload}/>
                              </label>
                          )}
                      </div>
                  </div>

                  <div className="flex justify-end pt-4">
                      <button onClick={editingPostId ? handleUpdate : handleCreate} className="bg-amber-500 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-amber-600 transition-colors flex items-center">
                          <Save className="w-4 h-4 mr-2"/> {editingPostId ? 'Guardar Cambios' : 'Publicar Memoria'}
                      </button>
                  </div>
              </div>
          </div>
      )}

      <div className="space-y-8">
          {filteredPosts.map(post => (
              <div key={post.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-zinc-100 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-700 font-bold">
                              {(post.authorName || '?')[0]}
                          </div>
                          <div>
                              <span className="font-bold text-zinc-800 block">{post.authorName}</span>
                              <span className="text-xs text-zinc-400">{new Date(post.date).toLocaleDateString()}</span>
                          </div>
                      </div>
                      {(user.id === post.userId || user.role === 'ADMIN') && (
                          <div className="flex gap-2">
                              <button onClick={() => startEdit(post)} className="text-zinc-400 hover:text-zinc-800 p-2"><Edit2 size={16}/></button>
                              <button onClick={() => handleDelete(post.id)} className="text-zinc-400 hover:text-red-500 p-2"><Trash2 size={16}/></button>
                          </div>
                      )}
                  </div>

                  <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">{post.title}</h3>
                  
                  <CollapsibleContent text={post.content} />

                  {post.mediaUrl && (
                      <div className="mb-6 rounded-2xl overflow-hidden max-h-[500px] shadow-sm">
                          {post.mediaType === MediaType.VIDEO ? (
                              <video src={post.mediaUrl} controls className="w-full object-cover"/>
                          ) : (
                              <img src={post.mediaUrl} className="w-full object-cover"/>
                          )}
                      </div>
                  )}

                  {post.tags && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-6">
                          {post.tags.map(tag => (
                              <span key={tag} className="text-xs font-bold text-zinc-500 bg-zinc-100 px-3 py-1 rounded-full">#{tag}</span>
                          ))}
                      </div>
                  )}

                  <div className="border-t border-zinc-100 pt-6 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-6">
                              <button onClick={() => handleLike(post.id)} className={`flex items-center gap-2 text-sm font-bold ${post.likes?.includes(user.id) ? 'text-rose-500' : 'text-zinc-400 hover:text-rose-500'}`}>
                                  <Heart className={`w-5 h-5 ${post.likes?.includes(user.id) ? 'fill-rose-500' : ''}`}/>
                                  {post.likes?.length || 0}
                              </button>
                              <div className="flex items-center gap-2 text-sm font-bold text-zinc-400">
                                  <MessageSquare className="w-5 h-5"/>
                                  {post.comments?.length || 0}
                              </div>
                          </div>
                          <ShareButton
                              variant="pill"
                              title={post.title}
                              text={`${post.content}${post.mediaUrl ? `\n\nMultimedia: ${post.mediaUrl}` : ''}`}
                              url={post.mediaUrl || undefined}
                              label="Compartir"
                          />
                      </div>

                      {/* Comments Section */}
                      <div className="bg-zinc-50 rounded-2xl p-4 space-y-4">
                          {post.comments && post.comments.length > 0 && (
                              <div className="space-y-3 pl-2 border-l-2 border-zinc-200">
                                  {post.comments.map(comment => (
                                      <div key={comment.id}>
                                          <div className="flex justify-between items-baseline">
                                              <span className="text-xs font-bold text-zinc-700">{comment.userName}</span>
                                              <span className="text-[10px] text-zinc-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                          </div>
                                          <p className="text-sm text-zinc-600">{comment.content}</p>
                                      </div>
                                  ))}
                              </div>
                          )}
                          
                          <div className="flex gap-2">
                              <input 
                                  value={commentInputs[post.id] || ''}
                                  onChange={e => setCommentInputs({...commentInputs, [post.id]: e.target.value})}
                                  onKeyDown={e => e.key === 'Enter' && handleComment(post.id)}
                                  placeholder="Escribe un comentario..."
                                  className="flex-1 bg-white border border-zinc-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-amber-300"
                              />
                              <button onClick={() => handleComment(post.id)} className="text-amber-500 hover:text-amber-600 font-bold text-sm px-2">Enviar</button>
                          </div>
                      </div>
                  </div>
              </div>
          ))}
          {filteredPosts.length === 0 && (
              <div className="text-center py-20 text-zinc-400 italic">No hay memorias que mostrar. ¡Sé el primero en compartir una!</div>
          )}
      </div>
    </div>
  );
};