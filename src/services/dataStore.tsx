import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { toast } from 'sonner';
import {
  DEMO_USERS,
  INITIAL_ADMIN_LOGS,
  INITIAL_APPLICATIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_BUSINESSES,
  INITIAL_DISPUTES,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PROJECTS,
  INITIAL_STUDENTS,
} from '../data/seedData';
import type {
  AdminLog,
  Application,
  ApplicationStatus,
  Assignment,
  BusinessOnboardingDraft,
  BusinessProfile,
  ChatMessage,
  DisputeRecord,
  Milestone,
  NotificationItem,
  PaymentRecord,
  Project,
  ProjectStatus,
  StudentOnboardingDraft,
  StudentProfile,
  UserAccount,
  UserRole,
} from '../types/waypoint';
import { safeId } from '../lib/utils';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';

const STORAGE_KEY = 'waypoint_state_v1';

interface PersistedMarketplace {
  users: UserAccount[];
  students: StudentProfile[];
  businesses: BusinessProfile[];
  projects: Project[];
  applications: Application[];
  assignments: Assignment[];
  messages: ChatMessage[];
  payments: PaymentRecord[];
  disputes: DisputeRecord[];
  notifications: NotificationItem[];
  adminLogs: AdminLog[];
  shortlistedStudentIds: string[];
  activeDemoUserId: string | null;
  studentDrafts: Record<string, StudentOnboardingDraft>;
  businessDrafts: Record<string, BusinessOnboardingDraft>;
}

const DEFAULT_STATE: PersistedMarketplace = {
  users: [DEMO_USERS.student, DEMO_USERS.business, DEMO_USERS.admin],
  students: INITIAL_STUDENTS,
  businesses: INITIAL_BUSINESSES,
  projects: INITIAL_PROJECTS,
  applications: INITIAL_APPLICATIONS,
  assignments: INITIAL_ASSIGNMENTS,
  messages: INITIAL_MESSAGES,
  payments: INITIAL_PAYMENTS,
  disputes: INITIAL_DISPUTES,
  notifications: INITIAL_NOTIFICATIONS,
  adminLogs: INITIAL_ADMIN_LOGS,
  shortlistedStudentIds: ['stu_ananya'],
  activeDemoUserId: null,
  studentDrafts: {},
  businessDrafts: {},
};

function loadState(): PersistedMarketplace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedMarketplace>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      users: parsed.users?.length ? parsed.users : DEFAULT_STATE.users,
      students: parsed.students?.length ? parsed.students : DEFAULT_STATE.students,
      businesses: parsed.businesses?.length ? parsed.businesses : DEFAULT_STATE.businesses,
      projects: parsed.projects?.length ? parsed.projects : DEFAULT_STATE.projects,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface DataContextValue {
  currentUser: UserAccount | null;
  authReady: boolean;
  isDemoMode: boolean;
  isFirebaseConnected: boolean;
  students: StudentProfile[];
  businesses: BusinessProfile[];
  projects: Project[];
  applications: Application[];
  assignments: Assignment[];
  messages: ChatMessage[];
  payments: PaymentRecord[];
  disputes: DisputeRecord[];
  notifications: NotificationItem[];
  adminLogs: AdminLog[];
  shortlistedStudentIds: string[];
  users: UserAccount[];

  // Auth actions
  signInWithGoogle: (intendedRole: 'student' | 'business' | 'admin') => Promise<UserAccount | null>;
  loginDemoAccount: (role: UserRole) => UserAccount;
  registerDemoAccount: (params: {
    role: 'student' | 'business';
    email: string;
    name: string;
  }) => UserAccount;
  loginWithDemoEmail: (email: string) => UserAccount | null;
  logout: () => Promise<void>;

  // Onboarding drafts & completion
  getStudentDraft: (uid: string) => Partial<StudentOnboardingDraft>;
  saveStudentDraft: (uid: string, draft: Partial<StudentOnboardingDraft>, step: number) => void;
  completeStudentOnboarding: (uid: string, draft: StudentOnboardingDraft) => Promise<void>;

  getBusinessDraft: (uid: string) => Partial<BusinessOnboardingDraft>;
  saveBusinessDraft: (uid: string, draft: Partial<BusinessOnboardingDraft>, step: number) => void;
  completeBusinessOnboarding: (uid: string, draft: BusinessOnboardingDraft) => Promise<void>;

  // Profile updates
  updateStudentProfile: (uid: string, patch: Partial<StudentProfile>) => void;
  updateBusinessProfile: (uid: string, patch: Partial<BusinessProfile>) => void;
  toggleShortlistStudent: (studentId: string) => void;

  // Projects
  createProject: (project: Omit<Project, 'id' | 'applicantsCount' | 'createdAt' | 'updatedAt'>) => Project;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  updateProject: (projectId: string, patch: Partial<Project>) => void;

  // Applications & Hiring
  submitApplication: (params: {
    projectId: string;
    proposal: string;
    portfolioLink: string;
    estimatedDays: number;
  }) => boolean;
  updateApplicationStatus: (appId: string, status: ApplicationStatus) => void;
  hireApplicant: (params: {
    appId: string;
    agreedBudget: number;
    deadline: string;
    milestones: { title: string; description: string; amount: number; dueDate: string }[];
  }) => Assignment | null;

  // Workspace & Milestones
  submitMilestone: (assignmentId: string, milestoneId: string, note: string, link: string) => void;
  reviewMilestone: (
    assignmentId: string,
    milestoneId: string,
    approved: boolean,
    revisionNote?: string
  ) => void;
  sendMessage: (assignmentId: string, text: string, attachmentName?: string) => void;
  markConversationRead: (assignmentId: string) => void;

  // Disputes
  createDispute: (params: {
    assignmentId: string;
    category: string;
    description: string;
    evidence: string;
  }) => void;
  resolveDispute: (disputeId: string, status: 'reviewing' | 'resolved', resolution?: string) => void;

  // Admin actions
  setStudentVerification: (studentId: string, verified: boolean) => void;
  setBusinessVerification: (businessId: string, verified: boolean) => void;
  setAccountSuspension: (role: 'student' | 'business', targetId: string, suspended: boolean) => void;
  moderatePayment: (paymentId: string, status: PaymentRecord['status']) => void;

  // Notifications
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;

  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedMarketplace>(loadState);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);

  // Save state to localStorage cleanly (skipping on initial mount double writes)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Startup connection check & Auth listener
  useEffect(() => {
    testConnection()
      .then(() => setIsFirebaseConnected(true))
      .catch(() => setIsFirebaseConnected(false));

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const userRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const remote = snap.data() as UserAccount;
            setState((prev) => {
              const filtered = prev.users.filter((u) => u.uid !== remote.uid);
              return { ...prev, users: [remote, ...filtered], activeDemoUserId: null };
            });
          }
          // Load public open projects (bounded query)
          const pq = query(collection(db, 'projects'), where('status', '==', 'open'), limit(25));
          const pSnap = await getDocs(pq);
          if (!pSnap.empty) {
            const remoteProjects = pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) }));
            setState((prev) => {
              const merged = [...remoteProjects];
              for (const lp of prev.projects) {
                if (!merged.some((mp) => mp.id === lp.id)) merged.push(lp);
              }
              return { ...prev, projects: merged };
            });
          }
        } catch (err) {
          // Gracefully allow fallback when Firestore user doc isn't created yet
          console.warn('Firestore initial sync note:', err);
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const currentUser = useMemo<UserAccount | null>(() => {
    if (firebaseUser) {
      return state.users.find((u) => u.uid === firebaseUser.uid) ?? null;
    }
    if (state.activeDemoUserId) {
      return state.users.find((u) => u.uid === state.activeDemoUserId) ?? null;
    }
    return null;
  }, [firebaseUser, state.activeDemoUserId, state.users]);

  const isDemoMode = !firebaseUser && Boolean(currentUser);

  const pushLog = (prev: PersistedMarketplace, action: string, target: string): AdminLog[] => [
    {
      id: safeId('log'),
      adminName: currentUser?.displayName || 'Vikram Rao',
      action,
      target,
      timestamp: new Date().toISOString(),
    },
    ...prev.adminLogs.slice(0, 49),
  ];

  const pushNotification = (
    prev: PersistedMarketplace,
    userId: string,
    title: string,
    message: string,
    type: NotificationItem['type'],
    linkView?: string
  ): NotificationItem[] => [
    {
      id: safeId('ntf'),
      userId,
      title,
      message,
      type,
      read: false,
      linkView,
      createdAt: new Date().toISOString(),
    },
    ...prev.notifications,
  ];

  const signInWithGoogle = async (
    intendedRole: 'student' | 'business' | 'admin'
  ): Promise<UserAccount | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const now = new Date().toISOString();
      const userRef = doc(db, 'users', fbUser.uid);
      let account: UserAccount;

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          account = snap.data() as UserAccount;
        } else {
          // Rule-safe creation: never self-assign 'admin' in client Firestore create
          const safeRole: 'student' | 'business' =
            intendedRole === 'business' ? 'business' : 'student';
          account = {
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'WAYPOINT Member',
            role: safeRole,
            onboardingStatus: 'not_started',
            onboardingStep: 0,
            verified: false,
            status: 'active',
            avatarUrl: fbUser.photoURL || undefined,
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(userRef, {
            uid: account.uid,
            email: account.email,
            displayName: account.displayName,
            role: account.role,
            onboardingStatus: account.onboardingStatus,
            onboardingStep: account.onboardingStep,
            verified: account.verified,
            status: account.status,
            ...(account.avatarUrl ? { avatarUrl: account.avatarUrl } : {}),
            createdAt: account.createdAt,
            updatedAt: account.updatedAt,
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
      }

      setState((prev) => ({
        ...prev,
        activeDemoUserId: null,
        users: [account, ...prev.users.filter((u) => u.uid !== account.uid)],
      }));
      toast.success(`Signed in as ${account.displayName}`);
      return account;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in could not complete.';
      if (!msg.includes('popup-closed-by-user')) {
        toast.error('Google Sign-In unavailable in this window. You can explore with Demo Mode.');
      }
      return null;
    }
  };

  const loginDemoAccount = (role: UserRole): UserAccount => {
    const template = DEMO_USERS[role];
    const existing = state.users.find((u) => u.uid === template.uid) ?? template;
    setState((prev) => ({
      ...prev,
      activeDemoUserId: existing.uid,
      users: prev.users.some((u) => u.uid === existing.uid)
        ? prev.users
        : [existing, ...prev.users],
    }));
    toast.success(`Entered ${role.charAt(0).toUpperCase() + role.slice(1)} Demo Mode`);
    return existing;
  };

  const registerDemoAccount = (params: {
    role: 'student' | 'business';
    email: string;
    name: string;
  }): UserAccount => {
    const now = new Date().toISOString();
    const uid = safeId(params.role === 'student' ? 'stu' : 'biz');
    const account: UserAccount = {
      uid,
      email: params.email.trim().toLowerCase(),
      displayName: params.name.trim(),
      role: params.role,
      onboardingStatus: 'not_started',
      onboardingStep: 0,
      verified: false,
      status: 'active',
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      activeDemoUserId: uid,
      users: [account, ...prev.users],
      studentDrafts:
        params.role === 'student'
          ? {
              ...prev.studentDrafts,
              [uid]: {
                fullName: params.name.trim(),
                countryCode: '+91',
                phone: '',
                college: '',
                educationLevel: '',
                specialisation: '',
                academicYear: '',
                graduationYear: '2027',
                skills: [],
                experienceLevel: '',
                portfolioTypes: [],
                portfolioLinks: {},
                workPreference: '',
                availability: '',
              },
            }
          : prev.studentDrafts,
      businessDrafts:
        params.role === 'business'
          ? {
              ...prev.businessDrafts,
              [uid]: {
                businessName: '',
                industry: '',
                website: '',
                location: '',
                contactPerson: params.name.trim(),
                talentTypes: [],
                orgSize: '',
              },
            }
          : prev.businessDrafts,
    }));
    return account;
  };

  const loginWithDemoEmail = (email: string): UserAccount | null => {
    const normalized = email.trim().toLowerCase();
    const found = state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) return null;
    if (found.status === 'suspended') {
      toast.error('This account has been suspended. Contact WAYPOINT support.');
      return null;
    }
    setState((prev) => ({ ...prev, activeDemoUserId: found.uid }));
    toast.success(`Welcome back, ${found.displayName}`);
    return found;
  };

  const logout = async () => {
    if (firebaseUser) {
      await firebaseSignOut(auth);
    }
    setState((prev) => ({ ...prev, activeDemoUserId: null }));
    toast.success('Signed out of WAYPOINT');
  };

  const getStudentDraft = (uid: string) => state.studentDrafts[uid] || {};

  const saveStudentDraft = (
    uid: string,
    draft: Partial<StudentOnboardingDraft>,
    step: number
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      studentDrafts: {
        ...prev.studentDrafts,
        [uid]: { ...(prev.studentDrafts[uid] || ({} as StudentOnboardingDraft)), ...draft },
      },
      users: prev.users.map((u) =>
        u.uid === uid
          ? {
              ...u,
              onboardingStatus: u.onboardingStatus === 'completed' ? 'completed' : 'in_progress',
              onboardingStep: step,
              updatedAt: now,
            }
          : u
      ),
    }));
  };

  const completeStudentOnboarding = async (uid: string, draft: StudentOnboardingDraft) => {
    const now = new Date().toISOString();
    const finalEducation =
      draft.educationLevel === 'Other' && draft.customEducationLevel?.trim()
        ? draft.customEducationLevel.trim()
        : draft.educationLevel;
    const finalSpec =
      draft.specialisation === 'Other' && draft.customSpecialisation?.trim()
        ? draft.customSpecialisation.trim()
        : draft.specialisation;

    const profile: StudentProfile = {
      userId: uid,
      fullName: draft.fullName.trim(),
      phone: draft.phone.trim(),
      countryCode: draft.countryCode,
      college: draft.college.trim(),
      educationLevel: finalEducation,
      specialisation: finalSpec,
      academicYear: draft.academicYear,
      graduationYear: draft.graduationYear,
      skills: draft.skills,
      experienceLevel: draft.experienceLevel,
      portfolioTypes: draft.portfolioTypes,
      portfolioLinks: draft.portfolioLinks,
      workPreference: draft.workPreference,
      availability: draft.availability,
      bio: `${draft.academicYear} ${finalEducation} student in ${finalSpec} at ${draft.college.trim()}.`,
      rating: 5.0,
      completedProjects: 0,
      totalEarned: 0,
      verified: false,
      status: 'active',
      onboardingStatus: 'completed',
      reviews: [],
      createdAt: now,
      updatedAt: now,
    };

    if (firebaseUser && firebaseUser.uid === uid) {
      try {
        await setDoc(doc(db, 'studentProfiles', uid), {
          userId: profile.userId,
          fullName: profile.fullName,
          college: profile.college,
          educationLevel: profile.educationLevel,
          specialisation: profile.specialisation,
          academicYear: profile.academicYear,
          graduationYear: profile.graduationYear,
          skills: profile.skills.slice(0, 25),
          experienceLevel: profile.experienceLevel,
          portfolioTypes: profile.portfolioTypes.slice(0, 10),
          portfolioLinks: profile.portfolioLinks,
          workPreference: profile.workPreference,
          availability: profile.availability,
          bio: profile.bio,
          rating: 5,
          completedProjects: 0,
          totalEarned: 0,
          verified: false,
          status: 'active',
          onboardingStatus: 'completed',
          createdAt: now,
          updatedAt: now,
        });
        await updateDoc(doc(db, 'users', uid), {
          displayName: profile.fullName,
          phone: profile.phone || '',
          countryCode: profile.countryCode || '+91',
          onboardingStatus: 'completed',
          onboardingStep: 12,
          updatedAt: now,
        });
      } catch (err) {
        console.warn('Firestore student onboarding sync fallback:', err);
      }
    }

    setState((prev) => ({
      ...prev,
      students: [profile, ...prev.students.filter((s) => s.userId !== uid)],
      users: prev.users.map((u) =>
        u.uid === uid
          ? {
              ...u,
              displayName: profile.fullName,
              phone: profile.phone,
              countryCode: profile.countryCode,
              onboardingStatus: 'completed',
              onboardingStep: 12,
              updatedAt: now,
            }
          : u
      ),
      notifications: pushNotification(
        prev,
        uid,
        'Welcome to WAYPOINT',
        'Your student profile is live. Explore paid projects matched to your skills.',
        'verification',
        'explore'
      ),
    }));
    toast.success('Your WAYPOINT student profile is ready.');
  };

  const getBusinessDraft = (uid: string) => state.businessDrafts[uid] || {};

  const saveBusinessDraft = (
    uid: string,
    draft: Partial<BusinessOnboardingDraft>,
    step: number
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      businessDrafts: {
        ...prev.businessDrafts,
        [uid]: { ...(prev.businessDrafts[uid] || ({} as BusinessOnboardingDraft)), ...draft },
      },
      users: prev.users.map((u) =>
        u.uid === uid
          ? {
              ...u,
              onboardingStatus: u.onboardingStatus === 'completed' ? 'completed' : 'in_progress',
              onboardingStep: step,
              updatedAt: now,
            }
          : u
      ),
    }));
  };

  const completeBusinessOnboarding = async (uid: string, draft: BusinessOnboardingDraft) => {
    const now = new Date().toISOString();
    const finalIndustry =
      draft.industry === 'Other' && draft.customIndustry?.trim()
        ? draft.customIndustry.trim()
        : draft.industry;

    const profile: BusinessProfile = {
      userId: uid,
      businessName: draft.businessName.trim(),
      industry: finalIndustry,
      website: draft.website.trim(),
      location: draft.location.trim(),
      contactPerson: draft.contactPerson.trim(),
      talentTypes: draft.talentTypes,
      orgSize: draft.orgSize,
      description: `${draft.businessName.trim()} is a ${draft.orgSize.toLowerCase()} team in ${finalIndustry} based in ${draft.location.trim()}.`,
      verified: false,
      status: 'active',
      onboardingStatus: 'completed',
      createdAt: now,
      updatedAt: now,
    };

    if (firebaseUser && firebaseUser.uid === uid) {
      try {
        await setDoc(doc(db, 'businessProfiles', uid), {
          ...profile,
          talentTypes: profile.talentTypes.slice(0, 15),
        });
        await updateDoc(doc(db, 'users', uid), {
          displayName: profile.contactPerson,
          onboardingStatus: 'completed',
          onboardingStep: 7,
          updatedAt: now,
        });
      } catch (err) {
        console.warn('Firestore business onboarding sync fallback:', err);
      }
    }

    setState((prev) => ({
      ...prev,
      businesses: [profile, ...prev.businesses.filter((b) => b.userId !== uid)],
      users: prev.users.map((u) =>
        u.uid === uid
          ? {
              ...u,
              displayName: profile.contactPerson,
              onboardingStatus: 'completed',
              onboardingStep: 7,
              updatedAt: now,
            }
          : u
      ),
    }));
    toast.success('Your business workspace is ready.');
  };

  const updateStudentProfile = (uid: string, patch: Partial<StudentProfile>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.userId === uid ? { ...s, ...patch, updatedAt: now } : s
      ),
      users: patch.fullName
        ? prev.users.map((u) => (u.uid === uid ? { ...u, displayName: patch.fullName! } : u))
        : prev.users,
    }));
    toast.success('Profile updated');
  };

  const updateBusinessProfile = (uid: string, patch: Partial<BusinessProfile>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.userId === uid ? { ...b, ...patch, updatedAt: now } : b
      ),
    }));
    toast.success('Business profile updated');
  };

  const toggleShortlistStudent = (studentId: string) => {
    setState((prev) => {
      const exists = prev.shortlistedStudentIds.includes(studentId);
      toast.success(exists ? 'Removed from shortlist' : 'Student shortlisted');
      return {
        ...prev,
        shortlistedStudentIds: exists
          ? prev.shortlistedStudentIds.filter((id) => id !== studentId)
          : [...prev.shortlistedStudentIds, studentId],
      };
    });
  };

  const createProject = (
    input: Omit<Project, 'id' | 'applicantsCount' | 'createdAt' | 'updatedAt'>
  ): Project => {
    const now = new Date().toISOString();
    const project: Project = {
      ...input,
      id: safeId('prj'),
      applicantsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    if (firebaseUser && firebaseUser.uid === project.ownerId) {
      setDoc(doc(db, 'projects', project.id), project).catch((err) =>
        console.warn('Project Firestore sync note:', err)
      );
    }

    setState((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
    }));
    toast.success(
      project.status === 'draft' ? 'Project saved as draft' : 'Project published to marketplace'
    );
    return project;
  };

  const updateProjectStatus = (projectId: string, status: ProjectStatus) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.projects.find((p) => p.id === projectId);
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, status, updatedAt: now } : p
        ),
        adminLogs:
          currentUser?.role === 'admin' && target
            ? pushLog(prev, `Project ${status.replace(/_/g, ' ')}`, target.title)
            : prev.adminLogs,
      };
    });
    toast.success(`Project status updated to ${status.replace(/_/g, ' ')}`);
  };

  const updateProject = (projectId: string, patch: Partial<Project>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: now } : p
      ),
    }));
  };

  const submitApplication = (params: {
    projectId: string;
    proposal: string;
    portfolioLink: string;
    estimatedDays: number;
  }): boolean => {
    if (!currentUser || currentUser.role !== 'student') return false;
    const duplicate = state.applications.some(
      (a) =>
        a.projectId === params.projectId &&
        a.studentId === currentUser.uid &&
        a.status !== 'withdrawn'
    );
    if (duplicate) {
      toast.error('You have already applied to this project.');
      return false;
    }

    const project = state.projects.find((p) => p.id === params.projectId);
    const student = state.students.find((s) => s.userId === currentUser.uid);
    if (!project) return false;

    const now = new Date().toISOString();
    const application: Application = {
      id: safeId('app'),
      projectId: project.id,
      projectTitle: project.title,
      businessId: project.ownerId,
      businessName: project.businessName,
      studentId: currentUser.uid,
      studentName: student?.fullName || currentUser.displayName,
      studentCollege: student?.college || 'University Student',
      studentYear: student?.academicYear || 'Student',
      studentSkills: student?.skills.slice(0, 5) || [],
      studentRating: student?.rating || 5.0,
      studentVerified: student?.verified || false,
      proposal: params.proposal.trim(),
      portfolioLink: params.portfolioLink.trim(),
      estimatedDays: Math.max(1, params.estimatedDays),
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      applications: [application, ...prev.applications],
      projects: prev.projects.map((p) =>
        p.id === project.id ? { ...p, applicantsCount: p.applicantsCount + 1 } : p
      ),
      notifications: pushNotification(
        prev,
        project.ownerId,
        'New Application Received',
        `${application.studentName} applied to ${project.title}.`,
        'application',
        'applications'
      ),
    }));
    toast.success('Application submitted successfully');
    return true;
  };

  const updateApplicationStatus = (appId: string, status: ApplicationStatus) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === appId);
      if (!app) return prev;
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === appId ? { ...a, status, updatedAt: now } : a
        ),
        notifications: pushNotification(
          prev,
          app.studentId,
          `Application ${status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
          `Your application for ${app.projectTitle} is now ${status.replace(/_/g, ' ')}.`,
          'application',
          'applications'
        ),
      };
    });
    toast.success(`Application marked as ${status.replace(/_/g, ' ')}`);
  };

  const hireApplicant = (params: {
    appId: string;
    agreedBudget: number;
    deadline: string;
    milestones: { title: string; description: string; amount: number; dueDate: string }[];
  }): Assignment | null => {
    const app = state.applications.find((a) => a.id === params.appId);
    if (!app) return null;
    const project = state.projects.find((p) => p.id === app.projectId);
    const now = new Date().toISOString();
    const assignmentId = safeId('asg');

    const builtMilestones: Milestone[] = params.milestones.map((m, i) => ({
      id: safeId('ms'),
      title: m.title.trim(),
      description: m.description.trim(),
      amount: Number(m.amount),
      dueDate: m.dueDate || params.deadline,
      status: i === 0 ? 'in_progress' : 'pending',
    }));

    const assignment: Assignment = {
      id: assignmentId,
      projectId: app.projectId,
      projectTitle: app.projectTitle,
      studentId: app.studentId,
      studentName: app.studentName,
      studentCollege: app.studentCollege,
      businessId: app.businessId,
      businessName: app.businessName,
      agreedBudget: params.agreedBudget,
      deadline: params.deadline,
      status: 'active',
      progress: 0,
      requirements: project?.description || 'Deliver agreed project milestones cleanly on schedule.',
      milestones: builtMilestones,
      activities: [
        {
          id: safeId('act'),
          text: `Hired ${app.studentName} and launched shared workspace`,
          actor: currentUser?.displayName || app.businessName,
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const newPayments: PaymentRecord[] = builtMilestones.map((m, idx) => ({
      id: safeId('pay'),
      assignmentId,
      projectTitle: app.projectTitle,
      studentId: app.studentId,
      studentName: app.studentName,
      businessId: app.businessId,
      businessName: app.businessName,
      milestoneTitle: m.title,
      amount: m.amount,
      status: idx === 0 ? 'escrow' : 'pending',
      reference: `WP-ESC-${Date.now().toString().slice(-6)}${idx}`,
      createdAt: now,
      updatedAt: now,
    }));

    setState((prev) => ({
      ...prev,
      assignments: [assignment, ...prev.assignments],
      payments: [...newPayments, ...prev.payments],
      applications: prev.applications.map((a) =>
        a.id === app.id ? { ...a, status: 'accepted', updatedAt: now } : a
      ),
      projects: prev.projects.map((p) =>
        p.id === app.projectId ? { ...p, status: 'in_progress', updatedAt: now } : p
      ),
      notifications: pushNotification(
        prev,
        app.studentId,
        'You Were Hired',
        `${app.businessName} accepted your proposal for ${app.projectTitle}. Workspace is now open.`,
        'hire',
        'active'
      ),
    }));
    toast.success(`Hired ${app.studentName} — workspace created`);
    return assignment;
  };

  const computeProgress = (milestones: Milestone[]) => {
    if (milestones.length === 0) return 0;
    const score = milestones.reduce((acc, m) => {
      if (m.status === 'approved') return acc + 1;
      if (m.status === 'submitted') return acc + 0.65;
      if (m.status === 'in_progress') return acc + 0.25;
      return acc;
    }, 0);
    return Math.round((score / milestones.length) * 100);
  };

  const submitMilestone = (
    assignmentId: string,
    milestoneId: string,
    note: string,
    link: string
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.assignments.find((a) => a.id === assignmentId);
      if (!target) return prev;
      const updatedMilestones = target.milestones.map((m) =>
        m.id === milestoneId
          ? {
              ...m,
              status: 'submitted' as const,
              submissionNote: note.trim(),
              submissionLink: link.trim(),
              submittedAt: now,
            }
          : m
      );
      const ms = target.milestones.find((m) => m.id === milestoneId);
      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                milestones: updatedMilestones,
                progress: computeProgress(updatedMilestones),
                activities: [
                  {
                    id: safeId('act'),
                    text: `Submitted deliverable for "${ms?.title || 'Milestone'}"`,
                    actor: currentUser?.displayName || target.studentName,
                    timestamp: now,
                  },
                  ...a.activities,
                ],
                updatedAt: now,
              }
            : a
        ),
        notifications: pushNotification(
          prev,
          target.businessId,
          'Deliverable Submitted',
          `${target.studentName} submitted work for "${ms?.title || 'Milestone'}" in ${target.projectTitle}.`,
          'milestone',
          'active'
        ),
      };
    });
    toast.success('Deliverable submitted for review');
  };

  const reviewMilestone = (
    assignmentId: string,
    milestoneId: string,
    approved: boolean,
    revisionNote?: string
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.assignments.find((a) => a.id === assignmentId);
      if (!target) return prev;
      const ms = target.milestones.find((m) => m.id === milestoneId);
      let nextActivated = false;

      const updatedMilestones = target.milestones.map((m) => {
        if (m.id === milestoneId) {
          return approved
            ? { ...m, status: 'approved' as const, approvedAt: now, revisionNote: undefined }
            : { ...m, status: 'revision_requested' as const, revisionNote: revisionNote?.trim() || 'Please refine deliverables and resubmit.' };
        }
        if (approved && !nextActivated && m.status === 'pending') {
          nextActivated = true;
          return { ...m, status: 'in_progress' as const };
        }
        return m;
      });

      const allApproved = updatedMilestones.every((m) => m.status === 'approved');
      const updatedPayments = approved
        ? prev.payments.map((p) =>
            p.assignmentId === assignmentId && p.milestoneTitle === ms?.title
              ? { ...p, status: 'completed' as const, updatedAt: now }
              : p
          )
        : prev.payments;

      const updatedStudents =
        approved && ms
          ? prev.students.map((s) =>
              s.userId === target.studentId
                ? {
                    ...s,
                    totalEarned: s.totalEarned + ms.amount,
                    completedProjects: allApproved ? s.completedProjects + 1 : s.completedProjects,
                  }
                : s
            )
          : prev.students;

      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                milestones: updatedMilestones,
                progress: computeProgress(updatedMilestones),
                status: allApproved ? 'completed' : a.status,
                activities: [
                  {
                    id: safeId('act'),
                    text: approved
                      ? `Approved "${ms?.title || 'Milestone'}" and recorded release (₹${(ms?.amount || 0).toLocaleString('en-IN')})`
                      : `Requested revisions on "${ms?.title || 'Milestone'}"`,
                    actor: currentUser?.displayName || target.businessName,
                    timestamp: now,
                  },
                  ...a.activities,
                ],
                updatedAt: now,
              }
            : a
        ),
        projects: allApproved
          ? prev.projects.map((p) =>
              p.id === target.projectId ? { ...p, status: 'completed', updatedAt: now } : p
            )
          : prev.projects,
        payments: updatedPayments,
        students: updatedStudents,
        notifications: pushNotification(
          prev,
          target.studentId,
          approved ? 'Milestone Approved' : 'Revision Requested',
          approved
            ? `${target.businessName} approved "${ms?.title}" (₹${(ms?.amount || 0).toLocaleString('en-IN')}).`
            : `${target.businessName} requested updates on "${ms?.title}".`,
          'milestone',
          'active'
        ),
      };
    });
    toast.success(approved ? 'Milestone approved' : 'Revision request sent');
  };

  const sendMessage = (assignmentId: string, text: string, attachmentName?: string) => {
    if (!currentUser || !text.trim()) return;
    const asg = state.assignments.find((a) => a.id === assignmentId);
    if (!asg) return;
    const now = new Date().toISOString();
    const msg: ChatMessage = {
      id: safeId('msg'),
      assignmentId,
      projectTitle: asg.projectTitle,
      senderId: currentUser.uid,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text: text.trim(),
      attachmentName: attachmentName?.trim() || undefined,
      readBy: [currentUser.uid],
      createdAt: now,
    };

    const recipientId = currentUser.uid === asg.studentId ? asg.businessId : asg.studentId;
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
      notifications: pushNotification(
        prev,
        recipientId,
        `New message from ${currentUser.displayName}`,
        text.trim().slice(0, 90),
        'message',
        'messages'
      ),
    }));
  };

  const markConversationRead = (assignmentId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.assignmentId === assignmentId && !m.readBy.includes(currentUser.uid)
          ? { ...m, readBy: [...m.readBy, currentUser.uid] }
          : m
      ),
    }));
  };

  const createDispute = (params: {
    assignmentId: string;
    category: string;
    description: string;
    evidence: string;
  }) => {
    if (!currentUser) return;
    const asg = state.assignments.find((a) => a.id === params.assignmentId);
    if (!asg) return;
    const now = new Date().toISOString();
    const dispute: DisputeRecord = {
      id: safeId('dsp'),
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
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      disputes: [dispute, ...prev.disputes],
      assignments: prev.assignments.map((a) =>
        a.id === asg.id ? { ...a, status: 'disputed', updatedAt: now } : a
      ),
      notifications: pushNotification(
        prev,
        DEMO_USERS.admin.uid,
        'New Dispute Opened',
        `${currentUser.displayName} opened a dispute on ${asg.projectTitle}.`,
        'dispute',
        'disputes'
      ),
    }));
    toast.success('Dispute submitted for admin review');
  };

  const resolveDispute = (
    disputeId: string,
    status: 'reviewing' | 'resolved',
    resolution?: string
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.disputes.find((d) => d.id === disputeId);
      return {
        ...prev,
        disputes: prev.disputes.map((d) =>
          d.id === disputeId
            ? { ...d, status, resolution: resolution ?? d.resolution, updatedAt: now }
            : d
        ),
        assignments:
          status === 'resolved' && target
            ? prev.assignments.map((a) =>
                a.id === target.assignmentId ? { ...a, status: 'active', updatedAt: now } : a
              )
            : prev.assignments,
        adminLogs: target
          ? pushLog(prev, `Dispute marked ${status}`, target.projectTitle)
          : prev.adminLogs,
      };
    });
    toast.success(`Dispute marked as ${status}`);
  };

  const setStudentVerification = (studentId: string, verified: boolean) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const stu = prev.students.find((s) => s.userId === studentId);
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.userId === studentId ? { ...s, verified, updatedAt: now } : s
        ),
        users: prev.users.map((u) => (u.uid === studentId ? { ...u, verified, updatedAt: now } : u)),
        adminLogs: stu
          ? pushLog(prev, verified ? 'Verified student' : 'Revoked student verification', stu.fullName)
          : prev.adminLogs,
      };
    });
    toast.success(verified ? 'Student account verified' : 'Verification removed');
  };

  const setBusinessVerification = (businessId: string, verified: boolean) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const biz = prev.businesses.find((b) => b.userId === businessId);
      return {
        ...prev,
        businesses: prev.businesses.map((b) =>
          b.userId === businessId ? { ...b, verified, updatedAt: now } : b
        ),
        projects: prev.projects.map((p) =>
          p.ownerId === businessId ? { ...p, businessVerified: verified } : p
        ),
        users: prev.users.map((u) => (u.uid === businessId ? { ...u, verified, updatedAt: now } : u)),
        adminLogs: biz
          ? pushLog(prev, verified ? 'Verified business' : 'Revoked business verification', biz.businessName)
          : prev.adminLogs,
      };
    });
    toast.success(verified ? 'Business account verified' : 'Verification removed');
  };

  const setAccountSuspension = (
    role: 'student' | 'business',
    targetId: string,
    suspended: boolean
  ) => {
    const status = suspended ? 'suspended' : 'active';
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      students:
        role === 'student'
          ? prev.students.map((s) => (s.userId === targetId ? { ...s, status, updatedAt: now } : s))
          : prev.students,
      businesses:
        role === 'business'
          ? prev.businesses.map((b) =>
              b.userId === targetId ? { ...b, status, updatedAt: now } : b
            )
          : prev.businesses,
      users: prev.users.map((u) => (u.uid === targetId ? { ...u, status, updatedAt: now } : u)),
      adminLogs: pushLog(prev, suspended ? `Suspended ${role}` : `Restored ${role}`, targetId),
    }));
    toast.success(suspended ? 'Account suspended' : 'Account restored');
  };

  const moderatePayment = (paymentId: string, status: PaymentRecord['status']) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status, updatedAt: now } : p
      ),
      adminLogs: pushLog(prev, `Payment set to ${status}`, paymentId),
    }));
    toast.success(`Payment updated to ${status}`);
  };

  const markNotificationRead = (notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.uid ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    toast.success('Demo dataset reset to defaults');
  };

  return (
    <DataContext.Provider
      value={{
        currentUser,
        authReady,
        isDemoMode,
        isFirebaseConnected,
        students: state.students,
        businesses: state.businesses,
        projects: state.projects,
        applications: state.applications,
        assignments: state.assignments,
        messages: state.messages,
        payments: state.payments,
        disputes: state.disputes,
        notifications: state.notifications,
        adminLogs: state.adminLogs,
        shortlistedStudentIds: state.shortlistedStudentIds,
        users: state.users,
        signInWithGoogle,
        loginDemoAccount,
        registerDemoAccount,
        loginWithDemoEmail,
        logout,
        getStudentDraft,
        saveStudentDraft,
        completeStudentOnboarding,
        getBusinessDraft,
        saveBusinessDraft,
        completeBusinessOnboarding,
        updateStudentProfile,
        updateBusinessProfile,
        toggleShortlistStudent,
        createProject,
        updateProjectStatus,
        updateProject,
        submitApplication,
        updateApplicationStatus,
        hireApplicant,
        submitMilestone,
        reviewMilestone,
        sendMessage,
        markConversationRead,
        createDispute,
        resolveDispute,
        setStudentVerification,
        setBusinessVerification,
        setAccountSuspension,
        moderatePayment,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useWaypoint(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useWaypoint must be used inside DataProvider');
  return ctx;
}
