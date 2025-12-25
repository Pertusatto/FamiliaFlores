import React, { useState, useEffect } from 'react';
import { User, UserRole, Booking, RoomType, BookingStatus, Announcement, RoomDetail, MediaType, RoomMedia } from '../types';
import { mockService } from '../services/mockService';
import { addDays, format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isWithinInterval, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, X, Lock, Plus, CalendarOff, Trash2, ShieldAlert, Megaphone, Edit2, Save, Search, Calendar as CalendarIcon, Info, ChevronLeft, ChevronRight, Image as ImageIcon, Video } from 'lucide-react';
import { RichText } from '../components/RichText';

interface EstanciasProps {
  user: User;
}

export const Estancias: React.FC<EstanciasProps> = ({ user }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [roomDetails, setRoomDetails] = useState<RoomDetail[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedRooms, setSelectedRooms] = useState<RoomType[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [feedback, setFeedback] = useState('');
  
  // Editing State
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);

  // Admin State
  const [adminMode, setAdminMode] = useState<'BLOCK' | 'APPROVE' | null>(null);

  // Room Details Editing (Admin)
  const [editingRoomId, setEditingRoomId] = useState<RoomType | null>(null);
  const [editRoomDesc, setEditRoomDesc] = useState('');
  const [editRoomMedia, setEditRoomMedia] = useState<RoomMedia[]>([]);

  // Carousel State
  const [activeSlides, setActiveSlides] = useState<Record<string, number>>({});

  // Announcements State
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [editAnnTitle, setEditAnnTitle] = useState('');
  const [editAnnMessage, setEditAnnMessage] = useState('');
  const [isAddingAnn, setIsAddingAnn] = useState(false);
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnMessage, setNewAnnMessage] = useState('');

  useEffect(() => { 
      refreshData();
  }, []);

  const refreshData = async () => {
      const b = await mockService.getBookings();
      const a = await mockService.getAnnouncements();
      const r = await mockService.getRoomDetails();
      setBookings(b);
      setAnnouncements(a);
      setRoomDetails(r);
  };

  const isAdmin = user.role === UserRole.ADMIN;
  const canBook = user.role !== UserRole.COLABORADOR;

  // Filter Estancia Announcements
  const estanciaAnnouncements = announcements.filter(a => a.type === 'ESTANCIA');

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getRoomStatusForDay = (date: Date, room: RoomType) => {
    return bookings.find(b => 
      b.rooms.includes(room) && 
      isWithinInterval(date, { start: parseISO(b.startDate), end: parseISO(b.endDate) }) &&
      (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.BLOCKED)
    );
  };

  const toggleRoomSelection = (room: RoomType) => {
    if (selectedRooms.includes(room)) setSelectedRooms(selectedRooms.filter(r => r !== room));
    else setSelectedRooms([...selectedRooms, room]);
  };

  const handleBookingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || selectedRooms.length === 0) return;

    if (new Date(startDate) >= new Date(endDate)) {
      setFeedback('La fecha de fin debe ser posterior a la de inicio.');
      return;
    }

    if (editingBookingId) {
        // Update existing booking
        const existing = bookings.find(b => b.id === editingBookingId);
        if (existing) {
            const updatedBooking: Booking = {
                ...existing,
                startDate: new Date(startDate).toISOString(),
                endDate: new Date(endDate).toISOString(),
                rooms: selectedRooms,
                status: existing.status
            };
            await mockService.updateBooking(updatedBooking);
            setFeedback('Reserva actualizada correctamente.');
            
            if (adminMode !== 'BLOCK') {
                await mockService.sendAdminNotification(
                    `Modificación de Reserva: ${user.name}`,
                    `El usuario ${user.name} ha modificado su reserva (ID: ${existing.id}). Nuevas fechas: ${startDate} al ${endDate}. Habitaciones: ${selectedRooms.join(', ')}.`
                );
            }
        }
        setEditingBookingId(null);
    } else {
        // Create new booking
        let status = BookingStatus.PENDING;
        if (isAdmin) {
           status = adminMode === 'BLOCK' ? BookingStatus.BLOCKED : BookingStatus.CONFIRMED;
        }

        const newBooking: Booking = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: adminMode === 'BLOCK' ? 'ADMINISTRACIÓN' : user.name,
          rooms: selectedRooms,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          status: status,
          createdAt: new Date().toISOString()
        };
        await mockService.addBooking(newBooking);
        setFeedback(adminMode === 'BLOCK' ? 'Periodo bloqueado correctamente.' : 'Solicitud enviada.');

        if (adminMode !== 'BLOCK') {
            await mockService.sendAdminNotification(
                `Nueva Solicitud de Reserva: ${user.name}`,
                `El usuario ${user.name} ha solicitado una reserva para ${selectedRooms.join(', ')} del ${startDate} al ${endDate}.`
            );
        }
    }

    refreshData();
    setStartDate('');
    setEndDate('');
    setSelectedRooms([]);
  };

  const handleEditBooking = (booking: Booking) => {
      setEditingBookingId(booking.id);
      setStartDate(booking.startDate.split('T')[0]);
      setEndDate(booking.endDate.split('T')[0]);
      setSelectedRooms(booking.rooms);
      setFeedback('Editando reserva...');
      if(booking.status !== BookingStatus.BLOCKED && adminMode === 'BLOCK') setAdminMode(null);
  };

  const handleDeleteBooking = async (id: string) => {
      const booking = bookings.find(b => b.id === id);
      
      if(window.confirm("¿Estás seguro de que quieres eliminar esta reserva permanentemente?")) {
          if (booking && booking.userId === user.id && user.role !== UserRole.ADMIN) {
               await mockService.sendAdminNotification(
                  `Cancelación de Reserva: ${user.name}`,
                  `El usuario ${user.name} ha cancelado su reserva (ID: ${id}) para las fechas ${booking.startDate.split('T')[0]} - ${booking.endDate.split('T')[0]}.`
              );
          }

          await mockService.deleteBooking(id);
          refreshData();
          if(editingBookingId === id) {
              setEditingBookingId(null);
              setStartDate('');
              setEndDate('');
              setSelectedRooms([]);
          }
      }
  };

  const updateStatus = async (id: string, status: BookingStatus) => {
    if(status === BookingStatus.REJECTED && !window.confirm("¿Seguro que deseas rechazar esta reserva?")) return;
    await mockService.updateBookingStatus(id, status);
    refreshData();
  };

  const deleteBlock = async (id: string) => {
     if(window.confirm("¿Desbloquear este periodo?")) {
        await mockService.deleteBooking(id);
        refreshData();
     }
  }

  // Room Details Handlers
  const handleEditRoom = (room: RoomType, detail: RoomDetail) => {
      setEditingRoomId(room);
      setEditRoomDesc(detail.description);
      setEditRoomMedia([...(detail.media || [])]);
  };

  const handleSaveRoom = async () => {
      if(editingRoomId) {
          await mockService.updateRoomDetails({ 
              id: editingRoomId, 
              description: editRoomDesc,
              media: editRoomMedia 
          });
          setEditingRoomId(null);
          refreshData();
      }
  };

  const handleAddMedia = async (e: React.ChangeEvent<HTMLInputElement>, type: MediaType) => {
      if (e.target.files && e.target.files[0]) {
          const url = await mockService.uploadFile(e.target.files[0]);
          if (editRoomMedia.length < 5) {
              setEditRoomMedia([...editRoomMedia, { url, type }]);
          }
      }
  };

  const handleRemoveMedia = (index: number) => {
      const newMedia = [...editRoomMedia];
      newMedia.splice(index, 1);
      setEditRoomMedia(newMedia);
  };

  const handleNextSlide = (roomId: string, max: number) => {
      setActiveSlides(prev => ({
          ...prev,
          [roomId]: ((prev[roomId] || 0) + 1) % max
      }));
  };

  const handlePrevSlide = (roomId: string, max: number) => {
      setActiveSlides(prev => ({
          ...prev,
          [roomId]: ((prev[roomId] || 0) - 1 + max) % max
      }));
  };

  // Announcement Handlers
  const handleEditAnn = (ann: Announcement) => {
    setEditingAnnId(ann.id);
    setEditAnnTitle(ann.title);
    setEditAnnMessage(ann.message);
  };

  const handleSaveAnn = async (id: string) => {
    await mockService.updateAnnouncement(id, editAnnMessage, editAnnTitle);
    refreshData();
    setEditingAnnId(null);
  };

  const handleDeleteAnn = async (id: string) => {
    if(window.confirm("¿Eliminar este aviso permanentemente?")) {
      await mockService.deleteAnnouncement(id);
      refreshData();
    }
  };

  const handleAddAnn = async () => {
    if (!newAnnTitle || !newAnnMessage) return;
    await mockService.addAnnouncement({
      id: Date.now().toString(),
      title: newAnnTitle,
      message: newAnnMessage,
      date: new Date().toISOString().split('T')[0],
      type: 'ESTANCIA'
    });
    refreshData();
    setIsAddingAnn(false);
    setNewAnnTitle('');
    setNewAnnMessage('');
  };

  const filteredBookings = bookings
      .filter(b => {
        if (isAdmin && adminMode === 'BLOCK') return b.status === BookingStatus.BLOCKED;
        if (isAdmin && adminMode === 'APPROVE') return b.status === BookingStatus.PENDING;
        if (isAdmin) return true;
        return b.userId === user.id;
      })
      .filter(b => {
          const searchLower = searchTerm.toLowerCase();
          return (
              b.userName.toLowerCase().includes(searchLower) ||
              b.status.toLowerCase().includes(searchLower) ||
              b.rooms.some(r => r.toLowerCase().includes(searchLower))
          );
      });

  return (
    <div className="space-y-10 p-6">
      <div className="flex justify-between items-end border-b border-zinc-200 pb-8">
        <div>
          <h2 className="text-4xl font-serif font-bold text-zinc-900">Estancias</h2>
          <p className="text-zinc-500 mt-2 font-light text-lg">Gestión y reserva de espacios.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
            
            {/* Announcements Board (MOVED TO TOP) */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-10">
                <div className="flex items-center justify-between mb-8 border-b border-zinc-50 pb-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-rose-50 rounded-full text-rose-500">
                            <Megaphone className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-serif font-bold text-2xl text-zinc-800">Tablón de Estancias</h3>
                            <p className="text-zinc-400 text-sm">Normas y avisos importantes</p>
                        </div>
                    </div>
                    {isAdmin && !isAddingAnn && (
                        <button onClick={() => setIsAddingAnn(true)} className="flex items-center bg-zinc-900 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-zinc-800 transition-colors">
                        <Plus className="w-4 h-4 mr-2" /> Nuevo Aviso
                        </button>
                    )}
                </div>

                {isAddingAnn && (
                    <div className="mb-8 bg-zinc-50 p-6 rounded-3xl border border-zinc-200">
                        <input 
                        className="w-full mb-4 p-4 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-rose-200 font-serif font-bold text-lg bg-white" 
                        placeholder="Título del anuncio"
                        value={newAnnTitle} onChange={e => setNewAnnTitle(e.target.value)}
                        />
                        <textarea 
                        className="w-full mb-6 p-4 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-rose-200 min-h-[100px] bg-white text-zinc-600" 
                        placeholder="Escribe el mensaje aquí..."
                        value={newAnnMessage} onChange={e => setNewAnnMessage(e.target.value)}
                        />
                        <div className="flex justify-end space-x-4">
                        <button onClick={() => setIsAddingAnn(false)} className="px-6 py-3 text-zinc-500 hover:text-zinc-800 font-bold">Cancelar</button>
                        <button onClick={handleAddAnn} className="bg-zinc-900 text-white px-8 py-3 rounded-full hover:bg-black transition-colors font-bold">Publicar</button>
                        </div>
                    </div>
                )}

                <div className="space-y-4">
                    {estanciaAnnouncements.map(ann => (
                        <div key={ann.id} className="group relative bg-zinc-50 p-6 rounded-3xl border border-transparent hover:border-rose-100 transition-all">
                             <div className="flex justify-between items-start mb-2">
                                <div className="flex-1 mr-2">
                                    {editingAnnId === ann.id ? (
                                        <input value={editAnnTitle} onChange={e => setEditAnnTitle(e.target.value)} className="font-bold text-lg font-serif text-zinc-800 bg-white border p-2 rounded-lg w-full"/>
                                    ) : (
                                        <h4 className="font-bold text-lg font-serif text-zinc-800">{ann.title}</h4>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest bg-white px-2 py-1 rounded-full border border-rose-100 whitespace-nowrap">{ann.date}</span>
                                    {isAdmin && editingAnnId !== ann.id && (
                                        <div className="flex gap-1">
                                            <button onClick={() => handleEditAnn(ann)} className="p-1.5 text-zinc-400 hover:text-zinc-800 bg-white rounded-full shadow-sm border border-zinc-100"><Edit2 className="w-3 h-3" /></button>
                                            <button onClick={() => handleDeleteAnn(ann.id)} className="p-1.5 text-zinc-400 hover:text-red-600 bg-white rounded-full shadow-sm border border-zinc-100"><Trash2 className="w-3 h-3" /></button>
                                        </div>
                                    )}
                                </div>
                             </div>

                             {editingAnnId === ann.id ? (
                                <div className="mt-2">
                                <textarea 
                                    value={editAnnMessage}
                                    onChange={(e) => setEditAnnMessage(e.target.value)}
                                    className="w-full p-4 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-rose-200 text-sm"
                                    rows={3}
                                />
                                <div className="flex justify-end space-x-2 mt-3">
                                    <button onClick={() => setEditingAnnId(null)} className="text-xs text-zinc-500 hover:text-zinc-800 font-bold">Cancelar</button>
                                    <button onClick={() => handleSaveAnn(ann.id)} className="flex items-center text-xs bg-zinc-900 text-white px-4 py-2 rounded-full hover:bg-black transition-colors">
                                    <Save className="w-3 h-3 mr-1" /> Guardar
                                    </button>
                                </div>
                                </div>
                            ) : (
                                <RichText className="text-zinc-600 text-sm leading-relaxed whitespace-pre-wrap" text={ann.message} />
                            )}
                        </div>
                    ))}
                    {estanciaAnnouncements.length === 0 && <p className="text-zinc-400 italic text-center py-4">No hay anuncios activos.</p>}
                </div>
            </div>

            {/* Room Information Section */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-8">
                <h3 className="font-serif font-bold text-2xl text-zinc-800 mb-6 flex items-center">
                    <Info className="w-5 h-5 mr-2 text-rose-500"/> Información de Espacios
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Object.values(RoomType).map(room => {
                        const detail = roomDetails.find(r => r.id === room) || { id: room, description: 'Sin descripción.', media: [] };
                        const mediaList = detail.media || [];
                        const currentIndex = activeSlides[room] || 0;
                        const currentMedia = mediaList[currentIndex];
                        
                        return (
                            <div key={room} className="bg-zinc-50 rounded-2xl border border-zinc-100 relative group overflow-hidden flex flex-col">
                                {editingRoomId === room ? (
                                    <div className="p-4 space-y-4">
                                        <h4 className="font-bold text-zinc-900 text-lg">{room}</h4>
                                        <div className="grid grid-cols-3 gap-2">
                                            {editRoomMedia.map((m, idx) => (
                                                <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-zinc-200">
                                                    {m.type === MediaType.PHOTO ? (
                                                        <img src={m.url} className="w-full h-full object-cover"/>
                                                    ) : (
                                                        <video src={m.url} className="w-full h-full object-cover"/>
                                                    )}
                                                    <button onClick={() => handleRemoveMedia(idx)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"><X size={10}/></button>
                                                </div>
                                            ))}
                                            {editRoomMedia.length < 5 && (
                                                <div className="flex flex-col gap-1">
                                                    <label className="flex-1 border-2 border-dashed border-zinc-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-zinc-100">
                                                        <ImageIcon size={16} className="text-zinc-400"/>
                                                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleAddMedia(e, MediaType.PHOTO)}/>
                                                    </label>
                                                    <label className="flex-1 border-2 border-dashed border-zinc-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-zinc-100">
                                                        <Video size={16} className="text-zinc-400"/>
                                                        <input type="file" className="hidden" accept="video/*" onChange={(e) => handleAddMedia(e, MediaType.VIDEO)}/>
                                                    </label>
                                                </div>
                                            )}
                                        </div>
                                        <textarea 
                                            value={editRoomDesc}
                                            onChange={e => setEditRoomDesc(e.target.value)}
                                            className="w-full p-2 text-sm border rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-rose-200"
                                            rows={3}
                                        />
                                        <div className="flex justify-end gap-2">
                                            <button onClick={() => setEditingRoomId(null)} className="text-xs text-zinc-500 font-bold">Cancelar</button>
                                            <button onClick={handleSaveRoom} className="text-xs bg-zinc-900 text-white px-3 py-1 rounded-full">Guardar</button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Carousel */}
                                        <div className="relative aspect-video bg-zinc-200">
                                            {mediaList.length > 0 ? (
                                                <>
                                                    {currentMedia.type === MediaType.PHOTO ? (
                                                        <img src={currentMedia.url} className="w-full h-full object-cover" alt={room} />
                                                    ) : (
                                                        <video src={currentMedia.url} controls className="w-full h-full object-cover" />
                                                    )}
                                                    
                                                    {mediaList.length > 1 && (
                                                        <>
                                                            <button onClick={() => handlePrevSlide(room, mediaList.length)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full hover:bg-black/50"><ChevronLeft size={16}/></button>
                                                            <button onClick={() => handleNextSlide(room, mediaList.length)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full hover:bg-black/50"><ChevronRight size={16}/></button>
                                                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                                                                {mediaList.map((_, idx) => (
                                                                    <div key={idx} className={`w-1.5 h-1.5 rounded-full ${idx === currentIndex ? 'bg-white' : 'bg-white/50'}`}></div>
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">Sin fotos</div>
                                            )}
                                        </div>

                                        <div className="p-6 pt-4">
                                            <h4 className="font-bold text-zinc-900 text-lg mb-2">{room}</h4>
                                            <p className="text-zinc-600 text-sm leading-relaxed min-h-[60px]">{detail.description}</p>
                                        </div>
                                        
                                        {isAdmin && (
                                            <button 
                                                onClick={() => handleEditRoom(room, detail)}
                                                className="absolute top-2 right-2 p-2 bg-white/80 backdrop-blur rounded-full text-zinc-600 hover:text-zinc-900 opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-sm"
                                                title="Editar espacio"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Calendar View */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-10 overflow-hidden">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="font-bold text-2xl font-serif text-zinc-800 capitalize">{format(currentMonth, 'MMMM yyyy', { locale: es })}</h3>
                    <div className="flex space-x-2 bg-zinc-50 rounded-full p-2">
                        <button onClick={() => setCurrentMonth(addDays(currentMonth, -30))} className="px-6 py-2 rounded-full hover:bg-white hover:shadow-sm text-sm font-bold text-zinc-600 transition-all">Anterior</button>
                        <button onClick={() => setCurrentMonth(addDays(currentMonth, 30))} className="px-6 py-2 rounded-full hover:bg-white hover:shadow-sm text-sm font-bold text-zinc-600 transition-all">Siguiente</button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <div className="min-w-[700px]">
                        {/* Header Days */}
                        <div className="grid grid-cols-[100px_repeat(31,1fr)] gap-1 mb-4">
                            <div className="font-bold text-zinc-400 text-xs uppercase tracking-wider mt-auto"></div>
                            {daysInMonth.map(d => (
                                <div key={d.toString()} className="text-center text-xs font-bold text-zinc-400">
                                    {format(d, 'd')}
                                </div>
                            ))}
                        </div>

                        {/* Rooms Rows */}
                        {Object.values(RoomType).map(room => (
                            <div key={room} className="grid grid-cols-[100px_repeat(31,1fr)] gap-1 mb-4 items-center group">
                                <div className="text-sm font-bold text-zinc-600 font-serif">{room}</div>
                                {daysInMonth.map(d => {
                                    const booking = getRoomStatusForDay(d, room);
                                    let bgClass = 'bg-zinc-50 border border-zinc-100'; 
                                    if (booking) {
                                        if (booking.status === BookingStatus.BLOCKED) bgClass = 'bg-zinc-800 border-zinc-800'; 
                                        else bgClass = 'bg-rose-300 border-rose-300 shadow-sm';
                                    }
                                    return (
                                        <div 
                                            key={d.toString()} 
                                            className={`h-12 rounded-lg ${bgClass} transition-all duration-300 ${!booking && 'group-hover:bg-rose-50'}`}
                                            title={booking ? `${booking.status}: ${booking.userName}` : 'Libre'}
                                        />
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="mt-8 flex gap-8 text-sm text-zinc-500 font-medium">
                    <div className="flex items-center"><div className="w-4 h-4 border border-zinc-200 bg-zinc-50 mr-3 rounded-md"></div> Libre</div>
                    <div className="flex items-center"><div className="w-4 h-4 bg-rose-300 mr-3 rounded-md"></div> Ocupado</div>
                    <div className="flex items-center"><div className="w-4 h-4 bg-zinc-800 mr-3 rounded-md"></div> Bloqueado</div>
                </div>
            </div>
        </div>

        {/* Action Panel */}
        <div className="space-y-6">
          
          {/* Admin Controls */}
          {isAdmin && (
            <div className="flex gap-4 p-2 bg-zinc-100 rounded-full mb-4">
              <button 
                onClick={() => setAdminMode(adminMode === 'BLOCK' ? null : 'BLOCK')} 
                className={`flex-1 py-3 rounded-full text-sm font-bold flex items-center justify-center transition-all ${adminMode === 'BLOCK' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-white'}`}
              >
                <ShieldAlert className="w-4 h-4 mr-2" /> Bloquear
              </button>
              <button 
                onClick={() => setAdminMode(adminMode === 'APPROVE' ? null : 'APPROVE')} 
                className={`flex-1 py-3 rounded-full text-sm font-bold flex items-center justify-center transition-all ${adminMode === 'APPROVE' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-white'}`}
              >
                <Check className="w-4 h-4 mr-2" /> Aprobar
              </button>
            </div>
          )}

          {canBook && (
            <div className={`p-8 rounded-[2.5rem] shadow-sm border transition-colors ${adminMode === 'BLOCK' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-100'}`}>
              <div className="flex justify-between items-start mb-6">
                  <h3 className={`text-2xl font-serif font-bold ${adminMode === 'BLOCK' ? 'text-white' : 'text-zinc-800'}`}>
                    {editingBookingId ? 'Editar Reserva' : (adminMode === 'BLOCK' ? 'Bloquear Fechas' : (isAdmin ? 'Crear Reserva' : 'Solicitar Reserva'))}
                  </h3>
                  {editingBookingId && (
                      <button onClick={() => { setEditingBookingId(null); setStartDate(''); setEndDate(''); setSelectedRooms([]); }} className="text-xs font-bold text-red-500 underline">Cancelar</button>
                  )}
              </div>
              
              <form onSubmit={handleBookingRequest} className="space-y-6">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-widest mb-3 ${adminMode === 'BLOCK' ? 'text-zinc-400' : 'text-zinc-400'}`}>Habitaciones</label>
                  <div className="space-y-3">
                    {Object.values(RoomType).map(room => (
                      <div key={room} 
                        onClick={() => toggleRoomSelection(room)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between 
                          ${selectedRooms.includes(room) 
                             ? (adminMode === 'BLOCK' ? 'bg-zinc-700 border-zinc-600 text-white' : 'bg-rose-50 border-rose-200 text-rose-900') 
                             : (adminMode === 'BLOCK' ? 'bg-zinc-800 border-zinc-800 text-zinc-400 hover:bg-zinc-700' : 'bg-zinc-50 border-transparent hover:bg-zinc-100 text-zinc-600')}`}
                      >
                        <span className="font-bold">{room}</span>
                        {selectedRooms.includes(room) && <Check className={`w-5 h-5 ${adminMode === 'BLOCK' ? 'text-white' : 'text-rose-500'}`}/>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Llegada</label>
                    <div className={`flex items-center rounded-2xl overflow-hidden ${adminMode === 'BLOCK' ? 'bg-zinc-800' : 'bg-zinc-50 focus-within:ring-2 focus-within:ring-rose-200'}`}>
                        <div className="pl-4 text-zinc-400"><CalendarIcon size={18}/></div>
                        <input 
                            type="date" 
                            required 
                            value={startDate} 
                            onChange={(e) => setStartDate(e.target.value)} 
                            className={`w-full p-4 border-none font-bold outline-none bg-transparent ${adminMode === 'BLOCK' ? 'text-white' : 'text-zinc-800'}`} 
                        />
                    </div>
                  </div>
                  <div className="relative">
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Salida</label>
                    <div className={`flex items-center rounded-2xl overflow-hidden ${adminMode === 'BLOCK' ? 'bg-zinc-800' : 'bg-zinc-50 focus-within:ring-2 focus-within:ring-rose-200'}`}>
                        <div className="pl-4 text-zinc-400"><CalendarIcon size={18}/></div>
                        <input 
                            type="date" 
                            required 
                            value={endDate} 
                            onChange={(e) => setEndDate(e.target.value)} 
                            className={`w-full p-4 border-none font-bold outline-none bg-transparent ${adminMode === 'BLOCK' ? 'text-white' : 'text-zinc-800'}`} 
                        />
                    </div>
                  </div>
                </div>

                {feedback && <p className="text-sm text-zinc-900 font-bold bg-white p-3 rounded-xl text-center">{feedback}</p>}

                <button type="submit" className={`w-full py-4 rounded-2xl font-bold text-lg transition-all shadow-xl ${adminMode === 'BLOCK' ? 'bg-white text-zinc-900 hover:bg-zinc-200' : 'bg-zinc-900 text-white hover:bg-black'}`}>
                  {editingBookingId ? 'Actualizar' : (adminMode === 'BLOCK' ? 'Bloquear' : (isAdmin ? 'Confirmar' : 'Enviar'))}
                </button>
              </form>
            </div>
          )}
          
          {/* List View - Context Aware */}
          <div className="bg-zinc-50 p-8 rounded-[2.5rem]">
             <h3 className="font-serif font-bold text-lg text-zinc-800 mb-6">
               {isAdmin && adminMode === 'BLOCK' ? 'Bloqueos Activos' : (isAdmin && adminMode === 'APPROVE' ? 'Solicitudes Pendientes' : 'Mis Reservas')}
             </h3>
             
             {/* Search */}
             <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                    type="text"
                    placeholder="Buscar reservas..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-zinc-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
             </div>

             <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                {filteredBookings
                  .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map(b => (
                  <div key={b.id} className="p-5 rounded-2xl bg-white shadow-sm flex justify-between items-center group">
                     <div>
                       <div className="flex gap-2 mb-2">
                         {b.rooms.map(r => <span key={r} className="text-[10px] font-bold bg-zinc-100 px-3 py-1 rounded-full text-zinc-600 uppercase tracking-wide">{r}</span>)}
                       </div>
                       <p className="text-sm font-bold text-zinc-800 mb-1">{format(parseISO(b.startDate), 'd MMM')} - {format(parseISO(b.endDate), 'd MMM')}</p>
                       <span className={`text-xs font-bold ${b.status === BookingStatus.CONFIRMED ? 'text-rose-500' : b.status === BookingStatus.BLOCKED ? 'text-zinc-500' : 'text-orange-500'}`}>{b.status} {isAdmin && b.userName !== 'ADMINISTRACIÓN' && `• ${b.userName}`}</span>
                     </div>
                     
                     <div className="flex gap-2">
                        {/* Admin Approving */}
                        {isAdmin && adminMode === 'APPROVE' && b.status === BookingStatus.PENDING && (
                           <>
                             <button onClick={() => updateStatus(b.id, BookingStatus.CONFIRMED)} className="p-2 bg-rose-100 text-rose-700 rounded-full hover:bg-rose-200"><Check size={16}/></button>
                             <button onClick={() => updateStatus(b.id, BookingStatus.REJECTED)} className="p-2 bg-zinc-200 text-zinc-700 rounded-full hover:bg-zinc-300"><X size={16}/></button>
                           </>
                        )}
                        
                        {/* Edit/Delete for Admin or Author (Pending/Confirmed/Blocked) */}
                        {((isAdmin) || (b.userId === user.id && b.status === BookingStatus.PENDING)) && (
                            <>
                                <button onClick={() => handleEditBooking(b)} className="p-2 bg-zinc-100 text-zinc-500 rounded-full hover:bg-zinc-200 hover:text-zinc-800 transition-colors" title="Editar">
                                    <Edit2 size={14}/>
                                </button>
                                <button onClick={() => handleDeleteBooking(b.id)} className="p-2 bg-zinc-100 text-zinc-500 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors" title="Eliminar">
                                    <Trash2 size={14}/>
                                </button>
                            </>
                        )}
                        
                        {/* Just delete/unlock if it's a block */}
                        {isAdmin && adminMode === 'BLOCK' && b.status === BookingStatus.BLOCKED && !b.userId && (
                           <button onClick={() => deleteBlock(b.id)} className="p-2 bg-zinc-200 text-zinc-700 rounded-full hover:bg-zinc-300"><Trash2 size={16}/></button>
                        )}
                     </div>
                  </div>
                ))}
                {filteredBookings.length === 0 && (
                    <p className="text-sm text-zinc-400 italic text-center">No hay registros.</p>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};