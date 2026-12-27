import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
<<<<<<< HEAD
  Download,
=======
>>>>>>> origin/main
  ExternalLink,
  FileText,
  Flag,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import type { Application, Project, UserAccount } from '../types/waypoint';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { calculateStudentReputation, matchProjectsForStudent } from '../lib/matching';
<<<<<<< HEAD
import { downloadCertificatePdf } from '../lib/certificatePdf';
=======
>>>>>>> origin/main
import { DashboardShell, type NavItem } from './DashboardShell';
import { MessagesView } from './MessagesView';
import { ProjectWorkspace } from './ProjectWorkspace';
import { ContributionHeatmap } from './ContributionHeatmap';
import { SkillVerificationArena } from './SkillVerificationArena';
<<<<<<< HEAD
import { BadgeWallet } from './BadgeWallet';
=======
>>>>>>> origin/main
import { EarningsAndInvoices } from './EarningsAndInvoices';
import {
  BlockedUsersPanel,
  ReportModal,
  VerificationSubmissionCard,
} from './ReportsAndSafety';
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
  Select,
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
    reviews,
    disputes,
    conversations,
    skillAssessments,
    achievements,
<<<<<<< HEAD
    certificates,
=======
>>>>>>> origin/main
    activityLogs,
    serverConfig,
    submitApplication,
    updateBid,
    withdrawApplication,
    updateStudentProfile,
    uploadAvatar,
    addPortfolioProject,
    removePortfolioProject,
    toggleActivityVisibility,
    updateNotificationPrefs,
    resendEmailVerification,
    refreshAuthUser,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [openWorkspaceId, setOpenWorkspaceId] = useState<string | null>(null);

  // Explore combined filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [budgetTypeFilter, setBudgetTypeFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [biddingOnly, setBiddingOnly] = useState(false);
  const [teamOnly, setTeamOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'budget_high' | 'budget_low' | 'deadline'>('newest');

  const [aiMatches, setAiMatches] = useState<{ projectId: string; score: number; reason: string }[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'in_progress' | 'done'>('all');
  const [profileTab, setProfileTab] = useState<'achievements' | 'skills'>('achievements');
  const [editingProfile, setEditingProfile] = useState(false);

  // Apply / bid modal
  const [applyProject, setApplyProject] = useState<Project | null>(null);
  const [proposal, setProposal] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('14');
  const [proposedPrice, setProposedPrice] = useState('');
  const [selectedRoleName, setSelectedRoleName] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  // Edit bid modal
  const [editingBidApp, setEditingBidApp] = useState<Application | null>(null);
  const [editBidPrice, setEditBidPrice] = useState('');
  const [editBidDays, setEditBidDays] = useState('');
  const [editBidProposal, setEditBidProposal] = useState('');
  const [editBidNote, setEditBidNote] = useState('');

  // Report modal
  const [reportTarget, setReportTarget] = useState<{ id: string; label: string } | null>(null);

  // Add portfolio item modal
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [pfTitle, setPfTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfRole, setPfRole] = useState('');
  const [pfSkills, setPfSkills] = useState('');
  const [pfLink, setPfLink] = useState('');

  const profile =
    students.find((s) => s.userId === user.uid) || {
      userId: user.uid,
      fullName: user.displayName,
      college: 'University pending',
      educationLevel: 'B.Tech / B.E.',
      specialisation: 'Computer Science',
      academicYear: 'Third Year',
      graduationYear: '2027',
      skills: [],
      verifiedSkills: [],
      experienceLevel: '',
      portfolioTypes: [],
      portfolioLinks: {},
      portfolioProjects: [],
      workPreference: 'Fully Remote',
      availability: '10–20 hours/week',
      bio: '',
      rating: 0,
      completedProjects: 0,
      totalEarned: 0,
      verified: user.verified,
      status: user.status,
      onboardingStatus: user.onboardingStatus,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

  const [editBio, setEditBio] = useState(profile.bio);
  const [editSkills, setEditSkills] = useState(profile.skills.join(', '));
  const [editLocation, setEditLocation] = useState(profile.location || '');
  const [editInterests, setEditInterests] = useState((profile.interests || []).join(', '));
  const [editPrefCats, setEditPrefCats] = useState((profile.preferredCategories || []).join(', '));
  const [editBudgetMin, setEditBudgetMin] = useState(profile.expectedBudgetMin ? String(profile.expectedBudgetMin) : '');
  const [editBudgetMax, setEditBudgetMax] = useState(profile.expectedBudgetMax ? String(profile.expectedBudgetMax) : '');
  const [editGithub, setEditGithub] = useState(profile.portfolioLinks.github || '');
  const [editLinkedin, setEditLinkedin] = useState(profile.portfolioLinks.linkedin || '');
  const [editWebsite, setEditWebsite] = useState(profile.portfolioLinks.website || '');

  const myApps = applications.filter((a) => a.studentId === user.uid);
  const appliedProjectIds = useMemo(
    () => new Set(myApps.filter((a) => a.status !== 'withdrawn').map((a) => a.projectId)),
    [myApps]
  );
  const myAssignments = assignments.filter((a) => a.studentId === user.uid);
  const activeAssignments = myAssignments.filter((a) => a.status !== 'completed');
  const completedAssignments = myAssignments.filter((a) => a.status === 'completed');
  const myPayments = payments.filter((p) => p.studentId === user.uid);
  const myReviews = reviews.filter((r) => r.revieweeId === user.uid && !r.hidden);
  const myAssessments = skillAssessments.filter((a) => a.userId === user.uid);
  const myAchievements = achievements.filter((a) => a.userId === user.uid);
<<<<<<< HEAD
  const myCertificates = certificates.filter((c) => c.userId === user.uid);
=======
>>>>>>> origin/main
  const myActivityLogs = activityLogs.filter((l) => l.userId === user.uid);

  const totalEarned = myPayments
    .filter((p) => p.status === 'completed')
    .reduce((acc, p) => acc + p.amount, 0);

  const myConversationsCount = conversations.filter((c) => c.participantIds.includes(user.uid)).length;

  const reputation = useMemo(
    () => calculateStudentReputation(user.uid, assignments, reviews, skillAssessments, disputes),
    [user.uid, assignments, reviews, skillAssessments, disputes]
  );

  const smartMatches = useMemo(
    () => matchProjectsForStudent(profile, projects, appliedProjectIds).slice(0, 6),
    [profile, projects, appliedProjectIds]
  );

  const verifiedSkillBadges = useMemo(
    () =>
      Array.from(
        new Set([
          ...(profile.verifiedSkills || []),
          ...myAssessments.filter((a) => a.passed).map((a) => a.skill),
        ])
      ),
    [profile.verifiedSkills, myAssessments]
  );

  const filteredProjects = useMemo(() => {
    const list = projects.filter((p) => {
      if (p.status !== 'open') return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (workModeFilter !== 'All' && p.workMode !== workModeFilter) return false;
      if (budgetTypeFilter !== 'All' && (p.budgetType || 'fixed') !== budgetTypeFilter) return false;
      if (experienceFilter !== 'All' && (p.experienceLevel || '') !== experienceFilter) return false;
      if (biddingOnly && !p.biddingEnabled) return false;
      if (teamOnly && !p.isTeamProject) return false;
      if (minBudget && p.budget < Number(minBudget)) return false;
      if (maxBudget && p.budget > Number(maxBudget)) return false;
      if (locationFilter.trim() && !(p.location || p.workMode).toLowerCase().includes(locationFilter.toLowerCase())) {
        return false;
      }
      if (skillFilter.trim()) {
        const sk = skillFilter.toLowerCase();
        if (!p.requiredSkills.some((s) => s.toLowerCase().includes(sk))) return false;
      }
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

    if (sortBy === 'budget_high') return [...list].sort((a, b) => b.budget - a.budget);
    if (sortBy === 'budget_low') return [...list].sort((a, b) => a.budget - b.budget);
    if (sortBy === 'deadline') {
      return [...list].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
    }
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [
    projects,
    categoryFilter,
    workModeFilter,
    budgetTypeFilter,
    experienceFilter,
    biddingOnly,
    teamOnly,
    minBudget,
    maxBudget,
    locationFilter,
    skillFilter,
    searchQuery,
    sortBy,
  ]);

  const profileCompletion = useMemo(() => {
    let score = 30;
    if (profile.college && profile.college !== 'University pending') score += 15;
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
    if ((profile.portfolioProjects || []).length > 0) score += 10;
    return Math.min(100, score);
  }, [profile]);

  const navItems: NavItem[] = [
<<<<<<< HEAD
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
    { id: 'explore', label: 'Explore Projects', icon: Compass, group: 'Workspace' },
    { id: 'applications', label: 'My Applications', icon: FileText, badge: myApps.length, group: 'Projects' },
    { id: 'active', label: 'Active Projects', icon: Briefcase, badge: activeAssignments.length, group: 'Projects' },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, group: 'Projects' },
    { id: 'skills', label: 'Skill Arena', icon: ShieldCheck, group: 'Growth' },
    { id: 'portfolio', label: 'Portfolio', icon: FolderKanban, group: 'Growth' },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: myConversationsCount, group: 'Connect' },
    { id: 'earnings', label: 'Earnings', icon: CreditCard, group: 'Finance' },
    { id: 'profile', label: 'Profile', icon: User, group: 'Account' },
    { id: 'settings', label: 'Settings', icon: Settings, group: 'Account' },
=======
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'explore', label: 'Explore Projects', icon: Compass },
    { id: 'applications', label: 'My Applications', icon: FileText, badge: myApps.length },
    { id: 'active', label: 'Active Projects', icon: Briefcase, badge: activeAssignments.length },
    { id: 'completed', label: 'Completed', icon: CheckCircle2 },
    { id: 'skills', label: 'Skill Arena', icon: ShieldCheck },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: myConversationsCount },
    { id: 'earnings', label: 'Earnings', icon: CreditCard },
    { id: 'portfolio', label: 'Portfolio', icon: FolderKanban },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
>>>>>>> origin/main
  ];

  const handleRunAiMatch = async () => {
    setAiLoading(true);
    try {
      const open = projects.filter((p) => p.status === 'open' && !appliedProjectIds.has(p.id));
      const res = await fetch('/api/ai/match-opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student: profile, projects: open }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'AI matching is not configured on the server.');
        return;
      }
      setAiMatches(data.matches || []);
      toast.success('AI-assisted opportunity recommendations updated.');
    } catch {
      toast.error('Failed to reach the AI matching endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyProject || !proposal.trim()) return;
    setSubmittingApp(true);
    const ok = await submitApplication({
      projectId: applyProject.id,
      proposal: proposal.trim(),
      portfolioLink: portfolioLink.trim() || profile.portfolioLinks.github || profile.portfolioLinks.website || '',
      estimatedDays: Number(estimatedDays) || 14,
      proposedPrice: proposedPrice ? Number(proposedPrice) : applyProject.budget,
      isBid: Boolean(applyProject.biddingEnabled),
      roleName: selectedRoleName || undefined,
    });
    setSubmittingApp(false);
    if (ok) {
      setApplyProject(null);
      setProposal('');
      setPortfolioLink('');
      setProposedPrice('');
      setSelectedRoleName('');
    }
  };

  const handleSaveBidEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBidApp) return;
    const ok = await updateBid({
      appId: editingBidApp.id,
      proposal: editBidProposal.trim() || undefined,
      proposedPrice: editBidPrice ? Number(editBidPrice) : undefined,
      estimatedDays: editBidDays ? Number(editBidDays) : undefined,
      note: editBidNote.trim() || 'Student updated bid proposal',
    });
    if (ok) {
      setEditingBidApp(null);
      setEditBidNote('');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateStudentProfile(user.uid, {
      bio: editBio.trim(),
      location: editLocation.trim() || undefined,
      skills: editSkills.split(',').map((s) => s.trim()).filter(Boolean),
      interests: editInterests.split(',').map((s) => s.trim()).filter(Boolean),
      preferredCategories: editPrefCats.split(',').map((s) => s.trim()).filter(Boolean),
      expectedBudgetMin: editBudgetMin ? Number(editBudgetMin) : undefined,
      expectedBudgetMax: editBudgetMax ? Number(editBudgetMax) : undefined,
      portfolioLinks: {
        ...profile.portfolioLinks,
        github: editGithub.trim() || undefined,
        linkedin: editLinkedin.trim() || undefined,
        website: editWebsite.trim() || undefined,
      },
    });
  };

  const handleAddPortfolioItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfTitle.trim() || !pfDesc.trim()) return;
    await addPortfolioProject({
      title: pfTitle.trim(),
      description: pfDesc.trim(),
      role: pfRole.trim() || undefined,
      skills: pfSkills.split(',').map((s) => s.trim()).filter(Boolean),
      link: pfLink.trim() || undefined,
      isPublic: true,
    });
    setPfTitle('');
    setPfDesc('');
    setPfRole('');
    setPfSkills('');
    setPfLink('');
    setPortfolioModalOpen(false);
  };

  const prefs = user.notificationPrefs || {
    emailApplications: true,
    emailMessages: true,
    emailMilestones: true,
    emailDeadlines: true,
    emailPayments: true,
  };

  const visibility = profile.visibility || {
    heatmapPublic: true,
    portfolioPublic: true,
    reviewsPublic: true,
    earningsPrivate: false,
  };

  const titleMap: Record<string, string> = {
    overview: 'Student Overview',
    explore: 'Explore Projects',
    applications: 'My Applications & Bids',
    active: 'Active Projects',
    completed: 'Completed Projects',
    skills: 'Skill Verification Arena',
    messages: 'Messages',
    earnings: 'Earnings & Invoices',
    portfolio: 'My Portfolio & Reputation',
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
                <StatCell label="Total Applications" value={myApps.length} helper="Proposals & bids" />
                <StatCell label="Active Projects" value={activeAssignments.length} helper="In shared workspace" />
                <StatCell label="Reputation Score" value={`${reputation.overallScore}/100`} helper={`${reputation.completedProjects} completed`} />
                <StatCell label="Settled Earnings" value={formatCurrency(totalEarned)} helper="Verified ledger total" />
              </div>

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h3 className="text-base font-semibold text-foreground">Smart Opportunity Matches</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {serverConfig.geminiConfigured && (
                      <Button size="sm" variant="outline" disabled={aiLoading} onClick={handleRunAiMatch}>
                        {aiLoading ? 'Matching...' : 'Enhance with AI'}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setView('explore')}
                      className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      View all open projects
                    </button>
                  </div>
                </div>
                {smartMatches.length === 0 ? (
                  <EmptyState
                    title="No open projects to match yet"
                    description="As soon as businesses publish paid projects, your personalized skill matches appear here."
                    actionLabel="Update Skills"
                    onAction={() => setView('profile')}
                  />
                ) : (
                  <div className="grid md:grid-cols-2 gap-3.5">
                    {smartMatches.slice(0, 4).map(({ item: project, score, reasons }) => {
                      const aiHint = aiMatches?.find((m) => m.projectId === project.id);
                      return (
                        <div
                          key={project.id}
                          className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-2xl p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>
                                {project.businessName}
                                {project.businessVerified ? ' · Verified' : ''}
                              </span>
                              <span className="font-mono font-bold text-primary">
                                {aiHint ? aiHint.score : score}% match
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-sm font-semibold text-card-foreground">
                              {project.title}
                            </h4>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {aiHint?.reason || reasons[0]}
                            </p>
                          </div>
                          <div className="pt-3 border-t border-border flex items-center justify-between">
                            <span className="font-mono text-sm font-bold text-card-foreground">
                              {formatCurrency(project.budget)}
                            </span>
                            <Button
                              size="sm"
                              onClick={() => {
                                setApplyProject(project);
                                setProposedPrice(String(project.budget));
                                setPortfolioLink(profile.portfolioLinks.github || '');
                              }}
                            >
                              {project.biddingEnabled ? 'Place Bid' : 'Apply'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {view === 'explore' && (
            <div className="space-y-5">
              {/* Combined Filter Bar */}
              <div className="space-y-3 wp-glass-card rounded-3xl p-4 relative z-20">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-subtle-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search title, company, or skill..."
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
                  <GlassSelect
                    value={sortBy}
                    onChange={(v) => setSortBy(v as typeof sortBy)}
                    labelPrefix="Sort:"
                    options={[
                      { value: 'newest', label: 'Newest First' },
                      { value: 'budget_high', label: 'Highest Budget' },
                      { value: 'budget_low', label: 'Lowest Budget' },
                      { value: 'deadline', label: 'Earliest Deadline' },
                    ]}
                  />
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <Input
                    value={skillFilter}
                    onChange={(e) => setSkillFilter(e.target.value)}
                    placeholder="Skill (e.g. React)"
                    className="rounded-xl text-xs"
                  />
                  <Input
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder="Location"
                    className="rounded-xl text-xs"
                  />
                  <Input
                    type="number"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    placeholder="Min ₹"
                    className="rounded-xl text-xs"
                  />
                  <Input
                    type="number"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder="Max ₹"
                    className="rounded-xl text-xs"
                  />
                  <Select
                    value={budgetTypeFilter}
                    onChange={(e) => setBudgetTypeFilter(e.target.value)}
                    className="rounded-xl text-xs"
                  >
                    <option value="All">Any Pricing</option>
                    <option value="fixed">Fixed Budget</option>
                    <option value="negotiable">Negotiable</option>
                  </Select>
                  <Select
                    value={experienceFilter}
                    onChange={(e) => setExperienceFilter(e.target.value)}
                    className="rounded-xl text-xs"
                  >
                    <option value="All">Any Experience</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </Select>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setBiddingOnly((v) => !v)}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all cursor-pointer',
                      biddingOnly
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Open Bidding Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeamOnly((v) => !v)}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all cursor-pointer',
                      teamOnly
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Team Projects Only
                  </button>
                  {(searchQuery || categoryFilter !== 'All' || workModeFilter !== 'All' || skillFilter || locationFilter || minBudget || maxBudget || budgetTypeFilter !== 'All' || experienceFilter !== 'All' || biddingOnly || teamOnly) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('All');
                        setWorkModeFilter('All');
                        setSkillFilter('');
                        setLocationFilter('');
                        setMinBudget('');
                        setMaxBudget('');
                        setBudgetTypeFilter('All');
                        setExperienceFilter('All');
                        setBiddingOnly(false);
                        setTeamOnly(false);
                      }}
                      className="text-xs text-muted-foreground hover:text-foreground underline ml-auto cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <EmptyState
                  title="No matching projects"
                  description="Broaden your filters or check back once businesses publish new paid opportunities."
                />
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredProjects.map((project) => {
                    const alreadyApplied = appliedProjectIds.has(project.id);
                    return (
                      <article
                        key={project.id}
                        className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-3xl p-6 flex flex-col justify-between gap-5"
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-muted-foreground truncate">
                              {project.businessName}
                              {project.businessVerified ? ' · Verified' : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => setReportTarget({ id: project.id, label: project.title })}
                              title="Report project"
                              className="p-1 rounded-full text-subtle-foreground hover:text-destructive cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            <span className="rounded-full bg-elevated border border-border px-2.5 py-0.5 font-medium text-foreground capitalize">
                              {project.category} · {project.workMode}
                            </span>
                            {project.biddingEnabled && (
                              <span className="rounded-full bg-primary/15 text-primary border border-primary/25 px-2.5 py-0.5 font-semibold">
                                Open Bidding
                              </span>
                            )}
                            {project.isTeamProject && (
                              <span className="rounded-full bg-info/15 text-info border border-info/25 px-2.5 py-0.5 font-semibold inline-flex items-center gap-1">
                                <Users className="w-3 h-3" /> Team ({project.teamRoles?.length || project.studentsRequired})
                              </span>
                            )}
                          </div>

                          <h3 className="text-xl font-extrabold tracking-tight leading-snug text-card-foreground">
                            {project.title}
                          </h3>

                          <div className="flex items-end justify-between gap-3 rounded-2xl bg-surface/65 border border-border px-4 py-3.5">
                            <div>
                              <p className="text-[11px] font-medium text-subtle-foreground uppercase tracking-wider">
                                {project.budgetType === 'negotiable' ? 'Est. Budget' : 'Budget'}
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
                            <span className="truncate max-w-[65%]">
                              {project.requiredSkills.slice(0, 3).join(' · ')}
                            </span>
                            <span className="font-medium shrink-0">
                              {project.applicantsCount} applicants
                            </span>
                          </div>
                        </div>

                        <Button
                          size="lg"
                          className="w-full py-3.5 text-sm sm:text-[15px] font-extrabold tracking-tight rounded-2xl"
                          variant={alreadyApplied ? 'outline' : 'primary'}
                          disabled={alreadyApplied}
                          onClick={() => {
                            setApplyProject(project);
                            setProposedPrice(String(project.budget));
                            setPortfolioLink(profile.portfolioLinks.github || '');
                            setSelectedRoleName(
                              project.teamRoles?.find((r) => !r.assignedStudentId)?.roleName || ''
                            );
                          }}
                        >
                          {alreadyApplied
                            ? 'Already Applied'
                            : project.biddingEnabled
                            ? 'Submit Bid & Proposal'
                            : 'Submit Proposal'}
                        </Button>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'applications' && (
            <div className="space-y-4">
              {myApps.length === 0 ? (
                <EmptyState
                  title="No applications yet"
                  description="Explore open paid projects and send your first tailored proposal or bid."
                  actionLabel="Explore Projects"
                  onAction={() => setView('explore')}
                />
              ) : (
                myApps.map((app) => {
                  const canModify = ['submitted', 'under_review', 'shortlisted', 'negotiating'].includes(app.status);
                  return (
                    <div key={app.id} className="wp-glass-card rounded-2xl p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-foreground">{app.projectTitle}</h3>
                            <StatusText status={app.status} />
                            {app.roleName && (
                              <span className="text-[11px] font-semibold rounded-full bg-elevated px-2.5 py-0.5 text-foreground">
                                Role: {app.roleName}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {app.businessName} · Submitted {formatDate(app.createdAt)} · Est. {app.estimatedDays} days
                          </p>
                        </div>
                        {app.proposedPrice && (
                          <div className="text-right">
                            <p className="text-[11px] text-subtle-foreground">Your Bid</p>
                            <p className="font-mono text-base font-bold text-foreground">
                              {formatCurrency(app.proposedPrice)}
                            </p>
                          </div>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground">{app.proposal}</p>

                      {app.negotiationNote && (
                        <div className="rounded-xl border border-info/30 bg-info/10 px-3.5 py-2.5 text-xs text-foreground">
                          <span className="font-semibold">Business Negotiation Note:</span> {app.negotiationNote}
                        </div>
                      )}

                      {(app.bidHistory || []).length > 0 && (
                        <div className="rounded-xl border border-border bg-surface/50 p-3 space-y-1.5">
                          <p className="text-[11px] font-semibold text-subtle-foreground uppercase">Bid History</p>
                          {app.bidHistory!.map((h, i) => (
                            <p key={i} className="text-xs text-muted-foreground">
                              <span className="capitalize font-medium text-foreground">{h.actor}</span>{' '}
                              ({formatDate(h.at)}): {h.note}
                              {h.proposedPrice ? ` · ${formatCurrency(h.proposedPrice)}` : ''}
                            </p>
                          ))}
                        </div>
                      )}

                      {canModify && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingBidApp(app);
                              setEditBidPrice(String(app.proposedPrice || ''));
                              setEditBidDays(String(app.estimatedDays));
                              setEditBidProposal(app.proposal);
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit Bid
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => withdrawApplication(app.id)}
                          >
                            Withdraw
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {view === 'active' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All tasks' },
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
                      description="When a business accepts your proposal, your shared milestone workspace will appear here."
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
                                <span
                                  className={cn(
                                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                                    statusChip.cls
                                  )}
                                >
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
                                {asg.businessName}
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

          {view === 'skills' && <SkillVerificationArena />}

          {view === 'messages' && <MessagesView />}

          {view === 'earnings' && <EarningsAndInvoices mode="student" />}

          {view === 'portfolio' && (
            <div className="space-y-6">
              {/* Transparent Reputation Score */}
              <div className="wp-glass-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-card-foreground">
                      WAYPOINT Reputation Score
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Computed transparently from verified reviews, completed projects, on-time delivery, skill badges, repeat hires, and dispute history.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl font-extrabold text-card-foreground">
                      {reputation.overallScore}
                      <span className="text-sm font-normal text-subtle-foreground"> / 100</span>
                    </p>
                    <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-current text-warning" />
                      {reputation.averageRating > 0 ? `${reputation.averageRating.toFixed(1)} avg` : 'No ratings yet'}
                    </p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {reputation.factors.map((f) => (
                    <div key={f.label} className="rounded-xl border border-border bg-surface/60 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">{f.label}</span>
                        <span className={cn('font-mono font-bold', f.score < 0 ? 'text-destructive' : 'text-foreground')}>
                          {f.score >= 0 ? `+${f.score}` : f.score}
                          {f.weight > 0 ? ` / ${f.weight}` : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-subtle-foreground">{f.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contribution Heatmap */}
              <ContributionHeatmap
                logs={myActivityLogs}
                isOwner
                isPublic={visibility.heatmapPublic}
                onToggleHeatmapPublic={(next) =>
                  updateStudentProfile(user.uid, { visibility: { ...visibility, heatmapPublic: next } })
                }
                onToggleLogVisibility={toggleActivityVisibility}
              />

<<<<<<< HEAD
              {/* Clean White Cisco/Credly-Style Badge Wallet */}
              <BadgeWallet
                certificates={myCertificates}
                studentName={profile.fullName}
                onOpenArena={() => setView('skills')}
                title="Badge Wallet"
              />

=======
>>>>>>> origin/main
              {/* Dynamic Portfolio Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Portfolio Projects</h3>
                  <Button size="sm" onClick={() => setPortfolioModalOpen(true)}>
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </Button>
                </div>
                {(profile.portfolioProjects || []).length === 0 ? (
                  <EmptyState
                    title="No portfolio projects yet"
                    description="Showcase academic builds, personal apps, or completed WAYPOINT deliveries."
                    actionLabel="Add Portfolio Project"
                    onAction={() => setPortfolioModalOpen(true)}
                  />
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {(profile.portfolioProjects || []).map((item) => (
                      <div key={item.id} className="wp-glass-card rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-semibold text-card-foreground">{item.title}</h4>
                            {item.role && <p className="text-xs text-subtle-foreground">{item.role}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => removePortfolioProject(item.id)}
                            className="p-1 rounded-lg text-subtle-foreground hover:text-destructive cursor-pointer"
                            aria-label="Remove project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                        {item.skills.length > 0 && (
                          <p className="text-[11px] text-subtle-foreground">{item.skills.join(' · ')}</p>
                        )}
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-link hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Open Project
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verified Skills & Achievements */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="wp-glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Verified Skill Badges</h3>
                    <button
                      type="button"
                      onClick={() => setView('skills')}
                      className="text-xs text-link hover:underline cursor-pointer"
                    >
                      Take Assessment
                    </button>
                  </div>
                  {verifiedSkillBadges.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Pass an MCQ assessment in the Skill Arena (75%+) to earn verified badges.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {verifiedSkillBadges.map((sk) => (
                        <span key={sk} className="inline-flex items-center gap-1 rounded-full bg-success/15 text-success border border-success/30 px-3 py-1 text-xs font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" /> {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="wp-glass-card rounded-2xl p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">Achievements</h3>
                  {myAchievements.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Milestones earned from verified skills and completed projects will appear here.</p>
                  ) : (
                    <div className="space-y-2">
                      {myAchievements.map((ach) => (
                        <div key={ach.id} className="flex items-center gap-2.5 text-xs">
                          <Award className="w-4 h-4 text-primary shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">{ach.title}</p>
                            <p className="text-subtle-foreground">{ach.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Client Reviews */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Verified Client Reviews</h3>
                {myReviews.length === 0 ? (
                  <EmptyState
                    title="No reviews yet"
                    description="Complete your first project workspace to receive verified feedback from a business."
                  />
                ) : (
                  myReviews.map((r) => (
                    <div key={r.id} className="wp-glass-card rounded-2xl p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {r.reviewerName} · {r.projectTitle}
                        </span>
                        <span className="font-mono text-foreground">{r.rating.toFixed(1)} / 5.0</span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {view === 'profile' && (
            <div className="max-w-3xl mx-auto">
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

              <div className="-mt-8 rounded-[32px] wp-glass-strong p-6 sm:p-7 space-y-6">
                <div className="flex items-center gap-5">
                  <ImageWithFallback
                    src={profile.avatarUrl || user.avatarUrl}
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
                      setProfileTab('skills');
                    }}
                    className={cn(
                      'rounded-full py-3 text-sm font-bold transition-all cursor-pointer',
                      !editingProfile && profileTab === 'skills'
                        ? 'bg-secondary text-secondary-foreground wp-btn-secondary'
                        : 'bg-elevated text-foreground hover:bg-elevated-hover'
                    )}
                  >
                    Skills &amp; Links
                  </button>
                </div>

                {editingProfile ? (
                  <form
                    onSubmit={async (e) => {
                      await handleSaveProfile(e);
                      setEditingProfile(false);
                    }}
                    className="space-y-4 pt-2 border-t border-border wp-fade-up"
                  >
                    <div>
                      <Label>About / Professional bio</Label>
                      <Textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label>Skills (comma-separated)</Label>
                        <Input value={editSkills} onChange={(e) => setEditSkills(e.target.value)} />
                      </div>
                      <div>
                        <Label>City / Location</Label>
                        <Input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label>Interests (comma-separated)</Label>
                        <Input value={editInterests} onChange={(e) => setEditInterests(e.target.value)} />
                      </div>
                      <div>
                        <Label>Preferred Categories</Label>
                        <Input value={editPrefCats} onChange={(e) => setEditPrefCats(e.target.value)} placeholder="Development, Design" />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label>Expected Min Budget (₹)</Label>
                        <Input type="number" value={editBudgetMin} onChange={(e) => setEditBudgetMin(e.target.value)} />
                      </div>
                      <div>
                        <Label>Expected Max Budget (₹)</Label>
                        <Input type="number" value={editBudgetMax} onChange={(e) => setEditBudgetMax(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <Label>GitHub URL</Label>
                        <Input value={editGithub} onChange={(e) => setEditGithub(e.target.value)} />
                      </div>
                      <div>
                        <Label>LinkedIn URL</Label>
                        <Input value={editLinkedin} onChange={(e) => setEditLinkedin(e.target.value)} />
                      </div>
                      <div>
                        <Label>Website</Label>
                        <Input value={editWebsite} onChange={(e) => setEditWebsite(e.target.value)} />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditingProfile(false)}>Cancel</Button>
                      <Button type="submit" size="sm">Save Profile Changes</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="space-y-2">
                      <h4 className="text-base font-extrabold text-foreground">About</h4>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {profile.bio || 'Add a short bio to help businesses understand your strengths.'}
                      </p>
                    </div>

                    {profileTab === 'achievements' ? (
                      <div className="space-y-3">
                        <div className="rounded-2xl bg-surface/80 border border-border p-4 flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-info/16 text-info flex items-center justify-center shrink-0">
                            <Star className="w-5 h-5 fill-current" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-foreground">
                              Reputation {reputation.overallScore}/100 · {reputation.completedProjects} Completed
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {verifiedSkillBadges.length} verified badges · {profile.verified ? 'Verified Student' : 'Pending Verification'}
                            </p>
                          </div>
                        </div>
                        {myAchievements.map((ach) => (
                          <div key={ach.id} className="rounded-2xl bg-surface/80 border border-border p-3.5 flex items-center gap-3">
                            <Award className="w-5 h-5 text-primary shrink-0" />
                            <div>
                              <p className="text-sm font-semibold text-foreground">{ach.title}</p>
                              <p className="text-xs text-muted-foreground">{ach.description}</p>
                            </div>
                          </div>
                        ))}
<<<<<<< HEAD
                        <div className="pt-2">
                          <BadgeWallet
                            certificates={myCertificates}
                            studentName={profile.fullName}
                            onOpenArena={() => setView('skills')}
                            title="Badge Wallet"
                            compact
                          />
                        </div>
=======
>>>>>>> origin/main
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-bold text-foreground mb-2">Core Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {profile.skills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">No skills added yet.</span>
                            ) : (
                              profile.skills.map((sk) => (
                                <span key={sk} className="rounded-full bg-elevated border border-border px-3 py-1 text-xs font-semibold text-foreground">
                                  {sk}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs">
                          {profile.portfolioLinks.github && (
                            <a href={profile.portfolioLinks.github} target="_blank" rel="noreferrer" className="text-link hover:underline">GitHub</a>
                          )}
                          {profile.portfolioLinks.linkedin && (
                            <a href={profile.portfolioLinks.linkedin} target="_blank" rel="noreferrer" className="text-link hover:underline">LinkedIn</a>
                          )}
                          {profile.portfolioLinks.website && (
                            <a href={profile.portfolioLinks.website} target="_blank" rel="noreferrer" className="text-link hover:underline">Website</a>
                          )}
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

              <section className="wp-glass-card rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground">Account &amp; Profile Photo</h3>
                <div className="flex flex-wrap items-center gap-4">
                  <ImageWithFallback
                    src={profile.avatarUrl || user.avatarUrl}
                    alt={profile.fullName}
                    className="w-16 h-16 rounded-2xl"
                    fallbackLabel={profile.fullName}
                  />
                  <div>
                    <Label>Upload new avatar (PNG/JPG, max 5MB)</Label>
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
                <h3 className="text-sm font-semibold text-foreground">Privacy Controls</h3>
                {(
                  [
                    ['heatmapPublic', 'Show contribution heatmap publicly'],
                    ['portfolioPublic', 'Show portfolio projects publicly'],
                    ['reviewsPublic', 'Show client reviews publicly'],
                    ['earningsPrivate', 'Hide total earnings from public view'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between text-sm cursor-pointer">
                    <span className="text-muted-foreground">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(visibility[key])}
                      onChange={(e) =>
                        updateStudentProfile(user.uid, {
                          visibility: { ...visibility, [key]: e.target.checked },
                        })
                      }
                      className="accent-primary w-4 h-4"
                    />
                  </label>
                ))}
              </section>

              <section className="wp-glass-card rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Notification Preferences</h3>
                {(
                  [
                    ['emailApplications', 'Application & bid updates'],
                    ['emailMessages', 'Direct messages'],
                    ['emailMilestones', 'Milestone submissions & approvals'],
                    ['emailDeadlines', 'Deadline reminders'],
                    ['emailPayments', 'Payments & withdrawals'],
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

      {/* Apply / Bid Modal */}
      <Modal
        open={Boolean(applyProject)}
        onClose={() => setApplyProject(null)}
        title={applyProject?.biddingEnabled ? `Bid on ${applyProject?.title}` : `Apply to ${applyProject?.title}`}
        description={`Client budget: ${formatCurrency(applyProject?.budget || 0)} · Due ${applyProject ? formatDate(applyProject.deadline) : ''}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          {applyProject?.isTeamProject && (applyProject.teamRoles || []).length > 0 && (
            <div>
              <Label>Select team role slot</Label>
              <Select
                value={selectedRoleName}
                onChange={(e) => setSelectedRoleName(e.target.value)}
                required
              >
                <option value="">Choose a role...</option>
                {applyProject.teamRoles!.map((r) => (
                  <option key={r.id} value={r.roleName} disabled={Boolean(r.assignedStudentId)}>
                    {r.roleName} ({formatCurrency(r.budgetShare)})
                    {r.assignedStudentId ? ' — Filled' : ''}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>{applyProject?.biddingEnabled ? 'Proposed Bid (INR ₹)' : 'Proposed Rate (INR ₹)'}</Label>
              <Input
                type="number"
                min={50}
                value={proposedPrice}
                onChange={(e) => setProposedPrice(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Estimated Days</Label>
              <Input
                type="number"
                min={1}
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label>Portfolio / Work Sample Link</Label>
            <Input
              value={portfolioLink}
              onChange={(e) => setPortfolioLink(e.target.value)}
              placeholder="https://github.com/... or Figma / Drive link"
            />
          </div>
          <div>
            <Label>Proposal</Label>
            <Textarea
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Explain your approach, relevant experience, and timeline..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setApplyProject(null)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={submittingApp}>
              {submittingApp ? 'Submitting...' : applyProject?.biddingEnabled ? 'Submit Bid' : 'Submit Proposal'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Bid Modal */}
      <Modal
        open={Boolean(editingBidApp)}
        onClose={() => setEditingBidApp(null)}
        title="Edit Proposal / Bid"
      >
        <form onSubmit={handleSaveBidEdit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Updated Price (₹)</Label>
              <Input type="number" min={50} value={editBidPrice} onChange={(e) => setEditBidPrice(e.target.value)} />
            </div>
            <div>
              <Label>Estimated Days</Label>
              <Input type="number" min={1} value={editBidDays} onChange={(e) => setEditBidDays(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Proposal</Label>
            <Textarea value={editBidProposal} onChange={(e) => setEditBidProposal(e.target.value)} required />
          </div>
          <div>
            <Label>Revision Note (optional)</Label>
            <Input value={editBidNote} onChange={(e) => setEditBidNote(e.target.value)} placeholder="e.g. Adjusted scope or timeline" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditingBidApp(null)}>Cancel</Button>
            <Button type="submit" size="sm">Update Bid</Button>
          </div>
        </form>
      </Modal>

      {/* Add Portfolio Project Modal */}
      <Modal
        open={portfolioModalOpen}
        onClose={() => setPortfolioModalOpen(false)}
        title="Add Portfolio Project"
      >
        <form onSubmit={handleAddPortfolioItem} className="space-y-4">
          <div>
            <Label>Project Title</Label>
            <Input value={pfTitle} onChange={(e) => setPfTitle(e.target.value)} required />
          </div>
          <div>
            <Label>Your Role</Label>
            <Input value={pfRole} onChange={(e) => setPfRole(e.target.value)} placeholder="e.g. Full-stack Developer" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={pfDesc} onChange={(e) => setPfDesc(e.target.value)} required />
          </div>
          <div>
            <Label>Skills Used (comma-separated)</Label>
            <Input value={pfSkills} onChange={(e) => setPfSkills(e.target.value)} placeholder="React, Firebase, Tailwind" />
          </div>
          <div>
            <Label>Project URL (optional)</Label>
            <Input value={pfLink} onChange={(e) => setPfLink(e.target.value)} placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setPortfolioModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Add to Portfolio</Button>
          </div>
        </form>
      </Modal>

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="project"
        targetId={reportTarget?.id || ''}
        targetLabel={reportTarget?.label}
      />
    </DashboardShell>
  );
}
