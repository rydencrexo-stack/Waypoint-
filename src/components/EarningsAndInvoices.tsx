<<<<<<< HEAD
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Layers,
  Receipt,
  Search,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWaypoint } from '../services/dataStore';
import { downloadInvoicePdf } from '../lib/invoicePdf';
import { Button, Input, Modal, StatusBadge } from './ui/Primitives';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import type { PaymentRecord } from '../types/waypoint';

type TimeRange = 'daily' | 'weekly' | 'monthly' | 'yearly';
type TxFilter = 'all' | 'completed' | 'pending';
=======
import React, { useState } from 'react';
import { AlertTriangle, ArrowDownToLine, CreditCard, Download, FileText } from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import { downloadInvoicePdf } from '../lib/invoicePdf';
import { Button, Input, Modal, StatusBadge } from './ui/Primitives';
import { formatCurrency, formatDate } from '../lib/utils';
>>>>>>> origin/main

interface EarningsAndInvoicesProps {
  mode: 'student' | 'business';
}

<<<<<<< HEAD
function buildChartSeries(payments: PaymentRecord[], range: TimeRange): { label: string; settled: number; pending: number; total: number }[] {
  const now = new Date();
  const buckets: { key: string; label: string; settled: number; pending: number }[] = [];

  if (range === 'daily') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      buckets.push({ key, label, settled: 0, pending: 0 });
    }
    payments.forEach((p) => {
      const key = (p.createdAt || '').slice(0, 10);
      const b = buckets.find((x) => x.key === key);
      if (b) {
        if (p.status === 'completed') b.settled += p.amount;
        else if (p.status !== 'failed' && p.status !== 'refunded') b.pending += p.amount;
      }
    });
  } else if (range === 'weekly') {
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now);
      start.setDate(now.getDate() - (i * 7 + 6));
      const end = new Date(now);
      end.setDate(now.getDate() - i * 7);
      const label = `W${6 - i}`;
      buckets.push({ key: `${start.getTime()}:${end.getTime()}`, label, settled: 0, pending: 0 });
    }
    payments.forEach((p) => {
      const ts = new Date(p.createdAt).getTime();
      if (Number.isNaN(ts)) return;
      const b = buckets.find((x) => {
        const [s, e] = x.key.split(':').map(Number);
        return ts >= s - 86400000 && ts <= e + 86400000;
      });
      if (b) {
        if (p.status === 'completed') b.settled += p.amount;
        else if (p.status !== 'failed' && p.status !== 'refunded') b.pending += p.amount;
      }
    });
  } else if (range === 'monthly') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      buckets.push({ key, label, settled: 0, pending: 0 });
    }
    payments.forEach((p) => {
      const key = (p.createdAt || '').slice(0, 7);
      const b = buckets.find((x) => x.key === key);
      if (b) {
        if (p.status === 'completed') b.settled += p.amount;
        else if (p.status !== 'failed' && p.status !== 'refunded') b.pending += p.amount;
      }
    });
  } else {
    for (let i = 3; i >= 0; i--) {
      const y = String(now.getFullYear() - i);
      buckets.push({ key: y, label: y, settled: 0, pending: 0 });
    }
    payments.forEach((p) => {
      const key = (p.createdAt || '').slice(0, 4);
      const b = buckets.find((x) => x.key === key);
      if (b) {
        if (p.status === 'completed') b.settled += p.amount;
        else if (p.status !== 'failed' && p.status !== 'refunded') b.pending += p.amount;
      }
    });
  }

  return buckets.map((b) => ({
    label: b.label,
    settled: b.settled,
    pending: b.pending,
    total: b.settled + b.pending,
  }));
}

function initialsOf(name: string): string {
  const parts = (name || 'WP').trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : (parts[0] || 'WP').slice(0, 2).toUpperCase();
}

const AVATAR_GRADIENTS = [
  'from-sky-500 to-cyan-400',
  'from-blue-600 to-sky-400',
  'from-cyan-500 to-teal-400',
  'from-indigo-500 to-blue-400',
  'from-sky-600 to-indigo-400',
];

function FintechTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name?: string; color?: string }[]; label?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-2xl border border-sky-400/25 bg-slate-950/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl text-xs">
      <p className="font-semibold text-sky-300 mb-1">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 text-slate-200">
          <span className="capitalize text-slate-400">{entry.name || 'Amount'}</span>
          <span className="font-mono font-semibold tabular-nums text-white">
            {formatCurrency(Number(entry.value || 0))}
          </span>
        </div>
      ))}
    </div>
  );
}

=======
>>>>>>> origin/main
export function EarningsAndInvoices({ mode }: EarningsAndInvoicesProps) {
  const {
    currentUser,
    payments,
    invoices,
    withdrawals,
    serverConfig,
    submitWithdrawalRequest,
  } = useWaypoint();

<<<<<<< HEAD
  const [range, setRange] = useState<TimeRange>('monthly');
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [txSearch, setTxSearch] = useState('');
=======
>>>>>>> origin/main
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const [payoutDetail, setPayoutDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);

<<<<<<< HEAD
  const myPayments = useMemo(
    () =>
      payments
        .filter((p) => (mode === 'student' ? p.studentId === currentUser?.uid : p.businessId === currentUser?.uid))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [payments, mode, currentUser?.uid]
  );

  const myInvoices = useMemo(
    () =>
      invoices
        .filter((i) => (mode === 'student' ? i.studentId === currentUser?.uid : i.businessId === currentUser?.uid))
        .sort((a, b) => (b.issuedAt || '').localeCompare(a.issuedAt || '')),
    [invoices, mode, currentUser?.uid]
  );

  const myWithdrawals = useMemo(
    () =>
      withdrawals
        .filter((w) => w.studentId === currentUser?.uid)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [withdrawals, currentUser?.uid]
  );

  const settledTotal = useMemo(
    () => myPayments.filter((p) => p.status === 'completed').reduce((acc, p) => acc + p.amount, 0),
    [myPayments]
  );

  const pendingTotal = useMemo(
    () =>
      myPayments
        .filter((p) => p.status === 'pending' || p.status === 'awaiting_gateway' || p.status === 'escrow')
        .reduce((acc, p) => acc + p.amount, 0),
    [myPayments]
  );

  const withdrawnCompleted = useMemo(
    () => myWithdrawals.filter((w) => w.status === 'completed').reduce((acc, w) => acc + w.amount, 0),
    [myWithdrawals]
  );

  const reservedWithdrawals = useMemo(
    () =>
      myWithdrawals
        .filter((w) => w.status === 'completed' || w.status === 'processing' || w.status === 'requested' || w.status === 'pending_configuration')
        .reduce((acc, w) => acc + w.amount, 0),
    [myWithdrawals]
  );

  const totalEarnings = settledTotal + pendingTotal;
  const availableToWithdraw = Math.max(0, settledTotal - reservedWithdrawals);

  const chartSeries = useMemo(() => buildChartSeries(myPayments, range), [myPayments, range]);
  const hasChartActivity = chartSeries.some((d) => d.total > 0);

  const projectBreakdown = useMemo(() => {
    const map = new Map<string, { projectId: string; title: string; settled: number; pending: number; total: number; count: number }>();
    myPayments.forEach((p) => {
      const key = p.projectId || p.projectTitle || 'unknown';
      const existing = map.get(key) || {
        projectId: key,
        title: p.projectTitle || 'Untitled Project',
        settled: 0,
        pending: 0,
        total: 0,
        count: 0,
      };
      if (p.status === 'completed') existing.settled += p.amount;
      else if (p.status !== 'failed' && p.status !== 'refunded') existing.pending += p.amount;
      existing.total = existing.settled + existing.pending;
      existing.count += 1;
      map.set(key, existing);
    });
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [myPayments]);

  const collaborators = useMemo(() => {
    const map = new Map<string, { id: string; name: string; total: number; count: number }>();
    myPayments.forEach((p) => {
      const id = mode === 'student' ? p.businessId : p.studentId;
      const name = mode === 'student' ? p.businessName : p.studentName;
      if (!id) return;
      const prev = map.get(id) || { id, name: name || 'Partner', total: 0, count: 0 };
      prev.total += p.amount;
      prev.count += 1;
      map.set(id, prev);
    });
    return Array.from(map.values()).slice(0, 6);
  }, [myPayments, mode]);

  const donutData = useMemo(() => {
    const base = [
      { name: 'Settled', value: settledTotal, color: '#06b6d4' },
      { name: 'Pending', value: pendingTotal, color: '#2563eb' },
      { name: 'Withdrawn', value: withdrawnCompleted, color: '#38bdf8' },
    ].filter((x) => x.value > 0);
    return base.length > 0 ? base : [{ name: 'No funds yet', value: 1, color: '#1e293b' }];
  }, [settledTotal, pendingTotal, withdrawnCompleted]);

  const filteredPayments = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return myPayments.filter((p) => {
      const statusOk =
        txFilter === 'all' ||
        (txFilter === 'completed' && p.status === 'completed') ||
        (txFilter === 'pending' && p.status !== 'completed');
      const searchOk =
        !q ||
        (p.projectTitle || '').toLowerCase().includes(q) ||
        (p.milestoneTitle || '').toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q) ||
        (p.businessName || '').toLowerCase().includes(q) ||
        (p.studentName || '').toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [myPayments, txFilter, txSearch]);
=======
  const myPayments = payments.filter((p) =>
    mode === 'student' ? p.studentId === currentUser?.uid : p.businessId === currentUser?.uid
  );
  const myInvoices = invoices.filter((i) =>
    mode === 'student' ? i.studentId === currentUser?.uid : i.businessId === currentUser?.uid
  );
  const myWithdrawals = withdrawals.filter((w) => w.studentId === currentUser?.uid);

  const settledTotal = myPayments
    .filter((p) => p.status === 'completed')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingTotal = myPayments
    .filter((p) => p.status === 'pending' || p.status === 'awaiting_gateway' || p.status === 'escrow')
    .reduce((acc, p) => acc + p.amount, 0);
  const requestedWithdrawals = myWithdrawals
    .filter((w) => w.status === 'completed' || w.status === 'processing' || w.status === 'requested')
    .reduce((acc, w) => acc + w.amount, 0);
  const availableToWithdraw = Math.max(0, settledTotal - requestedWithdrawals);
>>>>>>> origin/main

  const handleWithdraw = async () => {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setSubmitting(true);
    const ok = await submitWithdrawalRequest({
      amount: numeric,
      method,
      payoutDetail,
    });
    setSubmitting(false);
    if (ok) {
      setWithdrawOpen(false);
      setAmount('');
      setPayoutDetail('');
    }
  };

<<<<<<< HEAD
  const gatewayReady = serverConfig.razorpayConfigured || serverConfig.stripeConfigured;
  const walletMask = currentUser?.uid
    ? `${currentUser.uid.slice(0, 4).toUpperCase()}  ••••  ••••  ${currentUser.uid.slice(-4).toUpperCase()}`
    : 'WPAY  ••••  ••••  0000';

  const rangeTabs: { id: TimeRange; label: string }[] = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' },
  ];

  const renderRangeSwitch = () => (
    <div className="inline-flex items-center p-1 rounded-xl bg-slate-950/70 border border-sky-400/15">
      {rangeTabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setRange(t.id)}
          className={cn(
            'px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all duration-200',
            range === t.id
              ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 shadow-[0_4px_14px_-4px_rgba(6,182,212,0.75)]'
              : 'text-slate-400 hover:text-slate-100'
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="wp-fintech-canvas rounded-[28px] p-4 sm:p-6 border border-sky-400/15 shadow-2xl space-y-5 overflow-hidden">
      {/* Header & Honest Gateway Status */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300/90">
            <Wallet className="w-3.5 h-3.5" />
            {mode === 'student' ? 'WAYPOINT Earnings Wallet' : 'WAYPOINT Treasury Ledger'}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white mt-0.5">
            {mode === 'student' ? 'Financial Overview' : 'Project Spend & Invoices'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border',
              gatewayReady
                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
            )}
          >
            {gatewayReady ? <ShieldCheck className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            {gatewayReady ? 'Live Gateway Connected' : 'Gateway: pending_configuration'}
          </div>
          {mode === 'student' && (
            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl wp-fintech-glow-btn text-xs font-semibold"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Withdraw Funds
            </button>
          )}
        </div>
      </div>

      {/* Honest Gateway Notice */}
      {!gatewayReady && (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 flex items-start gap-3 text-xs text-amber-100/90">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <p className="leading-relaxed">
            All balances and charts reflect real Firestore records only. Milestone payments stay honestly tagged{' '}
            <span className="font-mono text-amber-200">awaiting_gateway</span> and withdrawals remain{' '}
            <span className="font-mono text-amber-200">pending_configuration</span> until live{' '}
            <span className="font-mono text-amber-200">RAZORPAY_KEY_ID</span> / Stripe keys are configured on the server.
          </p>
        </div>
      )}

      {/* ==================== MOBILE WALLET LAYOUT (< lg) ==================== */}
      <div className="lg:hidden space-y-4">
        {/* Hero Electric Blue/Cyan Balance Card */}
        <div className="wp-fintech-hero rounded-3xl p-5 text-white relative overflow-hidden">
          <div className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-sky-50/90">
                {mode === 'student' ? 'Total Earnings' : 'Total Committed Spend'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md">
                <TrendingUp className="w-3 h-3" /> INR
              </span>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                {formatCurrency(totalEarnings)}
              </p>
              <p className="text-[11px] text-sky-100/85 mt-1">
                {myPayments.length} recorded ledger {myPayments.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/20">
              <div>
                <p className="text-[10px] text-sky-100/80">{mode === 'student' ? 'Available' : 'Settled'}</p>
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(mode === 'student' ? availableToWithdraw : settledTotal)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-sky-100/80">Pending</p>
                <p className="text-sm font-semibold tabular-nums">{formatCurrency(pendingTotal)}</p>
              </div>
              <div>
                <p className="text-[10px] text-sky-100/80">{mode === 'student' ? 'Withdrawn' : 'Invoices'}</p>
                <p className="text-sm font-semibold tabular-nums">
                  {mode === 'student' ? formatCurrency(withdrawnCompleted) : myInvoices.length}
                </p>
              </div>
            </div>
            {mode === 'student' && (
              <button
                type="button"
                onClick={() => setWithdrawOpen(true)}
                className="w-full h-11 rounded-2xl bg-slate-950/90 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg hover:bg-slate-900 transition-colors"
              >
                <ArrowDownToLine className="w-4 h-4 text-cyan-300" />
                Withdraw to UPI / Bank
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Scrollable Virtual Cards Carousel */}
        <div className="flex gap-3 overflow-x-auto wp-no-scrollbar snap-x snap-mandatory pb-1">
          <div className="snap-start shrink-0 w-[84%] max-w-[310px] wp-fintech-wallet-metallic rounded-3xl p-4 flex flex-col justify-between min-h-[156px]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-[0.14em] uppercase opacity-75">WAYPOINT PAY</span>
              <CreditCard className="w-5 h-5 opacity-75" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider opacity-65">Settled Balance</p>
              <p className="text-xl font-bold tabular-nums">{formatCurrency(settledTotal)}</p>
            </div>
            <div className="flex items-end justify-between">
              <p className="font-mono text-[11px] tracking-wider opacity-80">{walletMask}</p>
              <span className="text-[10px] font-semibold uppercase">{mode}</span>
            </div>
          </div>
          <div className="snap-start shrink-0 w-[84%] max-w-[310px] wp-fintech-wallet-card rounded-3xl p-4 flex flex-col justify-between min-h-[156px]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-sky-300">ESCROW VAULT</span>
              <ShieldCheck className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Pending / Awaiting Gateway</p>
              <p className="text-xl font-bold tabular-nums text-white">{formatCurrency(pendingTotal)}</p>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-[11px] text-slate-300 truncate max-w-[170px]">{currentUser?.displayName}</p>
              <span className="text-[10px] font-mono text-sky-300">INR</span>
            </div>
          </div>
        </div>

        {/* Collaborators Row */}
        {collaborators.length > 0 && (
          <div className="wp-fintech-card rounded-3xl p-4 space-y-3">
            <p className="text-xs font-semibold text-white">
              {mode === 'student' ? 'Client Businesses' : 'Hired Students'}
            </p>
            <div className="flex gap-3.5 overflow-x-auto wp-no-scrollbar">
              {collaborators.map((c, idx) => (
                <div key={c.id} className="flex flex-col items-center gap-1.5 shrink-0 w-14">
                  <div
                    className={cn(
                      'w-11 h-11 rounded-full bg-gradient-to-br flex items-center justify-center text-xs font-bold text-white ring-2 ring-sky-400/30',
                      AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length]
                    )}
                  >
                    {initialsOf(c.name)}
                  </div>
                  <span className="text-[10px] text-slate-300 truncate w-full text-center">{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Earnings Chart */}
        <div className="wp-fintech-card rounded-3xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              {mode === 'student' ? 'Earnings Growth' : 'Spend Trend'}
            </h3>
            {renderRangeSwitch()}
          </div>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="wpCyanAreaMob" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<FintechTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke="#38bdf8"
                  strokeWidth={2.4}
                  fill="url(#wpCyanAreaMob)"
                  dot={{ r: 3, fill: '#38bdf8', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#ffffff', stroke: '#0ea5e9', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {!hasChartActivity && (
            <p className="text-[11px] text-center text-slate-400">
              No transactions in this {range} window yet.
            </p>
=======
  return (
    <div className="space-y-5">
      {/* Honest Gateway Configuration Notice */}
      {!serverConfig.razorpayConfigured && !serverConfig.stripeConfigured && (
        <div className="rounded-2xl border border-warning-border bg-warning-bg px-4 py-3 flex items-start gap-3 text-xs text-warning">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Live Payment Gateway Not Yet Configured</p>
            <p className="opacity-90 mt-0.5">
              This ledger shows real Firestore records only. Milestone payments remain honestly marked{' '}
              <span className="font-mono">awaiting_gateway</span> and withdrawals stay{' '}
              <span className="font-mono">pending_configuration</span> until{' '}
              <span className="font-mono">RAZORPAY_KEY_ID</span> /{' '}
              <span className="font-mono">RAZORPAY_KEY_SECRET</span> (or Stripe) credentials are added on the server.
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wp-glass-card rounded-2xl p-5">
          <p className="text-xs text-muted-foreground">
            {mode === 'student' ? 'Settled Earnings' : 'Settled Payments'}
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(settledTotal)}
          </p>
        </div>
        <div className="wp-glass-card rounded-2xl p-5">
          <p className="text-xs text-muted-foreground">Pending / Awaiting Gateway</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(pendingTotal)}
          </p>
        </div>
        <div className="wp-glass-card rounded-2xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {mode === 'student' ? 'Available to Withdraw' : 'Invoices Issued'}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
              {mode === 'student' ? formatCurrency(availableToWithdraw) : myInvoices.length}
            </p>
          </div>
          {mode === 'student' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setWithdrawOpen(true)}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Withdraw
            </Button>
>>>>>>> origin/main
          )}
        </div>
      </div>

<<<<<<< HEAD
      {/* ==================== DESKTOP / LAPTOP WIDE LAYOUT (>= lg) ==================== */}
      <div className="hidden lg:block space-y-5">
        {/* Top Row: Total Balance + Earnings Growth Area Chart + Stacked Wallet Cards */}
        <div className="grid grid-cols-12 gap-5">
          {/* Col 1-4: Total Balance + 3 Sub Metrics */}
          <div className="col-span-4 wp-fintech-card wp-fintech-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />
            <div className="space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  {mode === 'student' ? 'Total Earnings' : 'Total Committed'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 border border-sky-400/25 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  <TrendingUp className="w-3 h-3" /> Live Ledger
                </span>
              </div>
              <p className="text-4xl font-bold tracking-tight text-white tabular-nums">
                {formatCurrency(totalEarnings)}
              </p>
              <p className="text-xs text-slate-400">
                {myPayments.length} {myPayments.length === 1 ? 'milestone payment' : 'milestone payments'} across{' '}
                {projectBreakdown.length} {projectBreakdown.length === 1 ? 'project' : 'projects'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-5 mt-5 border-t border-white/10 relative">
              <div className="rounded-2xl bg-slate-950/60 border border-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {mode === 'student' ? 'Available' : 'Settled'}
                </p>
                <p className="text-sm font-bold text-cyan-300 tabular-nums mt-1">
                  {formatCurrency(mode === 'student' ? availableToWithdraw : settledTotal)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Pending</p>
                <p className="text-sm font-bold text-sky-300 tabular-nums mt-1">
                  {formatCurrency(pendingTotal)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {mode === 'student' ? 'Withdrawn' : 'Invoices'}
                </p>
                <p className="text-sm font-bold text-white tabular-nums mt-1">
                  {mode === 'student' ? formatCurrency(withdrawnCompleted) : myInvoices.length}
                </p>
              </div>
            </div>
          </div>

          {/* Col 5-8: Earnings Growth Chart with Daily/Weekly/Monthly/Yearly */}
          <div className="col-span-5 wp-fintech-card wp-fintech-card-hover rounded-3xl p-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {mode === 'student' ? 'Earnings Growth' : 'Spending Analytics'}
                </h3>
                <p className="text-[11px] text-slate-400">Settled vs pending milestone volume</p>
              </div>
              {renderRangeSwitch()}
            </div>
            <div className="flex-1 min-h-[195px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wpCyanArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.48} />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="wpBlueArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.34} />
                      <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<FintechTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="settled"
                    name="Settled"
                    stroke="#06b6d4"
                    strokeWidth={2.4}
                    fill="url(#wpCyanArea)"
                  />
                  <Area
                    type="monotone"
                    dataKey="pending"
                    name="Pending"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#wpBlueArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {!hasChartActivity && (
              <p className="text-[11px] text-center text-slate-400 mt-1">
                No transactions recorded for this {range} period yet.
              </p>
            )}
          </div>

          {/* Col 9-12: Virtual Wallet Card Stack */}
          <div className="col-span-3 wp-fintech-card wp-fintech-card-hover rounded-3xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-white">Wallet Cards</span>
              <span className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold">Active</span>
            </div>
            <div className="relative flex-1 flex flex-col justify-center gap-3">
              <div className="wp-fintech-hero rounded-2xl p-4 text-white flex flex-col justify-between min-h-[116px]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-sky-50">WAYPOINT PAY</span>
                  <CreditCard className="w-4 h-4 text-white/90" />
                </div>
                <div>
                  <p className="text-[10px] text-sky-100/80">Settled Balance</p>
                  <p className="text-lg font-bold tabular-nums">{formatCurrency(settledTotal)}</p>
                </div>
                <p className="font-mono text-[10px] tracking-wider text-white/90">{walletMask}</p>
              </div>
              <div className="wp-fintech-wallet-card rounded-2xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-400">Escrow / Pending</p>
                  <p className="text-sm font-bold text-white tabular-nums">{formatCurrency(pendingTotal)}</p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">INR</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Row: Donut Ring Breakdown + Project-wise Bar Chart + Collaborators */}
        <div className="grid grid-cols-12 gap-5">
          {/* Col 1-4: Balance Breakdown Donut Ring */}
          <div className="col-span-4 wp-fintech-card wp-fintech-card-hover rounded-3xl p-6">
            <h3 className="text-sm font-semibold text-white mb-1">Balance Breakdown</h3>
            <p className="text-[11px] text-slate-400 mb-3">Settled vs pending vs withdrawn share</p>
            <div className="flex items-center gap-4">
              <div className="w-[140px] h-[140px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={62}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {donutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    {totalEarnings > 0 && <Tooltip content={<FintechTooltip />} />}
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Settled
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatCurrency(settledTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Pending
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatCurrency(pendingTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Withdrawn
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatCurrency(withdrawnCompleted)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 5-8: Project-wise Earnings Vertical Capsule Bar Chart */}
          <div className="col-span-5 wp-fintech-card wp-fintech-card-hover rounded-3xl p-6 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {mode === 'student' ? 'Project-wise Earnings' : 'Project-wise Spend'}
                </h3>
                <p className="text-[11px] text-slate-400">Top projects by recorded milestone value</p>
              </div>
              <Layers className="w-4 h-4 text-sky-400" />
            </div>
            {projectBreakdown.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400 min-h-[140px]">
                No project earnings recorded yet.
              </div>
            ) : (
              <div className="h-[155px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projectBreakdown.map((p) => ({
                      label: p.title.length > 10 ? `${p.title.slice(0, 10)}…` : p.title,
                      total: p.total,
                    }))}
                    margin={{ top: 6, right: 6, left: -14, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="wpBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#2563eb" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<FintechTooltip />} />
                    <Bar dataKey="total" name="Value" fill="url(#wpBarGrad)" radius={[8, 8, 4, 4]} barSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Col 9-12: Quick Collaborators */}
          <div className="col-span-3 wp-fintech-card wp-fintech-card-hover rounded-3xl p-6 flex flex-col">
            <h3 className="text-sm font-semibold text-white mb-1">
              {mode === 'student' ? 'Client Businesses' : 'Hired Students'}
            </h3>
            <p className="text-[11px] text-slate-400 mb-3">Linked via active ledger records</p>
            {collaborators.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-xs text-slate-400">
                <Building2 className="w-6 h-6 text-slate-600" />
                Partners appear once a project milestone is funded.
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto max-h-[160px] pr-1">
                {collaborators.map((c, idx) => (
                  <div key={c.id} className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-[10px] font-bold text-white shrink-0',
                          AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length]
                        )}
                      >
                        {initialsOf(c.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-400">{c.count} {c.count === 1 ? 'tx' : 'txs'}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-sky-300 tabular-nums shrink-0">
                      {formatCurrency(c.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== PROJECT-WISE LIST (Mobile & Desktop detail) ==================== */}
      {projectBreakdown.length > 0 && (
        <div className="wp-fintech-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Project Earnings Summary</h3>
            <span className="text-[11px] text-slate-400">{projectBreakdown.length} projects</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {projectBreakdown.map((proj) => {
              const pct = totalEarnings > 0 ? Math.round((proj.total / totalEarnings) * 100) : 0;
              return (
                <div key={proj.projectId} className="rounded-2xl bg-slate-950/60 border border-white/5 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">{proj.title}</p>
                    <span className="text-[10px] font-mono text-sky-300 shrink-0">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{proj.count} milestone{proj.count === 1 ? '' : 's'}</span>
                    <span className="font-mono font-semibold text-white tabular-nums">{formatCurrency(proj.total)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== RECENT TRANSACTIONS LEDGER ==================== */}
      <div className="wp-fintech-card rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-300">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Recent Transactions</h3>
              <p className="text-[11px] text-slate-400">Real-time Firestore payment records</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search project or ref..."
                className="h-8 pl-8 pr-3 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400/50 w-44 sm:w-52"
              />
            </div>
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-950/70 border border-white/10">
              {(['all', 'completed', 'pending'] as TxFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTxFilter(f)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-colors',
                    txFilter === f ? 'bg-sky-500/25 text-sky-200' : 'text-slate-400 hover:text-white'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2">
            <Receipt className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-300 font-medium">No transactions found</p>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
              Transactions appear automatically when a student is hired on a funded project milestone.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Compact Rows */}
            <div className="md:hidden divide-y divide-white/5">
              {filteredPayments.map((p) => (
                <div key={p.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center shrink-0 border',
                        p.status === 'completed'
                          ? 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300'
                          : 'bg-sky-500/15 border-sky-400/25 text-sky-300'
                      )}
                    >
                      {p.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{p.projectTitle}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {p.milestoneTitle} · {formatDate(p.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-xs font-mono font-bold text-white tabular-nums">
                      {mode === 'student' ? '+' : '-'}
                      {formatCurrency(p.amount)}
                    </p>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-white/10 text-slate-400 bg-slate-950/35">
                  <tr>
                    <th className="px-5 py-3 font-medium">Project / Milestone</th>
                    <th className="px-4 py-3 font-medium">{mode === 'student' ? 'Business' : 'Student'}</th>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'w-9 h-9 rounded-full flex items-center justify-center shrink-0 border',
                              p.status === 'completed'
                                ? 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300'
                                : 'bg-sky-500/15 border-sky-400/25 text-sky-300'
                            )}
                          >
                            {p.status === 'completed' ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{p.projectTitle}</p>
                            <p className="text-[11px] text-slate-400">{p.milestoneTitle}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">
                        {mode === 'student' ? p.businessName : p.studentName}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-400">{p.reference}</td>
                      <td className="px-4 py-3.5 font-mono tabular-nums font-bold text-white">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-400 text-right">{formatDate(p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ==================== INVOICES & WITHDRAWALS ==================== */}
      <div className={cn('grid grid-cols-1 gap-5', mode === 'student' && 'lg:grid-cols-2')}>
        {/* Invoices & PDF Receipts */}
        <div className="wp-fintech-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-semibold text-white">Invoices & PDF Receipts</h3>
            </div>
            <span className="text-[11px] text-slate-400">{myInvoices.length} issued</span>
          </div>
          {myInvoices.length === 0 ? (
            <p className="px-5 py-8 text-xs text-slate-400 text-center">No invoices issued yet.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {myInvoices.map((inv) => (
                <div key={inv.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      {inv.invoiceNumber} · {inv.milestoneTitle}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {inv.projectTitle} · {formatCurrency(inv.amount)} · {formatDate(inv.issuedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={inv.status} />
                    <button
                      type="button"
                      onClick={() => downloadInvoicePdf(inv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-200 font-medium transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF
                    </button>
                  </div>
=======
      {/* Transactions Table */}
      <div className="wp-glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-card-foreground">Transaction Ledger</h3>
        </div>
        {myPayments.length === 0 ? (
          <p className="px-5 py-8 text-xs text-muted-foreground text-center">
            No transactions recorded yet. Transactions are created automatically when a student is hired on a project milestone.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-border text-subtle-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Project / Milestone</th>
                  <th className="px-4 py-3 font-medium">{mode === 'student' ? 'Business' : 'Student'}</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {myPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-card-foreground">{p.projectTitle}</p>
                      <p className="text-subtle-foreground">{p.milestoneTitle}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {mode === 'student' ? p.businessName : p.studentName}
                    </td>
                    <td className="px-4 py-3 font-mono text-subtle-foreground">{p.reference}</td>
                    <td className="px-4 py-3 font-mono tabular-nums font-semibold text-card-foreground">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-subtle-foreground">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoices & Downloadable PDFs */}
      <div className="wp-glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-card-foreground">Invoices & PDF Receipts</h3>
        </div>
        {myInvoices.length === 0 ? (
          <p className="px-5 py-6 text-xs text-muted-foreground text-center">
            No invoices issued yet.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {myInvoices.map((inv) => (
              <div
                key={inv.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-card-foreground">
                    {inv.invoiceNumber} · {inv.milestoneTitle}
                  </p>
                  <p className="text-subtle-foreground">
                    {inv.projectTitle} · {formatCurrency(inv.amount)} · {formatDate(inv.issuedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={inv.status} />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadInvoicePdf(inv)}
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF Receipt
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student Withdrawal History */}
      {mode === 'student' && (
        <div className="wp-glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border">
            <h3 className="text-sm font-semibold text-card-foreground">Withdrawal Requests</h3>
          </div>
          {myWithdrawals.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted-foreground text-center">
              No withdrawal requests submitted yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {myWithdrawals.map((w) => (
                <div key={w.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-card-foreground font-mono tabular-nums">
                      {formatCurrency(w.amount)} via {w.method}
                    </p>
                    <p className="text-subtle-foreground">{formatDate(w.createdAt)}</p>
                  </div>
                  <StatusBadge status={w.status} />
>>>>>>> origin/main
                </div>
              ))}
            </div>
          )}
        </div>
<<<<<<< HEAD

        {/* Student Withdrawal History */}
        {mode === 'student' && (
          <div className="wp-fintech-card rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Withdrawal History</h3>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawOpen(true)}
                className="text-[11px] font-semibold text-sky-300 hover:text-sky-200"
              >
                + New Request
              </button>
            </div>
            {myWithdrawals.length === 0 ? (
              <p className="px-5 py-8 text-xs text-slate-400 text-center">
                No withdrawal requests submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {myWithdrawals.map((w) => (
                  <div key={w.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-white font-mono tabular-nums">
                        {formatCurrency(w.amount)} via {w.method}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDate(w.createdAt)}</p>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
=======
      )}
>>>>>>> origin/main

      {/* Withdrawal Request Modal */}
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Request Earnings Withdrawal"
        description={
<<<<<<< HEAD
          gatewayReady
            ? 'Enter the payout amount and destination details.'
            : 'Live payout gateway credentials are not yet configured — this request will be saved honestly as pending_configuration with no simulated transfer.'
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-sky-500/10 border border-sky-400/20 px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Available Settled Balance</span>
            <span className="font-mono font-bold text-foreground tabular-nums">
              {formatCurrency(availableToWithdraw)}
            </span>
          </div>
=======
          serverConfig.razorpayConfigured
            ? 'Enter the payout amount and destination details.'
            : 'Live payout gateway credentials are not yet configured — this request will be saved as pending_configuration with no simulated transfer.'
        }
      >
        <div className="space-y-4">
>>>>>>> origin/main
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Amount (INR)</label>
            <Input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Up to ₹${availableToWithdraw.toLocaleString('en-IN')}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full rounded-xl border border-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground"
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer (IMPS/NEFT)">Bank Transfer (IMPS/NEFT)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              {method === 'UPI' ? 'UPI ID' : 'Account / IFSC Note'}
            </label>
            <Input
              value={payoutDetail}
              onChange={(e) => setPayoutDetail(e.target.value)}
              placeholder={method === 'UPI' ? 'name@upi' : 'Account reference'}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
            <Button
              disabled={submitting || !amount || !payoutDetail.trim()}
              onClick={handleWithdraw}
            >
              {submitting ? 'Saving...' : 'Submit Request'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
