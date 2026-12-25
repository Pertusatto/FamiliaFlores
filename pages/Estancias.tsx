
import React, { useState, useEffect } from 'react';
import { User, Booking, Announcement, RoomDetail, BookingStatus, UserRole, MediaType } from '../types';
import { mockService } from '../services/mockService';
import { Info, Plus, Edit3, Save, X, Image as ImageIcon, Upload, Loader2, Trash2, Home, Check, Calendar as CalendarIcon, Ban, UserCheck, AlertCircle, Shield, Clock } from 'lucide-react';
import { parseISO, isWithinInterval, format, addDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { RichText } from '../components/RichText';

interface EstanciasProps {
  user: User;
}

export const Estancias: React.FC<EstanciasProps> = ({ user }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [roomDetails, setRoomDetails] = useState<RoomDetail[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // General Info Block State
  const [infoText, setInfoText] = useState('');
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [editedInfoText, setEditedInfoText] = useState('');

  // Room Editing State
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [tempRoomData, setTempRoomData] = useState<RoomDetail | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  // Booking Request State (Standard User)
  const [isRequesting, setIsRequesting] = useState(false);
  const [userEditingBookingId, setUserEditingBookingId] = useState<string | null>(null); // Track if user is editing an existing booking
  const [requestForm, setRequestForm] = useState({
      startDate: '',
      endDate: '',
      selectedRooms: [] as string[]
  });

  // Admin Booking Management State
  const [isAdminModalOpen, setAdminModalOpen] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({
      userId: '',
      userName: '', // For display or manual entry if blocked
      startDate: '',
      endDate: '',
      selectedRooms: [] as string[],
      status: BookingStatus.CONFIRMED
  });

  const isAdmin = user.role === UserRole.ADMIN;

  useEffect(() => { 
      refreshData();
  }, []);

  const refreshData = async () => {
      try {
          const b = await mockService.getBookings();
          const a = await mockService.getAnnouncements();
          const r = await mockService.getRoomDetails();
          const i = await mockService.getEstanciasInfo();
          setBookings(b || []);
          setAnnouncements(a || []);
          setRoomDetails(r || []);
          setInfoText(i || '');
          
          if (isAdmin) {
              const u = await mockService.getUsers();
              setAllUsers(u);
          }
      } catch (err) {
          console.error("Error loading Estancias data:", err);
      }
  };

  const handleSaveInfo = async () => {
      try {
          await mockService.updateEstanciasInfo(editedInfoText);
          setInfoText(editedInfoText);
          setIsEditingInfo(false);
      } catch (err) {
          console.error('Error saving info:', err);
          alert('Error al guardar la información.');
      }
  };

  // --- Room Management ---
  const handleEditRoom = (room: RoomDetail) => {
      setEditingRoomId(room.id);
      setTempRoomData({ ...room });
      setIsCreatingRoom(false);
  };

  const handleAddRoom = () => {
      setTempRoomData({ id: '', description: '', media: [] });
      setEditingRoomId('new');
      setIsCreatingRoom(true);
  };

  const handleCancelEditRoom = () => {
      setEditingRoomId(null);
      setTempRoomData(null);
      setIsCreatingRoom(false);
  };

  const handleSaveRoom = async () => {
      if (!tempRoomData || !tempRoomData.id) return;
      try {
          await mockService.updateRoomDetails(tempRoomData);
          setEditingRoomId(null);
          setTempRoomData(null);
          setIsCreatingRoom(false);
          refreshData();
      } catch (err) {
          console.error('Error saving room:', err);
          alert('Error al guardar la estancia.');
      }
  };

  const handleDeleteRoom = async (id: string) => {
      if (window.confirm("¿Seguro que quieres eliminar esta habitación? Se borrarán sus datos de disponibilidad.")) {
          try {
              await mockService.deleteRoomDetail(id);
              setEditingRoomId(null);
              refreshData();
          } catch (err) {
              console.error('Error deleting room:', err);
              alert('Error al eliminar la estancia.');
          }
      }
  };

  const handleRoomImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0] && tempRoomData) {
          setIsUploading(true);
          try {
              const url = await mockService.uploadFile(e.target.files[0]);
              const newMedia = [...(tempRoomData.media || [])];
              
              // Replace the first image or add if empty
              if (newMedia.length > 0 && newMedia[0].type === MediaType.PHOTO) {
                  newMedia[0] = { ...newMedia[0], url: url };
              } else {
                  newMedia.unshift({ type: MediaType.PHOTO, url: url });
              }
              
              setTempRoomData({ ...tempRoomData, media: newMedia });
          } catch (error) {
              console.error("Error uploading room image", error);
              alert("Error al subir la imagen.");
          } finally {
              setIsUploading(false);
              e.target.value = '';
          }
      }
  };

  // --- User Booking Request Logic ---
  
  const handleOpenNewRequest = () => {
      setUserEditingBookingId(null);
      setRequestForm({ startDate: '', endDate: '', selectedRooms: [] });
      setIsRequesting(true);
  };

  const handleEditOwnBooking = (booking: Booking) => {
      setUserEditingBookingId(booking.id);
      setRequestForm({
          startDate: booking.startDate.split('T')[0],
          endDate: booking.endDate.split('T')[0],
          selectedRooms: booking.rooms
      });
      setIsRequesting(true);
  };

  const handleToggleRequestRoom = (roomId: string) => {
      setRequestForm(prev => {
          const rooms = prev.selectedRooms.includes(roomId)
              ? prev.selectedRooms.filter(r => r !== roomId)
              : [...prev.selectedRooms, roomId];
          return { ...prev, selectedRooms: rooms };
      });
  };

  const handleSubmitRequest = async () => {
      if (!requestForm.startDate || !requestForm.endDate || requestForm.selectedRooms.length === 0) {
          alert("Por favor selecciona fechas y al menos una habitación.");
          return;
      }
      if (requestForm.endDate < requestForm.startDate) {
          alert("La fecha de salida no puede ser anterior a la de entrada.");
          return;
      }

      try {
          if (userEditingBookingId) {
              // Update existing booking
              const existingBooking = bookings.find(b => b.id === userEditingBookingId);
              if (existingBooking) {
                  await mockService.updateBooking({
                      ...existingBooking,
                      rooms: requestForm.selectedRooms,
                      startDate: requestForm.startDate,
                      endDate: requestForm.endDate,
                      status: existingBooking.status === BookingStatus.REJECTED ? BookingStatus.PENDING : existingBooking.status
                  });
                  alert("Reserva actualizada.");
              }
          } else {
              // Create new booking
              await mockService.addBooking({
                  id: Date.now().toString(),
                  userId: user.id,
                  userName: user.name,
                  rooms: requestForm.selectedRooms,
                  startDate: requestForm.startDate,
                  endDate: requestForm.endDate,
                  status: BookingStatus.PENDING,
                  createdAt: new Date().toISOString()
              });
              alert("Solicitud enviada correctamente. Queda pendiente de aprobación.");
          }

          setIsRequesting(false);
          setUserEditingBookingId(null);
          setRequestForm({ startDate: '', endDate: '', selectedRooms: [] });
          refreshData();
      } catch (err) {
          console.error('Error submitting booking:', err);
          alert('Error al guardar la reserva.');
      }
  };

  const handleDeleteBooking = async (id: string) => {
      if(window.confirm('¿Eliminar esta reserva permanentemente?')) {
          try {
              await mockService.deleteBooking(id);
              refreshData();
          } catch (err) {
              console.error('Error deleting booking:', err);
              alert('Error al eliminar la reserva.');
          }
      }
  };

  // --- Admin Booking Management ---
  const handleApproveBooking = async (id: string) => {
      try {
          await mockService.updateBookingStatus(id, BookingStatus.CONFIRMED);
          refreshData();
      } catch (err) {
          console.error('Error approving booking:', err);
          alert('Error al aprobar la reserva.');
      }
  };

  const handleRejectBooking = async (id: string) => {
      if(window.confirm('¿Rechazar esta solicitud?')) {
          try {
              await mockService.updateBookingStatus(id, BookingStatus.REJECTED);
              refreshData();
          } catch (err) {
              console.error('Error rejecting booking:', err);
              alert('Error al rechazar la solicitud.');
          }
      }
  };

  const openAdminModal = (booking?: Booking) => {
      if (booking) {
          setEditingBookingId(booking.id);
          setAdminForm({
              userId: booking.userId,
              userName: booking.userName,
              startDate: booking.startDate.split('T')[0], // ensure format YYYY-MM-DD
              endDate: booking.endDate.split('T')[0],
              selectedRooms: booking.rooms,
              status: booking.status
          });
      } else {
          setEditingBookingId(null);
          // Default to current user (Admin) for blocks
          setAdminForm({
              userId: user.id,
              userName: user.name,
              startDate: '',
              endDate: '',
              selectedRooms: [],
              status: BookingStatus.BLOCKED // Default to Block for new admin actions
          });
      }
      setAdminModalOpen(true);
  };

  const handleAdminFormRoomToggle = (roomId: string) => {
      setAdminForm(prev => {
          const rooms = prev.selectedRooms.includes(roomId)
              ? prev.selectedRooms.filter(r => r !== roomId)
              : [...prev.selectedRooms, roomId];
          return { ...prev, selectedRooms: rooms };
      });
  };

  const handleAdminSave = async () => {
      if (!adminForm.startDate || !adminForm.endDate || adminForm.selectedRooms.length === 0) {
          alert("Faltan datos obligatorios.");
          return;
      }
      if (adminForm.endDate < adminForm.startDate) {
          alert("La fecha de salida no puede ser anterior a la de entrada.");
          return;
      }

      // Logic to resolve Name if selected from list
      let finalName = adminForm.userName;
      if (adminForm.status !== BookingStatus.BLOCKED && adminForm.userId) {
          const selectedUser = allUsers.find(u => u.id === adminForm.userId);
          if (selectedUser) finalName = selectedUser.name;
      } else if (adminForm.status === BookingStatus.BLOCKED && !adminForm.userName) {
          finalName = "Bloqueado / Mantenimiento";
      }

      const bookingData: Booking = {
          id: editingBookingId || Date.now().toString(),
          userId: adminForm.userId || 'system',
          userName: finalName,
          rooms: adminForm.selectedRooms,
          startDate: adminForm.startDate,
          endDate: adminForm.endDate,
          status: adminForm.status,
          createdAt: new Date().toISOString()
      };

      try {
          if (editingBookingId) {
              await mockService.updateBooking(bookingData);
          } else {
              await mockService.addBooking(bookingData);
          }
          setAdminModalOpen(false);
          refreshData();
      } catch (err) {
          console.error('Error saving admin booking:', err);
          alert('Error al guardar la reserva.');
      }
  };

  const getRoomStatusForDay = (date: Date, roomId: string) => {
    return bookings.find(b => {
      try {
          if (!b.startDate || !b.endDate) return false;
          const hasRoom = Array.isArray(b.rooms) && b.rooms.includes(roomId);
          return hasRoom && 
                 isWithinInterval(date, { start: parseISO(b.startDate), end: parseISO(b.endDate) }) &&
                 (b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.BLOCKED);
      } catch (e) {
          return false;
      }
    });
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate)
  });

  const pendingBookings = bookings.filter(b => b.status === BookingStatus.PENDING);
  const myBookings = bookings.filter(b => b.userId === user.id).sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

  return (
    <div className="p-6 space-y-8 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
           <h2 className="text-4xl font-serif font-bold text-zinc-900">Estancias</h2>
           <p className="text-zinc-500 mt-1">Gestión de reservas y ocupación de la casa.</p>
        </div>
        <div className="flex gap-2">
           <button onClick={() => setCurrentDate(addDays(currentDate, -30))} className="px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm font-bold">Mes Anterior</button>
           <button onClick={() => setCurrentDate(addDays(currentDate, 30))} className="px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm font-bold">Mes Siguiente</button>
        </div>
      </div>

      {/* Admin Pending Requests Panel */}
      {isAdmin && pendingBookings.length > 0 && (
          <div className="bg-amber-50 p-6 rounded-[2rem] border border-amber-100 shadow-sm animate-in fade-in slide-in-from-top-4">
              <h3 className="font-serif font-bold text-amber-800 mb-4 flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2"/> Solicitudes Pendientes ({pendingBookings.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingBookings.map(booking => (
                      <div key={booking.id} className="bg-white p-4 rounded-xl shadow-sm border border-amber-100">
                          <div className="flex justify-between items-start mb-2">
                              <span className="font-bold text-zinc-800">{booking.userName}</span>
                              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-bold">Pendiente</span>
                          </div>
                          <p className="text-xs text-zinc-500 mb-1">
                              {new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-zinc-400 mb-3 italic">
                              {booking.rooms.join(', ')}
                          </p>
                          <div className="flex gap-2 justify-end border-t border-zinc-50 pt-3">
                              <button onClick={() => handleRejectBooking(booking.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-full" title="Rechazar"><X size={16}/></button>
                              <button onClick={() => openAdminModal(booking)} className="p-2 text-zinc-400 hover:bg-zinc-50 rounded-full" title="Editar"><Edit3 size={16}/></button>
                              <button onClick={() => handleApproveBooking(booking.id)} className="p-2 bg-emerald-100 text-emerald-600 hover:bg-emerald-200 rounded-full" title="Aprobar"><Check size={16}/></button>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* MY BOOKINGS SECTION - Visible to everyone */}
      {myBookings.length > 0 && (
          <div className="bg-white p-6 rounded-[2rem] border border-zinc-100 shadow-sm">
              <h3 className="font-serif font-bold text-zinc-800 mb-4 flex items-center">
                  <Home className="w-5 h-5 mr-2 text-rose-500"/> Mis Reservas y Solicitudes
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {myBookings.map(booking => (
                      <div key={booking.id} className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 relative group">
                          <div className="flex justify-between items-start mb-2">
                              <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider
                                  ${booking.status === BookingStatus.CONFIRMED ? 'bg-emerald-100 text-emerald-700' : 
                                    booking.status === BookingStatus.REJECTED ? 'bg-red-100 text-red-700' :
                                    booking.status === BookingStatus.PENDING ? 'bg-amber-100 text-amber-700' : 'bg-zinc-200 text-zinc-600'}
                              `}>
                                  {booking.status}
                              </span>
                              
                              <div className="flex gap-1">
                                  <button onClick={() => handleEditOwnBooking(booking)} className="p-1 text-zinc-400 hover:text-zinc-800" title="Editar Solicitud">
                                      <Edit3 size={14}/>
                                  </button>
                                  <button onClick={() => handleDeleteBooking(booking.id)} className="p-1 text-zinc-400 hover:text-red-500" title="Cancelar / Eliminar">
                                      <X size={14}/>
                                  </button>
                              </div>
                          </div>
                          
                          <p className="text-sm font-bold text-zinc-800 mb-1 flex items-center">
                              <CalendarIcon className="w-3 h-3 mr-1 text-zinc-400"/>
                              {new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-zinc-500 line-clamp-1">
                              {booking.rooms.join(', ')}
                          </p>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* Info Block */}
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-zinc-100 relative group">
          <div className="flex justify-between items-start mb-4">
              <h3 className="font-serif font-bold text-xl text-zinc-800">Información General</h3>
              {isAdmin && !isEditingInfo && (
                  <button onClick={() => { setEditedInfoText(infoText); setIsEditingInfo(true); }} className="text-zinc-400 hover:text-zinc-800">
                      <Edit3 className="w-5 h-5"/>
                  </button>
              )}
          </div>
          
          {isEditingInfo ? (
              <div className="space-y-4">
                  <textarea 
                      className="w-full p-4 border border-zinc-200 rounded-xl bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-rose-200 min-h-[150px]"
                      value={editedInfoText}
                      onChange={e => setEditedInfoText(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                      <button onClick={() => setIsEditingInfo(false)} className="px-4 py-2 text-zinc-500 font-bold hover:bg-zinc-100 rounded-lg">Cancelar</button>
                      <button onClick={handleSaveInfo} className="px-4 py-2 bg-zinc-900 text-white font-bold rounded-lg hover:bg-black">Guardar</button>
                  </div>
              </div>
          ) : (
              <div className="prose prose-zinc max-w-none text-zinc-600">
                  {infoText ? <RichText text={infoText}/> : <em className="text-zinc-400">Sin información adicional.</em>}
              </div>
          )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-6">
            {/* Calendar Table - Uses Dynamic Room List */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-zinc-100 overflow-hidden">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="font-bold text-xl font-serif capitalize">{format(currentDate, 'MMMM yyyy', { locale: es })}</h3>
               </div>
               
               <div className="overflow-x-auto">
                 <table className="w-full min-w-[600px]">
                   <thead>
                     <tr>
                       <th className="p-2 text-left text-xs font-bold text-zinc-400 uppercase">Habitación</th>
                       {daysInMonth.filter((_,i) => i % 2 === 0).map(day => (
                          <th key={day.toISOString()} className="p-1 text-center text-[10px] text-zinc-400 font-normal">
                             {format(day, 'd')}
                          </th>
                       ))}
                     </tr>
                   </thead>
                   <tbody>
                      {roomDetails.map(room => (
                        <tr key={room.id} className="border-t border-zinc-50">
                          <td className="p-3 font-bold text-sm text-zinc-700">{room.id}</td>
                          {daysInMonth.filter((_,i) => i % 2 === 0).map(day => {
                             const booking = getRoomStatusForDay(day, room.id);
                             let cellClass = 'bg-zinc-50';
                             let cellText = '';
                             let cellTitle = 'Libre';

                             if (booking) {
                                 if (booking.status === BookingStatus.BLOCKED) {
                                     cellClass = 'bg-zinc-200 text-zinc-500';
                                     cellText = 'X';
                                     cellTitle = `Bloqueado: ${booking.userName}`;
                                 } else if (booking.userId === user.id) {
                                     cellClass = 'bg-emerald-100 text-emerald-700 font-bold';
                                     cellText = 'Tú';
                                     cellTitle = 'Tu reserva';
                                 } else {
                                     cellClass = 'bg-rose-100 text-rose-700';
                                     cellText = 'Ocp';
                                     cellTitle = `Ocupado por ${booking.userName}`;
                                 }
                             }

                             return (
                               <td key={day.toISOString()} className="p-1">
                                  <div 
                                    className={`w-full h-8 rounded-md flex items-center justify-center text-[10px] cursor-pointer ${cellClass}`}
                                    title={cellTitle}
                                    onClick={() => isAdmin && booking ? openAdminModal(booking) : null}
                                  >
                                     {cellText}
                                  </div>
                               </td>
                             );
                          })}
                        </tr>
                      ))}
                      {roomDetails.length === 0 && (
                          <tr><td colSpan={20} className="p-4 text-center text-zinc-400 italic text-sm">No hay habitaciones configuradas.</td></tr>
                      )}
                   </tbody>
                 </table>
               </div>
            </div>

            {/* Room Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {roomDetails.map(room => (
                 <div key={room.id} className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex flex-col relative group">
                    {/* Admin Edit Button */}
                    {isAdmin && editingRoomId !== room.id && (
                        <button 
                            onClick={() => handleEditRoom(room)}
                            className="absolute top-4 right-4 bg-white/80 backdrop-blur p-2 rounded-full text-zinc-400 hover:text-zinc-900 shadow-sm z-10 transition-colors opacity-0 group-hover:opacity-100"
                        >
                            <Edit3 size={16}/>
                        </button>
                    )}

                    {editingRoomId === room.id && tempRoomData ? (
                        // Edit Mode
                        <div className="flex flex-col h-full gap-3">
                            <div className="relative h-40 w-full bg-zinc-100 rounded-xl overflow-hidden group/img">
                                {tempRoomData.media && tempRoomData.media.length > 0 ? (
                                    <img src={tempRoomData.media[0].url} className="w-full h-full object-cover opacity-50"/>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-zinc-300"><ImageIcon size={32}/></div>
                                )}
                                <label className="absolute inset-0 flex items-center justify-center cursor-pointer hover:bg-black/10 transition-colors">
                                    <div className="bg-white/90 p-2 rounded-full shadow-sm text-zinc-700 flex items-center text-xs font-bold">
                                        {isUploading ? <Loader2 size={14} className="animate-spin mr-2"/> : <Upload size={14} className="mr-2"/>}
                                        Cambiar Imagen
                                    </div>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleRoomImageUpload}/>
                                </label>
                            </div>
                            
                            {/* Room Name Input (ID) */}
                            <input 
                                value={tempRoomData.id}
                                disabled={!isCreatingRoom} // Only editable on create, usually ID is fixed after creation but let's assume simple string ID for now
                                onChange={(e) => setTempRoomData({ ...tempRoomData, id: e.target.value })}
                                className={`font-bold text-lg text-zinc-800 bg-transparent border-b ${isCreatingRoom ? 'border-zinc-300' : 'border-transparent'} focus:outline-none focus:border-rose-500`}
                                placeholder="Nombre de la habitación"
                            />
                            
                            <textarea 
                                value={tempRoomData.description}
                                onChange={(e) => setTempRoomData({ ...tempRoomData, description: e.target.value })}
                                className="w-full flex-1 p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 resize-none"
                                placeholder="Descripción de la habitación..."
                            />
                            
                            <div className="flex gap-2 justify-between mt-2">
                                {!isCreatingRoom && (
                                    <button onClick={() => handleDeleteRoom(room.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg">
                                        <Trash2 size={16}/>
                                    </button>
                                )}
                                <div className="flex gap-2 ml-auto">
                                    <button onClick={handleCancelEditRoom} className="px-3 py-2 text-zinc-500 font-bold hover:bg-zinc-50 rounded-lg text-xs">Cancelar</button>
                                    <button onClick={handleSaveRoom} className="px-4 py-2 bg-zinc-900 text-white font-bold rounded-lg hover:bg-black text-xs flex items-center">
                                        <Save size={14} className="mr-1"/> Guardar
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        // Display Mode
                        <>
                            {room.media && room.media.length > 0 && (
                            <img src={room.media[0].url} alt={room.id} className="w-full h-40 object-cover rounded-xl mb-4 bg-zinc-100"/>
                            )}
                            <h4 className="font-bold text-lg text-zinc-800 mb-2">{room.id}</h4>
                            <p className="text-sm text-zinc-500 mb-4 flex-1">{room.description}</p>
                            <div className="flex items-center text-xs text-zinc-400 font-bold uppercase tracking-wider">
                            <Info className="w-4 h-4 mr-2"/> Detalles
                            </div>
                        </>
                    )}
                 </div>
               ))}

               {/* New Room Card (Admin Only) */}
               {isAdmin && !editingRoomId && (
                   <button 
                     onClick={handleAddRoom}
                     className="min-h-[300px] border-2 border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center text-zinc-400 hover:text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all gap-4 group"
                   >
                       <div className="p-4 bg-zinc-100 rounded-full group-hover:bg-zinc-200 transition-colors">
                           <Plus className="w-8 h-8"/>
                       </div>
                       <span className="font-bold text-sm">Añadir Estancia</span>
                   </button>
               )}

               {/* Creating Room Card */}
               {isCreatingRoom && editingRoomId === 'new' && tempRoomData && (
                   <div className="bg-white p-5 rounded-2xl border-2 border-rose-100 shadow-xl flex flex-col">
                       <div className="flex flex-col h-full gap-3">
                            <div className="relative h-40 w-full bg-zinc-100 rounded-xl overflow-hidden group/img border-2 border-dashed border-zinc-200 flex items-center justify-center">
                                {tempRoomData.media && tempRoomData.media.length > 0 ? (
                                    <img src={tempRoomData.media[0].url} className="w-full h-full object-cover"/>
                                ) : (
                                    <div className="text-zinc-300 flex flex-col items-center">
                                        <ImageIcon size={32}/>
                                        <span className="text-[10px] mt-2 font-bold">Sin imagen</span>
                                    </div>
                                )}
                                <label className="absolute inset-0 flex items-center justify-center cursor-pointer hover:bg-black/5 transition-colors">
                                    <div className="bg-white/90 p-2 rounded-full shadow-sm text-zinc-700 flex items-center text-xs font-bold">
                                        {isUploading ? <Loader2 size={14} className="animate-spin mr-2"/> : <Upload size={14} className="mr-2"/>}
                                        Subir Foto
                                    </div>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleRoomImageUpload}/>
                                </label>
                            </div>
                            
                            <input 
                                value={tempRoomData.id}
                                onChange={(e) => setTempRoomData({ ...tempRoomData, id: e.target.value })}
                                className="font-bold text-lg text-zinc-800 bg-zinc-50 border-b border-rose-200 focus:outline-none focus:border-rose-500 p-2 rounded-t-lg"
                                placeholder="Nombre (Ej. Biblioteca)"
                                autoFocus
                            />
                            
                            <textarea 
                                value={tempRoomData.description}
                                onChange={(e) => setTempRoomData({ ...tempRoomData, description: e.target.value })}
                                className="w-full flex-1 p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 resize-none"
                                placeholder="Descripción de la nueva habitación..."
                            />
                            
                            <div className="flex gap-2 justify-end mt-2">
                                <button onClick={handleCancelEditRoom} className="px-3 py-2 text-zinc-500 font-bold hover:bg-zinc-50 rounded-lg text-xs">Cancelar</button>
                                <button onClick={handleSaveRoom} className="px-4 py-2 bg-zinc-900 text-white font-bold rounded-lg hover:bg-black text-xs flex items-center">
                                    <Save size={14} className="mr-1"/> Crear
                                </button>
                            </div>
                        </div>
                   </div>
               )}
            </div>
         </div>

         <div className="space-y-6">
            <div className="bg-rose-50 p-6 rounded-[2rem]">
               <h3 className="font-serif font-bold text-rose-900 mb-4">Avisos de Estancia</h3>
               <div className="space-y-4">
                  {announcements.filter(a => a.type === 'ESTANCIA').length > 0 ? (
                    announcements.filter(a => a.type === 'ESTANCIA').map(a => (
                      <div key={a.id} className="bg-white p-4 rounded-xl shadow-sm">
                         <p className="font-bold text-sm text-zinc-800 mb-1">{a.title}</p>
                         <p className="text-xs text-zinc-500">{a.message}</p>
                         <p className="text-[10px] text-zinc-400 mt-2 text-right">{new Date(a.date).toLocaleDateString()}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-rose-400 italic">No hay avisos activos.</p>
                  )}
               </div>
            </div>

            <div className="bg-zinc-900 text-white p-8 rounded-[2rem] shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl"></div>
               <h3 className="text-xl font-serif font-bold mb-2 relative z-10">Solicitar Reserva</h3>
               <p className="text-zinc-400 text-sm mb-6 relative z-10">Planifica tu próxima visita a la casa familiar.</p>
               <button 
                 onClick={handleOpenNewRequest}
                 className="w-full py-3 bg-white text-zinc-900 rounded-xl font-bold hover:bg-zinc-200 transition-colors flex justify-center items-center relative z-10"
               >
                 <Plus className="w-4 h-4 mr-2"/> Nueva Solicitud
               </button>
            </div>

            {isAdmin && (
                <div className="bg-white border-2 border-dashed border-zinc-300 p-6 rounded-[2rem] text-center">
                    <h4 className="font-bold text-zinc-400 uppercase tracking-widest text-xs mb-4">Administración</h4>
                    <button 
                        onClick={() => openAdminModal()}
                        className="w-full py-3 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-xl font-bold transition-colors flex items-center justify-center text-sm"
                    >
                        <Shield className="w-4 h-4 mr-2"/> Gestión Manual / Bloqueo
                    </button>
                </div>
            )}
         </div>
      </div>

      {/* Booking Request Modal (User) */}
      {isRequesting && (
          <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">{userEditingBookingId ? 'Editar Solicitud' : 'Solicitud de Reserva'}</h3>
                      <button onClick={() => setIsRequesting(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X size={20}/></button>
                  </div>

                  <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Entrada</label>
                              <div className="relative">
                                  <input 
                                    type="date" 
                                    className="w-full p-4 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none font-bold text-stone-800"
                                    value={requestForm.startDate}
                                    onChange={e => setRequestForm({...requestForm, startDate: e.target.value})}
                                  />
                                  <CalendarIcon className="absolute right-4 top-4 text-stone-400 w-5 h-5 pointer-events-none"/>
                              </div>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Salida</label>
                              <div className="relative">
                                  <input 
                                    type="date" 
                                    className="w-full p-4 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none font-bold text-stone-800"
                                    value={requestForm.endDate}
                                    onChange={e => setRequestForm({...requestForm, endDate: e.target.value})}
                                  />
                                  <CalendarIcon className="absolute right-4 top-4 text-stone-400 w-5 h-5 pointer-events-none"/>
                              </div>
                          </div>
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Selecciona Habitaciones</label>
                          <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto">
                              {roomDetails.map(room => (
                                  <div 
                                    key={room.id}
                                    onClick={() => handleToggleRequestRoom(room.id)}
                                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                                        requestForm.selectedRooms.includes(room.id) 
                                        ? 'bg-zinc-900 border-zinc-900 text-white shadow-md' 
                                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                                    }`}
                                  >
                                      <span className="font-bold text-sm">{room.id}</span>
                                      {requestForm.selectedRooms.includes(room.id) && <Check size={16} className="text-emerald-400"/>}
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div className="pt-4 flex gap-3">
                          <button onClick={() => setIsRequesting(false)} className="flex-1 py-4 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button onClick={handleSubmitRequest} className="flex-1 py-4 bg-rose-600 text-white rounded-2xl font-bold shadow-lg hover:bg-rose-700 transition-colors">
                              {userEditingBookingId ? 'Actualizar' : 'Enviar Solicitud'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Admin Booking Modal */}
      {isAdmin && isAdminModalOpen && (
          <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl animate-[fadeIn_0.3s_ease-out]">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">{editingBookingId ? 'Editar Reserva' : 'Nueva Reserva Admin'}</h3>
                      <button onClick={() => setAdminModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X size={20}/></button>
                  </div>

                  <div className="space-y-6">
                      {/* Admin Fields */}
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Tipo / Estado</label>
                          <div className="flex bg-stone-100 p-1 rounded-xl">
                              <button 
                                onClick={() => setAdminForm({...adminForm, status: BookingStatus.CONFIRMED})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${adminForm.status === BookingStatus.CONFIRMED ? 'bg-white shadow text-zinc-900' : 'text-zinc-500'}`}
                              >
                                  Reserva
                              </button>
                              <button 
                                onClick={() => setAdminForm({...adminForm, status: BookingStatus.BLOCKED})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${adminForm.status === BookingStatus.BLOCKED ? 'bg-white shadow text-red-600' : 'text-zinc-500'}`}
                              >
                                  Bloqueo
                              </button>
                          </div>
                      </div>

                      {adminForm.status !== BookingStatus.BLOCKED ? (
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Usuario</label>
                              <select 
                                  value={adminForm.userId} 
                                  onChange={e => setAdminForm({...adminForm, userId: e.target.value})}
                                  className="w-full p-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-800"
                              >
                                  <option value="">Seleccionar Usuario...</option>
                                  {allUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                              </select>
                          </div>
                      ) : (
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Motivo del Bloqueo</label>
                              <input 
                                value={adminForm.userName} // Reuse userName field for blocking reason
                                onChange={e => setAdminForm({...adminForm, userName: e.target.value})}
                                className="w-full p-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none text-stone-800"
                                placeholder="Ej. Obras, Limpieza..."
                              />
                          </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Entrada</label>
                              <input 
                                type="date" 
                                className="w-full p-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none font-bold text-stone-800"
                                value={adminForm.startDate}
                                onChange={e => setAdminForm({...adminForm, startDate: e.target.value})}
                              />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Salida</label>
                              <input 
                                type="date" 
                                className="w-full p-3 bg-stone-50 rounded-xl border-none focus:ring-2 focus:ring-rose-200 outline-none font-bold text-stone-800"
                                value={adminForm.endDate}
                                onChange={e => setAdminForm({...adminForm, endDate: e.target.value})}
                              />
                          </div>
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Habitaciones Afectadas</label>
                          <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto">
                              {roomDetails.map(room => (
                                  <div 
                                    key={room.id}
                                    onClick={() => handleAdminFormRoomToggle(room.id)}
                                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                                        adminForm.selectedRooms.includes(room.id) 
                                        ? 'bg-zinc-900 border-zinc-900 text-white shadow-md' 
                                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                                    }`}
                                  >
                                      <span className="font-bold text-sm">{room.id}</span>
                                      {adminForm.selectedRooms.includes(room.id) && <Check size={16} className="text-emerald-400"/>}
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div className="pt-4 flex gap-3">
                          {editingBookingId && (
                              <button 
                                onClick={() => { handleDeleteBooking(editingBookingId); setAdminModalOpen(false); }} 
                                className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100"
                              >
                                  <Trash2 size={20}/>
                              </button>
                          )}
                          <button onClick={() => setAdminModalOpen(false)} className="flex-1 py-4 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button onClick={handleAdminSave} className="flex-1 py-4 bg-zinc-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black transition-colors">
                              {editingBookingId ? 'Guardar Cambios' : 'Crear'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
