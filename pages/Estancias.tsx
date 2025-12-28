import React, { useState, useEffect } from 'react';
import { User, Booking, Announcement, RoomDetail, RoomType, BookingStatus } from '../types';
import { mockService } from '../services/mockService';
import { Info, Plus } from 'lucide-react';
import { parseISO, isWithinInterval, format, addDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';

interface EstanciasProps {
  user: User;
}

export const Estancias: React.FC<EstanciasProps> = ({ user }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [roomDetails, setRoomDetails] = useState<RoomDetail[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => { 
      refreshData();
  }, []);

  const refreshData = async () => {
      try {
          const b = await mockService.getBookings();
          const a = await mockService.getAnnouncements();
          const r = await mockService.getRoomDetails();
          setBookings(b || []);
          setAnnouncements(a || []);
          setRoomDetails(r || []);
      } catch (err) {
          console.error("Error loading Estancias data:", err);
      }
  };

  const getRoomStatusForDay = (date: Date, room: RoomType) => {
    return bookings.find(b => {
      try {
          if (!b.startDate || !b.endDate) return false;
          // Ensure b.rooms exists and is an array
          const hasRoom = Array.isArray(b.rooms) && b.rooms.includes(room);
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

  return (
    <div className="p-6 space-y-8">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-6">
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
                      {Object.values(RoomType).map(room => (
                        <tr key={room} className="border-t border-zinc-50">
                          <td className="p-3 font-bold text-sm text-zinc-700">{room}</td>
                          {daysInMonth.filter((_,i) => i % 2 === 0).map(day => {
                             const booking = getRoomStatusForDay(day, room);
                             return (
                               <td key={day.toISOString()} className="p-1">
                                  <div className={`w-full h-8 rounded-md flex items-center justify-center text-[10px] 
                                    ${booking ? (booking.userId === user.id ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700') : 'bg-zinc-50'}`}
                                    title={booking ? `Ocupado por ${booking.userName}` : 'Libre'}
                                  >
                                     {booking && (booking.userId === user.id ? 'Tú' : 'Ocp')}
                                  </div>
                               </td>
                             );
                          })}
                        </tr>
                      ))}
                   </tbody>
                 </table>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {roomDetails.map(room => (
                 <div key={room.id} className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex flex-col">
                    {room.media && room.media.length > 0 && (
                      <img src={room.media[0].url} alt={room.id} className="w-full h-40 object-cover rounded-xl mb-4 bg-zinc-100"/>
                    )}
                    <h4 className="font-bold text-lg text-zinc-800 mb-2">{room.id}</h4>
                    <p className="text-sm text-zinc-500 mb-4 flex-1">{room.description}</p>
                    <div className="flex items-center text-xs text-zinc-400 font-bold uppercase tracking-wider">
                       <Info className="w-4 h-4 mr-2"/> Detalles
                    </div>
                 </div>
               ))}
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
               <button className="w-full py-3 bg-white text-zinc-900 rounded-xl font-bold hover:bg-zinc-200 transition-colors flex justify-center items-center relative z-10">
                 <Plus className="w-4 h-4 mr-2"/> Nueva Solicitud
               </button>
            </div>
         </div>
      </div>
    </div>
  );
};