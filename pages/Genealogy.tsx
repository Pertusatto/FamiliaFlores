import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { dbService } from '../services/database';
import { TreeMember } from '../types';
import { Plus, Edit2, X, Save, UserPlus, Heart, Image as ImageIcon } from 'lucide-react';

export const Genealogy: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [members, setMembers] = useState<TreeMember[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editMember, setEditMember] = useState<Partial<TreeMember>>({});

  useEffect(() => {
    const unsubscribe = dbService.subscribeToTreeMembers(setMembers);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (members.length > 0) drawTree();
  }, [members, isEditing]);

  const getHierarchicalTree = (flatMembers: TreeMember[]) => {
      if (flatMembers.length === 0) return null;
      // Heuristic: Find oldest member without parents as root
      const sorted = [...flatMembers].sort((a,b) => (a.birthDate || '').localeCompare(b.birthDate || ''));
      const rootMember = sorted.find(m => !m.fatherId && !m.motherId) || sorted[0];

      const buildNode = (member: TreeMember): any => {
        const children = flatMembers.filter(m => m.fatherId === member.id || m.motherId === member.id);
        return {
          ...member,
          children: children.length > 0 ? children.map(buildNode) : undefined
        };
      };
      return buildNode(rootMember);
  };

  const drawTree = () => {
    if (!svgRef.current || members.length === 0) return;
    const width = 1000;
    const height = 700;

    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3.select(svgRef.current)
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .append("g")
      .attr("transform", "translate(60, 40)");

    // Define ClipPath for images
    const defs = svg.append("defs");
    defs.append("clipPath")
        .attr("id", "circle-clip")
        .append("circle")
        .attr("r", 28)
        .attr("cx", 0)
        .attr("cy", 0);

    const rootData = getHierarchicalTree(members);
    if (!rootData) return;
    
    // Adjust layout size to give more horizontal space for spouses
    const treeLayout = d3.tree<any>().size([height - 100, width - 300]);
    const root = d3.hierarchy(rootData);
    treeLayout(root);

    // LINKS
    svg.selectAll(".link")
      .data(root.links())
      .enter()
      .append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", "#e4e4e7") // zinc-200
      .attr("stroke-width", 1.5)
      .attr("d", d3.linkHorizontal()
        .x((d: any) => d.y)
        .y((d: any) => d.x) as any
      );

    const node = svg.selectAll(".node")
      .data(root.descendants())
      .enter()
      .append("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.y},${d.x})`);

    // --- MAIN MEMBER ---

    // Node Circle Background
    node.append("circle")
      .attr("r", 30)
      .style("fill", "white") 
      .style("stroke", "#f43f5e") // rose-500
      .style("stroke-width", 2)
      .style("cursor", "pointer")
      .on("click", (event, d: any) => handleNodeClick(d.data));

    // Image (if available)
    node.filter((d: any) => !!d.data.photoUrl)
        .append("image")
        .attr("href", (d: any) => d.data.photoUrl)
        .attr("x", -28)
        .attr("y", -28)
        .attr("width", 56)
        .attr("height", 56)
        .attr("clip-path", "url(#circle-clip)")
        .style("cursor", "pointer")
        .on("click", (event, d: any) => handleNodeClick(d.data));

    // Initials (if no image)
    node.filter((d: any) => !d.data.photoUrl)
      .append("text")
      .attr("dy", 6)
      .attr("text-anchor", "middle")
      .text((d: any) => (d.data.name || '?').substring(0,2).toUpperCase())
      .style("fill", "#18181b") // zinc-900
      .style("font-size", "14px")
      .style("font-family", "serif")
      .style("font-weight", "bold")
      .style("pointer-events", "none");

    // Name Label
    node.append("text")
      .attr("dy", 48)
      .attr("x", 0)
      .style("text-anchor", "middle")
      .text((d: any) => (d.data.name || '').split(' ')[0]) // Just first name for space
      .style("font-family", "'Playfair Display', serif")
      .style("font-size", "14px")
      .style("font-weight", "bold")
      .style("fill", "#18181b"); 

    // --- SPOUSE (If exists) ---
    // Look up spouse from members list
    const spouseNodes = node.filter((d: any) => !!d.data.spouseId && d.data.spouseId !== d.parent?.data?.id); 

    // Draw Connector Line
    spouseNodes.append("line")
        .attr("x1", 30)
        .attr("y1", 0)
        .attr("x2", 70) // 40px gap
        .attr("y2", 0)
        .style("stroke", "#fb7185") // rose-400
        .style("stroke-width", 2);

    const spouseGroup = spouseNodes.append("g")
        .attr("transform", "translate(100, 0)"); // Shift 100px right

    // Spouse Circle
    spouseGroup.append("circle")
      .attr("r", 30)
      .style("fill", "white")
      .style("stroke", "#fb7185")
      .style("stroke-width", 2)
      .style("cursor", "pointer")
      .on("click", (event, d: any) => {
         const spouse = members.find(m => m.id === d.data.spouseId);
         if(spouse) handleNodeClick(spouse);
      });

    // Spouse Image (Trickier because D3 data is bound to main node. We need to fetch spouse details manually inside D3 loop, or rely on side-effect)
    spouseGroup.each(function(d: any) {
        const spouse = members.find(m => m.id === d.data.spouseId);
        const g = d3.select(this);
        
        if (spouse) {
            if (spouse.photoUrl) {
                g.append("image")
                .attr("href", spouse.photoUrl)
                .attr("x", -28)
                .attr("y", -28)
                .attr("width", 56)
                .attr("height", 56)
                .attr("clip-path", "url(#circle-clip)")
                .on("click", () => handleNodeClick(spouse));
            } else {
                g.append("text")
                .attr("dy", 6)
                .attr("text-anchor", "middle")
                .text((spouse.name || '?').substring(0,2).toUpperCase())
                .style("fill", "#18181b")
                .style("font-size", "14px")
                .style("font-family", "serif")
                .style("font-weight", "bold")
                .style("pointer-events", "none");
            }
            // Spouse Name
            g.append("text")
            .attr("dy", 48)
            .attr("text-anchor", "middle")
            .text((spouse.name || '').split(' ')[0])
            .style("font-family", "'Playfair Display', serif")
            .style("font-size", "14px")
            .style("font-weight", "bold")
            .style("fill", "#52525b");
        }
    });

  };

  const handleNodeClick = (member: TreeMember) => {
    setEditMember(member);
    setIsEditing(true);
  };

  const handleAddNew = () => {
    setEditMember({});
    setIsEditing(true);
  };

  const handleAddChild = () => {
    if(!editMember.id) return;
    const parentId = editMember.id;
    setEditMember({
        fatherId: parentId 
    });
  }

  const handleAddSpouse = () => {
    if(!editMember.id) return;
    const spouseId = editMember.id;
    setEditMember({
        spouseId: spouseId
    });
  }

  const handleSaveMember = async () => {
    if(!editMember.name) return;
    
    if(editMember.id) {
        await dbService.updateTreeMember(editMember);
    } else {
        await dbService.addTreeMember(editMember);
    }
    setIsEditing(false);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = URL.createObjectURL(e.target.files[0]);
      setEditMember({...editMember, photoUrl: url});
    }
  };

  return (
    <div className="h-full flex flex-col p-6">
       <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-4xl font-serif font-bold text-zinc-900">Árbol Genealógico</h2>
            <p className="text-zinc-400 mt-1">Nuestras raíces y enlaces.</p>
          </div>
          <button onClick={handleAddNew} className="bg-zinc-900 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center transition-colors">
             <Plus className="w-4 h-4 mr-2"/> Añadir
          </button>
       </div>

       <div className="flex-1 bg-white rounded-[2.5rem] border border-zinc-100 shadow-sm overflow-auto relative">
         <svg ref={svgRef} className="w-full h-full min-w-[1000px] min-h-[700px]"></svg>
         <div className="absolute bottom-6 right-6 text-xs text-zinc-400 bg-zinc-50/80 p-3 rounded-xl backdrop-blur-sm pointer-events-none">
            Click en un nodo para ver detalles
         </div>
       </div>

       {isEditing && (
         <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white rounded-[2rem] p-10 max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh]">
               <div className="flex justify-between items-center mb-8 border-b border-zinc-100 pb-4">
                  <h3 className="text-3xl font-serif font-bold text-zinc-900">{editMember.name || 'Nuevo Miembro'}</h3>
                  <button onClick={() => setIsEditing(false)} className="text-zinc-400 hover:text-zinc-800 p-2"><X/></button>
               </div>
               
               {/* Quick Add Buttons if editing existing member */}
               {editMember.id && (
                   <div className="flex gap-3 mb-6">
                       <button onClick={handleAddChild} className="flex-1 py-3 bg-rose-50 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-center hover:bg-rose-100 transition-colors"><UserPlus className="w-4 h-4 mr-2"/> Añadir Hijo</button>
                       <button onClick={handleAddSpouse} className="flex-1 py-3 bg-rose-50 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-center hover:bg-rose-100 transition-colors"><Heart className="w-4 h-4 mr-2"/> Añadir Cónyuge</button>
                   </div>
               )}

               <div className="space-y-6">
                  {/* Avatar Upload */}
                  <div className="flex items-center space-x-6">
                      <div className="w-20 h-20 rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden border border-zinc-200">
                          {editMember.photoUrl ? (
                              <img src={editMember.photoUrl} className="w-full h-full object-cover"/>
                          ) : (
                              <span className="text-zinc-300 font-serif text-2xl font-bold">{editMember.name?.[0]}</span>
                          )}
                      </div>
                      <label className="cursor-pointer bg-zinc-900 text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-black transition-colors flex items-center">
                          <ImageIcon className="w-3 h-3 mr-2"/> Subir Foto
                          <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload}/>
                      </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Nombre</label>
                       <input className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200" value={editMember.name || ''} onChange={e => setEditMember({...editMember, name: e.target.value})}/>
                     </div>
                     <div>
                       <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Lugar Nacimiento</label>
                       <input className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200" value={editMember.birthPlace || ''} onChange={e => setEditMember({...editMember, birthPlace: e.target.value})}/>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Fecha Nacimiento</label>
                       <input type="date" className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200" value={editMember.birthDate || ''} onChange={e => setEditMember({...editMember, birthDate: e.target.value})}/>
                     </div>
                     <div>
                       <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Fecha Fallecimiento</label>
                       <input type="date" className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200" value={editMember.deathDate || ''} onChange={e => setEditMember({...editMember, deathDate: e.target.value})}/>
                     </div>
                  </div>

                  <div>
                     <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Lugar Fallecimiento</label>
                     <input className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200" value={editMember.deathPlace || ''} onChange={e => setEditMember({...editMember, deathPlace: e.target.value})}/>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Biografía</label>
                    <textarea className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200 h-24" value={editMember.description || ''} onChange={e => setEditMember({...editMember, description: e.target.value})}/>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Padre</label>
                        <select className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200 text-sm" value={editMember.fatherId || ''} onChange={e => setEditMember({...editMember, fatherId: e.target.value})}>
                           <option value="">Ninguno</option>
                           {members.filter(m => m.id !== editMember.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Madre</label>
                        <select className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200 text-sm" value={editMember.motherId || ''} onChange={e => setEditMember({...editMember, motherId: e.target.value})}>
                           <option value="">Ninguno</option>
                           {members.filter(m => m.id !== editMember.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </div>
                  </div>
                  
                   <div>
                        <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Cónyuge</label>
                        <select className="w-full p-4 bg-zinc-50 rounded-2xl border-none focus:ring-2 focus:ring-zinc-200 text-sm" value={editMember.spouseId || ''} onChange={e => setEditMember({...editMember, spouseId: e.target.value})}>
                           <option value="">Ninguno</option>
                           {members.filter(m => m.id !== editMember.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </div>
               </div>

               <div className="mt-10 flex justify-end">
                  <button onClick={handleSaveMember} className="bg-zinc-900 text-white px-10 py-4 rounded-full font-bold shadow-lg hover:bg-black flex items-center transition-transform hover:scale-105">
                    <Save className="w-4 h-4 mr-2"/> Guardar
                  </button>
               </div>
            </div>
         </div>
       )}
    </div>
  );
};