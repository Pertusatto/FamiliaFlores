import React, { useState } from 'react';
import { mockService } from '../services/mockService';
import { UserRole, UserStatus } from '../types';
import { Trash2, UserCheck, ShieldAlert, UserX, Plus, X, Search, Clock, Check, Users } from 'lucide-react';

export const Admin: React.FC = () => {
  const [users, setUsers] = useState(mockService.getUsers());
  const [activeTab, setActiveTab] = useState<'USERS' | 'PENDING'>('USERS');
  const [isCreating, setIsCreating] = useState(false);
  const [newUser, setNewUser] = useState({
      name: '',
      email: '',
      role: UserRole.FAMILIA
  });
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for approving a pending user
  const [approvingUser, setApprovingUser] = useState<string | null>(null);
  const [approveRole, setApproveRole] = useState<UserRole>(UserRole.FAMILIA);

  const handleDelete = (id: string) => {
    if (window.confirm('¿Seguro que quieres eliminar este usuario?')) {
      mockService.deleteUser(id);
      setUsers([...mockService.getUsers()]);
    }
  };

  const handleToggleStatus = (id: string, currentStatus: UserStatus) => {
      const newStatus = currentStatus === UserStatus.ACTIVE ? UserStatus.SUSPENDED : UserStatus.ACTIVE;
      const action = newStatus === UserStatus.SUSPENDED ? 'suspender' : 'activar';
      
      if(window.confirm(`¿Estás seguro de que quieres ${action} el acceso a este usuario?`)) {
          mockService.updateUserStatus(id, newStatus);
          setUsers([...mockService.getUsers()]);
      }
  };

  const handleApprove = (id: string) => {
      mockService.updateUserStatus(id, UserStatus.ACTIVE);
      mockService.updateUserRole(id, approveRole);
      setUsers([...mockService.getUsers()]);
      setApprovingUser(null);
  };

  const handleCreateUser = (e: React.FormEvent) => {
      e.preventDefault();
      if(!newUser.name || !newUser.email) return;

      mockService.addUser({
          id: Date.now().toString(),
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          status: UserStatus.ACTIVE,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newUser.name)}&background=random`
      });

      setUsers([...mockService.getUsers()]);
      setIsCreating(false);
      setNewUser({ name: '', email: '', role: UserRole.FAMILIA });
  };

  const filteredUsers = users.filter(u => 
    (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (activeTab === 'USERS' ? u.status !== UserStatus.PENDING : u.status === UserStatus.PENDING)
  );

  return (
    <div className="space-y-8 p-6">
      <div className="flex flex-col md:flex-row justify-between items-end border-b border-stone-200 pb-6 gap-4">
        <div>
           <h2 className="text-4xl font-serif font-bold text-stone-900">Administración</h2>
           <p className="text-stone-500 mt-2 font-light">Gestión de usuarios y permisos del sistema.</p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto items-center">
             <div className="flex bg-white rounded-full border border-stone-200 p-1 shadow-sm mr-2">
                 <button onClick={() => setActiveTab('USERS')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'USERS' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Users size={14}/> Usuarios Activos
                 </button>
                 <button onClick={() => setActiveTab('PENDING')} className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${activeTab === 'PENDING' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                     <Clock size={14}/> Solicitudes
                     {users.filter(u => u.status === UserStatus.PENDING).length > 0 && (
                         <span className="bg-rose-500 text-white text-[10px] px-1.5 rounded-full">{users.filter(u => u.status === UserStatus.PENDING).length}</span>
                     )}
                 </button>
             </div>
             
             <div className="relative flex-1 md:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                    type="text"
                    placeholder="Buscar..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
            </div>
            
            {activeTab === 'USERS' && (
                <button 
                    onClick={() => setIsCreating(true)}
                    className="bg-stone-900 text-white px-6 py-3 rounded-full shadow-lg hover:bg-black text-sm font-bold flex items-center transition-all transform hover:scale-105 whitespace-nowrap"
                >
                <Plus className="w-4 h-4 mr-2"/> Invitación
                </button>
            )}
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-stone-100 overflow-hidden">
         <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-stone-100">
                <thead className="bg-stone-50">
                <tr>
                    <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Usuario</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Rol</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Estado</th>
                    <th className="px-8 py-6 text-right text-xs font-bold text-stone-400 uppercase tracking-widest font-serif">Acciones</th>
                </tr>
                </thead>
                <tbody className="bg-white divide-y divide-stone-50">
                {filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-rose-50/30 transition-colors group">
                        <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex items-center">
                            <img className="h-12 w-12 rounded-full border-2 border-white shadow-sm" src={u.avatar} alt="" />
                            <div className="ml-4">
                                <div className="text-base font-bold text-stone-800 font-serif">{u.name}</div>
                                <div className="text-sm text-stone-500">{u.email}</div>
                            </div>
                            </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                            {activeTab === 'PENDING' && approvingUser === u.id ? (
                                <div className="flex items-center gap-2">
                                    <select 
                                        value={approveRole} 
                                        onChange={(e) => setApproveRole(e.target.value as UserRole)}
                                        className="text-xs border rounded p-1 bg-white"
                                    >
                                        {Object.values(UserRole).map(role => <option key={role} value={role}>{role}</option>)}
                                    </select>
                                    <button onClick={() => handleApprove(u.id)} className="text-emerald-600 hover:bg-emerald-50 p-1 rounded"><Check size={16}/></button>
                                    <button onClick={() => setApprovingUser(null)} className="text-zinc-400 hover:bg-zinc-50 p-1 rounded"><X size={16}/></button>
                                </div>
                            ) : (
                                <span className={`px-4 py-1 inline-flex text-xs leading-5 font-bold rounded-full uppercase tracking-wide
                                ${u.role === UserRole.ADMIN ? 'bg-stone-100 text-stone-600' : 
                                    u.role === UserRole.FAMILIA ? 'bg-rose-100 text-rose-800' :
                                    u.role === UserRole.COLABORADOR ? 'bg-orange-100 text-orange-800' :
                                    'bg-blue-100 text-blue-600'}`}>
                                {u.role}
                                </span>
                            )}
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                            {u.status === UserStatus.ACTIVE ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                    <UserCheck className="w-3 h-3 mr-1" /> {u.status}
                                </span>
                            ) : u.status === UserStatus.PENDING ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800">
                                    <Clock className="w-3 h-3 mr-1" /> Solicitud
                                </span>
                            ) : (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                                    <UserX className="w-3 h-3 mr-1" /> {u.status}
                                </span>
                            )}
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex justify-end space-x-3">
                                {u.role !== UserRole.ADMIN && (
                                    <>
                                        {activeTab === 'PENDING' ? (
                                            <>
                                                {approvingUser !== u.id && (
                                                    <button 
                                                        onClick={() => { setApprovingUser(u.id); setApproveRole(UserRole.FAMILIA); }}
                                                        className="px-4 py-2 bg-zinc-900 text-white rounded-full text-xs font-bold hover:bg-black transition-colors"
                                                    >
                                                        Aprobar
                                                    </button>
                                                )}
                                                <button 
                                                    onClick={() => handleDelete(u.id)} 
                                                    className="px-4 py-2 border border-red-200 text-red-500 rounded-full text-xs font-bold hover:bg-red-50 transition-colors"
                                                >
                                                    Rechazar
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button 
                                                    onClick={() => handleToggleStatus(u.id, u.status)} 
                                                    className={`p-2 rounded-full transition-colors ${u.status === UserStatus.ACTIVE ? 'text-stone-400 hover:text-orange-600 hover:bg-orange-50' : 'text-stone-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                                                    title={u.status === UserStatus.ACTIVE ? "Suspender Acceso" : "Activar Acceso"}
                                                >
                                                    {u.status === UserStatus.ACTIVE ? <ShieldAlert className="w-5 h-5" /> : <UserCheck className="w-5 h-5"/>}
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(u.id)} 
                                                    className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                                    title="Eliminar Usuario"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </>
                                        )}
                                    </>
                                )}
                                {u.role === UserRole.ADMIN && (
                                    <span className="text-stone-300 italic text-xs py-2 px-3">Principal</span>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
                {filteredUsers.length === 0 && (
                    <tr>
                        <td colSpan={4} className="px-8 py-6 text-center text-stone-400 italic">No se encontraron registros.</td>
                    </tr>
                )}
                </tbody>
            </table>
         </div>
      </div>

      {/* Create User Modal */}
      {isCreating && (
          <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl">
                  <div className="flex justify-between items-center mb-8">
                      <h3 className="text-2xl font-serif font-bold text-stone-800">Invitar Usuario</h3>
                      <button onClick={() => setIsCreating(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-500"><X className="w-5 h-5"/></button>
                  </div>
                  <form onSubmit={handleCreateUser} className="space-y-6">
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Nombre Completo</label>
                          <input 
                              required
                              value={newUser.name}
                              onChange={e => setNewUser({...newUser, name: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none"
                              placeholder="Ej. María García"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Correo Electrónico</label>
                          <input 
                              required
                              type="email"
                              value={newUser.email}
                              onChange={e => setNewUser({...newUser, email: e.target.value})}
                              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-stone-200 outline-none"
                              placeholder="ejemplo@email.com"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Rol</label>
                          <div className="grid grid-cols-2 gap-2">
                              {Object.values(UserRole).map(role => (
                                  <button
                                    key={role}
                                    type="button"
                                    onClick={() => setNewUser({...newUser, role})}
                                    className={`py-3 rounded-xl text-xs font-bold uppercase transition-all ${newUser.role === role ? 'bg-stone-800 text-white shadow-md' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
                                  >
                                      {role}
                                  </button>
                              ))}
                          </div>
                      </div>
                      <div className="pt-4 flex gap-4">
                          <button type="button" onClick={() => setIsCreating(false)} className="flex-1 py-4 text-stone-500 font-bold hover:text-stone-800">Cancelar</button>
                          <button type="submit" className="flex-1 py-4 bg-stone-900 text-white rounded-2xl font-bold shadow-lg hover:bg-black transition-colors">Crear</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};