import { User, UserRole, UserStatus, Booking, RoomType, BookingStatus, TreeMember, Announcement, MediaItem, MediaFolder, MediaType, LosVelezContent, Post, QuizResult, Podcast, FundacionBlock, FolderCategory, HistoricalEvent, EventType, Comment, ContactMessage, RoomDetail, RoomMedia } from '../types';
import { db, storage } from '../firebase';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// --- INITIAL CONSTANTS (Fallback Data) ---
const DEFAULT_LOGO = "https://img.freepik.com/premium-vector/pink-tower-building-watercolor-sketch_1165330-176.jpg?w=360";

// --- MOCK DATA ---
const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin Flores', email: 'admin@flores.com', role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200', newsletterSubscribed: true, password: 'admin' },
  { id: '2', name: 'Carlos Flores', email: 'carlos@flores.com', role: UserRole.FAMILIA, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/201', newsletterSubscribed: true, password: 'password' },
  { id: '3', name: 'Elena Visitante', email: 'elena@guest.com', role: UserRole.VISITANTE, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/202', newsletterSubscribed: false, password: 'password' },
  { id: '4', name: 'Mario Mantenimiento', email: 'mario@work.com', role: UserRole.COLABORADOR, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/203', newsletterSubscribed: false, password: 'password' },
];

const MOCK_ANNOUNCEMENTS: Announcement[] = [
  { id: '1', title: 'Reunión Anual 2024', message: 'La reunión será en agosto en la finca principal. Detalles aquí: https://maps.google.com', date: '2023-12-01', type: 'GENERAL' },
  { id: '2', title: 'Mantenimiento Piscina', message: 'La piscina estará cerrada por obras la próxima semana.', date: '2024-01-15', type: 'ESTANCIA' },
];

const MOCK_BOOKINGS: Booking[] = [
  { 
    id: 'b1', userId: '2', userName: 'Carlos Flores', rooms: [RoomType.PLAZA, RoomType.IGLESIA], 
    startDate: new Date(Date.now() + 86400000 * 2).toISOString(), 
    endDate: new Date(Date.now() + 86400000 * 5).toISOString(), 
    status: BookingStatus.CONFIRMED, createdAt: new Date().toISOString() 
  }
];

const MOCK_ROOM_DETAILS: RoomDetail[] = [
    { 
        id: RoomType.PLAZA, 
        description: 'Habitación principal con vistas a la plaza del pueblo. Cama de matrimonio y baño privado.',
        media: [
            { type: MediaType.PHOTO, url: 'https://picsum.photos/id/10/800/600' },
            { type: MediaType.PHOTO, url: 'https://picsum.photos/id/11/800/600' }
        ]
    },
    { 
        id: RoomType.IGLESIA, 
        description: 'Habitación doble tranquila, orientada hacia la iglesia antigua. Ideal para niños.',
        media: [
            { type: MediaType.PHOTO, url: 'https://picsum.photos/id/12/800/600' }
        ]
    },
    { 
        id: RoomType.CASTILLO, 
        description: 'Suite superior en la torre, con vistas panorámicas al Castillo de los Fajardo.',
        media: [
            { type: MediaType.PHOTO, url: 'https://picsum.photos/id/13/800/600' },
            { type: MediaType.VIDEO, url: 'https://www.w3schools.com/html/mov_bbb.mp4' }
        ]
    }
];

const MOCK_TREE_MEMBERS: TreeMember[] = [
  { id: 't1', name: "Abuelo Antonio", birthDate: "1930-01-01", birthPlace: "Vélez-Blanco", deathDate: "2015-04-12", deathPlace: "Almería", description: "El patriarca. Ver biografía completa en https://wikipedia.org", photoUrl: "https://picsum.photos/id/1005/200/200" },
  { id: 't2', name: "Abuela Carmen", birthDate: "1932-05-12", birthPlace: "Lorca", spouseId: 't1', photoUrl: "https://picsum.photos/id/338/200/200" },
  { id: 't3', name: "Papá Jose", birthDate: "1958-03-20", birthPlace: "Vélez-Blanco", fatherId: 't1', motherId: 't2', spouseId: 't4' },
  { id: 't4', name: "Mamá Maria", birthDate: "1960-07-11", birthPlace: "Granada", spouseId: 't3' },
  { id: 't5', name: "Yo (Admin)", birthDate: "1985-11-02", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' },
  { id: 't6', name: "Carlos", birthDate: "1988-01-15", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' }
];

const MOCK_HISTORY: HistoricalEvent[] = [
    { id: 'h1', year: 1936, title: 'Guerra Civil Española', description: 'Inicio de la Guerra Civil.', type: EventType.SPAIN },
    { id: 'h2', year: 1975, title: 'Transición', description: 'Muerte de Franco e inicio de la democracia.', type: EventType.SPAIN },
    { id: 'h3', year: 1992, title: 'Juegos Olímpicos', description: 'Juegos Olímpicos de Barcelona y Expo Sevilla.', type: EventType.SPAIN },
    { id: 'h4', year: 1931, title: 'Segunda República', description: 'Proclamación de la Segunda República Española.', type: EventType.SPAIN },
    { id: 'v1', year: 1506, title: 'Castillo de los Fajardo', description: 'Inicio de la construcción del Castillo.', type: EventType.VELEZ },
    { id: 'v2', year: 1904, title: 'Venta del Patio', description: 'El Patio de Honor es vendido y trasladado a París, luego a Nueva York.', type: EventType.VELEZ },
    { id: 'v3', year: 2000, title: 'Restauración', description: 'Obras mayores de restauración en el convento de San Luis.', type: EventType.VELEZ },
    { id: 'v4', year: 1960, title: 'Gran Nevada', description: 'Una de las nevadas más grandes registradas en la comarca.', type: EventType.VELEZ }
];

const MOCK_FOLDERS: MediaFolder[] = [
  { id: 'f1', name: 'Verano 1998', category: FolderCategory.VACACIONES, uploaderId: '2', createdAt: '1998-08-01', description: 'El último verano en la casa vieja. Ver video en https://youtube.com', tags: ['playa', 'abuelos'] },
  { id: 'f2', name: 'Documentos Históricos', category: FolderCategory.HISTORIA, uploaderId: '1', createdAt: '2020-01-01', description: 'Escrituras y partidas de nacimiento.', tags: ['archivo', 'oficial'] }
];

const MOCK_MEDIA: MediaItem[] = [
  { 
    id: 'm1', type: MediaType.PHOTO, url: 'https://picsum.photos/id/1011/800/600', 
    title: 'Paseo en barca', folderId: 'f1', uploaderId: '2', createdAt: new Date().toISOString(), taggedMemberIds: ['t1']
  },
  { 
    id: 'm2', type: MediaType.VIDEO, url: 'https://www.w3schools.com/html/mov_bbb.mp4', 
    title: 'Video Casero', folderId: 'f1', uploaderId: '1', createdAt: new Date().toISOString()
  }
];

const INITIAL_VELEZ_CONTENT: LosVelezContent = {
  title: "La Comarca de los Vélez",
  description: "Vélez-Blanco es un municipio español de la provincia de Almería, Andalucía. Situado en la comarca de los Vélez, es famoso por su impresionante Castillo de los Fajardo. Más info: https://velezblanco.es",
  heroImage: "https://picsum.photos/1200/400?grayscale",
  highlights: [
    { title: "Castillo de los Fajardo", desc: "Joya del renacimiento español." },
    { title: "Cueva de los Letreros", desc: "Patrimonio de la Humanidad." }
  ]
};

const MOCK_POSTS: Post[] = [
  {
    id: 'p1',
    userId: '2',
    authorName: 'Carlos Flores',
    title: 'Verano en los Almendros',
    content: 'Recuerdo cuando el abuelo nos enseñaba a podar los almendros en verano. Qué calor hacía, pero qué bien lo pasábamos luego en la piscina. Fotos aquí: https://photos.google.com',
    tags: ['verano', 'abuelo', 'almendros'],
    taggedMemberIds: ['t1'], 
    date: new Date().toISOString(),
    mediaType: MediaType.PHOTO,
    isPublic: true,
    likes: ['1'],
    comments: [
        { id: 'c1', userId: '1', userName: 'Admin Flores', content: '¡Qué buenos tiempos aquellos!', createdAt: new Date().toISOString() }
    ]
  }
];

const MOCK_LEADERBOARD: QuizResult[] = [
    { userId: '2', userName: 'Carlos Flores', score: 8, date: new Date().toISOString() },
    { userId: '1', userName: 'Admin Flores', score: 10, date: new Date().toISOString() }
];

const MOCK_FUNDACION_BLOCKS: FundacionBlock[] = [
  { 
    id: 'fb1', 
    order: 1, 
    title: 'Nuestra Misión', 
    text: 'Preservar el legado histórico y cultural de la Familia Flores para las futuras generaciones, fomentando la unión y el conocimiento de nuestras raíces en Los Vélez. Visita https://fundacionflores.org', 
    imageUrl: 'https://picsum.photos/id/237/800/400' 
  },
  { 
    id: 'fb2', 
    order: 2, 
    title: 'Historia y Estatutos', 
    text: 'Establecida en 1950, la fundación comenzó como un esfuerzo informal de los abuelos para catalogar las historias familiares. Hoy en día, gestionamos el archivo digital y el mantenimiento de las propiedades ancestrales.',
    files: [
        { name: 'Acta_Fundacional_1950.pdf', url: '#' },
        { name: 'Memoria_Anual_2023.pdf', url: '#' }
    ]
  }
];

const MOCK_MESSAGES: ContactMessage[] = [
    { id: 'msg1', fromUserId: '2', fromUserName: 'Carlos Flores', fromUserEmail: 'carlos@flores.com', subject: 'Duda sobre llaves', message: 'Hola Admin, ¿dónde se recogen las llaves del Castillo este año?', date: new Date().toISOString(), read: false }
];

const STORAGE_KEYS = {
  LOGO: 'ff_logo',
  USERS: 'ff_users',
  BOOKINGS: 'ff_bookings',
  ROOM_DETAILS: 'ff_room_details',
  TREE: 'ff_tree',
  ANNOUNCEMENTS: 'ff_announcements',
  FOLDERS: 'ff_folders',
  MEDIA: 'ff_media',
  VELEZ: 'ff_velez',
  POSTS: 'ff_posts',
  SCORES: 'ff_scores',
  PODCASTS: 'ff_podcasts',
  FUNDACION: 'ff_fundacion',
  MESSAGES: 'ff_messages'
};

// --- DATA SERVICE INTERFACE ---
interface IDataService {
    uploadFile(file: File): Promise<string>;
    getLogoUrl(): Promise<string>;
    updateLogoUrl(url: string): Promise<void>;
    login(email: string, password?: string): Promise<User | undefined>;
    getUsers(): Promise<User[]>;
    addUser(user: User): Promise<void>;
    deleteUser(id: string): Promise<void>;
    updateUser(user: Partial<User> & { id: string }): Promise<void>;
    updateUserStatus(id: string, status: UserStatus): Promise<void>;
    updateUserRole(id: string, role: UserRole): Promise<void>;
    updateUserAvatar(id: string, avatar: string): Promise<void>;
    toggleNewsletterSubscription(id: string): Promise<void>;
    sendContactEmail(fromUserId: string, subject: string, message: string): Promise<boolean>;
    getAdminMessages(): Promise<ContactMessage[]>;
    deleteAdminMessage(id: string): Promise<void>;
    sendAdminNotification(subject: string, message: string): Promise<void>;
    generateNewsletterPreview(): string;
    sendMonthlyNewsletter(customContent?: string): Promise<{success: boolean, count: number}>;
    getAnnouncements(): Promise<Announcement[]>;
    addAnnouncement(ann: Announcement): Promise<void>;
    updateAnnouncement(id: string, message: string, title: string): Promise<void>;
    deleteAnnouncement(id: string): Promise<void>;
    getBookings(): Promise<Booking[]>;
    addBooking(booking: Booking): Promise<void>;
    updateBookingStatus(id: string, status: BookingStatus): Promise<void>;
    updateBooking(booking: Booking): Promise<void>;
    deleteBooking(id: string): Promise<void>;
    getRoomDetails(): Promise<RoomDetail[]>;
    updateRoomDetails(details: RoomDetail): Promise<void>;
    getTreeMembers(): Promise<TreeMember[]>;
    addTreeMember(member: TreeMember): Promise<void>;
    updateTreeMember(member: TreeMember): Promise<void>;
    deleteTreeMember(id: string): Promise<void>;
    getHierarchicalTree(): Promise<any>;
    getHistoricalEvents(): Promise<HistoricalEvent[]>;
    getFolders(): Promise<MediaFolder[]>;
    addFolder(folder: MediaFolder): Promise<void>;
    updateFolder(folder: MediaFolder): Promise<void>;
    deleteFolder(id: string): Promise<void>;
    getMedia(folderId?: string): Promise<MediaItem[]>;
    getAllMedia(): Promise<MediaItem[]>;
    addMedia(item: MediaItem): Promise<void>;
    updateMedia(item: MediaItem): Promise<void>;
    deleteMedia(id: string): Promise<void>;
    getVelezContent(): Promise<LosVelezContent>;
    updateVelezContent(content: LosVelezContent): Promise<void>;
    getPosts(role?: UserRole): Promise<Post[]>;
    addPost(post: Post): Promise<void>;
    updatePost(post: Post): Promise<void>;
    deletePost(id: string): Promise<void>;
    toggleLikePost(postId: string, userId: string): Promise<void>;
    addCommentToPost(postId: string, comment: Comment): Promise<void>;
    getLeaderboard(): Promise<QuizResult[]>;
    addScore(result: QuizResult): Promise<void>;
    getPodcasts(): Promise<Podcast[]>;
    addPodcast(podcast: Podcast): Promise<void>;
    getFundacionBlocks(): Promise<FundacionBlock[]>;
    addFundacionBlock(block: FundacionBlock): Promise<void>;
    updateFundacionBlock(block: FundacionBlock): Promise<void>;
    deleteFundacionBlock(id: string): Promise<void>;
}

// --- LOCAL STORAGE IMPLEMENTATION ---
class LocalService implements IDataService {
  private logoUrl: string;
  private users: User[];
  private bookings: Booking[];
  private roomDetails: RoomDetail[];
  private treeMembers: TreeMember[];
  private announcements: Announcement[];
  private folders: MediaFolder[];
  private media: MediaItem[];
  private velezContent: LosVelezContent;
  private posts: Post[];
  private leaderboard: QuizResult[];
  private podcasts: Podcast[];
  private fundacionBlocks: FundacionBlock[];
  private historicalEvents: HistoricalEvent[];
  private messages: ContactMessage[];

  constructor() {
    this.logoUrl = this.load(STORAGE_KEYS.LOGO, DEFAULT_LOGO);
    this.users = this.load(STORAGE_KEYS.USERS, MOCK_USERS);
    this.bookings = this.load(STORAGE_KEYS.BOOKINGS, MOCK_BOOKINGS);
    this.roomDetails = this.load(STORAGE_KEYS.ROOM_DETAILS, MOCK_ROOM_DETAILS);
    this.treeMembers = this.load(STORAGE_KEYS.TREE, MOCK_TREE_MEMBERS);
    this.announcements = this.load(STORAGE_KEYS.ANNOUNCEMENTS, MOCK_ANNOUNCEMENTS);
    this.folders = this.load(STORAGE_KEYS.FOLDERS, MOCK_FOLDERS);
    this.media = this.load(STORAGE_KEYS.MEDIA, MOCK_MEDIA);
    this.velezContent = this.load(STORAGE_KEYS.VELEZ, INITIAL_VELEZ_CONTENT);
    this.posts = this.load(STORAGE_KEYS.POSTS, MOCK_POSTS);
    this.leaderboard = this.load(STORAGE_KEYS.SCORES, MOCK_LEADERBOARD);
    this.podcasts = this.load(STORAGE_KEYS.PODCASTS, []);
    this.fundacionBlocks = this.load(STORAGE_KEYS.FUNDACION, MOCK_FUNDACION_BLOCKS);
    this.historicalEvents = MOCK_HISTORY;
    this.messages = this.load(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);

    // Self-healing Admin
    const adminEmail = 'admin@flores.com';
    const adminPassword = 'admin';
    const adminIndex = this.users.findIndex(u => u.email.toLowerCase() === adminEmail);
    if (adminIndex === -1) {
        this.users.unshift({ id: '1', name: 'Admin Flores', email: adminEmail, role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200', newsletterSubscribed: true, password: adminPassword });
    } else {
        this.users[adminIndex] = { ...this.users[adminIndex], password: adminPassword, role: UserRole.ADMIN, status: UserStatus.ACTIVE };
    }
    this.save(STORAGE_KEYS.USERS, this.users);
  }

  private load<T>(key: string, defaultData: T): T {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultData;
  }

  private save(key: string, data: any) {
    localStorage.setItem(key, JSON.stringify(data));
  }
  
  private delay(ms = 100) { return new Promise(resolve => setTimeout(resolve, ms)); }
  private generateId(): string { return Date.now().toString(36) + Math.random().toString(36).substr(2); }

  async uploadFile(file: File): Promise<string> {
      await this.delay(500); 
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(file);
      });
  }

  async getLogoUrl() { await this.delay(); return this.logoUrl; }
  async updateLogoUrl(url: string) { await this.delay(); this.logoUrl = url; this.save(STORAGE_KEYS.LOGO, this.logoUrl); }
  
  async login(email: string, password?: string) {
      await this.delay(300);
      const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
      if (user && password && user.password === password) return user;
      return undefined; 
  }

  async getUsers() { await this.delay(); return [...this.users]; }
  async addUser(user: User) { await this.delay(); if(!user.id) user.id = this.generateId(); this.users.push(user); this.save(STORAGE_KEYS.USERS, this.users); }
  async deleteUser(id: string) { await this.delay(); this.users = this.users.filter(u => u.id !== id); this.save(STORAGE_KEYS.USERS, this.users); }
  async updateUser(user: Partial<User> & { id: string }) {
      await this.delay();
      const idx = this.users.findIndex(u => u.id === user.id);
      if(idx !== -1) {
          this.users[idx] = { ...this.users[idx], ...user };
          this.save(STORAGE_KEYS.USERS, this.users);
      }
  }
  async updateUserStatus(id: string, status: UserStatus) { await this.delay(); const u = this.users.find(x => x.id === id); if(u) { u.status = status; this.save(STORAGE_KEYS.USERS, this.users); } }
  async updateUserRole(id: string, role: UserRole) { await this.delay(); const u = this.users.find(x => x.id === id); if(u) { u.role = role; this.save(STORAGE_KEYS.USERS, this.users); } }
  async updateUserAvatar(id: string, avatar: string) { await this.delay(); const u = this.users.find(x => x.id === id); if(u) { u.avatar = avatar; this.save(STORAGE_KEYS.USERS, this.users); } }
  async toggleNewsletterSubscription(id: string) { await this.delay(); const u = this.users.find(x => x.id === id); if(u) { u.newsletterSubscribed = !u.newsletterSubscribed; this.save(STORAGE_KEYS.USERS, this.users); } }

  async sendContactEmail(fromUserId: string, subject: string, message: string) {
      await this.delay(800);
      const user = this.users.find(u => u.id === fromUserId);
      if (user) {
          this.messages.unshift({ id: this.generateId(), fromUserId: user.id, fromUserName: user.name, fromUserEmail: user.email, subject, message, date: new Date().toISOString(), read: false });
          this.save(STORAGE_KEYS.MESSAGES, this.messages);
      }
      return true;
  }
  async getAdminMessages() { await this.delay(); return [...this.messages]; }
  async deleteAdminMessage(id: string) { await this.delay(); this.messages = this.messages.filter(m => m.id !== id); this.save(STORAGE_KEYS.MESSAGES, this.messages); }
  async sendAdminNotification(subject: string, message: string) { await this.delay(500); console.log(`[ADMIN NOTIFICATION] ${subject}: ${message}`); }

  generateNewsletterPreview() {
      const recentPosts = this.posts.slice(0, 3);
      let content = "ESTE MES EN LA FAMILIA FLORES:\n\n";
      content += "📖 MEMORIAS RECIENTES:\n";
      recentPosts.length > 0 ? recentPosts.forEach(p => content += `- "${p.title}" por ${p.authorName}\n`) : content += "(Sin nuevas memorias)\n";
      content += "\n---\nEste es un boletín automático.";
      return content;
  }
  async sendMonthlyNewsletter(customContent?: string) { await this.delay(1500); return { success: true, count: this.users.filter(u => u.newsletterSubscribed).length }; }

  async getAnnouncements() { await this.delay(); return [...this.announcements]; }
  async addAnnouncement(ann: Announcement) { await this.delay(); if(!ann.id) ann.id = this.generateId(); this.announcements.unshift(ann); this.save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements); }
  async updateAnnouncement(id: string, message: string, title: string) { await this.delay(); const a = this.announcements.find(x => x.id === id); if(a) { a.message = message; a.title = title; this.save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements); } }
  async deleteAnnouncement(id: string) { await this.delay(); this.announcements = this.announcements.filter(a => a.id !== id); this.save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements); }

  async getBookings() { await this.delay(); return [...this.bookings]; }
  async addBooking(booking: Booking) { await this.delay(); if(!booking.id) booking.id = this.generateId(); this.bookings.push(booking); this.save(STORAGE_KEYS.BOOKINGS, this.bookings); }
  async updateBookingStatus(id: string, status: BookingStatus) { await this.delay(); const b = this.bookings.find(x => x.id === id); if(b) { b.status = status; this.save(STORAGE_KEYS.BOOKINGS, this.bookings); } }
  async updateBooking(booking: Booking) { await this.delay(); const idx = this.bookings.findIndex(b => b.id === booking.id); if(idx !== -1) { this.bookings[idx] = booking; this.save(STORAGE_KEYS.BOOKINGS, this.bookings); } }
  async deleteBooking(id: string) { await this.delay(); this.bookings = this.bookings.filter(b => b.id !== id); this.save(STORAGE_KEYS.BOOKINGS, this.bookings); }

  async getRoomDetails() { await this.delay(); return [...this.roomDetails]; }
  async updateRoomDetails(details: RoomDetail) { await this.delay(); const idx = this.roomDetails.findIndex(r => r.id === details.id); if(idx !== -1) { this.roomDetails[idx] = details; } else { this.roomDetails.push(details); } this.save(STORAGE_KEYS.ROOM_DETAILS, this.roomDetails); }

  async getTreeMembers() { await this.delay(); return [...this.treeMembers]; }
  async addTreeMember(member: TreeMember) { await this.delay(); if(!member.id) member.id = this.generateId(); this.treeMembers.push(member); this.save(STORAGE_KEYS.TREE, this.treeMembers); }
  async updateTreeMember(member: TreeMember) { await this.delay(); const idx = this.treeMembers.findIndex(m => m.id === member.id); if(idx !== -1) { this.treeMembers[idx] = member; this.save(STORAGE_KEYS.TREE, this.treeMembers); } }
  async deleteTreeMember(id: string) { await this.delay(); this.treeMembers = this.treeMembers.filter(m => m.id !== id).map(m => ({ ...m, fatherId: m.fatherId === id ? undefined : m.fatherId, motherId: m.motherId === id ? undefined : m.motherId, spouseId: m.spouseId === id ? undefined : m.spouseId })); this.save(STORAGE_KEYS.TREE, this.treeMembers); }
  async getHierarchicalTree() {
    await this.delay();
    const root = this.treeMembers.find(m => !m.fatherId && !m.motherId && m.birthDate?.startsWith('1930'));
    const effectiveRoot = root || this.treeMembers.sort((a,b) => (a.birthDate || '9999').localeCompare(b.birthDate || '9999'))[0];
    if (!effectiveRoot) return null;
    const buildNode = (member: TreeMember): any => {
      const children = this.treeMembers.filter(m => m.fatherId === member.id || m.motherId === member.id);
      return { ...member, children: children.length > 0 ? children.map(buildNode) : undefined };
    };
    return buildNode(effectiveRoot);
  }
  async getHistoricalEvents() { await this.delay(); return [...this.historicalEvents]; }

  async getFolders() { await this.delay(); return [...this.folders]; }
  async addFolder(folder: MediaFolder) { await this.delay(); if(!folder.id) folder.id = this.generateId(); this.folders.push(folder); this.save(STORAGE_KEYS.FOLDERS, this.folders); }
  async updateFolder(folder: MediaFolder) { await this.delay(); const idx = this.folders.findIndex(f => f.id === folder.id); if(idx !== -1) { this.folders[idx] = folder; this.save(STORAGE_KEYS.FOLDERS, this.folders); } }
  async deleteFolder(id: string) { await this.delay(); this.media = this.media.filter(m => m.folderId !== id); this.folders = this.folders.filter(f => f.id !== id); this.save(STORAGE_KEYS.MEDIA, this.media); this.save(STORAGE_KEYS.FOLDERS, this.folders); }
  async getMedia(folderId?: string) { await this.delay(); return folderId ? this.media.filter(m => m.folderId === folderId) : this.media.filter(m => !m.folderId); }
  async getAllMedia() { await this.delay(); return [...this.media]; }
  async addMedia(item: MediaItem) { await this.delay(); if(!item.id) item.id = this.generateId(); this.media.push(item); this.save(STORAGE_KEYS.MEDIA, this.media); }
  async updateMedia(item: MediaItem) { await this.delay(); const idx = this.media.findIndex(m => m.id === item.id); if(idx !== -1) { this.media[idx] = item; this.save(STORAGE_KEYS.MEDIA, this.media); } }
  async deleteMedia(id: string) { await this.delay(); this.media = this.media.filter(m => m.id !== id); this.save(STORAGE_KEYS.MEDIA, this.media); }

  async getVelezContent() { await this.delay(); return {...this.velezContent}; }
  async updateVelezContent(content: LosVelezContent) { await this.delay(); this.velezContent = content; this.save(STORAGE_KEYS.VELEZ, this.velezContent); }

  async getPosts() { await this.delay(); return [...this.posts]; }
  async addPost(post: Post) { await this.delay(); if(!post.id) post.id = this.generateId(); this.posts.unshift(post); this.save(STORAGE_KEYS.POSTS, this.posts); }
  async updatePost(post: Post) { await this.delay(); const idx = this.posts.findIndex(p => p.id === post.id); if(idx !== -1) { this.posts[idx] = post; this.save(STORAGE_KEYS.POSTS, this.posts); } }
  async deletePost(id: string) { await this.delay(); this.posts = this.posts.filter(p => p.id !== id); this.save(STORAGE_KEYS.POSTS, this.posts); }
  async toggleLikePost(postId: string, userId: string) { await this.delay(); const post = this.posts.find(p => p.id === postId); if(post) { if(!post.likes) post.likes = []; if(post.likes.includes(userId)) { post.likes = post.likes.filter(id => id !== userId); } else { post.likes.push(userId); } this.save(STORAGE_KEYS.POSTS, this.posts); } }
  async addCommentToPost(postId: string, comment: Comment) { await this.delay(); const post = this.posts.find(p => p.id === postId); if(post) { if(!post.comments) post.comments = []; if(!comment.id) comment.id = this.generateId(); post.comments.push(comment); this.save(STORAGE_KEYS.POSTS, this.posts); } }

  async getLeaderboard() { await this.delay(); return this.leaderboard.sort((a,b) => b.score - a.score); }
  async addScore(result: QuizResult) { await this.delay(); this.leaderboard.push(result); this.save(STORAGE_KEYS.SCORES, this.leaderboard); }

  async getPodcasts() { await this.delay(); return this.podcasts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  async addPodcast(podcast: Podcast) { await this.delay(); if(!podcast.id) podcast.id = this.generateId(); this.podcasts.push(podcast); this.save(STORAGE_KEYS.PODCASTS, this.podcasts); }

  async getFundacionBlocks() { await this.delay(); return this.fundacionBlocks.sort((a,b) => a.order - b.order); }
  async addFundacionBlock(block: FundacionBlock) { await this.delay(); if(!block.id) block.id = this.generateId(); this.fundacionBlocks.push(block); this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); }
  async updateFundacionBlock(block: FundacionBlock) { await this.delay(); const idx = this.fundacionBlocks.findIndex(b => b.id === block.id); if(idx !== -1) { this.fundacionBlocks[idx] = block; this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); } }
  async deleteFundacionBlock(id: string) { await this.delay(); this.fundacionBlocks = this.fundacionBlocks.filter(b => b.id !== id); this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); }
}

// --- FIRESTORE IMPLEMENTATION ---
class FirestoreDataService implements IDataService {
    
    private generateId(): string { return Date.now().toString(36) + Math.random().toString(36).substr(2); }

    private async safeGetDocs(colName: string) {
        try {
            const snap = await getDocs(collection(db, colName));
            return snap;
        } catch (e) {
            console.warn(`Firestore error reading ${colName} (Database might not exist):`, e);
            // Return empty fake snapshot to prevent crashes
            return { docs: [], empty: true };
        }
    }

    // Storage
    async uploadFile(file: File): Promise<string> {
        try {
            const storageRef = ref(storage, `uploads/${Date.now()}_${file.name}`);
            const snapshot = await uploadBytes(storageRef, file);
            return await getDownloadURL(snapshot.ref);
        } catch (e) {
            console.error("Firestore Upload Error", e);
            return "https://via.placeholder.com/150"; // Fallback
        }
    }

    // Config
    async getLogoUrl(): Promise<string> {
        try {
            const d = await getDoc(doc(db, 'config', 'main'));
            return d.exists() ? d.data().logoUrl : DEFAULT_LOGO;
        } catch { return DEFAULT_LOGO; }
    }
    async updateLogoUrl(url: string): Promise<void> {
        try { await setDoc(doc(db, 'config', 'main'), { logoUrl: url }, { merge: true }); } catch (e) { console.error(e); }
    }

    // Auth (Read-only mostly as Auth service handles writes)
    async login(email: string, password?: string): Promise<User | undefined> {
        return undefined; 
    }
    async getUsers(): Promise<User[]> {
        const snap = await this.safeGetDocs('users');
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as User));
    }
    async addUser(user: User): Promise<void> {
        try { await setDoc(doc(db, 'users', user.id), user); } catch (e) { console.error(e); }
    }
    async deleteUser(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'users', id)); } catch (e) { console.error(e); }
    }
    async updateUser(user: Partial<User> & { id: string }): Promise<void> {
        try { await updateDoc(doc(db, 'users', user.id), user); } catch (e) { console.error(e); }
    }
    async updateUserStatus(id: string, status: UserStatus): Promise<void> {
        try { await updateDoc(doc(db, 'users', id), { status }); } catch (e) { console.error(e); }
    }
    async updateUserRole(id: string, role: UserRole): Promise<void> {
        try { await updateDoc(doc(db, 'users', id), { role }); } catch (e) { console.error(e); }
    }
    async updateUserAvatar(id: string, avatar: string): Promise<void> {
        try { await updateDoc(doc(db, 'users', id), { avatar }); } catch (e) { console.error(e); }
    }
    async toggleNewsletterSubscription(id: string): Promise<void> {
        try {
            const u = await getDoc(doc(db, 'users', id));
            if(u.exists()) {
                await updateDoc(doc(db, 'users', id), { newsletterSubscribed: !u.data().newsletterSubscribed });
            }
        } catch (e) { console.error(e); }
    }

    // Messages
    async sendContactEmail(fromUserId: string, subject: string, message: string): Promise<boolean> {
        try {
            const userDoc = await getDoc(doc(db, 'users', fromUserId));
            if(!userDoc.exists()) return false;
            const u = userDoc.data() as User;
            const msg: ContactMessage = {
                id: this.generateId(),
                fromUserId,
                fromUserName: u.name,
                fromUserEmail: u.email,
                subject, message,
                date: new Date().toISOString(),
                read: false
            };
            await setDoc(doc(db, 'messages', msg.id), msg);
            return true;
        } catch { return false; }
    }
    async getAdminMessages(): Promise<ContactMessage[]> {
        const snap = await this.safeGetDocs('messages');
        return snap.docs.map(d => d.data() as ContactMessage);
    }
    async deleteAdminMessage(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'messages', id)); } catch(e) { console.error(e); }
    }
    async sendAdminNotification(subject: string, message: string): Promise<void> {
        console.log("Admin notification sent (simulated):", subject);
    }

    // Newsletter
    generateNewsletterPreview(): string { return "Newsletter content generated from Firestore data..."; }
    async sendMonthlyNewsletter(customContent?: string): Promise<{success: boolean, count: number}> {
        return { success: true, count: 0 }; 
    }

    // Announcements
    async getAnnouncements(): Promise<Announcement[]> {
        const snap = await this.safeGetDocs('announcements');
        return snap.docs.map(d => d.data() as Announcement);
    }
    async addAnnouncement(ann: Announcement): Promise<void> {
        const id = ann.id || this.generateId();
        try { await setDoc(doc(db, 'announcements', id), { ...ann, id }); } catch(e) { console.error(e); }
    }
    async updateAnnouncement(id: string, message: string, title: string): Promise<void> {
        try { await updateDoc(doc(db, 'announcements', id), { message, title }); } catch(e) { console.error(e); }
    }
    async deleteAnnouncement(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'announcements', id)); } catch(e) { console.error(e); }
    }

    // Bookings
    async getBookings(): Promise<Booking[]> {
        const snap = await this.safeGetDocs('bookings');
        return snap.docs.map(d => d.data() as Booking);
    }
    async addBooking(booking: Booking): Promise<void> {
        const id = booking.id || this.generateId();
        try { await setDoc(doc(db, 'bookings', id), { ...booking, id }); } catch(e) { console.error(e); }
    }
    async updateBookingStatus(id: string, status: BookingStatus): Promise<void> {
        try { await updateDoc(doc(db, 'bookings', id), { status }); } catch(e) { console.error(e); }
    }
    async updateBooking(booking: Booking): Promise<void> {
        try { await setDoc(doc(db, 'bookings', booking.id), booking); } catch(e) { console.error(e); }
    }
    async deleteBooking(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'bookings', id)); } catch(e) { console.error(e); }
    }

    // Rooms
    async getRoomDetails(): Promise<RoomDetail[]> {
        const snap = await this.safeGetDocs('room_details');
        return snap.docs.map(d => d.data() as RoomDetail);
    }
    async updateRoomDetails(details: RoomDetail): Promise<void> {
        try { await setDoc(doc(db, 'room_details', details.id), details); } catch(e) { console.error(e); }
    }

    // Tree
    async getTreeMembers(): Promise<TreeMember[]> {
        const snap = await this.safeGetDocs('tree_members');
        return snap.docs.map(d => d.data() as TreeMember);
    }
    async addTreeMember(member: TreeMember): Promise<void> {
        const id = member.id || this.generateId();
        try { await setDoc(doc(db, 'tree_members', id), { ...member, id }); } catch(e) { console.error(e); }
    }
    async updateTreeMember(member: TreeMember): Promise<void> {
        try { await setDoc(doc(db, 'tree_members', member.id), member); } catch(e) { console.error(e); }
    }
    async deleteTreeMember(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'tree_members', id)); } catch(e) { console.error(e); }
    }
    async getHierarchicalTree(): Promise<any> {
        const members = await this.getTreeMembers();
        const root = members.find(m => !m.fatherId && !m.motherId && m.birthDate?.startsWith('1930'));
        const effectiveRoot = root || members.sort((a,b) => (a.birthDate || '9999').localeCompare(b.birthDate || '9999'))[0];
        if (!effectiveRoot) return null;
        const buildNode = (member: TreeMember): any => {
            const children = members.filter(m => m.fatherId === member.id || m.motherId === member.id);
            return { ...member, children: children.length > 0 ? children.map(buildNode) : undefined };
        };
        return buildNode(effectiveRoot);
    }
    async getHistoricalEvents(): Promise<HistoricalEvent[]> {
        const snap = await this.safeGetDocs('historical_events');
        if(snap.empty) return MOCK_HISTORY; 
        return snap.docs.map(d => d.data() as HistoricalEvent);
    }

    // Media
    async getFolders(): Promise<MediaFolder[]> {
        const snap = await this.safeGetDocs('folders');
        return snap.docs.map(d => d.data() as MediaFolder);
    }
    async addFolder(folder: MediaFolder): Promise<void> {
        const id = folder.id || this.generateId();
        try { await setDoc(doc(db, 'folders', id), { ...folder, id }); } catch(e) { console.error(e); }
    }
    async updateFolder(folder: MediaFolder): Promise<void> {
        try { await setDoc(doc(db, 'folders', folder.id), folder); } catch(e) { console.error(e); }
    }
    async deleteFolder(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'folders', id)); } catch(e) { console.error(e); }
    }
    async getMedia(folderId?: string): Promise<MediaItem[]> {
        const snap = await this.safeGetDocs('media');
        const all = snap.docs.map(d => d.data() as MediaItem);
        return folderId ? all.filter(m => m.folderId === folderId) : all.filter(m => !m.folderId);
    }
    async getAllMedia(): Promise<MediaItem[]> {
        const snap = await this.safeGetDocs('media');
        return snap.docs.map(d => d.data() as MediaItem);
    }
    async addMedia(item: MediaItem): Promise<void> {
        const id = item.id || this.generateId();
        try { await setDoc(doc(db, 'media', id), { ...item, id }); } catch(e) { console.error(e); }
    }
    async updateMedia(item: MediaItem): Promise<void> {
        try { await setDoc(doc(db, 'media', item.id), item); } catch(e) { console.error(e); }
    }
    async deleteMedia(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'media', id)); } catch(e) { console.error(e); }
    }

    // Content
    async getVelezContent(): Promise<LosVelezContent> {
        try {
            const d = await getDoc(doc(db, 'content', 'velez'));
            return d.exists() ? d.data() as LosVelezContent : INITIAL_VELEZ_CONTENT;
        } catch { return INITIAL_VELEZ_CONTENT; }
    }
    async updateVelezContent(content: LosVelezContent): Promise<void> {
        try { await setDoc(doc(db, 'content', 'velez'), content); } catch(e) { console.error(e); }
    }

    // Posts
    async getPosts(role?: UserRole): Promise<Post[]> {
        const snap = await this.safeGetDocs('posts');
        return snap.docs.map(d => d.data() as Post);
    }
    async addPost(post: Post): Promise<void> {
        const id = post.id || this.generateId();
        try { await setDoc(doc(db, 'posts', id), { ...post, id }); } catch(e) { console.error(e); }
    }
    async updatePost(post: Post): Promise<void> {
        try { await setDoc(doc(db, 'posts', post.id), post); } catch(e) { console.error(e); }
    }
    async deletePost(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'posts', id)); } catch(e) { console.error(e); }
    }
    async toggleLikePost(postId: string, userId: string): Promise<void> {
        try {
            const d = await getDoc(doc(db, 'posts', postId));
            if(d.exists()) {
                const p = d.data() as Post;
                let likes = p.likes || [];
                if(likes.includes(userId)) likes = likes.filter(id => id !== userId);
                else likes.push(userId);
                await updateDoc(doc(db, 'posts', postId), { likes });
            }
        } catch(e) { console.error(e); }
    }
    async addCommentToPost(postId: string, comment: Comment): Promise<void> {
        try {
            const d = await getDoc(doc(db, 'posts', postId));
            if(d.exists()) {
                const p = d.data() as Post;
                const comments = p.comments || [];
                comments.push(comment);
                await updateDoc(doc(db, 'posts', postId), { comments });
            }
        } catch(e) { console.error(e); }
    }

    // Games
    async getLeaderboard(): Promise<QuizResult[]> {
        const snap = await this.safeGetDocs('scores');
        const scores = snap.docs.map(d => d.data() as QuizResult);
        return scores.sort((a,b) => b.score - a.score);
    }
    async addScore(result: QuizResult): Promise<void> {
        try { await setDoc(doc(db, 'scores', `${result.userId}_${Date.now()}`), result); } catch(e) { console.error(e); }
    }

    // Podcast
    async getPodcasts(): Promise<Podcast[]> {
        const snap = await this.safeGetDocs('podcasts');
        return snap.docs.map(d => d.data() as Podcast).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    async addPodcast(podcast: Podcast): Promise<void> {
        const id = podcast.id || this.generateId();
        try { await setDoc(doc(db, 'podcasts', id), { ...podcast, id }); } catch(e) { console.error(e); }
    }

    // Fundacion
    async getFundacionBlocks(): Promise<FundacionBlock[]> {
        const snap = await this.safeGetDocs('fundacion');
        return snap.docs.map(d => d.data() as FundacionBlock).sort((a,b) => a.order - b.order);
    }
    async addFundacionBlock(block: FundacionBlock): Promise<void> {
        const id = block.id || this.generateId();
        try { await setDoc(doc(db, 'fundacion', id), { ...block, id }); } catch(e) { console.error(e); }
    }
    async updateFundacionBlock(block: FundacionBlock): Promise<void> {
        try { await setDoc(doc(db, 'fundacion', block.id), block); } catch(e) { console.error(e); }
    }
    async deleteFundacionBlock(id: string): Promise<void> {
        try { await deleteDoc(doc(db, 'fundacion', id)); } catch(e) { console.error(e); }
    }
}

// --- SWITCHER ---
const ENABLE_FIRESTORE = true; // TOGGLE THIS TO TRUE TO USE REAL DATABASE

export const mockService = ENABLE_FIRESTORE ? new FirestoreDataService() : new LocalService();
