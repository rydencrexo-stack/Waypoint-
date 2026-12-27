import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  Globe,
  History,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import { useTheme } from '../services/themeStore';
import type {
  Application,
  Project,
  ProjectRoleSlot,
  StudentProfile,
  UserAccount,
  WorkMode,
} from '../types/waypoint';
import { cn, formatCurrency, formatDate, safeId } from '../lib/utils';
import { matchStudentsForCriteria } from '../lib/matching';
import { DashboardShell, type NavItem } from './DashboardShell';
import { MessagesView } from './MessagesView';
import { ProjectWorkspace } from './ProjectWorkspace';
import { EarningsAndInvoices } from './EarningsAndInvoices';
import {
  BlockedUsersPanel,
  VerificationSubmissionCard,
} from './ReportsAndSafety';
import { AppearanceSettings } from './ui/ThemeSwitcher';
import {
  Button,
  EmptyState,
  GlassSelect,
  ImageWithFallback,
  Input,
  Label,
  Modal,
  Select,
  StatCell,
  StatusText,
  StripedProgressBar,
  Textarea,
} from './ui/Primitives';

interface BusinessDashboardProps {
  user: UserAccount;
  onLogout: () => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function BusinessDashboard({ user, onLogout }: BusinessDashboardProps) {
  const { theme } = useTheme();
  const {
    businesses,
    students,
    projects,
    applications,
    assignments,
    payments,
    reviews,
    conversations,
    savedStudents,
    talentCollections,
    skillAssessments,
    serverConfig,
    toggleSaveStudent,
    createTalentCollection,
    updateTalentCollection,
    deleteTalentCollection,
    inviteStudentToProject,
    getOrCreateConversation,
    createProject,
    updateProject,
    deleteProject,
    updateProjectStatus,
    updateApplicationStatus,
    hireApplicant,
    updateBusinessProfile,
    uploadAvatar,
    updateNotificationPrefs,
    resendEmailVerification,
    refreshAuthUser,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [openWorkspaceId, setOpenWorkspaceId] = useState<string | null>(null);

  // Create / Edit Project fields
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState('Development');
  const [pDesc, setPDesc] = useState('');
  const [pSkills, setPSkills] = useState('React, TypeScript');
  const [pBudget, setPBudget] = useState('5000');
  const [pBudgetMax, setPBudgetMax] = useState('');
  const [pBudgetType, setPBudgetType] = useState<'fixed' | 'negotiable'>('fixed');
  const [pBiddingEnabled, setPBiddingEnabled] = useState(true);
  const [pExperience, setPExperience] = useState('Intermediate');
  const [pLocation, setPLocation] = useState('Remote');
  const [pDuration, setPDuration] = useState('2 weeks');
  const [pDeadline, setPDeadline] = useState('2027-02-01');
  const [pWorkMode, setPWorkMode] = useState<WorkMode>('remote');
  const [pDeliverables, setPDeliverables] = useState('Working prototype\nDocumentation & handoff');
  const [pStudentsReq, setPStudentsReq] = useState('1');
  const [pIsTeam, setPIsTeam] = useState(false);
  const [pTeamRoles, setPTeamRoles] = useState<ProjectRoleSlot[]>([]);

  // Find Students & Instant Match
  const [stuQuery, setStuQuery] = useState('');
  const [stuSkillFilter, setStuSkillFilter] = useState('');
  const [stuLocationFilter, setStuLocationFilter] = useState('');
  const [stuYearFilter, setStuYearFilter] = useState('All');
  const [stuAvailabilityFilter, setStuAvailabilityFilter] = useState('Any');
  const [stuMinRating, setStuMinRating] = useState('');
  const [stuVerifiedOnly, setStuVerifiedOnly] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [aiTalentMatches, setAiTalentMatches] = useState<{ studentId: string; score: number; reason: string }[] | null>(null);
  const [aiMatching, setAiMatching] = useState(false);

  // Instant match criteria
  const [matchSkills, setMatchSkills] = useState('');
  const [matchBudget, setMatchBudget] = useState('');

  // Collections
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [collectionNoteDrafts, setCollectionNoteDrafts] = useState<Record<string, string>>({});

  // Invite modal
  const [inviteStudent, setInviteStudent] = useState<StudentProfile | null>(null);
  const [inviteProjectId, setInviteProjectId] = useState('');
  const [inviteNote, setInviteNote] = useState('');

  // Applications view toggle & negotiate modal
  const [appViewMode, setAppViewMode] = useState<'cards' | 'compare'>('cards');
  const [negotiateApp, setNegotiateApp] = useState<Application | null>(null);
  const [negotiateNote, setNegotiateNote] = useState('');

  // Task / Active Hires filter
  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'in_progress' | 'done'>('all');
  const [profileTab, setProfileTab] = useState<'projects' | 'talent'>('projects');
  const [editingProfile, setEditingProfile] = useState(false);

  // Hire modal
  const [hireApp, setHireApp] = useState<Application | null>(null);
  const [hireBudget, setHireBudget] = useState('5000');
  const [hireDeadline, setHireDeadline] = useState('2027-01-30');
  const [hireRoleName, setHireRoleName] = useState('');
  const [milestones, setMilestones] = useState([
    { title: 'Initial Architecture & Plan', description: 'Confirm deliverables and milestones.', amount: '2000', dueDate: '2027-01-15' },
    { title: 'Final Delivery & QA', description: 'Complete work ready for sign-off.', amount: '3000', dueDate: '2027-01-30' },
  ]);

  const bizProfile =
    businesses.find((b) => b.userId === user.uid) || {
      userId: user.uid,
      businessName: user.displayName,
      industry: 'Technology',
      website: '',
      location: 'Remote',
      contactPerson: user.displayName,
      talentTypes: [],
      orgSize: '1–10 people',
      description: '',
      verified: user.verified,
      status: user.status,
      onboardingStatus: user.onboardingStatus,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

  const [editBizName, setEditBizName] = useState(bizProfile.businessName);
  const [editBizDesc, setEditBizDesc] = useState(bizProfile.description);
  const [editBizWebsite, setEditBizWebsite] = useState(bizProfile.website);
  const [editBizLocation, setEditBizLocation] = useState(bizProfile.location);

  const myProjects = projects.filter((p) => p.ownerId === user.uid);
  const myApps = applications.filter((a) => a.businessId === user.uid);
  const myAssignments = assignments.filter((a) => a.businessId === user.uid);
  const myPayments = payments.filter((p) => p.businessId === user.uid);
  const mySavedStudents = savedStudents.filter((s) => s.businessId === user.uid);
  const myCollections = talentCollections.filter((c) => c.businessId === user.uid);
  const myConversationsCount = conversations.filter((c) => c.participantIds.includes(user.uid)).length;

  const totalSpend = myPayments
    .filter((p) => p.status === 'completed')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingApprovals = myAssignments.reduce(
    (acc, a) => acc + a.milestones.filter((m) => m.status === 'submitted').length,
    0
  );

  const savedStudentIds = useMemo(
    () => new Set(mySavedStudents.map((s) => s.studentId)),
    [mySavedStudents]
  );

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (stuVerifiedOnly && !s.verified) return false;
      if (stuYearFilter !== 'All' && s.academicYear !== stuYearFilter) return false;
      if (stuAvailabilityFilter !== 'Any' && s.availability !== stuAvailabilityFilter) return false;
      if (stuMinRating && s.rating < Number(stuMinRating)) return false;
      if (stuLocationFilter.trim() && !(s.location || '').toLowerCase().includes(stuLocationFilter.toLowerCase())) {
        return false;
      }
      if (stuSkillFilter.trim()) {
        const sk = stuSkillFilter.toLowerCase();
        if (!s.skills.some((x) => x.toLowerCase().includes(sk))) return false;
      }
      if (stuQuery.trim()) {
        const q = stuQuery.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.college.toLowerCase().includes(q) ||
          s.specialisation.toLowerCase().includes(q) ||
          s.skills.some((sk) => sk.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [students, stuQuery, stuSkillFilter, stuLocationFilter, stuYearFilter, stuAvailabilityFilter, stuMinRating, stuVerifiedOnly]);

  const instantMatches = useMemo(() => {
    const reqSkills = matchSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return matchStudentsForCriteria(
      students,
      {
        requiredSkills: reqSkills,
        budget: matchBudget ? Number(matchBudget) : undefined,
        availability: stuAvailabilityFilter,
      },
      reviews,
      skillAssessments
    ).slice(0, 6);
  }, [students, matchSkills, matchBudget, stuAvailabilityFilter, reviews, skillAssessments]);

  const spendByMonth = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; month: string; spend: number; projects: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        month: MONTH_NAMES[d.getMonth()],
        spend: 0,
        projects: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    myPayments
      .filter((p) => p.status === 'completed')
      .forEach((p) => {
        const b = map.get((p.createdAt || '').slice(0, 7));
        if (b) b.spend += p.amount;
      });
    myProjects.forEach((p) => {
      const b = map.get((p.createdAt || '').slice(0, 7));
      if (b) b.projects += 1;
    });
    return buckets;
  }, [myPayments, myProjects]);

  const chartColors =
    theme === 'brown'
      ? { grid: 'rgba(59, 36, 24, 0.14)', axis: '#6b4937', bar: '#3b2418', tipBg: '#f8f2e8', tipText: '#3b2418' }
      : theme === 'sage'
      ? { grid: 'rgba(32, 30, 26, 0.14)', axis: '#3e3b33', bar: '#e8412c', tipBg: '#f7f5ef', tipText: '#201e1a' }
      : { grid: '#222222', axis: '#71717a', bar: '#e4e4e7', tipBg: '#101010', tipText: '#ffffff' };

  const resetProjectForm = () => {
    setEditingProjectId(null);
    setPTitle('');
    setPDesc('');
    setPBudget('5000');
    setPBudgetMax('');
    setPBudgetType('fixed');
    setPBiddingEnabled(true);
    setPIsTeam(false);
    setPTeamRoles([]);
  };

  const loadProjectForEdit = (p: Project) => {
    setEditingProjectId(p.id);
    setPTitle(p.title);
    setPCategory(p.category);
    setPDesc(p.description);
    setPSkills(p.requiredSkills.join(', '));
    setPBudget(String(p.budget));
    setPBudgetMax(p.budgetMax ? String(p.budgetMax) : '');
    setPBudgetType(p.budgetType || 'fixed');
    setPBiddingEnabled(Boolean(p.biddingEnabled));
    setPExperience(p.experienceLevel || 'Intermediate');
    setPLocation(p.location || '');
    setPDuration(p.duration);
    setPDeadline(p.deadline);
    setPWorkMode(p.workMode);
    setPDeliverables(p.deliverables.join('\n'));
    setPStudentsReq(String(p.studentsRequired));
    setPIsTeam(Boolean(p.isTeamProject));
    setPTeamRoles(p.teamRoles || []);
    setView('post');
  };

  const handlePublishProject = async (status: 'draft' | 'open') => {
    if (!pTitle.trim() || !pDesc.trim()) {
      toast.error('Please enter a project title and description.');
      return;
    }
    const payload = {
      ownerId: user.uid,
      businessName: bizProfile.businessName,
      businessVerified: bizProfile.verified,
      title: pTitle.trim(),
      category: pCategory,
      description: pDesc.trim(),
      requiredSkills: pSkills.split(',').map((s) => s.trim()).filter(Boolean),
      budget: Math.max(50, Number(pBudget) || 500),
      budgetMax: pBudgetMax ? Number(pBudgetMax) : undefined,
      budgetType: pBudgetType,
      biddingEnabled: pBiddingEnabled,
      experienceLevel: pExperience,
      location: pLocation.trim() || undefined,
      duration: pDuration.trim() || '2 weeks',
      deadline: pDeadline,
      workMode: pWorkMode,
      deliverables: pDeliverables.split('\n').map((l) => l.trim()).filter(Boolean),
      studentsRequired: pIsTeam ? Math.max(1, pTeamRoles.length || Number(pStudentsReq) || 1) : Math.max(1, Number(pStudentsReq) || 1),
      isTeamProject: pIsTeam,
      teamRoles: pIsTeam ? pTeamRoles : [],
      status,
    };
    if (editingProjectId) {
      await updateProject(editingProjectId, payload);
    } else {
      await createProject(payload);
    }
    resetProjectForm();
    setView('my-projects');
  };

  const milestoneSum = milestones.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
  const agreedBudgetNum = Number(hireBudget) || 0;

  const handleConfirmHire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hireApp) return;
    if (milestoneSum !== agreedBudgetNum) {
      toast.error(
        `Milestone amounts (${formatCurrency(milestoneSum)}) must equal agreed budget (${formatCurrency(agreedBudgetNum)}).`
      );
      return;
    }
    const project = projects.find((p) => p.id === hireApp.projectId);
    if (project?.isTeamProject && hireRoleName) {
      const slot = project.teamRoles?.find((r) => r.roleName === hireRoleName);
      if (slot?.assignedStudentId) {
        toast.error(`The role "${hireRoleName}" is already filled.`);
        return;
      }
    }
    const asg = await hireApplicant({
      appId: hireApp.id,
      agreedBudget: agreedBudgetNum,
      deadline: hireDeadline,
      roleName: hireRoleName || undefined,
      milestones: milestones.map((m) => ({
        title: m.title.trim(),
        description: m.description.trim(),
        amount: Number(m.amount) || 0,
        dueDate: m.dueDate,
      })),
    });
    if (asg) {
      setHireApp(null);
      setOpenWorkspaceId(asg.id);
    }
  };

  const handleRunAiTalent = async () => {
    setAiMatching(true);
    try {
      const res = await fetch('/api/ai/match-talent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criteria: { requiredSkills: matchSkills.split(',').map((s) => s.trim()).filter(Boolean), budget: Number(matchBudget) || undefined },
          students: students.filter((s) => s.status !== 'suspended'),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'AI talent matching is not configured.');
        return;
      }
      setAiTalentMatches(data.matches || []);
      toast.success('AI-assisted talent ranking updated.');
    } catch {
      toast.error('Failed to contact AI matching endpoint.');
    } finally {
      setAiMatching(false);
    }
  };

  const handleMessageStudent = async (stu: StudentProfile) => {
    const conv = await getOrCreateConversation({
      otherUserId: stu.userId,
      otherUserName: stu.fullName,
    });
    if (conv) setView('messages');
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteStudent || !inviteProjectId) return;
    const proj = myProjects.find((p) => p.id === inviteProjectId);
    if (!proj) return;
    const ok = await inviteStudentToProject(inviteStudent, proj, inviteNote.trim() || undefined);
    if (ok) {
      setInviteStudent(null);
      setInviteNote('');
      setInviteProjectId('');
    }
  };

  const prefs = user.notificationPrefs || {
    emailApplications: true,
    emailMessages: true,
    emailMilestones: true,
    emailDeadlines: true,
    emailPayments: true,
  };

  const navItems: NavItem[] = [
<<<<<<< HEAD
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
    { id: 'post', label: editingProjectId ? 'Edit Project' : 'Post a Project', icon: FilePlus2, group: 'Workspace' },
    { id: 'my-projects', label: 'My Projects', icon: FolderOpen, badge: myProjects.length, group: 'Hiring' },
    { id: 'students', label: 'Find Talent', icon: Users, group: 'Hiring' },
    { id: 'collections', label: 'Saved & Lists', icon: Bookmark, badge: mySavedStudents.length, group: 'Hiring' },
=======
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'post', label: editingProjectId ? 'Edit Project' : 'Post a Project', icon: FilePlus2 },
    { id: 'my-projects', label: 'My Projects', icon: FolderOpen, badge: myProjects.length },
    { id: 'students', label: 'Find Talent', icon: Users },
    { id: 'collections', label: 'Saved & Lists', icon: Bookmark, badge: mySavedStudents.length },
>>>>>>> origin/main
    {
      id: 'applications',
      label: 'Applications',
      icon: Briefcase,
      badge: myApps.filter((a) => ['submitted', 'under_review', 'shortlisted', 'negotiating'].includes(a.status)).length,
<<<<<<< HEAD
      group: 'Operations',
    },
    { id: 'active', label: 'Active Hires', icon: Briefcase, badge: pendingApprovals, group: 'Operations' },
    { id: 'history', label: 'Hiring History', icon: History, group: 'Operations' },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: myConversationsCount, group: 'Connect' },
    { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Finance' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Finance' },
    { id: 'profile', label: 'Business Profile', icon: Building2, group: 'Account' },
    { id: 'settings', label: 'Settings', icon: Settings, group: 'Account' },
=======
    },
    { id: 'active', label: 'Active Hires', icon: Briefcase, badge: pendingApprovals },
    { id: 'history', label: 'Hiring History', icon: History },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: myConversationsCount },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'profile', label: 'Business Profile', icon: Building2 },
    { id: 'settings', label: 'Settings', icon: Settings },
>>>>>>> origin/main
  ];

  const titleMap: Record<string, string> = {
    overview: 'Business Overview',
    post: editingProjectId ? 'Edit Project' : 'Post a Project',
    'my-projects': 'My Projects',
    students: 'Find Student Talent',
    collections: 'Saved Students & Talent Collections',
    applications: 'Applications & Bids',
    active: 'Active Hires',
    history: 'Hiring History',
    messages: 'Messages',
    payments: 'Payments & Invoices',
    analytics: 'Business Analytics',
    profile: 'Business Profile',
    settings: 'Account Settings',
  };

  return (
    <DashboardShell
      user={user}
      roleLabel="Business"
      navItems={navItems}
      activeView={openWorkspaceId ? 'active' : view}
      onSelectView={(v) => {
        setOpenWorkspaceId(null);
        if (v !== 'post') setEditingProjectId(null);
        setView(v);
      }}
      title={openWorkspaceId ? 'Project Workspace' : titleMap[view] || 'Business Console'}
      onLogout={onLogout}
      headerAction={
        !openWorkspaceId && view !== 'post' ? (
          <Button
            size="sm"
            onClick={() => {
              resetProjectForm();
              setView('post');
            }}
          >
            Post a Project
          </Button>
        ) : undefined
      }
    >
      {openWorkspaceId ? (
        <ProjectWorkspace assignmentId={openWorkspaceId} onBack={() => setOpenWorkspaceId(null)} />
      ) : (
        <>
          {view === 'overview' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  {bizProfile.businessName}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {bizProfile.industry} · {bizProfile.location} ·{' '}
                  {bizProfile.verified ? 'Verified Business' : 'Verification Pending'}
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <StatCell label="Total Projects" value={myProjects.length} helper={`${myProjects.filter((p) => p.status === 'open').length} open listings`} />
                <StatCell label="Active Hires" value={myAssignments.filter((a) => a.status === 'active').length} helper={`${pendingApprovals} awaiting approval`} />
                <StatCell label="Applications & Bids" value={myApps.length} helper="Proposals received" />
                <StatCell label="Settled Spend" value={formatCurrency(totalSpend)} helper="Verified ledger sum" />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground">Recent Applications</h3>
                  <button
                    type="button"
                    onClick={() => setView('applications')}
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Review all
                  </button>
                </div>
                {myApps.length === 0 ? (
                  <EmptyState
                    title="No applications yet"
                    description="Publish a scoped project to start receiving student proposals and bids."
                    actionLabel="Post a Project"
                    onAction={() => setView('post')}
                  />
                ) : (
                  <div className="wp-glass-card rounded-2xl divide-y divide-border overflow-hidden">
                    {myApps.slice(0, 4).map((app) => (
                      <div key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-3">
                            <p className="text-sm font-semibold text-foreground">{app.studentName}</p>
                            <StatusText status={app.status} />
                          </div>
                          <p className="text-xs text-subtle-foreground mt-0.5">
                            {app.studentCollege} · Applied to {app.projectTitle}
                            {app.proposedPrice ? ` · Bid ${formatCurrency(app.proposedPrice)}` : ''}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setView('applications')}>
                          Review
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'post' && (
            <div className="max-w-3xl wp-glass-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {editingProjectId ? 'Update Project Listing' : 'Create a Paid Project'}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Configure scope, pricing, optional open bidding, or multi-student team role slots.
                </p>
              </div>
              <div>
                <Label>Project title</Label>
                <Input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="e.g. Build Responsive Analytics Settings View" />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label>Category</Label>
                  <Select value={pCategory} onChange={(e) => setPCategory(e.target.value)}>
                    <option value="Development">Development</option>
                    <option value="Design">Design</option>
                    <option value="Data">Data</option>
                    <option value="Business">Business</option>
                  </Select>
                </div>
                <div>
                  <Label>Work mode</Label>
                  <Select value={pWorkMode} onChange={(e) => setPWorkMode(e.target.value as WorkMode)}>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </Select>
                </div>
                <div>
                  <Label>Experience level</Label>
                  <Select value={pExperience} onChange={(e) => setPExperience(e.target.value)}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Project description</Label>
                <Textarea value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Describe goals, context, tools, and what success looks like..." className="min-h-[120px]" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Required skills (comma-separated)</Label>
                  <Input value={pSkills} onChange={(e) => setPSkills(e.target.value)} />
                </div>
                <div>
                  <Label>Location (optional)</Label>
                  <Input value={pLocation} onChange={(e) => setPLocation(e.target.value)} placeholder="e.g. Mumbai / Remote" />
                </div>
              </div>
              <div className="grid sm:grid-cols-4 gap-4">
                <div>
                  <Label>Pricing type</Label>
                  <Select value={pBudgetType} onChange={(e) => setPBudgetType(e.target.value as 'fixed' | 'negotiable')}>
                    <option value="fixed">Fixed</option>
                    <option value="negotiable">Negotiable</option>
                  </Select>
                </div>
                <div>
                  <Label>Budget (INR ₹)</Label>
                  <Input type="number" min={50} value={pBudget} onChange={(e) => setPBudget(e.target.value)} />
                </div>
                <div>
                  <Label>Max Budget (₹, opt)</Label>
                  <Input type="number" value={pBudgetMax} onChange={(e) => setPBudgetMax(e.target.value)} />
                </div>
                <div>
                  <Label>Deadline</Label>
                  <Input type="date" value={pDeadline} onChange={(e) => setPDeadline(e.target.value)} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Estimated duration</Label>
                  <Input value={pDuration} onChange={(e) => setPDuration(e.target.value)} placeholder="e.g. 2 weeks" />
                </div>
                <div>
                  <Label>Students required</Label>
                  <Input type="number" min={1} max={10} value={pStudentsReq} onChange={(e) => setPStudentsReq(e.target.value)} />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 py-1 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={pBiddingEnabled} onChange={(e) => setPBiddingEnabled(e.target.checked)} className="accent-primary w-4 h-4" />
                  <span>Enable open bidding (students propose price &amp; timeline)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={pIsTeam} onChange={(e) => setPIsTeam(e.target.checked)} className="accent-primary w-4 h-4" />
                  <span>Multi-student team project with role slots</span>
                </label>
              </div>

              {pIsTeam && (
                <div className="rounded-2xl border border-border bg-surface/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="mb-0">Team Role Slots</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setPTeamRoles((prev) => [
                          ...prev,
                          {
                            id: safeId('role'),
                            roleName: '',
                            description: '',
                            requiredSkills: [],
                            budgetShare: 0,
                          },
                        ])
                      }
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Role
                    </Button>
                  </div>
                  {pTeamRoles.map((role, idx) => (
                    <div key={role.id} className="grid sm:grid-cols-12 gap-2 items-center">
                      <Input
                        className="sm:col-span-4"
                        placeholder="Role (e.g. Frontend Dev)"
                        value={role.roleName}
                        onChange={(e) =>
                          setPTeamRoles((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, roleName: e.target.value } : r))
                          )
                        }
                      />
                      <Input
                        className="sm:col-span-4"
                        placeholder="Skills (comma-sep)"
                        value={role.requiredSkills.join(', ')}
                        onChange={(e) =>
                          setPTeamRoles((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, requiredSkills: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) }
                                : r
                            )
                          )
                        }
                      />
                      <Input
                        className="sm:col-span-3"
                        type="number"
                        placeholder="Budget share ₹"
                        value={role.budgetShare || ''}
                        onChange={(e) =>
                          setPTeamRoles((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, budgetShare: Number(e.target.value) || 0 } : r))
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setPTeamRoles((prev) => prev.filter((_, i) => i !== idx))}
                        className="sm:col-span-1 p-2 text-subtle-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <Label>Deliverables (one per line)</Label>
                <Textarea value={pDeliverables} onChange={(e) => setPDeliverables(e.target.value)} />
              </div>
              <div className="pt-4 border-t border-border flex flex-wrap justify-end gap-3">
                {editingProjectId && (
                  <Button variant="ghost" onClick={resetProjectForm}>Cancel Edit</Button>
                )}
                <Button variant="outline" onClick={() => handlePublishProject('draft')}>Save Draft</Button>
                <Button onClick={() => handlePublishProject('open')}>
                  {editingProjectId ? 'Save Changes' : 'Publish Project'}
                </Button>
              </div>
            </div>
          )}

          {view === 'my-projects' && (
            <div className="space-y-4">
              {myProjects.length === 0 ? (
                <EmptyState
                  title="No projects posted yet"
                  description="Create your first brief to connect with verified student talent."
                  actionLabel="Post a Project"
                  onAction={() => setView('post')}
                />
              ) : (
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {myProjects.map((p) => {
                    const progress = p.status === 'completed' ? 100 : p.status === 'in_progress' ? 55 : p.status === 'open' ? 20 : 0;
                    const canDelete = p.status === 'draft' || p.status === 'closed';
                    return (
                      <div
                        key={p.id}
                        className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-3xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <StatusText status={p.status} />
                            <span className="font-mono text-lg font-extrabold text-card-foreground">
                              {formatCurrency(p.budget)}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold tracking-tight text-card-foreground leading-snug">
                              {p.title}
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {p.category} · {p.duration}
                              {p.biddingEnabled ? ' · Bidding' : ''}
                              {p.isTeamProject ? ' · Team' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs text-subtle-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {formatDate(p.deadline)}
                            </span>
                            <span>{p.applicantsCount} applicants</span>
                          </div>
                          <StripedProgressBar
                            percent={progress}
                            variant={p.status === 'completed' ? 'success' : 'primary'}
                            size="sm"
                          />
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button size="sm" variant="ghost" onClick={() => loadProjectForEdit(p)}>
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </Button>
                            {p.status === 'draft' && (
                              <Button size="sm" onClick={() => updateProjectStatus(p.id, 'open')}>Publish</Button>
                            )}
                            {p.status === 'open' && (
                              <Button size="sm" variant="outline" onClick={() => updateProjectStatus(p.id, 'closed')}>Close</Button>
                            )}
                            {canDelete && (
                              <Button size="sm" variant="danger" onClick={() => deleteProject(p.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'students' && (
            <div className="space-y-6">
              {/* Instant Talent Match */}
              <div className="wp-glass-card rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold text-foreground">Instant Talent Match</h3>
                  </div>
                  {serverConfig.geminiConfigured && (
                    <Button size="sm" variant="outline" disabled={aiMatching} onClick={handleRunAiTalent}>
                      {aiMatching ? 'Ranking...' : 'Enhance with AI'}
                    </Button>
                  )}
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Input
                    value={matchSkills}
                    onChange={(e) => setMatchSkills(e.target.value)}
                    placeholder="Target skills (e.g. React, Figma)"
                  />
                  <Input
                    type="number"
                    value={matchBudget}
                    onChange={(e) => setMatchBudget(e.target.value)}
                    placeholder="Target budget (₹)"
                  />
                  <Select value={stuAvailabilityFilter} onChange={(e) => setStuAvailabilityFilter(e.target.value)}>
                    <option value="Any">Any Availability</option>
                    <option value="Under 10 hours/week">Under 10 hrs/wk</option>
                    <option value="10–20 hours/week">10–20 hrs/wk</option>
                    <option value="20–30 hours/week">20–30 hrs/wk</option>
                    <option value="Full-time (break/summer)">Full-time</option>
                  </Select>
                </div>
                {matchSkills.trim() && instantMatches.length > 0 && (
                  <div className="grid md:grid-cols-3 gap-3 pt-1">
                    {instantMatches.slice(0, 3).map(({ item: stu, score, reasons }) => {
                      const aiHint = aiTalentMatches?.find((m) => m.studentId === stu.userId);
                      return (
                        <div key={stu.userId} className="rounded-2xl border border-border bg-surface/65 p-3.5 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground truncate">{stu.fullName}</span>
                            <span className="font-mono font-bold text-primary">{aiHint ? aiHint.score : score}%</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">{aiHint?.reason || reasons[0]}</p>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setInviteStudent(stu)}>Invite</Button>
                            <Button size="sm" variant="ghost" onClick={() => handleMessageStudent(stu)}>Message</Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Combined Search Filter Bar */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 wp-glass-card rounded-3xl p-4 relative z-20">
                <div className="relative">
                  <Search className="w-4 h-4 text-subtle-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input value={stuQuery} onChange={(e) => setStuQuery(e.target.value)} placeholder="Name, college..." className="pl-10 rounded-2xl" />
                </div>
                <Input value={stuSkillFilter} onChange={(e) => setStuSkillFilter(e.target.value)} placeholder="Filter skill" className="rounded-2xl" />
                <Input value={stuLocationFilter} onChange={(e) => setStuLocationFilter(e.target.value)} placeholder="Location" className="rounded-2xl" />
                <GlassSelect
                  value={stuYearFilter}
                  onChange={setStuYearFilter}
                  labelPrefix="Year:"
                  options={[
                    { value: 'All', label: 'All Years' },
                    { value: 'First Year', label: 'First Year' },
                    { value: 'Second Year', label: 'Second Year' },
                    { value: 'Third Year', label: 'Third Year' },
                    { value: 'Fourth Year', label: 'Fourth Year' },
                    { value: 'Final Year', label: 'Final Year' },
                    { value: 'Graduated', label: 'Graduated' },
                  ]}
                />
                <div className="flex gap-2">
                  <Input type="number" min={0} max={5} step={0.5} value={stuMinRating} onChange={(e) => setStuMinRating(e.target.value)} placeholder="Min ★" className="w-20 rounded-2xl" />
                  <button
                    type="button"
                    onClick={() => setStuVerifiedOnly((v) => !v)}
                    className={cn(
                      'flex-1 rounded-2xl border px-3 py-2 text-xs font-semibold cursor-pointer',
                      stuVerifiedOnly ? 'bg-primary text-primary-foreground border-transparent' : 'wp-glass text-foreground'
                    )}
                  >
                    Verified
                  </button>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <EmptyState title="No matching students" description="Adjust your filters or wait for more student profiles to complete onboarding." />
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredStudents.map((stu) => {
                    const isSaved = savedStudentIds.has(stu.userId);
                    return (
                      <div key={stu.userId} className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-2xl p-4 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-3.5">
                            <ImageWithFallback src={stu.avatarUrl} alt={stu.fullName} className="w-11 h-11 rounded-full shrink-0" fallbackLabel={stu.fullName} />
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-card-foreground truncate">{stu.fullName}</h3>
                              <p className="text-xs text-muted-foreground truncate">{stu.college}</p>
                              <p className="text-xs text-subtle-foreground">
                                {stu.academicYear} · {stu.verified ? 'Verified' : 'Standard'}
                              </p>
                            </div>
                          </div>
                          <p className="mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">{stu.bio}</p>
                          <p className="mt-2 text-xs text-subtle-foreground truncate">{stu.skills.slice(0, 4).join(' · ')}</p>
                        </div>

                        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-card-foreground font-semibold">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {stu.rating > 0 ? stu.rating.toFixed(1) : 'New'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <Button size="sm" variant={isSaved ? 'primary' : 'outline'} onClick={() => toggleSaveStudent(stu)}>
                              <Bookmark className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setInviteStudent(stu)}>
                              Invite
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleMessageStudent(stu)}>
                              Chat
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedStudent(stu)}>
                              View
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'collections' && (
            <div className="space-y-6">
              <div className="wp-glass-card rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-primary" /> Create Private Talent Collection
                </h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Input value={newCollectionName} onChange={(e) => setNewCollectionName(e.target.value)} placeholder="e.g. Frontend Finalists" />
                  <Input value={newCollectionDesc} onChange={(e) => setNewCollectionDesc(e.target.value)} placeholder="Optional note / purpose" />
                  <Button
                    onClick={async () => {
                      if (!newCollectionName.trim()) return;
                      await createTalentCollection(newCollectionName.trim(), newCollectionDesc.trim() || undefined);
                      setNewCollectionName('');
                      setNewCollectionDesc('');
                    }}
                  >
                    Create Collection
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Saved Students ({mySavedStudents.length})</h3>
                {mySavedStudents.length === 0 ? (
                  <EmptyState title="No saved students yet" description="Bookmark strong candidates from Find Talent to shortlist and organize them into collections." actionLabel="Find Talent" onAction={() => setView('students')} />
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {mySavedStudents.map((saved) => {
                      const stu = students.find((s) => s.userId === saved.studentId);
                      return (
                        <div key={saved.id} className="wp-glass-card rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-foreground">{saved.studentName}</p>
                              <p className="text-xs text-muted-foreground">{stu?.college || 'Student'}</p>
                            </div>
                            {stu && (
                              <Button size="sm" variant="ghost" onClick={() => toggleSaveStudent(stu)}>Remove</Button>
                            )}
                          </div>
                          {myCollections.length > 0 && (
                            <Select
                              defaultValue=""
                              onChange={async (e) => {
                                const cid = e.target.value;
                                if (!cid) return;
                                const col = myCollections.find((c) => c.id === cid);
                                if (!col || col.studentIds.includes(saved.studentId)) return;
                                await updateTalentCollection(cid, {
                                  studentIds: [...col.studentIds, saved.studentId],
                                });
                              }}
                            >
                              <option value="">Add to collection...</option>
                              {myCollections.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </Select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {myCollections.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Your Collections ({myCollections.length})</h3>
                  {myCollections.map((col) => (
                    <div key={col.id} className="wp-glass-card rounded-2xl p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{col.name}</h4>
                          {col.description && <p className="text-xs text-muted-foreground">{col.description}</p>}
                        </div>
                        <Button size="sm" variant="danger" onClick={() => deleteTalentCollection(col.id)}>
                          Delete
                        </Button>
                      </div>
                      {col.studentIds.length === 0 ? (
                        <p className="text-xs text-subtle-foreground">No students added yet.</p>
                      ) : (
                        <div className="divide-y divide-border">
                          {col.studentIds.map((sid) => {
                            const stu = students.find((s) => s.userId === sid);
                            const draftKey = `${col.id}_${sid}`;
                            return (
                              <div key={sid} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                                <span className="font-semibold text-foreground">{stu?.fullName || sid}</span>
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={collectionNoteDrafts[draftKey] ?? col.notes?.[sid] ?? ''}
                                    onChange={(e) =>
                                      setCollectionNoteDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
                                    }
                                    placeholder="Private note..."
                                    className="h-8 text-xs w-44"
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      updateTalentCollection(col.id, {
                                        notes: { ...(col.notes || {}), [sid]: collectionNoteDrafts[draftKey] || '' },
                                      })
                                    }
                                  >
                                    Save
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      updateTalentCollection(col.id, {
                                        studentIds: col.studentIds.filter((id) => id !== sid),
                                      })
                                    }
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'applications' && (
            <div className="space-y-4">
              {myApps.length > 0 && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant={appViewMode === 'cards' ? 'primary' : 'outline'} onClick={() => setAppViewMode('cards')}>
                    Card View
                  </Button>
                  <Button size="sm" variant={appViewMode === 'compare' ? 'primary' : 'outline'} onClick={() => setAppViewMode('compare')}>
                    Compare Bids
                  </Button>
                </div>
              )}

              {myApps.length === 0 ? (
                <EmptyState title="No applications received yet" description="Student proposals and bids will appear here once submitted." />
              ) : appViewMode === 'compare' ? (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Project / Role</th>
                        <th className="py-3 px-4">Bid (₹)</th>
                        <th className="py-3 px-4">Days</th>
                        <th className="py-3 px-4">Rating</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {myApps.map((app) => (
                        <tr key={app.id}>
                          <td className="py-3 px-4 font-medium text-foreground">
                            {app.studentName}
                            {app.studentVerified ? ' · ✓' : ''}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground">
                            {app.projectTitle}
                            {app.roleName ? ` (${app.roleName})` : ''}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-foreground">
                            {app.proposedPrice ? formatCurrency(app.proposedPrice) : '—'}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs">{app.estimatedDays}d</td>
                          <td className="py-3 px-4 font-mono text-xs">{app.studentRating > 0 ? app.studentRating.toFixed(1) : 'New'}</td>
                          <td className="py-3 px-4"><StatusText status={app.status} /></td>
                          <td className="py-3 px-4 text-right">
                            {['submitted', 'under_review', 'shortlisted', 'negotiating'].includes(app.status) && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  const p = projects.find((x) => x.id === app.projectId);
                                  const agreed = app.proposedPrice || p?.budget || 5000;
                                  setHireApp(app);
                                  setHireBudget(String(agreed));
                                  setHireDeadline(p?.deadline || '2027-01-30');
                                  setHireRoleName(app.roleName || '');
                                  const half = Math.floor(agreed / 2);
                                  setMilestones([
                                    { title: 'Initial Milestone', description: 'First scoped deliverable.', amount: String(half), dueDate: p?.deadline || '2027-01-20' },
                                    { title: 'Final Delivery', description: 'Completed work & handoff.', amount: String(agreed - half), dueDate: p?.deadline || '2027-01-30' },
                                  ]);
                                }}
                              >
                                Hire
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                myApps.map((app) => (
                  <div key={app.id} className="wp-glass-card text-card-foreground rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold text-card-foreground">{app.studentName}</h3>
                          <StatusText status={app.status} />
                          {app.roleName && (
                            <span className="rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-semibold">
                              Role: {app.roleName}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {app.studentCollege} · {app.studentYear} · Est. {app.estimatedDays} days
                        </p>
                        <p className="mt-1 text-xs text-subtle-foreground">
                          Project: <span className="text-card-foreground font-medium">{app.projectTitle}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        {app.proposedPrice && (
                          <p className="font-mono text-lg font-extrabold text-card-foreground">
                            {formatCurrency(app.proposedPrice)}
                          </p>
                        )}
                        <span className="font-mono text-xs text-muted-foreground inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" />
                          {app.studentRating > 0 ? app.studentRating.toFixed(1) : 'New'}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-card-foreground">{app.proposal}</p>

                    {app.portfolioLink && (
                      <a href={app.portfolioLink} target="_blank" rel="noreferrer" className="inline-block text-xs text-link hover:underline">
                        Portfolio: {app.portfolioLink}
                      </a>
                    )}

                    {(app.bidHistory || []).length > 0 && (
                      <div className="rounded-xl border border-border bg-surface/50 p-3 space-y-1">
                        <p className="text-[11px] font-semibold text-subtle-foreground uppercase">Bid History</p>
                        {app.bidHistory!.map((h, i) => (
                          <p key={i} className="text-xs text-muted-foreground">
                            <span className="capitalize font-medium text-foreground">{h.actor}</span> ({formatDate(h.at)}): {h.note}
                            {h.proposedPrice ? ` · ${formatCurrency(h.proposedPrice)}` : ''}
                          </p>
                        ))}
                      </div>
                    )}

                    {['submitted', 'under_review', 'shortlisted', 'negotiating'].includes(app.status) && (
                      <div className="pt-3 border-t border-border flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const p = projects.find((x) => x.id === app.projectId);
                            const agreed = app.proposedPrice || p?.budget || 5000;
                            setHireApp(app);
                            setHireBudget(String(agreed));
                            setHireDeadline(p?.deadline || '2027-01-30');
                            setHireRoleName(app.roleName || '');
                            const half = Math.floor(agreed / 2);
                            setMilestones([
                              { title: 'Initial Milestone', description: 'First scoped deliverable.', amount: String(half), dueDate: p?.deadline || '2027-01-20' },
                              { title: 'Final Delivery', description: 'Completed work & handoff.', amount: String(agreed - half), dueDate: p?.deadline || '2027-01-30' },
                            ]);
                          }}
                        >
                          Accept &amp; Hire
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setNegotiateApp(app);
                            setNegotiateNote(app.negotiationNote || '');
                          }}
                        >
                          Negotiate
                        </Button>
                        {app.status !== 'shortlisted' && (
                          <Button size="sm" variant="outline" onClick={() => updateApplicationStatus(app.id, 'shortlisted')}>
                            Shortlist
                          </Button>
                        )}
                        <Button size="sm" variant="danger" onClick={() => updateApplicationStatus(app.id, 'rejected')}>
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {view === 'active' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All hires' },
                      { id: 'todo', label: 'To do' },
                      { id: 'in_progress', label: 'In progress' },
                      { id: 'done', label: 'Done' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTaskFilter(tab.id)}
                      className={cn(
                        'rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                        taskFilter === tab.id
                          ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                          : 'wp-glass text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs font-medium text-muted-foreground">{myAssignments.length} total hires</p>
              </div>

              {(() => {
                const items = myAssignments.filter((asg) => {
                  if (taskFilter === 'all') return true;
                  if (taskFilter === 'done') return asg.status === 'completed' || asg.progress >= 100;
                  if (taskFilter === 'in_progress') return asg.status === 'active' && asg.progress > 0 && asg.progress < 100;
                  return asg.progress === 0;
                });

                if (items.length === 0) {
                  return (
                    <EmptyState
                      title="No hires in this view"
                      description="Accept an application to create a shared milestone workspace."
                      actionLabel="Review Applications"
                      onAction={() => setView('applications')}
                    />
                  );
                }

                return (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {items.map((asg) => {
                      const statusChip =
                        asg.status === 'completed' || asg.progress >= 100
                          ? { label: 'Done', cls: 'bg-success/16 text-success border-success/30' }
                          : asg.progress > 0
                            ? { label: 'In progress', cls: 'bg-warning-bg text-warning border-warning-border' }
                            : { label: 'To do', cls: 'bg-elevated text-info border-border-strong' };
                      const overdue = asg.status !== 'completed' && asg.deadline && new Date(asg.deadline).getTime() < Date.now();

                      return (
                        <div
                          key={asg.id}
                          onClick={() => setOpenWorkspaceId(asg.id)}
                          className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-3xl p-5 flex flex-col justify-between gap-4 cursor-pointer min-h-[220px]"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold', statusChip.cls)}>
                                  {statusChip.label}
                                </span>
                                {overdue && (
                                  <span className="rounded-full bg-destructive-bg text-destructive border border-destructive-border px-2 py-0.5 text-[10px] font-bold">
                                    Overdue
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-sm font-extrabold text-card-foreground">
                                {formatCurrency(asg.agreedBudget)}
                              </span>
                            </div>
                            <div>
                              <h3 className="text-base font-extrabold tracking-tight text-card-foreground leading-snug">
                                {asg.projectTitle}
                              </h3>
                              <p className="mt-1 text-xs font-medium text-muted-foreground">
                                {asg.studentName}
                                {asg.roleName ? ` · ${asg.roleName}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs text-subtle-foreground">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDate(asg.deadline)}
                              </span>
                              <span className="font-mono font-semibold text-foreground">{asg.progress}%</span>
                            </div>
                            <StripedProgressBar
                              percent={asg.progress}
                              variant={asg.progress >= 100 ? 'success' : 'primary'}
                              size="md"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {view === 'history' && (
            <div className="space-y-4">
              {myAssignments.length === 0 ? (
                <EmptyState title="No hiring history yet" description="Completed and active student engagements will appear here for easy rehiring." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5">Student</th>
                        <th className="py-3 px-5">Project</th>
                        <th className="py-3 px-5">Budget</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {myAssignments.map((asg) => {
                        const stu = students.find((s) => s.userId === asg.studentId);
                        return (
                          <tr key={asg.id}>
                            <td className="py-3.5 px-5 font-medium text-foreground">{asg.studentName}</td>
                            <td className="py-3.5 px-5 text-muted-foreground">{asg.projectTitle}</td>
                            <td className="py-3.5 px-5 font-mono text-foreground">{formatCurrency(asg.agreedBudget)}</td>
                            <td className="py-3.5 px-5"><StatusText status={asg.status} /></td>
                            <td className="py-3.5 px-5 text-right space-x-2">
                              <Button size="sm" variant="outline" onClick={() => setOpenWorkspaceId(asg.id)}>Open</Button>
                              {stu && (
                                <Button size="sm" onClick={() => setInviteStudent(stu)}>Rehire</Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'messages' && <MessagesView />}

          {view === 'payments' && <EarningsAndInvoices mode="business" />}

          {view === 'analytics' && (
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="wp-glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground">Monthly Settled Spend (₹)</h3>
                <div className="h-[260px] mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendByMonth}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: chartColors.tipBg, color: chartColors.tipText, borderRadius: '10px', fontSize: '12px' }} />
                      <Bar dataKey="spend" name="Spend (₹)" fill={chartColors.bar} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="wp-glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground">Projects Posted per Month</h3>
                <div className="h-[260px] mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendByMonth}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: chartColors.tipBg, color: chartColors.tipText, borderRadius: '10px', fontSize: '12px' }} />
                      <Bar dataKey="projects" name="Projects" fill={chartColors.bar} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {view === 'profile' && (
            <div className="max-w-3xl mx-auto">
              <div className="rounded-t-[32px] bg-primary text-primary-foreground px-6 pt-5 pb-14 flex items-center justify-between wp-btn-primary">
                <h2 className="text-lg font-extrabold tracking-tight">Business profile</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProfile((v) => !v)}
                    aria-label="Edit business profile"
                    className="w-10 h-10 rounded-full bg-background/90 text-foreground flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('settings')}
                    aria-label="Settings"
                    className="w-10 h-10 rounded-full bg-background/90 text-foreground flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="-mt-8 rounded-[32px] wp-glass-strong p-6 sm:p-7 space-y-6">
                <div className="flex items-center gap-5">
                  <ImageWithFallback
                    src={bizProfile.logoUrl || user.avatarUrl}
                    alt={bizProfile.businessName}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl shrink-0 border-2 border-border-strong shadow-md text-2xl"
                    fallbackLabel={bizProfile.businessName}
                  />
                  <div className="min-w-0">
                    <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground truncate">
                      {bizProfile.businessName}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-muted-foreground">
                      {bizProfile.industry} · {bizProfile.orgSize}
                    </p>
                    <p className="mt-0.5 text-xs text-subtle-foreground inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {bizProfile.location}
                      </span>
                      {bizProfile.website && (
                        <a href={bizProfile.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">
                          <Globe className="w-3 h-3" /> Website
                        </a>
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setEditingProfile(false); setProfileTab('projects'); }}
                    className={cn(
                      'rounded-full py-3 text-sm font-bold transition-all cursor-pointer',
                      !editingProfile && profileTab === 'projects'
                        ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                        : 'bg-elevated text-foreground hover:bg-elevated-hover'
                    )}
                  >
                    Active Projects
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditingProfile(false); setProfileTab('talent'); }}
                    className={cn(
                      'rounded-full py-3 text-sm font-bold transition-all cursor-pointer',
                      !editingProfile && profileTab === 'talent'
                        ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                        : 'bg-elevated text-foreground hover:bg-elevated-hover'
                    )}
                  >
                    Hiring Needs
                  </button>
                </div>

                {editingProfile ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await updateBusinessProfile(user.uid, {
                        businessName: editBizName,
                        description: editBizDesc,
                        website: editBizWebsite,
                        location: editBizLocation,
                      });
                      setEditingProfile(false);
                    }}
                    className="space-y-4 pt-2 border-t border-border"
                  >
                    <div>
                      <Label>Business name</Label>
                      <Input value={editBizName} onChange={(e) => setEditBizName(e.target.value)} />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label>Website</Label>
                        <Input value={editBizWebsite} onChange={(e) => setEditBizWebsite(e.target.value)} />
                      </div>
                      <div>
                        <Label>Location</Label>
                        <Input value={editBizLocation} onChange={(e) => setEditBizLocation(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <Label>Company overview</Label>
                      <Textarea value={editBizDesc} onChange={(e) => setEditBizDesc(e.target.value)} />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditingProfile(false)}>Cancel</Button>
                      <Button type="submit" size="sm">Save Business Profile</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="space-y-2">
                      <h4 className="text-base font-extrabold text-foreground">About</h4>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {bizProfile.description || 'Add an overview describing your organization and projects.'}
                      </p>
                    </div>
                    {profileTab === 'projects' ? (
                      <div className="space-y-2.5">
                        {myProjects.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No projects posted yet.</p>
                        ) : (
                          myProjects.slice(0, 4).map((p) => (
                            <div
                              key={p.id}
                              onClick={() => setView('my-projects')}
                              className="rounded-2xl bg-surface/80 hover:bg-surface border border-border p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-foreground truncate">{p.title}</p>
                                <p className="text-xs text-muted-foreground">{formatCurrency(p.budget)} · {p.applicantsCount} applicants</p>
                              </div>
                              <StatusText status={p.status} />
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {bizProfile.talentTypes.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No talent categories configured yet.</p>
                        ) : (
                          bizProfile.talentTypes.map((t) => (
                            <span key={t} className="rounded-full bg-elevated border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground">
                              {t}
                            </span>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {view === 'settings' && (
            <div className="max-w-4xl space-y-5">
              <section className="wp-glass-card rounded-2xl p-5">
                <AppearanceSettings />
              </section>

              <section className="wp-glass-card rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Brand Logo / Photo</h3>
                <div className="flex flex-wrap items-center gap-4">
                  <ImageWithFallback
                    src={bizProfile.logoUrl || user.avatarUrl}
                    alt={bizProfile.businessName}
                    className="w-16 h-16 rounded-2xl"
                    fallbackLabel={bizProfile.businessName}
                  />
                  <div>
                    <Label>Upload organization logo (PNG/JPG, max 5MB)</Label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadAvatar(file);
                      }}
                      className="block text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-surface file:text-foreground file:cursor-pointer"
                    />
                  </div>
                </div>
                {!user.emailVerified && (
                  <div className="rounded-xl border border-warning-border bg-warning-bg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-warning font-medium">Your email ({user.email}) is not verified yet.</span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={resendEmailVerification}>Resend Email</Button>
                      <Button size="sm" variant="ghost" onClick={refreshAuthUser}>I Verified</Button>
                    </div>
                  </div>
                )}
              </section>

              <section className="wp-glass-card rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Notification Preferences</h3>
                {(
                  [
                    ['emailApplications', 'New applications & bids'],
                    ['emailMessages', 'Direct messages'],
                    ['emailMilestones', 'Milestone submissions'],
                    ['emailDeadlines', 'Deadline reminders'],
                    ['emailPayments', 'Payments & invoices'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between text-sm cursor-pointer">
                    <span className="text-muted-foreground">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[key])}
                      onChange={(e) => updateNotificationPrefs({ ...prefs, [key]: e.target.checked })}
                      className="accent-primary w-4 h-4"
                    />
                  </label>
                ))}
              </section>

              <VerificationSubmissionCard />
              <BlockedUsersPanel />
            </div>
          )}
        </>
      )}

      {/* Hire Modal with strict budget sum validation & role slot selection */}
      <Modal
        open={Boolean(hireApp)}
        onClose={() => setHireApp(null)}
        title={`Hire ${hireApp?.studentName || ''}`}
        description="Milestone amounts must sum strictly to the agreed budget before launching the workspace."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleConfirmHire} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Agreed budget (₹)</Label>
              <Input type="number" min={50} value={hireBudget} onChange={(e) => setHireBudget(e.target.value)} required />
            </div>
            <div>
              <Label>Final deadline</Label>
              <Input type="date" value={hireDeadline} onChange={(e) => setHireDeadline(e.target.value)} required />
            </div>
          </div>

          {(() => {
            const p = projects.find((x) => x.id === hireApp?.projectId);
            if (!p?.isTeamProject || !p.teamRoles?.length) return null;
            return (
              <div>
                <Label>Assign Team Role</Label>
                <Select value={hireRoleName} onChange={(e) => setHireRoleName(e.target.value)} required>
                  <option value="">Select open role...</option>
                  {p.teamRoles.map((r) => (
                    <option key={r.id} value={r.roleName} disabled={Boolean(r.assignedStudentId)}>
                      {r.roleName} ({formatCurrency(r.budgetShare)}){r.assignedStudentId ? ' — Filled' : ''}
                    </option>
                  ))}
                </Select>
              </div>
            );
          })()}

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Milestones (Sum: {formatCurrency(milestoneSum)} / {formatCurrency(agreedBudgetNum)})</Label>
              <button
                type="button"
                onClick={() =>
                  setMilestones((prev) => [
                    ...prev,
                    { title: '', description: '', amount: '0', dueDate: hireDeadline },
                  ])
                }
                className="text-xs text-link hover:underline cursor-pointer"
              >
                + Add Milestone
              </button>
            </div>
            {milestones.map((m, idx) => (
              <div key={idx} className="rounded-xl border border-border bg-surface/50 p-3 space-y-2">
                <div className="grid sm:grid-cols-12 gap-2">
                  <Input
                    className="sm:col-span-5"
                    placeholder="Milestone title"
                    value={m.title}
                    onChange={(e) => setMilestones((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                    required
                  />
                  <Input
                    className="sm:col-span-3"
                    type="number"
                    placeholder="₹ Amount"
                    value={m.amount}
                    onChange={(e) => setMilestones((prev) => prev.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)))}
                    required
                  />
                  <Input
                    className="sm:col-span-3"
                    type="date"
                    value={m.dueDate}
                    onChange={(e) => setMilestones((prev) => prev.map((x, i) => (i === idx ? { ...x, dueDate: e.target.value } : x)))}
                    required
                  />
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                      className="sm:col-span-1 text-subtle-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Input
                  placeholder="Short description of deliverable"
                  value={m.description}
                  onChange={(e) => setMilestones((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                />
              </div>
            ))}
            {milestoneSum !== agreedBudgetNum && (
              <p className="text-xs text-destructive font-medium">
                Milestone total ({formatCurrency(milestoneSum)}) must match agreed budget ({formatCurrency(agreedBudgetNum)}).
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setHireApp(null)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={milestoneSum !== agreedBudgetNum}>
              Confirm Hire &amp; Open Workspace
            </Button>
          </div>
        </form>
      </Modal>

      {/* Negotiate Modal */}
      <Modal
        open={Boolean(negotiateApp)}
        onClose={() => setNegotiateApp(null)}
        title={`Negotiate with ${negotiateApp?.studentName || ''}`}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!negotiateApp || !negotiateNote.trim()) return;
            await updateApplicationStatus(negotiateApp.id, 'negotiating', negotiateNote.trim());
            setNegotiateApp(null);
            setNegotiateNote('');
          }}
          className="space-y-4"
        >
          <div>
            <Label>Negotiation note / counter-offer details</Label>
            <Textarea
              value={negotiateNote}
              onChange={(e) => setNegotiateNote(e.target.value)}
              placeholder="Propose an adjusted budget, scope, or timeline..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNegotiateApp(null)}>Cancel</Button>
            <Button type="submit" size="sm">Send Negotiation Note</Button>
          </div>
        </form>
      </Modal>

      {/* Invite Student to Project Modal */}
      <Modal
        open={Boolean(inviteStudent)}
        onClose={() => setInviteStudent(null)}
        title={`Invite ${inviteStudent?.fullName || ''}`}
        description="Send a project invitation notification directly to this student."
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <div>
            <Label>Choose open project</Label>
            <Select value={inviteProjectId} onChange={(e) => setInviteProjectId(e.target.value)} required>
              <option value="">Select project...</option>
              {myProjects
                .filter((p) => p.status === 'open')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({formatCurrency(p.budget)})
                  </option>
                ))}
            </Select>
          </div>
          <div>
            <Label>Personal note (optional)</Label>
            <Textarea value={inviteNote} onChange={(e) => setInviteNote(e.target.value)} placeholder="Explain why you think they'd be a great fit..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setInviteStudent(null)}>Cancel</Button>
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" /> Send Invitation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Student Profile Modal */}
      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName || ''}
        description={selectedStudent ? `${selectedStudent.college} · ${selectedStudent.academicYear}` : undefined}
      >
        {selectedStudent && (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">{selectedStudent.bio || 'No bio provided yet.'}</p>
            <div>
              <Label>Skills</Label>
              <div className="flex flex-wrap gap-1.5">
                {selectedStudent.skills.map((sk) => (
                  <span key={sk} className="rounded-full bg-elevated border border-border px-2.5 py-0.5 text-xs">
                    {sk}
                  </span>
                ))}
              </div>
            </div>
            {(selectedStudent.portfolioProjects || []).length > 0 && (
              <div className="space-y-2">
                <Label>Portfolio Projects</Label>
                {selectedStudent.portfolioProjects!.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border p-3 text-xs">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="text-muted-foreground mt-0.5">{item.description}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => { handleMessageStudent(selectedStudent); setSelectedStudent(null); }}>
                Message
              </Button>
              <Button size="sm" onClick={() => { setInviteStudent(selectedStudent); setSelectedStudent(null); }}>
                Invite to Project
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
