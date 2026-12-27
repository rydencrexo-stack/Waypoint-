import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Flag,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  MessageSquareWarning,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Briefcase,
  ExternalLink,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWaypoint } from '../services/dataStore';
import { useTheme } from '../services/themeStore';
import type {
  AssignmentStatus,
  DisputeRecord,
  UserAccount,
  UserReport,
} from '../types/waypoint';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { DashboardShell, type NavItem } from './DashboardShell';
import { ProjectWorkspace } from './ProjectWorkspace';
import { AppearanceSettings } from './ui/ThemeSwitcher';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Modal,
  Select,
  StatCell,
  StatusText,
  Textarea,
} from './ui/Primitives';

interface AdminDashboardProps {
  user: UserAccount;
  onLogout: () => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildMonthlySeries(
  items: { createdAt?: string; timestamp?: string }[],
  amountFn?: (item: any) => number
) {
  const now = new Date();
  const buckets: { key: string; month: string; count: number; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      month: MONTH_NAMES[d.getMonth()],
      count: 0,
      total: 0,
    });
  }
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  for (const item of items) {
    const iso = item.createdAt || item.timestamp || '';
    const key = iso.slice(0, 7);
    const bucket = byKey.get(key);
    if (!bucket) continue;
    bucket.count += 1;
    if (amountFn) bucket.total += amountFn(item);
  }
  return buckets;
}

export function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const { theme } = useTheme();
  const {
    students,
    businesses,
    projects,
    applications,
    assignments,
    payments,
    withdrawals,
    disputes,
    reviews,
    reports,
    verificationRequests,
    activityLogs,
    setStudentVerification,
    setBusinessVerification,
    setAccountSuspension,
    updateProjectStatus,
    resolveDispute,
    moderatePayment,
    moderateReport,
    moderateReview,
    reviewVerificationRequest,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [inspectWorkspaceId, setInspectWorkspaceId] = useState<string | null>(null);

  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [nextAssignmentStatus, setNextAssignmentStatus] = useState<AssignmentStatus>('completed');

  const [selectedReport, setSelectedReport] = useState<UserReport | null>(null);
  const [reportAdminNote, setReportAdminNote] = useState('');
  const [reportDecision, setReportDecision] = useState<UserReport['status']>('action_taken');

  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});

  // Dynamic chart palette synced strictly to active theme
  const chartColors =
    theme === 'brown'
      ? {
          grid: 'rgba(59, 36, 24, 0.14)',
          axis: '#6b4937',
          s1: '#3b2418',
          s2: '#3b82f6',
          f1: 'rgba(59, 36, 24, 0.15)',
          f2: 'rgba(142, 197, 255, 0.38)',
          bar: '#3b2418',
          tipBg: '#f8f2e8',
          tipBorder: 'rgba(59, 36, 24, 0.25)',
          tipText: '#3b2418',
        }
      : theme === 'sage'
      ? {
          grid: 'rgba(32, 30, 26, 0.14)',
          axis: '#3e3b33',
          s1: '#e8412c',
          s2: '#3d522c',
          f1: 'rgba(232, 65, 44, 0.18)',
          f2: 'rgba(156, 175, 136, 0.45)',
          bar: '#e8412c',
          tipBg: '#f7f5ef',
          tipBorder: 'rgba(32, 30, 26, 0.25)',
          tipText: '#201e1a',
        }
      : {
          grid: '#222222',
          axis: '#71717a',
          s1: '#ffffff',
          s2: '#a1a1aa',
          f1: '#27272a',
          f2: '#18181b',
          bar: '#e4e4e7',
          tipBg: '#101010',
          tipBorder: '#292929',
          tipText: '#ffffff',
        };

  const adminLogs = useMemo(
    () =>
      activityLogs
        .filter((l) => l.type === 'admin_action')
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [activityLogs]
  );

  const pendingVerifReqs = verificationRequests.filter((r) => r.status === 'pending');
  const pendingVerifications =
    pendingVerifReqs.length +
    students.filter((s) => !s.verified).length +
    businesses.filter((b) => !b.verified).length +
    projects.filter((p) => p.status === 'pending_review').length;

  const openDisputes = disputes.filter((d) => d.status !== 'resolved');
  const openReports = reports.filter((r) => r.status === 'open' || r.status === 'reviewing');
  const txVolume = payments.reduce((sum, p) => sum + p.amount, 0);

  // Real computed 6-month analytics strictly from Firestore records
  const analyticsSeries = useMemo(() => {
    const stuSeries = buildMonthlySeries(students);
    const bizSeries = buildMonthlySeries(businesses);
    const projSeries = buildMonthlySeries(projects);
    const paySeries = buildMonthlySeries(payments, (p) => Number(p.amount) || 0);
    return stuSeries.map((b, idx) => ({
      month: b.month,
      students: b.count,
      businesses: bizSeries[idx].count,
      projects: projSeries[idx].count,
      volume: paySeries[idx].total,
    }));
  }, [students, businesses, projects, payments]);

  // Real computed fraud / risk signals from live Firestore data
  const fraudFlags = useMemo(() => {
    const flags: { id: string; severity: 'high' | 'medium'; title: string; detail: string }[] = [];

    // 1. Unverified businesses posting high-value projects (> ₹50,000)
    projects
      .filter((p) => !p.businessVerified && p.budget >= 50000 && p.status === 'open')
      .forEach((p) => {
        flags.push({
          id: `highval_${p.id}`,
          severity: 'medium',
          title: 'High-value unverified project',
          detail: `"${p.title}" (${formatCurrency(p.budget)}) posted by unverified business ${p.businessName}.`,
        });
      });

    // 2. Duplicate rapid applications (same student applied to > 3 projects on the same day)
    const dailyApps = new Map<string, number>();
    applications.forEach((a) => {
      const key = `${a.studentId}__${(a.createdAt || '').slice(0, 10)}`;
      dailyApps.set(key, (dailyApps.get(key) || 0) + 1);
    });
    dailyApps.forEach((count, key) => {
      if (count >= 5) {
        const [studentId, date] = key.split('__');
        const stu = students.find((s) => s.userId === studentId);
        flags.push({
          id: `rapidapp_${key}`,
          severity: 'medium',
          title: 'High daily application burst',
          detail: `${stu?.fullName || studentId} submitted ${count} applications on ${date}.`,
        });
      }
    });

    // 3. Accounts involved in 2+ disputes
    const disputeCountByUser = new Map<string, number>();
    disputes.forEach((d) => {
      disputeCountByUser.set(d.studentId, (disputeCountByUser.get(d.studentId) || 0) + 1);
      disputeCountByUser.set(d.businessId, (disputeCountByUser.get(d.businessId) || 0) + 1);
    });
    disputeCountByUser.forEach((count, uid) => {
      if (count >= 2) {
        const name =
          students.find((s) => s.userId === uid)?.fullName ||
          businesses.find((b) => b.userId === uid)?.businessName ||
          uid;
        flags.push({
          id: `dispute_repeat_${uid}`,
          severity: 'high',
          title: 'Repeated dispute involvement',
          detail: `Account "${name}" appears in ${count} dispute records.`,
        });
      }
    });

    // 4. Multiple open reports targeting the same entity
    const reportCountByTarget = new Map<string, number>();
    reports
      .filter((r) => r.status !== 'dismissed')
      .forEach((r) => {
        const k = `${r.targetType}:${r.targetId}`;
        reportCountByTarget.set(k, (reportCountByTarget.get(k) || 0) + 1);
      });
    reportCountByTarget.forEach((count, k) => {
      if (count >= 2) {
        flags.push({
          id: `report_cluster_${k}`,
          severity: 'high',
          title: 'Repeated safety reports',
          detail: `${k} has received ${count} active safety reports.`,
        });
      }
    });

    return flags;
  }, [projects, applications, disputes, reports, students, businesses]);

  const navItems: NavItem[] = [
<<<<<<< HEAD
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Core' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Core' },
    { id: 'students', label: 'Students', icon: GraduationCap, group: 'Directory' },
    { id: 'businesses', label: 'Businesses', icon: Building2, group: 'Directory' },
    { id: 'verification', label: 'Verification', icon: ShieldCheck, badge: pendingVerifications, group: 'Directory' },
    { id: 'projects', label: 'Projects', icon: FolderOpen, group: 'Operations' },
    { id: 'applications', label: 'Applications', icon: FileText, group: 'Operations' },
    { id: 'workspaces', label: 'Workspaces', icon: Briefcase, group: 'Operations' },
    { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Operations' },
    { id: 'disputes', label: 'Disputes', icon: AlertTriangle, badge: openDisputes.length, group: 'Moderation' },
    { id: 'safety', label: 'Safety & Flags', icon: Flag, badge: openReports.length + fraudFlags.length, group: 'Moderation' },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareWarning, group: 'Moderation' },
    { id: 'logs', label: 'Audit Log', icon: ScrollText, group: 'System' },
    { id: 'settings', label: 'Settings', icon: Settings, group: 'System' },
=======
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'businesses', label: 'Businesses', icon: Building2 },
    { id: 'verification', label: 'Verification', icon: ShieldCheck, badge: pendingVerifications },
    { id: 'projects', label: 'Projects', icon: FolderOpen },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'workspaces', label: 'Workspaces', icon: Briefcase },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'disputes', label: 'Disputes', icon: AlertTriangle, badge: openDisputes.length },
    { id: 'safety', label: 'Safety & Flags', icon: Flag, badge: openReports.length + fraudFlags.length },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareWarning },
    { id: 'logs', label: 'Audit Log', icon: ScrollText },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
>>>>>>> origin/main
  ];

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute || !resolutionText.trim()) return;
    await resolveDispute(selectedDispute.id, 'resolved', resolutionText.trim(), nextAssignmentStatus);
    setSelectedDispute(null);
    setResolutionText('');
  };

  const handleModerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    await moderateReport(selectedReport.id, reportDecision, reportAdminNote.trim() || undefined);
    setSelectedReport(null);
    setReportAdminNote('');
  };

  const q = search.trim().toLowerCase();

  return (
    <DashboardShell
      user={user}
      roleLabel="Administrator"
      navItems={navItems}
      activeView={inspectWorkspaceId ? 'workspaces' : view}
      onSelectView={(v) => {
        setInspectWorkspaceId(null);
        setView(v);
        setSearch('');
        setStatusFilter('all');
      }}
      title={
        inspectWorkspaceId
          ? 'Admin · Workspace Inspection'
          : `Admin · ${navItems.find((i) => i.id === view)?.label || 'Overview'}`
      }
      onLogout={onLogout}
    >
      {inspectWorkspaceId ? (
        <ProjectWorkspace
          assignmentId={inspectWorkspaceId}
          onBack={() => setInspectWorkspaceId(null)}
        />
      ) : (
        <>
          {view === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <StatCell label="Total Students" value={students.length} helper={`${students.filter((s) => s.verified).length} verified`} />
                <StatCell label="Total Businesses" value={businesses.length} helper={`${businesses.filter((b) => b.verified).length} verified`} />
                <StatCell label="Projects Listed" value={projects.length} helper={`${assignments.filter((a) => a.status === 'active').length} active workspaces`} />
                <StatCell label="Recorded Ledger Sum" value={formatCurrency(txVolume)} helper={`${payments.length} transaction rows`} />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <StatCell label="Pending Verifications" value={pendingVerifications} />
                <StatCell label="Open Disputes" value={openDisputes.length} />
                <StatCell label="Safety Reports" value={openReports.length} helper={`${fraudFlags.length} risk signals`} />
                <StatCell label="Completed Projects" value={projects.filter((p) => p.status === 'completed').length} />
              </div>

              <div className="grid lg:grid-cols-2 gap-4">
                <div className="wp-glass-card rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-foreground">New Registrations (Last 6 Months)</h3>
                  <div className="h-[240px] mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsSeries}>
                        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: chartColors.tipBg,
                            border: `1px solid ${chartColors.tipBorder}`,
                            borderRadius: '10px',
                            color: chartColors.tipText,
                            fontSize: '12px',
                          }}
                        />
                        <Area type="monotone" dataKey="students" name="Students" stroke={chartColors.s1} fill={chartColors.f1} strokeWidth={2} />
                        <Area type="monotone" dataKey="businesses" name="Businesses" stroke={chartColors.s2} fill={chartColors.f2} strokeWidth={1.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="wp-glass-card rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-foreground">Recent Moderation Log</h3>
                  {adminLogs.length === 0 ? (
                    <p className="mt-4 text-xs text-muted-foreground">
                      No moderation actions recorded yet. Actions taken by administrators will appear here.
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-border">
                      {adminLogs.slice(0, 6).map((log) => (
                        <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                          <div>
                            <p className="text-foreground font-medium">{log.label}</p>
                            <p className="text-subtle-foreground mt-0.5">{log.actorName}</p>
                          </div>
                          <span className="text-subtle-foreground shrink-0">
                            {formatRelativeTime(log.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'students' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students by name or college..." className="max-w-sm" />
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="verified">Verified</option>
                  <option value="unverified">Unverified</option>
                </Select>
              </div>
              {students.length === 0 ? (
                <EmptyState title="No students registered" description="Student accounts will populate here from Firestore once onboarded." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Student</th>
                        <th className="py-3 px-5 font-medium">College</th>
                        <th className="py-3 px-5 font-medium">Verification</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {students
                        .filter((s) => {
                          if (q && !s.fullName.toLowerCase().includes(q) && !s.college.toLowerCase().includes(q)) return false;
                          if (statusFilter === 'active' && s.status !== 'active') return false;
                          if (statusFilter === 'suspended' && s.status !== 'suspended') return false;
                          if (statusFilter === 'verified' && !s.verified) return false;
                          if (statusFilter === 'unverified' && s.verified) return false;
                          return true;
                        })
                        .map((stu) => (
                          <tr key={stu.userId} className="hover:bg-surface-secondary">
                            <td className="py-3.5 px-5 font-medium text-foreground">{stu.fullName}</td>
                            <td className="py-3.5 px-5 text-muted-foreground">{stu.college}</td>
                            <td className="py-3.5 px-5"><StatusText status={stu.verified ? 'verified' : 'pending'} /></td>
                            <td className="py-3.5 px-5"><StatusText status={stu.status} /></td>
                            <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                              <Button size="sm" variant="outline" onClick={() => setStudentVerification(stu.userId, !stu.verified)}>
                                {stu.verified ? 'Unverify' : 'Verify'}
                              </Button>
                              <Button
                                size="sm"
                                variant={stu.status === 'suspended' ? 'secondary' : 'danger'}
                                onClick={() => setAccountSuspension('student', stu.userId, stu.status !== 'suspended')}
                              >
                                {stu.status === 'suspended' ? 'Restore' : 'Suspend'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'businesses' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search businesses or industries..." className="max-w-sm" />
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="verified">Verified</option>
                  <option value="unverified">Unverified</option>
                </Select>
              </div>
              {businesses.length === 0 ? (
                <EmptyState title="No businesses registered" description="Business accounts will populate here from Firestore once onboarded." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Business</th>
                        <th className="py-3 px-5 font-medium">Industry</th>
                        <th className="py-3 px-5 font-medium">Verification</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {businesses
                        .filter((b) => {
                          if (q && !b.businessName.toLowerCase().includes(q) && !b.industry.toLowerCase().includes(q)) return false;
                          if (statusFilter === 'active' && b.status !== 'active') return false;
                          if (statusFilter === 'suspended' && b.status !== 'suspended') return false;
                          if (statusFilter === 'verified' && !b.verified) return false;
                          if (statusFilter === 'unverified' && b.verified) return false;
                          return true;
                        })
                        .map((biz) => (
                          <tr key={biz.userId} className="hover:bg-surface-secondary">
                            <td className="py-3.5 px-5">
                              <p className="font-medium text-foreground">{biz.businessName}</p>
                              <p className="text-xs text-subtle-foreground">{biz.contactPerson}</p>
                            </td>
                            <td className="py-3.5 px-5 text-muted-foreground">{biz.industry}</td>
                            <td className="py-3.5 px-5"><StatusText status={biz.verified ? 'verified' : 'pending'} /></td>
                            <td className="py-3.5 px-5"><StatusText status={biz.status} /></td>
                            <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                              <Button size="sm" variant="outline" onClick={() => setBusinessVerification(biz.userId, !biz.verified)}>
                                {biz.verified ? 'Revoke' : 'Approve'}
                              </Button>
                              <Button
                                size="sm"
                                variant={biz.status === 'suspended' ? 'secondary' : 'danger'}
                                onClick={() => setAccountSuspension('business', biz.userId, biz.status !== 'suspended')}
                              >
                                {biz.status === 'suspended' ? 'Restore' : 'Suspend'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'verification' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Submitted Document Requests</h3>
                {pendingVerifReqs.length === 0 ? (
                  <p className="text-xs text-muted-foreground wp-glass-card rounded-2xl p-4">
                    No pending document verification requests submitted right now.
                  </p>
                ) : (
                  pendingVerifReqs.map((req) => (
                    <div key={req.id} className="wp-glass-card rounded-2xl p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-subtle-foreground capitalize">{req.role} · {req.documentType || 'Document'}</p>
                          <h4 className="text-sm font-semibold text-card-foreground mt-0.5">{req.userName}</h4>
                          {req.note && <p className="text-xs text-muted-foreground mt-1">{req.note}</p>}
                          <p className="text-[11px] text-subtle-foreground mt-1">Submitted {formatDate(req.createdAt)}</p>
                        </div>
                        {req.documentUrl && (
                          <a
                            href={req.documentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-link hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            {req.documentName || 'View Document'}
                          </a>
                        )}
                      </div>
                      <Input
                        value={verifyNotes[req.id] || ''}
                        onChange={(e) => setVerifyNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        placeholder="Optional moderator note..."
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => reviewVerificationRequest(req.id, 'approved', verifyNotes[req.id])}
                        >
                          Approve &amp; Verify
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => reviewVerificationRequest(req.id, 'rejected', verifyNotes[req.id])}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Unverified Profiles &amp; Pending Projects</h3>
                {pendingVerifications === 0 ? (
                  <EmptyState title="All clear" description="There are no pending student, business, or project verifications." />
                ) : (
                  <>
                    {students.filter((s) => !s.verified).map((stu) => (
                      <div key={stu.userId} className="wp-glass-card text-card-foreground rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-subtle-foreground">Student Profile</p>
                          <p className="text-sm font-semibold text-card-foreground mt-0.5">{stu.fullName}</p>
                          <p className="text-xs text-muted-foreground">{stu.college} · {stu.educationLevel}</p>
                        </div>
                        <Button size="sm" onClick={() => setStudentVerification(stu.userId, true)}>Verify Student</Button>
                      </div>
                    ))}
                    {businesses.filter((b) => !b.verified).map((biz) => (
                      <div key={biz.userId} className="wp-glass-card text-card-foreground rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-subtle-foreground">Business Profile</p>
                          <p className="text-sm font-semibold text-card-foreground mt-0.5">{biz.businessName}</p>
                          <p className="text-xs text-muted-foreground">{biz.website} · {biz.location}</p>
                        </div>
                        <Button size="sm" onClick={() => setBusinessVerification(biz.userId, true)}>Approve Business</Button>
                      </div>
                    ))}
                    {projects.filter((p) => p.status === 'pending_review').map((p) => (
                      <div key={p.id} className="wp-glass-card text-card-foreground rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-subtle-foreground">Project Moderation</p>
                          <p className="text-sm font-semibold text-card-foreground mt-0.5">{p.title}</p>
                          <p className="text-xs text-muted-foreground">{p.businessName} · {formatCurrency(p.budget)}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => updateProjectStatus(p.id, 'open')}>Approve</Button>
                          <Button size="sm" variant="danger" onClick={() => updateProjectStatus(p.id, 'rejected')}>Reject</Button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {view === 'projects' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search project title or business..." className="max-w-sm" />
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
                  <option value="all">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="closed">Closed</option>
                  <option value="rejected">Rejected</option>
                </Select>
              </div>
              {projects.length === 0 ? (
                <EmptyState title="No projects posted" description="Projects created by businesses will appear here for moderation." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Project</th>
                        <th className="py-3 px-5 font-medium">Business</th>
                        <th className="py-3 px-5 font-medium">Budget</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {projects
                        .filter((p) => {
                          if (q && !p.title.toLowerCase().includes(q) && !p.businessName.toLowerCase().includes(q)) return false;
                          if (statusFilter !== 'all' && p.status !== statusFilter) return false;
                          return true;
                        })
                        .map((p) => (
                          <tr key={p.id} className="hover:bg-surface-secondary">
                            <td className="py-3.5 px-5 font-medium text-foreground">{p.title}</td>
                            <td className="py-3.5 px-5 text-muted-foreground">{p.businessName}</td>
                            <td className="py-3.5 px-5 font-mono text-foreground">{formatCurrency(p.budget)}</td>
                            <td className="py-3.5 px-5"><StatusText status={p.status} /></td>
                            <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                              {p.status !== 'open' && (
                                <Button size="sm" variant="outline" onClick={() => updateProjectStatus(p.id, 'open')}>Approve</Button>
                              )}
                              {p.status !== 'rejected' && (
                                <Button size="sm" variant="danger" onClick={() => updateProjectStatus(p.id, 'rejected')}>Remove</Button>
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

          {view === 'applications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, project, or business..." className="max-w-sm" />
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="negotiating">Negotiating</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                  <option value="withdrawn">Withdrawn</option>
                </Select>
              </div>
              {applications.length === 0 ? (
                <EmptyState title="No applications logged" description="Student proposals and bids will appear here once submitted." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Student</th>
                        <th className="py-3 px-5 font-medium">Project</th>
                        <th className="py-3 px-5 font-medium">Bid</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {applications
                        .filter((a) => {
                          if (
                            q &&
                            !a.studentName.toLowerCase().includes(q) &&
                            !a.projectTitle.toLowerCase().includes(q) &&
                            !a.businessName.toLowerCase().includes(q)
                          ) return false;
                          if (statusFilter !== 'all' && a.status !== statusFilter) return false;
                          return true;
                        })
                        .map((a) => (
                          <tr key={a.id}>
                            <td className="py-3.5 px-5 text-foreground font-medium">{a.studentName}</td>
                            <td className="py-3.5 px-5 text-muted-foreground">
                              {a.projectTitle}
                              <span className="block text-xs text-subtle-foreground">{a.businessName}</span>
                            </td>
                            <td className="py-3.5 px-5 font-mono text-xs text-foreground">
                              {a.proposedPrice ? formatCurrency(a.proposedPrice) : '—'}
                            </td>
                            <td className="py-3.5 px-5"><StatusText status={a.status} /></td>
                            <td className="py-3.5 px-5 font-mono text-xs text-subtle-foreground">{formatDate(a.createdAt)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'workspaces' && (
            <div className="space-y-4">
              {assignments.length === 0 ? (
                <EmptyState title="No active workspaces" description="Hired project engagements will appear here for inspection." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Project</th>
                        <th className="py-3 px-5 font-medium">Parties</th>
                        <th className="py-3 px-5 font-medium">Budget</th>
                        <th className="py-3 px-5 font-medium">Progress</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {assignments.map((asg) => (
                        <tr key={asg.id} className="hover:bg-surface-secondary">
                          <td className="py-3.5 px-5 font-medium text-foreground">{asg.projectTitle}</td>
                          <td className="py-3.5 px-5 text-xs text-muted-foreground">
                            {asg.businessName} → {asg.studentName}
                          </td>
                          <td className="py-3.5 px-5 font-mono text-xs text-foreground">{formatCurrency(asg.agreedBudget)}</td>
                          <td className="py-3.5 px-5 font-mono text-xs text-foreground">{asg.progress}%</td>
                          <td className="py-3.5 px-5"><StatusText status={asg.status} /></td>
                          <td className="py-3.5 px-5 text-right">
                            <Button size="sm" variant="outline" onClick={() => setInspectWorkspaceId(asg.id)}>
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'payments' && (
            <div className="space-y-4">
              <div className="text-xs text-muted-foreground wp-glass rounded-2xl px-4 py-2.5">
                Live Razorpay/Stripe gateway settlement is not active until server keys are configured. Records below reflect Firestore transaction &amp; withdrawal rows.
              </div>
              {payments.length === 0 ? (
                <EmptyState title="No payment records" description="Transaction ledger entries are created when milestones are initialized and approved." />
              ) : (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-border text-xs text-subtle-foreground">
                      <tr>
                        <th className="py-3 px-5 font-medium">Ref</th>
                        <th className="py-3 px-5 font-medium">Parties</th>
                        <th className="py-3 px-5 font-medium">Amount</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3.5 px-5 font-mono text-xs text-subtle-foreground">{p.reference}</td>
                          <td className="py-3.5 px-5">
                            <p className="text-foreground text-xs font-medium">{p.businessName} → {p.studentName}</p>
                            <p className="text-subtle-foreground text-xs">{p.milestoneTitle}</p>
                          </td>
                          <td className="py-3.5 px-5 font-mono text-foreground">{formatCurrency(p.amount)}</td>
                          <td className="py-3.5 px-5"><StatusText status={p.status} /></td>
                          <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                            {p.status !== 'completed' && (
                              <Button size="sm" variant="outline" onClick={() => moderatePayment(p.id, 'completed')}>Mark Settled</Button>
                            )}
                            {p.status !== 'refunded' && (
                              <Button size="sm" variant="danger" onClick={() => moderatePayment(p.id, 'refunded')}>Refund</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {withdrawals.length > 0 && (
                <div className="wp-glass-card rounded-2xl overflow-x-auto">
                  <div className="px-5 py-3 border-b border-border text-xs font-semibold text-foreground">
                    Student Withdrawal Requests ({withdrawals.length})
                  </div>
                  <table className="w-full text-sm text-left">
                    <tbody className="divide-y divide-border">
                      {withdrawals.map((w) => (
                        <tr key={w.id}>
                          <td className="py-3 px-5 font-medium text-foreground">{w.studentName}</td>
                          <td className="py-3 px-5 text-xs text-muted-foreground">{w.method} · {w.payoutDetail}</td>
                          <td className="py-3 px-5 font-mono text-foreground">{formatCurrency(w.amount)}</td>
                          <td className="py-3 px-5"><StatusText status={w.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'disputes' && (
            <div className="space-y-4">
              {disputes.length === 0 ? (
                <EmptyState title="No disputes filed" description="Active disputes escalate here for admin mediation." />
              ) : (
                disputes.map((d) => (
                  <div key={d.id} className="wp-glass-card text-card-foreground rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs text-subtle-foreground">{d.id.toUpperCase()} · {d.category}</p>
                        <h3 className="text-base font-semibold text-card-foreground mt-0.5">{d.projectTitle}</h3>
                      </div>
                      <StatusText status={d.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Reporter: {d.reporterName} · Student: {d.studentName} · Business: {d.businessName}
                    </p>
                    <p className="text-sm text-card-foreground">{d.description}</p>
                    {d.evidence && (
                      <p className="text-xs text-muted-foreground bg-surface/70 border border-border rounded-xl p-3">
                        Evidence: {d.evidence}
                      </p>
                    )}
                    {d.resolution && <p className="text-xs text-success">Resolution: {d.resolution}</p>}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button size="sm" variant="outline" onClick={() => setInspectWorkspaceId(d.assignmentId)}>
                        <Eye className="w-3.5 h-3.5" />
                        Inspect Workspace
                      </Button>
                      {d.status !== 'resolved' && (
                        <>
                          <Button size="sm" onClick={() => { setSelectedDispute(d); setResolutionText(d.resolution || ''); setNextAssignmentStatus('completed'); }}>
                            Resolve Dispute
                          </Button>
                          {d.status === 'open' && (
                            <Button size="sm" variant="outline" onClick={() => resolveDispute(d.id, 'reviewing')}>
                              Mark Reviewing
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {view === 'safety' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-warning" />
                  <h3 className="text-sm font-semibold text-foreground">Computed Risk &amp; Fraud Signals ({fraudFlags.length})</h3>
                </div>
                {fraudFlags.length === 0 ? (
                  <p className="text-xs text-muted-foreground wp-glass-card rounded-2xl p-4">
                    No automated risk patterns detected from current Firestore records.
                  </p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {fraudFlags.map((flag) => (
                      <div key={flag.id} className="wp-glass-card rounded-2xl p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-card-foreground">{flag.title}</span>
                          <span className={flag.severity === 'high' ? 'text-[11px] font-bold text-destructive uppercase' : 'text-[11px] font-bold text-warning uppercase'}>
                            {flag.severity}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{flag.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">User Safety Reports ({reports.length})</h3>
                {reports.length === 0 ? (
                  <EmptyState title="No safety reports" description="Reports filed against users, projects, messages, or reviews appear here." />
                ) : (
                  reports.map((r) => (
                    <div key={r.id} className="wp-glass-card rounded-2xl p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-subtle-foreground capitalize">
                            {r.targetType} · Reported by {r.reporterName} · {formatDate(r.createdAt)}
                          </p>
                          <p className="text-sm font-semibold text-card-foreground mt-0.5">
                            {r.reason} — {r.targetLabel || r.targetId}
                          </p>
                        </div>
                        <StatusText status={r.status} />
                      </div>
                      {r.details && <p className="text-xs text-muted-foreground">{r.details}</p>}
                      {r.adminNote && <p className="text-xs text-success">Admin note: {r.adminNote}</p>}
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedReport(r);
                            setReportDecision(r.status === 'open' ? 'reviewing' : r.status);
                            setReportAdminNote(r.adminNote || '');
                          }}
                        >
                          Moderate Report
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {view === 'reviews' && (
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <EmptyState title="No reviews posted yet" description="Two-way verified reviews from completed workspaces will appear here." />
              ) : (
                <div className="wp-glass-card rounded-2xl divide-y divide-border overflow-hidden">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-foreground">{rev.reviewerName}</span>
                          <span className="text-subtle-foreground">→ {rev.revieweeName}</span>
                          <span className="font-mono font-semibold text-foreground">{rev.rating.toFixed(1)} / 5.0</span>
                          {rev.hidden && <span className="text-destructive font-semibold">Hidden</span>}
                        </div>
                        <p className="text-xs text-subtle-foreground">{rev.projectTitle} · {formatDate(rev.createdAt)}</p>
                        <p className="text-sm text-muted-foreground">{rev.comment}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={rev.hidden ? 'outline' : 'danger'}
                        onClick={() => moderateReview(rev.id, !rev.hidden)}
                      >
                        {rev.hidden ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Restore
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide
                          </>
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'logs' && (
            <div className="wp-glass-card rounded-2xl divide-y divide-border overflow-hidden">
              {adminLogs.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No administrative audit logs recorded yet.
                </div>
              ) : (
                adminLogs.map((l) => (
                  <div key={l.id} className="px-5 py-4 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="text-foreground font-medium">{l.label}</p>
                      <p className="text-xs text-subtle-foreground mt-0.5">by {l.actorName}</p>
                    </div>
                    <span className="font-mono text-xs text-subtle-foreground">{formatDate(l.timestamp)}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {view === 'analytics' && (
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="wp-glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground">Monthly Recorded Ledger Volume (₹)</h3>
                <div className="h-[270px] mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsSeries}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tipBg,
                          border: `1px solid ${chartColors.tipBorder}`,
                          borderRadius: '12px',
                          color: chartColors.tipText,
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="volume" name="Volume (₹)" fill={chartColors.bar} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="wp-glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground">Projects Posted per Month</h3>
                <div className="h-[270px] mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsSeries}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tipBg,
                          border: `1px solid ${chartColors.tipBorder}`,
                          borderRadius: '10px',
                          color: chartColors.tipText,
                          fontSize: '12px',
                        }}
                      />
                      <Area type="monotone" dataKey="projects" name="Projects" stroke={chartColors.s1} fill={chartColors.f1} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {view === 'settings' && (
            <div className="max-w-4xl space-y-5">
              <section className="wp-glass-card rounded-2xl p-5">
                <AppearanceSettings />
              </section>
              <section className="wp-glass-card rounded-2xl p-5 space-y-2 text-xs text-muted-foreground">
                <h3 className="text-sm font-semibold text-foreground">Administrator Account</h3>
                <p>Signed in as <span className="text-foreground font-medium">{user.email}</span></p>
                <p>All administrative mutations write directly to Firestore under role-gated security rules.</p>
              </section>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(selectedDispute)}
        onClose={() => setSelectedDispute(null)}
        title={`Resolve ${selectedDispute?.id.toUpperCase() || ''}`}
      >
        <form onSubmit={handleResolveDispute} className="space-y-4">
          <div>
            <Label>Resulting assignment status</Label>
            <Select
              value={nextAssignmentStatus}
              onChange={(e) => setNextAssignmentStatus(e.target.value as AssignmentStatus)}
            >
              <option value="completed">Completed</option>
              <option value="active">Resume Active</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
          <div>
            <Label>Resolution decision</Label>
            <Textarea
              value={resolutionText}
              onChange={(e) => setResolutionText(e.target.value)}
              placeholder="Document final decision and any escrow adjustment..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelectedDispute(null)}>Cancel</Button>
            <Button type="submit" size="sm">Mark Resolved</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Moderate Safety Report"
      >
        <form onSubmit={handleModerateReport} className="space-y-4">
          <div>
            <Label>Report status</Label>
            <Select
              value={reportDecision}
              onChange={(e) => setReportDecision(e.target.value as UserReport['status'])}
            >
              <option value="reviewing">Under Review</option>
              <option value="action_taken">Action Taken</option>
              <option value="dismissed">Dismissed</option>
            </Select>
          </div>
          <div>
            <Label>Administrator note</Label>
            <Textarea
              value={reportAdminNote}
              onChange={(e) => setReportAdminNote(e.target.value)}
              placeholder="Document moderation decision..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelectedReport(null)}>Cancel</Button>
            <Button type="submit" size="sm">Save Moderation</Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
