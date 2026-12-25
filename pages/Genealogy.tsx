
import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { mockService } from '../services/mockService';
import { TreeMember, MediaItem, MediaType, HistoricalEvent, EventType, FolderCategory, Milestone } from '../types';
import { Plus, Edit2, X, Save, UserPlus, Image as ImageIcon, ZoomIn, ZoomOut, Search, Trash2, Loader2, Baby, Upload, Clock, List, GitBranch, MapPin, Calendar, FileText, Music, Video, User, Sparkles, Filter, Sprout, ChevronUp, ChevronDown, ExternalLink, Film, PlayCircle, ChevronLeft, ChevronRight, RefreshCw, Eye, Users, Flag } from 'lucide-react';

interface FamilyGroup {
    rootId: string;
    rootName: string;
    memberIds: Set<string>;
}

interface TimelineItem {
    year: number;
    type: 'BIRTH' | 'DEATH' | 'EVENT' | 'MILESTONE';
    label: string;
    description?: string;
    data?: any;
}

export const Genealogy: React.FC = () => {
  const [viewMode, setViewMode] = useState<'TREE' | 'TIMELINE' | 'TABLE'>('TREE');
  
  // -- Tree State --
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [members, setMembers] = useState<TreeMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<TreeMember>>({});
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity.translate(60, 40).scale(1));
  const [treeSearchTerm, setTreeSearchTerm] = useState('');
  const [treeDirection, setTreeDirection] = useState<'DESCENDANTS' | 'ANCESTORS'>('DESCENDANTS');
  
  // -- Linking & Editing State --
  const [selectedChildrenForLink, setSelectedChildrenForLink] = useState<string[]>([]);
  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isDirectUploading, setIsDirectUploading] = useState(false); // New: Direct upload from profile
  const [isEnhancingBio, setIsEnhancingBio] = useState(false);
  
  // -- Media Gallery & Slideshow State --
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [slideshowMedia, setSlideshowMedia] = useState<MediaItem[]>([]);
  
  // Data State for details
  const [allMedia, setAllMedia] = useState<MediaItem[]>([]);
  const [editorMedia, setEditorMedia] = useState<MediaItem[]>([]); 

  // -- Timeline State --
  const [historicalEvents, setHistoricalEvents] = useState<HistoricalEvent[]>([]);
  const [timelineSearch, setTimelineSearch] = useState('');
  const [showSpainEvents, setShowSpainEvents] = useState(false); // Default OFF
  const [showVelezEvents, setShowVelezEvents] = useState(false); // Default OFF
  
  // -- Table State --
  const [tableSearch, setTableSearch] = useState(''); // Global search
  const [sortConfig, setSortConfig] = useState<{ key: keyof TreeMember; direction: 'asc' | 'desc' }>({ key: 'birthDate', direction: 'asc' });
  const [columnFilters, setColumnFilters] = useState({
      name: '',
      birthDate: '',
      birthPlace: '',
      deathDate: ''
  });

  // -- Family Forest Filter State --
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('ALL'); // 'ALL' or rootId
  const [familyGroups, setFamilyGroups] = useState<FamilyGroup[]>([]);

  // -- Milestones Edit State --
  const [tempMilestone, setTempMilestone] = useState<Partial<Milestone>>({});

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

  // Slideshow Timer
  useEffect(() => {
      let interval: any;
      if (isSlideshowOpen && slideshowMedia.length > 0) {
          interval = setInterval(() => {
              setCurrentSlideIndex(prev => (prev + 1) % slideshowMedia.length);
          }, 4000); 
      }
      return () => clearInterval(interval);
  }, [isSlideshowOpen, slideshowMedia]);

  // Calculate Family Groups when members change
  useEffect(() => {
      if (members.length > 0) {
          calculateFamilies();
      }
  }, [members]);

  const refreshData = async () => {
    const mems = await mockService.getTreeMembers();
    const history = await mockService.getHistoricalEvents();
    const media = await mockService.getAllMedia();

    setMembers(mems);
    setHistoricalEvents(history);
    setAllMedia(media);
  };

  const calculateFamilies = () => {
      const forest: FamilyGroup[] = [];
      const findUltimateAncestor = (id: string, path = new Set<string>()): string => {
          if (path.has(id)) return id;
          path.add(id);
          const m = members.find(mem => mem.id === id);
          if (!m) return id;
          if (m.fatherId) return findUltimateAncestor(m.fatherId, path);
          if (m.motherId) return findUltimateAncestor(m.motherId, path);
          return id;
      };

      const groups = new Map<string, Set<string>>();
      members.forEach(member => {
          const rootId = findUltimateAncestor(member.id);
          if (!groups.has(rootId)) groups.set(rootId, new Set());
          groups.get(rootId)!.add(member.id);
      });

      groups.forEach((memberIds, rootId) => {
          const rootMember = members.find(m => m.id === rootId);
          if (rootMember) {
              forest.push({
                  rootId: rootId,
                  rootName: rootMember.name,
                  memberIds: memberIds
              });
          }
      });

      setFamilyGroups(forest.sort((a,b) => a.rootName.localeCompare(b.rootName)));
  };

  useEffect(() => {
    if (viewMode === 'TREE' && members.length > 0) {
      drawTree();
    }
  }, [members, viewMode, selectedFamilyId, treeDirection, selectedMemberId]);

  const selectedMember = useMemo(() => 
    members.find(m => m.id === selectedMemberId), 
  [selectedMemberId, members]);

  const selectedMemberMedia = useMemo(() => {
      if (!selectedMemberId) return [];
      return allMedia.filter(m => m.taggedMemberIds?.includes(selectedMemberId));
  }, [selectedMemberId, allMedia]);

  const handleStartSlideshow = () => {
      const visualMedia = selectedMemberMedia.filter(m => m.type === MediaType.PHOTO || m.type === MediaType.VIDEO);
      if (visualMedia.length > 0) {
          setSlideshowMedia(visualMedia);
          setCurrentSlideIndex(0);
          setIsSlideshowOpen(true);
      } else {
          alert("Este familiar no tiene fotos ni videos para presentar.");
      }
  };

  const startSlideshowForMember = (memberId: string) => {
      const memberMedia = allMedia.filter(m => m.taggedMemberIds?.includes(memberId));
      const visualMedia = memberMedia.filter(m => m.type === MediaType.PHOTO || m.type === MediaType.VIDEO);
      
      if (visualMedia.length > 0) {
          setSlideshowMedia(visualMedia);
          setCurrentSlideIndex(0);
          setIsSlideshowOpen(true);
      } else {
          alert("Este familiar no tiene fotos ni videos para presentar.");
      }
  };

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

  // --- AI HANDLERS ---
  const handleEnhanceBio = async () => {
      if (!editForm.name) return;
      setIsEnhancingBio(true);
      try {
          const res = await fetch('/api/gemini/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  model: 'gemini-3-flash-preview',
                  contents: `Redacta una biografía breve, cálida y genealógica para ${editForm.name}.
                  Datos actuales: ${JSON.stringify(editForm)}.
                  Si hay texto existente en la descripción ("${editForm.description || ''}"), úsalo como base y mejóralo.
                  El tono debe ser respetuoso y familiar.
                  Devuelve SOLO el texto de la biografía, sin JSON ni markdown extra.`
              })
          });
          if (!res.ok) {
              throw new Error('Error al conectar con la IA.');
          }
          const data = await res.json();
          if (data.text) {
              const cleanedText = String(data.text).replace(/^```(markdown|text)?\n/, '').replace(/\n```$/, '');
              setEditForm(prev => ({ ...prev, description: cleanedText }));
          }
      } catch (error) {
          console.error("AI Enhance failed", error);
          alert("Error al conectar con la IA. Verifica tu conexión.");
      } finally {
          setIsEnhancingBio(false);
      }
  };

  // --- UPLOAD HANDLERS ---

  const handleProfilePicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          setIsUploadingProfile(true);
          try {
              const url = await mockService.uploadFile(e.target.files[0]);
              setEditForm(prev => ({ ...prev, photoUrl: url }));
          } catch (error) {
              alert("Error al subir imagen de perfil");
          } finally {
              setIsUploadingProfile(false);
          }
      }
  };

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0 && selectedMemberId) {
          setIsDirectUploading(true);
          const files = Array.from(e.target.files) as File[];
          try {
              // Find or create 'Genealogía' or 'General' folder
              const folders = await mockService.getFolders();
              let targetFolder = folders.find(f => f.name === "Genealogía" || f.category === FolderCategory.HISTORIA);
              if (!targetFolder && folders.length > 0) {
                   targetFolder = folders[0]; 
              }

              for (const file of files) {
                  const url = await mockService.uploadFile(file);
                  let type = MediaType.PHOTO;
                  if (file.type.startsWith('video')) type = MediaType.VIDEO;
                  else if (file.type.startsWith('audio')) type = MediaType.AUDIO;
                  else if (file.type.includes('pdf')) type = MediaType.DOCUMENT;

                  const newItem: MediaItem = {
                      id: Date.now().toString() + Math.random(),
                      type,
                      url,
                      title: file.name,
                      description: `Subido desde perfil de ${selectedMember?.name}`,
                      folderId: targetFolder?.id,
                      uploaderId: 'SYSTEM',
                      taggedMemberIds: [selectedMemberId],
                      tags: [selectedMember?.name || 'Familiar'],
                      createdAt: new Date().toISOString()
                  };
                  await mockService.addMedia(newItem);
              }
              await refreshData();
          } catch (error) {
              console.error(error);
              alert("Error al subir archivos.");
          } finally {
              setIsDirectUploading(false);
          }
      }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0 && editForm.id) {
          setIsUploadingGallery(true);
          const files = Array.from(e.target.files) as File[];
          
          try {
              const folders = await mockService.getFolders();
              let geneFolder = folders.find(f => f.name === "Genealogía");
              if (!geneFolder) {
                  geneFolder = {
                      id: Date.now().toString(),
                      name: "Genealogía",
                      category: FolderCategory.HISTORIA,
                      description: "Documentos y fotos del árbol genealógico",
                      createdAt: new Date().toISOString(),
                      uploaderId: 'SYSTEM'
                  };
                  await mockService.addFolder(geneFolder);
              }

              for (const file of files) {
                  const url = await mockService.uploadFile(file);
                  let type = MediaType.PHOTO;
                  if (file.type.startsWith('video')) type = MediaType.VIDEO;
                  else if (file.type.startsWith('audio')) type = MediaType.AUDIO;
                  else if (file.type.includes('pdf')) type = MediaType.DOCUMENT;

                  const newItem: MediaItem = {
                      id: Date.now().toString() + Math.random(),
                      type,
                      url,
                      title: file.name,
                      description: `Adjunto en perfil de ${editForm.name}`,
                      folderId: geneFolder.id,
                      uploaderId: 'SYSTEM', // Or current user ID if passed via props
                      taggedMemberIds: [editForm.id],
                      tags: [editForm.name || 'Familiar'],
                      createdAt: new Date().toISOString()
                  };
                  await mockService.addMedia(newItem);
              }
              await refreshData();
          } catch (error) {
              console.error(error);
              alert("Error al subir documentos");
          } finally {
              setIsUploadingGallery(false);
          }
      }
  };

  // --- MILESTONES ---
  const handleAddMilestone = () => {
      if (!tempMilestone.title || !tempMilestone.startDate) return;
      const newM: Milestone = {
          id: Date.now().toString(),
          title: tempMilestone.title,
          startDate: tempMilestone.startDate,
          // Ensure no undefined values are set, as Firestore will reject them
          endDate: tempMilestone.endDate || '',
          description: tempMilestone.description || ''
      };
      const currentMilestones = editForm.milestones || [];
      setEditForm({ ...editForm, milestones: [...currentMilestones, newM] });
      setTempMilestone({});
  };

  const handleRemoveMilestone = (id: string) => {
      const currentMilestones = editForm.milestones || [];
      setEditForm({ ...editForm, milestones: currentMilestones.filter(m => m.id !== id) });
  };

  // --- TREE VIEW LOGIC ---

  const handleTreeSearch = (term: string) => {
      setTreeSearchTerm(term);
      if (!term || !svgRef.current) return;
      const foundMember = members.find(m => m.name.toLowerCase().includes(term.toLowerCase()));
      if (foundMember) handleSelectMember(foundMember.id);
  };

  const handleDeleteFamily = async () => {
      if (selectedFamilyId === 'ALL') return;
      const group = familyGroups.find(g => g.rootId === selectedFamilyId);
      if (!group) return;
      if (window.confirm(`¿Eliminar la familia "${group.rootName}"?`)) {
          await mockService.deleteTreeMember(group.rootId);
          setSelectedFamilyId('ALL');
          await refreshData();
          calculateFamilies();
      }
  };

  const zoomIn = () => { if(svgRef.current && zoomBehaviorRef.current) d3.select(svgRef.current).transition().call(zoomBehaviorRef.current.scaleBy, 1.2); };
  const zoomOut = () => { if(svgRef.current && zoomBehaviorRef.current) d3.select(svgRef.current).transition().call(zoomBehaviorRef.current.scaleBy, 0.8); };

  const drawTree = async () => {
    if (!svgRef.current || !wrapperRef.current) return;
    const rootData = await mockService.getHierarchicalTree(treeDirection, treeDirection === 'ANCESTORS' ? selectedMemberId || undefined : undefined);
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); 

    const g = svg.append("g").attr("transform", zoomTransform.toString());
    const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 2]).on("zoom", (event) => {
        g.attr("transform", event.transform.toString());
        setZoomTransform(event.transform);
    });
    zoomBehaviorRef.current = zoom;
    svg.call(zoom).call(zoom.transform, zoomTransform); 

    const defs = svg.append("defs");
    defs.append("clipPath").attr("id", "avatar-clip").append("circle").attr("r", 28).attr("cx", 0).attr("cy", 0);
    
    const renderedIds = new Set<string>();
    let maxTreeY = 0;

    if(rootData) {
        const treeLayout = d3.tree<any>().nodeSize([160, 560]);
        const root = d3.hierarchy(rootData);
        if (selectedFamilyId !== 'ALL' && treeDirection === 'DESCENDANTS') {
            const familyGroup = familyGroups.find(g => g.rootId === selectedFamilyId);
            if (familyGroup && root.children) root.children = root.children.filter((child: any) => familyGroup.memberIds.has(child.data.id));
        }
        treeLayout(root);

        const hierarchyIds = new Set<string>();
        root.descendants().forEach((d: any) => {
            if (d.data.id !== 'VIRTUAL_ROOT') {
                hierarchyIds.add(d.data.id);
                renderedIds.add(d.data.id);
                if (d.x > maxTreeY) maxTreeY = d.x;
            }
        });
        root.descendants().forEach((d: any) => {
            if (d.data.id !== 'VIRTUAL_ROOT' && d.data.spouseId && !hierarchyIds.has(d.data.spouseId)) renderedIds.add(d.data.spouseId);
        });

        const links = root.links().filter((d: any) => d.source.data.id !== 'VIRTUAL_ROOT');
        const nodes = root.descendants().filter((d: any) => d.data.id !== 'VIRTUAL_ROOT');
        const xOffset = 380; 

        g.selectAll(".link").data(links).enter().append("path").attr("class", "link").attr("fill", "none").attr("stroke", "#e4e4e7").attr("stroke-width", 2)
        .attr("d", (d: any) => {
            const sourceY = d.source.y - xOffset;
            const targetY = d.target.y - xOffset;
            const spouseId = d.source.data.spouseId;
            const hasSidecarSpouse = !!spouseId && !hierarchyIds.has(spouseId);
            const sX = hasSidecarSpouse && treeDirection === 'DESCENDANTS' ? sourceY + 490 : sourceY + 220;
            const sY = d.source.x;
            const tX = targetY - 30; 
            const tY = d.target.x;
            return `M ${sX} ${sY} C ${(sX + tX) / 2} ${sY}, ${(sX + tX) / 2} ${tY}, ${tX} ${tY}`;
        });

        const node = g.selectAll(".node").data(nodes).enter().append("g").attr("class", "node")
        .attr("transform", (d: any) => `translate(${d.y - xOffset},${d.x})`).style("cursor", "pointer")
        .on("click", (event, d: any) => handleSelectMember(d.data.id));

        renderNode(node, hierarchyIds);
    }

    const unaffiliated = members.filter(m => !renderedIds.has(m.id));
    let displayedOrphans = treeDirection === 'DESCENDANTS' 
        ? (selectedFamilyId === 'ALL' ? unaffiliated : unaffiliated.filter(m => familyGroups.find(g => g.rootId === selectedFamilyId)?.memberIds.has(m.id)))
        : [];
    
    if (displayedOrphans.length > 0) {
        const startY = maxTreeY + 200;
        const nodesPerRow = 3;
        const colWidth = 380;
        g.append("text").attr("x", 0).attr("y", startY - 60).text("Otros Miembros").style("font-family", "serif").style("font-size", "18px").style("font-weight", "bold").style("fill", "#a1a1aa");
        const orphanNodes = g.selectAll(".node-orphan").data(displayedOrphans).enter().append("g").attr("class", "node node-orphan")
            .attr("transform", (d, i) => `translate(${(i % nodesPerRow) * colWidth}, ${startY + Math.floor(i / nodesPerRow) * 120})`)
            .style("cursor", "pointer").on("click", (event, d: any) => handleSelectMember(d.id));
        renderNodeSelection(orphanNodes);
    }
  };

  const renderNode = (selection: d3.Selection<any, any, any, any>, hierarchyIds?: Set<string>) => {
      renderNodeSelection(selection);
      if (treeDirection === 'DESCENDANTS') {
          const nodesWithSpouse = selection.filter((d: any) => {
              if (!d.data.spouseId || d.data.spouseId === d.parent?.data?.id) return false;
              if (hierarchyIds && hierarchyIds.has(d.data.spouseId)) return false;
              return true;
          });
          nodesWithSpouse.append("path").attr("d", "M 220 0 L 240 0").attr("stroke", "#fb7185").attr("stroke-width", 2).lower();
          const spouseGroup = nodesWithSpouse.append("g").attr("transform", "translate(270, 0)");
          spouseGroup.each(function(d: any) {
              const spouse = members.find(m => m.id === d.data.spouseId);
              if (spouse) {
                  const gSpouse = d3.select(this);
                  renderSpouseNode(gSpouse, spouse);
              }
          });
      }
  };

  const getGenderColor = (gender?: string) => {
      if (gender === 'MALE') return '#60a5fa'; // Blue
      if (gender === 'FEMALE') return '#f472b6'; // Pink
      return '#a1a1aa'; // Gray
  };

  const renderNodeSelection = (selection: d3.Selection<any, any, any, any>) => {
      const getData = (d: any) => d.data || d; 
      
      selection.append("rect").attr("x", -30).attr("y", -30).attr("width", 250).attr("height", 60).attr("rx", 30)
      .attr("fill", "white")
      .attr("stroke", (d: any) => getData(d).id === selectedMemberId ? "#f43f5e" : getGenderColor(getData(d).gender)) // Use Gender Color
      .attr("stroke-width", (d: any) => getData(d).id === selectedMemberId ? 3 : 2)
      .style("filter", "drop-shadow(0 4px 6px rgb(0 0 0 / 0.05))");
      
      selection.append("circle").attr("r", 28).attr("fill", "white")
      .attr("stroke", (d: any) => getGenderColor(getData(d).gender))
      .attr("stroke-width", 2);
      
      selection.filter((d: any) => !!getData(d).photoUrl).append("image").attr("href", (d: any) => getData(d).photoUrl).attr("x", -28).attr("y", -28).attr("width", 56).attr("height", 56).attr("clip-path", "url(#avatar-clip)");
      
      selection.filter((d: any) => !getData(d).photoUrl).append("text").attr("dy", 6).attr("text-anchor", "middle").text((d: any) => getData(d).name.substring(0,2).toUpperCase()).style("fill", "#18181b").style("font-size", "14px").style("font-family", "serif").style("font-weight", "bold");
      selection.append("text").attr("dx", 40).attr("dy", 5).text((d: any) => getData(d).name).style("font-family", "'Lato', sans-serif").style("font-size", "14px").style("font-weight", "bold").style("fill", "#18181b");
      selection.append("text").attr("dx", 40).attr("dy", 20).text((d: any) => {
         const data = getData(d);
         const b = formatDate(data.birthDate); const dd = formatDate(data.deathDate);
         return b ? (dd ? `${b} - ${dd}` : `n. ${b}`) : '';
      }).style("font-family", "'Lato', sans-serif").style("font-size", "10px").style("fill", "#71717a");
  };

  const renderSpouseNode = (gSpouse: d3.Selection<any, any, any, any>, spouse: TreeMember) => {
      gSpouse.append("rect").attr("x", -30).attr("y", -30).attr("width", 250).attr("height", 60).attr("rx", 30)
      .attr("fill", "white")
      .attr("stroke", getGenderColor(spouse.gender))
      .attr("stroke-width", 2).style("cursor", "pointer")
      .style("filter", "drop-shadow(0 2px 4px rgb(0 0 0 / 0.05))").on("click", (e) => { e.stopPropagation(); handleSelectMember(spouse.id); });
      
      if (spouse.photoUrl) {
          gSpouse.append("image").attr("href", spouse.photoUrl).attr("x", -28).attr("y", -28).attr("width", 56).attr("height", 56).attr("clip-path", "url(#avatar-clip)").style("pointer-events", "none");
      } else {
          gSpouse.append("text").attr("dy", 6).attr("text-anchor", "middle").text(spouse.name.substring(0,2).toUpperCase()).style("fill", getGenderColor(spouse.gender)).style("font-size", "14px").style("font-weight", "bold").style("pointer-events", "none");
      }
      
      gSpouse.append("text").attr("dx", 40).attr("dy", 5).text(spouse.name).style("font-family", "'Lato', sans-serif").style("font-size", "14px").style("fill", "#18181b").style("font-weight", "bold").style("pointer-events", "none");
      gSpouse.append("text").attr("dx", 40).attr("dy", 20).text(() => {
          const b = formatDate(spouse.birthDate); const dd = formatDate(spouse.deathDate);
          return b ? (dd ? `${b} - ${dd}` : `n. ${b}`) : '';
      }).style("font-family", "'Lato', sans-serif").style("font-size", "10px").style("fill", "#fb7185").style("pointer-events", "none");
  };

  const handleSelectMember = (id: string) => { setSelectedMemberId(id); setIsEditing(false); };
  
  const handleEditMember = (member: TreeMember) => {
      setSelectedMemberId(member.id);
      setEditForm({ ...member, milestones: member.milestones || [] });
      const children = members.filter(m => m.fatherId === member.id || m.motherId === member.id);
      setSelectedChildrenForLink(children.map(c => c.id));
      setIsEditing(true);
  };

  // Explicit Add Member (Generic or Relative)
  const handleAddNewMember = (initialData: Partial<TreeMember> = {}) => {
    const newId = Date.now().toString();
    setEditForm({ id: newId, milestones: [], ...initialData });
    // If we have a selected member, we could infer relationships, but for now we keep it clean or use initialData
    setSelectedChildrenForLink([]);
    setEditorMedia([]);
    setSelectedMemberId(null);
    setIsEditing(true);
  };

  // Explicit New Tree (Clear all context)
  const handleNewTree = () => {
      const newId = Date.now().toString();
      setEditForm({ id: newId, milestones: [] }); // No parents, no spouses pre-filled
      setSelectedChildrenForLink([]);
      setEditorMedia([]);
      setSelectedMemberId(null);
      setIsEditing(true);
  };

  const handleSaveMember = async () => {
      if(!editForm.name) return;
      const memberToSave = { ...editForm } as TreeMember;
      if (members.find(m => m.id === memberToSave.id)) await mockService.updateTreeMember(memberToSave);
      else await mockService.addTreeMember(memberToSave);

      const currentChildren = members.filter(m => m.fatherId === memberToSave.id || m.motherId === memberToSave.id);
      for(const child of currentChildren) {
          if (!selectedChildrenForLink.includes(child.id)) {
              const update = { ...child };
              if (update.fatherId === memberToSave.id) update.fatherId = undefined;
              if (update.motherId === memberToSave.id) update.motherId = undefined;
              await mockService.updateTreeMember(update);
          }
      }
      for(const childId of selectedChildrenForLink) {
          const child = members.find(m => m.id === childId);
          if (child) {
              const update = { ...child };
              if (memberToSave.gender === 'FEMALE') update.motherId = memberToSave.id;
              else update.fatherId = memberToSave.id;
              await mockService.updateTreeMember(update);
          }
      }
      setIsEditing(false); setEditForm({}); setSelectedChildrenForLink([]);
      await refreshData(); calculateFamilies();
  };
  const handleDeleteMember = async (id: string) => {
      if(window.confirm('¿Estás seguro de que quieres eliminar a este familiar?')) {
          await mockService.deleteTreeMember(id);
          setIsEditing(false); setSelectedMemberId(null);
          await refreshData();
      }
  };

  // --- RENDER HELPERS ---

  const renderTimeline = () => {
      let timelineItems: TimelineItem[] = [];
      
      // 1. Family Events (Birth, Death, Milestones)
      members.forEach(m => {
          if(m.birthDate) timelineItems.push({ year: parseInt(m.birthDate.split('-')[0]), type: 'BIRTH', label: `Nacimiento de ${m.name}`, description: m.birthPlace, data: m });
          if(m.deathDate) timelineItems.push({ year: parseInt(m.deathDate.split('-')[0]), type: 'DEATH', label: `Fallecimiento de ${m.name}`, description: m.deathPlace, data: m });
          
          if(m.milestones) {
              m.milestones.forEach(milestone => {
                  if(milestone.startDate) {
                      timelineItems.push({ 
                          year: parseInt(milestone.startDate.split('-')[0]), 
                          type: 'MILESTONE', 
                          label: `${milestone.title} (${m.name})`, 
                          description: milestone.description, 
                          data: m 
                      });
                  }
              });
          }
      });

      // 2. Historical Events
      historicalEvents.forEach(e => {
          if ((e.type === EventType.SPAIN && showSpainEvents) || (e.type === EventType.VELEZ && showVelezEvents)) {
              timelineItems.push({ year: e.year, type: 'EVENT', label: e.title, description: e.description });
          }
      });

      // 3. Filter & Sort
      timelineItems = timelineItems.filter(item => 
          item.label.toLowerCase().includes(timelineSearch.toLowerCase()) || 
          (item.description && item.description.toLowerCase().includes(timelineSearch.toLowerCase())) ||
          item.year.toString().includes(timelineSearch)
      ).sort((a,b) => b.year - a.year);

      return (
          <div className="flex flex-col h-full">
              {/* Timeline Toolbar */}
              <div className="flex flex-wrap items-center justify-between p-4 bg-zinc-50 border-b border-zinc-100 gap-4">
                  <div className="flex items-center gap-4">
                      <div className="relative">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400"/>
                          <input className="pl-10 p-2 rounded-xl border border-zinc-200 text-sm w-48 focus:w-64 transition-all" placeholder="Buscar en la historia..." value={timelineSearch} onChange={e => setTimelineSearch(e.target.value)}/>
                      </div>
                  </div>
                  <div className="flex gap-4 text-xs font-bold text-zinc-600">
                      <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={showSpainEvents} onChange={e => setShowSpainEvents(e.target.checked)} className="accent-rose-500 w-4 h-4"/>
                          <span>Historia España</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={showVelezEvents} onChange={e => setShowVelezEvents(e.target.checked)} className="accent-amber-500 w-4 h-4"/>
                          <span>Historia Vélez</span>
                      </label>
                  </div>
              </div>

              <div className="p-8 flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-300 before:to-transparent">
                      {timelineItems.map((item, idx) => (
                          <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-zinc-100 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 text-xs font-bold text-zinc-500">
                                  {item.year}
                              </div>
                              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-zinc-100 shadow-sm">
                                  <div className="flex items-center justify-between mb-1">
                                      <h4 className={`font-bold text-sm ${
                                          item.type === 'DEATH' ? 'text-zinc-500' : 
                                          item.type === 'EVENT' ? 'text-amber-600' : 
                                          item.type === 'MILESTONE' ? 'text-blue-600' : 'text-rose-600'
                                      }`}>{item.label}</h4>
                                      
                                      {item.type === 'BIRTH' && <Baby size={14} className="text-rose-300"/>}
                                      {item.type === 'DEATH' && <Clock size={14} className="text-zinc-300"/>}
                                      {item.type === 'EVENT' && <MapPin size={14} className="text-amber-300"/>}
                                      {item.type === 'MILESTONE' && <Flag size={14} className="text-blue-300"/>}
                                  </div>
                                  <p className="text-xs text-zinc-500">{item.description}</p>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </div>
      );
  };

  const handleColumnSort = (key: keyof TreeMember) => {
      setSortConfig(current => ({
          key,
          direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
      }));
  };

  const renderTable = () => {
      // Logic: Filter first (Global + Columns), then Sort (Primary + Name Secondary)
      const filtered = members.filter(m => {
          // Global
          const globalMatch = !tableSearch || 
              m.name.toLowerCase().includes(tableSearch.toLowerCase()) || 
              (m.birthPlace || '').toLowerCase().includes(tableSearch.toLowerCase());
          
          // Columns
          const nameMatch = !columnFilters.name || m.name.toLowerCase().includes(columnFilters.name.toLowerCase());
          const birthMatch = !columnFilters.birthDate || (m.birthDate || '').includes(columnFilters.birthDate);
          const placeMatch = !columnFilters.birthPlace || (m.birthPlace || '').toLowerCase().includes(columnFilters.birthPlace.toLowerCase());
          const deathMatch = !columnFilters.deathDate || (m.deathDate || '').includes(columnFilters.deathDate);

          return globalMatch && nameMatch && birthMatch && placeMatch && deathMatch;
      });

      const sorted = filtered.sort((a,b) => {
          const valA = a[sortConfig.key] || '';
          const valB = b[sortConfig.key] || '';
          
          // Primary Sort
          let result = 0;
          if (valA < valB) result = -1;
          if (valA > valB) result = 1;
          if (sortConfig.direction === 'desc') result *= -1;

          // Secondary Sort: Alphabetical Name
          if (result === 0) {
              return a.name.localeCompare(b.name);
          }
          return result;
      });

      return (
          <div className="p-8 h-full overflow-y-auto">
              <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
                  <div className="p-4 border-b border-zinc-100 bg-zinc-50 flex justify-between items-center">
                      <div className="relative">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400"/>
                          <input className="pl-10 p-2 rounded-xl border border-zinc-200 text-sm w-64" placeholder="Buscar general..." value={tableSearch} onChange={e => setTableSearch(e.target.value)}/>
                      </div>
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{sorted.length} Registros</span>
                  </div>
                  <table className="w-full text-sm text-left">
                      <thead className="bg-zinc-50 text-zinc-500 font-bold text-xs uppercase tracking-wider">
                          <tr>
                              <th className="p-4">
                                  <div className="flex flex-col gap-2">
                                      <button onClick={() => handleColumnSort('name')} className="flex items-center hover:text-zinc-800">
                                          Nombre {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}
                                      </button>
                                      <input 
                                        className="p-1 text-xs border border-zinc-200 rounded font-normal bg-white w-full" 
                                        placeholder="Filtro nombre"
                                        value={columnFilters.name}
                                        onChange={e => setColumnFilters({...columnFilters, name: e.target.value})}
                                      />
                                  </div>
                              </th>
                              <th className="p-4">
                                  <div className="flex flex-col gap-2">
                                      <button onClick={() => handleColumnSort('birthDate')} className="flex items-center hover:text-zinc-800">
                                          Fecha Nac. {sortConfig.key === 'birthDate' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}
                                      </button>
                                      <input 
                                        className="p-1 text-xs border border-zinc-200 rounded font-normal bg-white w-full" 
                                        placeholder="Filtro fecha"
                                        value={columnFilters.birthDate}
                                        onChange={e => setColumnFilters({...columnFilters, birthDate: e.target.value})}
                                      />
                                  </div>
                              </th>
                              <th className="p-4">
                                  <div className="flex flex-col gap-2">
                                      <button onClick={() => handleColumnSort('birthPlace')} className="flex items-center hover:text-zinc-800">
                                          Lugar Nac. {sortConfig.key === 'birthPlace' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}
                                      </button>
                                      <input 
                                        className="p-1 text-xs border border-zinc-200 rounded font-normal bg-white w-full" 
                                        placeholder="Filtro lugar"
                                        value={columnFilters.birthPlace}
                                        onChange={e => setColumnFilters({...columnFilters, birthPlace: e.target.value})}
                                      />
                                  </div>
                              </th>
                              <th className="p-4">
                                  <div className="flex flex-col gap-2">
                                      <button onClick={() => handleColumnSort('deathDate')} className="flex items-center hover:text-zinc-800">
                                          Fecha Fall. {sortConfig.key === 'deathDate' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}
                                      </button>
                                      <input 
                                        className="p-1 text-xs border border-zinc-200 rounded font-normal bg-white w-full" 
                                        placeholder="Filtro fecha"
                                        value={columnFilters.deathDate}
                                        onChange={e => setColumnFilters({...columnFilters, deathDate: e.target.value})}
                                      />
                                  </div>
                              </th>
                              <th className="p-4 text-right">Acciones</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-50">
                          {sorted.map(m => {
                              const hasMedia = allMedia.some(media => media.taggedMemberIds?.includes(m.id));
                              return (
                              <tr key={m.id} className="hover:bg-rose-50/30 transition-colors">
                                  <td className="p-4 font-bold text-zinc-800 flex items-center">
                                      {m.photoUrl ? <img src={m.photoUrl} className="w-8 h-8 rounded-full mr-3 object-cover"/> : <div className="w-8 h-8 rounded-full bg-zinc-100 mr-3 flex items-center justify-center text-xs font-bold text-zinc-400">{m.name[0]}</div>}
                                      {m.name}
                                  </td>
                                  <td className="p-4 text-zinc-600">{formatDate(m.birthDate)}</td>
                                  <td className="p-4 text-zinc-600">{m.birthPlace}</td>
                                  <td className="p-4 text-zinc-600">{formatDate(m.deathDate)}</td>
                                  <td className="p-4 text-right">
                                      <div className="flex justify-end gap-2">
                                          <button 
                                            onClick={() => handleSelectMember(m.id)} 
                                            className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-50 rounded-full transition-colors"
                                            title="Ver Perfil"
                                          >
                                              <Eye size={16}/>
                                          </button>
                                          
                                          <button 
                                            onClick={() => startSlideshowForMember(m.id)} 
                                            className={`p-2 rounded-full transition-colors ${hasMedia ? 'text-rose-400 hover:text-rose-600 hover:bg-rose-50' : 'text-zinc-200 cursor-not-allowed'}`}
                                            title="Ver Presentación"
                                            disabled={!hasMedia}
                                          >
                                              <PlayCircle size={16}/>
                                          </button>

                                          <button 
                                            onClick={() => handleEditMember(m)} 
                                            className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-50 rounded-full transition-colors"
                                            title="Editar"
                                          >
                                              <Edit2 size={16}/>
                                          </button>
                                      </div>
                                  </td>
                              </tr>
                          )})}
                      </tbody>
                  </table>
              </div>
          </div>
      );
  };

  return (
    <div className="h-full flex flex-col bg-white/50" ref={wrapperRef}>
        {/* Controls Header */}
        <div className="flex justify-between items-center p-4 border-b border-zinc-200 bg-white/80 backdrop-blur-sm z-10">
            <div className="flex items-center gap-2">
                <select 
                    value={selectedFamilyId}
                    onChange={e => setSelectedFamilyId(e.target.value)}
                    className="p-2 border border-zinc-200 rounded-lg text-sm font-bold bg-white"
                >
                    <option value="ALL">Todo el Bosque</option>
                    {familyGroups.map(g => (
                        <option key={g.rootId} value={g.rootId}>Familia de {g.rootName}</option>
                    ))}
                </select>
                {selectedFamilyId !== 'ALL' && (
                    <button onClick={handleDeleteFamily} className="p-2 text-zinc-400 hover:text-red-500 rounded-lg" title="Eliminar familia"><Trash2 size={16}/></button>
                )}
                <div className="h-6 w-px bg-zinc-200 mx-2"></div>
                <div className="flex bg-zinc-100 rounded-lg p-1">
                    <button onClick={() => setViewMode('TREE')} className={`p-2 rounded-md ${viewMode === 'TREE' ? 'bg-white shadow' : 'text-zinc-500'}`} title="Vista Árbol"><GitBranch size={16}/></button>
                    <button onClick={() => setViewMode('TIMELINE')} className={`p-2 rounded-md ${viewMode === 'TIMELINE' ? 'bg-white shadow' : 'text-zinc-500'}`} title="Cronología"><Clock size={16}/></button>
                    <button onClick={() => setViewMode('TABLE')} className={`p-2 rounded-md ${viewMode === 'TABLE' ? 'bg-white shadow' : 'text-zinc-500'}`} title="Directorio"><List size={16}/></button>
                </div>
            </div>

            <div className="flex items-center gap-2">
                {viewMode === 'TREE' && (
                    <>
                        <div className="relative">
                            <input type="text" placeholder="Buscar..." value={treeSearchTerm} onChange={e => handleTreeSearch(e.target.value)} className="pl-8 pr-2 py-1.5 border border-zinc-200 rounded-full text-sm w-40 focus:w-64 transition-all"/>
                            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400"/>
                        </div>
                        <button onClick={zoomOut} className="p-2 bg-white border border-zinc-200 rounded-full hover:bg-zinc-50"><ZoomOut size={16}/></button>
                        <button onClick={zoomIn} className="p-2 bg-white border border-zinc-200 rounded-full hover:bg-zinc-50"><ZoomIn size={16}/></button>
                    </>
                )}
                {/* Differentiated Buttons */}
                <button 
                    onClick={() => handleAddNewMember()} 
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 text-zinc-800 rounded-full font-bold text-sm hover:bg-zinc-50 transition-colors shadow-sm"
                >
                    <UserPlus size={16}/> <span className="hidden sm:inline">Nuevo Familiar</span>
                </button>
                <button 
                    onClick={() => handleNewTree()} 
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white rounded-full font-bold text-sm hover:bg-black transition-colors shadow-lg"
                >
                    <Sprout size={16}/> <span className="hidden sm:inline">Iniciar Árbol</span>
                </button>
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 relative overflow-hidden">
            {viewMode === 'TREE' && <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing bg-white/50"></svg>}
            {viewMode === 'TIMELINE' && renderTimeline()}
            {viewMode === 'TABLE' && renderTable()}

            {/* Editing Panel */}
            {isEditing && (
                <div className="absolute top-0 right-0 h-full w-full sm:w-[500px] bg-white shadow-2xl border-l border-zinc-100 p-6 overflow-y-auto z-20 animate-[slideIn_0.3s_ease-out]">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-serif font-bold">{editForm.id && members.find(m=>m.id===editForm.id) ? 'Editar Familiar' : 'Nuevo Familiar / Árbol'}</h3>
                        <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={20}/></button>
                    </div>
                    
                    <div className="space-y-6">
                        <div className="flex items-center justify-center mb-4">
                            <div className="relative group">
                                {editForm.photoUrl ? (
                                    <img src={editForm.photoUrl} className="w-24 h-24 rounded-full object-cover border-4 border-zinc-100 shadow-md"/>
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-zinc-100 flex items-center justify-center border-4 border-zinc-50 text-zinc-300">
                                        <User size={40}/>
                                    </div>
                                )}
                                <label className="absolute bottom-0 right-0 bg-zinc-900 text-white p-2 rounded-full cursor-pointer hover:scale-110 transition-transform shadow-lg">
                                    {isUploadingProfile ? <Loader2 className="w-4 h-4 animate-spin"/> : <Upload className="w-4 h-4"/>}
                                    <input type="file" className="hidden" accept="image/*" onChange={handleProfilePicUpload} disabled={isUploadingProfile}/>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Nombre Completo</label>
                            <input className="w-full p-3 border border-zinc-200 rounded-xl bg-zinc-50 focus:ring-2 focus:ring-rose-200 outline-none" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})}/>
                        </div>
                        
                        <div>
                            <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Género</label>
                            <select className="w-full p-3 border border-zinc-200 rounded-xl bg-zinc-50 outline-none" value={editForm.gender || ''} onChange={e => setEditForm({...editForm, gender: e.target.value as 'MALE'|'FEMALE'})}>
                                <option value="">Seleccionar</option><option value="MALE">Hombre</option><option value="FEMALE">Mujer</option>
                            </select>
                        </div>

                        {/* Birth */}
                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                            <h4 className="font-bold text-zinc-800 text-xs uppercase mb-3 flex items-center"><Baby size={12} className="mr-1"/> Nacimiento</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 mb-1">Fecha</label>
                                    <input type="date" className="w-full p-2 border border-zinc-200 rounded-lg bg-white outline-none text-sm" value={editForm.birthDate || ''} onChange={e => setEditForm({...editForm, birthDate: e.target.value})}/>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 mb-1">Lugar</label>
                                    <input className="w-full p-2 border border-zinc-200 rounded-lg bg-white outline-none text-sm" placeholder="Ciudad, País" value={editForm.birthPlace || ''} onChange={e => setEditForm({...editForm, birthPlace: e.target.value})}/>
                                </div>
                            </div>
                        </div>

                        {/* Death */}
                        <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                            <h4 className="font-bold text-zinc-800 text-xs uppercase mb-3 flex items-center"><Clock size={12} className="mr-1"/> Defunción (Opcional)</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 mb-1">Fecha</label>
                                    <input type="date" className="w-full p-2 border border-zinc-200 rounded-lg bg-white outline-none text-sm" value={editForm.deathDate || ''} onChange={e => setEditForm({...editForm, deathDate: e.target.value})}/>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-400 mb-1">Lugar</label>
                                    <input className="w-full p-2 border border-zinc-200 rounded-lg bg-white outline-none text-sm" placeholder="Ciudad, País" value={editForm.deathPlace || ''} onChange={e => setEditForm({...editForm, deathPlace: e.target.value})}/>
                                </div>
                            </div>
                        </div>

                        {/* Biography & AI */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-xs font-bold text-zinc-400 uppercase">Biografía (Texto Libre)</label>
                                <button 
                                    onClick={handleEnhanceBio}
                                    disabled={isEnhancingBio || !editForm.name}
                                    className="text-xs font-bold text-rose-500 flex items-center hover:text-rose-700 disabled:opacity-50"
                                >
                                    {isEnhancingBio ? <Loader2 className="w-3 h-3 mr-1 animate-spin"/> : <Sparkles className="w-3 h-3 mr-1"/>}
                                    Mejorar con AI
                                </button>
                            </div>
                            <textarea 
                                className="w-full p-3 border border-zinc-200 rounded-xl bg-zinc-50 focus:ring-2 focus:ring-rose-200 min-h-[120px] text-sm leading-relaxed"
                                placeholder="Escribe aquí la historia de vida..."
                                value={editForm.description || ''}
                                onChange={e => setEditForm({...editForm, description: e.target.value})}
                            />
                        </div>

                        {/* Milestones Editor */}
                        <div className="pt-4 border-t border-zinc-100">
                            <h4 className="font-bold text-zinc-800 mb-3 text-sm flex items-center"><Flag size={14} className="mr-1"/> Hitos de Vida</h4>
                            
                            <div className="space-y-2 mb-4">
                                {editForm.milestones && editForm.milestones.length > 0 ? (
                                    editForm.milestones.map((m, idx) => (
                                        <div key={m.id || idx} className="flex justify-between items-center bg-blue-50 p-2 rounded-lg border border-blue-100">
                                            <div>
                                                <span className="text-xs font-bold text-blue-800 block">{m.title}</span>
                                                <span className="text-[10px] text-blue-600">{m.startDate} {m.endDate ? `- ${m.endDate}` : ''}</span>
                                            </div>
                                            <button onClick={() => handleRemoveMilestone(m.id)} className="text-blue-400 hover:text-red-500"><X size={14}/></button>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-zinc-400 italic">Sin hitos registrados.</p>
                                )}
                            </div>

                            <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-100 space-y-2">
                                <input 
                                    className="w-full p-2 text-xs border rounded bg-white" 
                                    placeholder="Título (Ej. Graduación, Boda...)"
                                    value={tempMilestone.title || ''}
                                    onChange={e => setTempMilestone({...tempMilestone, title: e.target.value})}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <input type="date" className="w-full p-2 text-xs border rounded bg-white" value={tempMilestone.startDate || ''} onChange={e => setTempMilestone({...tempMilestone, startDate: e.target.value})}/>
                                    <input type="date" className="w-full p-2 text-xs border rounded bg-white" value={tempMilestone.endDate || ''} onChange={e => setTempMilestone({...tempMilestone, endDate: e.target.value})}/>
                                </div>
                                <input 
                                    className="w-full p-2 text-xs border rounded bg-white" 
                                    placeholder="Descripción corta"
                                    value={tempMilestone.description || ''}
                                    onChange={e => setTempMilestone({...tempMilestone, description: e.target.value})}
                                />
                                <button 
                                    onClick={handleAddMilestone}
                                    disabled={!tempMilestone.title || !tempMilestone.startDate}
                                    className="w-full py-1 bg-blue-600 text-white text-xs font-bold rounded hover:bg-blue-700 disabled:opacity-50"
                                >
                                    Añadir Hito
                                </button>
                            </div>
                        </div>

                        {/* Relations */}
                        <div className="pt-4 border-t border-zinc-100">
                            <h4 className="font-bold text-zinc-800 mb-3 text-sm">Relaciones Familiares (Conectar Árboles)</h4>
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs text-zinc-400 mb-1">Padre</label>
                                        <select className="w-full p-2 border rounded-lg text-sm bg-zinc-50" value={editForm.fatherId || ''} onChange={e => setEditForm({...editForm, fatherId: e.target.value || undefined})}>
                                            <option value="">Desconocido / Raíz</option>
                                            {members.filter(m => m.id !== editForm.id && m.gender !== 'FEMALE').sort((a,b) => a.name.localeCompare(b.name)).map(m => (<option key={m.id} value={m.id}>{m.name}</option>))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs text-zinc-400 mb-1">Madre</label>
                                        <select className="w-full p-2 border rounded-lg text-sm bg-zinc-50" value={editForm.motherId || ''} onChange={e => setEditForm({...editForm, motherId: e.target.value || undefined})}>
                                            <option value="">Desconocida / Raíz</option>
                                            {members.filter(m => m.id !== editForm.id && m.gender !== 'MALE').sort((a,b) => a.name.localeCompare(b.name)).map(m => (<option key={m.id} value={m.id}>{m.name}</option>))}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs text-zinc-400 mb-1">Cónyuge (Esposo/a)</label>
                                    <select className="w-full p-2 border rounded-lg text-sm bg-zinc-50" value={editForm.spouseId || ''} onChange={e => setEditForm({...editForm, spouseId: e.target.value || undefined})}>
                                        <option value="">Sin cónyuge registrado</option>
                                        {members.filter(m => m.id !== editForm.id).sort((a,b) => a.name.localeCompare(b.name)).map(m => (<option key={m.id} value={m.id}>{m.name}</option>))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Media Uploads */}
                        {editForm.id && (
                            <div className="pt-4 border-t border-zinc-100">
                                <div className="flex justify-between items-center mb-3">
                                    <h4 className="font-bold text-zinc-800 text-sm">Galería y Documentos</h4>
                                    <label className="cursor-pointer bg-zinc-100 hover:bg-zinc-200 text-zinc-600 px-3 py-1 rounded-lg text-xs font-bold flex items-center transition-colors">
                                        {isUploadingGallery ? <Loader2 size={12} className="animate-spin mr-1"/> : <Upload size={12} className="mr-1"/>}
                                        Añadir
                                        <input type="file" multiple className="hidden" accept="image/*,video/*,application/pdf,audio/*" onChange={handleGalleryUpload} disabled={isUploadingGallery}/>
                                    </label>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {editorMedia.map(m => (
                                        <div key={m.id} className="aspect-square bg-zinc-100 rounded-lg overflow-hidden relative group border border-zinc-200">
                                            {m.type === MediaType.PHOTO && <img src={m.url} className="w-full h-full object-cover"/>}
                                            {m.type === MediaType.VIDEO && <div className="w-full h-full flex items-center justify-center text-zinc-400"><Video size={20}/></div>}
                                            {m.type === MediaType.DOCUMENT && <div className="w-full h-full flex items-center justify-center text-rose-400"><FileText size={20}/></div>}
                                            {m.type === MediaType.AUDIO && <div className="w-full h-full flex items-center justify-center text-amber-400"><Music size={20}/></div>}
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <a href={m.url} target="_blank" className="text-white hover:text-rose-200 p-1"><ZoomIn size={16}/></a>
                                            </div>
                                        </div>
                                    ))}
                                    {editorMedia.length === 0 && <div className="col-span-4 text-center text-xs text-zinc-400 italic py-4 bg-zinc-50 rounded-lg">Sin documentos adjuntos</div>}
                                </div>
                                <p className="text-[10px] text-zinc-400 mt-2">* Los archivos se guardan automáticamente en la carpeta "Genealogía" del álbum.</p>
                            </div>
                        )}

                        <div className="pt-6 flex gap-3">
                            {editForm.id && members.find(m=>m.id===editForm.id) && (
                                <button onClick={() => handleDeleteMember(editForm.id!)} className="p-3 text-red-500 hover:bg-red-50 rounded-xl border border-red-200"><Trash2 size={20}/></button>
                            )}
                            <button onClick={handleSaveMember} className="flex-1 bg-zinc-900 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-black">Guardar Cambios</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Member Details Overlay (Mobile Optimized) */}
            {!isEditing && selectedMember && (
                <div className="fixed inset-0 z-50 bg-white sm:static sm:z-auto sm:inset-auto sm:absolute sm:top-0 sm:right-0 sm:h-full sm:w-[450px] shadow-2xl border-l border-zinc-100 flex flex-col animate-[slideIn_0.3s_ease-out]">
                    {/* Header Background */}
                    <div className="relative h-40 sm:h-48 shrink-0 overflow-hidden">
                        {selectedMember.photoUrl ? (
                            <img src={selectedMember.photoUrl} className="w-full h-full object-cover blur-sm opacity-50 scale-110"/>
                        ) : (
                            <div className="w-full h-full bg-gradient-to-br from-rose-100 to-orange-100"/>
                        )}
                        <div className="absolute inset-0 bg-black/10"/>
                        
                        {/* Top Controls */}
                        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10">
                             <button onClick={() => handleEditMember(selectedMember)} className="bg-white/90 backdrop-blur text-zinc-900 p-2.5 rounded-full hover:bg-white shadow-sm"><Edit2 size={18}/></button>
                             <button onClick={() => setSelectedMemberId(null)} className="bg-black/30 backdrop-blur text-white p-2.5 rounded-full hover:bg-black/50"><X size={20}/></button>
                        </div>
                    </div>

                    {/* Content Body with Negative Margin */}
                    <div className="flex-1 bg-white relative -mt-6 rounded-t-[2rem] overflow-hidden flex flex-col shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
                        <div className="flex-1 overflow-y-auto px-6 pt-0 pb-6">
                            
                            {/* Name & Avatar (Reordered for visibility) */}
                            <div className="flex flex-col items-center pt-6 mb-6 relative z-10">
                                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-zinc-900 text-center leading-tight mb-4 px-2">
                                    {selectedMember.name}
                                </h3>
                                
                                <div className="w-40 h-40 rounded-full p-1.5 bg-white shadow-xl mb-4 border border-zinc-100">
                                    {selectedMember.photoUrl ? (
                                        <img src={selectedMember.photoUrl} className="w-full h-full rounded-full object-cover"/>
                                    ) : (
                                        <div className="w-full h-full rounded-full bg-zinc-100 flex items-center justify-center text-zinc-300">
                                            <User size={64}/>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 text-sm font-bold text-rose-500 bg-rose-50 px-4 py-1.5 rounded-full">
                                    {selectedMember.birthDate ? new Date(selectedMember.birthDate).getFullYear() : '?'} 
                                    <span>—</span>
                                    {selectedMember.deathDate ? new Date(selectedMember.deathDate).getFullYear() : 'Presente'}
                                </div>
                            </div>

                            {/* Quick Actions (Media & Upload) */}
                            <div className="grid grid-cols-3 gap-3 mb-8">
                                <button onClick={() => setIsGalleryOpen(true)} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors">
                                    <div className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center text-rose-500">
                                        <ImageIcon size={20}/>
                                    </div>
                                    <span className="text-[10px] font-bold uppercase text-zinc-500">Galería</span>
                                </button>
                                <button onClick={handleStartSlideshow} className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors">
                                    <div className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center text-rose-500">
                                        <PlayCircle size={20}/>
                                    </div>
                                    <span className="text-[10px] font-bold uppercase text-zinc-500">Cine</span>
                                </button>
                                <label className="flex flex-col items-center justify-center gap-2 p-3 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors cursor-pointer relative">
                                    <div className="w-10 h-10 bg-zinc-900 rounded-full shadow-sm flex items-center justify-center text-white">
                                        {isDirectUploading ? <Loader2 size={20} className="animate-spin"/> : <Upload size={20}/>}
                                    </div>
                                    <span className="text-[10px] font-bold uppercase text-zinc-500">Subir</span>
                                    <input type="file" multiple className="hidden" accept="image/*,video/*,application/pdf" onChange={handleDirectUpload} disabled={isDirectUploading}/>
                                </label>
                            </div>

                            {/* Milestones List */}
                            {selectedMember.milestones && selectedMember.milestones.length > 0 && (
                                <div className="mb-8">
                                    <h4 className="font-bold text-xs text-zinc-400 uppercase tracking-widest mb-4 flex items-center">
                                        <Flag size={14} className="mr-2"/> Hitos Importantes
                                    </h4>
                                    <div className="space-y-3">
                                        {selectedMember.milestones.map((m, idx) => (
                                            <div key={idx} className="flex gap-4">
                                                <div className="flex flex-col items-center">
                                                    <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5"/>
                                                    <div className="w-0.5 h-full bg-blue-100 mt-1"/>
                                                </div>
                                                <div className="pb-4">
                                                    <span className="text-xs font-bold text-blue-600 block">{m.startDate ? new Date(m.startDate).getFullYear() : ''}</span>
                                                    <span className="text-sm font-bold text-zinc-800 block">{m.title}</span>
                                                    {m.description && <p className="text-xs text-zinc-500 mt-1">{m.description}</p>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Stats */}
                            <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-100 mb-8 space-y-4">
                                <div className="flex items-start gap-4">
                                    <div className="bg-white p-2 rounded-lg text-rose-300"><Baby size={18}/></div>
                                    <div>
                                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Nacimiento</span>
                                        <span className="text-zinc-800 font-bold block">{formatDate(selectedMember.birthDate) || 'Desconocida'}</span>
                                        <span className="text-zinc-500 text-sm block">{selectedMember.birthPlace || 'Lugar desconocido'}</span>
                                    </div>
                                </div>
                                {selectedMember.deathDate && (
                                    <>
                                        <div className="h-px bg-zinc-200 w-full"/>
                                        <div className="flex items-start gap-4">
                                            <div className="bg-white p-2 rounded-lg text-zinc-400"><Clock size={18}/></div>
                                            <div>
                                                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Defunción</span>
                                                <span className="text-zinc-800 font-bold block">{formatDate(selectedMember.deathDate)}</span>
                                                <span className="text-zinc-500 text-sm block">{selectedMember.deathPlace || 'Lugar desconocido'}</span>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Bio */}
                            <div className="mb-8">
                                <h4 className="font-serif font-bold text-lg text-zinc-900 mb-3 flex items-center">
                                    <FileText size={18} className="mr-2 text-rose-500"/> Biografía
                                </h4>
                                <div className="prose prose-sm prose-zinc text-zinc-600 leading-relaxed">
                                    {selectedMember.description ? (
                                        <p className="whitespace-pre-wrap">{selectedMember.description}</p>
                                    ) : (
                                        <p className="italic text-zinc-400">Sin biografía registrada. Usa el botón de editar para añadir una.</p>
                                    )}
                                </div>
                            </div>

                            {/* Relations */}
                            <div>
                                <h4 className="font-bold text-xs text-zinc-400 uppercase tracking-widest mb-4 flex items-center">
                                    <Users size={14} className="mr-2"/> Círculo Cercano
                                </h4>
                                <div className="space-y-2">
                                    {/* Spouse */}
                                    {selectedMember.spouseId && (
                                        <div 
                                            onClick={() => handleSelectMember(selectedMember.spouseId!)}
                                            className="flex items-center p-3 bg-white border border-zinc-100 rounded-xl shadow-sm cursor-pointer active:scale-95 transition-transform"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 font-bold text-xs mr-3">
                                                C
                                            </div>
                                            <div className="flex-1">
                                                <span className="text-sm font-bold text-zinc-900 block">{members.find(m => m.id === selectedMember.spouseId)?.name}</span>
                                                <span className="text-xs text-zinc-500">Cónyuge</span>
                                            </div>
                                            <ChevronRight size={16} className="text-zinc-300"/>
                                        </div>
                                    )}
                                    
                                    {/* Children Buttons */}
                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                        <button onClick={() => handleAddNewMember({ [selectedMember.gender === 'FEMALE' ? 'motherId' : 'fatherId']: selectedMember.id, gender: 'MALE' })} className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-blue-700 text-xs font-bold flex items-center justify-center hover:bg-blue-100 transition-colors">
                                            <Plus size={14} className="mr-1"/> Hijo
                                        </button>
                                        <button onClick={() => handleAddNewMember({ [selectedMember.gender === 'FEMALE' ? 'motherId' : 'fatherId']: selectedMember.id, gender: 'FEMALE' })} className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-bold flex items-center justify-center hover:bg-rose-100 transition-colors">
                                            <Plus size={14} className="mr-1"/> Hija
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Gallery Modal */}
            {isGalleryOpen && selectedMember && (
                <div className="fixed inset-0 z-50 bg-stone-900/90 backdrop-blur-md flex items-center justify-center p-4 md:p-10 animate-[fadeIn_0.2s_ease-out]">
                    <div className="bg-white w-full max-w-5xl h-full max-h-[85vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-white z-10">
                            <div>
                                <h3 className="text-2xl font-serif font-bold text-zinc-900">Galería de {selectedMember.name}</h3>
                                <p className="text-zinc-500 text-sm">{selectedMemberMedia.length} recuerdos encontrados</p>
                            </div>
                            <button onClick={() => setIsGalleryOpen(false)} className="p-2 bg-zinc-100 hover:bg-zinc-200 rounded-full transition-colors"><X size={24}/></button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-6 bg-zinc-50">
                            {selectedMemberMedia.length > 0 ? (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {selectedMemberMedia.map(item => (
                                        <a 
                                            key={item.id} 
                                            href={item.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="group relative aspect-square bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-zinc-100 block"
                                        >
                                            {item.type === MediaType.PHOTO && <img src={item.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"/>}
                                            {item.type === MediaType.VIDEO && (
                                                <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                                                    <Film className="text-white w-8 h-8"/>
                                                    <video src={item.url} className="absolute inset-0 w-full h-full object-cover opacity-60"/>
                                                </div>
                                            )}
                                            {item.type === MediaType.DOCUMENT && (
                                                <div className="w-full h-full flex flex-col items-center justify-center bg-rose-50 text-rose-400 p-4 text-center">
                                                    <FileText className="w-10 h-10 mb-2"/>
                                                    <span className="text-xs font-bold text-zinc-600 line-clamp-2">{item.title}</span>
                                                </div>
                                            )}
                                            {item.type === MediaType.AUDIO && (
                                                <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50 text-amber-400 p-4 text-center">
                                                    <Music className="w-10 h-10 mb-2"/>
                                                    <span className="text-xs font-bold text-zinc-600 line-clamp-2">{item.title}</span>
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                                <ExternalLink className="text-white opacity-0 group-hover:opacity-100 transform scale-50 group-hover:scale-100 transition-all"/>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-zinc-400">
                                    <ImageIcon size={48} className="mb-4 opacity-20"/>
                                    <p>No hay documentos etiquetados con este familiar.</p>
                                    <p className="text-sm mt-2">Puedes añadir archivos desde la edición del perfil.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Slideshow Overlay */}
            {isSlideshowOpen && (
                <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-center animate-[fadeIn_0.5s_ease-out]">
                    <button 
                        onClick={() => setIsSlideshowOpen(false)} 
                        className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[110]"
                    >
                        <X size={24}/>
                    </button>

                    <div className="w-full h-full flex flex-col items-center justify-center relative">
                        <div className="absolute inset-0 p-4 flex items-center justify-center">
                            {slideshowMedia[currentSlideIndex].type === MediaType.PHOTO ? (
                                <img 
                                    key={currentSlideIndex}
                                    src={slideshowMedia[currentSlideIndex].url} 
                                    className="max-w-full max-h-[85vh] object-contain animate-[zoomIn_4s_ease-out]" 
                                    alt="Slideshow"
                                />
                            ) : (
                                <video 
                                    key={currentSlideIndex}
                                    src={slideshowMedia[currentSlideIndex].url}
                                    className="max-w-full max-h-[85vh] object-contain"
                                    autoPlay
                                    controls={false}
                                    muted // Auto-play usually requires muted
                                    loop
                                />
                            )}
                        </div>
                        <div className="absolute bottom-10 left-0 right-0 text-center z-10 p-4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                            <p className="text-xl font-bold font-serif">{slideshowMedia[currentSlideIndex].title}</p>
                            <p className="text-xs font-bold text-white/70 uppercase tracking-widest mt-1">
                                {currentSlideIndex + 1} / {slideshowMedia.length}
                            </p>
                        </div>
                        
                        <button 
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setCurrentSlideIndex(prev => (prev - 1 + slideshowMedia.length) % slideshowMedia.length); 
                            }} 
                            className="absolute left-4 p-4 text-white/50 hover:text-white bg-black/20 rounded-full hover:bg-black/50 transition-all z-20"
                        >
                            <ChevronLeft size={32}/>
                        </button>
                        <button 
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setCurrentSlideIndex(prev => (prev + 1) % slideshowMedia.length); 
                            }} 
                            className="absolute right-4 p-4 text-white/50 hover:text-white bg-black/20 rounded-full hover:bg-black/50 transition-all z-20"
                        >
                            <ChevronRight size={32}/>
                        </button>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};
