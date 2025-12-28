import React, { useState, useEffect } from 'react';
import { User, Post, TreeMember, MediaType } from '../types';
import { mockService } from '../services/mockService';
import { RichText } from '../components/RichText';
import { Heart, MessageSquare, Plus, Trash2, Tag } from 'lucide-react';

interface MemoriesProps {
  user: User;
}

export const Memories: React.FC<MemoriesProps> = ({ user }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  // New Post Form
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');

  useEffect(() => { 
      refreshData();
  }, []);

  const refreshData = async () => {
      try {
          const p = await mockService.getPosts(user.role);
          const m = await mockService.getTreeMembers();
          setPosts(p || []);
          setTreeMembers(m || []);
      } catch (err) {
          console.error("Error loading Memories data:", err);
          // Don't crash, just show empty
          setPosts([]);
      }
  };

  const handleCreate = async () => {
      if(!newTitle || !newContent) return;
      
      await mockService.addPost({
          id: Date.now().toString(),
          userId: user.id,
          authorName: user.name,
          title: newTitle,
          content: newContent,
          tags: newTags.split(',').map(t => t.trim()).filter(t => t),
          date: new Date().toISOString(),
          isPublic: true,
          mediaType: MediaType.PHOTO
      });
      
      setIsCreating(false);
      setNewTitle('');
      setNewContent('');
      setNewTags('');
      refreshData();
  };

  const handleDelete = async (id: string) => {
      if(window.confirm('¿Borrar esta memoria?')) {
          await mockService.deletePost(id);
          refreshData();
      }
  };

  const filteredPosts = posts.filter(p => {
      const s = searchTerm.toLowerCase();
      const titleMatch = (p.title || '').toLowerCase().includes(s);
      const contentMatch = (p.content || '').toLowerCase().includes(s);
      const tagsMatch = Array.isArray(p.tags) && p.tags.some(t => (t || '').toLowerCase().includes(s));
      return titleMatch || contentMatch || tagsMatch;
  });

  return (
    <div className="p-6 space-y-8">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-4xl font-serif font-bold text-zinc-900">Memorias</h2>
           <p className="text-zinc-500 mt-1">Historias y anécdotas de la familia.</p>
        </div>
        <button 
          onClick={() => setIsCreating(true)} 
          className="bg-zinc-900 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center"
        >
            <Plus className="w-5 h-5 mr-2"/> Escribir Memoria
        </button>
      </div>

      {isCreating && (
          <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-rose-100 animate-in fade-in slide-in-from-top-4">
              <h3 className="font-bold text-xl mb-6">Nueva Historia</h3>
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
              <div className="flex justify-end gap-4">
                  <button onClick={() => setIsCreating(false)} className="px-6 py-3 text-zinc-500 font-bold">Cancelar</button>
                  <button onClick={handleCreate} className="px-8 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700">Publicar</button>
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
          
          {filteredPosts.map(post => (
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
                      {(user.id === post.userId || user.role === 'ADMIN') && (
                          <button onClick={() => handleDelete(post.id)} className="text-zinc-300 hover:text-red-500 p-2">
                              <Trash2 className="w-4 h-4"/>
                          </button>
                      )}
                  </div>
                  
                  <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">{post.title}</h3>
                  <div className="prose prose-zinc mb-6 text-zinc-600 leading-relaxed whitespace-pre-wrap">
                      <RichText text={post.content || ''}/>
                  </div>
                  
                  {post.mediaUrl && (
                      <div className="mb-6 rounded-2xl overflow-hidden max-h-96 bg-zinc-50 flex items-center justify-center">
                          <img src={post.mediaUrl} alt="Media" className="max-w-full object-contain"/>
                      </div>
                  )}

                  <div className="flex items-center gap-3 flex-wrap">
                      {Array.isArray(post.tags) && post.tags.map(tag => (
                          <span key={tag} className="px-3 py-1 bg-zinc-50 text-zinc-500 rounded-full text-xs font-bold flex items-center">
                              <Tag className="w-3 h-3 mr-1 opacity-50"/> {tag}
                          </span>
                      ))}
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-zinc-50 flex gap-6 text-zinc-400">
                      <button className="flex items-center hover:text-rose-500 transition-colors space-x-2">
                          <Heart className={`w-5 h-5 ${post.likes?.includes(user.id) ? 'fill-rose-500 text-rose-500' : ''}`}/>
                          <span className="text-sm font-bold">{post.likes?.length || 0}</span>
                      </button>
                      <button className="flex items-center hover:text-zinc-600 transition-colors space-x-2">
                          <MessageSquare className="w-5 h-5"/>
                          <span className="text-sm font-bold">{post.comments?.length || 0}</span>
                      </button>
                  </div>
              </div>
          ))}
          {filteredPosts.length === 0 && (
              <div className="text-center py-20 text-zinc-400 italic">No se encontraron historias.</div>
          )}
      </div>
    </div>
  );
};