import React, { useMemo, useState } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  FilePlus2,
  FolderOpen,
  Globe,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import type { Application, StudentProfile, UserAccount, WorkMode } from '../types/waypoint';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { DashboardShell, type NavItem } from './DashboardShell';
import { MessagesView } from './MessagesView';
import { ProjectWorkspace } from './ProjectWorkspace';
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

export function BusinessDashboard({ user, onLogout }: BusinessDashboardProps) {
  const {
    businesses,
    students,
    projects,
    applications,
    assignments,
    payments,
    messages,
    shortlistedStudentIds,
    toggleShortlistStudent,
    createProject,
    updateProjectStatus,
    updateApplicationStatus,
    hireApplicant,
    updateBusinessProfile,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [openWorkspaceId, setOpenWorkspaceId] = useState<string | null>(null);

  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState('Development');
  const [pDesc, setPDesc] = useState('');
  const [pSkills, setPSkills] = useState('React, TypeScript, Web Development');
  const [pBudget, setPBudget] = useState('750');
  const [pDuration, setPDuration] = useState('2 weeks');
  const [pDeadline, setPDeadline] = useState('2027-02-01');
  const [pWorkMode, setPWorkMode] = useState<WorkMode>('remote');
  const [pDeliverables, setPDeliverables] = useState('Working prototype\nDocumentation & handoff');
  const [pStudentsReq, setPStudentsReq] = useState('1');

  const [stuQuery, setStuQuery] = useState('');
  const [stuYearFilter, setStuYearFilter] = useState('All');
  const [stuVerifiedOnly, setStuVerifiedOnly] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'in_progress' | 'done'>('all');
  const [profileTab, setProfileTab] = useState<'projects' | 'talent'>('projects');
  const [editingProfile, setEditingProfile] = useState(false);

  const [hireApp, setHireApp] = useState<Application | null>(null);
  const [hireBudget, setHireBudget] = useState('850');
  const [hireDeadline, setHireDeadline] = useState('2027-01-30');
  const [milestones, setMilestones] = useState([
    { title: 'Initial Spec & Architecture', description: 'Confirm deliverables and timeline.', amount: '350', dueDate: '2027-01-12' },
    { title: 'Final Delivery & QA', description: 'Complete work ready for sign-off.', amount: '500', dueDate: '2027-01-30' },
  ]);

  const bizProfile =
    businesses.find((b) => b.userId === user.uid) || {
      userId: user.uid,
      businessName: user.displayName,
      industry: 'Technology',
      website: '',
      location: 'Remote',
      contactPerson: user.displayName,
      talentTypes: ['Web Development'],
      orgSize: '1–10 people',
      description: 'WAYPOINT Business Account',
      verified: false,
      status: 'active' as const,
      onboardingStatus: 'completed' as const,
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
  const totalSpend = myPayments
    .filter((p) => p.status === 'completed')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingApprovals = myAssignments.reduce(
    (acc, a) => acc + a.milestones.filter((m) => m.status === 'submitted').length,
    0
  );
  const unreadMessages = messages.filter(
    (m) =>
      myAssignments.some((a) => a.id === m.assignmentId) &&
      !m.readBy.includes(user.uid)
  ).length;

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (stuVerifiedOnly && !s.verified) return false;
      if (stuYearFilter !== 'All' && s.academicYear !== stuYearFilter) return false;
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
  }, [students, stuQuery, stuYearFilter, stuVerifiedOnly]);

  const handlePublishProject = (status: 'draft' | 'open') => {
    if (!pTitle.trim() || !pDesc.trim()) {
      toast.error('Please enter a project title and description.');
      return;
    }
    createProject({
      ownerId: user.uid,
      businessName: bizProfile.businessName,
      businessVerified: bizProfile.verified,
      title: pTitle.trim(),
      category: pCategory,
      description: pDesc.trim(),
      requiredSkills: pSkills.split(',').map((s) => s.trim()).filter(Boolean),
      budget: Math.max(50, Number(pBudget) || 500),
      duration: pDuration.trim() || '2 weeks',
      deadline: pDeadline,
      workMode: pWorkMode,
      deliverables: pDeliverables.split('\n').map((l) => l.trim()).filter(Boolean),
      studentsRequired: Math.max(1, Number(pStudentsReq) || 1),
      status,
    });
    setPTitle('');
    setPDesc('');
    setView('my-projects');
  };

  const handleConfirmHire = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hireApp) return;
    const asg = hireApplicant({
      appId: hireApp.id,
      agreedBudget: Number(hireBudget) || 800,
      deadline: hireDeadline,
      milestones: milestones.map((m) => ({
        title: m.title,
        description: m.description,
        amount: Number(m.amount) || 0,
        dueDate: m.dueDate,
      })),
    });
    setHireApp(null);
    if (asg) {
      setOpenWorkspaceId(asg.id);
    }
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'post', label: 'Post a Project', icon: FilePlus2 },
    { id: 'my-projects', label: 'My Projects', icon: FolderOpen, badge: myProjects.length },
    { id: 'students', label: 'Find Students', icon: Users },
    {
      id: 'applications',
      label: 'Applications',
      icon: Briefcase,
      badge: myApps.filter((a) => ['submitted', 'under_review', 'shortlisted'].includes(a.status)).length,
    },
    { id: 'active', label: 'Active Hires', icon: Briefcase, badge: pendingApprovals },
    { id: 'messages', label: 'Community', icon: MessageSquare, badge: unreadMessages },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'profile', label: 'Business Profile', icon: Building2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const titleMap: Record<string, string> = {
    overview: 'Business Overview',
    post: 'Post a Project',
    'my-projects': 'My Projects',
    students: 'Find Student Talent',
    applications: 'Applications',
    active: 'Active Hires',
    messages: 'Community Chat',
    payments: 'Payments & Expenditure',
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
        setView(v);
      }}
      title={openWorkspaceId ? 'Project Workspace' : titleMap[view] || 'Business Console'}
      onLogout={onLogout}
      headerAction={
        !openWorkspaceId && view !== 'post' ? (
          <Button size="sm" onClick={() => setView('post')}>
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
                <StatCell label="Active Hires" value={myAssignments.filter((a) => a.status === 'active').length} helper={`${pendingApprovals} pending approvals`} />
                <StatCell label="Applications" value={myApps.length} helper="Proposals received" />
                <StatCell label="Total Spend" value={formatCurrency(totalSpend)} helper="Demo ledger total" />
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
                    description="Publish a scoped project to start receiving student proposals."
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
                <h2 className="text-lg font-semibold text-foreground">Create a Paid Project</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Clear scopes attract stronger student proposals and faster delivery.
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
                  <Label>Students required</Label>
                  <Input type="number" min={1} max={10} value={pStudentsReq} onChange={(e) => setPStudentsReq(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Project description</Label>
                <Textarea value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Describe goals, context, tools, and what success looks like..." className="min-h-[120px]" />
              </div>
              <div>
                <Label>Required skills (comma-separated)</Label>
                <Input value={pSkills} onChange={(e) => setPSkills(e.target.value)} />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label>Budget (INR ₹)</Label>
                  <Input type="number" min={50} value={pBudget} onChange={(e) => setPBudget(e.target.value)} />
                </div>
                <div>
                  <Label>Estimated duration</Label>
                  <Input value={pDuration} onChange={(e) => setPDuration(e.target.value)} placeholder="e.g. 2 weeks" />
                </div>
                <div>
                  <Label>Deadline</Label>
                  <Input type="date" value={pDeadline} onChange={(e) => setPDeadline(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Deliverables (one per line)</Label>
                <Textarea value={pDeliverables} onChange={(e) => setPDeliverables(e.target.value)} />
              </div>
              <div className="pt-4 border-t border-border flex flex-wrap justify-end gap-3">
                <Button variant="outline" onClick={() => handlePublishProject('draft')}>Save Draft</Button>
                <Button onClick={() => handlePublishProject('open')}>Publish Project</Button>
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
                    const progress = p.status === 'completed' ? 100 : p.status === 'in_progress' ? 58 : p.status === 'open' ? 20 : 0;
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
                            {p.status === 'draft' && (
                              <Button size="sm" className="w-full" onClick={() => updateProjectStatus(p.id, 'open')}>
                                Publish Project
                              </Button>
                            )}
                            {p.status === 'open' && (
                              <Button size="sm" variant="outline" className="w-full" onClick={() => updateProjectStatus(p.id, 'closed')}>
                                Close Listing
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
              <div className="grid sm:grid-cols-3 gap-3 wp-glass-card rounded-3xl p-4 relative z-20">
                <div className="relative">
                  <Search className="w-4 h-4 text-subtle-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input value={stuQuery} onChange={(e) => setStuQuery(e.target.value)} placeholder="Search skill, college, or name..." className="pl-10 rounded-2xl py-2.5" />
                </div>
                <GlassSelect
                  value={stuYearFilter}
                  onChange={setStuYearFilter}
                  labelPrefix="Year:"
                  options={[
                    { value: 'All', label: 'All Academic Years' },
                    { value: 'First Year', label: 'First Year' },
                    { value: 'Second Year', label: 'Second Year' },
                    { value: 'Third Year', label: 'Third Year' },
                    { value: 'Fourth Year', label: 'Fourth Year' },
                    { value: 'Final Year', label: 'Final Year' },
                    { value: 'Graduated', label: 'Graduated' },
                  ]}
                />
                <button
                  type="button"
                  onClick={() => setStuVerifiedOnly((v) => !v)}
                  className={`rounded-2xl border px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    stuVerifiedOnly
                      ? 'bg-selected-bg text-selected-fg border-selected-border wp-btn-primary'
                      : 'wp-glass text-foreground hover:border-border-strong'
                  }`}
                >
                  {stuVerifiedOnly ? 'Showing Verified Only' : 'Filter: Verified Only'}
                </button>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredStudents.map((stu) => {
                  const isShortlisted = shortlistedStudentIds.includes(stu.userId);
                  return (
                    <div key={stu.userId} className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-2xl p-4 flex flex-col justify-between">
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
                        <p className="mt-3 text-xs text-subtle-foreground truncate">{stu.skills.slice(0, 4).join(' · ')}</p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-card-foreground font-semibold">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {stu.rating.toFixed(1)}
                        </span>
                        <div className="flex gap-2">
                          <Button size="sm" variant={isShortlisted ? 'primary' : 'outline'} onClick={() => toggleShortlistStudent(stu.userId)}>
                            {isShortlisted ? 'Shortlisted' : 'Shortlist'}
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
            </div>
          )}

          {view === 'applications' && (
            <div className="space-y-4">
              {myApps.length === 0 ? (
                <EmptyState title="No applications received yet" description="Student proposals will appear here once they apply to your open listings." />
              ) : (
                myApps.map((app) => (
                  <div key={app.id} className="wp-glass-card text-card-foreground rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-base font-semibold text-card-foreground">{app.studentName}</h3>
                          <StatusText status={app.status} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {app.studentCollege} · {app.studentYear} · Est. {app.estimatedDays} days
                        </p>
                        <p className="mt-1 text-xs text-subtle-foreground">
                          Project: <span className="text-card-foreground font-medium">{app.projectTitle}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs text-card-foreground inline-flex items-center gap-1 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {app.studentRating.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-card-foreground">{app.proposal}</p>

                    {app.portfolioLink && (
                      <a href={app.portfolioLink} target="_blank" rel="noreferrer" className="inline-block text-xs text-link hover:underline">
                        Portfolio: {app.portfolioLink}
                      </a>
                    )}

                    {['submitted', 'under_review', 'shortlisted'].includes(app.status) && (
                      <div className="pt-3 border-t border-border flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const p = projects.find((x) => x.id === app.projectId);
                            setHireApp(app);
                            setHireBudget(String(p?.budget || 850));
                            setHireDeadline(p?.deadline || '2027-01-30');
                          }}
                        >
                          Accept & Hire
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
                      const commentCount = messages.filter((m) => m.assignmentId === asg.id).length;

                      return (
                        <div
                          key={asg.id}
                          onClick={() => setOpenWorkspaceId(asg.id)}
                          className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-3xl p-5 flex flex-col justify-between gap-4 cursor-pointer min-h-[220px]"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold', statusChip.cls)}>
                                {statusChip.label}
                              </span>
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
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs text-subtle-foreground">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDate(asg.deadline)}
                              </span>
                              <span className="inline-flex items-center gap-1 font-medium">
                                <MessageSquare className="w-3.5 h-3.5" />
                                {commentCount} comments
                              </span>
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

          {view === 'messages' && <MessagesView />}

          {view === 'payments' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <StatCell label="Total Released" value={formatCurrency(totalSpend)} />
                <StatCell
                  label="In Escrow / Pending"
                  value={formatCurrency(
                    myPayments.filter((p) => p.status === 'escrow' || p.status === 'pending').reduce((a, b) => a + b.amount, 0)
                  )}
                />
                <StatCell label="Transactions" value={myPayments.length} />
              </div>
              <div className="text-xs text-muted-foreground wp-glass rounded-2xl px-4 py-2.5">
                Payment gateway integration is not live in demo mode. All escrow and payout figures reflect simulated records.
              </div>
              <div className="wp-glass-card rounded-2xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-border text-xs text-subtle-foreground">
                    <tr>
                      <th className="py-3 px-5 font-medium">Reference</th>
                      <th className="py-3 px-5 font-medium">Project / Student</th>
                      <th className="py-3 px-5 font-medium">Amount</th>
                      <th className="py-3 px-5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {myPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 px-5 font-mono text-xs text-subtle-foreground">{p.reference}</td>
                        <td className="py-3.5 px-5">
                          <p className="text-foreground font-medium">{p.projectTitle}</p>
                          <p className="text-xs text-subtle-foreground">{p.studentName} · {p.milestoneTitle}</p>
                        </td>
                        <td className="py-3.5 px-5 font-mono tabular-nums text-foreground">{formatCurrency(p.amount)}</td>
                        <td className="py-3.5 px-5"><StatusText status={p.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                    className="w-10 h-10 rounded-full bg-background/90 text-foreground flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('settings')}
                    aria-label="Settings"
                    className="w-10 h-10 rounded-full bg-background/90 text-foreground flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="-mt-8 rounded-[32px] wp-glass-strong p-6 sm:p-7 space-y-6">
                <div className="flex items-center gap-5">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-elevated border-2 border-border-strong shadow-md flex items-center justify-center text-2xl font-extrabold text-foreground shrink-0">
                    {bizProfile.businessName.slice(0, 2).toUpperCase()}
                  </div>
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
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileTab('projects');
                    }}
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
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileTab('talent');
                    }}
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
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateBusinessProfile(user.uid, {
                        businessName: editBizName,
                        description: editBizDesc,
                        website: editBizWebsite,
                        location: editBizLocation,
                      });
                      setEditingProfile(false);
                    }}
                    className="space-y-4 pt-2 border-t border-border wp-fade-up"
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
                      <p className="text-sm leading-relaxed text-muted-foreground">{bizProfile.description}</p>
                    </div>
                    {profileTab === 'projects' ? (
                      <div className="space-y-2.5">
                        <h4 className="text-base font-extrabold text-foreground">Upcoming &amp; open projects</h4>
                        {myProjects.slice(0, 4).map((p, i) => (
                          <div
                            key={p.id}
                            onClick={() => setView('my-projects')}
                            className="rounded-2xl bg-surface/80 hover:bg-surface border border-border p-3.5 flex items-center gap-3.5 transition-all cursor-pointer"
                          >
                            <div
                              className={cn(
                                'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0',
                                i % 2 === 0 ? 'bg-success/16 text-success' : 'bg-primary/20 text-primary'
                              )}
                            >
                              <FolderOpen className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2">
                                <p className="text-sm font-bold text-foreground truncate">{p.title}</p>
                                <span className="text-[11px] text-subtle-foreground shrink-0">{formatDate(p.deadline)}</span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(p.budget)} · {p.applicantsCount} applicants
                              </p>
                            </div>
                            <MoreVertical className="w-4 h-4 text-subtle-foreground shrink-0" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <h4 className="text-base font-extrabold text-foreground">Talent Areas</h4>
                        <div className="flex flex-wrap gap-2">
                          {bizProfile.talentTypes.map((t) => (
                            <span key={t} className="rounded-full bg-elevated border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground">
                              {t}
                            </span>
                          ))}
                        </div>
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

              <section className="wp-glass-card rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Organization Settings</h3>
                <div className="divide-y divide-border text-sm">
                  <div className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-foreground">Primary Contact</p>
                      <p className="text-xs text-subtle-foreground">{bizProfile.contactPerson} · {user.email}</p>
                    </div>
                    <StatusText status={bizProfile.verified ? 'verified' : 'pending'} />
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-foreground">Team Size</p>
                      <p className="text-xs text-subtle-foreground">{bizProfile.orgSize}</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(hireApp)}
        onClose={() => setHireApp(null)}
        title={`Hire ${hireApp?.studentName || ''}`}
        description="Configure budget, deadline, and milestone payouts to open the shared workspace."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleConfirmHire} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Agreed budget (₹)</Label>
              <Input type="number" value={hireBudget} onChange={(e) => setHireBudget(e.target.value)} required />
            </div>
            <div>
              <Label>Final deadline</Label>
              <Input type="date" value={hireDeadline} onChange={(e) => setHireDeadline(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Milestones</Label>
              <button
                type="button"
                onClick={() =>
                  setMilestones((prev) => [
                    ...prev,
                    { title: '', description: '', amount: '200', dueDate: hireDeadline },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs text-foreground hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </button>
            </div>
            {milestones.map((m, idx) => (
              <div key={idx} className="p-3.5 bg-card/80 border border-border rounded-2xl space-y-2.5">
                <div className="flex items-center gap-2">
                  <Input
                    value={m.title}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="Milestone title"
                    required
                  />
                  <Input
                    type="number"
                    className="w-28"
                    value={m.amount}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, amount: e.target.value } : item))
                      )
                    }
                    placeholder="₹"
                    required
                  />
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-subtle-foreground hover:text-destructive cursor-pointer"
                      aria-label="Remove milestone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Input
                  value={m.description}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                    )
                  }
                  placeholder="Short deliverable expectation"
                  className="text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" size="sm" onClick={() => setHireApp(null)}>Cancel</Button>
            <Button type="submit" size="sm">Confirm Hire & Open Workspace</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName || ''}
        description={
          selectedStudent ? `${selectedStudent.college} · ${selectedStudent.educationLevel}` : undefined
        }
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ImageWithFallback src={selectedStudent.avatarUrl} alt={selectedStudent.fullName} className="w-16 h-16 rounded-full" fallbackLabel={selectedStudent.fullName} />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {selectedStudent.specialisation} · {selectedStudent.academicYear}
                </p>
                <p className="text-xs text-subtle-foreground mt-0.5">
                  {selectedStudent.availability} · {selectedStudent.workPreference}
                </p>
              </div>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{selectedStudent.bio}</p>
            <p className="text-xs text-muted-foreground">
              Skills: <span className="text-foreground">{selectedStudent.skills.join(' · ')}</span>
            </p>
            <div className="flex flex-wrap gap-3 text-xs">
              {selectedStudent.portfolioLinks.github && (
                <a href={selectedStudent.portfolioLinks.github} target="_blank" rel="noreferrer" className="text-link hover:underline">
                  GitHub
                </a>
              )}
              {selectedStudent.portfolioLinks.linkedin && (
                <a href={selectedStudent.portfolioLinks.linkedin} target="_blank" rel="noreferrer" className="text-link hover:underline">
                  LinkedIn
                </a>
              )}
              {selectedStudent.portfolioLinks.behance && (
                <a href={selectedStudent.portfolioLinks.behance} target="_blank" rel="noreferrer" className="text-link hover:underline">
                  Behance
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
