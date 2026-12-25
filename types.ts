
export enum UserRole {
  ADMIN = 'ADMIN',
  FAMILIA = 'FAMILIA',
  VISITANTE = 'VISITANTE',
  COLABORADOR = 'COLABORADOR'
}

export enum UserStatus {
  ACTIVE = 'Activo',
  SUSPENDED = 'Suspendido',
  PENDING = 'Pendiente'
}

export interface GlobalSettings {
  backgroundColor?: string;
  backgroundImage?: string;
  uploadedBackgrounds?: string[]; // History of uploaded backgrounds
  footerDisclaimer?: string; // New: Global disclaimer text
}

// Kept for backward compatibility references, but logic will use strings
export enum RoomType {
  PLAZA = 'Plaza',
  IGLESIA = 'Iglesia',
  CASTILLO = 'Castillo'
}

export interface RoomMedia {
  url: string;
  type: MediaType;
}

export interface RoomDetail {
  id: string; // Changed from RoomType to string to allow dynamic rooms
  description: string;
  media: RoomMedia[];
}

export enum BookingStatus {
  PENDING = 'Pendiente',
  CONFIRMED = 'Confirmada',
  REJECTED = 'Rechazada',
  BLOCKED = 'Bloqueado'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string;
  newsletterSubscribed?: boolean;
  password?: string; // Added for Auth
  emailVerified?: boolean; // New field for admin override
}

export interface VisitLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  timestamp: string;
}

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  rooms: string[]; // Changed from RoomType[] to string[]
  startDate: string; 
  endDate: string;
  status: BookingStatus;
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  description?: string;
}

export interface TreeMember {
  id: string;
  name: string;
  gender?: 'MALE' | 'FEMALE'; // Added for parenting logic
  birthDate?: string;
  birthPlace?: string;
  deathDate?: string; 
  deathPlace?: string;
  description?: string;
  photoUrl?: string;
  milestones?: Milestone[];
  
  // Relations
  fatherId?: string;
  motherId?: string;
  spouseId?: string;
  childrenIds?: string[];
}

// Helper for D3 visualization
export interface D3TreeNode extends TreeMember {
  children?: D3TreeNode[];
}

// Chronology
export enum EventType {
  VELEZ = 'VELEZ',
  SPAIN = 'SPAIN',
  FAMILY = 'FAMILY'
}

export interface HistoricalEvent {
  id: string;
  year: number;
  title: string;
  description: string;
  type: EventType;
}

export enum MediaType {
  PHOTO = 'PHOTO',
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO'
}

export interface MediaItem {
  id: string;
  type: MediaType;
  url: string;
  title: string;
  description?: string;
  folderId?: string; 
  uploaderId: string;
  taggedMemberIds?: string[]; 
  tags?: string[];
  createdAt: string;
}

export enum FolderCategory {
  GENERAL = 'General',
  EVENTOS = 'Eventos',
  HISTORIA = 'Historia',
  VACACIONES = 'Vacaciones'
}

export interface MediaFolder {
  id: string;
  name: string;
  category: string; 
  description?: string; 
  tags?: string[]; 
  taggedMemberIds?: string[]; 
  createdAt: string;
  uploaderId: string; 
  parentId?: string; 
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  date: string;
  type?: 'GENERAL' | 'ESTANCIA';
}

export interface Bulletin {
  id: string;
  title: string;
  content: string;
  date: string;
}

export interface LosVelezContent {
  title: string;
  description: string;
  heroImage: string;
  highlights: { title: string; desc: string }[];
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  authorName: string;
  title: string; 
  content: string;
  tags: string[];
  taggedMemberIds?: string[]; 
  mediaUrl?: string;
  mediaType?: MediaType;
  date: string;
  isPublic: boolean;
  likes?: string[]; // Array of User IDs
  comments?: Comment[]; // Array of comments
}

// Games
export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
  imageUrl?: string; 
}

export type GameType = 'TRIVIA' | 'MEMORY' | 'DETECTIVE';

export interface QuizResult {
  id?: string;
  userId: string;
  userName: string;
  score: number;
  gameType?: GameType; // Added to distinguish games
  date: string;
}

// Gabinete AI
export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface Podcast {
  id: string;
  title: string;
  topic: string;
  audioBase64?: string;
  audioUrl?: string;
  script?: string;
  createdAt: string;
  createdBy: string;
}

// Fundacion
export interface FundacionFile {
  name: string;
  url: string;
}

export interface FundacionBlock {
  id: string;
  title?: string;
  text?: string;
  imageUrl?: string;
  files?: FundacionFile[];
  order: number;
}

export interface FundacionProject {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'Activo' | 'Completado' | 'Planificado';
  imageUrl?: string;
  linkUrl?: string;
}

export interface Partner {
  id: string;
  name: string;
  logoUrl: string;
  url?: string;
}

// Admin / Contact
export interface ContactMessage {
  id: string;
  fromUserId: string;
  fromUserName: string; // Snapshotted name
  fromUserEmail: string; // Snapshotted email
  subject: string;
  message: string;
  date: string;
  read: boolean;
}
