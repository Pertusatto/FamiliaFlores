

export enum UserRole {
  ADMIN = 'ADMIN',
  FAMILIA = 'FAMILIA',
  VISITANTE = 'VISITANTE',
  COLABORADOR = 'COLABORADOR'
}

export enum UserStatus {
  ACTIVE = 'Activo',
  SUSPENDED = 'Suspendido'
}

export enum RoomType {
  PLAZA = 'Plaza',
  IGLESIA = 'Iglesia',
  CASTILLO = 'Castillo'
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
}

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  rooms: RoomType[]; 
  startDate: string; 
  endDate: string;
  status: BookingStatus;
  createdAt: string;
}

export interface TreeMember {
  id: string;
  name: string;
  birthDate?: string;
  birthPlace?: string;
  deathDate?: string; 
  deathPlace?: string;
  description?: string;
  photoUrl?: string;
  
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
  createdAt: string;
}

export interface MediaFolder {
  id: string;
  name: string;
  parentId?: string; 
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  date: string;
  type?: 'GENERAL' | 'ESTANCIA';
}

export interface LosVelezContent {
  title: string;
  description: string;
  heroImage: string;
  highlights: { title: string; desc: string }[];
}

export interface Post {
  id: string;
  userId: string;
  authorName: string;
  title: string; // Added title
  content: string;
  tags: string[];
  mediaUrl?: string;
  mediaType?: MediaType;
  date: string;
  isPublic: boolean;
}

// Games
export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
}

export interface QuizResult {
  id?: string;
  userId: string;
  userName: string;
  score: number;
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
  audioBase64: string;
  createdAt: string;
  createdBy: string;
}