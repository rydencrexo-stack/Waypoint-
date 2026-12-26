import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  MoreVertical,
  Pencil,
  Search,
  Settings,
  Star,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import type { Project, UserAccount } from '../types/waypoint';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { DashboardShell, type NavItem } from './DashboardShell';
import { MessagesView } from './MessagesView';
import { ProjectWorkspace } from './ProjectWorkspace';
import { AppearanceSettings } from './ui/ThemeSwitcher';
import { CountUpValue } from './ui/CountUpNumber';
import {
  Button,
  EmptyState,
  GlassSelect,
  ImageWithFallback,
  Input,
  Label,
  Modal,
  StatCell,
  StatusText,
  StripedProgressBar,
  Textarea,
} from './ui/Primitives';

interface StudentDashboardProps {
  user: UserAccount;
  onLogout: () => void;
}

export function StudentDashboard({ user, onLogout }: StudentDashboardProps) {
  const {
    students,
    projects,
    applications,
    assignments,
    payments,
    messages,
    submitApplication,
    updateApplicationStatus,
    updateStudentProfile,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [openWorkspaceId, setOpenWorkspaceId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [minBudget, setMinBudget] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'in_progress' | 'done'>('all');
  const [profileTab, setProfileTab] = useState<'achievements' | 'notes'>('achievements');
  const [editingProfile, setEditingProfile] = useState(false);

  const [applyProject, setApplyProject] = useState<Project | null>(null);
  const [proposal, setProposal] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('14');

  const profile =
    students.find((s) => s.userId === user.uid) || {
      userId: user.uid,
      fullName: user.displayName,
      college: 'University pending',
      educationLevel: 'B.Tech / B.E.',
      specialisation: 'Computer Science',
      academicYear: 'Third Year',
      graduationYear: '2027',
      skills: ['Web Development'],
      experienceLevel: 'Yes, a few projects',
      portfolioTypes: [],
      portfolioLinks: {},
      workPreference: 'Fully Remote',
      availability: '10–20 hours/week',
      bio: 'Student member on WAYPOINT.',
      rating: 5.0,
      completedProjects: 0,
      totalEarned: 0,
      verified: false,
      status: 'active' as const,
      onboardingStatus: 'completed' as const,
      reviews: [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

  const [editBio, setEditBio] = useState(profile.bio);
  const [editSkills, setEditSkills] = useState(profile.skills.join(', '));
  const [editGithub, setEditGithub] = useState(profile.portfolioLinks.github || '');
  const [editLinkedin, setEditLinkedin] = useState(profile.portfolioLinks.linkedin || '');
  const [editWebsite, setEditWebsite] = useState(profile.portfolioLinks.website || '');

  const myApps = applications.filter((a) => a.studentId === user.uid);
  const myAssignments = assignments.filter((a) => a.studentId === user.uid);
  const activeAssignments = myAssignments.filter((a) => a.status !== 'completed');
  const completedAssignments = myAssignments.filter((a) => a.status === 'completed');
  const myPayments = payments.filter((p) => p.studentId === user.uid);
  const totalEarned = myPayments
    .filter((p) => p.status === 'completed')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingAmount = myPayments
    .filter((p) => p.status === 'escrow' || p.status === 'pending')
    .reduce((acc, p) => acc + p.amount, 0);
  const unreadMessages = messages.filter(
    (m) =>
      myAssignments.some((a) => a.id === m.assignmentId) &&
      !m.readBy.includes(user.uid)
  ).length;

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (p.status !== 'open') return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (workModeFilter !== 'All' && p.workMode !== workModeFilter) return false;
      if (minBudget && p.budget < Number(minBudget)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.businessName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [projects, categoryFilter, workModeFilter, minBudget, searchQuery]);

  const profileCompletion = useMemo(() => {
    let score = 40;
    if (profile.college) score += 15;
    if (profile.skills.length >= 3) score += 15;
    if (profile.bio.length > 20) score += 15;
    if (
      profile.portfolioLinks.github ||
      profile.portfolioLinks.linkedin ||
      profile.portfolioLinks.website ||
      profile.portfolioLinks.behance
    ) {
      score += 15;
    }
    return Math.min(100, score);
  }, [profile]);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'explore', label: 'Explore Projects', icon: Compass },
    { id: 'applications', label: 'My Applications', icon: FileText, badge: myApps.length },
    { id: 'active', label: 'Active Projects', icon: Briefcase, badge: activeAssignments.length },
    { id: 'completed', label: 'Completed Projects', icon: CheckCircle2 },
    { id: 'messages', label: 'Community', icon: MessageSquare, badge: unreadMessages },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'portfolio', label: 'My Portfolio', icon: FolderKanban },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyProject || !proposal.trim()) return;
    const ok = submitApplication({
      projectId: applyProject.id,
      proposal,
      portfolioLink: portfolioLink || profile.portfolioLinks.github || profile.portfolioLinks.website || '',
      estimatedDays: Number(estimatedDays) || 14,
    });
    if (ok) {
      setApplyProject(null);
      setProposal('');
      setPortfolioLink('');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentProfile(user.uid, {
      bio: editBio.trim(),
      skills: editSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      portfolioLinks: {
        ...profile.portfolioLinks,
        github: editGithub.trim() || undefined,
        linkedin: editLinkedin.trim() || undefined,
        website: editWebsite.trim() || undefined,
      },
    });
  };

  const titleMap: Record<string, string> = {
    overview: 'Student Overview',
    explore: 'Explore Projects',
    applications: 'My Applications',
    active: 'Active Projects',
    completed: 'Completed Projects',
    messages: 'Community Chat',
    payments: 'Payments & Earnings',
    portfolio: 'My Portfolio & Reviews',
    profile: 'Student Profile',
    settings: 'Account Settings',
  };

  return (
    <DashboardShell
      user={user}
      roleLabel="Student"
      navItems={navItems}
      activeView={openWorkspaceId ? 'active' : view}
      onSelectView={(v) => {
        setOpenWorkspaceId(null);
        setView(v);
      }}
      title={openWorkspaceId ? 'Project Workspace' : titleMap[view] || 'Student Dashboard'}
      onLogout={onLogout}
      headerAction={
        !openWorkspaceId && view !== 'explore' ? (
          <Button size="sm" onClick={() => setView('explore')}>
            Find Projects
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
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                    Welcome back, {profile.fullName.split(' ')[0]}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {profile.college} · {profile.educationLevel} · {profile.academicYear}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground">
                  Profile completion:{' '}
                  <span className="font-mono text-foreground font-semibold">
                    <CountUpValue value={`${profileCompletion}%`} />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <StatCell label="Total Applications" value={myApps.length} helper="Across active briefs" />
                <StatCell label="Active Projects" value={activeAssignments.length} helper="In shared workspace" />
                <StatCell label="Completed Projects" value={profile.completedProjects} helper="Verified deliveries" />
                <StatCell label="Total Earnings" value={formatCurrency(totalEarned || profile.totalEarned)} helper="Demo ledger total" />
              </div>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground">Recommended Projects</h3>
                  <button
                    type="button"
                    onClick={() => setView('explore')}
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    View all open projects
                  </button>
                </div>
                <div className="grid md:grid-cols-2 gap-3.5">
                  {projects
                    .filter((p) => p.status === 'open')
                    .slice(0, 4)
                    .map((project) => {
                      const alreadyApplied = myApps.some(
                        (a) => a.projectId === project.id && a.status !== 'withdrawn'
                      );
                      return (
                        <div
                          key={project.id}
                          className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-2xl p-4 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>
                                {project.businessName}
                                {project.businessVerified ? ' · Verified' : ''}
                              </span>
                              <span className="font-mono tabular-nums text-card-foreground font-semibold">
                                {formatCurrency(project.budget)}
                              </span>
                            </div>
                            <h4 className="mt-2 text-sm font-semibold text-card-foreground">
                              {project.title}
                            </h4>
                            <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                              {project.description}
                            </p>
                          </div>
                          <div className="mt-5 pt-4 border-t border-border flex items-center justify-between">
                            <span className="text-xs text-subtle-foreground">
                              {project.duration} · {project.workMode}
                            </span>
                            <Button
                              size="sm"
                              variant={alreadyApplied ? 'outline' : 'primary'}
                              disabled={alreadyApplied}
                              onClick={() => {
                                setApplyProject(project);
                                setPortfolioLink(profile.portfolioLinks.github || '');
                              }}
                            >
                              {alreadyApplied ? 'Applied' : 'Apply'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </section>
            </div>
          )}

          {view === 'explore' && (
            <div className="space-y-5">
              {/* Filter Bar with animated frosted-glass dropdowns */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 wp-glass-card rounded-3xl p-4 relative z-20">
                <div className="relative">
                  <Search className="w-4 h-4 text-subtle-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title or skill..."
                    className="pl-10 rounded-2xl py-2.5"
                  />
                </div>
                <GlassSelect
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  labelPrefix="Category:"
                  options={[
                    { value: 'All', label: 'All Categories' },
                    { value: 'Development', label: 'Development', hint: 'Web, React, Backend & APIs' },
                    { value: 'Design', label: 'Design', hint: 'UI/UX, Video & Motion' },
                    { value: 'Data', label: 'Data', hint: 'Python, Analytics & ML' },
                    { value: 'Business', label: 'Business', hint: 'Writing, Growth & Research' },
                  ]}
                />
                <GlassSelect
                  value={workModeFilter}
                  onChange={setWorkModeFilter}
                  labelPrefix="Mode:"
                  options={[
                    { value: 'All', label: 'Any Work Mode' },
                    { value: 'remote', label: 'Remote' },
                    { value: 'hybrid', label: 'Hybrid' },
                    { value: 'onsite', label: 'On-site' },
                  ]}
                />
                <Input
                  type="number"
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                  placeholder="Min budget (₹)"
                  className="rounded-2xl py-2.5"
                />
              </div>

              {filteredProjects.length === 0 ? (
                <EmptyState
                  title="No matching projects"
                  description="Broaden your filters or clear the search query to see open opportunities."
                  actionLabel="Clear Filters"
                  onAction={() => {
                    setSearchQuery('');
                    setCategoryFilter('All');
                    setWorkModeFilter('All');
                    setMinBudget('');
                  }}
                />
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredProjects.map((project) => {
                    const alreadyApplied = myApps.some(
                      (a) => a.projectId === project.id && a.status !== 'withdrawn'
                    );
                    return (
                      <article
                        key={project.id}
                        className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-3xl p-6 flex flex-col justify-between gap-5"
                      >
                        <div className="space-y-4">
                          {/* Top metadata */}
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-muted-foreground truncate">
                              {project.businessName}
                              {project.businessVerified ? ' · Verified' : ''}
                            </span>
                            <span className="rounded-full bg-elevated border border-border px-2.5 py-0.5 text-[11px] font-medium text-foreground shrink-0 capitalize">
                              {project.category} · {project.workMode}
                            </span>
                          </div>

                          {/* Bold big project name */}
                          <h3 className="text-xl font-extrabold tracking-tight leading-snug text-card-foreground">
                            {project.title}
                          </h3>

                          {/* Eye-catching big INR price left + larger Due date right */}
                          <div className="flex items-end justify-between gap-3 rounded-2xl bg-surface/65 border border-border px-4 py-3.5">
                            <div>
                              <p className="text-[11px] font-medium text-subtle-foreground uppercase tracking-wider">
                                Budget
                              </p>
                              <p className="mt-0.5 font-mono tabular-nums text-2xl sm:text-[26px] font-extrabold tracking-tight text-card-foreground leading-none">
                                {formatCurrency(project.budget)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[11px] font-medium text-subtle-foreground uppercase tracking-wider">
                                Due Date
                              </p>
                              <p className="mt-0.5 inline-flex items-center justify-end gap-1.5 text-sm font-bold text-foreground">
                                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                                {formatDate(project.deadline)}
                              </p>
                            </div>
                          </div>

                          <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                            {project.description}
                          </p>

                          <div className="flex items-center justify-between text-xs text-subtle-foreground pt-1">
                            <span className="truncate max-w-[68%]">
                              {project.requiredSkills.slice(0, 3).join(' · ')}
                            </span>
                            <span className="font-medium shrink-0">
                              {project.applicantsCount} applicants
                            </span>
                          </div>
                        </div>

                        {/* Big Bold Submit Proposal Button */}
                        <Button
                          size="lg"
                          className="w-full py-3.5 text-sm sm:text-[15px] font-extrabold tracking-tight rounded-2xl"
                          variant={alreadyApplied ? 'outline' : 'primary'}
                          disabled={alreadyApplied}
                          onClick={() => {
                            setApplyProject(project);
                            setPortfolioLink(profile.portfolioLinks.github || '');
                          }}
                        >
                          {alreadyApplied ? 'Already Applied' : 'Submit Proposal'}
                        </Button>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'applications' && (
            <div>
              {myApps.length === 0 ? (
                <EmptyState
                  title="No applications yet"
                  description="Explore open paid projects and send your first tailored proposal."
                  actionLabel="Explore Projects"
                  onAction={() => setView('explore')}
                />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Project</th>
                        <th className="py-3 px-5 font-medium">Business</th>
                        <th className="py-3 px-5 font-medium">Submitted</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {myApps.map((app) => (
                        <tr key={app.id} className="hover:bg-surface-secondary">
                          <td className="py-3.5 px-5 font-medium text-foreground">{app.projectTitle}</td>
                          <td className="py-3.5 px-5 text-muted-foreground">{app.businessName}</td>
                          <td className="py-3.5 px-5 text-subtle-foreground font-mono text-xs">
                            {formatDate(app.createdAt)}
                          </td>
                          <td className="py-3.5 px-5"><StatusText status={app.status} /></td>
                          <td className="py-3.5 px-5 text-right">
                            {['submitted', 'under_review', 'shortlisted'].includes(app.status) && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateApplicationStatus(app.id, 'withdrawn')}
                              >
                                Withdraw
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'active' && (
            <div className="space-y-4">
              {/* "My tasks" pill tabs inspired by reference left phone */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All tasks' },
                      { id: 'todo', label: 'To do' },
                      { id: 'in_progress', label: 'In progress' },
                      { id: 'done', label: 'Done' },
                    ] as const
                  ).map((tab) => {
                    const active = taskFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setTaskFilter(tab.id)}
                        className={cn(
                          'rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                          active
                            ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                            : 'wp-glass text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs font-medium text-muted-foreground">
                  {myAssignments.length} total projects
                </p>
              </div>

              {(() => {
                const taskItems = myAssignments.filter((asg) => {
                  if (taskFilter === 'all') return true;
                  if (taskFilter === 'done') return asg.status === 'completed' || asg.progress >= 100;
                  if (taskFilter === 'in_progress') return asg.status === 'active' && asg.progress > 0 && asg.progress < 100;
                  return asg.progress === 0;
                });

                if (taskItems.length === 0) {
                  return (
                    <EmptyState
                      title="No projects in this filter"
                      description="When a business accepts your proposal, your project task square will appear here."
                      actionLabel={taskFilter !== 'all' ? 'Show All Tasks' : 'Browse Open Projects'}
                      onAction={() => (taskFilter !== 'all' ? setTaskFilter('all') : setView('explore'))}
                    />
                  );
                }

                return (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {taskItems.map((asg) => {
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
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                                  statusChip.cls
                                )}
                              >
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
                                {asg.businessName}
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

          {view === 'completed' && (
            <div>
              {completedAssignments.length === 0 ? (
                <EmptyState
                  title="No completed workspaces yet"
                  description="Completed engagements and released milestone history will be archived here."
                />
              ) : (
                <div className="space-y-3">
                  {completedAssignments.map((asg) => (
                    <div
                      key={asg.id}
                      className="wp-glass-card text-card-foreground rounded-2xl p-4 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-card-foreground">{asg.projectTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {asg.businessName} · {formatCurrency(asg.agreedBudget)}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setOpenWorkspaceId(asg.id)}>
                        View Archive
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'messages' && <MessagesView />}

          {view === 'payments' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <StatCell label="Completed Payments" value={formatCurrency(totalEarned)} />
                <StatCell label="Pending / Escrow" value={formatCurrency(pendingAmount)} />
                <StatCell label="Transactions" value={myPayments.length} />
              </div>
              <div className="text-xs text-muted-foreground wp-glass rounded-2xl px-4 py-2.5">
                Payment gateway integration is architected for future Stripe/Razorpay connection. All figures shown here are demo ledger records.
              </div>
              <div className="wp-glass-card rounded-2xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-border text-xs text-subtle-foreground">
                    <tr>
                      <th className="py-3 px-5 font-medium">Reference</th>
                      <th className="py-3 px-5 font-medium">Project / Milestone</th>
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
                          <p className="text-xs text-subtle-foreground">{p.milestoneTitle}</p>
                        </td>
                        <td className="py-3.5 px-5 font-mono tabular-nums text-foreground">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-3.5 px-5"><StatusText status={p.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {view === 'portfolio' && (
            <div className="space-y-6">
              <div className="wp-glass-card text-card-foreground rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-card-foreground">Reputation Overview</h3>
                <div className="mt-3.5 flex flex-wrap gap-8 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Average Rating</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xl font-semibold text-card-foreground">
                      <Star className="w-4 h-4 fill-current" />
                      <CountUpValue value={profile.rating.toFixed(1)} />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Projects Completed</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-card-foreground">
                      <CountUpValue value={profile.completedProjects} />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Verification</p>
                    <p className="mt-1 text-sm font-medium text-card-foreground">
                      {profile.verified ? 'Verified Student' : 'Pending Verification'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Client Reviews</h3>
                {profile.reviews.length === 0 ? (
                  <EmptyState
                    title="No reviews yet"
                    description="Complete your first project workspace to earn verified client feedback."
                  />
                ) : (
                  profile.reviews.map((r) => (
                    <div key={r.id} className="wp-glass-card rounded-2xl p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {r.businessName} · {r.projectTitle}
                        </span>
                        <span className="font-mono text-foreground">{r.rating.toFixed(1)} / 5.0</span>
                      </div>
                      <p className="mt-2.5 text-sm text-muted-foreground">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {view === 'profile' && (
            <div className="max-w-3xl mx-auto">
              {/* Curved Accent Header Banner matching attached "My profile" mockup */}
              <div className="rounded-t-[32px] bg-primary text-primary-foreground px-6 pt-5 pb-14 flex items-center justify-between wp-btn-primary">
                <h2 className="text-lg font-extrabold tracking-tight">My profile</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProfile((v) => !v)}
                    aria-label="Edit profile"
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

              {/* Overlapping Rounded Sheet */}
              <div className="-mt-8 rounded-[32px] wp-glass-strong p-6 sm:p-7 space-y-6">
                {/* Square Portrait Left + Bold Name & Subtitle Right */}
                <div className="flex items-center gap-5">
                  <ImageWithFallback
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl shrink-0 border-2 border-border-strong shadow-md text-2xl"
                    fallbackLabel={profile.fullName}
                  />
                  <div className="min-w-0">
                    <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground truncate">
                      {profile.fullName}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-muted-foreground">
                      {profile.specialisation} · {profile.academicYear}
                    </p>
                    <p className="mt-0.5 text-xs text-subtle-foreground truncate">
                      {profile.college} · Class of {profile.graduationYear}
                    </p>
                  </div>
                </div>

                {/* Two Rounded Pill Buttons matching reference */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileTab('achievements');
                    }}
                    className={cn(
                      'rounded-full py-3 text-sm font-bold transition-all cursor-pointer',
                      !editingProfile && profileTab === 'achievements'
                        ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                        : 'bg-elevated text-foreground hover:bg-elevated-hover'
                    )}
                  >
                    Achievements
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileTab('notes');
                    }}
                    className={cn(
                      'rounded-full py-3 text-sm font-bold transition-all cursor-pointer',
                      !editingProfile && profileTab === 'notes'
                        ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                        : 'bg-elevated text-foreground hover:bg-elevated-hover'
                    )}
                  >
                    Skills &amp; Links
                  </button>
                </div>

                {/* Inline Edit Form (toggled via top-right Pencil button) */}
                {editingProfile ? (
                  <form
                    onSubmit={(e) => {
                      handleSaveProfile(e);
                      setEditingProfile(false);
                    }}
                    className="space-y-4 pt-2 border-t border-border wp-fade-up"
                  >
                    <div>
                      <Label>About / Professional bio</Label>
                      <Textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} />
                    </div>
                    <div>
                      <Label>Skills (comma-separated)</Label>
                      <Input value={editSkills} onChange={(e) => setEditSkills(e.target.value)} />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label>GitHub URL</Label>
                        <Input value={editGithub} onChange={(e) => setEditGithub(e.target.value)} placeholder="https://github.com/..." />
                      </div>
                      <div>
                        <Label>LinkedIn URL</Label>
                        <Input value={editLinkedin} onChange={(e) => setEditLinkedin(e.target.value)} placeholder="https://linkedin.com/in/..." />
                      </div>
                    </div>
                    <div>
                      <Label>Personal Website</Label>
                      <Input value={editWebsite} onChange={(e) => setEditWebsite(e.target.value)} placeholder="https://..." />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditingProfile(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        Save Profile Changes
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* About Section */}
                    <div className="space-y-2">
                      <h4 className="text-base font-extrabold text-foreground">About</h4>
                      <p className="text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>
                    </div>

                    {profileTab === 'achievements' ? (
                      <div className="space-y-3">
                        <h4 className="text-base font-extrabold text-foreground">
                          Upcoming activities &amp; milestones
                        </h4>
                        <div className="space-y-2.5">
                          {myAssignments.length === 0 ? (
                            <div className="rounded-2xl bg-surface/75 border border-border p-4 text-xs text-muted-foreground">
                              No active engagements yet. Apply to open projects to fill your schedule!
                            </div>
                          ) : (
                            myAssignments.map((asg, i) => (
                              <div
                                key={asg.id}
                                onClick={() => setOpenWorkspaceId(asg.id)}
                                className="rounded-2xl bg-surface/80 hover:bg-surface border border-border p-3.5 flex items-center gap-3.5 transition-all cursor-pointer"
                              >
                                <div
                                  className={cn(
                                    'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0',
                                    i % 3 === 0
                                      ? 'bg-success/16 text-success'
                                      : i % 3 === 1
                                        ? 'bg-primary/20 text-primary'
                                        : 'bg-warning-bg text-warning'
                                  )}
                                >
                                  {i % 2 === 0 ? (
                                    <Briefcase className="w-5 h-5" />
                                  ) : (
                                    <Award className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <p className="text-sm font-bold text-foreground truncate">
                                      {asg.projectTitle}
                                    </p>
                                    <span className="text-[11px] text-subtle-foreground shrink-0">
                                      {formatDate(asg.deadline)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {asg.businessName} · {formatCurrency(asg.agreedBudget)} · {asg.progress}% done
                                  </p>
                                </div>
                                <MoreVertical className="w-4 h-4 text-subtle-foreground shrink-0" />
                              </div>
                            ))
                          )}
                          <div className="rounded-2xl bg-surface/80 border border-border p-3.5 flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-info/16 text-info flex items-center justify-center shrink-0">
                              <Star className="w-5 h-5 fill-current" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-foreground">
                                {profile.rating.toFixed(1)}★ Rating · {profile.completedProjects} Completed
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Earned {formatCurrency(totalEarned || profile.totalEarned)} · {profile.verified ? 'Verified Student' : 'Pending Verification'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-base font-extrabold text-foreground mb-2.5">Core Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {profile.skills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-full bg-elevated border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-base font-extrabold text-foreground">Portfolio Links</h4>
                          <div className="flex flex-wrap gap-3 text-xs">
                            {profile.portfolioLinks.github && (
                              <a href={profile.portfolioLinks.github} target="_blank" rel="noreferrer" className="rounded-full bg-surface border border-border px-3.5 py-2 font-semibold text-link hover:underline">
                                GitHub
                              </a>
                            )}
                            {profile.portfolioLinks.linkedin && (
                              <a href={profile.portfolioLinks.linkedin} target="_blank" rel="noreferrer" className="rounded-full bg-surface border border-border px-3.5 py-2 font-semibold text-link hover:underline">
                                LinkedIn
                              </a>
                            )}
                            {profile.portfolioLinks.website && (
                              <a href={profile.portfolioLinks.website} target="_blank" rel="noreferrer" className="rounded-full bg-surface border border-border px-3.5 py-2 font-semibold text-link hover:underline">
                                Website
                              </a>
                            )}
                          </div>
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
                <h3 className="text-sm font-semibold text-foreground">Account Preferences</h3>
                <div className="divide-y divide-border text-sm">
                  <div className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-foreground">Email</p>
                      <p className="text-xs text-subtle-foreground">{user.email}</p>
                    </div>
                    <StatusText status={user.verified ? 'verified' : 'pending'} />
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-foreground">Availability</p>
                      <p className="text-xs text-subtle-foreground">{profile.availability}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => toast.success('Preference saved')}>
                      Active
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(applyProject)}
        onClose={() => setApplyProject(null)}
        title={`Apply to ${applyProject?.title || ''}`}
        description={
          applyProject
            ? `${applyProject.businessName} · Budget ${formatCurrency(applyProject.budget)}`
            : undefined
        }
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div>
            <Label>Your proposal</Label>
            <Textarea
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Share relevant work, your approach, and how you'll hit the deadline..."
              required
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Portfolio / work link</Label>
              <Input value={portfolioLink} onChange={(e) => setPortfolioLink(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <Label>Estimated delivery (days)</Label>
              <Input type="number" min={1} value={estimatedDays} onChange={(e) => setEstimatedDays(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setApplyProject(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
