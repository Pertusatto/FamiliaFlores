import { User, UserRole, UserStatus, Booking, RoomType, BookingStatus, TreeMember, Announcement, MediaItem, MediaFolder, MediaType, LosVelezContent, Post, QuizResult, Podcast } from '../types';

// --- INITIAL DATA ---

const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin Flores', email: 'admin@flores.com', role: UserRole.ADMIN, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/200' },
  { id: '2', name: 'Carlos Flores', email: 'carlos@flores.com', role: UserRole.FAMILIA, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/201' },
  { id: '3', name: 'Elena Visitante', email: 'elena@guest.com', role: UserRole.VISITANTE, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/202' },
  { id: '4', name: 'Mario Mantenimiento', email: 'mario@work.com', role: UserRole.COLABORADOR, status: UserStatus.ACTIVE, avatar: 'https://picsum.photos/203' },
];

const MOCK_ANNOUNCEMENTS: Announcement[] = [
  { id: '1', title: 'Reunión Anual 2024', message: 'La reunión será en agosto en la finca principal.', date: '2023-12-01', type: 'GENERAL' },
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

// Flat structure for easier editing (mimics NoSQL)
const MOCK_TREE_MEMBERS: TreeMember[] = [
  { id: 't1', name: "Abuelo Antonio", birthDate: "1930-01-01", birthPlace: "Vélez-Blanco", deathDate: "2015-04-12", deathPlace: "Almería", description: "El patriarca.", photoUrl: "https://picsum.photos/id/1005/200/200" },
  { id: 't2', name: "Abuela Carmen", birthDate: "1932-05-12", birthPlace: "Lorca", spouseId: 't1', photoUrl: "https://picsum.photos/id/338/200/200" },
  { id: 't3', name: "Papá Jose", birthDate: "1958-03-20", birthPlace: "Vélez-Blanco", fatherId: 't1', motherId: 't2', spouseId: 't4' },
  { id: 't4', name: "Mamá Maria", birthDate: "1960-07-11", birthPlace: "Granada", spouseId: 't3' },
  { id: 't5', name: "Yo (Admin)", birthDate: "1985-11-02", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' },
  { id: 't6', name: "Carlos", birthDate: "1988-01-15", birthPlace: "Madrid", fatherId: 't3', motherId: 't4' }
];

const MOCK_FOLDERS: MediaFolder[] = [
  { id: 'f1', name: 'Verano 1998' },
  { id: 'f2', name: 'Documentos Históricos' }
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
  description: "Vélez-Blanco es un municipio español de la provincia de Almería, Andalucía. Situado en la comarca de los Vélez, es famoso por su impresionante Castillo de los Fajardo.",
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
    content: 'Recuerdo cuando el abuelo nos enseñaba a podar los almendros en verano. Qué calor hacía, pero qué bien lo pasábamos luego en la piscina.',
    tags: ['verano', 'abuelo', 'almendros'],
    date: new Date().toISOString(),
    mediaType: MediaType.PHOTO,
    isPublic: true
  }
];

const MOCK_LEADERBOARD: QuizResult[] = [
    { userId: '2', userName: 'Carlos Flores', score: 8, date: new Date().toISOString() },
    { userId: '1', userName: 'Admin Flores', score: 10, date: new Date().toISOString() }
];

// --- SERVICE ---

class MockService {
  private users = MOCK_USERS;
  private bookings = MOCK_BOOKINGS;
  private treeMembers = MOCK_TREE_MEMBERS;
  private announcements = MOCK_ANNOUNCEMENTS;
  private folders = MOCK_FOLDERS;
  private media = MOCK_MEDIA;
  private velezContent = INITIAL_VELEZ_CONTENT;
  private posts = MOCK_POSTS;
  private leaderboard = MOCK_LEADERBOARD;
  private podcasts: Podcast[] = [];

  // Auth & User Management
  login(email: string): User | undefined { return this.users.find(u => u.email === email); }
  getUsers() { return this.users; }
  addUser(user: User) { this.users.push(user); }
  deleteUser(id: string) { this.users = this.users.filter(u => u.id !== id); }
  updateUserStatus(id: string, status: UserStatus) {
    const user = this.users.find(u => u.id === id);
    if (user) {
        user.status = status;
    }
  }

  // Announcements
  getAnnouncements() { return this.announcements; }
  addAnnouncement(ann: Announcement) { this.announcements.unshift(ann); }
  updateAnnouncement(id: string, message: string, title: string) {
     const a = this.announcements.find(x => x.id === id);
     if (a) { a.message = message; a.title = title; }
  }
  deleteAnnouncement(id: string) { this.announcements = this.announcements.filter(a => a.id !== id); }

  // Bookings
  getBookings() { return this.bookings; }
  addBooking(booking: Booking) { this.bookings.push(booking); }
  updateBookingStatus(id: string, status: BookingStatus) {
    const b = this.bookings.find(x => x.id === id);
    if (b) b.status = status;
  }
  
  // Genealogy (Flat CRUD)
  getTreeMembers() { return this.treeMembers; }
  addTreeMember(member: TreeMember) { this.treeMembers.push(member); }
  updateTreeMember(member: TreeMember) {
    const idx = this.treeMembers.findIndex(m => m.id === member.id);
    if (idx !== -1) this.treeMembers[idx] = member;
  }
  
  // Helper to build hierarchy for D3
  getHierarchicalTree() {
    // Ideally use d3.stratify, but manual simple build for demo:
    const root = this.treeMembers.find(m => !m.fatherId && !m.motherId && m.birthDate?.startsWith('1930')); // Hardcoded root find for demo
    if (!root) return this.treeMembers[0]; // Fallback

    const buildNode = (member: TreeMember): any => {
      const children = this.treeMembers.filter(m => m.fatherId === member.id || m.motherId === member.id);
      return {
        ...member,
        children: children.length > 0 ? children.map(buildNode) : undefined
      };
    };
    return buildNode(root);
  }

  // Album
  getFolders() { return this.folders; }
  addFolder(folder: MediaFolder) { this.folders.push(folder); }
  getMedia(folderId?: string) { 
    if(folderId) return this.media.filter(m => m.folderId === folderId);
    return this.media.filter(m => !m.folderId); // Root items
  }
  getAllMedia() { return this.media; }
  addMedia(item: MediaItem) { this.media.push(item); }
  deleteMedia(id: string) { this.media = this.media.filter(m => m.id !== id); }

  // Los Velez Content
  getVelezContent() { return this.velezContent; }
  updateVelezContent(content: LosVelezContent) { this.velezContent = content; }

  // Posts / Memories
  getPosts(role?: UserRole) { return this.posts; }
  addPost(post: Post) { this.posts.unshift(post); }

  // Games
  getLeaderboard() { return this.leaderboard.sort((a,b) => b.score - a.score); }
  addScore(result: QuizResult) { this.leaderboard.push(result); }

  // Podcasts
  getPodcasts() { return this.podcasts.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  addPodcast(podcast: Podcast) { this.podcasts.push(podcast); }
}

export const mockService = new MockService();