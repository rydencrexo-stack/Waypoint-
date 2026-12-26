import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CreditCard,
  FileText,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  RefreshCcw,
  ScrollText,
  Settings,
  ShieldCheck,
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
import { ANALYTICS_SERIES } from '../data/seedData';
import { useWaypoint } from '../services/dataStore';
import { useTheme } from '../services/themeStore';
import type { DisputeRecord, UserAccount } from '../types/waypoint';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { DashboardShell, type NavItem } from './DashboardShell';
import { AppearanceSettings } from './ui/ThemeSwitcher';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Modal,
  StatCell,
  StatusText,
  Textarea,
} from './ui/Primitives';

interface AdminDashboardProps {
  user: UserAccount;
  onLogout: () => void;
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
    disputes,
    adminLogs,
    setStudentVerification,
    setBusinessVerification,
    setAccountSuspension,
    updateProjectStatus,
    resolveDispute,
    moderatePayment,
    resetDemoData,
  } = useWaypoint();

  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null);
  const [resolutionText, setResolutionText] = useState('');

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

  const pendingVerifications =
    students.filter((s) => !s.verified).length +
    businesses.filter((b) => !b.verified).length +
    projects.filter((p) => p.status === 'pending_review').length;

  const openDisputes = disputes.filter((d) => d.status !== 'resolved');
  const txVolume = payments.reduce((sum, p) => sum + p.amount, 0);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'businesses', label: 'Businesses', icon: Building2 },
    { id: 'verification', label: 'Verification', icon: ShieldCheck, badge: pendingVerifications },
    { id: 'projects', label: 'Projects', icon: FolderOpen },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'disputes', label: 'Disputes', icon: AlertTriangle, badge: openDisputes.length },
    { id: 'reports', label: 'Reports', icon: ScrollText },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleResolveDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute || !resolutionText.trim()) return;
    resolveDispute(selectedDispute.id, 'resolved', resolutionText);
    setSelectedDispute(null);
    setResolutionText('');
  };

  return (
    <DashboardShell
      user={user}
      roleLabel="Administrator"
      navItems={navItems}
      activeView={view}
      onSelectView={(v) => {
        setView(v);
        setSearch('');
      }}
      title={`Admin · ${navItems.find((i) => i.id === view)?.label || 'Overview'}`}
      onLogout={onLogout}
    >
      {view === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCell label="Total Students" value={students.length} helper={`${students.filter((s) => s.verified).length} verified`} />
            <StatCell label="Total Businesses" value={businesses.length} helper={`${businesses.filter((b) => b.verified).length} verified`} />
            <StatCell label="Projects Listed" value={projects.length} helper={`${assignments.filter((a) => a.status === 'active').length} active workspaces`} />
            <StatCell label="Transaction Volume" value={formatCurrency(txVolume)} helper="Demo ledger sum" />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCell label="Pending Verifications" value={pendingVerifications} />
            <StatCell label="Open Disputes" value={openDisputes.length} />
            <StatCell label="Applications Logged" value={applications.length} />
            <StatCell label="Completed Projects" value={projects.filter((p) => p.status === 'completed').length} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="wp-glass-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-foreground">Platform Growth (6 Months)</h3>
              <div className="h-[240px] mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={ANALYTICS_SERIES}>
                    <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: chartColors.tipBg,
                        border: `1px solid ${chartColors.tipBorder}`,
                        borderRadius: '6px',
                        color: chartColors.tipText,
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="students" stroke={chartColors.s1} fill={chartColors.f1} strokeWidth={2} />
                    <Area type="monotone" dataKey="businesses" stroke={chartColors.s2} fill={chartColors.f2} strokeWidth={1.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="wp-glass-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-foreground">Recent Moderation Log</h3>
              <div className="mt-4 divide-y divide-border">
                {adminLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <p className="text-foreground font-medium">{log.action}</p>
                      <p className="text-subtle-foreground mt-0.5">{log.target}</p>
                    </div>
                    <span className="text-subtle-foreground shrink-0">
                      {formatRelativeTime(log.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'students' && (
        <div className="space-y-4">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students by name or college..." className="max-w-sm" />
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
                  .filter(
                    (s) =>
                      !search.trim() ||
                      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
                      s.college.toLowerCase().includes(search.toLowerCase())
                  )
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
        </div>
      )}

      {view === 'businesses' && (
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
              {businesses.map((biz) => (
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

      {view === 'verification' && (
        <div className="space-y-4">
          {pendingVerifications === 0 ? (
            <EmptyState title="All clear" description="There are no pending student, business, or project verifications." />
          ) : (
            <>
              {students.filter((s) => !s.verified).map((stu) => (
                <div key={stu.userId} className="wp-glass-card text-card-foreground rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-subtle-foreground">Student Verification</p>
                    <p className="text-sm font-semibold text-card-foreground mt-0.5">{stu.fullName}</p>
                    <p className="text-xs text-muted-foreground">{stu.college} · {stu.educationLevel}</p>
                  </div>
                  <Button size="sm" onClick={() => setStudentVerification(stu.userId, true)}>Verify Student</Button>
                </div>
              ))}
              {businesses.filter((b) => !b.verified).map((biz) => (
                <div key={biz.userId} className="wp-glass-card text-card-foreground rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-subtle-foreground">Business Verification</p>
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
      )}

      {view === 'projects' && (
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
              {projects.map((p) => (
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

      {view === 'applications' && (
        <div className="wp-glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-subtle-foreground">
              <tr>
                <th className="py-3 px-5 font-medium">Student</th>
                <th className="py-3 px-5 font-medium">Project</th>
                <th className="py-3 px-5 font-medium">Business</th>
                <th className="py-3 px-5 font-medium">Status</th>
                <th className="py-3 px-5 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {applications.map((a) => (
                <tr key={a.id}>
                  <td className="py-3.5 px-5 text-foreground font-medium">{a.studentName}</td>
                  <td className="py-3.5 px-5 text-muted-foreground">{a.projectTitle}</td>
                  <td className="py-3.5 px-5 text-muted-foreground">{a.businessName}</td>
                  <td className="py-3.5 px-5"><StatusText status={a.status} /></td>
                  <td className="py-3.5 px-5 font-mono text-xs text-subtle-foreground">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === 'payments' && (
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground wp-glass rounded-2xl px-4 py-2.5">
            Monitoring simulated demo ledger transactions. Live payment gateway webhooks are not attached.
          </div>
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
                        <Button size="sm" variant="outline" onClick={() => moderatePayment(p.id, 'completed')}>Release</Button>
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
                {d.status !== 'resolved' && (
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" onClick={() => { setSelectedDispute(d); setResolutionText(d.resolution || ''); }}>
                      Resolve Dispute
                    </Button>
                    {d.status === 'open' && (
                      <Button size="sm" variant="outline" onClick={() => resolveDispute(d.id, 'reviewing')}>
                        Mark Reviewing
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {view === 'reports' && (
        <div className="wp-glass-card rounded-2xl divide-y divide-border overflow-hidden">
          {adminLogs.map((l) => (
            <div key={l.id} className="px-5 py-4 flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="text-foreground font-medium">{l.action}</p>
                <p className="text-xs text-subtle-foreground mt-0.5">{l.target} · by {l.adminName}</p>
              </div>
              <span className="font-mono text-xs text-subtle-foreground">{formatDate(l.timestamp)}</span>
            </div>
          ))}
        </div>
      )}

      {view === 'analytics' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Monthly Transaction Volume (₹)</h3>
            <div className="h-[270px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ANALYTICS_SERIES}>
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
                  <Bar dataKey="volume" fill={chartColors.bar} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Projects Posted per Month</h3>
            <div className="h-[280px] mt-5">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ANALYTICS_SERIES}>
                  <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tipBg,
                      border: `1px solid ${chartColors.tipBorder}`,
                      borderRadius: '6px',
                      color: chartColors.tipText,
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="projects" stroke={chartColors.s1} fill={chartColors.f1} strokeWidth={2} />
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

          <section className="wp-glass-card rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Demo Environment Controls</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Reset local demo records back to the original seeded dataset.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={resetDemoData}>
              <RefreshCcw className="w-4 h-4" />
              Reset Demo Dataset
            </Button>
          </section>
        </div>
      )}

      <Modal
        open={Boolean(selectedDispute)}
        onClose={() => setSelectedDispute(null)}
        title={`Resolve ${selectedDispute?.id.toUpperCase() || ''}`}
      >
        <form onSubmit={handleResolveDispute} className="space-y-4">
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
    </DashboardShell>
  );
}
