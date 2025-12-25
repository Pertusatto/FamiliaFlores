import React, { useState, useEffect } from 'react';
import { User, UserRole, FundacionBlock, FundacionFile } from '../types';
import { mockService } from '../services/mockService';
import { Edit2, Trash2, Plus, Save, X, Image as ImageIcon, FileText, Paperclip, Layout, Upload } from 'lucide-react';
import { RichText } from '../components/RichText';

interface FundacionProps {
  user: User;
}

export const Fundacion: React.FC<FundacionProps> = ({ user }) => {
  const [blocks, setBlocks] = useState<FundacionBlock[]>([]);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  
  // Form State for Adding/Editing
  const [formTitle, setFormTitle] = useState('');
  const [formText, setFormText] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formFiles, setFormFiles] = useState<FundacionFile[]>([]);
  
  const [isAdding, setIsAdding] = useState(false);

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => {
    refreshBlocks();
  }, []);

  const refreshBlocks = async () => {
    const blocksData = await mockService.getFundacionBlocks();
    setBlocks(blocksData);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este bloque?')) {
      await mockService.deleteFundacionBlock(id);
      refreshBlocks();
    }
  };

  const handleEdit = (block: FundacionBlock) => {
    setEditingBlockId(block.id);
    setFormTitle(block.title || '');
    setFormText(block.text || '');
    setFormImage(block.imageUrl || '');
    setFormFiles(block.files || []);
    setIsAdding(false);
  };

  const handleSaveEdit = async () => {
    if (editingBlockId) {
      const updatedBlock: FundacionBlock = {
        id: editingBlockId,
        order: blocks.find(b => b.id === editingBlockId)?.order || 0,
        title: formTitle,
        text: formText,
        imageUrl: formImage,
        files: formFiles
      };
      await mockService.updateFundacionBlock(updatedBlock);
      setEditingBlockId(null);
      refreshBlocks();
    }
  };

  const handleCancelEdit = () => {
    setEditingBlockId(null);
    resetForm();
  };

  const handleAddBlock = async () => {
    if (!formTitle && !formText && !formImage && formFiles.length === 0) return;

    const newBlock: FundacionBlock = {
      id: Date.now().toString(),
      order: blocks.length + 1,
      title: formTitle,
      text: formText,
      imageUrl: formImage,
      files: formFiles
    };

    await mockService.addFundacionBlock(newBlock);
    refreshBlocks();
    setIsAdding(false);
    resetForm();
  };

  const resetForm = () => {
      setFormTitle('');
      setFormText('');
      setFormImage('');
      setFormFiles([]);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = await mockService.uploadFile(e.target.files[0]);
      setFormImage(url);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const url = await mockService.uploadFile(file);
          const newFile: FundacionFile = {
              name: file.name,
              url: url
          };
          setFormFiles([...formFiles, newFile]);
      }
  };

  const removeFile = (index: number) => {
      setFormFiles(formFiles.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 p-6">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-4 bg-zinc-900 rounded-full shadow-lg mb-4">
            <Layout className="w-8 h-8 text-rose-200" />
        </div>
        <h2 className="text-5xl font-serif font-bold text-zinc-900">Fundación Flores</h2>
        <p className="text-xl text-zinc-500 font-light max-w-2xl mx-auto">
          Preservando nuestra historia, construyendo nuestro futuro.
        </p>
        <div className="w-24 h-1 bg-rose-300 mx-auto rounded-full mt-6"></div>
      </div>

      <div className="space-y-16">
        {blocks.map((block) => (
          <div key={block.id} className="relative group">
            {/* Admin Controls */}
            {isAdmin && editingBlockId !== block.id && (
              <div className="absolute -top-6 -right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button 
                  onClick={() => handleEdit(block)} 
                  className="p-3 bg-white text-zinc-600 rounded-full shadow-lg hover:text-rose-600 hover:scale-110 transition-all border border-zinc-100"
                  title="Editar bloque"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleDelete(block.id)} 
                  className="p-3 bg-white text-zinc-600 rounded-full shadow-lg hover:text-red-600 hover:scale-110 transition-all border border-zinc-100"
                  title="Eliminar bloque"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Editing Mode */}
            {editingBlockId === block.id ? (
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-rose-100 space-y-6 animate-in fade-in slide-in-from-bottom-4">
                 {/* Re-useable Form UI logic here could be a component, but keeping it inline for simplicity given context */}
                 <div className="flex justify-between items-center border-b border-zinc-100 pb-4">
                    <span className="font-bold text-rose-500 uppercase tracking-widest text-xs">Editando Contenido</span>
                    <button onClick={handleCancelEdit} className="text-zinc-400 hover:text-zinc-600"><X className="w-5 h-5"/></button>
                 </div>
                 
                 <div className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Título</label>
                        <input value={formTitle} onChange={e => setFormTitle(e.target.value)} className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 font-serif font-bold text-lg" placeholder="Título del bloque..."/>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Texto</label>
                        <textarea value={formText} onChange={e => setFormText(e.target.value)} className="w-full p-4 bg-zinc-50 rounded-xl border-none h-32 resize-none focus:ring-2 focus:ring-rose-200" placeholder="Escribe el contenido..."/>
                    </div>
                    
                    {/* Image Upload */}
                    <div>
                         <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Imagen</label>
                         <div className="flex items-center gap-4">
                            {formImage && <img src={formImage} className="w-24 h-24 object-cover rounded-xl bg-zinc-100" alt="Preview"/>}
                            <label className="cursor-pointer bg-zinc-100 text-zinc-600 px-4 py-2 rounded-lg font-bold text-sm hover:bg-zinc-200 transition-colors flex items-center">
                                <ImageIcon className="w-4 h-4 mr-2"/> {formImage ? 'Cambiar Imagen' : 'Subir Imagen'}
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload}/>
                            </label>
                            {formImage && <button onClick={() => setFormImage('')} className="text-red-500 hover:underline text-xs font-bold">Quitar</button>}
                         </div>
                    </div>

                    {/* File Uploads */}
                    <div>
                         <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Archivos Adjuntos</label>
                         <div className="space-y-2 mb-2">
                             {formFiles.map((file, idx) => (
                                 <div key={idx} className="flex items-center justify-between bg-zinc-50 p-3 rounded-lg border border-zinc-100">
                                     <span className="text-sm font-medium text-zinc-700 flex items-center"><Paperclip className="w-3 h-3 mr-2 text-zinc-400"/> {file.name}</span>
                                     <button onClick={() => removeFile(idx)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4"/></button>
                                 </div>
                             ))}
                         </div>
                         <label className="cursor-pointer inline-flex items-center text-rose-500 font-bold text-sm hover:text-rose-600">
                             <Plus className="w-4 h-4 mr-1"/> Añadir Documento
                             <input type="file" className="hidden" onChange={handleFileUpload}/>
                         </label>
                    </div>

                    <div className="pt-4 flex justify-end">
                        <button onClick={handleSaveEdit} className="bg-rose-500 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-rose-600 transition-all flex items-center">
                             <Save className="w-4 h-4 mr-2"/> Guardar Cambios
                        </button>
                    </div>
                 </div>
              </div>
            ) : (
              /* Display Mode */
              <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-zinc-100 hover:shadow-md transition-shadow">
                {block.title && (
                  <h3 className="text-3xl font-serif font-bold text-zinc-900 mb-6 relative inline-block">
                    {block.title}
                    <span className="absolute -bottom-2 left-0 w-1/3 h-1 bg-rose-200 rounded-full"></span>
                  </h3>
                )}
                
                <div className={`grid gap-8 ${block.imageUrl ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
                     {/* Text Section */}
                     {block.text && (
                        <div className="prose prose-lg prose-rose max-w-none">
                            <p className="text-zinc-600 font-serif leading-loose text-lg whitespace-pre-wrap">
                                <RichText text={block.text} />
                            </p>
                        </div>
                     )}

                     {/* Image Section */}
                     {block.imageUrl && (
                         <div className="rounded-2xl overflow-hidden shadow-lg h-full max-h-[400px]">
                             <img src={block.imageUrl} alt={block.title || "Content"} className="w-full h-full object-cover" />
                         </div>
                     )}
                </div>

                {/* Files Section */}
                {block.files && block.files.length > 0 && (
                    <div className="mt-8 pt-8 border-t border-zinc-50">
                        <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">Documentos y Descargas</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {block.files.map((file, idx) => (
                                <a key={idx} href={file.url} className="flex items-center p-4 bg-zinc-50 rounded-xl hover:bg-rose-50 border border-zinc-100 hover:border-rose-100 transition-colors group">
                                    <div className="bg-white p-2 rounded-lg mr-3 shadow-sm group-hover:scale-110 transition-transform">
                                        <FileText className="w-5 h-5 text-rose-400"/>
                                    </div>
                                    <span className="text-sm font-bold text-zinc-700 truncate">{file.name}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                )}
              </div>
            )}
          </div>
        ))}

        {blocks.length === 0 && !isAdding && (
          <div className="text-center py-20 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
             <p className="text-zinc-400 font-serif italic text-xl">Aún no hay contenido en la fundación.</p>
          </div>
        )}
      </div>

      {/* Add New Block Section (Admin Only) */}
      {isAdmin && (
        <div className="pt-12 border-t border-zinc-100">
          {!isAdding ? (
            <button 
              onClick={() => { setIsAdding(true); resetForm(); }}
              className="w-full py-6 border-2 border-dashed border-zinc-300 rounded-[2rem] text-zinc-400 hover:text-zinc-600 hover:border-zinc-400 hover:bg-zinc-50 transition-all flex flex-col items-center justify-center gap-2 group"
            >
              <div className="bg-zinc-200 p-3 rounded-full group-hover:bg-zinc-300 transition-colors">
                <Plus className="w-6 h-6 text-zinc-500 group-hover:text-zinc-700" />
              </div>
              <span className="font-bold uppercase tracking-widest text-sm">Añadir Nuevo Bloque</span>
            </button>
          ) : (
            <div className="bg-zinc-900 p-8 md:p-10 rounded-[2.5rem] shadow-2xl text-white">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="text-2xl font-serif font-bold">Nuevo Bloque</h3>
                 <button onClick={() => setIsAdding(false)} className="bg-zinc-800 p-2 rounded-full hover:bg-zinc-700"><X className="w-5 h-5"/></button>
              </div>

              <div className="space-y-6">
                 <div>
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Título (Opcional)</label>
                    <input 
                      value={formTitle}
                      onChange={e => setFormTitle(e.target.value)}
                      className="w-full p-4 bg-zinc-800 rounded-2xl border border-zinc-700 focus:border-rose-500 outline-none text-white font-serif text-lg"
                      placeholder="Escribe un título..."
                    />
                 </div>

                 <div>
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Contenido de Texto</label>
                    <textarea 
                      value={formText}
                      onChange={e => setFormText(e.target.value)}
                      className="w-full p-4 bg-zinc-800 rounded-2xl border border-zinc-700 focus:border-rose-500 outline-none text-white font-serif h-40 resize-none leading-relaxed"
                      placeholder="Escribe aquí..."
                    />
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Imagen</label>
                        <div className="border-2 border-dashed border-zinc-700 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:bg-zinc-800/50 transition-colors min-h-[150px]">
                            {formImage ? (
                                <div className="relative w-full h-full">
                                    <img src={formImage} alt="Preview" className="w-full h-32 object-cover rounded-xl" />
                                    <button onClick={() => setFormImage('')} className="absolute top-2 right-2 bg-black/50 p-2 rounded-full text-white hover:bg-red-600"><Trash2 className="w-4 h-4"/></button>
                                </div>
                            ) : (
                                <label className="cursor-pointer flex flex-col items-center w-full h-full">
                                    <ImageIcon className="w-8 h-8 text-rose-500 mb-2" />
                                    <span className="font-bold text-white text-sm">Subir Imagen</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                </label>
                            )}
                        </div>
                     </div>

                     <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Archivos</label>
                        <div className="bg-zinc-800 rounded-2xl p-4 border border-zinc-700 min-h-[150px]">
                            <div className="space-y-2 mb-4">
                                {formFiles.map((file, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-zinc-900/50 p-2 rounded-lg">
                                        <span className="text-xs text-zinc-300 truncate max-w-[150px]">{file.name}</span>
                                        <button onClick={() => removeFile(idx)} className="text-zinc-500 hover:text-red-400"><X className="w-3 h-3"/></button>
                                    </div>
                                ))}
                            </div>
                            <label className="w-full py-2 border border-dashed border-zinc-600 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-400 cursor-pointer transition-colors text-xs font-bold">
                                <Plus className="w-3 h-3 mr-2"/> Adjuntar Archivo
                                <input type="file" className="hidden" onChange={handleFileUpload}/>
                            </label>
                        </div>
                     </div>
                 </div>

                 <div className="pt-4">
                    <button 
                      onClick={handleAddBlock}
                      className="w-full py-4 bg-rose-600 text-white rounded-2xl font-bold shadow-lg shadow-rose-900/30 hover:bg-rose-500 transition-all flex justify-center items-center"
                    >
                      <Plus className="w-5 h-5 mr-2" /> Crear Bloque
                    </button>
                 </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};