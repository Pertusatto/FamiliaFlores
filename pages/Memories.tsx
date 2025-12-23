import React, { useState, useEffect } from 'react';
import { User, Post, MediaType } from '../types';
import { mockService } from '../services/mockService';
import { Image, Send, Tag, Sparkles, Paperclip, Video, FileText, Trash2 } from 'lucide-react';

interface MemoriesProps {
  user: User;
}

export const Memories: React.FC<MemoriesProps> = ({ user }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [currentMediaType, setCurrentMediaType] = useState<MediaType | null>(null);
  
  // AI State
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setPosts(mockService.getPosts(user.role));
  }, [user.role]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: MediaType) => {
    if (e.target.files && e.target.files[0]) {
      const url = URL.createObjectURL(e.target.files[0]);
      setMediaPreview(url);
      setCurrentMediaType(type);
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

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent || !newTitle) return;

    const post: Post = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      authorName: user.name,
      title: newTitle,
      content: newContent,
      tags: newTags.split(',').map(t => t.trim()).filter(t => t),
      mediaUrl: mediaPreview || undefined, // In real app, upload to storage
      mediaType: mediaPreview ? currentMediaType! : undefined,
      date: new Date().toISOString(),
      isPublic: true 
    };

    mockService.addPost(post);
    setPosts(mockService.getPosts(user.role));
    setNewTitle('');
    setNewContent('');
    setNewTags('');
    setMediaPreview(null);
    setCurrentMediaType(null);
  };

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
      <div className="space-y-8">
        {posts.map(post => (
          <div key={post.id} className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 overflow-hidden">
            <div className="p-6 flex items-center space-x-4 border-b border-zinc-50">
               <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center font-bold text-rose-500 text-xl font-serif">
                 {post.authorName[0]}
               </div>
               <div>
                 <p className="font-bold text-zinc-900 font-serif text-lg">{post.authorName}</p>
                 <p className="text-xs text-zinc-400 uppercase tracking-widest">{new Date(post.date).toLocaleDateString()}</p>
               </div>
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

            <div className="p-8">
              <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-4">{post.title}</h3>
              <p className="text-zinc-600 mb-6 whitespace-pre-wrap text-lg leading-relaxed font-serif">{post.content}</p>
              <div className="flex flex-wrap gap-2">
                {post.tags.map(tag => (
                  <span key={tag} className="text-xs bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full font-bold uppercase tracking-wide">#{tag}</span>
                ))}
              </div>
            </div>
            
            <div className="px-8 py-5 bg-zinc-50 border-t border-zinc-100 flex space-x-8 text-sm text-zinc-500 font-bold">
               <button className="hover:text-rose-500 transition-colors">Me gusta</button>
               <button className="hover:text-rose-500 transition-colors">Comentar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
