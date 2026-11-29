export type ProjectPhotoCategory =
  | 'Before Work'
  | 'Site Inspection'
  | 'Work in Progress'
  | 'Treatment Process'
  | 'After Work';

export type StorageBucketName = 'project-media' | 'director-photos' | 'site-media' | 'trimurti-media';

export interface ProjectPhoto {
  id: string;
  project_id?: string;
  url: string;
  storage_bucket?: StorageBucketName;
  storage_path?: string;
  mediaType?: 'image' | 'video';
  caption?: string;
  description?: string;
  category: ProjectPhotoCategory;
  order: number;
  file_size?: number;
  width?: number;
  height?: number;
  uploaded_at: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: string;
  location?: string;
  client?: string;
  summary?: string;
  description: string;
  scope: string[];
  equipment: string[];
  cover_url: string;
  cover_storage_path?: string;
  media: string[];
  photos?: ProjectPhoto[];
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  order_num?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id: string;
  order_num: string; // e.g., '01', '02'
  title: string;
  slug: string;
  description: string;
  details?: string;
  icon?: string;
  image_url?: string;
  is_active: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  image_url: string;
  storage_bucket?: StorageBucketName;
  storage_path?: string;
  media_type?: 'image' | 'video';
  caption?: string;
  is_featured?: boolean;
  is_published?: boolean;
  order_num?: number;
  created_at?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_url?: string;
  category?: string;
  published_at: string;
  is_published: boolean;
  created_at?: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  service?: string;
  message: string;
  status: 'new' | 'in_review' | 'responded' | 'archived';
  created_at: string;
}

export interface DirectorProfile {
  id: string;
  name: string;
  designation: string;
  ownershipPercent: number;
  photoUrl?: string;
  photoStoragePath?: string;
  bio: string;
  email?: string;
  phone?: string;
  order: number;
  isPublished?: boolean;
}

export interface CoreValueItem {
  title: string;
  description: string;
}

export interface CompanyDetailsTable {
  legalName: string;
  companyType: string;
  businessSector: string;
  registeredOfficeAddress: string;
  cin: string;
  incorporationDate: string;
  officialEmail: string;
  contactNumber: string;
  website: string;
}

export interface CompanyProfile {
  companyName: string;
  tagline: string;
  introduction: string;
  aboutCompany: string;
  natureOfBusiness: string;
  miningAndInfraActivities: string;
  vision: string;
  mission: string;
  coreValues: CoreValueItem[];
  qualityAndSafetyCommitment: string;
  directors: DirectorProfile[];
  details: CompanyDetailsTable;
  updated_at?: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity: string;
  entity_id?: string;
  details?: any;
  created_at: string;
}

export interface LocalMigrationSummary {
  hasLocalData: boolean;
  projectsCount: number;
  projectImagesCount: number;
  servicesCount: number;
  galleryCount: number;
  newsCount: number;
  enquiriesCount: number;
  directorsCount: number;
  embeddedBase64Count: number;
}

export interface LocalMigrationResult {
  insertedProjects: number;
  insertedProjectImages: number;
  insertedServices: number;
  insertedGallery: number;
  insertedNews: number;
  insertedEnquiries: number;
  migratedCompanySettings: boolean;
  migratedDirectors: number;
  uploadedLocalMediaFiles: number;
  skippedExisting: number;
  errors: string[];
}
