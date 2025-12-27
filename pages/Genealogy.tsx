import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { mockService } from '../services/mockService';
import { TreeMember, MediaItem, MediaType, HistoricalEvent, EventType, Post, MediaFolder, FolderCategory } from '../types';
import { GoogleGenAI } from '@google/genai';
import { Plus, Edit2, X, Save, UserPlus, Heart, Image as ImageIcon, Calendar, MapPin, Users, ZoomIn, ZoomOut, ChevronRight, ChevronLeft, Clock, GitBranch, Search, MessageSquare, Sparkles, Send, Video, FileText, Camera, Trash2, Link as LinkIcon, Upload, Loader2, Baby, Paperclip, ArrowUp, ArrowDown, Filter, List, PlayCircle, RefreshCw } from 'lucide-react';

export const Genealogy: React.FC = () => {
  const [viewMode, setViewMode] = useState<'TREE' | 'TIMELINE' | 'DIRECTORY'>('TREE');
  
  // -- Tree State --
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [members, setMembers] = useState<TreeMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<TreeMember>>({});
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity.translate(60, 40).scale(1));
  
  // -- Linking & Editing State --
  const [connectionMode, setConnectionMode] = useState<{ type: 'SPOUSE' | 'CHILD' | 'FATHER' | 'MOTHER', sourceId: string } | null>(null);
  const [linkSearchTerm, setLinkSearchTerm] = useState('');
  const [selectedChildrenForLink, setSelectedChildrenForLink] = useState<string[]>([]);
  
  // Data State for details
  const [allMedia, setAllMedia] = useState<MediaItem[]>([]);
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [editorMedia, setEditorMedia] = useState<MediaItem[]>([]); 

  // -- Member Detail View State --
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'GALLERY'>('PROFILE');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // -- Presentation / Slideshow State --
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [presentationImages, setPresentationImages] = useState<string[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPresentationFinished, setIsPresentationFinished] = useState(false);

  // -- Timeline State --
  const [showVelezHistory, setShowVelezHistory] = useState(false);
  const [showSpainHistory, setShowSpainHistory] = useState(false);
  const [historicalEvents, setHistoricalEvents] = useState<HistoricalEvent[]>([]);
  const [timelineSearch, setTimelineSearch] = useState('');
  
  // -- AI Context State --
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);

  // -- Table State --
  const [tableSearch, setTableSearch] = useState(''); // Global search
  const [sortConfig, setSortConfig] = useState<{ key: keyof TreeMember; direction: 'asc' | 'desc' }>({ key: 'birthDate', direction: 'asc' });
  const [filters, setFilters] = useState({
      name: '',
      birthDate: '',
      birthPlace: '',
      deathDate: ''
  });

  useEffect(() => {
    refreshData();
  }, []);

  // Update editor media when editing starts or allMedia changes
  useEffect(() => {
      if (isEditing && editForm.id) {
          const memberMedia = allMedia.filter(m => m.taggedMemberIds?.includes(editForm.id!));
          setEditorMedia(memberMedia);
          
          if (selectedChildrenForLink.length === 0 && members.length > 0) {
             const children = members.filter(m => m.fatherId === editForm.id || m.motherId === editForm.id);
             if (children.length > 0) {
                 setSelectedChildrenForLink(children.map(c => c.id));
             }
          }
      }
  }, [isEditing, allMedia, members]);

  // Reset states when selection changes
  useEffect(() => {
      if(selectedMemberId) {
          setActiveTab('PROFILE');
          setLightboxIndex(null);
          setIsPresentationMode(false);
      }
  }, [selectedMemberId]);

  // Slideshow Logic
  useEffect(() => {
      let interval: any;
      if (isPresentationMode && !isPresentationFinished && presentationImages.length > 0) {
          interval = setInterval(() => {
              setCurrentSlideIndex(prev => {
                  if (prev + 1 >= presentationImages.length) {
                      setIsPresentationFinished(true);
                      return prev;
                  }
                  return prev + 1;
              });
          }, 4000); // 4 seconds per slide
      }
      return () => clearInterval(interval);
  }, [isPresentationMode, isPresentationFinished, presentationImages]);

  const refreshData = async () => {
    const mems = await mockService.getTreeMembers();
    const history = await mockService.getHistoricalEvents();
    const media = await mockService.getAllMedia();
    const posts = await mockService.getPosts();

    setMembers(mems);
    setHistoricalEvents(history);
    setAllMedia(media);
    setAllPosts(posts);
  };

  useEffect(() => {
    if (viewMode === 'TREE' && members.length > 0) {
      drawTree();
    }
  }, [members, viewMode]);

  const selectedMember = useMemo(() => 
    members.find(m => m.id === selectedMemberId), 
  [selectedMemberId, members]);

  const formatDate = (dateStr?: string) => {
      if (!dateStr) return '';
      try {
          if (dateStr.length === 4) return dateStr;
          const date = new Date(dateStr);
          if (isNaN(date.getTime())) return dateStr;
          return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
      } catch {
          return dateStr;
      }
  };

  const startPresentation = () => {
      if (!selectedMember) return;
      
      const images: string[] = [];
      if (selectedMember.photoUrl) images.push(selectedMember.photoUrl);
      
      const tagged = allMedia
          .filter(m => m.taggedMemberIds?.includes(selectedMember.id) && m.type === MediaType.PHOTO)
          .map(m => m.url);
      
      images.push(...tagged);
      
      if (images.length === 0) {
          alert("No hay imágenes disponibles para la presentación.");
          return;
      }

      setPresentationImages(images);
      setCurrentSlideIndex(0);
      setIsPresentationFinished(false);
      setIsPresentationMode(true);
  };

  // --- D3 DRAWING LOGIC (Tree View) ---
  const drawTree = async () => {
    if (!svgRef.current || !wrapperRef.current) return;
    
    // Fetch hierarchical tree
    const rootData = await mockService.getHierarchicalTree();

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); 

    const g = svg.append("g")
        .attr("transform", zoomTransform.toString());

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 2])
      .on("zoom", (event) => {
        g.attr("transform", event.transform.toString());
        setZoomTransform(event.transform);
      });

    svg.call(zoom)
       .call(zoom.transform, zoomTransform); 

    const defs = svg.append("defs");
    defs.append("clipPath")
        .attr("id", "avatar-clip")
        .append("circle")
        .attr("r", 28)
        .attr("cx", 0)
        .attr("cy", 0);
    
    // Track rendered IDs to identify orphans
    const renderedIds = new Set<string>();
    let maxTreeY = 0;

    if(rootData) {
        const treeLayout = d3.tree<any>().nodeSize([120, 380]);
        const root = d3.hierarchy(rootData);
        treeLayout(root);

        // Collect primary nodes (nodes explicitly in the tree hierarchy)
        const hierarchyIds = new Set<string>();
        root.descendants().forEach((d: any) => {
            if (d.data.id !== 'VIRTUAL_ROOT') {
                hierarchyIds.add(d.data.id);
                renderedIds.add(d.data.id); // Mark as rendered
                if (d.x > maxTreeY) maxTreeY = d.x;
            }
        });

        // Add sidecar spouses to renderedIds so they don't appear in "Others"
        root.descendants().forEach((d: any) => {
            if (d.data.id !== 'VIRTUAL_ROOT' && d.data.spouseId) {
                // If spouse is NOT a primary node elsewhere, they are rendered as a sidecar here
                if (!hierarchyIds.has(d.data.spouseId)) {
                    renderedIds.add(d.data.spouseId);
                }
            }
        });

        const links = root.links().filter((d: any) => d.source.data.id !== 'VIRTUAL_ROOT');
        const nodes = root.descendants().filter((d: any) => d.data.id !== 'VIRTUAL_ROOT');

        const xOffset = 380; 

        // Links
        g.selectAll(".link")
        .data(links)
        .enter()
        .append("path")
        .attr("class", "link")
        .attr("fill", "none")
        .attr("stroke", "#e4e4e7") 
        .attr("stroke-width", 2)
        .attr("d", (d: any) => {
            const sourceY = d.source.y - xOffset;
            const targetY = d.target.y - xOffset;

            // Check for sidecar attachment to adjust source X/Y
            const spouseId = d.source.data.spouseId;
            const hasRenderedSpouse = !!spouseId && !hierarchyIds.has(spouseId);

            const sX = sourceY + 220; 
            const sY = hasRenderedSpouse ? d.source.x + 35 : d.source.x; 
            const tX = targetY - 30; 
            const tY = d.target.x;
            return `M ${sX} ${sY} C ${(sX + tX) / 2} ${sY}, ${(sX + tX) / 2} ${tY}, ${tX} ${tY}`;
        });

        // Nodes
        const node = g.selectAll(".node")
        .data(nodes)
        .enter()
        .append("g")
        .attr("class", "node")
        .attr("transform", (d: any) => `translate(${d.y - xOffset},${d.x})`)
        .style("cursor", "pointer")
        .on("click", (event, d: any) => handleSelectMember(d.data.id));

        renderNode(node, hierarchyIds);
    }

    // --- RENDER UNAFFILIATED MEMBERS (Others) ---
    const unaffiliated = members.filter(m => !renderedIds.has(m.id));
    
    if (unaffiliated.length > 0) {
        const startY = maxTreeY + 200;
        const nodesPerRow = 3;
        const rowHeight = 120;
        const colWidth = 380;

        g.append("text")
            .attr("x", 0)
            .attr("y", startY - 60)
            .text("Otros") 
            .style("font-family", "serif")
            .style("font-size", "18px")
            .style("font-weight", "bold")
            .style("fill", "#a1a1aa");

        const orphanNodes = g.selectAll(".node-orphan")
            .data(unaffiliated)
            .enter()
            .append("g")
            .attr("class", "node node-orphan")
            .attr("transform", (d, i) => {
                const row = Math.floor(i / nodesPerRow);
                const col = i % nodesPerRow;
                return `translate(${col * colWidth}, ${startY + row * rowHeight})`;
            })
            .style("cursor", "pointer")
            .on("click", (event, d: any) => handleSelectMember(d.id));

        renderNodeSelection(orphanNodes);
    }

    // Center Graph
    setTimeout(() => {
        if (!wrapperRef.current || !svgRef.current) return;
        try {
            const bounds = (g.node() as SVGGElement).getBBox();
            const parent = wrapperRef.current.getBoundingClientRect();
            if (bounds.width === 0 || bounds.height === 0) return;

            const fullWidth = parent.width;
            const fullHeight = parent.height; // Height of SVG container (e.g., 500px)
            
            const scale = Math.min(1, 0.9 / Math.max(bounds.width / fullWidth, bounds.height / fullHeight));
            const x = (fullWidth - scale * bounds.width) / 2 - scale * bounds.x;
            const y = (fullHeight - scale * bounds.height) / 2 - scale * bounds.y; 

            const transform = d3.zoomIdentity.translate(x, y).scale(scale);
            
            svg.transition().duration(750).call(zoom.transform, transform);
        } catch (e) {
            console.error("Error centering tree", e);
        }
    }, 100);
  };

  const renderNode = (selection: d3.Selection<any, any, any, any>, hierarchyIds?: Set<string>) => {
      renderNodeSelection(selection);

      // Spouse Sidecar Logic
      const nodesWithSpouse = selection.filter((d: any) => {
          if (!d.data.spouseId || d.data.spouseId === d.parent?.data?.id) return false;
          // IMPORTANT: If spouse is a primary node elsewhere in the forest, DO NOT draw as sidecar to avoid duplication.
          // However, if the user specifically requested newly added spouses to be below, sidecar is the way.
          // The issue arises when a spouse is ALSO a root of another tree or a child of someone else.
          if (hierarchyIds && hierarchyIds.has(d.data.spouseId)) return false;
          return true;
      });

      nodesWithSpouse.append("line")
          .attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 70)
          .attr("stroke", "#e4e4e7").attr("stroke-width", 2).attr("stroke-dasharray", "4 4").lower();

      const spouseGroup = nodesWithSpouse.append("g").attr("transform", "translate(0, 70)");
      
      spouseGroup.each(function(d: any) {
          const spouse = members.find(m => m.id === d.data.spouseId);
          const gSpouse = d3.select(this); 
          if (spouse) {
              // Spouse Box
              gSpouse.append("rect").attr("x", -30).attr("y", -30).attr("width", 250).attr("height", 60).attr("rx", 30)
              .attr("fill", "#fff1f2").attr("stroke", "#fb7185").attr("stroke-width", 1)
              .style("cursor", "pointer")
              .on("click", (e) => { e.stopPropagation(); handleSelectMember(spouse.id); });

              if (spouse.photoUrl) {
                  gSpouse.append("image").attr("href", spouse.photoUrl).attr("x", -28).attr("y", -28).attr("width", 56).attr("height", 56)
                  .attr("clip-path", "url(#avatar-clip)").style("pointer-events", "none");
              } else {
                   gSpouse.append("text").attr("dy", 6).attr("text-anchor", "middle").text(spouse.name.substring(0,2).toUpperCase())
                  .style("fill", "#be123c").style("font-size", "14px").style("font-weight", "bold").style("pointer-events", "none");
              }
              gSpouse.append("text").attr("dx", 40).attr("dy", 5).text(spouse.name).style("font-family", "'Lato', sans-serif").style("font-size", "14px").style("fill", "#881337").style("font-weight", "bold").style("pointer-events", "none");
              
              gSpouse.append("text").attr("dx", 40).attr("dy", 20)
                  .text(() => {
                      const b = formatDate(spouse.birthDate);
                      const dd = formatDate(spouse.deathDate);
                      return b ? (dd ? `${b} - ${dd}` : `n. ${b}`) : '';
                  })
                  .style("font-family", "'Lato', sans-serif").style("font-size", "10px").style("fill", "#fb7185").style("pointer-events", "none");
          }
      });
  };

  // Helper to render standard node visuals
  const renderNodeSelection = (selection: d3.Selection<any, any, any, any>) => {
      // Data access might differ (d vs d.data)
      const getData = (d: any) => d.data || d; 

      selection.append("rect")
      .attr("x", -30).attr("y", -30).attr("width", 250).attr("height", 60).attr("rx", 30)
      .attr("fill", "white")
      .attr("stroke", (d: any) => getData(d).id === selectedMemberId ? "#f43f5e" : "#e4e4e7")
      .attr("stroke-width", (d: any) => getData(d).id === selectedMemberId ? 3 : 1)
      .style("filter", "drop-shadow(0 4px 6px rgb(0 0 0 / 0.05))");

      selection.append("circle")
      .attr("r", 28).attr("fill", "white").attr("stroke", "#f43f5e").attr("stroke-width", 2);

      selection.filter((d: any) => !!getData(d).photoUrl)
        .append("image")
        .attr("href", (d: any) => getData(d).photoUrl)
        .attr("x", -28).attr("y", -28).attr("width", 56).attr("height", 56)
        .attr("clip-path", "url(#avatar-clip)");

      selection.filter((d: any) => !getData(d).photoUrl)
        .append("text").attr("dy", 6).attr("text-anchor", "middle")
        .text((d: any) => getData(d).name.substring(0,2).toUpperCase())
        .style("fill", "#18181b").style("font-size", "14px").style("font-family", "serif").style("font-weight", "bold");

      selection.append("text")
      .attr("dx", 40).attr("dy", 5)
      .text((d: any) => getData(d).name)
      .style("font-family", "'Lato', sans-serif").style("font-size", "14px").style("font-weight", "bold").style("fill", "#18181b");
      
      selection.append("text")
      .attr("dx", 40).attr("dy", 20)
      .text((d: any) => {
         const data = getData(d);
         const b = formatDate(data.birthDate);
         const dd = formatDate(data.deathDate);
         return b ? (dd ? `${b} - ${dd}` : `n. ${b}`) : '';
      })
      .style("font-family", "'Lato', sans-serif").style("font-size", "10px").style("fill", "#71717a");
  }

  // --- SORT & FILTER LOGIC ---
  const handleSort = (key: keyof TreeMember) => {
      setSortConfig(current => ({
          key,
          direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
      }));
  };

  const getSortedAndFilteredMembers = () => {
      return members
          .filter(m => {
              const globalMatch = !tableSearch || 
                  m.name.toLowerCase().includes(tableSearch.toLowerCase()) || 
                  (m.birthPlace && m.birthPlace.toLowerCase().includes(tableSearch.toLowerCase()));
              
              const nameMatch = !filters.name || m.name.toLowerCase().includes(filters.name.toLowerCase());
              const birthDateMatch = !filters.birthDate || (m.birthDate && m.birthDate.includes(filters.birthDate));
              const birthPlaceMatch = !filters.birthPlace || (m.birthPlace && m.birthPlace.toLowerCase().includes(filters.birthPlace.toLowerCase()));
              const deathDateMatch = !filters.deathDate || (m.deathDate && m.deathDate.includes(filters.deathDate));

              return globalMatch && nameMatch && birthDateMatch && birthPlaceMatch && deathDateMatch;
          })
          .sort((a, b) => {
              const key = sortConfig.key;
              const valA = a[key];
              const valB = b[key];

              if (!valA && !valB) return 0;
              if (!valA) return 1;
              if (!valB) return -1;

              // Name fallback for stable sort
              const compareResult = valA.toString().localeCompare(valB.toString());
              
              if (compareResult !== 0) {
                  return sortConfig.direction === 'asc' ? compareResult : -compareResult;
              }
              return a.name.localeCompare(b.name);
          });
  };

  // --- MEMBER MANAGEMENT ---
  const handleSelectMember = (id: string) => {
    setSelectedMemberId(id);
    setIsEditing(false);
  };

  const handleEditMember = (member: TreeMember) => {
      setSelectedMemberId(member.id);
      setEditForm({ ...member });
      
      const children = members.filter(m => m.fatherId === member.id || m.motherId === member.id);
      setSelectedChildrenForLink(children.map(c => c.id));
      
      setIsEditing(true);
  };

  const handleAddNew = (initialData: Partial<TreeMember> = {}, initialChildrenIds: string[] = []) => {
    const newId = Date.now().toString(); 
    setEditForm({ id: newId, ...initialData });
    setSelectedChildrenForLink(initialChildrenIds);
    setEditorMedia([]);
    setSelectedMemberId(null); 
    setIsEditing(true); 
    setConnectionMode(null); 
  };
  
  const handleEditCurrent = () => {
    if (selectedMember) {
        handleEditMember(selectedMember);
    }
  };

  const handleSave = async () => {
    if (!editForm.name) return;
    
    const newMember = editForm as TreeMember;
    const exists = members.find(m => m.id === editForm.id);

    if (exists && exists.name !== newMember.name) {
        const folders = await mockService.getFolders();
        for (const folder of folders) {
            let changed = false;
            if (folder.name === exists.name) {
                folder.name = newMember.name;
                changed = true;
            }
            if (folder.tags && folder.tags.includes(exists.name)) {
                folder.tags = folder.tags.map(t => t === exists.name ? newMember.name : t);
                changed = true;
            }
            if (changed) {
                await mockService.updateFolder(folder);
            }
        }
    }

    if (exists) {
        await mockService.updateTreeMember(newMember);
        if (newMember.spouseId) {
            const spouse = members.find(m => m.id === newMember.spouseId);
            if(spouse && spouse.spouseId !== newMember.id) await mockService.updateTreeMember({...spouse, spouseId: newMember.id});
        }
    } else {
        await mockService.addTreeMember(newMember);
        if (newMember.spouseId) {
            const spouse = members.find(m => m.id === newMember.spouseId);
            if(spouse) await mockService.updateTreeMember({...spouse, spouseId: newMember.id});
        }
    }

    if (newMember.gender) {
        const currentChildren = members.filter(m => (newMember.gender === 'MALE' ? m.fatherId === newMember.id : m.motherId === newMember.id));
        
        for (const child of currentChildren) {
             if (!selectedChildrenForLink.includes(child.id)) {
                 const update = { ...child };
                 if (newMember.gender === 'MALE') update.fatherId = undefined;
                 else update.motherId = undefined;
                 await mockService.updateTreeMember(update);
             }
        }

        for (const childId of selectedChildrenForLink) {
             const child = members.find(m => m.id === childId);
             if (child) {
                 const update = { ...child };
                 if (newMember.gender === 'MALE') update.fatherId = newMember.id;
                 else update.motherId = newMember.id;
                 await mockService.updateTreeMember(update);
             }
        }
    }
    
    await refreshData();
    setSelectedMemberId(newMember.id);
    setIsEditing(false);
  };

  const handleLinkExisting = async (targetId: string) => {
      if (!connectionMode) return;

      const sourceMember = members.find(m => m.id === connectionMode.sourceId);
      const targetMember = members.find(m => m.id === targetId);

      if (!sourceMember || !targetMember) return;

      if (connectionMode.type === 'SPOUSE') {
          await mockService.updateTreeMember({ ...sourceMember, spouseId: targetId });
          await mockService.updateTreeMember({ ...targetMember, spouseId: sourceMember.id });
      } else if (connectionMode.type === 'CHILD') {
          if (sourceMember.gender === 'MALE') {
             await mockService.updateTreeMember({ ...targetMember, fatherId: sourceMember.id });
          } else {
             await mockService.updateTreeMember({ ...targetMember, motherId: sourceMember.id });
          }
      } else if (connectionMode.type === 'FATHER') {
          await mockService.updateTreeMember({ ...sourceMember, fatherId: targetId });
      } else if (connectionMode.type === 'MOTHER') {
          await mockService.updateTreeMember({ ...sourceMember, motherId: targetId });
      }

      await refreshData();
      setConnectionMode(null);
  };

  const handleDelete = async (id?: string) => {
      const targetId = id || editForm.id;
      if(!targetId) return;
      if(window.confirm("¿Estás seguro de que quieres eliminar a este miembro del árbol? Esto eliminará sus conexiones.")) {
          await mockService.deleteTreeMember(targetId);
          await refreshData();
          setSelectedMemberId(null);
          setIsEditing(false);
      }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = await mockService.uploadFile(e.target.files[0]);
      setEditForm({...editForm, photoUrl: url});
    }
  };

  const processMediaUpload = async (file: File, memberId: string) => {
     const url = await mockService.uploadFile(file);
             
     const folders = await mockService.getFolders();
     let targetFolder = folders.find(f => f.name === "Miembros de la familia");
     
     if (!targetFolder) {
         const newFolder: MediaFolder = {
             id: Date.now().toString(),
             name: "Miembros de la familia",
             category: FolderCategory.GENERAL,
             description: "Carpeta automática para fotos de perfil y documentos personales.",
             createdAt: new Date().toISOString(),
             uploaderId: "SYSTEM"
         };
         await mockService.addFolder(newFolder);
         targetFolder = newFolder;
     }

     let type = MediaType.PHOTO;
     if (file.type.startsWith('video')) type = MediaType.VIDEO;
     if (file.type.includes('pdf')) type = MediaType.DOCUMENT;

     const newItem: MediaItem = {
         id: Date.now().toString() + Math.random().toString(),
         type: type,
         url: url,
         title: file.name,
         description: `Documento de ${members.find(m=>m.id === memberId)?.name || 'Miembro'}`,
         folderId: targetFolder.id,
         uploaderId: "SYSTEM",
         taggedMemberIds: [memberId],
         createdAt: new Date().toISOString()
     };
     
     await mockService.addMedia(newItem);
     return newItem;
  };

  const handlePersonalMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
     if (e.target.files && e.target.files[0] && selectedMemberId) {
         setIsUploadingMedia(true);
         try {
             await processMediaUpload(e.target.files[0], selectedMemberId);
             await refreshData();
         } catch (err) {
             console.error("Upload failed", err);
         } finally {
             setIsUploadingMedia(false);
         }
     }
  };

  const handleEditorMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && editForm.id) {
          setIsUploadingMedia(true);
          try {
              const newItems = [];
              for (let i = 0; i < e.target.files.length; i++) {
                  const item = await processMediaUpload(e.target.files[i], editForm.id);
                  newItems.push(item);
              }
              await refreshData();
              setEditorMedia(prev => [...prev, ...newItems]);
          } catch(err) {
              console.error("Editor upload failed", err);
          } finally {
              setIsUploadingMedia(false);
          }
      }
  };

  const handleAddChildLink = (childId: string) => {
      if (childId && !selectedChildrenForLink.includes(childId)) {
          setSelectedChildrenForLink([...selectedChildrenForLink, childId]);
      }
  };

  const handleRemoveChildLink = (childId: string) => {
      setSelectedChildrenForLink(selectedChildrenForLink.filter(id => id !== childId));
  };

  const getRelations = (member: TreeMember) => {
    const father = members.find(m => m.id === member.fatherId);
    const mother = members.find(m => m.id === member.motherId);
    const spouse = members.find(m => m.id === member.spouseId);
    const children = members.filter(m => m.fatherId === member.id || m.motherId === member.id);
    return { father, mother, spouse, children };
  };

  const getTaggedMedia = (memberId: string) => {
    return allMedia.filter(m => m.taggedMemberIds?.includes(memberId));
  };
  
  const getTaggedPosts = (memberId: string) => {
      return allPosts.filter(p => p.taggedMemberIds?.includes(memberId));
  };

  const zoomIn = () => { if(svgRef.current) d3.select(svgRef.current).transition().call(d3.zoom().scaleBy as any, 1.2); };
  const zoomOut = () => { if(svgRef.current) d3.select(svgRef.current).transition().call(d3.zoom().scaleBy as any, 0.8); };

  const askAiContext = async () => {
      if(!aiQuestion) return;
      setIsAiThinking(true);
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || 'TEST_KEY' });
          
          let context = "Historia Familiar Flores (Vélez-Blanco):\n";
          members.forEach(m => {
              context += `- ${m.name} (Nació: ${m.birthDate || '?'}, Falleció: ${m.deathDate || '?'}). Bio: ${m.description || ''}.\n`;
          });
          context += "\nEventos Históricos:\n";
          historicalEvents.forEach(h => {
              context += `- ${h.year}: ${h.title} (${h.type}). ${h.description}\n`;
          });

          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Contexto:\n${context}\n\nPregunta del usuario: ${aiQuestion}\n\nResponde de forma concisa, relacionando la vida de los familiares con los eventos históricos de su época.`,
          });
          setAiAnswer(response.text || "No pude encontrar una conexión histórica clara.");
      } catch (e) {
          console.error(e);
          setAiAnswer("Error conectando con el oráculo histórico.");
      } finally {
          setIsAiThinking(false);
      }
  };

  const filteredList = getSortedAndFilteredMembers();

  return (
    <div className="h-full flex flex-col relative bg-stone-50" ref={wrapperRef}>
       {/* Top Bar Controls */}
       <div className="absolute top-6 left-6 z-10 flex flex-col gap-4 pointer-events-none">
           <div className="pointer-events-auto flex bg-white rounded-full p-1 shadow-md border border-zinc-100">
               <button onClick={() => setViewMode('TREE')} className={`px-6 py-2 rounded-full text-sm font-bold transition-colors ${viewMode === 'TREE' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                   <GitBranch className="w-4 h-4 inline mr-2"/> Árbol
               </button>
               <button onClick={() => setViewMode('TIMELINE')} className={`px-6 py-2 rounded-full text-sm font-bold transition-colors ${viewMode === 'TIMELINE' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                   <Clock className="w-4 h-4 inline mr-2"/> Cronología
               </button>
               <button onClick={() => setViewMode('DIRECTORY')} className={`px-6 py-2 rounded-full text-sm font-bold transition-colors ${viewMode === 'DIRECTORY' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                   <List className="w-4 h-4 inline mr-2"/> Directorio
               </button>
           </div>
       </div>

       {/* View-Specific Controls */}
       {viewMode === 'TREE' && (
           <div className="absolute top-6 right-6 z-10 flex gap-2">
               <button onClick={zoomOut} className="bg-white p-3 rounded-full shadow-lg border border-zinc-100 hover:bg-zinc-50 text-zinc-600"><ZoomOut size={20}/></button>
               <button onClick={zoomIn} className="bg-white p-3 rounded-full shadow-lg border border-zinc-100 hover:bg-zinc-50 text-zinc-600"><ZoomIn size={20}/></button>
               <div className="w-px h-10 bg-zinc-300 mx-2"></div>
               <button onClick={() => handleAddNew()} className="bg-zinc-900 text-white px-5 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center transition-colors">
                 <Plus className="w-5 h-5 mr-1"/> Añadir
               </button>
           </div>
       )}

       {/* --- TREE VIEW --- */}
       {viewMode === 'TREE' && (
           <div className="flex-1 flex flex-col overflow-hidden">
               {/* Graph Area */}
               <div className="flex-1 border-b border-zinc-200 bg-stone-50 overflow-hidden cursor-move touch-none relative">
                    <svg ref={svgRef} className="w-full h-full"></svg>
               </div>
           </div>
       )}

       {/* --- DIRECTORY / TABLE VIEW --- */}
       {viewMode === 'DIRECTORY' && (
           <div className="flex-1 bg-white p-8 overflow-y-auto pt-24">
               <div className="max-w-6xl mx-auto">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-6 border-b border-zinc-100">
                       <div>
                           <h3 className="font-serif font-bold text-2xl text-zinc-800">Directorio de Miembros</h3>
                           <p className="text-zinc-500 text-sm mt-1">Gestión detallada de familiares</p>
                       </div>
                       <div className="flex items-center gap-4 mt-4 md:mt-0 w-full md:w-auto">
                           <div className="relative flex-1 md:w-72">
                               <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400"/>
                               <input 
                                   type="text" 
                                   placeholder="Búsqueda global..."
                                   value={tableSearch}
                                   onChange={e => setTableSearch(e.target.value)}
                                   className="w-full pl-12 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-full text-sm outline-none focus:border-rose-300 focus:ring-1 focus:ring-rose-200 transition-all"
                               />
                           </div>
                           <button onClick={() => handleAddNew()} className="bg-zinc-900 text-white px-5 py-3 rounded-full font-bold shadow-lg hover:bg-black flex items-center transition-colors">
                               <Plus className="w-5 h-5"/>
                           </button>
                       </div>
                   </div>
                   
                   <div className="overflow-x-auto rounded-2xl border border-zinc-100 shadow-sm bg-white">
                       <table className="w-full text-left text-sm text-zinc-600">
                           <thead className="bg-zinc-50 text-zinc-400 font-bold uppercase tracking-wider text-xs border-b border-zinc-100">
                               <tr>
                                   <th className="p-5 w-20 text-center">Foto</th>
                                   
                                   <th className="p-5 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('name')}>
                                       <div className="flex items-center">
                                           Nombre
                                           {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1"/> : <ArrowDown className="w-3 h-3 ml-1"/>)}
                                       </div>
                                   </th>
                                   
                                   <th className="p-5 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('birthDate')}>
                                       <div className="flex items-center">
                                           Nacimiento
                                           {sortConfig.key === 'birthDate' && (sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1"/> : <ArrowDown className="w-3 h-3 ml-1"/>)}
                                       </div>
                                   </th>
                                   
                                   <th className="p-5 cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => handleSort('birthPlace')}>
                                       <div className="flex items-center">
                                           Lugar
                                           {sortConfig.key === 'birthPlace' && (sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1"/> : <ArrowDown className="w-3 h-3 ml-1"/>)}
                                       </div>
                                   </th>

                                   <th className="p-5 text-right">Acciones</th>
                               </tr>
                               {/* Filter Row */}
                               <tr className="bg-zinc-50/50">
                                   <td className="p-2"></td>
                                   <td className="p-2">
                                       <input 
                                         placeholder="Filtrar nombre..." 
                                         value={filters.name}
                                         onChange={e => setFilters({...filters, name: e.target.value})}
                                         className="w-full p-2 text-xs border rounded bg-white"
                                       />
                                   </td>
                                   <td className="p-2">
                                       <input 
                                         placeholder="Año..." 
                                         value={filters.birthDate}
                                         onChange={e => setFilters({...filters, birthDate: e.target.value})}
                                         className="w-full p-2 text-xs border rounded bg-white"
                                       />
                                   </td>
                                   <td className="p-2">
                                       <input 
                                         placeholder="Lugar..." 
                                         value={filters.birthPlace}
                                         onChange={e => setFilters({...filters, birthPlace: e.target.value})}
                                         className="w-full p-2 text-xs border rounded bg-white"
                                       />
                                   </td>
                                   <td className="p-2"></td>
                               </tr>
                           </thead>
                           <tbody className="divide-y divide-zinc-50">
                               {filteredList.map(member => (
                                   <tr key={member.id} className="hover:bg-rose-50/20 transition-colors group">
                                       <td className="p-4 text-center">
                                           {member.photoUrl ? (
                                               <img src={member.photoUrl} className="w-10 h-10 rounded-full object-cover border border-zinc-200 mx-auto" alt=""/>
                                           ) : (
                                               <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center font-bold text-zinc-400 mx-auto">
                                                   {member.name.substring(0,1)}
                                               </div>
                                           )}
                                       </td>
                                       <td className="p-5 font-bold text-zinc-800">{member.name}</td>
                                       <td className="p-5 font-medium">{formatDate(member.birthDate) || '-'}</td>
                                       <td className="p-5 text-zinc-500">{member.birthPlace || '-'}</td>
                                       <td className="p-5 text-right">
                                           <div className="flex justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                               <button onClick={() => handleEditMember(member)} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500 hover:text-zinc-900 transition-colors" title="Editar">
                                                   <Edit2 className="w-4 h-4"/>
                                               </button>
                                               <button onClick={() => handleDelete(member.id)} className="p-2 hover:bg-red-50 rounded-full text-zinc-400 hover:text-red-500 transition-colors" title="Eliminar">
                                                   <Trash2 className="w-4 h-4"/>
                                               </button>
                                           </div>
                                       </td>
                                   </tr>
                               ))}
                               {filteredList.length === 0 && (
                                   <tr><td colSpan={5} className="p-10 text-center text-zinc-400 italic">No se encontraron miembros.</td></tr>
                               )}
                           </tbody>
                       </table>
                   </div>
               </div>
           </div>
       )}

       {/* ... (Existing Timeline & Modals code remains unchanged) ... */}
       {/* --- TIMELINE VIEW --- */}
       {viewMode === 'TIMELINE' && (
           <div className="flex-1 overflow-y-auto p-12 pt-24 flex gap-8 justify-center">
               {/* Timeline Column */}
               <div className="flex-1 max-w-4xl">
                   <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-zinc-100 mb-6">
                       <div className="flex items-center justify-between mb-6">
                           <h3 className="font-serif font-bold text-2xl text-zinc-900">Línea de Tiempo Familiar</h3>
                           <div className="flex gap-4">
                               <label className="flex items-center text-xs font-bold text-zinc-600 cursor-pointer">
                                   <input type="checkbox" checked={showVelezHistory} onChange={e => setShowVelezHistory(e.target.checked)} className="mr-2 accent-rose-500"/> Historia Vélez
                               </label>
                               <label className="flex items-center text-xs font-bold text-zinc-600 cursor-pointer">
                                   <input type="checkbox" checked={showSpainHistory} onChange={e => setShowSpainHistory(e.target.checked)} className="mr-2 accent-yellow-500"/> Historia España
                               </label>
                           </div>
                       </div>
                       
                       <div className="relative mb-6">
                           <Search className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400"/>
                           <input 
                             type="text" 
                             placeholder="Buscar eventos o personas..." 
                             value={timelineSearch}
                             onChange={e => setTimelineSearch(e.target.value)}
                             className="w-full pl-10 pr-4 py-3 bg-zinc-50 rounded-full text-sm outline-none focus:ring-2 focus:ring-rose-200"
                           />
                       </div>

                       {/* SVG Visualization of Timeline */}
                       <div className="relative border-l-2 border-zinc-200 ml-4 space-y-8 pl-8 py-4">
                           {/* Combine and Sort Events */}
                           {[
                               ...members.filter(m => m.birthDate).map(m => ({ 
                                   year: parseInt(m.birthDate!.split('-')[0]), 
                                   title: `Nacimiento de ${m.name}`, 
                                   type: EventType.FAMILY, 
                                   desc: m.description,
                                   photo: m.photoUrl 
                               })),
                               ...(showVelezHistory ? historicalEvents.filter(h => h.type === EventType.VELEZ) : []),
                               ...(showSpainHistory ? historicalEvents.filter(h => h.type === EventType.SPAIN) : [])
                           ]
                           .filter(e => e.title.toLowerCase().includes(timelineSearch.toLowerCase()))
                           .sort((a,b) => a.year - b.year)
                           .map((event, idx) => (
                               <div key={idx} className="relative group">
                                   <div className={`absolute -left-[41px] w-5 h-5 rounded-full border-4 border-white shadow-sm 
                                       ${event.type === EventType.FAMILY ? 'bg-rose-500' : event.type === EventType.VELEZ ? 'bg-emerald-500' : 'bg-yellow-500'}`}
                                   ></div>
                                   <div className="bg-zinc-50 rounded-2xl p-6 hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-zinc-100">
                                       <div className="flex justify-between items-start">
                                           <div>
                                               <span className={`text-xs font-bold px-2 py-1 rounded-md mb-2 inline-block 
                                                   ${event.type === EventType.FAMILY ? 'bg-rose-100 text-rose-700' : event.type === EventType.VELEZ ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-800'}`}>
                                                   {event.year}
                                               </span>
                                               <h4 className="font-serif font-bold text-lg text-zinc-900">{event.title}</h4>
                                               <p className="text-zinc-500 mt-1 text-sm leading-relaxed">{(event as any).desc || (event as any).description}</p>
                                           </div>
                                           {(event as any).photo && (
                                               <img src={(event as any).photo} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" alt=""/>
                                           )}
                                       </div>
                                   </div>
                               </div>
                           ))}
                       </div>
                   </div>
               </div>

               {/* AI Context Panel */}
               <div className="w-80 flex flex-col gap-4">
                   <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-zinc-100 sticky top-24">
                       <div className="flex items-center gap-2 mb-4 text-rose-500">
                           <Sparkles className="w-5 h-5" />
                           <h4 className="font-serif font-bold text-lg text-zinc-900">Contexto Histórico AI</h4>
                       </div>
                       <p className="text-xs text-zinc-500 mb-4 leading-relaxed">
                           Pregunta cómo se entrelaza la vida de un familiar con la historia de su tiempo.
                       </p>
                       
                       <textarea 
                         className="w-full bg-zinc-50 p-4 rounded-xl text-sm mb-4 border-none focus:ring-2 focus:ring-rose-200 h-24 resize-none"
                         placeholder="Ej: ¿Qué pasaba en España cuando nació el Abuelo Antonio?"
                         value={aiQuestion}
                         onChange={e => setAiQuestion(e.target.value)}
                       />
                       
                       <button 
                         onClick={askAiContext} 
                         disabled={isAiThinking || !aiQuestion}
                         className="w-full bg-zinc-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-black transition-colors disabled:opacity-50 flex justify-center items-center"
                       >
                           {isAiThinking ? <Sparkles className="w-4 h-4 animate-spin"/> : 'Preguntar'}
                       </button>

                       {aiAnswer && (
                           <div className="mt-6 pt-6 border-t border-zinc-100 animate-[fadeIn_0.5s_ease-out]">
                               <p className="text-sm text-zinc-700 font-serif leading-relaxed italic bg-rose-50/50 p-4 rounded-xl border border-rose-100">
                                   "{aiAnswer}"
                               </p>
                           </div>
                       )}
                   </div>
               </div>
           </div>
       )}

       {/* CONNECTION MODAL (Link vs Create) */}
       {connectionMode && (
           <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-4">
               <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl animate-[fadeIn_0.2s_ease-out]">
                   <div className="flex justify-between items-center mb-6">
                       <h3 className="text-xl font-serif font-bold text-zinc-800">
                           Añadir {connectionMode.type === 'SPOUSE' ? 'Cónyuge' : connectionMode.type === 'CHILD' ? 'Hijo/a' : connectionMode.type === 'FATHER' ? 'Padre' : 'Madre'}
                       </h3>
                       <button onClick={() => setConnectionMode(null)} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500"><X size={20}/></button>
                   </div>
                   
                   <p className="text-sm text-zinc-500 mb-6">¿Quieres crear un nuevo perfil desde cero o vincular a alguien que ya existe en "Otros" o en el árbol?</p>

                   <div className="space-y-4">
                       <button 
                           onClick={() => {
                               const initData: Partial<TreeMember> = {};
                               let initChildren: string[] = [];

                               if (connectionMode.type === 'SPOUSE') {
                                    initData.spouseId = connectionMode.sourceId;
                               }
                               else if (connectionMode.type === 'CHILD') {
                                    const parent = members.find(m => m.id === connectionMode.sourceId);
                                    if(parent?.gender === 'MALE') initData.fatherId = connectionMode.sourceId;
                                    else if (parent?.gender === 'FEMALE') initData.motherId = connectionMode.sourceId;
                                    else initData.fatherId = connectionMode.sourceId;
                               }
                               else if (connectionMode.type === 'FATHER') {
                                    initData.gender = 'MALE';
                                    initChildren = [connectionMode.sourceId];
                               }
                               else if (connectionMode.type === 'MOTHER') {
                                    initData.gender = 'FEMALE';
                                    initChildren = [connectionMode.sourceId];
                               }
                               
                               handleAddNew(initData, initChildren);
                           }}
                           className="w-full py-4 bg-zinc-900 text-white rounded-xl font-bold hover:bg-black flex items-center justify-center"
                       >
                           <Plus className="w-4 h-4 mr-2"/> Crear Nuevo Perfil
                       </button>

                       <div className="relative">
                           <div className="absolute inset-0 flex items-center" aria-hidden="true">
                               <div className="w-full border-t border-zinc-200"></div>
                           </div>
                           <div className="relative flex justify-center">
                               <span className="px-2 bg-white text-xs text-zinc-400 font-bold uppercase">O vincular existente</span>
                           </div>
                       </div>
                       
                       <div className="bg-zinc-50 p-4 rounded-xl">
                            <div className="relative mb-3">
                                <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400"/>
                                <input 
                                    className="w-full pl-10 p-2.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:border-rose-400"
                                    placeholder="Buscar por nombre..."
                                    value={linkSearchTerm}
                                    onChange={e => setLinkSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-2">
                                {members
                                    .filter(m => m.id !== connectionMode.sourceId && m.name.toLowerCase().includes(linkSearchTerm.toLowerCase()))
                                    .map(m => (
                                        <button 
                                            key={m.id}
                                            onClick={() => handleLinkExisting(m.id)}
                                            className="w-full text-left p-2 hover:bg-white hover:shadow-sm rounded-lg text-sm font-medium text-zinc-700 flex justify-between items-center transition-all"
                                        >
                                            <span>{m.name}</span>
                                            <LinkIcon className="w-3 h-3 text-zinc-400"/>
                                        </button>
                                    ))
                                }
                                {members.length === 0 && <p className="text-xs text-zinc-400 text-center py-2">No hay miembros disponibles.</p>}
                            </div>
                       </div>
                   </div>
               </div>
           </div>
       )}

       {/* PROFILE MODAL (View & Edit) */}
       {(selectedMemberId || isEditing) && (
           <div className="fixed inset-0 z-40 bg-zinc-900/30 backdrop-blur-sm flex justify-end">
               <div className="w-full max-w-lg bg-white h-full shadow-2xl overflow-y-auto border-l border-zinc-200 animate-[slideIn_0.3s_ease-out]">
                   {/* Modal Header Actions */}
                   <div className="sticky top-0 bg-white/90 backdrop-blur z-20 border-b border-zinc-100 p-4 flex justify-between items-center">
                       <button onClick={() => { setSelectedMemberId(null); setIsEditing(false); }} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-800 transition-colors">
                           <X />
                       </button>
                       <div className="flex gap-2">
                           {(!isEditing && selectedMemberId) && (
                               <button onClick={handleEditCurrent} className="flex items-center px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-full text-xs font-bold transition-colors">
                                   <Edit2 className="w-3 h-3 mr-2" /> Editar
                               </button>
                           )}
                           {isEditing && (
                               <>
                                   {editForm.id && (
                                       <button onClick={() => handleDelete(editForm.id)} className="flex items-center px-4 py-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-full text-xs font-bold transition-colors mr-2">
                                           <Trash2 className="w-3 h-3 mr-2" /> Borrar
                                       </button>
                                   )}
                                   <button onClick={handleSave} className="flex items-center px-6 py-2 bg-zinc-900 hover:bg-black text-white rounded-full text-xs font-bold transition-colors">
                                       <Save className="w-3 h-3 mr-2" /> Guardar
                                   </button>
                               </>
                           )}
                       </div>
                   </div>

                   {/* EDIT MODE CONTENT */}
                   {isEditing ? (
                       <div className="p-8 space-y-6">
                            <h3 className="text-2xl font-serif font-bold text-zinc-800">{editForm.id && members.find(m=>m.id===editForm.id) ? 'Editar Miembro' : 'Nuevo Miembro'}</h3>
                            {/* Avatar Upload */}
                            <div className="flex items-center space-x-6">
                                <div className="w-24 h-24 rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden border-4 border-zinc-50 shadow-inner">
                                    {editForm.photoUrl ? (
                                        <img src={editForm.photoUrl} className="w-full h-full object-cover"/>
                                    ) : (
                                        <ImageIcon className="w-8 h-8 text-zinc-300"/>
                                    )}
                                </div>
                                <label className="cursor-pointer bg-white border border-zinc-200 text-zinc-700 px-4 py-2 rounded-full text-xs font-bold hover:bg-zinc-50 transition-colors flex items-center shadow-sm">
                                    <ImageIcon className="w-3 h-3 mr-2"/> Cambiar Foto
                                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload}/>
                                </label>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Nombre Completo</label>
                                    <input className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 font-serif font-bold" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})}/>
                                </div>
                                
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Género</label>
                                    <div className="flex gap-2">
                                        <button 
                                            type="button" 
                                            onClick={() => setEditForm({...editForm, gender: 'MALE'})}
                                            className={`flex-1 py-3 rounded-xl text-sm font-bold border ${editForm.gender === 'MALE' ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-zinc-100 text-zinc-500'}`}
                                        >
                                            Hombre
                                        </button>
                                        <button 
                                            type="button" 
                                            onClick={() => setEditForm({...editForm, gender: 'FEMALE'})}
                                            className={`flex-1 py-3 rounded-xl text-sm font-bold border ${editForm.gender === 'FEMALE' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-white border-zinc-100 text-zinc-500'}`}
                                        >
                                            Mujer
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Fecha Nacimiento</label>
                                        <input type="date" className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm font-bold text-zinc-700" value={editForm.birthDate || ''} onChange={e => setEditForm({...editForm, birthDate: e.target.value})}/>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Lugar</label>
                                        <input className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm" value={editForm.birthPlace || ''} onChange={e => setEditForm({...editForm, birthPlace: e.target.value})}/>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Fecha Fallecimiento</label>
                                        <input type="date" className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm font-bold text-zinc-700" value={editForm.deathDate || ''} onChange={e => setEditForm({...editForm, deathDate: e.target.value})}/>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Lugar</label>
                                        <input className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm" value={editForm.deathPlace || ''} onChange={e => setEditForm({...editForm, deathPlace: e.target.value})}/>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Biografía</label>
                                    <textarea className="w-full p-4 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm h-32" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})}/>
                                </div>

                                <div className="pt-4 border-t border-zinc-100">
                                    <h4 className="font-serif font-bold text-zinc-800 mb-4">Relaciones</h4>
                                    <p className="text-xs text-zinc-500 mb-4">Vincula a este miembro con otros existentes.</p>
                                    <div className="grid grid-cols-1 gap-4 mb-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Padre</label>
                                                <select className="w-full p-3 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm" value={editForm.fatherId || ''} onChange={e => setEditForm({...editForm, fatherId: e.target.value})}>
                                                    <option value="">-- Seleccionar --</option>
                                                    {members.filter(m => m.id !== editForm.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Madre</label>
                                                <select className="w-full p-3 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm" value={editForm.motherId || ''} onChange={e => setEditForm({...editForm, motherId: e.target.value})}>
                                                    <option value="">-- Seleccionar --</option>
                                                    {members.filter(m => m.id !== editForm.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Cónyuge</label>
                                            <select className="w-full p-3 bg-zinc-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 text-sm" value={editForm.spouseId || ''} onChange={e => setEditForm({...editForm, spouseId: e.target.value})}>
                                                <option value="">-- Seleccionar --</option>
                                                {members.filter(m => m.id !== editForm.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    
                                    {/* Children Selection */}
                                    <div className="mt-6">
                                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Hijos</label>
                                        {!editForm.gender ? (
                                            <p className="text-xs text-orange-500 bg-orange-50 p-2 rounded-lg">Selecciona un género arriba para habilitar la vinculación de hijos.</p>
                                        ) : (
                                            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                                                {/* Selected Children List */}
                                                <div className="flex flex-wrap gap-2 mb-3">
                                                    {selectedChildrenForLink.length > 0 ? (
                                                        selectedChildrenForLink.map(childId => {
                                                            const child = members.find(m => m.id === childId);
                                                            return child ? (
                                                                <span key={child.id} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-white border border-zinc-200 text-zinc-700 shadow-sm">
                                                                    {child.name}
                                                                    <button type="button" onClick={() => handleRemoveChildLink(child.id)} className="ml-2 text-zinc-400 hover:text-red-500"><X size={12}/></button>
                                                                </span>
                                                            ) : null;
                                                        })
                                                    ) : (
                                                        <span className="text-xs text-zinc-400 italic">No hay hijos vinculados.</span>
                                                    )}
                                                </div>
                                                
                                                {/* Add Child Dropdown */}
                                                <select 
                                                    className="w-full p-3 bg-white rounded-xl border border-zinc-200 focus:ring-2 focus:ring-rose-200 text-sm"
                                                    onChange={(e) => {
                                                        handleAddChildLink(e.target.value);
                                                        e.target.value = ""; // Reset select
                                                    }}
                                                >
                                                    <option value="">-- Añadir Hijo/a --</option>
                                                    {members
                                                        .filter(m => m.id !== editForm.id && !selectedChildrenForLink.includes(m.id) && m.fatherId !== editForm.id && m.motherId !== editForm.id)
                                                        .sort((a,b) => a.name.localeCompare(b.name))
                                                        .map(m => (
                                                            <option key={m.id} value={m.id}>{m.name}</option>
                                                        ))
                                                    }
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Media Upload Section */}
                                <div className="pt-4 border-t border-zinc-100">
                                    <h4 className="font-serif font-bold text-zinc-800 mb-4">Galería Personal</h4>
                                    <label className="w-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-zinc-200 rounded-2xl cursor-pointer hover:bg-zinc-50 hover:border-rose-300 transition-all">
                                        <Upload className="w-6 h-6 text-zinc-400 mb-2"/>
                                        <span className="text-sm font-bold text-zinc-600">Añadir fotos, videos o documentos</span>
                                        <span className="text-xs text-zinc-400 mt-1">Se guardarán en "Miembros de la familia"</span>
                                        <input type="file" multiple className="hidden" onChange={handleEditorMediaUpload} />
                                    </label>
                                    
                                    {isUploadingMedia && <p className="text-xs text-center text-rose-500 font-bold mt-2 animate-pulse">Subiendo archivos...</p>}

                                    {editorMedia.length > 0 && (
                                        <div className="mt-4 grid grid-cols-4 gap-2">
                                            {editorMedia.map(m => (
                                                <div key={m.id} className="aspect-square bg-zinc-100 rounded-lg overflow-hidden border border-zinc-200 relative group">
                                                    {m.type === MediaType.PHOTO ? (
                                                        <img src={m.url} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-zinc-400">
                                                            {m.type === MediaType.VIDEO ? <Video size={16}/> : <FileText size={16}/>}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                       </div>
                   ) : selectedMember ? (() => {
                       const { father, mother, spouse, children } = getRelations(selectedMember);
                       const taggedMedia = getTaggedMedia(selectedMember.id);
                       const taggedPosts = getTaggedPosts(selectedMember.id);
                       
                       return (
                           <div>
                               {/* Hero Image / Avatar */}
                               <div className="relative h-64 bg-zinc-900 flex items-center justify-center overflow-hidden">
                                   {selectedMember.photoUrl ? (
                                       <>
                                           <img src={selectedMember.photoUrl} className="absolute inset-0 w-full h-full object-cover opacity-60 blur-xl scale-110"/>
                                           <img src={selectedMember.photoUrl} className="relative w-40 h-40 rounded-full object-cover border-4 border-white shadow-2xl"/>
                                       </>
                                   ) : (
                                       <div className="w-32 h-32 rounded-full bg-zinc-800 flex items-center justify-center text-4xl font-serif text-zinc-500 font-bold border-4 border-zinc-700">
                                           {selectedMember.name[0]}
                                       </div>
                                   )}
                                   <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-white to-transparent"></div>
                                   
                                   {/* Presentation Button */}
                                   <button 
                                     onClick={startPresentation}
                                     className="absolute bottom-6 right-6 bg-white/20 backdrop-blur-md border border-white/30 text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-white hover:text-zinc-900 transition-all flex items-center z-10"
                                   >
                                       <PlayCircle className="w-4 h-4 mr-2"/> Presentación Visual
                                   </button>
                               </div>

                               <div className="px-8 pb-8 -mt-10 relative">
                                   <h2 className="text-3xl font-serif font-bold text-zinc-900 text-center mb-2">{selectedMember.name}</h2>
                                   <div className="flex justify-center gap-4 text-sm font-bold text-zinc-500 mb-6">
                                       <span className="flex items-center"><Calendar className="w-4 h-4 mr-1 text-rose-400"/> {formatDate(selectedMember.birthDate) || '?'} - {formatDate(selectedMember.deathDate) || 'Presente'}</span>
                                       {selectedMember.birthPlace && <span className="flex items-center"><MapPin className="w-4 h-4 mr-1 text-rose-400"/> {selectedMember.birthPlace}</span>}
                                   </div>

                                   {/* Tabs */}
                                   <div className="flex bg-zinc-100 p-1 rounded-xl mb-6">
                                       <button onClick={() => setActiveTab('PROFILE')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'PROFILE' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-800'}`}>Perfil</button>
                                       <button onClick={() => setActiveTab('GALLERY')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'GALLERY' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-800'}`}>
                                            Recuerdos ({taggedMedia.length + taggedPosts.length})
                                       </button>
                                   </div>

                                   {activeTab === 'PROFILE' && (
                                       <>
                                        {/* Data Grid */}
                                        <div className="bg-zinc-50 rounded-2xl p-6 mb-8 border border-zinc-100">
                                            <p className="font-serif text-zinc-600 leading-relaxed italic text-center">
                                                "{selectedMember.description || 'Sin biografía disponible.'}"
                                            </p>
                                        </div>

                                        {/* Add Relations Actions */}
                                        <div className="mb-8 grid grid-cols-2 gap-2">
                                            <button onClick={() => setConnectionMode({ type: 'SPOUSE', sourceId: selectedMember.id })} className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 p-3 rounded-xl text-xs font-bold flex items-center justify-center">
                                                <Heart className="w-3 h-3 mr-2 text-rose-500"/> Añadir Cónyuge
                                            </button>
                                            <button onClick={() => setConnectionMode({ type: 'CHILD', sourceId: selectedMember.id })} className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 p-3 rounded-xl text-xs font-bold flex items-center justify-center">
                                                <Baby className="w-3 h-3 mr-2 text-rose-500"/> Añadir Hijo/a
                                            </button>
                                            <button onClick={() => setConnectionMode({ type: 'FATHER', sourceId: selectedMember.id })} className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 p-3 rounded-xl text-xs font-bold flex items-center justify-center">
                                                <UserPlus className="w-3 h-3 mr-2 text-rose-500"/> Añadir Padre
                                            </button>
                                            <button onClick={() => setConnectionMode({ type: 'MOTHER', sourceId: selectedMember.id })} className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 p-3 rounded-xl text-xs font-bold flex items-center justify-center">
                                                <UserPlus className="w-3 h-3 mr-2 text-rose-500"/> Añadir Madre
                                            </button>
                                        </div>

                                        {/* Relations Display */}
                                        <div className="space-y-6">
                                            <div>
                                                <h4 className="font-bold text-zinc-900 mb-3 flex items-center uppercase text-xs tracking-widest"><Users className="w-4 h-4 mr-2 text-rose-500"/> Familia Inmediata</h4>
                                                <div className="grid grid-cols-1 gap-3">
                                                    {[
                                                        { role: 'Padre', data: father },
                                                        { role: 'Madre', data: mother },
                                                        { role: 'Cónyuge', data: spouse }
                                                    ].map(rel => rel.data ? (
                                                        <button key={rel.data.id} onClick={() => handleSelectMember(rel.data!.id)} className="flex items-center p-3 rounded-xl bg-white border border-zinc-100 shadow-sm hover:shadow-md hover:border-rose-200 transition-all group text-left">
                                                            <img src={rel.data.photoUrl || ''} className="w-10 h-10 rounded-full bg-zinc-200 object-cover mr-3"/>
                                                            <div className="flex-1">
                                                                <p className="font-bold text-zinc-800 text-sm group-hover:text-rose-600 transition-colors">{rel.data.name}</p>
                                                                <p className="text-xs text-zinc-400">{rel.role}</p>
                                                            </div>
                                                            <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:text-rose-400"/>
                                                        </button>
                                                    ) : null)}
                                                    
                                                    {children.length > 0 && (
                                                        <div className="mt-2">
                                                            <p className="text-xs font-bold text-zinc-400 mb-2 uppercase tracking-wide pl-1">Hijos ({children.length})</p>
                                                            <div className="grid grid-cols-2 gap-2">
                                                                    {children.map(child => (
                                                                        <button key={child.id} onClick={() => handleSelectMember(child.id)} className="flex items-center p-2 rounded-xl bg-white border border-zinc-100 hover:bg-zinc-50 transition-colors text-left">
                                                                            <div className="w-8 h-8 rounded-full bg-zinc-200 overflow-hidden mr-2 shrink-0">
                                                                                {child.photoUrl && <img src={child.photoUrl} className="w-full h-full object-cover"/>}
                                                                            </div>
                                                                            <span className="text-xs font-bold text-zinc-700 truncate">{child.name.split(' ')[0]}</span>
                                                                        </button>
                                                                    ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                       </>
                                   )}

                                   {/* Gallery Tab content ... */}
                                   {activeTab === 'GALLERY' && (
                                       <div className="space-y-6">
                                           {/* Upload Section */}
                                           <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 mb-6">
                                                <h4 className="font-bold text-zinc-900 mb-4 text-sm flex items-center"><Upload className="w-4 h-4 mr-2"/> Subir Recuerdo</h4>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <label className="cursor-pointer bg-white p-3 rounded-xl border border-zinc-200 hover:border-rose-300 hover:bg-rose-50 transition-all flex flex-col items-center justify-center text-center">
                                                        <Camera className="w-5 h-5 text-zinc-400 mb-1"/>
                                                        <span className="text-xs font-bold text-zinc-600">Cámara</span>
                                                        <input type="file" className="hidden" accept="image/*" capture="environment" onChange={handlePersonalMediaUpload} />
                                                    </label>
                                                    <label className="cursor-pointer bg-white p-3 rounded-xl border border-zinc-200 hover:border-rose-300 hover:bg-rose-50 transition-all flex flex-col items-center justify-center text-center">
                                                        <ImageIcon className="w-5 h-5 text-zinc-400 mb-1"/>
                                                        <span className="text-xs font-bold text-zinc-600">Galería</span>
                                                        <input type="file" className="hidden" accept="image/*,video/*,application/pdf" onChange={handlePersonalMediaUpload} />
                                                    </label>
                                                </div>
                                                {isUploadingMedia && <p className="text-xs text-center text-rose-500 font-bold mt-2 animate-pulse">Subiendo...</p>}
                                           </div>

                                           {/* Tagged Media (Album) */}
                                           <div>
                                                <h4 className="font-bold text-zinc-900 mb-3 flex items-center uppercase text-xs tracking-widest"><Camera className="w-4 h-4 mr-2 text-rose-500"/> Multimedia</h4>
                                                {taggedMedia.length > 0 ? (
                                                    <div className="grid grid-cols-3 gap-2">
                                                        {taggedMedia.map((m, i) => (
                                                            <div 
                                                              key={m.id} 
                                                              onClick={() => setLightboxIndex(i)}
                                                              className="aspect-square bg-zinc-100 rounded-lg overflow-hidden relative group cursor-pointer hover:opacity-90"
                                                            >
                                                                {m.type === MediaType.PHOTO ? (
                                                                    <img src={m.url} className="w-full h-full object-cover"/>
                                                                ) : (
                                                                    <div className="w-full h-full flex items-center justify-center text-zinc-400 bg-zinc-200">
                                                                        {m.type === MediaType.VIDEO ? <Video className="w-6 h-6"/> : <FileText className="w-6 h-6"/>}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : <p className="text-xs text-zinc-400 italic">No hay fotos etiquetadas.</p>}
                                           </div>

                                            {/* Tagged Posts (Memories) */}
                                            <div>
                                                <h4 className="font-bold text-zinc-900 mb-3 flex items-center uppercase text-xs tracking-widest"><MessageSquare className="w-4 h-4 mr-2 text-rose-500"/> Historias</h4>
                                                {taggedPosts.length > 0 ? (
                                                    <div className="space-y-2">
                                                        {taggedPosts.map(p => (
                                                            <div key={p.id} className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                                                                <p className="font-bold text-zinc-800 text-sm">{p.title}</p>
                                                                <p className="text-xs text-zinc-500 line-clamp-2 mt-1">{p.content}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : <p className="text-xs text-zinc-400 italic">No hay historias etiquetadas.</p>}
                                           </div>
                                       </div>
                                   )}
                                   
                                    {/* --- LIGHTBOX CAROUSEL --- */}
                                    {activeTab === 'GALLERY' && lightboxIndex !== null && taggedMedia.length > 0 && (
                                        <div className="fixed inset-0 z-[60] bg-stone-900/95 backdrop-blur-md flex flex-col items-center justify-center p-6" onClick={(e) => { e.stopPropagation(); setLightboxIndex(null); }}>
                                            
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setLightboxIndex((prev) => (prev! - 1 + taggedMedia.length) % taggedMedia.length);
                                                }}
                                                className="absolute left-4 lg:left-10 text-white/50 hover:text-white p-4 transition-colors z-[70] hidden md:block"
                                            >
                                                <ChevronLeft size={48}/>
                                            </button>

                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setLightboxIndex((prev) => (prev! + 1) % taggedMedia.length);
                                                }}
                                                className="absolute right-4 lg:right-10 text-white/50 hover:text-white p-4 transition-colors z-[70] hidden md:block"
                                            >
                                                <ChevronRight size={48}/>
                                            </button>

                                            <button 
                                                onClick={() => setLightboxIndex(null)} 
                                                className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[70]"
                                            >
                                                <X size={24}/>
                                            </button>
                                            
                                            <div 
                                                className="max-h-[85vh] max-w-5xl w-full flex flex-col items-center justify-center relative" 
                                                onClick={e => e.stopPropagation()}
                                            >
                                                {(() => {
                                                    const item = taggedMedia[lightboxIndex];
                                                    return (
                                                        <>
                                                            <div className="flex-1 flex items-center justify-center w-full min-h-[50vh]">
                                                                {item.type === MediaType.PHOTO && (
                                                                    <img src={item.url} className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-2xl" alt={item.title}/>
                                                                )}
                                                                {item.type === MediaType.VIDEO && (
                                                                    <video controls src={item.url} className="max-h-[70vh] max-w-full rounded-lg shadow-2xl bg-black"/>
                                                                )}
                                                                {item.type === MediaType.DOCUMENT && (
                                                                     <div className="bg-white p-12 rounded-3xl text-center">
                                                                         <FileText className="w-20 h-20 text-rose-400 mx-auto mb-4"/>
                                                                         <h3 className="text-xl font-bold mb-4">{item.title}</h3>
                                                                         <a href={item.url} target="_blank" rel="noreferrer" className="inline-block px-6 py-3 bg-zinc-900 text-white rounded-full text-sm font-bold">
                                                                             Abrir Documento
                                                                         </a>
                                                                     </div>
                                                                )}
                                                            </div>
                                                            <div className="mt-6 text-center text-white max-w-2xl">
                                                                <p className="text-lg font-bold font-serif mb-2">{item.title}</p>
                                                                {item.description && <p className="text-sm text-white/70 italic">{item.description}</p>}
                                                                <p className="text-xs text-white/40 mt-2 uppercase tracking-widest">
                                                                    {lightboxIndex + 1} / {taggedMedia.length}
                                                                </p>
                                                            </div>

                                                            <div className="flex md:hidden gap-8 mt-6">
                                                                <button onClick={(e) => { e.stopPropagation(); setLightboxIndex((prev) => (prev! - 1 + taggedMedia.length) % taggedMedia.length); }} className="p-3 bg-white/10 rounded-full text-white">
                                                                    <ChevronLeft/>
                                                                </button>
                                                                <button onClick={(e) => { e.stopPropagation(); setLightboxIndex((prev) => (prev! + 1) % taggedMedia.length); }} className="p-3 bg-white/10 rounded-full text-white">
                                                                    <ChevronRight/>
                                                                </button>
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    )}
                               </div>
                           </div>
                       );
                   })() : null}
               </div>
           </div>
       )}

       {/* --- PRESENTATION OVERLAY --- */}
       {isPresentationMode && (
           <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-center animate-[fadeIn_0.5s_ease-out]">
               <button 
                   onClick={() => setIsPresentationMode(false)} 
                   className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[110]"
               >
                   <X size={24}/>
               </button>

               {!isPresentationFinished ? (
                   <div className="w-full h-full flex flex-col items-center justify-center relative">
                       <div className="absolute inset-0">
                           <img 
                               key={currentSlideIndex}
                               src={presentationImages[currentSlideIndex]} 
                               className="w-full h-full object-contain animate-[zoomIn_4s_ease-out]" 
                               alt="Slideshow"
                           />
                           {/* Simple Ken Burns effect simulated with zoomIn animation or just fade */}
                       </div>
                       <div className="absolute bottom-10 left-0 right-0 text-center z-10 p-4 bg-gradient-to-t from-black/80 to-transparent">
                           <p className="text-sm font-bold text-white/70 uppercase tracking-widest">
                               {currentSlideIndex === 0 ? 'Foto de Perfil' : 'Recuerdo Familiar'}
                           </p>
                       </div>
                   </div>
               ) : (
                   <div className="text-center p-8 animate-[fadeIn_0.5s_ease-out]">
                       <h3 className="text-4xl font-serif font-bold mb-4">Fin de la presentación</h3>
                       <p className="text-white/60 mb-8">Esperamos que hayas disfrutado de este viaje por los recuerdos.</p>
                       <div className="flex gap-4 justify-center">
                           <button 
                               onClick={() => { setCurrentSlideIndex(0); setIsPresentationFinished(false); }}
                               className="px-8 py-3 bg-white text-black rounded-full font-bold flex items-center hover:bg-gray-200 transition-colors"
                           >
                               <RefreshCw className="w-4 h-4 mr-2"/> Ver de nuevo
                           </button>
                           <button 
                               onClick={() => setIsPresentationMode(false)}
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