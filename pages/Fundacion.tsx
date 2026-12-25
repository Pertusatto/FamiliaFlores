
import React, { useState, useEffect } from 'react';
import { User, UserRole, FundacionBlock, FundacionFile, Partner, FundacionProject } from '../types';
import { mockService } from '../services/mockService';
import { Edit2, Trash2, Plus, Save, X, Image as ImageIcon, FileText, Paperclip, Layout, Upload, Handshake, Link as LinkIcon, Loader2, PenTool, Globe, Calendar, Filter } from 'lucide-react';
import { RichText } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';

interface FundacionProps {
  user: User;
}

export const Fundacion: React.FC<FundacionProps> = ({ user }) => {
  const [blocks, setBlocks] = useState<FundacionBlock[]>([]);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [projects, setProjects] = useState<FundacionProject[]>([]);
  
  // Filter State
  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');

  // Form State for Adding/Editing Block
  const [formTitle, setFormTitle] = useState('');
  const [formText, setFormText] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formFiles, setFormFiles] = useState<FundacionFile[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  // Form State for Projects
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState<Partial<FundacionProject>>({});

  // Form State for Adding Partner
  const [isAddingPartner, setIsAddingPartner] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerUrl, setPartnerUrl] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    try {
        const blocksData = await mockService.getFundacionBlocks();
        const partnersData = await mockService.getPartners();
        const projectsData = await mockService.getFundacionProjects();
        setBlocks(blocksData);
        setPartners(partnersData);
        setProjects(projectsData);
    } catch (err) {
        console.error('Error loading fundacion data:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este bloque?')) {
      try {
          await mockService.deleteFundacionBlock(id);
          refreshData();
      } catch (err) {
          console.error(err);
          alert('Error al eliminar el bloque.');
      }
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
      try {
          await mockService.updateFundacionBlock(updatedBlock);
          setEditingBlockId(null);
          refreshData();
      } catch (err) {
          console.error(err);
          alert('Error al guardar el bloque.');
      }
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

    try {
        await mockService.addFundacionBlock(newBlock);
        refreshData();
        setIsAdding(false);
        resetForm();
    } catch (err) {
        console.error(err);
        alert('Error al crear el bloque.');
    }
  };

  const resetForm = () => {
      setFormTitle('');
      setFormText('');
      setFormImage('');
      setFormFiles([]);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
          const url = await mockService.uploadFile(e.target.files[0]);
          setFormImage(url);
      } catch (err) {
          console.error(err);
          alert('Error al subir la imagen.');
      } finally {
          e.target.value = '';
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          try {
              const url = await mockService.uploadFile(file);
              const newFile: FundacionFile = {
                  name: file.name,
                  url: url
              };
              setFormFiles([...formFiles, newFile]);
          } catch (err) {
              console.error(err);
              alert('Error al subir el documento.');
          } finally {
              e.target.value = '';
          }
      }
  };

  const removeFile = (index: number) => {
      setFormFiles(formFiles.filter((_, i) => i !== index));
  };

  // --- Project Logic ---
  const handleProjectImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          try {
              const url = await mockService.uploadFile(e.target.files[0]);
              setProjectForm({ ...projectForm, imageUrl: url });
          } catch (err) {
              console.error(err);
              alert('Error al subir la imagen del proyecto.');
          } finally {
              e.target.value = '';
          }
      }
  };

  const handleSaveProject = async () => {
      if (!projectForm.title || !projectForm.description) return;
      const projectData: FundacionProject = {
          id: editingProjectId || Date.now().toString(),
          title: projectForm.title!,
          description: projectForm.description!,
          category: projectForm.category || 'General',
          status: projectForm.status || 'Planificado',
          imageUrl: projectForm.imageUrl,
          linkUrl: projectForm.linkUrl
      };

      try {
          if (editingProjectId) {
              await mockService.updateFundacionProject(projectData);
          } else {
              await mockService.addFundacionProject(projectData);
          }
          setIsAddingProject(false);
          setEditingProjectId(null);
          setProjectForm({});
          refreshData();
      } catch (err) {
          console.error(err);
          alert('Error al guardar el proyecto.');
      }
  };

  const handleDeleteProject = async (id: string) => {
      if (window.confirm('¿Eliminar proyecto?')) {
          try {
              await mockService.deleteFundacionProject(id);
              refreshData();
          } catch (err) {
              console.error(err);
              alert('Error al eliminar el proyecto.');
          }
      }
  };

  const startEditProject = (p: FundacionProject) => {
      setEditingProjectId(p.id);
      setProjectForm(p);
      setIsAddingProject(true);
  };

  const categories = ['TODOS', ...Array.from(new Set(projects.map(p => p.category)))];
  const filteredProjects = selectedCategory === 'TODOS' ? projects : projects.filter(p => p.category === selectedCategory);

  // --- Partner Logic ---
  const handlePartnerLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          setIsUploadingLogo(true);
          try {
              const url = await mockService.uploadFile(e.target.files[0]);
              setPartnerLogo(url);
          } catch (err) {
              console.error(err);
              alert('Error al subir el logo.');
          } finally {
              setIsUploadingLogo(false);
              e.target.value = '';
          }
      }
  };

  const handleAddPartner = async () => {
      if (!partnerName || !partnerLogo) return;
      try {
          await mockService.addPartner({
              id: Date.now().toString(),
              name: partnerName,
              logoUrl: partnerLogo,
              url: partnerUrl
          });
          setIsAddingPartner(false);
          setPartnerName('');
          setPartnerLogo('');
          setPartnerUrl('');
          refreshData();
      } catch (err) {
          console.error(err);
          alert('Error al añadir colaborador.');
      }
  };

  const handleDeletePartner = async (id: string) => {
      if (window.confirm("¿Eliminar este colaborador?")) {
          try {
              await mockService.deletePartner(id);
              refreshData();
          } catch (err) {
              console.error(err);
              alert('Error al eliminar colaborador.');
          }
      }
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

      {/* Main Blocks */}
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
                <div className="flex items-start justify-between gap-4 mb-6">
                  {block.title ? (
                    <h3 className="text-3xl font-serif font-bold text-zinc-900 relative inline-block">
                      {block.title}
                      <span className="absolute -bottom-2 left-0 w-1/3 h-1 bg-rose-200 rounded-full"></span>
                    </h3>
                  ) : <div />}
                  <ShareButton
                    variant="icon"
                    title={block.title || 'Fundación Flores'}
                    text={block.text || block.title || 'Fundación Flores'}
                    url={block.imageUrl || undefined}
                  />
                </div>
                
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

      {/* Projects Section */}
      <div className="pt-16 border-t border-zinc-100">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
              <div>
                  <h3 className="text-2xl font-serif font-bold text-zinc-900 flex items-center">
                      <PenTool className="w-6 h-6 mr-3 text-zinc-400"/> Proyectos Destacados
                  </h3>
                  <p className="text-zinc-500 text-sm mt-2">Iniciativas activas y futuras de la Fundación.</p>
              </div>
              {isAdmin && !isAddingProject && (
                  <button onClick={() => { setProjectForm({}); setEditingProjectId(null); setIsAddingProject(true); }} className="flex items-center text-xs font-bold bg-zinc-900 text-white px-4 py-3 rounded-full hover:bg-black transition-colors shadow-lg">
                      <Plus className="w-3 h-3 mr-1"/> Añadir Proyecto
                  </button>
              )}
          </div>

          {/* Filter Bar */}
          {categories.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
                  {categories.map(cat => (
                      <button 
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${selectedCategory === cat ? 'bg-rose-500 text-white shadow-md' : 'bg-white text-zinc-500 border border-zinc-200 hover:bg-zinc-50'}`}
                      >
                          {cat}
                      </button>
                  ))}
              </div>
          )}

          {/* Project Form */}
          {isAddingProject && (
              <div className="bg-zinc-50 p-8 rounded-[2rem] border border-zinc-200 mb-10 animate-in fade-in slide-in-from-top-4">
                  <div className="flex justify-between items-center mb-6">
                      <h4 className="font-bold text-zinc-800 text-lg">
                          {editingProjectId ? 'Editar Proyecto' : 'Nuevo Proyecto'}
                      </h4>
                      <button onClick={() => setIsAddingProject(false)} className="p-2 hover:bg-zinc-200 rounded-full text-zinc-500"><X size={20}/></button>
                  </div>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Título</label>
                          <input className="w-full p-3 rounded-xl border border-zinc-200 bg-white" value={projectForm.title || ''} onChange={e => setProjectForm({...projectForm, title: e.target.value})}/>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Categoría</label>
                              <input className="w-full p-3 rounded-xl border border-zinc-200 bg-white" placeholder="Ej. Restauración" value={projectForm.category || ''} onChange={e => setProjectForm({...projectForm, category: e.target.value})}/>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Estado</label>
                              <select className="w-full p-3 rounded-xl border border-zinc-200 bg-white" value={projectForm.status || ''} onChange={e => setProjectForm({...projectForm, status: e.target.value as any})}>
                                  <option value="Planificado">Planificado</option>
                                  <option value="Activo">Activo</option>
                                  <option value="Completado">Completado</option>
                              </select>
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Descripción</label>
                          <textarea className="w-full p-3 rounded-xl border border-zinc-200 bg-white h-24 resize-none" value={projectForm.description || ''} onChange={e => setProjectForm({...projectForm, description: e.target.value})}/>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Imagen (Opcional)</label>
                          <div className="flex items-center gap-4">
                              {projectForm.imageUrl && <img src={projectForm.imageUrl} className="w-16 h-16 rounded-lg object-cover bg-zinc-200"/>}
                              <label className="cursor-pointer px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm font-bold text-zinc-600 hover:bg-zinc-50">
                                  Subir Imagen
                                  <input type="file" className="hidden" accept="image/*" onChange={handleProjectImageUpload}/>
                              </label>
                          </div>
                      </div>
                      <div className="flex justify-end pt-4">
                          <button onClick={handleSaveProject} className="px-8 py-3 bg-zinc-900 text-white rounded-xl font-bold shadow-lg hover:bg-black transition-colors">Guardar Proyecto</button>
                      </div>
                  </div>
              </div>
          )}

          {/* Project Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map(project => (
                  <div key={project.id} className="group bg-white rounded-3xl border border-zinc-100 overflow-hidden shadow-sm hover:shadow-lg transition-all relative flex flex-col h-full">
                      <div className="h-48 bg-zinc-100 relative overflow-hidden">
                          {project.imageUrl ? (
                              <img src={project.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={project.title}/>
                          ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-300">
                                  <Layout size={40}/>
                              </div>
                          )}
                          <div className="absolute top-4 left-4 flex gap-2">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide bg-white/90 backdrop-blur-sm
                                  ${project.status === 'Activo' ? 'text-emerald-600' : project.status === 'Completado' ? 'text-zinc-500' : 'text-amber-600'}
                              `}>
                                  {project.status}
                              </span>
                          </div>
                          {isAdmin && (
                              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => startEditProject(project)} className="p-2 bg-white/90 rounded-full text-zinc-600 hover:text-zinc-900 shadow-sm"><Edit2 size={14}/></button>
                                  <button onClick={() => handleDeleteProject(project.id)} className="p-2 bg-white/90 rounded-full text-red-400 hover:text-red-600 shadow-sm"><Trash2 size={14}/></button>
                              </div>
                          )}
                      </div>
                      <div className="p-6 flex flex-col flex-1">
                          <span className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-2">{project.category}</span>
                          <h4 className="text-xl font-serif font-bold text-zinc-900 mb-3">{project.title}</h4>
                          <p className="text-sm text-zinc-500 leading-relaxed mb-4 flex-1">{project.description}</p>
                          <div className="mt-auto pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                              {project.linkUrl ? (
                                  <a href={project.linkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs font-bold text-zinc-800 hover:text-rose-600 transition-colors">
                                      Más Información <Globe size={12} className="ml-1"/>
                                  </a>
                              ) : <span />}
                              <ShareButton
                                  variant="icon"
                                  title={project.title}
                                  text={project.description}
                                  url={project.linkUrl || undefined}
                              />
                          </div>
                      </div>
                  </div>
              ))}
              {filteredProjects.length === 0 && !isAddingProject && (
                  <div className="col-span-full py-12 text-center text-zinc-400 italic bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">
                      No hay proyectos en esta categoría.
                  </div>
              )}
          </div>
      </div>

      {/* Partners Banner */}
      <div className="pt-16 border-t border-zinc-100">
          <div className="flex justify-between items-end mb-8">
              <div>
                  <h3 className="text-2xl font-serif font-bold text-zinc-900 flex items-center">
                      <Handshake className="w-6 h-6 mr-3 text-zinc-400"/> Colaboradores y Mecenas
                  </h3>
                  <p className="text-zinc-500 text-sm mt-2 max-w-lg">
                      Agradecemos el apoyo de las organizaciones y personas que hacen posible nuestra misión.
                  </p>
              </div>
              {isAdmin && !isAddingPartner && (
                  <button onClick={() => setIsAddingPartner(true)} className="flex items-center text-xs font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-600 px-4 py-2 rounded-full transition-colors">
                      <Plus className="w-3 h-3 mr-1"/> Añadir Colaborador
                  </button>
              )}
          </div>

          {/* Add Partner Form */}
          {isAddingPartner && (
              <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-200 mb-8 animate-in fade-in slide-in-from-top-2">
                  <h4 className="font-bold text-sm text-zinc-800 uppercase tracking-wide mb-4">Nuevo Colaborador</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div>
                          <input 
                              value={partnerName}
                              onChange={e => setPartnerName(e.target.value)}
                              placeholder="Nombre de la entidad..."
                              className="w-full p-3 rounded-xl border border-zinc-200 text-sm"
                          />
                      </div>
                      <div>
                          <input 
                              value={partnerUrl}
                              onChange={e => setPartnerUrl(e.target.value)}
                              placeholder="Sitio Web (opcional)..."
                              className="w-full p-3 rounded-xl border border-zinc-200 text-sm"
                          />
                      </div>
                      <div className="flex items-center gap-2">
                          <label className="flex-1 cursor-pointer bg-white border border-zinc-200 p-3 rounded-xl text-sm text-zinc-500 hover:bg-zinc-50 flex items-center justify-center relative overflow-hidden">
                              {isUploadingLogo ? <Loader2 className="w-4 h-4 animate-spin"/> : (partnerLogo ? <span className="text-emerald-500 font-bold">Logo subido</span> : <span className="flex items-center"><Upload className="w-4 h-4 mr-2"/> Subir Logo</span>)}
                              <input type="file" className="hidden" accept="image/*" onChange={handlePartnerLogoUpload} disabled={isUploadingLogo}/>
                          </label>
                          {partnerLogo && <img src={partnerLogo} className="w-10 h-10 rounded-full object-cover border border-zinc-200"/>}
                      </div>
                  </div>
                  <div className="flex justify-end gap-2">
                      <button onClick={() => setIsAddingPartner(false)} className="px-4 py-2 text-zinc-500 font-bold text-sm hover:text-zinc-800">Cancelar</button>
                      <button onClick={handleAddPartner} disabled={!partnerName || !partnerLogo} className="px-6 py-2 bg-zinc-900 text-white rounded-xl font-bold text-sm hover:bg-black disabled:opacity-50">Guardar</button>
                  </div>
              </div>
          )}

          {/* Partners Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {partners.map(partner => (
                  <div key={partner.id} className="group relative bg-white p-6 rounded-2xl border border-zinc-100 flex flex-col items-center justify-center hover:shadow-lg transition-all hover:-translate-y-1">
                      <div className="w-20 h-20 mb-4 flex items-center justify-center grayscale group-hover:grayscale-0 transition-all opacity-70 group-hover:opacity-100">
                          <img src={partner.logoUrl} alt={partner.name} className="max-w-full max-h-full object-contain"/>
                      </div>
                      <h5 className="font-bold text-zinc-800 text-xs text-center">{partner.name}</h5>
                      
                      {partner.url && (
                          <a href={partner.url} target="_blank" rel="noopener noreferrer" className="absolute inset-0 z-0" title={`Visitar ${partner.name}`}>
                              <span className="sr-only">Visitar</span>
                          </a>
                      )}

                      {/* Admin Delete */}
                      {isAdmin && (
                          <button 
                              onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleDeletePartner(partner.id); }}
                              className="absolute top-2 right-2 p-1.5 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors z-10"
                          >
                              <Trash2 size={14}/>
                          </button>
                      )}
                  </div>
              ))}
              {partners.length === 0 && !isAddingPartner && (
                  <div className="col-span-full py-8 text-center text-zinc-400 italic text-sm">
                      Aún no hay colaboradores registrados.
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};
