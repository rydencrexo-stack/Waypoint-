export type UserRole = 'student' | 'business' | 'admin';

export type OnboardingStatus = 'not_started' | 'in_progress' | 'completed';

export type AccountStatus = 'active' | 'suspended';

export type WorkMode = 'remote' | 'onsite' | 'hybrid';

export type ProjectStatus =
  | 'draft'
  | 'pending_review'
  | 'open'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'closed';

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export type AssignmentStatus = 'active' | 'completed' | 'disputed';

export type MilestoneStatus = 'pending' | 'in_progress' | 'submitted' | 'revision_requested' | 'approved';

export type PaymentStatus = 'pending' | 'escrow' | 'completed' | 'refunded' | 'failed';

export type DisputeStatus = 'open' | 'reviewing' | 'resolved';

export interface UserAccount {
  uid: string;
  email: string;
  phone?: string;
  countryCode?: string;
  displayName: string;
  role: UserRole;
  onboardingStatus: OnboardingStatus;
  onboardingStep: number;
  verified: boolean;
  status: AccountStatus;
  isDemo?: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioLinks {
  github?: string;
  linkedin?: string;
  website?: string;
  behance?: string;
  other?: string;
}

export interface StudentReview {
  id: string;
  businessName: string;
  projectTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  phone?: string;
  countryCode?: string;
  college: string;
  educationLevel: string;
  specialisation: string;
  academicYear: string;
  graduationYear: string;
  skills: string[];
  experienceLevel: string;
  portfolioTypes: string[];
  portfolioLinks: PortfolioLinks;
  workPreference: string;
  availability: string;
  bio: string;
  avatarUrl?: string;
  rating: number;
  completedProjects: number;
  totalEarned: number;
  verified: boolean;
  status: AccountStatus;
  onboardingStatus: OnboardingStatus;
  reviews: StudentReview[];
  createdAt: string;
  updatedAt: string;
}

export interface BusinessProfile {
  userId: string;
  businessName: string;
  industry: string;
  website: string;
  location: string;
  contactPerson: string;
  talentTypes: string[];
  orgSize: string;
  description: string;
  verified: boolean;
  status: AccountStatus;
  onboardingStatus: OnboardingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  businessName: string;
  businessVerified: boolean;
  title: string;
  category: string;
  description: string;
  requiredSkills: string[];
  budget: number;
  duration: string;
  deadline: string;
  workMode: WorkMode;
  deliverables: string[];
  studentsRequired: number;
  applicantsCount: number;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: string;
  projectId: string;
  projectTitle: string;
  businessId: string;
  businessName: string;
  studentId: string;
  studentName: string;
  studentCollege: string;
  studentYear: string;
  studentSkills: string[];
  studentRating: number;
  studentVerified: boolean;
  proposal: string;
  portfolioLink: string;
  estimatedDays: number;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  amount: number;
  dueDate: string;
  status: MilestoneStatus;
  submissionNote?: string;
  submissionLink?: string;
  revisionNote?: string;
  submittedAt?: string;
  approvedAt?: string;
}

export interface ActivityEvent {
  id: string;
  text: string;
  actor: string;
  timestamp: string;
}

export interface Assignment {
  id: string;
  projectId: string;
  projectTitle: string;
  studentId: string;
  studentName: string;
  studentCollege: string;
  businessId: string;
  businessName: string;
  agreedBudget: number;
  deadline: string;
  status: AssignmentStatus;
  progress: number;
  requirements: string;
  milestones: Milestone[];
  activities: ActivityEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  assignmentId: string;
  projectTitle: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  attachmentName?: string;
  readBy: string[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  assignmentId: string;
  projectTitle: string;
  studentId: string;
  studentName: string;
  businessId: string;
  businessName: string;
  milestoneTitle: string;
  amount: number;
  status: PaymentStatus;
  reference: string;
  createdAt: string;
  updatedAt: string;
}

export interface DisputeRecord {
  id: string;
  assignmentId: string;
  projectTitle: string;
  reporterId: string;
  reporterName: string;
  studentId: string;
  studentName: string;
  businessId: string;
  businessName: string;
  category: string;
  description: string;
  evidence: string;
  status: DisputeStatus;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'application' | 'hire' | 'message' | 'milestone' | 'payment' | 'verification' | 'dispute';
  read: boolean;
  linkView?: string;
  createdAt: string;
}

export interface AdminLog {
  id: string;
  adminName: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface AuthSnapshot {
  user: UserAccount | null;
  authReady: boolean;
  isDemoMode: boolean;
}

export interface StudentOnboardingDraft {
  fullName: string;
  countryCode: string;
  phone: string;
  college: string;
  educationLevel: string;
  customEducationLevel?: string;
  specialisation: string;
  customSpecialisation?: string;
  academicYear: string;
  graduationYear: string;
  skills: string[];
  experienceLevel: string;
  portfolioTypes: string[];
  portfolioLinks: PortfolioLinks;
  workPreference: string;
  availability: string;
}

export interface BusinessOnboardingDraft {
  businessName: string;
  industry: string;
  customIndustry?: string;
  website: string;
  location: string;
  contactPerson: string;
  talentTypes: string[];
  orgSize: string;
}

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register-student'
  | 'register-business'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email'
  | 'onboarding-student'
  | 'onboarding-business'
  | 'student-dashboard'
  | 'business-dashboard'
  | 'admin-dashboard'
  | 'workspace';
