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
  | 'negotiating'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export type AssignmentStatus = 'active' | 'completed' | 'disputed' | 'cancelled';

export type MilestoneStatus =
  | 'pending'
  | 'in_progress'
  | 'submitted'
  | 'revision_requested'
  | 'approved'
  | 'completed';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_gateway'
  | 'escrow'
  | 'completed'
  | 'refunded'
  | 'failed';

export type DisputeStatus = 'open' | 'reviewing' | 'resolved';

export interface NotificationPrefs {
  emailApplications: boolean;
  emailMessages: boolean;
  emailMilestones: boolean;
  emailDeadlines: boolean;
  emailPayments: boolean;
}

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
  avatarUrl?: string;
  emailVerified?: boolean;
  notificationPrefs?: NotificationPrefs;
  lastSeenAt?: string;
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

export interface PortfolioProjectItem {
  id: string;
  title: string;
  description: string;
  role?: string;
  skills: string[];
  link?: string;
  deliverableUrl?: string;
  completedViaWaypoint?: boolean;
  isPublic: boolean;
  createdAt: string;
}

export interface StudentVisibilitySettings {
  heatmapPublic: boolean;
  portfolioPublic: boolean;
  reviewsPublic: boolean;
  earningsPrivate: boolean;
}

export interface StudentReview {
  id: string;
  assignmentId?: string;
  projectId?: string;
  businessName: string;
  projectTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  college: string;
  location?: string;
  educationLevel: string;
  specialisation: string;
  academicYear: string;
  graduationYear: string;
  skills: string[];
  verifiedSkills?: string[];
  interests?: string[];
  preferredCategories?: string[];
  expectedBudgetMin?: number;
  expectedBudgetMax?: number;
  experienceLevel: string;
  portfolioTypes: string[];
  portfolioLinks: PortfolioLinks;
  portfolioProjects?: PortfolioProjectItem[];
  workPreference: string;
  availability: string;
  bio: string;
  avatarUrl?: string;
  rating: number;
  reviewCount?: number;
  completedProjects: number;
  onTimeRate?: number;
  totalEarned: number;
  reputationScore?: number;
  verified: boolean;
  status: AccountStatus;
  onboardingStatus: OnboardingStatus;
  visibility?: StudentVisibilitySettings;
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
  logoUrl?: string;
  rating?: number;
  reviewCount?: number;
  verified: boolean;
  status: AccountStatus;
  onboardingStatus: OnboardingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRoleSlot {
  id: string;
  roleName: string;
  description: string;
  requiredSkills: string[];
  budgetShare: number;
  assignedStudentId?: string;
  assignedStudentName?: string;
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
  experienceLevel?: string;
  budget: number;
  budgetMax?: number;
  budgetType?: 'fixed' | 'negotiable';
  biddingEnabled?: boolean;
  location?: string;
  duration: string;
  deadline: string;
  workMode: WorkMode;
  deliverables: string[];
  studentsRequired: number;
  teamRoles?: ProjectRoleSlot[];
  isTeamProject?: boolean;
  applicantsCount: number;
  bidsCount?: number;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BidHistoryEntry {
  at: string;
  actor: 'student' | 'business';
  note: string;
  proposedPrice?: number;
  estimatedDays?: number;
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
  proposedPrice?: number;
  isBid?: boolean;
  roleName?: string;
  negotiationNote?: string;
  bidHistory?: BidHistoryEntry[];
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MilestoneHistoryEntry {
  at: string;
  actorId: string;
  actorName: string;
  action: string;
  note?: string;
}

export interface Milestone {
  id: string;
  assignmentId?: string;
  projectId?: string;
  studentId?: string;
  businessId?: string;
  title: string;
  description: string;
  amount: number;
  dueDate: string;
  status: MilestoneStatus;
  submissionNote?: string;
  submissionLink?: string;
  submissionFileUrl?: string;
  submissionFileName?: string;
  revisionNote?: string;
  history?: MilestoneHistoryEntry[];
  submittedAt?: string;
  approvedAt?: string;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  milestoneId: string;
  studentId: string;
  businessId: string;
  note: string;
  link?: string;
  fileUrl?: string;
  fileName?: string;
  createdAt: string;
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
  roleName?: string;
  teamMemberIds?: string[];
  agreedBudget: number;
  deadline: string;
  status: AssignmentStatus;
  progress: number;
  requirements: string;
  milestones: Milestone[];
  activities: ActivityEvent[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantNames?: Record<string, string>;
  assignmentId?: string;
  projectId?: string;
  projectTitle?: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  lastSenderId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  assignmentId?: string;
  projectTitle?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: string;
  readBy: string[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  assignmentId: string;
  milestoneId?: string;
  projectId?: string;
  projectTitle: string;
  studentId: string;
  studentName: string;
  businessId: string;
  businessName: string;
  milestoneTitle: string;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  status: PaymentStatus;
  reference: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRequest {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  method: string;
  payoutDetail?: string;
  status: 'pending_configuration' | 'requested' | 'processing' | 'completed' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  transactionId: string;
  assignmentId?: string;
  projectTitle: string;
  milestoneTitle: string;
  studentId: string;
  studentName: string;
  businessId: string;
  businessName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  reference: string;
  status: 'pending' | 'awaiting_gateway' | 'escrow' | 'completed' | 'refunded';
  issuedAt: string;
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  assignmentId: string;
  projectId?: string;
  projectTitle: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: 'student' | 'business';
  revieweeId: string;
  revieweeName: string;
  revieweeRole: 'student' | 'business';
  rating: number;
  comment: string;
  hidden?: boolean;
  createdAt: string;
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

export interface SavedStudentRecord {
  id: string;
  businessId: string;
  studentId: string;
  studentName: string;
  note?: string;
  createdAt: string;
}

export interface TalentCollection {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  studentIds: string[];
  notes: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface UserReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'student' | 'business' | 'project' | 'message' | 'review';
  targetId: string;
  targetLabel?: string;
  reason: string;
  details?: string;
  status: 'open' | 'reviewing' | 'action_taken' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlockedUserRecord {
  id: string;
  blockerId: string;
  blockedId: string;
  blockedName?: string;
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  role: 'student' | 'business';
  documentType?: string;
  documentUrl?: string;
  documentName?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SkillAssessmentAttempt {
  id: string;
  userId: string;
  skill: string;
<<<<<<< HEAD
  examId?: string;
  category?: string;
  difficulty?: SkillDifficulty;
  score: number;
  correctCount: number;
  incorrectCount?: number;
  totalQuestions: number;
  passRequired?: number;
  passed: boolean;
  durationSeconds?: number;
  tabSwitchCount?: number;
  gradingMode?: 'server-verified' | 'sandbox-verified';
  certificateId?: string;
  breakdown?: {
    mcqCorrect: number;
    mcqTotal: number;
    codingCorrect: number;
    codingTotal: number;
    sqlCorrect: number;
    sqlTotal: number;
  };
  verificationSignature?: string;
=======
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  durationSeconds?: number;
>>>>>>> origin/main
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  userId: string;
  badgeKey: string;
  title: string;
  description: string;
  earnedAt: string;
}

export type ContributionActivityType =
  | 'project_applied'
  | 'bid_submitted'
  | 'project_started'
  | 'milestone_completed'
  | 'deliverable_submitted'
  | 'project_completed'
  | 'assessment_passed'
  | 'portfolio_published'
  | 'review_received'
  | 'admin_action';

export interface ActivityLogRecord {
  id: string;
  userId: string;
  actorName: string;
  type: ContributionActivityType;
  label: string;
  relatedProjectId?: string;
  relatedEntityId?: string;
  visibility: 'public' | 'private';
  validContribution: boolean;
  dateKey: string; // YYYY-MM-DD
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  senderId: string;
  title: string;
  message: string;
  type:
    | 'application'
    | 'bid'
    | 'hire'
    | 'message'
    | 'milestone'
    | 'deadline'
    | 'payment'
    | 'withdrawal'
    | 'review'
    | 'verification'
    | 'dispute'
    | 'report';
  read: boolean;
  linkView?: string;
  createdAt: string;
}

export interface ReputationBreakdown {
  userId: string;
  overallScore: number;
  completedProjects: number;
  averageRating: number;
  onTimeRate: number;
  verifiedSkillsCount: number;
  disputeCount: number;
  repeatHires: number;
  reviewCount: number;
  factors: { label: string; score: number; weight: number; detail: string }[];
}

export interface MatchRecommendation<T> {
  item: T;
  score: number;
  reasons: string[];
  mode: 'rule-based' | 'ai-assisted';
}

export interface StudentOnboardingDraft {
  fullName: string;
  countryCode: string;
  phone: string;
  college: string;
  location?: string;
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

<<<<<<< HEAD
export type SkillDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type CodingLanguage = 'javascript' | 'python' | 'java' | 'cpp';

export interface CodingTestCase {
  id: string;
  input: string;
  expectedOutput: string;
  description?: string;
  hidden?: boolean;
  /** Arguments array as JSON for sandboxed JavaScript execution */
  jsArgs: unknown[];
  /** Expected JSON-comparable return value for JavaScript execution */
  jsExpected: unknown;
}

export interface CodingChallenge {
  id: string;
  title: string;
  skill: string;
  category: string;
  difficulty: SkillDifficulty;
  durationMinutes: number;
  functionName: string;
  description: string;
  constraints: string[];
  examples: { input: string; output: string; explanation?: string }[];
  starterCode: Record<CodingLanguage, string>;
  testCases: CodingTestCase[];
  /** Required structural keywords for non-JS static checks */
  requiredHints: Record<Exclude<CodingLanguage, 'javascript'>, string[]>;
}

export type ExamCategory =
  | 'Programming'
  | 'Frontend'
  | 'Backend'
  | 'Databases'
  | 'Cybersecurity'
  | 'Cloud & Skills';

export type ExamQuestionType = 'mcq' | 'output' | 'debug' | 'coding' | 'sql';

export type BadgeTier = 'Foundation' | 'Professional' | 'Expert';

export type BadgeMotif = 'waves' | 'shield' | 'hex' | 'circuit' | 'prism' | 'nodes';

export interface ExamSpec {
  id: string;
  name: string;
  skill: string;
  category: ExamCategory;
  description: string;
  certificationTitle: string;
  keywords: string[];
  verifiedSkills: string[];
  popularity: number;
  addedAt: string;
  isDatabase?: boolean;
  hasCoding?: boolean;
  defaultLanguage?: CodingLanguage;
  badgeMotif: BadgeMotif;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    dark: string;
  };
}

export interface ExamDifficultyConfig {
  difficulty: SkillDifficulty;
  tier: BadgeTier;
  totalQuestions: number;
  passCorrect: number;
  durationMinutes: number;
  label: string;
  summary: string;
}

export interface ExamQuestionPublic {
  id: string;
  type: ExamQuestionType;
  difficulty: SkillDifficulty;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  // For coding & SQL questions
  language?: CodingLanguage | 'sql';
  starterCode?: string;
  examples?: { input: string; output: string; explanation?: string }[];
  schemaHint?: string;
  functionName?: string;
  testCases?: { input: string; expectedOutput: string; hidden?: boolean }[];
}

export interface ExamSessionResponse {
  sessionToken: string;
  examId: string;
  examName: string;
  skill: string;
  category: ExamCategory;
  difficulty: SkillDifficulty;
  tier: BadgeTier;
  totalQuestions: number;
  passCorrect: number;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  questions: ExamQuestionPublic[];
}

export interface ExamGradeResult {
  verified: boolean;
  examId: string;
  examName: string;
  skill: string;
  category: ExamCategory;
  difficulty: SkillDifficulty;
  tier: BadgeTier;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  passRequired: number;
  score: number;
  passed: boolean;
  durationSeconds: number;
  breakdown: {
    mcqCorrect: number;
    mcqTotal: number;
    codingCorrect: number;
    codingTotal: number;
    sqlCorrect: number;
    sqlTotal: number;
  };
  itemSummary: { id: string; type: ExamQuestionType; correct: boolean; feedback?: string }[];
  verificationSignature: string;
  gradedAt: string;
}

export interface CertificateRecord {
  id: string; // Same as verificationId e.g. WP-CERT-2026-XXXXXX
  verificationId: string;
  userId: string;
  studentName: string;
  skill: string;
  examId?: string;
  certificationTitle?: string;
  verifiedSkills?: string[];
  badgeTier?: BadgeTier;
  issuer?: string;
  category: string;
  difficulty: SkillDifficulty;
  score: number;
  correctCount?: number;
  totalQuestions?: number;
  assessmentType: 'mcq' | 'coding' | 'exam';
  assessmentAttemptId: string;
  verificationSignature?: string;
  issuedAt: string;
}

=======
>>>>>>> origin/main
export type AppRoute =
  | 'landing'
  | 'login'
  | 'register-student'
  | 'register-business'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email'
<<<<<<< HEAD
  | 'verify-certificate'
=======
>>>>>>> origin/main
  | 'onboarding-student'
  | 'onboarding-business'
  | 'student-dashboard'
  | 'business-dashboard'
  | 'admin-dashboard'
  | 'workspace';
