import { User, UserRole, UserStatus, Booking, RoomType, BookingStatus, TreeMember, Announcement, MediaItem, MediaFolder, MediaType, LosVelezContent, Post, QuizResult, Podcast, FundacionBlock, FolderCategory, HistoricalEvent, EventType } from '../types';

// --- INITIAL CONSTANTS (Fallback Data) ---

const DEFAULT_LOGO = "https://img.freepik.com/premium-vector/pink-tower-building-watercolor-sketch_1165330-176.jpg?w=360";

const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin Flores', email: 'admin@flores.com', role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200' },
  { id: '2', name: 'Carlos Flores', email: 'carlos@flores.com', role: UserRole.FAMILIA, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/201' },
  { id: '3', name: 'Elena Visitante', email: 'elena@guest.com', role: UserRole.VISITANTE, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/202' },
  { id: '4', name: 'Mario Mantenimiento', email: 'mario@work.com', role: UserRole.COLABORADOR, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/203' },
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

const MOCK_TREE_MEMBERS: TreeMember[] = [
  { id: 't1', name: "Abuelo Antonio", birthDate: "1930-01-01", birthPlace: "Vélez-Blanco", deathDate: "2015-04-12", deathPlace: "Almería", description: "El patriarca. Ver biografía completa en https://wikipedia.org", photoUrl: "https://picsum.photos/id/1005/200/200" },
  { id: 't2', name: "Abuela Carmen", birthDate: "1932-05-12", birthPlace: "Lorca", spouseId: 't1', photoUrl: "https://picsum.photos/id/338/200/200" },
  { id: 't3', name: "Papá Jose", birthDate: "1958-03-20", birthPlace: "Vélez-Blanco", fatherId: 't1', motherId: 't2', spouseId: 't4' },
  { id: 't4', name: "Mamá Maria", birthDate: "1960-07-11", birthPlace: "Granada", spouseId: 't3' },
  { id: 't5', name: "Yo (Admin)", birthDate: "1985-11-02", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' },
  { id: 't6', name: "Carlos", birthDate: "1988-01-15", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' }
];

const MOCK_HISTORY: HistoricalEvent[] = [
    // Spain History
    { id: 'h1', year: 1936, title: 'Guerra Civil Española', description: 'Inicio de la Guerra Civil.', type: EventType.SPAIN },
    { id: 'h2', year: 1975, title: 'Transición', description: 'Muerte de Franco e inicio de la democracia.', type: EventType.SPAIN },
    { id: 'h3', year: 1992, title: 'Juegos Olímpicos', description: 'Juegos Olímpicos de Barcelona y Expo Sevilla.', type: EventType.SPAIN },
    { id: 'h4', year: 1931, title: 'Segunda República', description: 'Proclamación de la Segunda República Española.', type: EventType.SPAIN },
    
    // Vélez History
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
    taggedMemberIds: ['t1'], // Tagged Abuelo Antonio
    date: new Date().toISOString(),
    mediaType: MediaType.PHOTO,
    isPublic: true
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

// --- STORAGE HELPERS ---

const STORAGE_KEYS = {
  LOGO: 'ff_logo',
  USERS: 'ff_users',
  BOOKINGS: 'ff_bookings',
  TREE: 'ff_tree',
  ANNOUNCEMENTS: 'ff_announcements',
  FOLDERS: 'ff_folders',
  MEDIA: 'ff_media',
  VELEZ: 'ff_velez',
  POSTS: 'ff_posts',
  SCORES: 'ff_scores',
  PODCASTS: 'ff_podcasts',
  FUNDACION: 'ff_fundacion'
};

const load = <T>(key: string, defaultData: T): T => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : defaultData;
};

const save = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// --- SERVICE ---

class MockService {
  private logoUrl: string;
  private users: User[];
  private bookings: Booking[];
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

  constructor() {
    this.logoUrl = load(STORAGE_KEYS.LOGO, DEFAULT_LOGO);
    this.users = load(STORAGE_KEYS.USERS, MOCK_USERS);
    this.bookings = load(STORAGE_KEYS.BOOKINGS, MOCK_BOOKINGS);
    this.treeMembers = load(STORAGE_KEYS.TREE, MOCK_TREE_MEMBERS);
    this.announcements = load(STORAGE_KEYS.ANNOUNCEMENTS, MOCK_ANNOUNCEMENTS);
    this.folders = load(STORAGE_KEYS.FOLDERS, MOCK_FOLDERS);
    this.media = load(STORAGE_KEYS.MEDIA, MOCK_MEDIA);
    this.velezContent = load(STORAGE_KEYS.VELEZ, INITIAL_VELEZ_CONTENT);
    this.posts = load(STORAGE_KEYS.POSTS, MOCK_POSTS);
    this.leaderboard = load(STORAGE_KEYS.SCORES, MOCK_LEADERBOARD);
    this.podcasts = load(STORAGE_KEYS.PODCASTS, []);
    this.fundacionBlocks = load(STORAGE_KEYS.FUNDACION, MOCK_FUNDACION_BLOCKS);
    this.historicalEvents = MOCK_HISTORY;
  }

  // --- CLOUD READY SIMULATION HELPERS ---
  
  private generateId(): string {
      // Robust unique ID generation simulating DB auto-inc or UUID
      return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Simulates an async file upload to a cloud bucket (S3/Firebase Storage).
  // Currently implements it via Base64 to persist in LocalStorage for the demo.
  async uploadFile(file: File): Promise<string> {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(file);
      });
  }

  // --- APP SETTINGS ---
  getLogoUrl() { return this.logoUrl; }
  updateLogoUrl(url: string) { 
    this.logoUrl = url;
    save(STORAGE_KEYS.LOGO, this.logoUrl);
  }

  // --- AUTH & USER ---
  login(email: string): User | undefined { return this.users.find(u => u.email === email); }
  getUsers() { return this.users; }
  addUser(user: User) { 
    if(!user.id) user.id = this.generateId();
    this.users.push(user); 
    save(STORAGE_KEYS.USERS, this.users);
  }
  deleteUser(id: string) { 
    this.users = this.users.filter(u => u.id !== id);
    save(STORAGE_KEYS.USERS, this.users);
  }
  updateUserStatus(id: string, status: UserStatus) {
    const user = this.users.find(u => u.id === id);
    if (user) {
        user.status = status;
        save(STORAGE_KEYS.USERS, this.users);
    }
  }
  updateUserRole(id: string, role: UserRole) {
      const user = this.users.find(u => u.id === id);
      if (user) {
          user.role = role;
          save(STORAGE_KEYS.USERS, this.users);
      }
  }
  updateUserAvatar(id: string, avatar: string) {
      const user = this.users.find(u => u.id === id);
      if (user) {
          user.avatar = avatar;
          save(STORAGE_KEYS.USERS, this.users);
      }
  }

  // --- ANNOUNCEMENTS ---
  getAnnouncements() { return this.announcements; }
  addAnnouncement(ann: Announcement) { 
    if(!ann.id) ann.id = this.generateId();
    this.announcements.unshift(ann); 
    save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
  }
  updateAnnouncement(id: string, message: string, title: string) {
     const a = this.announcements.find(x => x.id === id);
     if (a) { 
       a.message = message; 
       a.title = title;
       save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
     }
  }
  deleteAnnouncement(id: string) { 
    this.announcements = this.announcements.filter(a => a.id !== id);
    save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
  }

  // --- BOOKINGS ---
  getBookings() { return this.bookings; }
  addBooking(booking: Booking) { 
    if(!booking.id) booking.id = this.generateId();
    this.bookings.push(booking);
    save(STORAGE_KEYS.BOOKINGS, this.bookings); 
  }
  updateBookingStatus(id: string, status: BookingStatus) {
    const b = this.bookings.find(x => x.id === id);
    if (b) {
      b.status = status;
      save(STORAGE_KEYS.BOOKINGS, this.bookings);
    }
  }
  updateBooking(booking: Booking) {
      const idx = this.bookings.findIndex(b => b.id === booking.id);
      if(idx !== -1) {
          this.bookings[idx] = booking;
          save(STORAGE_KEYS.BOOKINGS, this.bookings);
      }
  }
  deleteBooking(id: string) {
      this.bookings = this.bookings.filter(b => b.id !== id);
      save(STORAGE_KEYS.BOOKINGS, this.bookings);
  }
  
  // --- GENEALOGY ---
  getTreeMembers() { return this.treeMembers; }
  addTreeMember(member: TreeMember) { 
    if(!member.id) member.id = this.generateId();
    this.treeMembers.push(member);
    save(STORAGE_KEYS.TREE, this.treeMembers); 
  }
  updateTreeMember(member: TreeMember) {
    const idx = this.treeMembers.findIndex(m => m.id === member.id);
    if (idx !== -1) {
      this.treeMembers[idx] = member;
      save(STORAGE_KEYS.TREE, this.treeMembers);
    }
  }
  deleteTreeMember(id: string) {
      // Clean up references in other members
      this.treeMembers = this.treeMembers.filter(m => m.id !== id).map(m => ({
          ...m,
          fatherId: m.fatherId === id ? undefined : m.fatherId,
          motherId: m.motherId === id ? undefined : m.motherId,
          spouseId: m.spouseId === id ? undefined : m.spouseId
      }));
      save(STORAGE_KEYS.TREE, this.treeMembers);
  }
  
  // Helper to build hierarchy for D3 (Read-only view)
  getHierarchicalTree() {
    const root = this.treeMembers.find(m => !m.fatherId && !m.motherId && m.birthDate?.startsWith('1930'));
    const effectiveRoot = root || this.treeMembers.sort((a,b) => (a.birthDate || '9999').localeCompare(b.birthDate || '9999'))[0];

    if (!effectiveRoot) return null;

    const buildNode = (member: TreeMember): any => {
      const children = this.treeMembers.filter(m => m.fatherId === member.id || m.motherId === member.id);
      return {
        ...member,
        children: children.length > 0 ? children.map(buildNode) : undefined
      };
    };
    return buildNode(effectiveRoot);
  }
  
  getHistoricalEvents() { return this.historicalEvents; }

  // --- ALBUM ---
  getFolders() { return this.folders; }
  
  addFolder(folder: MediaFolder) { 
    if(!folder.id) folder.id = this.generateId();
    this.folders.push(folder); 
    save(STORAGE_KEYS.FOLDERS, this.folders);
  }

  updateFolder(folder: MediaFolder) {
      const idx = this.folders.findIndex(f => f.id === folder.id);
      if(idx !== -1) {
          this.folders[idx] = folder;
          save(STORAGE_KEYS.FOLDERS, this.folders);
      }
  }
  
  deleteFolder(id: string) {
    this.media = this.media.filter(m => m.folderId !== id);
    this.folders = this.folders.filter(f => f.id !== id);
    save(STORAGE_KEYS.MEDIA, this.media);
    save(STORAGE_KEYS.FOLDERS, this.folders);
  }

  getMedia(folderId?: string) { 
    if(folderId) return this.media.filter(m => m.folderId === folderId);
    return this.media.filter(m => !m.folderId); 
  }
  
  getAllMedia() { return this.media; }
  
  addMedia(item: MediaItem) { 
    if(!item.id) item.id = this.generateId();
    this.media.push(item);
    save(STORAGE_KEYS.MEDIA, this.media); 
  }
  
  updateMedia(item: MediaItem) {
      const idx = this.media.findIndex(m => m.id === item.id);
      if(idx !== -1) {
        this.media[idx] = item;
        save(STORAGE_KEYS.MEDIA, this.media);
      }
  }

  deleteMedia(id: string) { 
    this.media = this.media.filter(m => m.id !== id); 
    save(STORAGE_KEYS.MEDIA, this.media);
  }

  // --- LOS VELEZ ---
  getVelezContent() { return this.velezContent; }
  updateVelezContent(content: LosVelezContent) { 
    this.velezContent = content;
    save(STORAGE_KEYS.VELEZ, this.velezContent); 
  }

  // --- POSTS ---
  getPosts(role?: UserRole) { return this.posts; }
  addPost(post: Post) { 
    if(!post.id) post.id = this.generateId();
    this.posts.unshift(post);
    save(STORAGE_KEYS.POSTS, this.posts); 
  }
  updatePost(post: Post) {
    const idx = this.posts.findIndex(p => p.id === post.id);
    if(idx !== -1) {
      this.posts[idx] = post;
      save(STORAGE_KEYS.POSTS, this.posts);
    }
  }
  deletePost(id: string) {
    this.posts = this.posts.filter(p => p.id !== id);
    save(STORAGE_KEYS.POSTS, this.posts);
  }

  // --- GAMES ---
  getLeaderboard() { return this.leaderboard.sort((a,b) => b.score - a.score); }
  addScore(result: QuizResult) { 
    this.leaderboard.push(result);
    save(STORAGE_KEYS.SCORES, this.leaderboard); 
  }

  // --- PODCASTS ---
  getPodcasts() { return this.podcasts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  addPodcast(podcast: Podcast) { 
    if(!podcast.id) podcast.id = this.generateId();
    this.podcasts.push(podcast);
    save(STORAGE_KEYS.PODCASTS, this.podcasts); 
  }

  // --- FUNDACION ---
  getFundacionBlocks() { return this.fundacionBlocks.sort((a,b) => a.order - b.order); }
  addFundacionBlock(block: FundacionBlock) { 
    if(!block.id) block.id = this.generateId();
    this.fundacionBlocks.push(block);
    save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); 
  }
  updateFundacionBlock(block: FundacionBlock) {
      const idx = this.fundacionBlocks.findIndex(b => b.id === block.id);
      if(idx !== -1) {
        this.fundacionBlocks[idx] = block;
        save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks);
      }
  }
  deleteFundacionBlock(id: string) { 
    this.fundacionBlocks = this.fundacionBlocks.filter(b => b.id !== id);
    save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); 
  }
}

export const mockService = new MockService();