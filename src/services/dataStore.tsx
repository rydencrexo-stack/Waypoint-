import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { toast } from "sonner";
import type {
  AchievementRecord,
  ActivityLogRecord,
  Application,
  ApplicationStatus,
  Assignment,
  AssignmentStatus,
  BlockedUserRecord,
  BusinessOnboardingDraft,
  BusinessProfile,
  CertificateRecord,
  ChatMessage,
  ContributionActivityType,
  Conversation,
  DisputeRecord,
  ExamGradeResult,
  InvoiceRecord,
  Milestone,
  NotificationItem,
  NotificationPrefs,
  PaymentRecord,
  PortfolioProjectItem,
  Project,
  ProjectStatus,
  SkillDifficulty,
  ReviewRecord,
  SavedStudentRecord,
  SkillAssessmentAttempt,
  StudentOnboardingDraft,
  StudentProfile,
  SubmissionRecord,
  TalentCollection,
  UserAccount,
  UserReport,
  VerificationRequest,
  WithdrawalRequest,
} from "../types/waypoint";
import { safeId } from "../lib/utils";
import { calculateStudentReputation } from "../lib/matching";
import {
  auth,
  authPersistenceReady,
  db,
  formatReadableError,
  googleProvider,
  testConnection,
  uploadStorageFile,
  type ConnectionStatus,
} from "./firebase";

const ADMIN_EMAIL = "atharva.main.co@gmail.com";

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  emailApplications: true,
  emailMessages: true,
  emailMilestones: true,
  emailDeadlines: true,
  emailPayments: true,
};

export interface ServerConfig {
  checked: boolean;
  geminiConfigured: boolean;
  razorpayConfigured: boolean;
  stripeConfigured: boolean;
  emailConfigured: boolean;
}

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

function mergeById<T>(
  existing: T[],
  incoming: T[],
  keyOf: (item: T) => string,
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) map.set(keyOf(item), item);
  for (const item of incoming) map.set(keyOf(item), item);
  return Array.from(map.values());
}

function todayDateKey(iso = new Date().toISOString()): string {
  return iso.slice(0, 10);
}

interface DataContextValue {
  currentUser: UserAccount | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  loadingData: boolean;
  connectionStatus: ConnectionStatus;
  dbError: string | null;
  serverConfig: ServerConfig;

  students: StudentProfile[];
  businesses: BusinessProfile[];
  projects: Project[];
  applications: Application[];
  assignments: Assignment[];
  milestones: Milestone[];
  submissions: SubmissionRecord[];
  conversations: Conversation[];
  notifications: NotificationItem[];
  payments: PaymentRecord[];
  withdrawals: WithdrawalRequest[];
  invoices: InvoiceRecord[];
  reviews: ReviewRecord[];
  disputes: DisputeRecord[];
  savedStudents: SavedStudentRecord[];
  talentCollections: TalentCollection[];
  reports: UserReport[];
  blockedUsers: BlockedUserRecord[];
  verificationRequests: VerificationRequest[];
  skillAssessments: SkillAssessmentAttempt[];
  achievements: AchievementRecord[];
  certificates: CertificateRecord[];
  activityLogs: ActivityLogRecord[];
  users: UserAccount[];

  retrySync: () => void;
  clearDbError: () => void;

  // Real Firebase Auth actions
  signInWithGoogle: (
    intendedRole: "student" | "business" | "admin",
  ) => Promise<UserAccount | null>;
  registerWithEmailPassword: (params: {
    role: "student" | "business";
    email: string;
    password: string;
    name: string;
  }) => Promise<UserAccount | null>;
  signInWithEmailPassword: (
    email: string,
    password: string,
  ) => Promise<UserAccount | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendEmailVerification: () => Promise<boolean>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;

  // Onboarding drafts (in-memory + onboardingStep in Firestore) & completion
  getStudentDraft: (uid: string) => Partial<StudentOnboardingDraft>;
  saveStudentDraft: (
    uid: string,
    draft: Partial<StudentOnboardingDraft>,
    step: number,
  ) => void;
  completeStudentOnboarding: (
    uid: string,
    draft: StudentOnboardingDraft,
  ) => Promise<void>;

  getBusinessDraft: (uid: string) => Partial<BusinessOnboardingDraft>;
  saveBusinessDraft: (
    uid: string,
    draft: Partial<BusinessOnboardingDraft>,
    step: number,
  ) => void;
  completeBusinessOnboarding: (
    uid: string,
    draft: BusinessOnboardingDraft,
  ) => Promise<void>;

  // Profile & Portfolio
  updateStudentProfile: (
    uid: string,
    patch: Partial<StudentProfile>,
  ) => Promise<void>;
  updateBusinessProfile: (
    uid: string,
    patch: Partial<BusinessProfile>,
  ) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string | null>;
  addPortfolioProject: (
    item: Omit<PortfolioProjectItem, "id" | "createdAt">,
  ) => Promise<void>;
  removePortfolioProject: (portfolioId: string) => Promise<void>;
  toggleActivityVisibility: (
    logId: string,
    visibility: "public" | "private",
  ) => Promise<void>;

  // Projects
  createProject: (
    project: Omit<
      Project,
      "id" | "applicantsCount" | "bidsCount" | "createdAt" | "updatedAt"
    >,
  ) => Promise<Project | null>;
  updateProjectStatus: (
    projectId: string,
    status: ProjectStatus,
  ) => Promise<void>;
  updateProject: (projectId: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  // Applications & Open Bidding
  submitApplication: (params: {
    projectId: string;
    proposal: string;
    portfolioLink: string;
    estimatedDays: number;
    proposedPrice?: number;
    isBid?: boolean;
    roleName?: string;
  }) => Promise<boolean>;
  updateBid: (params: {
    appId: string;
    proposal?: string;
    proposedPrice?: number;
    estimatedDays?: number;
    portfolioLink?: string;
    note?: string;
  }) => Promise<boolean>;
  withdrawApplication: (appId: string) => Promise<void>;
  updateApplicationStatus: (
    appId: string,
    status: ApplicationStatus,
    negotiationNote?: string,
  ) => Promise<void>;
  hireApplicant: (params: {
    appId: string;
    agreedBudget: number;
    deadline: string;
    roleName?: string;
    milestones: {
      title: string;
      description: string;
      amount: number;
      dueDate: string;
    }[];
  }) => Promise<Assignment | null>;

  // Workspace, Milestones & Deliverables
  submitMilestone: (
    assignmentId: string,
    milestoneId: string,
    note: string,
    link: string,
    file?: File | null,
  ) => Promise<boolean>;
  reviewMilestone: (
    assignmentId: string,
    milestoneId: string,
    approved: boolean,
    revisionNote?: string,
  ) => Promise<boolean>;

  // Real-time Messaging
  getOrCreateConversation: (params: {
    otherUserId: string;
    otherUserName: string;
    assignmentId?: string;
    projectId?: string;
    projectTitle?: string;
  }) => Promise<Conversation | null>;
  subscribeConversationMessages: (
    conversationId: string,
    onData: (msgs: ChatMessage[]) => void,
    onError: (msg: string) => void,
  ) => Unsubscribe;
  sendMessage: (
    conversationId: string,
    text: string,
    attachmentFile?: File | null,
  ) => Promise<boolean>;
  markConversationRead: (
    conversationId: string,
    messages: ChatMessage[],
  ) => Promise<void>;
  isUserBlocked: (otherUserId: string) => boolean;

  // Earnings & Withdrawals
  submitWithdrawalRequest: (params: {
    amount: number;
    method: string;
    payoutDetail: string;
  }) => Promise<boolean>;

  // Reviews
  submitReview: (params: {
    assignmentId: string;
    rating: number;
    comment: string;
  }) => Promise<boolean>;

  // Disputes
  createDispute: (params: {
    assignmentId: string;
    category: string;
    description: string;
    evidence: string;
  }) => Promise<boolean>;
  resolveDispute: (
    disputeId: string,
    status: "reviewing" | "resolved",
    resolution?: string,
    nextAssignmentStatus?: AssignmentStatus,
  ) => Promise<void>;

  // Saved Students & Talent Collections
  toggleSaveStudent: (student: StudentProfile) => Promise<void>;
  createTalentCollection: (name: string, description?: string) => Promise<void>;
  updateTalentCollection: (
    collectionId: string,
    patch: Partial<TalentCollection>,
  ) => Promise<void>;
  deleteTalentCollection: (collectionId: string) => Promise<void>;
  inviteStudentToProject: (
    student: StudentProfile,
    project: Project,
    note?: string,
  ) => Promise<boolean>;

  // Safety: Reports & Blocking
  submitReport: (params: {
    targetType: UserReport["targetType"];
    targetId: string;
    targetLabel?: string;
    reason: string;
    details?: string;
  }) => Promise<boolean>;
  moderateReport: (
    reportId: string,
    status: UserReport["status"],
    adminNote?: string,
  ) => Promise<void>;
  blockUser: (targetId: string, targetName?: string) => Promise<boolean>;
  unblockUser: (targetId: string) => Promise<void>;

  // Verification Requests
  submitVerificationRequest: (params: {
    documentType: string;
    note: string;
    file?: File | null;
  }) => Promise<boolean>;
  reviewVerificationRequest: (
    requestId: string,
    decision: "approved" | "rejected",
    adminNote?: string,
  ) => Promise<void>;

  // Skill Assessments & Certificates
  recordSkillAssessment: (params: {
    skill: string;
    category?: string;
    difficulty?: SkillDifficulty;
    assessmentType?: "mcq" | "coding";
    correctCount: number;
    totalQuestions: number;
    durationSeconds: number;
  }) => Promise<{
    attempt: SkillAssessmentAttempt;
    certificate: CertificateRecord | null;
  } | null>;
  recordExamAttempt: (params: {
    gradeResult: ExamGradeResult;
    certificationTitle: string;
    verifiedSkills: string[];
    tabSwitchCount: number;
  }) => Promise<{
    attempt: SkillAssessmentAttempt;
    certificate: CertificateRecord | null;
    alreadyCertified: boolean;
  } | null>;
  verifyCertificateById: (certId: string) => Promise<CertificateRecord | null>;

  // Admin Moderation
  setStudentVerification: (
    studentId: string,
    verified: boolean,
  ) => Promise<void>;
  setBusinessVerification: (
    businessId: string,
    verified: boolean,
  ) => Promise<void>;
  setAccountSuspension: (
    role: "student" | "business",
    targetId: string,
    suspended: boolean,
  ) => Promise<void>;
  moderatePayment: (
    paymentId: string,
    status: PaymentRecord["status"],
  ) => Promise<void>;
  moderateReview: (reviewId: string, hidden: boolean) => Promise<void>;

  // Notifications
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Optional transactional email dispatch
  sendEmailIfConfigured: (
    to: string,
    subject: string,
    text: string,
  ) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [syncEpoch, setSyncEpoch] = useState(0);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    checked: false,
    connected: false,
    status: "checking",
    message: "Checking Firestore connection...",
  });

  const [serverConfig, setServerConfig] = useState<ServerConfig>({
    checked: false,
    geminiConfigured: false,
    razorpayConfigured: false,
    stripeConfigured: false,
    emailConfigured: false,
  });

  // Real Firestore collections (start empty — zero dummy records!)
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [savedStudents, setSavedStudents] = useState<SavedStudentRecord[]>([]);
  const [talentCollections, setTalentCollections] = useState<
    TalentCollection[]
  >([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<
    VerificationRequest[]
  >([]);
  const [skillAssessments, setSkillAssessments] = useState<
    SkillAssessmentAttempt[]
  >([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);

  // In-memory onboarding drafts (never used as auth/database replacement)
  const studentDraftsRef = useRef<
    Record<string, Partial<StudentOnboardingDraft>>
  >({});
  const businessDraftsRef = useRef<
    Record<string, Partial<BusinessOnboardingDraft>>
  >({});

  // Check backend config flags on mount
  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setServerConfig({
            checked: true,
            geminiConfigured: Boolean(data.geminiConfigured),
            razorpayConfigured: Boolean(data.razorpayConfigured),
            stripeConfigured: Boolean(data.stripeConfigured),
            emailConfigured: Boolean(data.emailConfigured),
          });
        } else {
          setServerConfig((prev) => ({ ...prev, checked: true }));
        }
      })
      .catch(() => setServerConfig((prev) => ({ ...prev, checked: true })));
  }, []);

  // Honest Firestore connectivity probe
  useEffect(() => {
    let active = true;
    testConnection().then((status) => {
      if (active) setConnectionStatus(status);
    });
    return () => {
      active = false;
    };
  }, [syncEpoch]);

  const sendEmailIfConfigured = useCallback(
    async (to: string, subject: string, text: string) => {
      if (!serverConfig.emailConfigured || !to) return;
      try {
        await fetch("/api/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to, subject, text }),
        });
      } catch {
        // Non-blocking notification email
      }
    },
    [serverConfig.emailConfigured],
  );

  // Persistent Firebase Auth initialization
  useEffect(() => {
    let unsubscribeAuth: Unsubscribe | undefined;
    let cancelled = false;

    (async () => {
      await authPersistenceReady;
      if (cancelled) return;
      unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
        setFirebaseUser(fbUser);
        if (!fbUser) {
          setCurrentUser(null);
          setAuthReady(true);
          return;
        }
        try {
          const userSnap = await getDoc(doc(db, "users", fbUser.uid));
          if (userSnap.exists()) {
            const acct = userSnap.data() as UserAccount;
            const mergedAcct: UserAccount = {
              ...acct,
              emailVerified: fbUser.emailVerified,
              notificationPrefs:
                acct.notificationPrefs || DEFAULT_NOTIFICATION_PREFS,
            };
            setCurrentUser(mergedAcct);
            // Update lastSeenAt best-effort
            updateDoc(doc(db, "users", fbUser.uid), {
              lastSeenAt: new Date().toISOString(),
              emailVerified: fbUser.emailVerified,
              updatedAt: new Date().toISOString(),
            }).catch(() => {});
          } else if (fbUser.email === ADMIN_EMAIL && fbUser.emailVerified) {
            const now = new Date().toISOString();
            setCurrentUser({
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName || "WAYPOINT Administrator",
              role: "admin",
              onboardingStatus: "completed",
              onboardingStep: 1,
              verified: true,
              emailVerified: true,
              status: "active",
              avatarUrl: fbUser.photoURL || undefined,
              notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
              createdAt: now,
              updatedAt: now,
            });
          } else {
            // Authenticated in Firebase Auth without a Firestore profile doc yet
            const now = new Date().toISOString();
            const fallbackUser: UserAccount = {
              uid: fbUser.uid,
              email: fbUser.email || "",
              displayName: fbUser.displayName || "WAYPOINT User",
              role: "student",
              onboardingStatus: "not_started",
              onboardingStep: 0,
              verified: false,
              emailVerified: fbUser.emailVerified,
              status: "active",
              avatarUrl: fbUser.photoURL || undefined,
              notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
              createdAt: now,
              updatedAt: now,
            };
            await setDoc(
              doc(db, "users", fbUser.uid),
              stripUndefined(fallbackUser),
            );
            setCurrentUser(fallbackUser);
          }
        } catch (err) {
          setDbError(
            formatReadableError(
              err,
              "Unable to load your user profile from Firestore.",
            ),
          );
        } finally {
          setAuthReady(true);
        }
      });
    })();

    return () => {
      cancelled = true;
      unsubscribeAuth?.();
    };
  }, [syncEpoch]);

  // Clear private collections immediately when signed out
  useEffect(() => {
    if (!currentUser) {
      setApplications([]);
      setAssignments([]);
      setMilestones([]);
      setSubmissions([]);
      setConversations([]);
      setNotifications([]);
      setPayments([]);
      setWithdrawals([]);
      setInvoices([]);
      setDisputes([]);
      setSavedStudents([]);
      setTalentCollections([]);
      setReports([]);
      setBlockedUsers([]);
      setVerificationRequests([]);
      setUsers([]);
    }
  }, [currentUser]);

  // Real-time Firestore onSnapshot listeners (bounded, cleaned up, honest error handling)
  useEffect(() => {
    if (!authReady) return;
    setLoadingData(true);
    const unsubs: Unsubscribe[] = [];
    const onErr = (label: string) => (err: unknown) => {
      const msg = formatReadableError(err, `Failed to sync ${label}.`);
      console.warn(`Firestore listener [${label}] error:`, err);
      setDbError(`${label}: ${msg}`);
    };

    const isAdmin = currentUser?.role === "admin";
    const uid = currentUser?.uid;

    // 1. Public marketplace projects
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "projects"), limit(150)),
          (snap) => {
            setProjects(
              snap.docs.map((d) => ({ ...(d.data() as Project), id: d.id })),
            );
            setLoadingData(false);
          },
          onErr("projects"),
        ),
      );
    } else {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "projects"),
            where("status", "in", ["open", "in_progress", "completed"]),
            limit(100),
          ),
          (snap) => {
            const pub = snap.docs.map((d) => ({
              ...(d.data() as Project),
              id: d.id,
            }));
            setProjects((prev) =>
              mergeById(
                prev.filter((p) => p.ownerId === uid),
                pub,
                (p) => p.id,
              ),
            );
            setLoadingData(false);
          },
          (err) => {
            onErr("projects")(err);
            setLoadingData(false);
          },
        ),
      );
      if (uid) {
        unsubs.push(
          onSnapshot(
            query(
              collection(db, "projects"),
              where("ownerId", "==", uid),
              limit(60),
            ),
            (snap) => {
              const mine = snap.docs.map((d) => ({
                ...(d.data() as Project),
                id: d.id,
              }));
              setProjects((prev) => mergeById(prev, mine, (p) => p.id));
            },
            onErr("my projects"),
          ),
        );
      }
    }

    // 2. Public student profiles (+ own profile)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "studentProfiles"), limit(150))
          : query(
              collection(db, "studentProfiles"),
              where("onboardingStatus", "==", "completed"),
              limit(100),
            ),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as StudentProfile),
            userId: d.id,
          }));
          setStudents((prev) =>
            isAdmin
              ? list
              : mergeById(
                  prev.filter((s) => s.userId === uid),
                  list,
                  (s) => s.userId,
                ),
          );
        },
        onErr("studentProfiles"),
      ),
    );
    if (uid && !isAdmin) {
      unsubs.push(
        onSnapshot(
          doc(db, "studentProfiles", uid),
          (snap) => {
            if (snap.exists()) {
              const me = {
                ...(snap.data() as StudentProfile),
                userId: snap.id,
              };
              setStudents((prev) => mergeById(prev, [me], (s) => s.userId));
            }
          },
          () => {},
        ),
      );
    }

    // 3. Public business profiles (+ own profile)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "businessProfiles"), limit(150))
          : query(
              collection(db, "businessProfiles"),
              where("onboardingStatus", "==", "completed"),
              limit(100),
            ),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as BusinessProfile),
            userId: d.id,
          }));
          setBusinesses((prev) =>
            isAdmin
              ? list
              : mergeById(
                  prev.filter((b) => b.userId === uid),
                  list,
                  (b) => b.userId,
                ),
          );
        },
        onErr("businessProfiles"),
      ),
    );
    if (uid && !isAdmin) {
      unsubs.push(
        onSnapshot(
          doc(db, "businessProfiles", uid),
          (snap) => {
            if (snap.exists()) {
              const me = {
                ...(snap.data() as BusinessProfile),
                userId: snap.id,
              };
              setBusinesses((prev) => mergeById(prev, [me], (b) => b.userId));
            }
          },
          () => {},
        ),
      );
    }

    // 4. Reviews (public non-hidden + admin all)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "reviews"), limit(150))
          : query(
              collection(db, "reviews"),
              where("hidden", "==", false),
              limit(100),
            ),
        (snap) => {
          setReviews(
            snap.docs.map((d) => ({ ...(d.data() as ReviewRecord), id: d.id })),
          );
        },
        onErr("reviews"),
      ),
    );

    // 5. Skill assessments (passed public + own attempts)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "skillAssessments"), limit(150))
          : query(
              collection(db, "skillAssessments"),
              where("passed", "==", true),
              limit(100),
            ),
        (snap) => {
          const passed = snap.docs.map((d) => ({
            ...(d.data() as SkillAssessmentAttempt),
            id: d.id,
          }));
          setSkillAssessments((prev) =>
            isAdmin
              ? passed
              : mergeById(
                  prev.filter((a) => a.userId === uid),
                  passed,
                  (a) => a.id,
                ),
          );
        },
        onErr("skillAssessments"),
      ),
    );
    if (uid && !isAdmin) {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "skillAssessments"),
            where("userId", "==", uid),
            limit(60),
          ),
          (snap) => {
            const mine = snap.docs.map((d) => ({
              ...(d.data() as SkillAssessmentAttempt),
              id: d.id,
            }));
            setSkillAssessments((prev) => mergeById(prev, mine, (a) => a.id));
          },
          onErr("my skillAssessments"),
        ),
      );
    }

    // 6. Achievements (public)
    unsubs.push(
      onSnapshot(
        query(collection(db, "achievements"), limit(120)),
        (snap) => {
          setAchievements(
            snap.docs.map((d) => ({
              ...(d.data() as AchievementRecord),
              id: d.id,
            })),
          );
        },
        onErr("achievements"),
      ),
    );

    // 6b. Verified Certificates (public, zero PII)
    unsubs.push(
      onSnapshot(
        query(
          collection(db, "certificates"),
          where("userId", "==", currentUser.uid),
          limit(150),
        ),
        (snap) => {
          setCertificates(
            snap.docs.map((d) => ({
              ...(d.data() as CertificateRecord),
              id: d.id,
            })),
          );
        },
        onErr("certificates"),
      ),
    );

    // 7. Activity Logs (GitHub heatmap — public + own + admin)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "activityLogs"), limit(300))
          : query(
              collection(db, "activityLogs"),
              where("visibility", "==", "public"),
              limit(250),
            ),
        (snap) => {
          const pub = snap.docs.map((d) => ({
            ...(d.data() as ActivityLogRecord),
            id: d.id,
          }));
          setActivityLogs((prev) =>
            isAdmin
              ? pub
              : mergeById(
                  prev.filter((l) => l.userId === uid),
                  pub,
                  (l) => l.id,
                ),
          );
        },
        onErr("activityLogs"),
      ),
    );
    if (uid && !isAdmin) {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "activityLogs"),
            where("userId", "==", uid),
            limit(250),
          ),
          (snap) => {
            const mine = snap.docs.map((d) => ({
              ...(d.data() as ActivityLogRecord),
              id: d.id,
            }));
            setActivityLogs((prev) => mergeById(prev, mine, (l) => l.id));
          },
          onErr("my activityLogs"),
        ),
      );
    }

    if (!uid) {
      return () => unsubs.forEach((u) => u());
    }

    // Authenticated user-scoped listeners
    const roleField =
      currentUser?.role === "business" ? "businessId" : "studentId";

    // Applications
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "applications"), limit(150))
          : query(
              collection(db, "applications"),
              where(roleField, "==", uid),
              limit(100),
            ),
        (snap) =>
          setApplications(
            snap.docs.map((d) => ({ ...(d.data() as Application), id: d.id })),
          ),
        onErr("applications"),
      ),
    );

    // Assignments
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "assignments"), limit(150))
          : query(
              collection(db, "assignments"),
              where(roleField, "==", uid),
              limit(100),
            ),
        (snap) =>
          setAssignments(
            snap.docs.map((d) => ({ ...(d.data() as Assignment), id: d.id })),
          ),
        onErr("assignments"),
      ),
    );

    // Milestones (normalized)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "milestones"), limit(200))
          : query(
              collection(db, "milestones"),
              where(roleField, "==", uid),
              limit(150),
            ),
        (snap) =>
          setMilestones(
            snap.docs.map((d) => ({ ...(d.data() as Milestone), id: d.id })),
          ),
        onErr("milestones"),
      ),
    );

    // Submissions
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "submissions"), limit(150))
          : query(
              collection(db, "submissions"),
              where(roleField, "==", uid),
              limit(100),
            ),
        (snap) =>
          setSubmissions(
            snap.docs.map((d) => ({
              ...(d.data() as SubmissionRecord),
              id: d.id,
            })),
          ),
        onErr("submissions"),
      ),
    );

    // Conversations
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "conversations"), limit(100))
          : query(
              collection(db, "conversations"),
              where("participantIds", "array-contains", uid),
              limit(60),
            ),
        (snap) =>
          setConversations(
            snap.docs.map((d) => ({ ...(d.data() as Conversation), id: d.id })),
          ),
        onErr("conversations"),
      ),
    );

    // Notifications
    unsubs.push(
      onSnapshot(
        query(
          collection(db, "notifications"),
          where("userId", "==", uid),
          limit(80),
        ),
        (snap) => {
          const items = snap.docs.map((d) => ({
            ...(d.data() as NotificationItem),
            id: d.id,
          }));
          items.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
          setNotifications(items);
        },
        onErr("notifications"),
      ),
    );

    // Transactions (Payments)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "transactions"), limit(200))
          : query(
              collection(db, "transactions"),
              where(roleField, "==", uid),
              limit(120),
            ),
        (snap) =>
          setPayments(
            snap.docs.map((d) => ({
              ...(d.data() as PaymentRecord),
              id: d.id,
            })),
          ),
        onErr("transactions"),
      ),
    );

    // Invoices
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "invoices"), limit(200))
          : query(
              collection(db, "invoices"),
              where(roleField, "==", uid),
              limit(120),
            ),
        (snap) =>
          setInvoices(
            snap.docs.map((d) => ({
              ...(d.data() as InvoiceRecord),
              id: d.id,
            })),
          ),
        onErr("invoices"),
      ),
    );

    // Withdrawals
    if (isAdmin || currentUser?.role === "student") {
      unsubs.push(
        onSnapshot(
          isAdmin
            ? query(collection(db, "withdrawals"), limit(100))
            : query(
                collection(db, "withdrawals"),
                where("studentId", "==", uid),
                limit(60),
              ),
          (snap) =>
            setWithdrawals(
              snap.docs.map((d) => ({
                ...(d.data() as WithdrawalRequest),
                id: d.id,
              })),
            ),
          onErr("withdrawals"),
        ),
      );
    }

    // Disputes
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "disputes"), limit(100))
          : query(
              collection(db, "disputes"),
              where(roleField, "==", uid),
              limit(60),
            ),
        (snap) =>
          setDisputes(
            snap.docs.map((d) => ({
              ...(d.data() as DisputeRecord),
              id: d.id,
            })),
          ),
        onErr("disputes"),
      ),
    );

    // Saved students & Talent collections
    if (isAdmin || currentUser?.role === "business") {
      unsubs.push(
        onSnapshot(
          isAdmin
            ? query(collection(db, "savedStudents"), limit(100))
            : query(
                collection(db, "savedStudents"),
                where("businessId", "==", uid),
                limit(100),
              ),
          (snap) =>
            setSavedStudents(
              snap.docs.map((d) => ({
                ...(d.data() as SavedStudentRecord),
                id: d.id,
              })),
            ),
          onErr("savedStudents"),
        ),
      );
      unsubs.push(
        onSnapshot(
          isAdmin
            ? query(collection(db, "talentCollections"), limit(60))
            : query(
                collection(db, "talentCollections"),
                where("businessId", "==", uid),
                limit(40),
              ),
          (snap) =>
            setTalentCollections(
              snap.docs.map((d) => ({
                ...(d.data() as TalentCollection),
                id: d.id,
              })),
            ),
          onErr("talentCollections"),
        ),
      );
    }

    // Safety reports
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "reports"), limit(120))
          : query(
              collection(db, "reports"),
              where("reporterId", "==", uid),
              limit(40),
            ),
        (snap) =>
          setReports(
            snap.docs.map((d) => ({ ...(d.data() as UserReport), id: d.id })),
          ),
        onErr("reports"),
      ),
    );

    // Blocked users (blocker OR blocked)
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "blockedUsers"), limit(120))
          : query(
              collection(db, "blockedUsers"),
              where("blockerId", "==", uid),
              limit(60),
            ),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as BlockedUserRecord),
            id: d.id,
          }));
          setBlockedUsers((prev) =>
            isAdmin
              ? list
              : mergeById(
                  prev.filter((b) => b.blockedId === uid),
                  list,
                  (b) => b.id,
                ),
          );
        },
        onErr("blockedUsers"),
      ),
    );
    if (!isAdmin) {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, "blockedUsers"),
            where("blockedId", "==", uid),
            limit(60),
          ),
          (snap) => {
            const list = snap.docs.map((d) => ({
              ...(d.data() as BlockedUserRecord),
              id: d.id,
            }));
            setBlockedUsers((prev) => mergeById(prev, list, (b) => b.id));
          },
          onErr("blockedBy"),
        ),
      );
    }

    // Verification Requests
    unsubs.push(
      onSnapshot(
        isAdmin
          ? query(collection(db, "verificationRequests"), limit(120))
          : query(
              collection(db, "verificationRequests"),
              where("userId", "==", uid),
              limit(20),
            ),
        (snap) =>
          setVerificationRequests(
            snap.docs.map((d) => ({
              ...(d.data() as VerificationRequest),
              id: d.id,
            })),
          ),
        onErr("verificationRequests"),
      ),
    );

    // Admin users directory
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "users"), limit(150)),
          (snap) =>
            setUsers(
              snap.docs.map((d) => ({
                ...(d.data() as UserAccount),
                uid: d.id,
              })),
            ),
          onErr("users"),
        ),
      );
    } else {
      setUsers([currentUser]);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, currentUser?.uid, currentUser?.role, syncEpoch]);

  // Internal helper: write genuine notification
  const createNotificationDoc = async (
    targetUserId: string,
    title: string,
    message: string,
    type: NotificationItem["type"],
    linkView?: string,
  ) => {
    if (!currentUser || !targetUserId) return;
    const id = safeId("ntf");
    const payload: NotificationItem = {
      id,
      userId: targetUserId,
      senderId: currentUser.uid,
      title: title.slice(0, 120),
      message: message.slice(0, 500),
      type,
      read: false,
      linkView,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, "notifications", id), stripUndefined(payload)).catch(
      (err) => {
        console.warn("Notification write skipped:", err);
      },
    );
  };

  // Internal helper: write genuine contribution activity log
  const logActivity = async (params: {
    userId?: string;
    actorName?: string;
    type: ContributionActivityType;
    label: string;
    relatedProjectId?: string;
    relatedEntityId?: string;
    visibility?: "public" | "private";
    validContribution?: boolean;
  }) => {
    if (!currentUser) return;
    const id = safeId("actlog");
    const ts = new Date().toISOString();
    const record: ActivityLogRecord = {
      id,
      userId: params.userId || currentUser.uid,
      actorName: params.actorName || currentUser.displayName,
      type: params.type,
      label: params.label.slice(0, 240),
      relatedProjectId: params.relatedProjectId,
      relatedEntityId: params.relatedEntityId,
      visibility: params.visibility || "public",
      validContribution: params.validContribution ?? true,
      dateKey: todayDateKey(ts),
      timestamp: ts,
    };
    await setDoc(doc(db, "activityLogs", id), stripUndefined(record)).catch(
      (err) => {
        console.warn("Activity log write skipped:", err);
      },
    );
  };

  // Internal helper: persist student reputation snapshot
  const refreshStudentReputation = async (studentId: string) => {
    if (!currentUser) return;
    if (currentUser.uid !== studentId && currentUser.role !== "admin") return;
    const breakdown = calculateStudentReputation(
      studentId,
      assignments,
      reviews,
      skillAssessments,
      disputes,
    );
    await setDoc(
      doc(db, "reputation", studentId),
      stripUndefined({
        userId: studentId,
        overallScore: breakdown.overallScore,
        completedProjects: breakdown.completedProjects,
        averageRating: breakdown.averageRating,
        onTimeRate: breakdown.onTimeRate,
        verifiedSkillsCount: breakdown.verifiedSkillsCount,
        disputeCount: breakdown.disputeCount,
        repeatHires: breakdown.repeatHires,
        updatedAt: new Date().toISOString(),
      }),
    ).catch(() => {});
  };

  // --- AUTH ACTIONS ---

  const signInWithGoogle = async (
    intendedRole: "student" | "business" | "admin",
  ): Promise<UserAccount | null> => {
    try {
      await authPersistenceReady;
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const userRef = doc(db, "users", fbUser.uid);
      const snap = await getDoc(userRef);
      const now = new Date().toISOString();

      let account: UserAccount;
      if (snap.exists()) {
        account = {
          ...(snap.data() as UserAccount),
          emailVerified: fbUser.emailVerified,
        };
      } else if (fbUser.email === ADMIN_EMAIL && fbUser.emailVerified) {
        account = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || "WAYPOINT Administrator",
          role: "admin",
          onboardingStatus: "completed",
          onboardingStep: 1,
          verified: true,
          emailVerified: true,
          status: "active",
          avatarUrl: fbUser.photoURL || undefined,
          notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
          createdAt: now,
          updatedAt: now,
        };
      } else {
        const safeRole: "student" | "business" =
          intendedRole === "business" ? "business" : "student";
        account = {
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName: fbUser.displayName || "WAYPOINT Member",
          role: safeRole,
          onboardingStatus: "not_started",
          onboardingStep: 0,
          verified: false,
          emailVerified: fbUser.emailVerified,
          status: "active",
          avatarUrl: fbUser.photoURL || undefined,
          notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(userRef, stripUndefined(account));
      }

      if (account.status === "suspended") {
        await firebaseSignOut(auth);
        toast.error(
          "This account has been suspended. Contact WAYPOINT support.",
        );
        return null;
      }

      setCurrentUser(account);
      toast.success(`Signed in as ${account.displayName}`);
      return account;
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      if (!raw.includes("popup-closed-by-user")) {
        toast.error(
          formatReadableError(err, "Google Sign-In could not complete."),
        );
      }
      return null;
    }
  };

  const registerWithEmailPassword = async (params: {
    role: "student" | "business";
    email: string;
    password: string;
    name: string;
  }): Promise<UserAccount | null> => {
    try {
      await authPersistenceReady;
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim().toLowerCase(),
        params.password,
      );
      const fbUser = cred.user;
      await updateProfile(fbUser, { displayName: params.name.trim() }).catch(
        () => {},
      );
      await sendEmailVerification(fbUser).catch(() => {});

      const now = new Date().toISOString();
      const account: UserAccount = {
        uid: fbUser.uid,
        email: params.email.trim().toLowerCase(),
        displayName: params.name.trim(),
        role: params.role,
        onboardingStatus: "not_started",
        onboardingStep: 0,
        verified: false,
        emailVerified: fbUser.emailVerified,
        status: "active",
        notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, "users", fbUser.uid), stripUndefined(account));
      setCurrentUser(account);
      toast.success(
        "Account created. Verification email sent — please check your inbox.",
      );
      return account;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not create account."));
      return null;
    }
  };

  const signInWithEmailPassword = async (
    email: string,
    password: string,
  ): Promise<UserAccount | null> => {
    try {
      await authPersistenceReady;
      const cred = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password,
      );
      const fbUser = cred.user;
      const snap = await getDoc(doc(db, "users", fbUser.uid));
      let account: UserAccount;
      if (snap.exists()) {
        account = {
          ...(snap.data() as UserAccount),
          emailVerified: fbUser.emailVerified,
        };
      } else if (fbUser.email === ADMIN_EMAIL && fbUser.emailVerified) {
        const now = new Date().toISOString();
        account = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || "WAYPOINT Administrator",
          role: "admin",
          onboardingStatus: "completed",
          onboardingStep: 1,
          verified: true,
          emailVerified: true,
          status: "active",
          notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
          createdAt: now,
          updatedAt: now,
        };
      } else {
        throw new Error("Account profile document not found in Firestore.");
      }
      if (account.status === "suspended") {
        await firebaseSignOut(auth);
        toast.error(
          "This account has been suspended. Contact WAYPOINT support.",
        );
        return null;
      }
      setCurrentUser(account);
      toast.success(`Welcome back, ${account.displayName}`);
      return account;
    } catch (err) {
      toast.error(formatReadableError(err, "Sign-in failed."));
      return null;
    }
  };

  const sendPasswordReset = async (email: string): Promise<boolean> => {
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      toast.success("Password reset link sent to your email address.");
      return true;
    } catch (err) {
      toast.error(
        formatReadableError(err, "Unable to send password reset email."),
      );
      return false;
    }
  };

  const resendEmailVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      toast.success(
        "Verification email sent. Check your inbox and spam folder.",
      );
      return true;
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not resend verification email."),
      );
      return false;
    }
  };

  const refreshAuthUser = async (): Promise<void> => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const verified = auth.currentUser.emailVerified;
    setCurrentUser((prev) =>
      prev ? { ...prev, emailVerified: verified } : prev,
    );
    if (verified) {
      updateDoc(doc(db, "users", auth.currentUser.uid), {
        emailVerified: true,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
      toast.success("Email verified successfully.");
    } else {
      toast.info(
        "Email is not verified yet. Click the link in your inbox first.",
      );
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth);
      setCurrentUser(null);
      setFirebaseUser(null);
      window.location.hash = "";
      toast.success("Signed out of WAYPOINT");
    } catch (err) {
      toast.error(formatReadableError(err, "Sign-out failed."));
    }
  };

  const updateNotificationPrefs = async (prefs: NotificationPrefs) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        notificationPrefs: prefs,
        updatedAt: new Date().toISOString(),
      });
      setCurrentUser((prev) =>
        prev ? { ...prev, notificationPrefs: prefs } : prev,
      );
      toast.success("Notification preferences saved");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not save preferences."));
    }
  };

  // --- ONBOARDING ---

  const getStudentDraft = (uid: string) => studentDraftsRef.current[uid] || {};
  const saveStudentDraft = (
    uid: string,
    draft: Partial<StudentOnboardingDraft>,
    step: number,
  ) => {
    studentDraftsRef.current[uid] = {
      ...(studentDraftsRef.current[uid] || {}),
      ...draft,
    };
    setCurrentUser((prev) =>
      prev && prev.uid === uid
        ? {
            ...prev,
            onboardingStatus:
              prev.onboardingStatus === "completed"
                ? "completed"
                : "in_progress",
            onboardingStep: step,
          }
        : prev,
    );
    updateDoc(doc(db, "users", uid), {
      onboardingStatus:
        currentUser?.onboardingStatus === "completed"
          ? "completed"
          : "in_progress",
      onboardingStep: step,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});
  };

  const completeStudentOnboarding = async (
    uid: string,
    draft: StudentOnboardingDraft,
  ) => {
    const now = new Date().toISOString();
    const finalEducation =
      draft.educationLevel === "Other" && draft.customEducationLevel?.trim()
        ? draft.customEducationLevel.trim()
        : draft.educationLevel;
    const finalSpec =
      draft.specialisation === "Other" && draft.customSpecialisation?.trim()
        ? draft.customSpecialisation.trim()
        : draft.specialisation;

    const profile: StudentProfile = {
      userId: uid,
      fullName: draft.fullName.trim(),
      college: draft.college.trim(),
      location: draft.location?.trim() || "",
      educationLevel: finalEducation,
      specialisation: finalSpec,
      academicYear: draft.academicYear,
      graduationYear: draft.graduationYear,
      skills: draft.skills.slice(0, 30),
      verifiedSkills: [],
      interests: [],
      preferredCategories: [],
      experienceLevel: draft.experienceLevel,
      portfolioTypes: draft.portfolioTypes.slice(0, 12),
      portfolioLinks: draft.portfolioLinks || {},
      portfolioProjects: [],
      workPreference: draft.workPreference,
      availability: draft.availability,
      bio: `${draft.academicYear} ${finalEducation} student in ${finalSpec} at ${draft.college.trim()}.`,
      rating: 0,
      reviewCount: 0,
      completedProjects: 0,
      onTimeRate: 0,
      totalEarned: 0,
      reputationScore: 0,
      verified: false,
      status: "active",
      onboardingStatus: "completed",
      visibility: {
        heatmapPublic: true,
        portfolioPublic: true,
        reviewsPublic: true,
        earningsPrivate: true,
      },
      createdAt: now,
      updatedAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "studentProfiles", uid), stripUndefined(profile));
      batch.update(doc(db, "users", uid), {
        displayName: profile.fullName,
        phone: draft.phone.trim(),
        countryCode: "+91",
        onboardingStatus: "completed",
        onboardingStep: 12,
        updatedAt: now,
      });
      await batch.commit();
      setCurrentUser((prev) =>
        prev && prev.uid === uid
          ? {
              ...prev,
              displayName: profile.fullName,
              phone: draft.phone.trim(),
              countryCode: "+91",
              onboardingStatus: "completed",
              onboardingStep: 12,
              updatedAt: now,
            }
          : prev,
      );
      setStudents((prev) => mergeById(prev, [profile], (s) => s.userId));
      await createNotificationDoc(
        uid,
        "Welcome to WAYPOINT",
        "Your student profile is live in Firestore. Explore paid projects matched to your skills.",
        "verification",
        "explore",
      );
      toast.success("Your WAYPOINT student profile is live.");
    } catch (err) {
      toast.error(formatReadableError(err, "Failed to save student profile."));
      throw err;
    }
  };

  const getBusinessDraft = (uid: string) =>
    businessDraftsRef.current[uid] || {};
  const saveBusinessDraft = (
    uid: string,
    draft: Partial<BusinessOnboardingDraft>,
    step: number,
  ) => {
    businessDraftsRef.current[uid] = {
      ...(businessDraftsRef.current[uid] || {}),
      ...draft,
    };
    setCurrentUser((prev) =>
      prev && prev.uid === uid
        ? {
            ...prev,
            onboardingStatus:
              prev.onboardingStatus === "completed"
                ? "completed"
                : "in_progress",
            onboardingStep: step,
          }
        : prev,
    );
    updateDoc(doc(db, "users", uid), {
      onboardingStatus:
        currentUser?.onboardingStatus === "completed"
          ? "completed"
          : "in_progress",
      onboardingStep: step,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});
  };

  const completeBusinessOnboarding = async (
    uid: string,
    draft: BusinessOnboardingDraft,
  ) => {
    const now = new Date().toISOString();
    const finalIndustry =
      draft.industry === "Other" && draft.customIndustry?.trim()
        ? draft.customIndustry.trim()
        : draft.industry;

    const profile: BusinessProfile = {
      userId: uid,
      businessName: draft.businessName.trim(),
      industry: finalIndustry,
      website: draft.website.trim(),
      location: draft.location.trim(),
      contactPerson: draft.contactPerson.trim(),
      talentTypes: draft.talentTypes.slice(0, 20),
      orgSize: draft.orgSize,
      description: `${draft.businessName.trim()} is a ${draft.orgSize.toLowerCase()} team in ${finalIndustry} based in ${draft.location.trim()}.`,
      rating: 0,
      reviewCount: 0,
      verified: false,
      status: "active",
      onboardingStatus: "completed",
      createdAt: now,
      updatedAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "businessProfiles", uid), stripUndefined(profile));
      batch.update(doc(db, "users", uid), {
        displayName: profile.contactPerson,
        onboardingStatus: "completed",
        onboardingStep: 7,
        updatedAt: now,
      });
      await batch.commit();
      setCurrentUser((prev) =>
        prev && prev.uid === uid
          ? {
              ...prev,
              displayName: profile.contactPerson,
              onboardingStatus: "completed",
              onboardingStep: 7,
              updatedAt: now,
            }
          : prev,
      );
      setBusinesses((prev) => mergeById(prev, [profile], (b) => b.userId));
      toast.success("Your business workspace is live.");
    } catch (err) {
      toast.error(formatReadableError(err, "Failed to save business profile."));
      throw err;
    }
  };

  // --- PROFILE & PORTFOLIO ---

  const updateStudentProfile = async (
    uid: string,
    patch: Partial<StudentProfile>,
  ) => {
    const now = new Date().toISOString();
    const safePatch: Record<string, unknown> = { ...patch, updatedAt: now };
    delete safePatch.userId;
    delete safePatch.verified;
    delete safePatch.status;
    delete safePatch.rating;
    delete safePatch.reviewCount;
    delete safePatch.completedProjects;
    delete safePatch.totalEarned;
    delete safePatch.onTimeRate;
    delete safePatch.reputationScore;
    delete safePatch.createdAt;
    try {
      await updateDoc(
        doc(db, "studentProfiles", uid),
        stripUndefined(safePatch),
      );
      if (patch.fullName) {
        await updateDoc(doc(db, "users", uid), {
          displayName: patch.fullName,
          updatedAt: now,
        }).catch(() => {});
        setCurrentUser((prev) =>
          prev && prev.uid === uid
            ? { ...prev, displayName: patch.fullName! }
            : prev,
        );
      }
      toast.success("Profile saved to Firestore");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update profile."));
    }
  };

  const updateBusinessProfile = async (
    uid: string,
    patch: Partial<BusinessProfile>,
  ) => {
    const now = new Date().toISOString();
    const safePatch: Record<string, unknown> = { ...patch, updatedAt: now };
    delete safePatch.userId;
    delete safePatch.verified;
    delete safePatch.status;
    delete safePatch.rating;
    delete safePatch.reviewCount;
    delete safePatch.createdAt;
    try {
      await updateDoc(
        doc(db, "businessProfiles", uid),
        stripUndefined(safePatch),
      );
      toast.success("Business profile saved to Firestore");
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not update business profile."),
      );
    }
  };

  const uploadAvatar = async (file: File): Promise<string | null> => {
    if (!currentUser) return null;
    try {
      const uploaded = await uploadStorageFile(
        `avatars/${currentUser.uid}`,
        file,
        5 * 1024 * 1024,
      );
      const now = new Date().toISOString();
      await updateDoc(doc(db, "users", currentUser.uid), {
        avatarUrl: uploaded.url,
        updatedAt: now,
      });
      if (currentUser.role === "student") {
        await updateDoc(doc(db, "studentProfiles", currentUser.uid), {
          avatarUrl: uploaded.url,
          updatedAt: now,
        });
      } else if (currentUser.role === "business") {
        await updateDoc(doc(db, "businessProfiles", currentUser.uid), {
          logoUrl: uploaded.url,
          updatedAt: now,
        });
      }
      setCurrentUser((prev) =>
        prev ? { ...prev, avatarUrl: uploaded.url } : prev,
      );
      toast.success("Avatar uploaded");
      return uploaded.url;
    } catch (err) {
      toast.error(
        formatReadableError(
          err,
          "Avatar upload failed. Confirm Firebase Storage is enabled.",
        ),
      );
      return null;
    }
  };

  const addPortfolioProject = async (
    item: Omit<PortfolioProjectItem, "id" | "createdAt">,
  ) => {
    if (!currentUser || currentUser.role !== "student") return;
    const stu = students.find((s) => s.userId === currentUser.uid);
    const newItem: PortfolioProjectItem = {
      ...item,
      id: safeId("pf"),
      createdAt: new Date().toISOString(),
    };
    const nextList = [newItem, ...(stu?.portfolioProjects || [])].slice(0, 30);
    await updateStudentProfile(currentUser.uid, {
      portfolioProjects: nextList,
    });
    if (newItem.isPublic) {
      await logActivity({
        type: "portfolio_published",
        label: `Published portfolio work: ${newItem.title}`,
        relatedEntityId: newItem.id,
        visibility:
          stu?.visibility?.heatmapPublic === false ? "private" : "public",
      });
    }
  };

  const removePortfolioProject = async (portfolioId: string) => {
    if (!currentUser || currentUser.role !== "student") return;
    const stu = students.find((s) => s.userId === currentUser.uid);
    const nextList = (stu?.portfolioProjects || []).filter(
      (p) => p.id !== portfolioId,
    );
    await updateStudentProfile(currentUser.uid, {
      portfolioProjects: nextList,
    });
  };

  const toggleActivityVisibility = async (
    logId: string,
    visibility: "public" | "private",
  ) => {
    try {
      await updateDoc(doc(db, "activityLogs", logId), { visibility });
      toast.success(`Activity set to ${visibility}`);
    } catch (err) {
      toast.error(
        formatReadableError(err, "Unable to update activity visibility."),
      );
    }
  };

  // --- PROJECTS ---

  const createProject = async (
    input: Omit<
      Project,
      "id" | "applicantsCount" | "bidsCount" | "createdAt" | "updatedAt"
    >,
  ): Promise<Project | null> => {
    if (!currentUser) return null;
    const now = new Date().toISOString();
    const id = safeId("prj");
    const project: Project = {
      ...input,
      id,
      ownerId: currentUser.uid,
      applicantsCount: 0,
      bidsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "projects", id), stripUndefined(project));
      toast.success(
        project.status === "draft"
          ? "Project saved as draft in Firestore"
          : "Project published live to marketplace",
      );
      return project;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not publish project."));
      return null;
    }
  };

  const updateProjectStatus = async (
    projectId: string,
    status: ProjectStatus,
  ) => {
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, "projects", projectId), {
        status,
        updatedAt: now,
      });
      if (currentUser?.role === "admin") {
        const target = projects.find((p) => p.id === projectId);
        await logActivity({
          type: "admin_action",
          label: `Project "${target?.title || projectId}" status changed to ${status}`,
          relatedProjectId: projectId,
          visibility: "private",
          validContribution: false,
        });
      }
      toast.success(`Project status updated to ${status.replace(/_/g, " ")}`);
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update project status."));
    }
  };

  const updateProject = async (projectId: string, patch: Partial<Project>) => {
    const safePatch: Record<string, unknown> = {
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    delete safePatch.id;
    delete safePatch.ownerId;
    delete safePatch.createdAt;
    try {
      await updateDoc(
        doc(db, "projects", projectId),
        stripUndefined(safePatch),
      );
      toast.success("Project updated");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update project."));
    }
  };

  const deleteProject = async (projectId: string) => {
    try {
      await deleteDoc(doc(db, "projects", projectId));
      toast.success("Project deleted");
    } catch (err) {
      toast.error(
        formatReadableError(
          err,
          "Only draft/closed projects can be deleted by owners.",
        ),
      );
    }
  };

  // --- APPLICATIONS & OPEN BIDDING ---

  const submitApplication = async (params: {
    projectId: string;
    proposal: string;
    portfolioLink: string;
    estimatedDays: number;
    proposedPrice?: number;
    isBid?: boolean;
    roleName?: string;
  }): Promise<boolean> => {
    if (!currentUser || currentUser.role !== "student") return false;
    const project = projects.find((p) => p.id === params.projectId);
    const student = students.find((s) => s.userId === currentUser.uid);
    if (!project) return false;

    const appId = `app_${project.id}_${currentUser.uid}`;
    const now = new Date().toISOString();
    const isBid = Boolean(params.isBid || project.biddingEnabled);
    const proposedPrice =
      params.proposedPrice !== undefined &&
      Number.isFinite(params.proposedPrice)
        ? Math.max(0, Number(params.proposedPrice))
        : project.budget;

    const appDoc: Application = {
      id: appId,
      projectId: project.id,
      projectTitle: project.title,
      businessId: project.ownerId,
      businessName: project.businessName,
      studentId: currentUser.uid,
      studentName: student?.fullName || currentUser.displayName,
      studentCollege: student?.college || "Student",
      studentYear: student?.academicYear || "",
      studentSkills: (student?.skills || []).slice(0, 12),
      studentRating: student?.rating || 0,
      studentVerified: Boolean(student?.verified),
      proposal: params.proposal.trim(),
      portfolioLink: params.portfolioLink.trim(),
      estimatedDays: Math.max(
        1,
        Math.min(365, Number(params.estimatedDays) || 7),
      ),
      proposedPrice,
      isBid,
      roleName: params.roleName?.trim() || undefined,
      bidHistory: [
        {
          at: now,
          actor: "student",
          note: isBid ? "Initial bid submitted" : "Application submitted",
          proposedPrice,
          estimatedDays: Math.max(1, Number(params.estimatedDays) || 7),
        },
      ],
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    };

    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "applications", appId);
        const existing = await tx.get(ref);
        if (
          existing.exists() &&
          (existing.data() as Application).status !== "withdrawn"
        ) {
          throw new Error("DUPLICATE_APP");
        }
        tx.set(ref, stripUndefined(appDoc));
      });
      await createNotificationDoc(
        project.ownerId,
        isBid ? "New Bid Submitted" : "New Application Received",
        `${appDoc.studentName} ${isBid ? `bid ₹${proposedPrice.toLocaleString("en-IN")}` : "applied"} on ${project.title}.`,
        isBid ? "bid" : "application",
        "applications",
      );
      await logActivity({
        type: isBid ? "bid_submitted" : "project_applied",
        label: `${isBid ? "Submitted bid" : "Applied"} on "${project.title}"`,
        relatedProjectId: project.id,
        relatedEntityId: appId,
        visibility:
          student?.visibility?.heatmapPublic === false ? "private" : "public",
      });
      toast.success(
        isBid
          ? "Bid submitted to business"
          : "Application submitted successfully",
      );
      return true;
    } catch (err) {
      if (err instanceof Error && err.message === "DUPLICATE_APP") {
        toast.error(
          "You have already submitted an active application or bid for this project.",
        );
      } else {
        toast.error(formatReadableError(err, "Could not submit application."));
      }
      return false;
    }
  };

  const updateBid = async (params: {
    appId: string;
    proposal?: string;
    proposedPrice?: number;
    estimatedDays?: number;
    portfolioLink?: string;
    note?: string;
  }): Promise<boolean> => {
    if (!currentUser || currentUser.role !== "student") return false;
    const app = applications.find((a) => a.id === params.appId);
    if (!app) return false;
    if (
      app.status === "accepted" ||
      app.status === "rejected" ||
      app.status === "withdrawn"
    ) {
      toast.error("This bid can no longer be edited.");
      return false;
    }
    const now = new Date().toISOString();
    const nextPrice =
      params.proposedPrice !== undefined
        ? Math.max(0, params.proposedPrice)
        : app.proposedPrice;
    const nextDays =
      params.estimatedDays !== undefined
        ? Math.max(1, params.estimatedDays)
        : app.estimatedDays;
    const nextHistory = [
      ...(app.bidHistory || []),
      {
        at: now,
        actor: "student" as const,
        note: params.note?.trim() || "Updated bid terms",
        proposedPrice: nextPrice,
        estimatedDays: nextDays,
      },
    ].slice(-25);

    try {
      await updateDoc(
        doc(db, "applications", params.appId),
        stripUndefined({
          proposal: params.proposal?.trim() ?? app.proposal,
          portfolioLink: params.portfolioLink?.trim() ?? app.portfolioLink,
          proposedPrice: nextPrice,
          estimatedDays: nextDays,
          bidHistory: nextHistory,
          updatedAt: now,
        }),
      );
      await createNotificationDoc(
        app.businessId,
        "Bid Updated",
        `${app.studentName} updated their bid for ${app.projectTitle} (₹${(nextPrice || 0).toLocaleString("en-IN")}, ${nextDays} days).`,
        "bid",
        "applications",
      );
      toast.success("Bid updated");
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update bid."));
      return false;
    }
  };

  const withdrawApplication = async (appId: string) => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, "applications", appId), {
        status: "withdrawn",
        updatedAt: now,
      });
      toast.success("Application withdrawn");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not withdraw application."));
    }
  };

  const updateApplicationStatus = async (
    appId: string,
    status: ApplicationStatus,
    negotiationNote?: string,
  ) => {
    const app = applications.find((a) => a.id === appId);
    if (!app) return;
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status, updatedAt: now };
    if (negotiationNote?.trim()) {
      patch.negotiationNote = negotiationNote.trim();
      patch.bidHistory = [
        ...(app.bidHistory || []),
        { at: now, actor: "business", note: negotiationNote.trim() },
      ].slice(-25);
    }
    try {
      await updateDoc(doc(db, "applications", appId), stripUndefined(patch));
      await createNotificationDoc(
        app.studentId,
        `Application ${status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`,
        negotiationNote?.trim()
          ? `${app.businessName} sent a note on ${app.projectTitle}: "${negotiationNote.trim().slice(0, 120)}"`
          : `Your application for ${app.projectTitle} is now ${status.replace(/_/g, " ")}.`,
        status === "negotiating" ? "bid" : "application",
        "applications",
      );
      toast.success(`Application marked as ${status.replace(/_/g, " ")}`);
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not update application status."),
      );
    }
  };

  const hireApplicant = async (params: {
    appId: string;
    agreedBudget: number;
    deadline: string;
    roleName?: string;
    milestones: {
      title: string;
      description: string;
      amount: number;
      dueDate: string;
    }[];
  }): Promise<Assignment | null> => {
    const app = applications.find((a) => a.id === params.appId);
    const project = app
      ? projects.find((p) => p.id === app.projectId)
      : undefined;
    if (!app || !project || !currentUser) return null;

    // Prevent duplicate role assignment in multi-student projects
    const chosenRole = params.roleName || app.roleName;
    if (project.isTeamProject && chosenRole && project.teamRoles) {
      const slot = project.teamRoles.find((r) => r.roleName === chosenRole);
      if (slot?.assignedStudentId && slot.assignedStudentId !== app.studentId) {
        toast.error(
          `The role "${chosenRole}" is already assigned to ${slot.assignedStudentName}.`,
        );
        return null;
      }
    }

    const now = new Date().toISOString();
    const assignmentId = safeId("asg");
    const convId = `conv_${assignmentId}`;

    const builtMilestones: Milestone[] = params.milestones.map((m, i) => ({
      id: safeId("ms"),
      assignmentId,
      projectId: project.id,
      studentId: app.studentId,
      businessId: app.businessId,
      title: m.title.trim(),
      description: m.description.trim(),
      amount: Math.max(0, Number(m.amount)),
      dueDate: m.dueDate || params.deadline,
      status: i === 0 ? "in_progress" : "pending",
      history: [
        {
          at: now,
          actorId: currentUser.uid,
          actorName: currentUser.displayName,
          action:
            i === 0 ? "Milestone created and started" : "Milestone created",
        },
      ],
      createdAt: now,
      updatedAt: now,
    }));

    const existingTeamIds = assignments
      .filter((a) => a.projectId === project.id)
      .map((a) => a.studentId);
    const teamMemberIds = Array.from(
      new Set([...existingTeamIds, app.studentId]),
    );

    const assignment: Assignment = {
      id: assignmentId,
      projectId: project.id,
      projectTitle: project.title,
      studentId: app.studentId,
      studentName: app.studentName,
      studentCollege: app.studentCollege,
      businessId: app.businessId,
      businessName: app.businessName,
      roleName: chosenRole || undefined,
      teamMemberIds,
      agreedBudget: Math.max(0, Number(params.agreedBudget)),
      deadline: params.deadline,
      status: "active",
      progress:
        builtMilestones.length > 0
          ? Math.round((0.25 / builtMilestones.length) * 100)
          : 0,
      requirements: project.description,
      milestones: builtMilestones,
      activities: [
        {
          id: safeId("act"),
          text: `Hired ${app.studentName}${chosenRole ? ` as ${chosenRole}` : ""} and created shared workspace`,
          actor: currentUser.displayName,
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const conversation: Conversation = {
      id: convId,
      participantIds: [app.studentId, app.businessId],
      participantNames: {
        [app.studentId]: app.studentName,
        [app.businessId]: app.businessName,
      },
      assignmentId,
      projectId: project.id,
      projectTitle: project.title,
      lastMessageText: "Workspace opened — start collaborating here.",
      lastMessageAt: now,
      lastSenderId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    };

    const updatedRoles = project.teamRoles?.map((slot) =>
      chosenRole && slot.roleName === chosenRole
        ? {
            ...slot,
            assignedStudentId: app.studentId,
            assignedStudentName: app.studentName,
          }
        : slot,
    );
    const allRolesFilled =
      !project.isTeamProject ||
      !updatedRoles ||
      updatedRoles.every((r) => Boolean(r.assignedStudentId));

    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, "assignments", assignmentId),
        stripUndefined(assignment),
      );
      batch.set(doc(db, "conversations", convId), stripUndefined(conversation));
      batch.update(doc(db, "applications", app.id), {
        status: "accepted",
        updatedAt: now,
      });
      batch.update(
        doc(db, "projects", project.id),
        stripUndefined({
          status: allRolesFilled ? "in_progress" : "open",
          ...(updatedRoles ? { teamRoles: updatedRoles } : {}),
          updatedAt: now,
        }),
      );

      for (let i = 0; i < builtMilestones.length; i++) {
        const ms = builtMilestones[i];
        batch.set(doc(db, "milestones", ms.id), stripUndefined(ms));

        const txId = safeId("pay");
        const invId = safeId("inv");
        const reference = `WP-INV-${Date.now().toString().slice(-6)}${i}`;
        const payStatus = serverConfig.razorpayConfigured
          ? "pending"
          : "awaiting_gateway";
        const payment: PaymentRecord = {
          id: txId,
          assignmentId,
          milestoneId: ms.id,
          projectId: project.id,
          projectTitle: project.title,
          studentId: app.studentId,
          studentName: app.studentName,
          businessId: app.businessId,
          businessName: app.businessName,
          milestoneTitle: ms.title,
          amount: ms.amount,
          currency: "INR",
          paymentMethod: serverConfig.razorpayConfigured
            ? "Razorpay"
            : "Unconfigured Gateway",
          status: payStatus,
          reference,
          createdAt: now,
          updatedAt: now,
        };
        const invoice: InvoiceRecord = {
          id: invId,
          invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}${i}`,
          transactionId: txId,
          assignmentId,
          projectTitle: project.title,
          milestoneTitle: ms.title,
          studentId: app.studentId,
          studentName: app.studentName,
          businessId: app.businessId,
          businessName: app.businessName,
          amount: ms.amount,
          currency: "INR",
          paymentMethod: payment.paymentMethod || "Pending Setup",
          reference,
          status: payStatus,
          issuedAt: now,
          createdAt: now,
        };
        batch.set(doc(db, "transactions", txId), stripUndefined(payment));
        batch.set(doc(db, "invoices", invId), stripUndefined(invoice));
      }

      await batch.commit();

      await createNotificationDoc(
        app.studentId,
        "You Were Hired",
        `${app.businessName} accepted your proposal for ${project.title}. Your workspace is now live.`,
        "hire",
        "active",
      );
      await logActivity({
        userId: currentUser.uid,
        type: "project_started",
        label: `Started project "${project.title}" with ${app.studentName}`,
        relatedProjectId: project.id,
        relatedEntityId: assignmentId,
        visibility: "public",
      });
      toast.success(
        `Hired ${app.studentName} — workspace & milestones created in Firestore`,
      );
      return assignment;
    } catch (err) {
      toast.error(formatReadableError(err, "Failed to hire applicant."));
      return null;
    }
  };

  // --- WORKSPACE, MILESTONES & DELIVERABLES ---

  const computeProgress = (list: Milestone[]) => {
    if (list.length === 0) return 0;
    const score = list.reduce((acc, m) => {
      if (m.status === "approved" || m.status === "completed") return acc + 1;
      if (m.status === "submitted") return acc + 0.65;
      if (m.status === "in_progress" || m.status === "revision_requested")
        return acc + 0.25;
      return acc;
    }, 0);
    return Math.round((score / list.length) * 100);
  };

  const submitMilestone = async (
    assignmentId: string,
    milestoneId: string,
    note: string,
    link: string,
    file?: File | null,
  ): Promise<boolean> => {
    if (!currentUser || currentUser.role !== "student") return false;
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) return false;
    const ms =
      milestones.find((m) => m.id === milestoneId) ||
      assignment.milestones.find((m) => m.id === milestoneId);
    if (!ms) return false;
    if (ms.status !== "in_progress" && ms.status !== "revision_requested") {
      toast.error("This milestone is not currently open for submission.");
      return false;
    }

    let fileUrl: string | undefined;
    let fileName: string | undefined;
    if (file) {
      try {
        const up = await uploadStorageFile(
          `deliverables/${assignmentId}/${milestoneId}`,
          file,
        );
        fileUrl = up.url;
        fileName = up.name;
      } catch (err) {
        toast.error(
          formatReadableError(
            err,
            "Deliverable file upload failed. Confirm Storage rules are enabled.",
          ),
        );
        return false;
      }
    }

    const now = new Date().toISOString();
    const submissionId = safeId("sub");
    const submission: SubmissionRecord = {
      id: submissionId,
      assignmentId,
      milestoneId,
      studentId: currentUser.uid,
      businessId: assignment.businessId,
      note: note.trim(),
      link: link.trim() || undefined,
      fileUrl,
      fileName,
      createdAt: now,
    };

    const nextHistory = [
      ...(ms.history || []),
      {
        at: now,
        actorId: currentUser.uid,
        actorName: currentUser.displayName,
        action: "Deliverable submitted for review",
        note: note.trim().slice(0, 140),
      },
    ].slice(-30);

    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, "submissions", submissionId),
        stripUndefined(submission),
      );
      batch.update(
        doc(db, "milestones", milestoneId),
        stripUndefined({
          status: "submitted",
          submissionNote: note.trim(),
          submissionLink: link.trim(),
          ...(fileUrl
            ? { submissionFileUrl: fileUrl, submissionFileName: fileName }
            : {}),
          history: nextHistory,
          submittedAt: now,
          updatedAt: now,
        }),
      );
      batch.update(
        doc(db, "assignments", assignmentId),
        stripUndefined({
          activities: [
            {
              id: safeId("act"),
              text: `Submitted deliverable for "${ms.title}"`,
              actor: currentUser.displayName,
              timestamp: now,
            },
            ...(assignment.activities || []),
          ].slice(0, 80),
          updatedAt: now,
        }),
      );
      await batch.commit();

      await createNotificationDoc(
        assignment.businessId,
        "Deliverable Submitted",
        `${assignment.studentName} submitted "${ms.title}" in ${assignment.projectTitle}.`,
        "milestone",
        "active",
      );
      await logActivity({
        type: "deliverable_submitted",
        label: `Submitted deliverable for "${ms.title}" (${assignment.projectTitle})`,
        relatedProjectId: assignment.projectId,
        relatedEntityId: milestoneId,
      });
      toast.success("Deliverable submitted for business review");
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not submit deliverable."));
      return false;
    }
  };

  const reviewMilestone = async (
    assignmentId: string,
    milestoneId: string,
    approved: boolean,
    revisionNote?: string,
  ): Promise<boolean> => {
    if (
      !currentUser ||
      (currentUser.role !== "business" && currentUser.role !== "admin")
    ) {
      toast.error(
        "Only the project business or an admin can review milestones.",
      );
      return false;
    }
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) return false;

    const normalizedList = milestones
      .filter((m) => m.assignmentId === assignmentId)
      .sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
    const activeList =
      normalizedList.length > 0 ? normalizedList : assignment.milestones;
    const ms = activeList.find((m) => m.id === milestoneId);
    if (!ms) return false;

    if (ms.status !== "submitted") {
      toast.error(
        "Milestones can only be approved or sent for revision AFTER the student submits deliverables.",
      );
      return false;
    }

    const now = new Date().toISOString();
    const nextStatus = approved ? "approved" : "revision_requested";
    let activatedNextId: string | null = null;

    const updatedList = activeList.map((m) => {
      if (m.id === milestoneId) {
        return {
          ...m,
          status: nextStatus as Milestone["status"],
          approvedAt: approved ? now : m.approvedAt,
          completedAt: approved ? now : m.completedAt,
          revisionNote: approved
            ? undefined
            : revisionNote?.trim() || "Please refine and resubmit.",
          updatedAt: now,
          history: [
            ...(m.history || []),
            {
              at: now,
              actorId: currentUser.uid,
              actorName: currentUser.displayName,
              action: approved ? "Milestone approved" : "Revision requested",
              note: approved ? undefined : revisionNote?.trim(),
            },
          ].slice(-30),
        };
      }
      if (approved && !activatedNextId && m.status === "pending") {
        activatedNextId = m.id;
        return {
          ...m,
          status: "in_progress" as const,
          updatedAt: now,
          history: [
            ...(m.history || []),
            {
              at: now,
              actorId: currentUser.uid,
              actorName: currentUser.displayName,
              action: "Milestone activated",
            },
          ].slice(-30),
        };
      }
      return m;
    });

    const allApproved = updatedList.every(
      (m) => m.status === "approved" || m.status === "completed",
    );
    const nextProgress = computeProgress(updatedList);

    try {
      const batch = writeBatch(db);
      const targetMs = updatedList.find((m) => m.id === milestoneId)!;
      batch.update(
        doc(db, "milestones", milestoneId),
        stripUndefined({
          status: targetMs.status,
          ...(approved
            ? { approvedAt: now, completedAt: now }
            : { revisionNote: targetMs.revisionNote }),
          history: targetMs.history,
          updatedAt: now,
        }),
      );
      if (activatedNextId) {
        const nextMs = updatedList.find((m) => m.id === activatedNextId)!;
        batch.update(
          doc(db, "milestones", activatedNextId),
          stripUndefined({
            status: "in_progress",
            history: nextMs.history,
            updatedAt: now,
          }),
        );
      }
      batch.update(
        doc(db, "assignments", assignmentId),
        stripUndefined({
          milestones: updatedList,
          progress: nextProgress,
          status: allApproved ? "completed" : assignment.status,
          ...(allApproved ? { completedAt: now } : {}),
          activities: [
            {
              id: safeId("act"),
              text: approved
                ? `Approved "${ms.title}" (₹${ms.amount.toLocaleString("en-IN")}) — gateway settlement tracked in Payments`
                : `Requested revisions on "${ms.title}"`,
              actor: currentUser.displayName,
              timestamp: now,
            },
            ...(assignment.activities || []),
          ].slice(0, 80),
          updatedAt: now,
        }),
      );
      if (allApproved) {
        batch.update(doc(db, "projects", assignment.projectId), {
          status: "completed",
          updatedAt: now,
        });
      }
      await batch.commit();

      await createNotificationDoc(
        assignment.studentId,
        approved ? "Milestone Approved" : "Revision Requested",
        approved
          ? `${assignment.businessName} approved "${ms.title}".`
          : `${assignment.businessName} requested updates on "${ms.title}".`,
        "milestone",
        "active",
      );
      if (approved) {
        await logActivity({
          type: "milestone_completed",
          label: `Approved milestone "${ms.title}" (${assignment.projectTitle})`,
          relatedProjectId: assignment.projectId,
          relatedEntityId: milestoneId,
        });
      }
      if (allApproved) {
        await logActivity({
          type: "project_completed",
          label: `Completed project "${assignment.projectTitle}"`,
          relatedProjectId: assignment.projectId,
          relatedEntityId: assignmentId,
        });
        await refreshStudentReputation(assignment.studentId);
      }
      toast.success(
        approved
          ? serverConfig.razorpayConfigured
            ? "Milestone approved"
            : "Milestone approved (payment remains awaiting gateway settlement)"
          : "Revision request sent to student",
      );
      return true;
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not update milestone review."),
      );
      return false;
    }
  };

  // --- REAL-TIME MESSAGING ---

  const isUserBlocked = useCallback(
    (otherUserId: string) =>
      Boolean(
        currentUser &&
        blockedUsers.some(
          (b) =>
            (b.blockerId === currentUser.uid && b.blockedId === otherUserId) ||
            (b.blockerId === otherUserId && b.blockedId === currentUser.uid),
        ),
      ),
    [blockedUsers, currentUser],
  );

  const getOrCreateConversation = async (params: {
    otherUserId: string;
    otherUserName: string;
    assignmentId?: string;
    projectId?: string;
    projectTitle?: string;
  }): Promise<Conversation | null> => {
    if (!currentUser) return null;
    if (isUserBlocked(params.otherUserId)) {
      toast.error(
        "Messaging is disabled because one of you has blocked the other.",
      );
      return null;
    }
    const existing = conversations.find((c) => {
      if (params.assignmentId && c.assignmentId === params.assignmentId)
        return true;
      return (
        !params.assignmentId &&
        !c.assignmentId &&
        c.participantIds.includes(currentUser.uid) &&
        c.participantIds.includes(params.otherUserId)
      );
    });
    if (existing) return existing;

    const sortedPair = [currentUser.uid, params.otherUserId].sort().join("_");
    const convId = params.assignmentId
      ? `conv_${params.assignmentId}`
      : `conv_dm_${sortedPair}`.slice(0, 120);
    const now = new Date().toISOString();
    const conv: Conversation = {
      id: convId,
      participantIds: [currentUser.uid, params.otherUserId],
      participantNames: {
        [currentUser.uid]: currentUser.displayName,
        [params.otherUserId]: params.otherUserName,
      },
      assignmentId: params.assignmentId,
      projectId: params.projectId,
      projectTitle: params.projectTitle,
      lastMessageText: "",
      lastMessageAt: now,
      lastSenderId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "conversations", convId), stripUndefined(conv));
      return conv;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not open conversation."));
      return null;
    }
  };

  const subscribeConversationMessages = useCallback(
    (
      conversationId: string,
      onData: (msgs: ChatMessage[]) => void,
      onError: (msg: string) => void,
    ): Unsubscribe => {
      return onSnapshot(
        query(
          collection(db, "messages"),
          where("conversationId", "==", conversationId),
          limit(150),
        ),
        (snap) => {
          const items = snap.docs.map((d) => ({
            ...(d.data() as ChatMessage),
            id: d.id,
          }));
          items.sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
          );
          onData(items);
        },
        (err) => onError(formatReadableError(err, "Failed to load messages.")),
      );
    },
    [],
  );

  const sendMessage = async (
    conversationId: string,
    text: string,
    attachmentFile?: File | null,
  ): Promise<boolean> => {
    if (!currentUser) return false;
    if (!text.trim() && !attachmentFile) return false;
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return false;
    const otherId = conv.participantIds.find((id) => id !== currentUser.uid);
    if (otherId && isUserBlocked(otherId)) {
      toast.error("Cannot send message — this conversation is blocked.");
      return false;
    }

    let attachmentUrl: string | undefined;
    let attachmentName: string | undefined;
    let attachmentType: string | undefined;
    if (attachmentFile) {
      try {
        const up = await uploadStorageFile(
          `messages/${conversationId}`,
          attachmentFile,
        );
        attachmentUrl = up.url;
        attachmentName = up.name;
        attachmentType = up.contentType;
      } catch (err) {
        toast.error(
          formatReadableError(
            err,
            "Attachment upload failed. Check Storage setup.",
          ),
        );
        return false;
      }
    }

    const now = new Date().toISOString();
    const msgId = safeId("msg");
    const cleanText =
      text.trim() ||
      (attachmentName ? `Sent attachment: ${attachmentName}` : "");
    const msg: ChatMessage = {
      id: msgId,
      conversationId,
      assignmentId: conv.assignmentId,
      projectTitle: conv.projectTitle,
      senderId: currentUser.uid,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text: cleanText,
      attachmentName,
      attachmentUrl,
      attachmentType,
      readBy: [currentUser.uid],
      createdAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "messages", msgId), stripUndefined(msg));
      batch.update(doc(db, "conversations", conversationId), {
        lastMessageText: cleanText.slice(0, 380),
        lastMessageAt: now,
        lastSenderId: currentUser.uid,
        updatedAt: now,
      });
      await batch.commit();

      if (otherId) {
        await createNotificationDoc(
          otherId,
          `Message from ${currentUser.displayName}`,
          cleanText.slice(0, 120),
          "message",
          "messages",
        );
      }
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Message failed to send."));
      return false;
    }
  };

  const markConversationRead = async (
    conversationId: string,
    messagesList: ChatMessage[],
  ) => {
    if (!currentUser) return;
    const unread = messagesList.filter(
      (m) =>
        m.conversationId === conversationId &&
        !m.readBy?.includes(currentUser.uid),
    );
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.slice(0, 25).forEach((m) => {
        batch.update(doc(db, "messages", m.id), {
          readBy: Array.from(new Set([...(m.readBy || []), currentUser.uid])),
        });
      });
      await batch.commit();
    } catch {
      // ignore non-critical receipt error
    }
  };

  // --- EARNINGS & WITHDRAWALS ---

  const submitWithdrawalRequest = async (params: {
    amount: number;
    method: string;
    payoutDetail: string;
  }): Promise<boolean> => {
    if (!currentUser || currentUser.role !== "student") return false;
    const amount = Number(params.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid withdrawal amount.");
      return false;
    }
    const id = safeId("wdr");
    const now = new Date().toISOString();
    const record: WithdrawalRequest = {
      id,
      studentId: currentUser.uid,
      studentName: currentUser.displayName,
      amount,
      method: params.method.trim(),
      payoutDetail: params.payoutDetail.trim(),
      status: serverConfig.razorpayConfigured
        ? "requested"
        : "pending_configuration",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "withdrawals", id), stripUndefined(record));
      toast.success(
        serverConfig.razorpayConfigured
          ? "Withdrawal request recorded for payout processing."
          : "Withdrawal request saved as pending_configuration — live payout gateway credentials are required to transfer funds.",
      );
      return true;
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not submit withdrawal request."),
      );
      return false;
    }
  };

  // --- TWO-WAY REVIEWS ---

  const submitReview = async (params: {
    assignmentId: string;
    rating: number;
    comment: string;
  }): Promise<boolean> => {
    if (!currentUser || currentUser.role === "admin") return false;
    const asg = assignments.find((a) => a.id === params.assignmentId);
    if (!asg) return false;
    if (asg.status !== "completed") {
      toast.error(
        "Verified reviews can only be submitted after project completion.",
      );
      return false;
    }
    const isStudent = currentUser.uid === asg.studentId;
    const reviewId = `rev_${asg.id}_${currentUser.uid}`;
    const now = new Date().toISOString();
    const review: ReviewRecord = {
      id: reviewId,
      assignmentId: asg.id,
      projectId: asg.projectId,
      projectTitle: asg.projectTitle,
      reviewerId: currentUser.uid,
      reviewerName: currentUser.displayName,
      reviewerRole: isStudent ? "student" : "business",
      revieweeId: isStudent ? asg.businessId : asg.studentId,
      revieweeName: isStudent ? asg.businessName : asg.studentName,
      revieweeRole: isStudent ? "business" : "student",
      rating: Math.max(1, Math.min(5, Math.round(params.rating))),
      comment: params.comment.trim(),
      hidden: false,
      createdAt: now,
    };

    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "reviews", reviewId);
        const snap = await tx.get(ref);
        if (snap.exists()) throw new Error("DUPLICATE_REVIEW");
        tx.set(ref, stripUndefined(review));
      });
      await createNotificationDoc(
        review.revieweeId,
        "New Verified Review",
        `${review.reviewerName} left a ${review.rating}/5 review on ${asg.projectTitle}.`,
        "review",
        "profile",
      );
      await logActivity({
        type: "review_received",
        label: `Submitted verified ${review.rating}/5 review for "${asg.projectTitle}"`,
        relatedProjectId: asg.projectId,
        relatedEntityId: reviewId,
      });
      toast.success("Verified review published");
      return true;
    } catch (err) {
      if (err instanceof Error && err.message === "DUPLICATE_REVIEW") {
        toast.error("You have already reviewed this completed assignment.");
      } else {
        toast.error(formatReadableError(err, "Could not submit review."));
      }
      return false;
    }
  };

  // --- DISPUTES ---

  const createDispute = async (params: {
    assignmentId: string;
    category: string;
    description: string;
    evidence: string;
  }): Promise<boolean> => {
    if (!currentUser) return false;
    const asg = assignments.find((a) => a.id === params.assignmentId);
    if (!asg) return false;
    const now = new Date().toISOString();
    const id = safeId("dsp");
    const dispute: DisputeRecord = {
      id,
      assignmentId: asg.id,
      projectTitle: asg.projectTitle,
      reporterId: currentUser.uid,
      reporterName: currentUser.displayName,
      studentId: asg.studentId,
      studentName: asg.studentName,
      businessId: asg.businessId,
      businessName: asg.businessName,
      category: params.category,
      description: params.description.trim(),
      evidence: params.evidence.trim(),
      status: "open",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "disputes", id), stripUndefined(dispute));
      toast.success("Dispute submitted for administrator review");
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not create dispute."));
      return false;
    }
  };

  const resolveDispute = async (
    disputeId: string,
    status: "reviewing" | "resolved",
    resolution?: string,
    nextAssignmentStatus: AssignmentStatus = "active",
  ) => {
    const target = disputes.find((d) => d.id === disputeId);
    if (!target) return;
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(
        doc(db, "disputes", disputeId),
        stripUndefined({
          status,
          resolution: resolution ?? target.resolution,
          updatedAt: now,
        }),
      );
      if (status === "resolved") {
        batch.update(doc(db, "assignments", target.assignmentId), {
          status: nextAssignmentStatus,
          updatedAt: now,
        });
      }
      await batch.commit();
      await logActivity({
        type: "admin_action",
        label: `Dispute "${target.projectTitle}" marked ${status}`,
        relatedEntityId: disputeId,
        visibility: "private",
        validContribution: false,
      });
      toast.success(`Dispute marked ${status}`);
    } catch (err) {
      toast.error(formatReadableError(err, "Could not resolve dispute."));
    }
  };

  // --- SAVED STUDENTS & TALENT COLLECTIONS ---

  const toggleSaveStudent = async (student: StudentProfile) => {
    if (!currentUser || currentUser.role !== "business") return;
    const id = `sav_${currentUser.uid}_${student.userId}`;
    const exists = savedStudents.some(
      (s) => s.id === id || s.studentId === student.userId,
    );
    try {
      if (exists) {
        await deleteDoc(doc(db, "savedStudents", id));
        toast.success("Removed from saved students");
      } else {
        await setDoc(doc(db, "savedStudents", id), {
          id,
          businessId: currentUser.uid,
          studentId: student.userId,
          studentName: student.fullName,
          note: "",
          createdAt: new Date().toISOString(),
        });
        toast.success(`Saved ${student.fullName}`);
      }
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update saved list."));
    }
  };

  const createTalentCollection = async (name: string, description = "") => {
    if (!currentUser || currentUser.role !== "business" || !name.trim()) return;
    const id = safeId("tcol");
    const now = new Date().toISOString();
    try {
      await setDoc(doc(db, "talentCollections", id), {
        id,
        businessId: currentUser.uid,
        name: name.trim(),
        description: description.trim(),
        studentIds: [],
        notes: {},
        createdAt: now,
        updatedAt: now,
      });
      toast.success("Talent collection created");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not create collection."));
    }
  };

  const updateTalentCollection = async (
    collectionId: string,
    patch: Partial<TalentCollection>,
  ) => {
    const safePatch: Record<string, unknown> = {
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    delete safePatch.id;
    delete safePatch.businessId;
    delete safePatch.createdAt;
    try {
      await updateDoc(
        doc(db, "talentCollections", collectionId),
        stripUndefined(safePatch),
      );
      toast.success("Collection updated");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update collection."));
    }
  };

  const deleteTalentCollection = async (collectionId: string) => {
    try {
      await deleteDoc(doc(db, "talentCollections", collectionId));
      toast.success("Collection deleted");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not delete collection."));
    }
  };

  const inviteStudentToProject = async (
    student: StudentProfile,
    project: Project,
    note?: string,
  ): Promise<boolean> => {
    if (!currentUser) return false;
    await createNotificationDoc(
      student.userId,
      `Project Invitation: ${project.title}`,
      note?.trim() ||
        `${project.businessName} invited you to apply for "${project.title}" (₹${project.budget.toLocaleString("en-IN")}).`,
      "application",
      "explore",
    );
    toast.success(`Invitation sent to ${student.fullName}`);
    return true;
  };

  // --- SAFETY: REPORTS & BLOCKING ---

  const submitReport = async (params: {
    targetType: UserReport["targetType"];
    targetId: string;
    targetLabel?: string;
    reason: string;
    details?: string;
  }): Promise<boolean> => {
    if (!currentUser) return false;
    const id = safeId("rpt");
    const now = new Date().toISOString();
    const report: UserReport = {
      id,
      reporterId: currentUser.uid,
      reporterName: currentUser.displayName,
      targetType: params.targetType,
      targetId: params.targetId,
      targetLabel: params.targetLabel,
      reason: params.reason.trim(),
      details: params.details?.trim() || "",
      status: "open",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "reports", id), stripUndefined(report));
      toast.success("Report submitted to administrators");
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not submit report."));
      return false;
    }
  };

  const moderateReport = async (
    reportId: string,
    status: UserReport["status"],
    adminNote?: string,
  ) => {
    try {
      await updateDoc(
        doc(db, "reports", reportId),
        stripUndefined({
          status,
          adminNote,
          updatedAt: new Date().toISOString(),
        }),
      );
      await logActivity({
        type: "admin_action",
        label: `Report ${reportId} updated to ${status}`,
        relatedEntityId: reportId,
        visibility: "private",
        validContribution: false,
      });
      toast.success(`Report marked ${status.replace(/_/g, " ")}`);
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update report."));
    }
  };

  const blockUser = async (
    targetId: string,
    targetName?: string,
  ): Promise<boolean> => {
    if (!currentUser || targetId === currentUser.uid) return false;
    const id = `blk_${currentUser.uid}_${targetId}`;
    try {
      await setDoc(doc(db, "blockedUsers", id), {
        id,
        blockerId: currentUser.uid,
        blockedId: targetId,
        blockedName: targetName || targetId,
        createdAt: new Date().toISOString(),
      });
      toast.success("User blocked — messaging disabled between your accounts");
      return true;
    } catch (err) {
      toast.error(formatReadableError(err, "Could not block user."));
      return false;
    }
  };

  const unblockUser = async (targetId: string) => {
    if (!currentUser) return;
    const id = `blk_${currentUser.uid}_${targetId}`;
    try {
      await deleteDoc(doc(db, "blockedUsers", id));
      toast.success("User unblocked");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not unblock user."));
    }
  };

  // --- VERIFICATION REQUESTS ---

  const submitVerificationRequest = async (params: {
    documentType: string;
    note: string;
    file?: File | null;
  }): Promise<boolean> => {
    if (!currentUser || currentUser.role === "admin") return false;
    let documentUrl: string | undefined;
    let documentName: string | undefined;
    if (params.file) {
      try {
        const up = await uploadStorageFile(
          `verifications/${currentUser.uid}`,
          params.file,
          10 * 1024 * 1024,
        );
        documentUrl = up.url;
        documentName = up.name;
      } catch (err) {
        toast.error(
          formatReadableError(
            err,
            "Verification upload failed. Confirm Firebase Storage is enabled.",
          ),
        );
        return false;
      }
    }
    const id = safeId("vreq");
    const now = new Date().toISOString();
    const req: VerificationRequest = {
      id,
      userId: currentUser.uid,
      userName: currentUser.displayName,
      role: currentUser.role,
      documentType: params.documentType,
      documentUrl,
      documentName,
      note: params.note.trim(),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, "verificationRequests", id), stripUndefined(req));
      toast.success("Verification request submitted for admin review");
      return true;
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not submit verification request."),
      );
      return false;
    }
  };

  const reviewVerificationRequest = async (
    requestId: string,
    decision: "approved" | "rejected",
    adminNote?: string,
  ) => {
    const req = verificationRequests.find((r) => r.id === requestId);
    if (!req) return;
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(
        doc(db, "verificationRequests", requestId),
        stripUndefined({ status: decision, adminNote, updatedAt: now }),
      );
      if (decision === "approved") {
        batch.update(doc(db, "users", req.userId), {
          verified: true,
          updatedAt: now,
        });
        batch.update(
          doc(
            db,
            req.role === "student" ? "studentProfiles" : "businessProfiles",
            req.userId,
          ),
          { verified: true, updatedAt: now },
        );
      }
      await batch.commit();
      await createNotificationDoc(
        req.userId,
        decision === "approved"
          ? "Account Verified"
          : "Verification Needs Attention",
        adminNote?.trim() ||
          (decision === "approved"
            ? "Your WAYPOINT account verification has been approved."
            : "Your verification submission could not be approved. Please re-upload a clear document."),
        "verification",
        "settings",
      );
      await logActivity({
        type: "admin_action",
        label: `Verification request for ${req.userName} ${decision}`,
        relatedEntityId: requestId,
        visibility: "private",
        validContribution: false,
      });
      toast.success(`Verification ${decision}`);
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not process verification request."),
      );
    }
  };

  // --- SKILL ASSESSMENTS & CERTIFICATES ---

  const generateVerificationId = (): string => {
    const year = new Date().getFullYear();
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    const rand = new Uint8Array(6);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(rand);
      for (let i = 0; i < 6; i++) code += chars[rand[i] % chars.length];
    } else {
      for (let i = 0; i < 6; i++)
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `WP-CERT-${year}-${code}`;
  };

  const verifyCertificateById = useCallback(
    async (certId: string): Promise<CertificateRecord | null> => {
      const cleaned = certId.trim().toUpperCase();
      if (!cleaned || !/^[A-Z0-9_-]{6,64}$/.test(cleaned)) return null;
      try {
        const snap = await getDoc(doc(db, "certificates", cleaned));
        if (!snap.exists()) return null;
        return { ...(snap.data() as CertificateRecord), id: snap.id };
      } catch {
        return null;
      }
    },
    [],
  );

  const recordSkillAssessment = async (params: {
    skill: string;
    category?: string;
    difficulty?: SkillDifficulty;
    assessmentType?: "mcq" | "coding";
    correctCount: number;
    totalQuestions: number;
    durationSeconds: number;
  }): Promise<{
    attempt: SkillAssessmentAttempt;
    certificate: CertificateRecord | null;
  } | null> => {
    if (!currentUser || currentUser.role !== "student") return null;
    const score = Math.round(
      (params.correctCount / Math.max(1, params.totalQuestions)) * 100,
    );
    const passed = score >= 75;
    const id = safeId("ska");
    const now = new Date().toISOString();
    const difficulty: SkillDifficulty = params.difficulty || "Intermediate";
    const assessmentType = params.assessmentType || "mcq";
    const category = params.category || "Technical";
    const attempt: SkillAssessmentAttempt = {
      id,
      userId: currentUser.uid,
      skill: params.skill,
      score,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      passed,
      durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
      createdAt: now,
    };

    try {
      await setDoc(doc(db, "skillAssessments", id), stripUndefined(attempt));
      let certificate: CertificateRecord | null = null;
      if (passed) {
        const stu = students.find((s) => s.userId === currentUser.uid);
        const existingVerified = stu?.verifiedSkills || [];
        const existingSkills = stu?.skills || [];
        const nextVerified = Array.from(
          new Set([...existingVerified, params.skill]),
        );
        const nextSkills = Array.from(
          new Set([...existingSkills, params.skill]),
        );
        if (
          !existingVerified.includes(params.skill) ||
          !existingSkills.includes(params.skill)
        ) {
          await updateDoc(doc(db, "studentProfiles", currentUser.uid), {
            verifiedSkills: nextVerified,
            skills: nextSkills,
            updatedAt: now,
          });
        }
        const badgeId = `ach_${currentUser.uid}_${params.skill.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
        await setDoc(doc(db, "achievements", badgeId), {
          id: badgeId,
          userId: currentUser.uid,
          badgeKey: `verified_${params.skill.toLowerCase()}`,
          title: `Verified ${params.skill}`,
          description: `Scored ${score}% (${difficulty}) on the WAYPOINT ${params.skill} ${assessmentType === "coding" ? "coding" : "skill"} assessment.`,
          earnedAt: now,
        });
        const verificationId = generateVerificationId();
        certificate = {
          id: verificationId,
          verificationId,
          userId: currentUser.uid,
          studentName:
            stu?.fullName || currentUser.displayName || "WAYPOINT Student",
          skill: params.skill,
          category,
          difficulty,
          score,
          assessmentType,
          assessmentAttemptId: id,
          issuedAt: now,
        };
        await setDoc(doc(db, "certificates", verificationId), certificate);
        await logActivity({
          type: "assessment_passed",
          label: `Passed ${params.skill} ${assessmentType === "coding" ? "coding" : "skill"} verification (${score}%)`,
          relatedEntityId: id,
          visibility:
            stu?.visibility?.heatmapPublic === false ? "private" : "public",
        });
        toast.success(
          `Verified ${params.skill} badge & certificate issued (${verificationId})!`,
        );
      } else {
        toast.info(
          `Score: ${score}%. Reach 75% to earn the verified badge and certificate.`,
        );
      }
      return { attempt, certificate };
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not record assessment attempt."),
      );
      return null;
    }
  };

  const recordExamAttempt = async (params: {
    gradeResult: ExamGradeResult;
    certificationTitle: string;
    verifiedSkills: string[];
    tabSwitchCount: number;
  }): Promise<{
    attempt: SkillAssessmentAttempt;
    certificate: CertificateRecord | null;
    alreadyCertified: boolean;
  } | null> => {
    if (!currentUser || currentUser.role !== "student") return null;
    const g = params.gradeResult;
    const id = safeId("exa");
    const now = new Date().toISOString();
    const lockId = `${currentUser.uid}_${g.examId.replace(/[^a-zA-Z0-9_-]/g, "_")}_${g.difficulty.toLowerCase()}`;

    try {
      let existingCert: CertificateRecord | null = null;
      let alreadyCertified = false;
      let issuedCert: CertificateRecord | null = null;

      if (g.passed) {
        const localCert = certificates.find(
          (c) =>
            c.userId === currentUser.uid &&
            (c.examId === g.examId ||
              c.skill.toLowerCase() === g.skill.toLowerCase()) &&
            c.difficulty === g.difficulty,
        );
        if (localCert) {
          existingCert = localCert;
          alreadyCertified = true;
        } else {
          try {
            const lockSnap = await getDoc(doc(db, "certificateLocks", lockId));
            if (lockSnap.exists()) {
              alreadyCertified = true;
              const lockedCertId = String(lockSnap.data()?.certificateId || "");
              if (lockedCertId) {
                const certSnap = await getDoc(
                  doc(db, "certificates", lockedCertId),
                );
                if (certSnap.exists()) {
                  existingCert = {
                    ...(certSnap.data() as CertificateRecord),
                    id: certSnap.id,
                  };
                }
              }
            }
          } catch {
            // proceed with best-effort lock write below
          }
        }
      }

      const verificationId =
        g.passed && !alreadyCertified
          ? generateVerificationId()
          : existingCert?.verificationId;

      const attempt: SkillAssessmentAttempt = {
        id,
        userId: currentUser.uid,
        skill: g.skill,
        examId: g.examId,
        category: g.category,
        difficulty: g.difficulty,
        score: g.score,
        correctCount: g.correctCount,
        incorrectCount: g.incorrectCount,
        totalQuestions: g.totalQuestions,
        passRequired: g.passRequired,
        passed: g.passed,
        durationSeconds: Math.max(0, Math.round(g.durationSeconds)),
        tabSwitchCount: Math.max(0, Math.round(params.tabSwitchCount)),
        gradingMode: "server-verified",
        ...(verificationId ? { certificateId: verificationId } : {}),
        breakdown: {
          mcqCorrect: g.breakdown.mcqCorrect,
          mcqTotal: g.breakdown.mcqTotal,
          codingCorrect: g.breakdown.codingCorrect,
          codingTotal: g.breakdown.codingTotal,
          sqlCorrect: g.breakdown.sqlCorrect,
          sqlTotal: g.breakdown.sqlTotal,
        },
        verificationSignature: g.verificationSignature,
        createdAt: now,
      };

      await setDoc(doc(db, "skillAssessments", id), stripUndefined(attempt));

      if (g.passed) {
        const stu = students.find((s) => s.userId === currentUser.uid);
        const skillsToAdd = Array.from(
          new Set(
            [g.skill, ...(params.verifiedSkills || [])]
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ).slice(0, 12);
        const existingVerified = stu?.verifiedSkills || [];
        const existingSkills = stu?.skills || [];
        const nextVerified = Array.from(
          new Set([...existingVerified, ...skillsToAdd]),
        ).slice(0, 40);
        const nextSkills = Array.from(
          new Set([...existingSkills, ...skillsToAdd]),
        ).slice(0, 40);
        if (
          nextVerified.length !== existingVerified.length ||
          nextSkills.length !== existingSkills.length
        ) {
          await updateDoc(doc(db, "studentProfiles", currentUser.uid), {
            verifiedSkills: nextVerified,
            skills: nextSkills,
            updatedAt: now,
          });
        }

        if (!alreadyCertified && verificationId) {
          issuedCert = {
            id: verificationId,
            verificationId,
            userId: currentUser.uid,
            studentName:
              stu?.fullName || currentUser.displayName || "WAYPOINT Student",
            skill: g.skill,
            examId: g.examId,
            certificationTitle: params.certificationTitle,
            verifiedSkills: skillsToAdd,
            badgeTier: g.tier,
            issuer: "WAYPOINT",
            category: g.category,
            difficulty: g.difficulty,
            score: g.score,
            correctCount: g.correctCount,
            totalQuestions: g.totalQuestions,
            assessmentType: "exam",
            assessmentAttemptId: id,
            verificationSignature: g.verificationSignature,
            issuedAt: now,
          };

          await setDoc(
            doc(db, "certificates", verificationId),
            stripUndefined(issuedCert),
          );
          await setDoc(doc(db, "certificateLocks", lockId), {
            userId: currentUser.uid,
            examId: g.examId,
            difficulty: g.difficulty,
            certificateId: verificationId,
            createdAt: now,
          });

          const badgeId = `ach_${currentUser.uid}_${g.examId.replace(/[^a-z0-9]+/gi, "_")}_${g.difficulty.toLowerCase()}`;
          try {
            const achSnap = await getDoc(doc(db, "achievements", badgeId));
            if (!achSnap.exists()) {
              await setDoc(doc(db, "achievements", badgeId), {
                id: badgeId,
                userId: currentUser.uid,
                badgeKey: `exam_${g.examId}_${g.difficulty.toLowerCase()}`,
                title: `${g.skill} — ${g.tier}`,
                description: `Passed the WAYPOINT ${g.examName} (${g.difficulty}) exam with ${g.correctCount}/${g.totalQuestions} (${g.score}%).`,
                earnedAt: now,
              });
            }
          } catch {
            // non-fatal if achievement doc already exists
          }

          await logActivity({
            type: "assessment_passed",
            label: `Earned ${g.skill} ${g.tier} Credential (${g.correctCount}/${g.totalQuestions}, ${g.score}%)`,
            relatedEntityId: id,
            visibility:
              stu?.visibility?.heatmapPublic === false ? "private" : "public",
          });
          toast.success(
            `Congratulations! ${g.skill} ${g.tier} badge & certificate issued (${verificationId}).`,
          );
        } else {
          toast.info(
            `Passed again (${g.correctCount}/${g.totalQuestions}). Existing credential preserved.`,
          );
        }
      } else {
        toast.info(
          `Score: ${g.correctCount}/${g.totalQuestions} (${g.score}%). Need ${g.passRequired} correct to pass.`,
        );
      }

      return {
        attempt,
        certificate: issuedCert || existingCert,
        alreadyCertified,
      };
    } catch (err) {
      toast.error(formatReadableError(err, "Could not record exam attempt."));
      return null;
    }
  };

  // --- ADMIN MODERATION ---

  const setStudentVerification = async (
    studentId: string,
    verified: boolean,
  ) => {
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "studentProfiles", studentId), {
        verified,
        updatedAt: now,
      });
      batch.update(doc(db, "users", studentId), { verified, updatedAt: now });
      await batch.commit();
      toast.success(verified ? "Student verified" : "Verification removed");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update verification."));
    }
  };

  const setBusinessVerification = async (
    businessId: string,
    verified: boolean,
  ) => {
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "businessProfiles", businessId), {
        verified,
        updatedAt: now,
      });
      batch.update(doc(db, "users", businessId), { verified, updatedAt: now });
      await batch.commit();
      toast.success(verified ? "Business verified" : "Verification removed");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update verification."));
    }
  };

  const setAccountSuspension = async (
    role: "student" | "business",
    targetId: string,
    suspended: boolean,
  ) => {
    const status = suspended ? "suspended" : "active";
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(
        doc(
          db,
          role === "student" ? "studentProfiles" : "businessProfiles",
          targetId,
        ),
        { status, updatedAt: now },
      );
      batch.update(doc(db, "users", targetId), { status, updatedAt: now });
      await batch.commit();
      await logActivity({
        type: "admin_action",
        label: `${suspended ? "Suspended" : "Restored"} ${role} account ${targetId}`,
        relatedEntityId: targetId,
        visibility: "private",
        validContribution: false,
      });
      toast.success(suspended ? "Account suspended" : "Account restored");
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update account status."));
    }
  };

  const moderatePayment = async (
    paymentId: string,
    status: PaymentRecord["status"],
  ) => {
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, "transactions", paymentId), {
        status,
        updatedAt: now,
      });
      const matchingInv = invoices.find((i) => i.transactionId === paymentId);
      if (matchingInv) {
        const invStatus = status === "failed" ? "pending" : status;
        await updateDoc(doc(db, "invoices", matchingInv.id), {
          status: invStatus,
        }).catch(() => {});
      }
      await logActivity({
        type: "admin_action",
        label: `Transaction ${paymentId} updated to ${status}`,
        relatedEntityId: paymentId,
        visibility: "private",
        validContribution: false,
      });
      toast.success(`Payment status set to ${status.replace(/_/g, " ")}`);
    } catch (err) {
      toast.error(formatReadableError(err, "Could not update payment status."));
    }
  };

  const moderateReview = async (reviewId: string, hidden: boolean) => {
    try {
      await updateDoc(doc(db, "reviews", reviewId), { hidden });
      toast.success(
        hidden ? "Review hidden from public view" : "Review restored",
      );
    } catch (err) {
      toast.error(
        formatReadableError(err, "Could not update review visibility."),
      );
    }
  };

  // --- NOTIFICATIONS ---

  const markNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, "notifications", notifId), { read: true });
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    const unread = notifications.filter(
      (n) => n.userId === currentUser.uid && !n.read,
    );
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread
        .slice(0, 40)
        .forEach((n) =>
          batch.update(doc(db, "notifications", n.id), { read: true }),
        );
      await batch.commit();
    } catch {
      // ignore
    }
  };

  const value = useMemo<DataContextValue>(
    () => ({
      currentUser,
      firebaseUser,
      authReady,
      loadingData,
      connectionStatus,
      dbError,
      serverConfig,
      students,
      businesses,
      projects,
      applications,
      assignments,
      milestones,
      submissions,
      conversations,
      notifications,
      payments,
      withdrawals,
      invoices,
      reviews,
      disputes,
      savedStudents,
      talentCollections,
      reports,
      blockedUsers,
      verificationRequests,
      skillAssessments,
      achievements,
      certificates,
      activityLogs,
      users,
      retrySync: () => {
        setDbError(null);
        setSyncEpoch((e) => e + 1);
      },
      clearDbError: () => setDbError(null),
      signInWithGoogle,
      registerWithEmailPassword,
      signInWithEmailPassword,
      sendPasswordReset,
      resendEmailVerification,
      refreshAuthUser,
      logout,
      updateNotificationPrefs,
      getStudentDraft,
      saveStudentDraft,
      completeStudentOnboarding,
      getBusinessDraft,
      saveBusinessDraft,
      completeBusinessOnboarding,
      updateStudentProfile,
      updateBusinessProfile,
      uploadAvatar,
      addPortfolioProject,
      removePortfolioProject,
      toggleActivityVisibility,
      createProject,
      updateProjectStatus,
      updateProject,
      deleteProject,
      submitApplication,
      updateBid,
      withdrawApplication,
      updateApplicationStatus,
      hireApplicant,
      submitMilestone,
      reviewMilestone,
      getOrCreateConversation,
      subscribeConversationMessages,
      sendMessage,
      markConversationRead,
      isUserBlocked,
      submitWithdrawalRequest,
      submitReview,
      createDispute,
      resolveDispute,
      toggleSaveStudent,
      createTalentCollection,
      updateTalentCollection,
      deleteTalentCollection,
      inviteStudentToProject,
      submitReport,
      moderateReport,
      blockUser,
      unblockUser,
      submitVerificationRequest,
      reviewVerificationRequest,
      recordSkillAssessment,
      recordExamAttempt,
      verifyCertificateById,
      setStudentVerification,
      setBusinessVerification,
      setAccountSuspension,
      moderatePayment,
      moderateReview,
      markNotificationRead,
      markAllNotificationsRead,
      sendEmailIfConfigured,
    }),
    [
      currentUser,
      firebaseUser,
      authReady,
      loadingData,
      connectionStatus,
      dbError,
      serverConfig,
      students,
      businesses,
      projects,
      applications,
      assignments,
      milestones,
      submissions,
      conversations,
      notifications,
      payments,
      withdrawals,
      invoices,
      reviews,
      disputes,
      savedStudents,
      talentCollections,
      reports,
      blockedUsers,
      verificationRequests,
      skillAssessments,
      achievements,
      certificates,
      activityLogs,
      users,
      isUserBlocked,
      subscribeConversationMessages,
      sendEmailIfConfigured,
      verifyCertificateById,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useWaypoint(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useWaypoint must be used inside DataProvider");
  return ctx;
}
