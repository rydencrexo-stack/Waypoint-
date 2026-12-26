import React, { useState } from 'react';
import { AlertTriangle, ArrowDownToLine, CreditCard, Download, FileText } from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import { downloadInvoicePdf } from '../lib/invoicePdf';
import { Button, Input, Modal, StatusBadge } from './ui/Primitives';
import { formatCurrency, formatDate } from '../lib/utils';

interface EarningsAndInvoicesProps {
  mode: 'student' | 'business';
}

export function EarningsAndInvoices({ mode }: EarningsAndInvoicesProps) {
  const {
    currentUser,
    payments,
    invoices,
    withdrawals,
    serverConfig,
    submitWithdrawalRequest,
  } = useWaypoint();

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const [payoutDetail, setPayoutDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
          )}
        </div>
      </div>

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
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Withdrawal Request Modal */}
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Request Earnings Withdrawal"
        description={
          serverConfig.razorpayConfigured
            ? 'Enter the payout amount and destination details.'
            : 'Live payout gateway credentials are not yet configured — this request will be saved as pending_configuration with no simulated transfer.'
        }
      >
        <div className="space-y-4">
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
