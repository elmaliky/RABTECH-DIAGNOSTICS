export type StaffRole =
  | 'admin'
  | 'supervisor'
  | 'scientist'
  | 'technician'
  | 'receptionist';

export type UserRole = StaffRole | 'patient';

export type StaffPermission =
  | 'patients:read'
  | 'patients:write'
  | 'tests:manage'
  | 'bookings:manage'
  | 'specimens:manage'
  | 'results:enter'
  | 'results:approve'
  | 'results:release'
  | 'qc:manage'
  | 'staff:manage'
  | 'website:manage'
  | 'analytics:view'
  | 'audit:view';

export interface AuthUser {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  designation?: string;
  departmentId?: string;
  patientCode?: string;
  permissions: StaffPermission[];
  isDemoRecord?: boolean;
}

export interface SiteContact {
  address: string;
  phones: string[];
  whatsapp: string;
  email: string;
  openingHours: string;
  mapQuery: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
    x: string;
  };
}

export interface SiteSettings {
  businessName: string;
  shortName: string;
  tagline: string;
  logoUrl: string | null;
  currencySymbol: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  aboutTitle: string;
  aboutSummary: string;
  aboutFull: string;
  aboutImage: string;
  researchBannerImage: string;
  contact: SiteContact;
  branches: Array<{ id: string; name: string; address: string; phone: string; hours: string }>;
  updatedAt: string;
}

export interface LabService {
  id: string;
  slug: string;
  name: string;
  departmentCode: string;
  shortDescription: string;
  overview: string;
  imageUrl: string;
  iconKey: string;
  specimenTypes: string[];
  preparation: string;
  typicalTurnaround: string;
  keyInvestigations: string[];
  clinicalNote: string;
  active: boolean;
}

export interface LabTest {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  category: string;
  specimenType: string;
  unit: string;
  referenceInterval: string;
  price: number;
  description: string;
  preparation: string;
  turnaround: string;
  active: boolean;
}

export interface HealthPackage {
  id: string;
  name: string;
  category: string;
  summary: string;
  price: number;
  includedTests: string[];
  preparation: string;
  turnaround: string;
  featured: boolean;
  active: boolean;
}

export interface PatientRecord {
  id: string;
  patientCode: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  address: string;
  bloodGroup?: string;
  emergencyContact?: string;
  active: boolean;
  isDemoRecord?: boolean;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
  designation: string;
  departmentId: string;
  permissions: StaffPermission[];
  active: boolean;
  isDemoRecord?: boolean;
  createdAt: string;
}

export type BookingStatus = 'pending' | 'approved' | 'rescheduled' | 'cancelled' | 'completed';

export interface Booking {
  id: string;
  reference: string;
  patientId?: string;
  patientName: string;
  phone: string;
  email: string;
  testIds: string[];
  testNames: string[];
  packageId?: string;
  packageName?: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  estimatedAmount: number;
  status: BookingStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
  isDemoRecord?: boolean;
}

export type LabResultFlag = 'normal' | 'low' | 'high' | 'abnormal' | 'pending';
export type OrderStatus = 'registered' | 'collected' | 'processing' | 'pending_review' | 'approved' | 'released';

export interface LabOrderResultItem {
  testId: string;
  testCode: string;
  testName: string;
  value: string;
  unit: string;
  referenceInterval: string;
  flag: LabResultFlag;
  comment: string;
}

export interface LabAmendment {
  version: number;
  editedBy: string;
  editedByRole: string;
  reason: string;
  previousSummary: string;
  editedAt: string;
}

export interface LabOrder {
  id: string;
  orderNumber: string;
  specimenId: string;
  patientId: string;
  patientCode: string;
  patientName: string;
  patientGender: string;
  patientDob: string;
  departmentId: string;
  departmentName: string;
  specimenType: string;
  collectionDate: string;
  reportDate?: string;
  clinicalNotes: string;
  status: OrderStatus;
  items: LabOrderResultItem[];
  overallComments: string;
  enteredBy?: string;
  enteredAt?: string;
  authorisedBy?: string;
  authorisedDesignation?: string;
  authorisedAt?: string;
  releasedAt?: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  totalAmount: number;
  amendments: LabAmendment[];
  isDemoRecord?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QCRecord {
  id: string;
  departmentId: string;
  departmentName: string;
  instrument: string;
  controlMaterial: string;
  lotNumber: string;
  expectedRange: string;
  measuredValue: string;
  status: 'in_control' | 'warning' | 'out_of_control';
  notes: string;
  recordedBy: string;
  recordedAt: string;
  isDemoRecord?: boolean;
}

export interface ResearchItem {
  id: string;
  title: string;
  authors: string;
  category: 'Publication' | 'Research Project' | 'Clinical Study' | 'Laboratory Innovation' | 'Collaboration';
  abstract: string;
  publicationDate: string;
  source: string;
  documentUrl?: string | null;
  documentName?: string | null;
  status: 'published' | 'draft';
  isDemoRecord?: boolean;
}

export interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  category:
    | 'Laboratory Investigations'
    | 'Disease Prevention'
    | 'Diagnostic Procedures'
    | 'Health Screening'
    | 'Infectious Diseases'
    | 'Sample Preparation'
    | 'Health Education';
  author: string;
  summary: string;
  content: string;
  imageUrl: string;
  publishedAt: string;
  readTime: string;
  status: 'published' | 'draft';
  isDemoRecord?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  recipientType: 'patient' | 'staff' | 'admin';
  recipientId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalPatients: number;
  totalTests: number;
  totalOrders: number;
  completedInvestigations: number;
  pendingInvestigations: number;
  totalBookings: number;
  dailyBookings: number;
  weeklyBookings: number;
  monthlyBookings: number;
  pendingBookings: number;
  totalRevenue: number;
  bookingsByDay: Array<{ date: string; count: number; revenue: number }>;
  statusBreakdown: Array<{ name: string; count: number }>;
  mostRequestedTests: Array<{ name: string; count: number; revenue: number }>;
  departmentVolume: Array<{ department: string; count: number }>;
}

export interface PublicBootstrapPayload {
  settings: SiteSettings;
  services: LabService[];
  tests: LabTest[];
  packages: HealthPackage[];
  research: ResearchItem[];
  articles: ArticleItem[];
}
