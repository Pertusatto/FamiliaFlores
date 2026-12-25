import React, { useState, useEffect } from 'react';
import { User, UserRole, UserStatus } from '../types';
import { mockService } from '../services/mockService';
import { Mail, Search, Send, CheckCircle, Shield } from 'lucide-react';

interface FamilyDirectoryProps {
  user: User;
}

export const FamilyDirectory: React.FC<FamilyDirectoryProps> = ({ user }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Contact Form State
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formStatus, setFormStatus] = useState<'IDLE' | 'SENDING' | 'SENT'>('IDLE');

  useEffect(() => {
    // Only show Active ADMIN and FAMILIA users
    const fetchUsers = async () => {
        try {
            const allUsers = await mockService.getUsers();
            const visibleUsers = allUsers.filter(u => 
                (u.role === UserRole.ADMIN || u.role === UserRole.FAMILIA) && 
                u.status === UserStatus.ACTIVE
            );
            setUsers(visibleUsers);
        } catch (err) {
            console.error('Error loading directory users:', err);
        }
    };
    fetchUsers();
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!subject || !message) return;
      setFormStatus('SENDING');
      try {
          await mockService.sendContactEmail(user.id, subject, message);
          setFormStatus('SENT');
          setTimeout(() => {
              setSubject('');
              setMessage('');
              setFormStatus('IDLE');
          }, 3000);
      } catch (err) {
          console.error('Error sending message:', err);
          alert('Error al enviar el mensaje.');
          setFormStatus('IDLE');
      }
  };

  const filteredUsers = users.filter(u => 
      (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 p-6">
       <div className="text-center mb-8">
          <h2 className="text-4xl font-serif font-bold text-zinc-900 mb-2">Comunidad Familiar</h2>
          <p className="text-zinc-500 italic">Mantengamos el contacto.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* User List */}
          <div className="lg:col-span-2 space-y-6">
              <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar familiar..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-200 rounded-[2rem] text-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-200 shadow-sm"
                  />
                  <Search className="absolute left-5 top-5 w-5 h-5 text-zinc-400" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredUsers.map(u => (
                      <div key={u.id} className="bg-white p-6 rounded-[2rem] shadow-sm border border-zinc-100 flex items-center space-x-4 hover:shadow-md transition-shadow">
                          <img src={u.avatar} alt={u.name} className="w-16 h-16 rounded-full object-cover border-2 border-zinc-100" />
                          <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-zinc-800 text-lg font-serif truncate">{u.name}</h4>
                              <p className="text-xs text-zinc-400 truncate flex items-center mb-1">
                                  {u.role === UserRole.ADMIN && <Shield className="w-3 h-3 mr-1 text-rose-500 fill-rose-100"/>}
                                  {u.role}
                              </p>
                              <a href={`mailto:${u.email}`} className="text-sm text-rose-500 hover:underline flex items-center truncate">
                                  <Mail className="w-3 h-3 mr-1"/> {u.email}
                              </a>
                          </div>
                      </div>
                  ))}
                  {filteredUsers.length === 0 && (
                      <div className="col-span-full text-center py-10 text-zinc-400 italic">
                          No se encontraron familiares.
                      </div>
                  )}
              </div>
          </div>

          {/* Contact Admin Form */}
          <div>
              <div className="bg-zinc-900 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-rose-500/20 rounded-full blur-3xl translate-x-10 -translate-y-10"></div>
                  
                  <div className="relative z-10">
                      <h3 className="text-2xl font-serif font-bold mb-2">Contactar Admin</h3>
                      <p className="text-zinc-400 text-sm mb-6">¿Dudas sobre la plataforma? Envía un mensaje directo a la administración.</p>
                      
                      {formStatus === 'SENT' ? (
                          <div className="bg-emerald-500/20 border border-emerald-500/50 p-6 rounded-2xl text-center animate-[fadeIn_0.3s_ease-out]">
                              <CheckCircle className="w-12 h-12 mx-auto text-emerald-400 mb-2"/>
                              <p className="font-bold text-emerald-100">Mensaje Enviado</p>
                          </div>
                      ) : (
                          <form onSubmit={handleSendMessage} className="space-y-4">
                              <div>
                                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Asunto</label>
                                  <input 
                                    required
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
                                    placeholder="Ej. Ayuda con mi cuenta"
                                  />
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Mensaje</label>
                                  <textarea 
                                    required
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all h-32 resize-none"
                                    placeholder="Escribe tu mensaje..."
                                  />
                              </div>
                              <button 
                                type="submit" 
                                disabled={formStatus === 'SENDING'}
                                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center disabled:opacity-50"
                              >
                                  {formStatus === 'SENDING' ? 'Enviando...' : (
                                      <>
                                        <Send className="w-4 h-4 mr-2"/> Enviar Mensaje
                                      </>
                                  )}
                              </button>
                          </form>
                      )}
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};