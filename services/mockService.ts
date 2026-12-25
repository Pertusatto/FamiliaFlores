
import { User, UserRole, UserStatus, Booking, RoomType, BookingStatus, TreeMember, Announcement, MediaItem, MediaFolder, MediaType, LosVelezContent, Post, QuizResult, Podcast, FundacionBlock, FundacionProject, FolderCategory, HistoricalEvent, EventType, Comment, ContactMessage, RoomDetail, RoomMedia, VisitLog, GlobalSettings, Partner, Bulletin } from '../types';
import { db, storage } from '../firebase';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, getDoc, addDoc, query, where, orderBy, limit, getCountFromServer } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';

const ENABLE_FIRESTORE = true;

// --- INITIAL CONSTANTS (Fallback Data) ---
const DEFAULT_LOGO = "https://img.freepik.com/premium-vector/pink-tower-building-watercolor-sketch_1165330-176.jpg?w=360";
const DEFAULT_DISCLAIMER = "Este portal es privado y exclusivo para miembros de la Familia Flores. La información aquí contenida es confidencial y no debe ser compartida sin autorización. © 2024 Fundación Familia Flores.";

// --- MOCK DATA ---
const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin Flores', email: 'admin@flores.com', role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200', newsletterSubscribed: true, password: 'admin', emailVerified: true },
  { id: '2', name: 'Carlos Flores', email: 'carlos@flores.com', role: UserRole.FAMILIA, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/201', newsletterSubscribed: true, password: 'password', emailVerified: true },
  { id: '3', name: 'Elena Visitante', email: 'elena@guest.com', role: UserRole.VISITANTE, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/202', newsletterSubscribed: false, password: 'password', emailVerified: true },
  { id: '4', name: 'Mario Mantenimiento', email: 'mario@work.com', role: UserRole.COLABORADOR, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/203', newsletterSubscribed: false, password: 'password', emailVerified: true },
];

const MOCK_VISITS: VisitLog[] = [
    { id: 'v1', userId: '1', userName: 'Admin Flores', role: UserRole.ADMIN, timestamp: new Date(Date.now() - 86400000).toISOString() },
    { id: 'v2', userId: '2', userName: 'Carlos Flores', role: UserRole.FAMILIA, timestamp: new Date(Date.now() - 172800000).toISOString() },
    { id: 'v3', userId: '2', userName: 'Carlos Flores', role: UserRole.FAMILIA, timestamp: new Date().toISOString() }
];

const MOCK_ANNOUNCEMENTS: Announcement[] = [
  { id: '1', title: 'Reunión Anual 2024', message: 'La reunión será en agosto en la finca principal. Detalles aquí: https://maps.google.com', date: '2023-12-01', type: 'GENERAL' },
  { id: '2', title: 'Mantenimiento Piscina', message: 'La piscina estará cerrada por obras la próxima semana.', date: '2024-01-15', type: 'ESTANCIA' },
];

const MOCK_BULLETINS: Bulletin[] = [
    { id: 'b1', title: 'Resumen Enero 2024', content: 'Este mes hemos avanzado en la digitalización del archivo y la poda de los almendros.', date: '2024-01-31' },
    { id: 'b2', title: 'Resumen Febrero 2024', content: 'Se ha completado la reforma del tejado en el anexo sur.', date: '2024-02-28' }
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
    { id: 'q1', userId: '2', userName: 'Carlos Flores', score: 8, gameType: 'TRIVIA', date: new Date().toISOString() },
    { id: 'q2', userId: '1', userName: 'Admin Flores', score: 10, gameType: 'TRIVIA', date: new Date().toISOString() }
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

const MOCK_PROJECTS: FundacionProject[] = [
    {
        id: 'fp1',
        title: 'Restauración del Claustro',
        description: 'Proyecto para rehabilitar el suelo original del claustro del convento, dañado por las humedades.',
        category: 'Patrimonio',
        status: 'Activo',
        imageUrl: 'https://picsum.photos/id/200/400/300'
    },
    {
        id: 'fp2',
        title: 'Becas de Estudio Familiares',
        description: 'Fondo anual para apoyar los estudios universitarios de los miembros más jóvenes de la familia.',
        category: 'Social',
        status: 'Planificado'
    },
    {
        id: 'fp3',
        title: 'Digitalización Archivo 1920-1950',
        description: 'Escaneo y catalogación de más de 500 cartas y documentos de la época de posguerra.',
        category: 'Investigación',
        status: 'Completado',
        imageUrl: 'https://picsum.photos/id/300/400/300'
    }
];

const MOCK_PARTNERS: Partner[] = [
    { id: 'pt1', name: 'Ayuntamiento de Vélez-Blanco', logoUrl: 'https://via.placeholder.com/150?text=Ayuntamiento', url: 'https://velezblanco.es' },
    { id: 'pt2', name: 'Asociación Cultural Los Vélez', logoUrl: 'https://via.placeholder.com/150?text=Asociacion' }
];

const MOCK_MESSAGES: ContactMessage[] = [
    { id: 'msg1', fromUserId: '2', fromUserName: 'Carlos Flores', fromUserEmail: 'carlos@flores.com', subject: 'Duda sobre llaves', message: 'Hola Admin, ¿dónde se recogen las llaves del Castillo este año?', date: new Date().toISOString(), read: false }
];

const STORAGE_KEYS = {
  LOGO: 'ff_logo',
  GLOBAL_SETTINGS: 'ff_settings',
  USERS: 'ff_users',
  BOOKINGS: 'ff_bookings',
  ROOM_DETAILS: 'ff_room_details',
  ESTANCIAS_INFO: 'ff_estancias_info',
  TREE: 'ff_tree',
  ANNOUNCEMENTS: 'ff_announcements',
  BULLETINS: 'ff_bulletins',
  FOLDERS: 'ff_folders',
  MEDIA: 'ff_media',
  VELEZ: 'ff_velez',
  POSTS: 'ff_posts',
  SCORES: 'ff_scores',
  PODCASTS: 'ff_podcasts',
  FUNDACION: 'ff_fundacion',
  PROJECTS: 'ff_projects',
  PARTNERS: 'ff_partners',
  MESSAGES: 'ff_messages',
  VISITS: 'ff_visits'
};

// --- DATA SERVICE INTERFACE ---
interface IDataService {
    uploadFile(file: File, onProgress?: (progress: number) => void): Promise<string>;
    getLogoUrl(): Promise<string>;
    updateLogoUrl(url: string): Promise<void>;
    getGlobalSettings(): Promise<GlobalSettings>;
    updateGlobalSettings(settings: GlobalSettings): Promise<void>;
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
    getBulletins(): Promise<Bulletin[]>;
    addBulletin(bulletin: Bulletin): Promise<void>;
    updateBulletin(bulletin: Bulletin): Promise<void>;
    deleteBulletin(id: string): Promise<void>;
    getBookings(): Promise<Booking[]>;
    addBooking(booking: Booking): Promise<void>;
    updateBookingStatus(id: string, status: BookingStatus): Promise<void>;
    updateBooking(booking: Booking): Promise<void>;
    deleteBooking(id: string): Promise<void>;
    getRoomDetails(): Promise<RoomDetail[]>;
    updateRoomDetails(details: RoomDetail): Promise<void>;
    deleteRoomDetail(id: string): Promise<void>;
    getEstanciasInfo(): Promise<string>;
    updateEstanciasInfo(text: string): Promise<void>;
    getTreeMembers(): Promise<TreeMember[]>;
    addTreeMember(member: TreeMember): Promise<void>;
    updateTreeMember(member: TreeMember): Promise<void>;
    deleteTreeMember(id: string): Promise<void>;
    getHierarchicalTree(direction?: 'DESCENDANTS' | 'ANCESTORS', focusId?: string): Promise<any>;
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
    getMediaByUrl(url: string): Promise<MediaItem | undefined>;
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
    deleteScore(id: string): Promise<void>;
    getPodcasts(): Promise<Podcast[]>;
    addPodcast(podcast: Podcast): Promise<void>;
    deletePodcast(id: string): Promise<void>;
    getFundacionBlocks(): Promise<FundacionBlock[]>;
    addFundacionBlock(block: FundacionBlock): Promise<void>;
    updateFundacionBlock(block: FundacionBlock): Promise<void>;
    deleteFundacionBlock(id: string): Promise<void>;
    getFundacionProjects(): Promise<FundacionProject[]>;
    addFundacionProject(project: FundacionProject): Promise<void>;
    updateFundacionProject(project: FundacionProject): Promise<void>;
    deleteFundacionProject(id: string): Promise<void>;
    getPartners(): Promise<Partner[]>;
    addPartner(partner: Partner): Promise<void>;
    deletePartner(id: string): Promise<void>;
    verifyUserEmail(id: string): Promise<void>;
    logVisit(visit: VisitLog): Promise<void>;
    getVisits(): Promise<VisitLog[]>;
    getVisitStats(): Promise<{ total: number, today: number }>;
}

// Helper for Hierarchical Tree with Virtual Root (Supports Multiple Disconnected Trees)
function buildHierarchy(members: TreeMember[], direction: 'DESCENDANTS' | 'ANCESTORS' = 'DESCENDANTS', focusId?: string) {
    if (members.length === 0) return null;
    
    // 1. Map all members by ID for easy access
    const membersById = new Map<string, TreeMember>();
    members.forEach(m => membersById.set(m.id, m));

    // --- ANCESTORS MODE (Parents to the right) ---
    if (direction === 'ANCESTORS' && focusId) {
        const root = membersById.get(focusId);
        if (!root) return null;

        const buildAncestors = (member: TreeMember): any => {
            const parents = [];
            if (member.fatherId && membersById.has(member.fatherId)) parents.push(membersById.get(member.fatherId)!);
            if (member.motherId && membersById.has(member.motherId)) parents.push(membersById.get(member.motherId)!);
            
            return {
                ...member,
                children: parents.length > 0 ? parents.map(buildAncestors) : undefined
            };
        };

        return {
            id: 'VIRTUAL_ROOT',
            name: 'Antepasados',
            children: [buildAncestors(root)]
        };
    }

    // --- DESCENDANTS MODE (Children to the right) ---
    // 2. Identify potential roots
    const allRoots: TreeMember[] = [];

    members.forEach(m => {
        const hasFather = m.fatherId && membersById.has(m.fatherId);
        const hasMother = m.motherId && membersById.has(m.motherId);

        if (!hasFather && !hasMother) {
            // This is a top-level node in the current graph
            if (m.spouseId && membersById.has(m.spouseId)) {
                const spouse = membersById.get(m.spouseId)!;
                // Check if spouse has parents. If spouse has parents, spouse is child, so 'm' is definitely a root or married-in root.
                const spouseHasParents = (spouse.fatherId && membersById.has(spouse.fatherId)) || (spouse.motherId && membersById.has(spouse.motherId));
                
                if (!spouseHasParents) {
                    // Tie-breaker: Use alphabetical ID order
                    if (m.id < spouse.id) {
                        allRoots.push(m);
                    }
                } else {
                    // Spouse has parents, so 'm' is the root of this sub-branch (married in)
                    // FIX: If spouse has parents, 'm' marries into the family at a lower level.
                    // 'm' should NOT be added to allRoots. It will be rendered as a sidecar spouse of the existing member.
                }
            } else {
                allRoots.push(m);
            }
        }
    });

    // 3. Recursive Build Function
    const buildNode = (member: TreeMember): any => {
      // Find all children where this member is father or mother
      const children = members.filter(m => m.fatherId === member.id || m.motherId === member.id);
      
      // Sort children by birthdate
      children.sort((a,b) => (a.birthDate || '9999').localeCompare(b.birthDate || '9999'));
      
      return { 
          ...member, 
          children: children.length > 0 ? children.map(buildNode) : undefined 
      };
    };

    // 4. Return Virtual Root connecting all actual roots
    return {
        id: 'VIRTUAL_ROOT',
        name: 'Bosque Familiar',
        children: allRoots.map(buildNode)
    };
}

// Helper to sanitize objects for Firestore (removes undefined)
const sanitize = (obj: any): any => {
    return JSON.parse(JSON.stringify(obj));
};

// --- LOCAL STORAGE IMPLEMENTATION ---
class LocalService implements IDataService {
  private logoUrl: string;
  private globalSettings: GlobalSettings;
  private users: User[];
  private bookings: Booking[];
  private roomDetails: RoomDetail[];
  private estanciasInfo: string;
  private treeMembers: TreeMember[];
  private announcements: Announcement[];
  private bulletins: Bulletin[];
  private folders: MediaFolder[];
  private media: MediaItem[];
  private velezContent: LosVelezContent;
  private posts: Post[];
  private leaderboard: QuizResult[];
  private podcasts: Podcast[];
  private fundacionBlocks: FundacionBlock[];
  private projects: FundacionProject[];
  private partners: Partner[];
  private historicalEvents: HistoricalEvent[];
  private messages: ContactMessage[];
  private visits: VisitLog[];

  constructor() {
    this.logoUrl = this.load(STORAGE_KEYS.LOGO, DEFAULT_LOGO);
    this.globalSettings = this.load(STORAGE_KEYS.GLOBAL_SETTINGS, { backgroundColor: '#fafaf9', uploadedBackgrounds: [], footerDisclaimer: DEFAULT_DISCLAIMER });
    this.users = this.load(STORAGE_KEYS.USERS, MOCK_USERS);
    this.bookings = this.load(STORAGE_KEYS.BOOKINGS, MOCK_BOOKINGS);
    this.roomDetails = this.load(STORAGE_KEYS.ROOM_DETAILS, MOCK_ROOM_DETAILS);
    this.estanciasInfo = this.load(STORAGE_KEYS.ESTANCIAS_INFO, 'Normas de la casa y detalles de convivencia.');
    this.treeMembers = this.load(STORAGE_KEYS.TREE, MOCK_TREE_MEMBERS);
    this.announcements = this.load(STORAGE_KEYS.ANNOUNCEMENTS, MOCK_ANNOUNCEMENTS);
    this.bulletins = this.load(STORAGE_KEYS.BULLETINS, MOCK_BULLETINS);
    this.folders = this.load(STORAGE_KEYS.FOLDERS, MOCK_FOLDERS);
    this.media = this.load(STORAGE_KEYS.MEDIA, MOCK_MEDIA);
    this.velezContent = this.load(STORAGE_KEYS.VELEZ, INITIAL_VELEZ_CONTENT);
    this.posts = this.load(STORAGE_KEYS.POSTS, MOCK_POSTS);
    this.leaderboard = this.load(STORAGE_KEYS.SCORES, MOCK_LEADERBOARD);
    this.podcasts = this.load(STORAGE_KEYS.PODCASTS, []);
    this.fundacionBlocks = this.load(STORAGE_KEYS.FUNDACION, MOCK_FUNDACION_BLOCKS);
    this.projects = this.load(STORAGE_KEYS.PROJECTS, MOCK_PROJECTS);
    this.partners = this.load(STORAGE_KEYS.PARTNERS, MOCK_PARTNERS);
    this.historicalEvents = MOCK_HISTORY;
    this.messages = this.load(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);
    this.visits = this.load(STORAGE_KEYS.VISITS, MOCK_VISITS);

    // Self-healing Admin
    const adminEmail = 'admin@flores.com';
    const adminPassword = 'admin';
    const adminIndex = this.users.findIndex(u => u.email.toLowerCase() === adminEmail);
    if (adminIndex === -1) {
        this.users.unshift({ id: '1', name: 'Admin Flores', email: adminEmail, role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200', newsletterSubscribed: true, password: adminPassword, emailVerified: true });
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

  async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<string> {
      // SAFEGUARD: LocalStorage has a 5MB limit. Converting large files to Base64 crashes the browser.
      if (file.size > 5 * 1024 * 1024) { // 5MB Limit
          throw new Error("El modo Demo (Local) solo permite archivos menores a 5MB. Conecte Firebase para subir archivos grandes (hasta 60GB).");
      }

      if(onProgress) onProgress(10);
      await this.delay(300);
      if(onProgress) onProgress(50); 

      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
              if(onProgress) onProgress(100);
              resolve(reader.result as string);
          };
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(file);
      });
  }

  async getLogoUrl() { await this.delay(); return this.logoUrl; }
  async updateLogoUrl(url: string) { await this.delay(); this.logoUrl = url; this.save(STORAGE_KEYS.LOGO, this.logoUrl); }
  
  async getGlobalSettings() { await this.delay(); return this.globalSettings; }
  async updateGlobalSettings(settings: GlobalSettings) { await this.delay(); this.globalSettings = settings; this.save(STORAGE_KEYS.GLOBAL_SETTINGS, this.globalSettings); }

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
  async verifyUserEmail(id: string) { await this.delay(); const u = this.users.find(x => x.id === id); if(u) { u.emailVerified = true; this.save(STORAGE_KEYS.USERS, this.users); } }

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

  async getBulletins() { await this.delay(); return [...this.bulletins].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()); }
  async addBulletin(bulletin: Bulletin) { await this.delay(); if(!bulletin.id) bulletin.id = this.generateId(); this.bulletins.unshift(bulletin); this.save(STORAGE_KEYS.BULLETINS, this.bulletins); }
  async updateBulletin(bulletin: Bulletin) { await this.delay(); const idx = this.bulletins.findIndex(b => b.id === bulletin.id); if(idx !== -1) { this.bulletins[idx] = bulletin; this.save(STORAGE_KEYS.BULLETINS, this.bulletins); } }
  async deleteBulletin(id: string) { await this.delay(); this.bulletins = this.bulletins.filter(b => b.id !== id); this.save(STORAGE_KEYS.BULLETINS, this.bulletins); }

  async getBookings() { await this.delay(); return [...this.bookings]; }
  async addBooking(booking: Booking) { await this.delay(); if(!booking.id) booking.id = this.generateId(); this.bookings.push(booking); this.save(STORAGE_KEYS.BOOKINGS, this.bookings); }
  async updateBookingStatus(id: string, status: BookingStatus) { await this.delay(); const b = this.bookings.find(x => x.id === id); if(b) { b.status = status; this.save(STORAGE_KEYS.BOOKINGS, this.bookings); } }
  async updateBooking(booking: Booking) { await this.delay(); const idx = this.bookings.findIndex(b => b.id === booking.id); if(idx !== -1) { this.bookings[idx] = booking; this.save(STORAGE_KEYS.BOOKINGS, this.bookings); } }
  async deleteBooking(id: string) { await this.delay(); this.bookings = this.bookings.filter(b => b.id !== id); this.save(STORAGE_KEYS.BOOKINGS, this.bookings); }

  async getRoomDetails() { await this.delay(); return [...this.roomDetails]; }
  async updateRoomDetails(details: RoomDetail) { await this.delay(); const idx = this.roomDetails.findIndex(r => r.id === details.id); if(idx !== -1) { this.roomDetails[idx] = details; } else { this.roomDetails.push(details); } this.save(STORAGE_KEYS.ROOM_DETAILS, this.roomDetails); }
  async deleteRoomDetail(id: string) { await this.delay(); this.roomDetails = this.roomDetails.filter(r => r.id !== id); this.save(STORAGE_KEYS.ROOM_DETAILS, this.roomDetails); }
  
  async getEstanciasInfo() { await this.delay(); return this.estanciasInfo; }
  async updateEstanciasInfo(text: string) { await this.delay(); this.estanciasInfo = text; this.save(STORAGE_KEYS.ESTANCIAS_INFO, this.estanciasInfo); }

  async getTreeMembers() { await this.delay(); return [...this.treeMembers]; }
  async addTreeMember(member: TreeMember) { await this.delay(); if(!member.id) member.id = this.generateId(); this.treeMembers.push(member); this.save(STORAGE_KEYS.TREE, this.treeMembers); }
  async updateTreeMember(member: TreeMember) { await this.delay(); const idx = this.treeMembers.findIndex(m => m.id === member.id); if(idx !== -1) { this.treeMembers[idx] = member; this.save(STORAGE_KEYS.TREE, this.treeMembers); } }
  async deleteTreeMember(id: string) { await this.delay(); this.treeMembers = this.treeMembers.filter(m => m.id !== id).map(m => ({ ...m, fatherId: m.fatherId === id ? undefined : m.fatherId, motherId: m.motherId === id ? undefined : m.motherId, spouseId: m.spouseId === id ? undefined : m.spouseId })); this.save(STORAGE_KEYS.TREE, this.treeMembers); }
  
  async getHierarchicalTree(direction: 'DESCENDANTS' | 'ANCESTORS' = 'DESCENDANTS', focusId?: string) {
    await this.delay();
    return buildHierarchy(this.treeMembers, direction, focusId);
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
  async getMediaByUrl(url: string) { await this.delay(); return this.media.find(m => m.url === url); }

  async getVelezContent() { await this.delay(); return {...this.velezContent}; }
  async updateVelezContent(content: LosVelezContent) { await this.delay(); this.velezContent = content; this.save(STORAGE_KEYS.VELEZ, this.velezContent); }

  async getPosts(role?: UserRole) { await this.delay(); return [...this.posts]; }
  async addPost(post: Post) { await this.delay(); if(!post.id) post.id = this.generateId(); this.posts.unshift(post); this.save(STORAGE_KEYS.POSTS, this.posts); }
  async updatePost(post: Post) { await this.delay(); const idx = this.posts.findIndex(p => p.id === post.id); if(idx !== -1) { this.posts[idx] = post; this.save(STORAGE_KEYS.POSTS, this.posts); } }
  async deletePost(id: string) { await this.delay(); this.posts = this.posts.filter(p => p.id !== id); this.save(STORAGE_KEYS.POSTS, this.posts); }
  async toggleLikePost(postId: string, userId: string) { await this.delay(); const post = this.posts.find(p => p.id === postId); if(post) { if(!post.likes) post.likes = []; if(post.likes.includes(userId)) { post.likes = post.likes.filter(id => id !== userId); } else { post.likes.push(userId); } this.save(STORAGE_KEYS.POSTS, this.posts); } }
  async addCommentToPost(postId: string, comment: Comment) { await this.delay(); const post = this.posts.find(p => p.id === postId); if(post) { if(!post.comments) post.comments = []; if(!comment.id) comment.id = this.generateId(); post.comments.push(comment); this.save(STORAGE_KEYS.POSTS, this.posts); } }

  async getLeaderboard() { 
      await this.delay();
      return [...this.leaderboard].sort((a,b) => b.score - a.score);
  }
  async addScore(result: QuizResult) { await this.delay(); if(!result.id) result.id = this.generateId(); this.leaderboard.push(result); this.save(STORAGE_KEYS.SCORES, this.leaderboard); }
  async deleteScore(id: string) { await this.delay(); this.leaderboard = this.leaderboard.filter(r => r.id !== id); this.save(STORAGE_KEYS.SCORES, this.leaderboard); }

  async getPodcasts() { await this.delay(); return this.podcasts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  async addPodcast(podcast: Podcast) { await this.delay(); if(!podcast.id) podcast.id = this.generateId(); this.podcasts.push(podcast); this.save(STORAGE_KEYS.PODCASTS, this.podcasts); }
  async deletePodcast(id: string) { await this.delay(); this.podcasts = this.podcasts.filter(p => p.id !== id); this.save(STORAGE_KEYS.PODCASTS, this.podcasts); }

  async getFundacionBlocks() { await this.delay(); return this.fundacionBlocks.sort((a,b) => a.order - b.order); }
  async addFundacionBlock(block: FundacionBlock) { await this.delay(); if(!block.id) block.id = this.generateId(); this.fundacionBlocks.push(block); this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); }
  async updateFundacionBlock(block: FundacionBlock) { await this.delay(); const idx = this.fundacionBlocks.findIndex(b => b.id === block.id); if(idx !== -1) { this.fundacionBlocks[idx] = block; this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); } }
  async deleteFundacionBlock(id: string) { await this.delay(); this.fundacionBlocks = this.fundacionBlocks.filter(b => b.id !== id); this.save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); }

  async getFundacionProjects() { await this.delay(); return this.projects; }
  async addFundacionProject(project: FundacionProject) { await this.delay(); if(!project.id) project.id = this.generateId(); this.projects.push(project); this.save(STORAGE_KEYS.PROJECTS, this.projects); }
  async updateFundacionProject(project: FundacionProject) { await this.delay(); const idx = this.projects.findIndex(p => p.id === project.id); if(idx !== -1) { this.projects[idx] = project; this.save(STORAGE_KEYS.PROJECTS, this.projects); } }
  async deleteFundacionProject(id: string) { await this.delay(); this.projects = this.projects.filter(p => p.id !== id); this.save(STORAGE_KEYS.PROJECTS, this.projects); }

  async getPartners() { await this.delay(); return this.partners; }
  async addPartner(partner: Partner) { await this.delay(); if(!partner.id) partner.id = this.generateId(); this.partners.push(partner); this.save(STORAGE_KEYS.PARTNERS, this.partners); }
  async deletePartner(id: string) { await this.delay(); this.partners = this.partners.filter(p => p.id !== id); this.save(STORAGE_KEYS.PARTNERS, this.partners); }

  async logVisit(visit: VisitLog) { await this.delay(); if(!visit.id) visit.id = this.generateId(); this.visits.push(visit); this.save(STORAGE_KEYS.VISITS, this.visits); }
  async getVisits() { await this.delay(); return [...this.visits]; }
  
  async getVisitStats() {
      await this.delay();
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      const todayCount = this.visits.filter(v => v.timestamp.startsWith(todayStr)).length;
      return { total: this.visits.length, today: todayCount };
  }
}

// --- FIRESTORE IMPLEMENTATION ---
class FirestoreDataService implements IDataService {
  
  private async getCollection<T>(collectionName: string): Promise<T[]> {
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      return querySnapshot.docs.map(d => ({ ...d.data(), id: d.id } as T));
    } catch (e) {
      console.warn(`Firestore getCollection("${collectionName}") failed:`, e);
      return [];
    }
  }

  private async getDocument<T>(collectionName: string, docId: string, defaultValue: T): Promise<T> {
    try {
      const docRef = doc(db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { ...defaultValue, id: docSnap.id, ...docSnap.data() } as T;
      }
    } catch (e) {
      console.warn(`Firestore getDocument("${collectionName}/${docId}") failed:`, e);
    }
    return defaultValue;
  }

  async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<string> {
      const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB cap to keep Storage/egress costs controlled
      if (file.size > MAX_UPLOAD_BYTES) {
          throw new Error("El archivo supera el límite máximo de 15 MB para controlar los costes de almacenamiento.");
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `uploads/${Date.now()}_${safeName}`);
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      return new Promise((resolve, reject) => {
          uploadTask.on('state_changed',
              (snapshot) => {
                  const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                  if (onProgress) onProgress(progress);
              },
              (error) => {
                  console.error("Upload failed:", error);
                  reject(error);
              },
              async () => {
                  try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                  } catch (err) {
                    reject(err);
                  }
              }
          );
      });
  }

  async getLogoUrl() { 
      const settings = await this.getDocument<{url: string}>('settings', 'logo', { url: DEFAULT_LOGO });
      return settings.url || DEFAULT_LOGO;
  }
  
  async updateLogoUrl(url: string) { 
      await setDoc(doc(db, 'settings', 'logo'), sanitize({ url }), { merge: true });
  }

  async getGlobalSettings() { 
      return await this.getDocument<GlobalSettings>('settings', 'global', { backgroundColor: '#fafaf9', uploadedBackgrounds: [], footerDisclaimer: DEFAULT_DISCLAIMER });
  }
  
  async updateGlobalSettings(settings: GlobalSettings) { 
      const payload = {
        ...sanitize(settings),
        backgroundImage: settings.backgroundImage ?? '',
      };
      await setDoc(doc(db, 'settings', 'global'), payload, { merge: true });
  }
  
  async login(_email: string, _password?: string) {
      return undefined; // Handled by authService
  }

  async getUsers() { return await this.getCollection<User>('users'); }
  async addUser(user: User) { await setDoc(doc(db, 'users', user.id), sanitize(user)); }
  async deleteUser(id: string) { await deleteDoc(doc(db, 'users', id)); }
  async updateUser(user: Partial<User> & { id: string }) { await setDoc(doc(db, 'users', user.id), sanitize(user), { merge: true }); }
  async updateUserStatus(id: string, status: UserStatus) { await setDoc(doc(db, 'users', id), { status }, { merge: true }); }
  async updateUserRole(id: string, role: UserRole) { await setDoc(doc(db, 'users', id), { role }, { merge: true }); }
  async updateUserAvatar(id: string, avatar: string) { await setDoc(doc(db, 'users', id), { avatar }, { merge: true }); }
  
  async toggleNewsletterSubscription(id: string) { 
      const userRef = doc(db, 'users', id);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
          const userData = userSnap.data() as User;
          await updateDoc(userRef, { newsletterSubscribed: !userData.newsletterSubscribed });
      }
  }
  async verifyUserEmail(id: string) { await setDoc(doc(db, 'users', id), { emailVerified: true }, { merge: true }); }

  async sendContactEmail(fromUserId: string, subject: string, message: string) {
      const user = await this.getDocument<User>('users', fromUserId, { id: fromUserId, name: 'Usuario', email: '' } as User);
      await addDoc(collection(db, 'messages'), sanitize({
          fromUserId: user.id || fromUserId,
          fromUserName: user.name || 'Usuario',
          fromUserEmail: user.email || '',
          subject,
          message,
          date: new Date().toISOString(),
          read: false
      }));
      return true;
  }

  async getAdminMessages() { return await this.getCollection<ContactMessage>('messages'); }
  async deleteAdminMessage(id: string) { await deleteDoc(doc(db, 'messages', id)); }
  async sendAdminNotification(subject: string, message: string) { console.log(`[FIRESTORE ADMIN NOTIF] ${subject}: ${message}`); }

  generateNewsletterPreview() { return "Previsualización no disponible en modo Firestore sin Cloud Functions."; }
  async sendMonthlyNewsletter(_customContent?: string) { return { success: true, count: 0 }; }

  async getAnnouncements() { return await this.getCollection<Announcement>('announcements'); }
  async addAnnouncement(ann: Announcement) { await setDoc(doc(db, 'announcements', ann.id), sanitize(ann)); }
  async updateAnnouncement(id: string, message: string, title: string) { await updateDoc(doc(db, 'announcements', id), sanitize({ message, title })); }
  async deleteAnnouncement(id: string) { await deleteDoc(doc(db, 'announcements', id)); }

  async getBulletins() { 
      const items = await this.getCollection<Bulletin>('bulletins');
      return items.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  
  async addBulletin(bulletin: Bulletin) { 
      await setDoc(doc(db, 'bulletins', bulletin.id), sanitize(bulletin)); 
  }
  
  async updateBulletin(bulletin: Bulletin) { 
      await updateDoc(doc(db, 'bulletins', bulletin.id), sanitize(bulletin)); 
  }
  
  async deleteBulletin(id: string) { await deleteDoc(doc(db, 'bulletins', id)); }

  async getBookings() { return await this.getCollection<Booking>('bookings'); }
  async addBooking(booking: Booking) { await setDoc(doc(db, 'bookings', booking.id), sanitize(booking)); }
  async updateBookingStatus(id: string, status: BookingStatus) { await updateDoc(doc(db, 'bookings', id), { status }); }
  async updateBooking(booking: Booking) { await setDoc(doc(db, 'bookings', booking.id), sanitize(booking)); }
  async deleteBooking(id: string) { await deleteDoc(doc(db, 'bookings', id)); }

  async getRoomDetails() { return await this.getCollection<RoomDetail>('room_details'); }
  async updateRoomDetails(details: RoomDetail) { await setDoc(doc(db, 'room_details', details.id), sanitize(details)); }
  async deleteRoomDetail(id: string) { await deleteDoc(doc(db, 'room_details', id)); }

  async getEstanciasInfo() { 
      const docData = await this.getDocument<{text: string}>('settings', 'estancias_info', { text: '' });
      return docData.text || '';
  }
  async updateEstanciasInfo(text: string) { 
      await setDoc(doc(db, 'settings', 'estancias_info'), { text }, { merge: true });
  }

  async getTreeMembers() { return await this.getCollection<TreeMember>('tree_members'); }
  async addTreeMember(member: TreeMember) { await setDoc(doc(db, 'tree_members', member.id), sanitize(member)); }
  // Full document replace so unsetting optional relation fields (fatherId/motherId/spouseId) removes them in Firestore
  async updateTreeMember(member: TreeMember) { await setDoc(doc(db, 'tree_members', member.id), sanitize(member)); }
  async deleteTreeMember(id: string) { await deleteDoc(doc(db, 'tree_members', id)); }
  
  async getHierarchicalTree(direction: 'DESCENDANTS' | 'ANCESTORS' = 'DESCENDANTS', focusId?: string) {
      const members = await this.getTreeMembers();
      return buildHierarchy(members, direction, focusId);
  }

  async getHistoricalEvents() { return MOCK_HISTORY; }

  async getFolders() { return await this.getCollection<MediaFolder>('folders'); }
  async addFolder(folder: MediaFolder) { await setDoc(doc(db, 'folders', folder.id), sanitize(folder)); }
  async updateFolder(folder: MediaFolder) { await setDoc(doc(db, 'folders', folder.id), sanitize(folder)); }
  async deleteFolder(id: string) { 
      const folderMedia = await this.getMedia(id);
      await Promise.all(folderMedia.map(m => deleteDoc(doc(db, 'media', m.id))));
      await deleteDoc(doc(db, 'folders', id)); 
  }

  async getMedia(folderId?: string) { 
      if (folderId) {
          try {
            const q = query(collection(db, 'media'), where('folderId', '==', folderId));
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(d => ({ ...d.data(), id: d.id } as MediaItem));
          } catch (e) {
            console.warn('Firestore getMedia failed:', e);
            return [];
          }
      }
      return await this.getCollection<MediaItem>('media');
  }
  async getAllMedia() { return await this.getCollection<MediaItem>('media'); }
  async addMedia(item: MediaItem) { await setDoc(doc(db, 'media', item.id), sanitize(item)); }
  async updateMedia(item: MediaItem) { await setDoc(doc(db, 'media', item.id), sanitize(item)); }
  async deleteMedia(id: string) { await deleteDoc(doc(db, 'media', id)); }
  async getMediaByUrl(url: string) {
      try {
        const q = query(collection(db, 'media'), where('url', '==', url), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as MediaItem;
        }
      } catch (e) {
        console.warn('Firestore getMediaByUrl failed:', e);
      }
      return undefined;
  }

  async getVelezContent() { return await this.getDocument<LosVelezContent>('settings', 'velez', INITIAL_VELEZ_CONTENT); }
  async updateVelezContent(content: LosVelezContent) { await setDoc(doc(db, 'settings', 'velez'), sanitize(content)); }

  async getPosts(_role?: UserRole) { return await this.getCollection<Post>('posts'); }
  async addPost(post: Post) { await setDoc(doc(db, 'posts', post.id), sanitize(post)); }
  async updatePost(post: Post) { await setDoc(doc(db, 'posts', post.id), sanitize(post)); }
  async deletePost(id: string) { await deleteDoc(doc(db, 'posts', id)); }
  async toggleLikePost(postId: string, userId: string) {
      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
          const post = postSnap.data() as Post;
          let likes = post.likes || [];
          if (likes.includes(userId)) likes = likes.filter(id => id !== userId);
          else likes.push(userId);
          await updateDoc(postRef, { likes });
      }
  }
  async addCommentToPost(postId: string, comment: Comment) {
      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
          const post = postSnap.data() as Post;
          const comments = post.comments || [];
          comments.push(sanitize(comment));
          await updateDoc(postRef, { comments });
      }
  }

  async getLeaderboard() { 
      const results = await this.getCollection<QuizResult>('scores');
      return results.sort((a,b) => b.score - a.score);
  }
  async addScore(result: QuizResult) { await addDoc(collection(db, 'scores'), sanitize(result)); }
  async deleteScore(id: string) { await deleteDoc(doc(db, 'scores', id)); }

  async getPodcasts() { 
      const pods = await this.getCollection<Podcast>('podcasts');
      return pods.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  async addPodcast(podcast: Podcast) { await setDoc(doc(db, 'podcasts', podcast.id), sanitize(podcast)); }
  async deletePodcast(id: string) { await deleteDoc(doc(db, 'podcasts', id)); }

  async getFundacionBlocks() { 
      const blocks = await this.getCollection<FundacionBlock>('fundacion');
      return blocks.sort((a,b) => a.order - b.order);
  }
  async addFundacionBlock(block: FundacionBlock) { await setDoc(doc(db, 'fundacion', block.id), sanitize(block)); }
  async updateFundacionBlock(block: FundacionBlock) { await setDoc(doc(db, 'fundacion', block.id), sanitize(block)); }
  async deleteFundacionBlock(id: string) { await deleteDoc(doc(db, 'fundacion', id)); }

  async getFundacionProjects() { return await this.getCollection<FundacionProject>('projects'); }
  async addFundacionProject(project: FundacionProject) { await setDoc(doc(db, 'projects', project.id), sanitize(project)); }
  async updateFundacionProject(project: FundacionProject) { await setDoc(doc(db, 'projects', project.id), sanitize(project)); }
  async deleteFundacionProject(id: string) { await deleteDoc(doc(db, 'projects', id)); }

  async getPartners() { return await this.getCollection<Partner>('partners'); }
  async addPartner(partner: Partner) { await setDoc(doc(db, 'partners', partner.id), sanitize(partner)); }
  async deletePartner(id: string) { await deleteDoc(doc(db, 'partners', id)); }

  async logVisit(visit: VisitLog) { await addDoc(collection(db, 'visits'), sanitize(visit)); }
  async getVisits() { return await this.getCollection<VisitLog>('visits'); }
  
  async getVisitStats() {
      try {
        const coll = collection(db, 'visits');
        const snapshot = await getCountFromServer(coll);
        
        const today = new Date();
        today.setHours(0,0,0,0);
        const qToday = query(coll, where('timestamp', '>=', today.toISOString()));
        const snapshotToday = await getCountFromServer(qToday);
        
        return { 
            total: snapshot.data().count, 
            today: snapshotToday.data().count 
        };
      } catch (e) {
        console.warn('Firestore getVisitStats failed:', e);
        return { total: 0, today: 0 };
      }
  }
}

export const mockService = ENABLE_FIRESTORE ? new FirestoreDataService() : new LocalService();
