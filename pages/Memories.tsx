import React, { useState, useEffect } from 'react';
import { User, Post, MediaType, UserRole, TreeMember, Comment } from '../types';
import { mockService } from '../services/mockService';
import { Image, Send, Tag, Sparkles, Paperclip, Video, FileText, Trash2, Search, Edit2, X, Save, CheckCircle, Users, Heart, MessageCircle } from 'lucide-react';
import { RichText } from '../components/RichText';

interface MemoriesProps {
  user: User;
}

export const Memories: React.FC<MemoriesProps> = ({ user }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);
  
  // Creation State
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  const [taggedMembers, setTaggedMembers] = useState<string[]>([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [currentMediaType, setCurrentMediaType] = useState<MediaType | null>(null);
  
  // AI State
  const [isGenerating, setIsGenerating] = useState(false);

  // Edit State
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editTaggedMembers, setEditTaggedMembers] = useState<string[]>([]);
  const [editMediaPreview, setEditMediaPreview] = useState<string | null>(null);
  const [editMediaType, setEditMediaType] = useState<MediaType | null>(null);

  // Comments State (keyed by post ID)
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  useEffect(() => {
    refreshData();
  }, [user.role]);

  const refreshData = async () => {
      const p = await mockService.getPosts(user.role);
      const m = await mockService.getTreeMembers();
      setPosts(p);
      setTreeMembers(m);
  };

  const canManagePost = (post: Post) => {
      return user.role === UserRole.ADMIN || user.id === post.userId;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: MediaType, isEditMode: boolean = false) => {
    if (e.target.files && e.target.files[0]) {
      const url = await mockService.uploadFile(e.target.files[0]);
      if (isEditMode) {
          setEditMediaPreview(url);
          setEditMediaType(type);
      } else {
          setMediaPreview(url);
          setCurrentMediaType(type);
      }
    }
  };

  const handleAiGenerate = () => {
    if(!newContent) return;
    setIsGenerating(true);
    // Simulate AI API call
    setTimeout(() => {
        const poeticAdditions = [
            "\n\n...y así, entre risas y el aroma de los jazmines, creamos un recuerdo eterno.",
            "\n\nAquellos días en Los Vélez tienen un color especial en mi memoria.",
            "\n\nEspero que las futuras generaciones guarden este momento con tanto cariño como nosotros."
        ];
        const randomAddition = poeticAdditions[Math.floor(Math.random() * poeticAdditions.length)];
        setNewContent(prev => prev + randomAddition);
        setIsGenerating(false);
    }, 1500);
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent || !newTitle) return;

    const post: Post = {
      id: Math.random().toString(36).substr(2, 9), 
      userId: user.id,
      authorName: user.name,
      title: newTitle,
      content: newContent,
      tags: newTags.split(',').map(t => t.trim()).filter(t => t),
      taggedMemberIds: taggedMembers,
      mediaUrl: mediaPreview || undefined,
      mediaType: mediaPreview ? currentMediaType! : undefined,
      date: new Date().toISOString(),
      isPublic: true,
      likes: [],
      comments: []
    };

    await mockService.addPost(post);
    refreshData();
    setNewTitle('');
    setNewContent('');
    setNewTags('');
    setTaggedMembers([]);
    setMediaPreview(null);
    setCurrentMediaType(null);
  };

  const handleDeletePost = async (id: string) => {
      if(window.confirm("¿Seguro que quieres borrar este recuerdo?")) {
          await mockService.deletePost(id);
          refreshData();
      }
  };

  const handleOpenEdit = (post: Post) => {
      setEditingPost(post);
      setEditTitle(post.title);
      setEditContent(post.content);
      setEditTags(post.tags.join(', '));
      setEditTaggedMembers(post.taggedMemberIds || []);
      setEditMediaPreview(post.mediaUrl || null);
      setEditMediaType(post.mediaType || null);
  };

  const handleUpdatePost = async () => {
      if (!editingPost || !editTitle || !editContent) return;
      
      const updatedPost: Post = {
          ...editingPost,
          title: editTitle,
          content: editContent,
          tags: editTags.split(',').map(t => t.trim()).filter(t => t),
          taggedMemberIds: editTaggedMembers,
          mediaUrl: editMediaPreview || undefined,
          mediaType: editMediaType || undefined
      };

      await mockService.updatePost(updatedPost);
      refreshData();
      setEditingPost(null);
  };

  const handleLike = async (postId: string) => {
      await mockService.toggleLikePost(postId, user.id);
      refreshData();
  };

  const toggleComments = (postId: string) => {
      if (activeCommentPostId === postId) {
          setActiveCommentPostId(null);
      } else {
          setActiveCommentPostId(postId);
          setCommentInput('');
      }
  };

  const handleAddComment = async (postId: string) => {
      if(!commentInput.trim()) return;
      
      const newComment: Comment = {
          id: Date.now().toString(),
          userId: user.id,
          userName: user.name,
          content: commentInput,
          createdAt: new Date().toISOString()
      };
      
      await mockService.addCommentToPost(postId, newComment);
      refreshData();
      setCommentInput('');
  };

  const filteredPosts = posts.filter(post => {
    const searchLower = searchTerm.toLowerCase();
    return (
      post.title.toLowerCase().includes(searchLower) ||
      post.content.toLowerCase().includes(searchLower) ||
      post.authorName.toLowerCase().includes(searchLower) ||
      post.tags.some(tag => tag.toLowerCase().includes(searchLower))
    );
  });

  return (
    <div className="max-w-3xl mx-auto space-y-8 p-6">
      <div className="text-center">
          <h2 className="text-4xl font-serif font-bold text-zinc-900 mb-2">Memorias</h2>
          <p className="text-zinc-500 italic">Un espacio para compartir nuestras historias.</p>
      </div>

      {/* Create Post */}
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-zinc-100">
        <form onSubmit={handlePost} className="space-y-4">
          <input
            className="w-full p-4 border-none bg-zinc-50 rounded-2xl focus:ring-2 focus:ring-zinc-200 outline-none font-serif font-bold text-lg text-zinc-800 placeholder-zinc-400"
            placeholder="Título de tu recuerdo..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          
          <textarea
            className="w-full p-4 border-none bg-zinc-50 rounded-2xl focus:ring-2 focus:ring-zinc-200 outline-none resize-none font-serif text-zinc-700 placeholder-zinc-400"
            placeholder={`¿Qué historia quieres contar hoy, ${user.name}?`}
            rows={4}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          
          {/* AI Button */}
          {newContent.length > 10 && (
             <button type="button" onClick={handleAiGenerate} disabled={isGenerating} className="text-xs font-bold text-rose-500 flex items-center hover:text-rose-700 transition-colors">
                <Sparkles className={`w-3 h-3 mr-1 ${isGenerating ? 'animate-spin' : ''}`} /> 
                {isGenerating ? 'Mejorando texto...' : 'Mejorar con IA'}
             </button>
          )}

          {/* Tagging Members */}
          <div className="px-1">
             <div className="flex items-center space-x-2 text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">
                 <Users className="w-3 h-3"/>
                 <span>Etiquetar Familiares</span>
             </div>
             <select onChange={(e) => {
                if(e.target.value && !taggedMembers.includes(e.target.value)) setTaggedMembers([...taggedMembers, e.target.value])
             }} className="w-full p-3 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-zinc-200 text-sm text-zinc-600 mb-2">
                <option value="">Seleccionar familiar...</option>
                {treeMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
             </select>
             <div className="flex flex-wrap gap-2">
                {taggedMembers.map(id => (
                   <span key={id} className="flex items-center text-xs bg-rose-50 text-rose-800 px-3 py-1 rounded-full border border-rose-100 font-bold">
                       {treeMembers.find(m => m.id === id)?.name}
                       <button type="button" onClick={() => setTaggedMembers(taggedMembers.filter(tid => tid !== id))} className="ml-2 hover:text-red-500"><X className="w-3 h-3"/></button>
                   </span>
                ))}
             </div>
          </div>
          
          {mediaPreview && (
            <div className="relative w-full bg-zinc-100 rounded-2xl overflow-hidden border border-zinc-200 mt-4">
               {currentMediaType === MediaType.PHOTO && <img src={mediaPreview} alt="Preview" className="w-full h-48 object-cover" />}
               {currentMediaType === MediaType.VIDEO && <video src={mediaPreview} controls className="w-full h-48 object-cover" />}
               {currentMediaType === MediaType.DOCUMENT && (
                   <div className="flex items-center justify-center h-24 bg-rose-50 text-rose-800">
                       <FileText className="w-8 h-8 mr-2" />
                       <span className="font-bold">Documento PDF Adjunto</span>
                   </div>
               )}
               <button 
                type="button" 
                onClick={() => { setMediaPreview(null); setCurrentMediaType(null); }}
                className="absolute top-2 right-2 bg-black/50 backdrop-blur text-white p-2 rounded-full hover:bg-black"
               >
                 <Trash2 className="w-4 h-4"/>
               </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-zinc-100">
            <div className="flex space-x-2">
              <label className="cursor-pointer text-zinc-400 hover:text-rose-500 p-2 rounded-full hover:bg-rose-50 transition-colors" title="Subir Foto">
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, MediaType.PHOTO)} />
                <Image className="w-5 h-5" />
              </label>
              <label className="cursor-pointer text-zinc-400 hover:text-rose-500 p-2 rounded-full hover:bg-rose-50 transition-colors" title="Subir Video">
                <input type="file" className="hidden" accept="video/*" onChange={(e) => handleFileUpload(e, MediaType.VIDEO)} />
                <Video className="w-5 h-5" />
              </label>
              <label className="cursor-pointer text-zinc-400 hover:text-rose-500 p-2 rounded-full hover:bg-rose-50 transition-colors" title="Subir Documento (PDF)">
                <input type="file" className="hidden" accept=".pdf" onChange={(e) => handleFileUpload(e, MediaType.DOCUMENT)} />
                <Paperclip className="w-5 h-5" />
              </label>
              <div className="flex items-center space-x-2 px-3 bg-zinc-50 rounded-full border border-zinc-100">
                 <Tag className="w-3 h-3 text-zinc-400" />
                 <input 
                    type="text" 
                    placeholder="Etiquetas..." 
                    className="text-sm bg-transparent outline-none w-32 text-zinc-600 placeholder-zinc-400"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                 />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={!newContent || !newTitle}
              className="bg-zinc-900 text-white px-8 py-3 rounded-full shadow-lg hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 font-bold transition-all transform hover:scale-105"
            >
              <span>Publicar</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Feed */}
      <div className="space-y-6">
        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar memorias..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border border-zinc-200 rounded-full text-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-200 shadow-sm"
          />
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-zinc-400" />
        </div>

        {filteredPosts.map(post => {
            const hasLiked = post.likes?.includes(user.id);
            const likesCount = post.likes?.length || 0;
            const commentsCount = post.comments?.length || 0;
            const isCommentsOpen = activeCommentPostId === post.id;

            return (
                <div key={post.id} className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 overflow-hidden relative group">
                    <div className="p-6 flex items-center justify-between border-b border-zinc-50">
                    <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center font-bold text-rose-500 text-xl font-serif">
                                {post.authorName[0]}
                            </div>
                            <div>
                                <p className="font-bold text-zinc-900 font-serif text-lg">{post.authorName}</p>
                                <p className="text-xs text-zinc-400 uppercase tracking-widest">{new Date(post.date).toLocaleDateString()}</p>
                            </div>
                    </div>
                    
                    {/* Controls for Admin or Author */}
                    {canManagePost(post) && (
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleOpenEdit(post)} className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-50 rounded-full transition-colors" title="Editar">
                                <Edit2 className="w-4 h-4"/>
                            </button>
                            <button onClick={() => handleDeletePost(post.id)} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors" title="Eliminar">
                                <Trash2 className="w-4 h-4"/>
                            </button>
                        </div>
                    )}
                    </div>
                    
                    {post.mediaUrl && (
                    <div className="w-full bg-zinc-100">
                        {post.mediaType === MediaType.PHOTO && (
                            <img src={post.mediaUrl} alt="Memory" className="w-full h-80 object-cover" />
                        )}
                        {post.mediaType === MediaType.VIDEO && (
                            <video src={post.mediaUrl} controls className="w-full max-h-[500px] object-cover" />
                        )}
                        {post.mediaType === MediaType.DOCUMENT && (
                            <div className="p-8 flex flex-col items-center justify-center bg-zinc-50 text-zinc-600">
                                <FileText className="w-16 h-16 text-rose-300 mb-4" />
                                <p className="font-bold mb-4">Documento Adjunto</p>
                                <a href={post.mediaUrl} target="_blank" rel="noreferrer" className="bg-zinc-900 text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-black">
                                    Ver Documento
                                </a>
                            </div>
                        )}
                    </div>
                    )}

                    <div className="p-8 pb-4">
                        <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">{post.title}</h3>
                        <RichText className="text-zinc-600 mb-6 whitespace-pre-wrap text-lg leading-relaxed font-serif" text={post.content} />
                        
                        <div className="space-y-3">
                            {/* General Tags */}
                            {post.tags.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {post.tags.map(tag => (
                                    <span key={tag} className="text-xs bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full font-bold uppercase tracking-wide">#{tag}</span>
                                    ))}
                                </div>
                            )}

                            {/* Family Tags */}
                            {post.taggedMemberIds && post.taggedMemberIds.length > 0 && (
                                <div className="flex flex-wrap gap-2 items-center">
                                    <Users className="w-3 h-3 text-rose-400"/>
                                    {post.taggedMemberIds.map(tid => {
                                        const m = treeMembers.find(tm => tm.id === tid);
                                        return m ? (
                                            <span key={tid} className="text-xs border border-rose-100 text-rose-500 px-2 py-0.5 rounded-full font-bold">
                                                {m.name}
                                            </span>
                                        ) : null;
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* Interaction Bar */}
                    <div className="px-8 py-5 bg-zinc-50 border-t border-zinc-100 flex space-x-8 text-sm font-bold items-center">
                        <button 
                            onClick={() => handleLike(post.id)}
                            className={`flex items-center gap-2 transition-colors ${hasLiked ? 'text-rose-500' : 'text-zinc-500 hover:text-rose-500'}`}
                        >
                            <Heart className={`w-5 h-5 ${hasLiked ? 'fill-current' : ''}`}/>
                            {likesCount > 0 && <span>{likesCount}</span>}
                            <span>Me gusta</span>
                        </button>
                        <button 
                            onClick={() => toggleComments(post.id)}
                            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-800 transition-colors"
                        >
                            <MessageCircle className="w-5 h-5"/>
                            {commentsCount > 0 && <span>{commentsCount}</span>}
                            <span>Comentar</span>
                        </button>
                    </div>

                    {/* Comments Section */}
                    {isCommentsOpen && (
                        <div className="bg-zinc-50 px-8 pb-8 pt-2 border-t border-zinc-100 animate-[fadeIn_0.2s_ease-out]">
                            <div className="space-y-4 mb-6">
                                {post.comments?.map(comment => (
                                    <div key={comment.id} className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-sm text-zinc-800">{comment.userName}</span>
                                            <span className="text-[10px] text-zinc-400">{new Date(comment.createdAt).toLocaleDateString()}</p>
                                        </div>
                                        <p className="text-zinc-600 text-sm leading-snug">{comment.content}</p>
                                    </div>
                                ))}
                                {(!post.comments || post.comments.length === 0) && (
                                    <p className="text-zinc-400 text-xs italic text-center py-2">Sé el primero en comentar.</p>
                                )}
                            </div>
                            
                            <div className="flex gap-2">
                                <input 
                                    value={commentInput}
                                    onChange={e => setCommentInput(e.target.value)}
                                    placeholder="Escribe un comentario..."
                                    className="flex-1 px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-rose-200 text-sm"
                                    onKeyDown={e => e.key === 'Enter' && handleAddComment(post.id)}
                                />
                                <button 
                                    onClick={() => handleAddComment(post.id)}
                                    disabled={!commentInput.trim()}
                                    className="bg-zinc-900 text-white p-3 rounded-xl hover:bg-black disabled:opacity-50 transition-colors"
                                >
                                    <Send className="w-4 h-4"/>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            );
        })}
        {filteredPosts.length === 0 && (
          <div className="text-center py-10 text-zinc-400 italic">No se encontraron memorias.</div>
        )}
      </div>

      {/* Edit Modal */}
      {editingPost && (
          <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-8 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-serif font-bold text-zinc-900">Editar Memoria</h3>
                      <button onClick={() => setEditingPost(null)} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500"><X className="w-5 h-5"/></button>
                  </div>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Título</label>
                          <input 
                            value={editTitle} 
                            onChange={e => setEditTitle(e.target.value)} 
                            className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-200"
                          />
                      </div>
                      
                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Contenido</label>
                          <textarea 
                            value={editContent} 
                            onChange={e => setEditContent(e.target.value)} 
                            className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-200 h-40 resize-none"
                          />
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Etiquetas</label>
                          <input 
                            value={editTags} 
                            onChange={e => setEditTags(e.target.value)} 
                            className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-200"
                            placeholder="Separadas por coma"
                          />
                      </div>

                       {/* Edit Tagging Members */}
                        <div>
                            <div className="flex items-center space-x-2 text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">
                                <Users className="w-3 h-3"/>
                                <span>Etiquetar Familiares</span>
                            </div>
                            <select onChange={(e) => {
                                if(e.target.value && !editTaggedMembers.includes(e.target.value)) setEditTaggedMembers([...editTaggedMembers, e.target.value])
                            }} className="w-full p-3 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-zinc-200 text-sm text-zinc-600 mb-2">
                                <option value="">Seleccionar familiar...</option>
                                {treeMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                            <div className="flex flex-wrap gap-2">
                                {editTaggedMembers.map(id => (
                                <span key={id} className="flex items-center text-xs bg-rose-50 text-rose-800 px-3 py-1 rounded-full border border-rose-100 font-bold">
                                    {treeMembers.find(m => m.id === id)?.name}
                                    <button type="button" onClick={() => setEditTaggedMembers(editTaggedMembers.filter(tid => tid !== id))} className="ml-2 hover:text-red-500"><X className="w-3 h-3"/></button>
                                </span>
                                ))}
                            </div>
                        </div>

                      {/* Edit Media Section */}
                      <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Archivo Adjunto</label>
                        {editMediaPreview && (
                            <div className="relative mb-4 bg-zinc-100 rounded-xl overflow-hidden h-32 flex items-center justify-center">
                                {editMediaType === MediaType.PHOTO && <img src={editMediaPreview} className="h-full object-cover"/>}
                                {editMediaType === MediaType.VIDEO && <video src={editMediaPreview} className="h-full"/>}
                                {editMediaType === MediaType.DOCUMENT && <FileText className="w-10 h-10 text-zinc-400"/>}
                                <button onClick={() => { setEditMediaPreview(null); setEditMediaType(null); }} className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full hover:bg-red-500"><Trash2 className="w-4 h-4"/></button>
                            </div>
                        )}
                        <div className="flex gap-2">
                             <label className="flex-1 cursor-pointer bg-zinc-50 hover:bg-zinc-100 p-3 rounded-xl flex justify-center items-center text-zinc-500 transition-colors">
                                <Image className="w-4 h-4 mr-2"/> Foto
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, MediaType.PHOTO, true)} />
                             </label>
                             <label className="flex-1 cursor-pointer bg-zinc-50 hover:bg-zinc-100 p-3 rounded-xl flex justify-center items-center text-zinc-500 transition-colors">
                                <Video className="w-4 h-4 mr-2"/> Video
                                <input type="file" className="hidden" accept="video/*" onChange={(e) => handleFileUpload(e, MediaType.VIDEO, true)} />
                             </label>
                        </div>
                      </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-8">
                      <button onClick={() => setEditingPost(null)} className="px-6 py-3 text-zinc-500 font-bold hover:text-zinc-900">Cancelar</button>
                      <button onClick={handleUpdatePost} className="bg-zinc-900 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center">
                          <Save className="w-4 h-4 mr-2"/> Guardar Cambios
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};