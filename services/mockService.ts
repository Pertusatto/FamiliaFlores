import { User, UserRole, UserStatus, Booking, RoomType, BookingStatus, TreeMember, Announcement, MediaItem, MediaFolder, MediaType, LosVelezContent, Post, QuizResult, Podcast, FundacionBlock, FolderCategory, HistoricalEvent, EventType, Comment, ContactMessage, RoomDetail } from '../types';

// --- INITIAL CONSTANTS (Fallback Data) ---
const DEFAULT_LOGO = "https://img.freepik.com/premium-vector/pink-tower-building-watercolor-sketch_1165330-176.jpg?w=360";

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
    { id: RoomType.PLAZA, description: 'Habitación principal con vistas a la plaza del pueblo. Cama de matrimonio y baño privado.' },
    { id: RoomType.IGLESIA, description: 'Habitación doble tranquila, orientada hacia la iglesia antigua. Ideal para niños.' },
    { id: RoomType.CASTILLO, description: 'Suite superior en la torre, con vistas panorámicas al Castillo de los Fajardo.' }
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

const load = <T>(key: string, defaultData: T): T => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : defaultData;
};

const save = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Helper for simulating async latency
const delay = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms));

class MockService {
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
    this.logoUrl = load(STORAGE_KEYS.LOGO, DEFAULT_LOGO);
    this.users = load(STORAGE_KEYS.USERS, MOCK_USERS);
    this.bookings = load(STORAGE_KEYS.BOOKINGS, MOCK_BOOKINGS);
    this.roomDetails = load(STORAGE_KEYS.ROOM_DETAILS, MOCK_ROOM_DETAILS);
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
    this.messages = load(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);

    // --- ENFORCE ADMIN EXISTENCE & CREDENTIALS (SELF-HEALING) ---
    const adminEmail = 'admin@flores.com';
    const adminPassword = 'admin';
    const adminIndex = this.users.findIndex(u => u.email.toLowerCase() === adminEmail);
    
    if (adminIndex === -1) {
        const newAdmin: User = { id: '1', name: 'Admin Flores', email: adminEmail, role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200', newsletterSubscribed: true, password: adminPassword };
        this.users.unshift(newAdmin);
    } else {
        this.users[adminIndex] = { ...this.users[adminIndex], password: adminPassword, role: UserRole.ADMIN, status: UserStatus.ACTIVE };
    }
    save(STORAGE_KEYS.USERS, this.users);
  }
  
  private generateId(): string {
      return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  async uploadFile(file: File): Promise<string> {
      await delay(500); // Simulate upload latency
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(file);
      });
  }

  // --- APP SETTINGS ---
  async getLogoUrl(): Promise<string> { await delay(); return this.logoUrl; }
  async updateLogoUrl(url: string): Promise<void> { 
    await delay();
    this.logoUrl = url;
    save(STORAGE_KEYS.LOGO, this.logoUrl);
  }

  // --- AUTH & USER ---
  async login(email: string, password?: string): Promise<User | undefined> {
      await delay(300); // Simulate network
      const normalizedEmail = email.toLowerCase().trim();
      const user = this.users.find(u => u.email.toLowerCase() === normalizedEmail);
      if (user && password && user.password === password) {
          return user;
      }
      return undefined; 
  }

  async getUsers(): Promise<User[]> { await delay(); return [...this.users]; }
  
  async addUser(user: User): Promise<void> { 
    await delay();
    if(!user.id) user.id = this.generateId();
    this.users.push(user); 
    save(STORAGE_KEYS.USERS, this.users);
  }

  async deleteUser(id: string): Promise<void> { 
    await delay();
    this.users = this.users.filter(u => u.id !== id);
    save(STORAGE_KEYS.USERS, this.users);
  }
  async updateUserStatus(id: string, status: UserStatus): Promise<void> {
    await delay();
    const user = this.users.find(u => u.id === id);
    if (user) {
        user.status = status;
        save(STORAGE_KEYS.USERS, this.users);
    }
  }
  async updateUserRole(id: string, role: UserRole): Promise<void> {
      await delay();
      const user = this.users.find(u => u.id === id);
      if (user) {
          user.role = role;
          save(STORAGE_KEYS.USERS, this.users);
      }
  }
  async updateUserAvatar(id: string, avatar: string): Promise<void> {
      await delay();
      const user = this.users.find(u => u.id === id);
      if (user) {
          user.avatar = avatar;
          save(STORAGE_KEYS.USERS, this.users);
      }
  }
  async toggleNewsletterSubscription(id: string): Promise<void> {
      await delay();
      const user = this.users.find(u => u.id === id);
      if (user) {
          user.newsletterSubscribed = !user.newsletterSubscribed;
          save(STORAGE_KEYS.USERS, this.users);
      }
  }

  async sendContactEmail(fromUserId: string, subject: string, message: string): Promise<boolean> {
      await delay(800);
      const user = this.users.find(u => u.id === fromUserId);
      if (user) {
          const newMsg: ContactMessage = {
              id: this.generateId(),
              fromUserId: user.id,
              fromUserName: user.name,
              fromUserEmail: user.email,
              subject: subject,
              message: message,
              date: new Date().toISOString(),
              read: false
          };
          this.messages.unshift(newMsg);
          save(STORAGE_KEYS.MESSAGES, this.messages);
      }
      return true;
  }

  async getAdminMessages(): Promise<ContactMessage[]> {
      await delay();
      return [...this.messages];
  }

  async deleteAdminMessage(id: string): Promise<void> {
      await delay();
      this.messages = this.messages.filter(m => m.id !== id);
      save(STORAGE_KEYS.MESSAGES, this.messages);
  }

  async sendAdminNotification(subject: string, message: string): Promise<void> {
      await delay(500);
      const admins = this.users.filter(u => u.role === UserRole.ADMIN);
      console.log(`[ADMIN NOTIFICATION] To ${admins.length} admins | Subject: ${subject} | Body: ${message}`);
  }

  generateNewsletterPreview(): string {
      // Keep sync as it uses internal state
      const recentPosts = this.posts.slice(0, 3);
      const recentMedia = this.media.slice(0, 3);
      const recentTree = this.treeMembers.slice(-3);

      let content = "ESTE MES EN LA FAMILIA FLORES:\n\n";
      content += "📖 MEMORIAS RECIENTES:\n";
      recentPosts.length > 0 ? recentPosts.forEach(p => content += `- "${p.title}" por ${p.authorName}\n`) : content += "(Sin nuevas memorias)\n";
      
      content += "\n🌳 ACTUALIZACIONES DEL ÁRBOL:\n";
      recentTree.length > 0 ? recentTree.forEach(m => content += `- Se añadió/editó a: ${m.name}\n`) : content += "(Sin cambios en el árbol)\n";

      content += "\n📸 NUEVO EN EL ÁLBUM:\n";
      recentMedia.length > 0 ? recentMedia.forEach(m => content += `- ${m.title} (${m.type})\n`) : content += "(Sin fotos nuevas)\n";

      content += "\n---\nEste es un boletín automático. Visita el portal para ver más.";
      return content;
  }

  async sendMonthlyNewsletter(customContent?: string): Promise<{success: boolean, count: number}> {
      await delay(1500);
      const subscribedUsers = this.users.filter(u => u.newsletterSubscribed && u.status === UserStatus.ACTIVE);
      const body = customContent || this.generateNewsletterPreview();
      console.log(`[NEWSLETTER] Sending to ${subscribedUsers.length} users.\nContent:\n${body}`);
      return { success: true, count: subscribedUsers.length };
  }

  // --- ANNOUNCEMENTS ---
  async getAnnouncements(): Promise<Announcement[]> { await delay(); return [...this.announcements]; }
  async addAnnouncement(ann: Announcement): Promise<void> { 
    await delay();
    if(!ann.id) ann.id = this.generateId();
    this.announcements.unshift(ann); 
    save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
  }
  async updateAnnouncement(id: string, message: string, title: string): Promise<void> {
     await delay();
     const a = this.announcements.find(x => x.id === id);
     if (a) { 
       a.message = message; 
       a.title = title;
       save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
     }
  }
  async deleteAnnouncement(id: string): Promise<void> { 
    await delay();
    this.announcements = this.announcements.filter(a => a.id !== id);
    save(STORAGE_KEYS.ANNOUNCEMENTS, this.announcements);
  }

  // --- BOOKINGS ---
  async getBookings(): Promise<Booking[]> { await delay(); return [...this.bookings]; }
  async addBooking(booking: Booking): Promise<void> { 
    await delay();
    if(!booking.id) booking.id = this.generateId();
    this.bookings.push(booking);
    save(STORAGE_KEYS.BOOKINGS, this.bookings); 
  }
  async updateBookingStatus(id: string, status: BookingStatus): Promise<void> {
    await delay();
    const b = this.bookings.find(x => x.id === id);
    if (b) {
      b.status = status;
      save(STORAGE_KEYS.BOOKINGS, this.bookings);
    }
  }
  async updateBooking(booking: Booking): Promise<void> {
      await delay();
      const idx = this.bookings.findIndex(b => b.id === booking.id);
      if(idx !== -1) {
          this.bookings[idx] = booking;
          save(STORAGE_KEYS.BOOKINGS, this.bookings);
      }
  }
  async deleteBooking(id: string): Promise<void> {
      await delay();
      this.bookings = this.bookings.filter(b => b.id !== id);
      save(STORAGE_KEYS.BOOKINGS, this.bookings);
  }

  // --- ROOM DETAILS ---
  async getRoomDetails(): Promise<RoomDetail[]> { await delay(); return [...this.roomDetails]; }
  async updateRoomDetails(details: RoomDetail): Promise<void> {
      await delay();
      const idx = this.roomDetails.findIndex(r => r.id === details.id);
      if (idx !== -1) {
          this.roomDetails[idx] = details;
      } else {
          this.roomDetails.push(details);
      }
      save(STORAGE_KEYS.ROOM_DETAILS, this.roomDetails);
  }
  
  // --- GENEALOGY ---
  async getTreeMembers(): Promise<TreeMember[]> { await delay(); return [...this.treeMembers]; }
  async addTreeMember(member: TreeMember): Promise<void> { 
    await delay();
    if(!member.id) member.id = this.generateId();
    this.treeMembers.push(member);
    save(STORAGE_KEYS.TREE, this.treeMembers); 
  }
  async updateTreeMember(member: TreeMember): Promise<void> {
    await delay();
    const idx = this.treeMembers.findIndex(m => m.id === member.id);
    if (idx !== -1) {
      this.treeMembers[idx] = member;
      save(STORAGE_KEYS.TREE, this.treeMembers);
    }
  }
  async deleteTreeMember(id: string): Promise<void> {
      await delay();
      this.treeMembers = this.treeMembers.filter(m => m.id !== id).map(m => ({
          ...m,
          fatherId: m.fatherId === id ? undefined : m.fatherId,
          motherId: m.motherId === id ? undefined : m.motherId,
          spouseId: m.spouseId === id ? undefined : m.spouseId
      }));
      save(STORAGE_KEYS.TREE, this.treeMembers);
  }
  
  async getHierarchicalTree(): Promise<any> {
    await delay();
    const root = this.treeMembers.find(m => !m.fatherId && !m.motherId && m.birthDate?.startsWith('1930'));
    const effectiveRoot = root || this.treeMembers.sort((a,b) => (a.birthDate || '9999').localeCompare(b.birthDate || '9999'))[0];
    if (!effectiveRoot) return null;
    const buildNode = (member: TreeMember): any => {
      const children = this.treeMembers.filter(m => m.fatherId === member.id || m.motherId === member.id);
      return { ...member, children: children.length > 0 ? children.map(buildNode) : undefined };
    };
    return buildNode(effectiveRoot);
  }
  
  async getHistoricalEvents(): Promise<HistoricalEvent[]> { await delay(); return [...this.historicalEvents]; }

  // --- ALBUM ---
  async getFolders(): Promise<MediaFolder[]> { await delay(); return [...this.folders]; }
  async addFolder(folder: MediaFolder): Promise<void> { 
    await delay();
    if(!folder.id) folder.id = this.generateId();
    this.folders.push(folder); 
    save(STORAGE_KEYS.FOLDERS, this.folders);
  }
  async updateFolder(folder: MediaFolder): Promise<void> {
      await delay();
      const idx = this.folders.findIndex(f => f.id === folder.id);
      if(idx !== -1) {
          this.folders[idx] = folder;
          save(STORAGE_KEYS.FOLDERS, this.folders);
      }
  }
  async deleteFolder(id: string): Promise<void> {
    await delay();
    this.media = this.media.filter(m => m.folderId !== id);
    this.folders = this.folders.filter(f => f.id !== id);
    save(STORAGE_KEYS.MEDIA, this.media);
    save(STORAGE_KEYS.FOLDERS, this.folders);
  }

  async getMedia(folderId?: string): Promise<MediaItem[]> { 
    await delay();
    if(folderId) return this.media.filter(m => m.folderId === folderId);
    return this.media.filter(m => !m.folderId); 
  }
  
  async getAllMedia(): Promise<MediaItem[]> { await delay(); return [...this.media]; }
  
  async addMedia(item: MediaItem): Promise<void> { 
    await delay();
    if(!item.id) item.id = this.generateId();
    this.media.push(item);
    save(STORAGE_KEYS.MEDIA, this.media); 
  }
  async updateMedia(item: MediaItem): Promise<void> {
      await delay();
      const idx = this.media.findIndex(m => m.id === item.id);
      if(idx !== -1) {
        this.media[idx] = item;
        save(STORAGE_KEYS.MEDIA, this.media);
      }
  }
  async deleteMedia(id: string): Promise<void> { 
    await delay();
    this.media = this.media.filter(m => m.id !== id); 
    save(STORAGE_KEYS.MEDIA, this.media);
  }

  // --- LOS VELEZ ---
  async getVelezContent(): Promise<LosVelezContent> { await delay(); return {...this.velezContent}; }
  async updateVelezContent(content: LosVelezContent): Promise<void> { 
    await delay();
    this.velezContent = content;
    save(STORAGE_KEYS.VELEZ, this.velezContent); 
  }

  // --- POSTS ---
  async getPosts(role?: UserRole): Promise<Post[]> { await delay(); return [...this.posts]; }
  async addPost(post: Post): Promise<void> { 
    await delay();
    if(!post.id) post.id = this.generateId();
    this.posts.unshift(post);
    save(STORAGE_KEYS.POSTS, this.posts); 
  }
  async updatePost(post: Post): Promise<void> {
    await delay();
    const idx = this.posts.findIndex(p => p.id === post.id);
    if(idx !== -1) {
      this.posts[idx] = post;
      save(STORAGE_KEYS.POSTS, this.posts);
    }
  }
  async deletePost(id: string): Promise<void> {
    await delay();
    this.posts = this.posts.filter(p => p.id !== id);
    save(STORAGE_KEYS.POSTS, this.posts);
  }
  async toggleLikePost(postId: string, userId: string): Promise<void> {
      await delay();
      const post = this.posts.find(p => p.id === postId);
      if(post) {
          if(!post.likes) post.likes = [];
          if(post.likes.includes(userId)) {
              post.likes = post.likes.filter(id => id !== userId);
          } else {
              post.likes.push(userId);
          }
          save(STORAGE_KEYS.POSTS, this.posts);
      }
  }
  async addCommentToPost(postId: string, comment: Comment): Promise<void> {
      await delay();
      const post = this.posts.find(p => p.id === postId);
      if(post) {
          if(!post.comments) post.comments = [];
          if(!comment.id) comment.id = this.generateId();
          post.comments.push(comment);
          save(STORAGE_KEYS.POSTS, this.posts);
      }
  }

  // --- GAMES ---
  async getLeaderboard(): Promise<QuizResult[]> { await delay(); return this.leaderboard.sort((a,b) => b.score - a.score); }
  async addScore(result: QuizResult): Promise<void> { 
    await delay();
    this.leaderboard.push(result);
    save(STORAGE_KEYS.SCORES, this.leaderboard); 
  }

  // --- PODCASTS ---
  async getPodcasts(): Promise<Podcast[]> { await delay(); return this.podcasts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  async addPodcast(podcast: Podcast): Promise<void> { 
    await delay();
    if(!podcast.id) podcast.id = this.generateId();
    this.podcasts.push(podcast);
    save(STORAGE_KEYS.PODCASTS, this.podcasts); 
  }

  // --- FUNDACION ---
  async getFundacionBlocks(): Promise<FundacionBlock[]> { await delay(); return this.fundacionBlocks.sort((a,b) => a.order - b.order); }
  async addFundacionBlock(block: FundacionBlock): Promise<void> { 
    await delay();
    if(!block.id) block.id = this.generateId();
    this.fundacionBlocks.push(block);
    save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); 
  }
  async updateFundacionBlock(block: FundacionBlock): Promise<void> {
      await delay();
      const idx = this.fundacionBlocks.findIndex(b => b.id === block.id);
      if(idx !== -1) {
        this.fundacionBlocks[idx] = block;
        save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks);
      }
  }
  async deleteFundacionBlock(id: string): Promise<void> { 
    await delay();
    this.fundacionBlocks = this.fundacionBlocks.filter(b => b.id !== id);
    save(STORAGE_KEYS.FUNDACION, this.fundacionBlocks); 
  }
}

export const mockService = new MockService();