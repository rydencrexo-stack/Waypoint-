import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  CheckCheck,
  Flag,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { ChatMessage, Conversation } from '../types/waypoint';
import { cn, formatRelativeTime } from '../lib/utils';
import { Button, Input, Modal } from './ui/Primitives';
import { ReportModal } from './ReportsAndSafety';

export function MessagesView() {
  const {
    currentUser,
    conversations,
    students,
    businesses,
    assignments,
    getOrCreateConversation,
    subscribeConversationMessages,
    sendMessage,
    markConversationRead,
    isUserBlocked,
    blockUser,
    unblockUser,
  } = useWaypoint();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: string; label: string; type: 'message' | 'student' | 'business' } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const sortedConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...conversations]
      .sort((a, b) => {
        const ta = new Date(a.lastMessageAt || a.createdAt).getTime();
        const tb = new Date(b.lastMessageAt || b.createdAt).getTime();
        return tb - ta;
      })
      .filter((c) => {
        if (!q) return true;
        const names = Object.values(c.participantNames || {}).join(' ');
        return `${names} ${c.projectTitle || ''} ${c.lastMessageText || ''}`.toLowerCase().includes(q);
      });
  }, [conversations, search]);

  useEffect(() => {
    if (!selectedId && sortedConvs.length > 0) {
      setSelectedId(sortedConvs[0].id);
    }
  }, [sortedConvs, selectedId]);

  const activeConv: Conversation | undefined = conversations.find((c) => c.id === selectedId);
  const otherId = activeConv?.participantIds.find((id) => id !== currentUser?.uid) || '';
  const otherName =
    (activeConv?.participantNames && otherId ? activeConv.participantNames[otherId] : '') ||
    students.find((s) => s.userId === otherId)?.fullName ||
    businesses.find((b) => b.userId === otherId)?.businessName ||
    'WAYPOINT Member';
  const blocked = Boolean(otherId && isUserBlocked(otherId));

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    setLoadingMsgs(true);
    setMsgError(null);
    const unsub = subscribeConversationMessages(
      selectedId,
      (msgs) => {
        setMessages(msgs);
        setLoadingMsgs(false);
        markConversationRead(selectedId, msgs);
      },
      (err) => {
        setMsgError(err);
        setLoadingMsgs(false);
      }
    );
    return () => unsub();
  }, [selectedId, subscribeConversationMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || (!draft.trim() && !file) || blocked || sending) return;
    setSending(true);
    const ok = await sendMessage(activeConv.id, draft, file);
    setSending(false);
    if (ok) {
      setDraft('');
      setFile(null);
    }
  };

  // Directory for starting a new real conversation
  const contacts = useMemo(() => {
    if (!currentUser) return [];
    const list: { uid: string; name: string; subtitle: string }[] = [];
    if (currentUser.role === 'business' || currentUser.role === 'admin') {
      students
        .filter((s) => s.userId !== currentUser.uid)
        .forEach((s) =>
          list.push({ uid: s.userId, name: s.fullName, subtitle: `${s.college} · Student` })
        );
    }
    if (currentUser.role === 'student' || currentUser.role === 'admin') {
      businesses
        .filter((b) => b.userId !== currentUser.uid)
        .forEach((b) =>
          list.push({ uid: b.userId, name: b.businessName, subtitle: `${b.industry} · Business` })
        );
    }
    return list;
  }, [currentUser, students, businesses]);

  if (!currentUser) return null;

  return (
    <div className="wp-glass-card rounded-3xl overflow-hidden grid md:grid-cols-12 min-h-[560px] h-[calc(100vh-170px)]">
      {/* Left: Conversations List */}
      <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-border flex flex-col min-h-0">
        <div className="p-4 border-b border-border space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Messages</h2>
              <p className="text-[11px] text-subtle-foreground">Real-time Firestore threads</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setNewChatOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              New
            </Button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-subtle-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="pl-8 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border/70">
          {sortedConvs.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <MessageSquare className="w-6 h-6 text-subtle-foreground mx-auto" />
              <p className="text-xs font-medium text-foreground">No conversations yet</p>
              <p className="text-[11px] text-muted-foreground">
                Start a direct message or hire/get hired on a project to open a linked workspace thread.
              </p>
            </div>
          ) : (
            sortedConvs.map((c) => {
              const peerId = c.participantIds.find((id) => id !== currentUser.uid) || '';
              const peerName =
                (c.participantNames && peerId ? c.participantNames[peerId] : '') ||
                students.find((s) => s.userId === peerId)?.fullName ||
                businesses.find((b) => b.userId === peerId)?.businessName ||
                'Member';
              const active = c.id === selectedId;
              const unread =
                c.id !== selectedId &&
                c.lastSenderId &&
                c.lastSenderId !== currentUser.uid &&
                Boolean(c.lastMessageText);

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={cn(
                    'w-full text-left px-4 py-3.5 transition-colors cursor-pointer space-y-1',
                    active ? 'bg-elevated' : 'hover:bg-surface-secondary/60'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">{peerName}</span>
                    <span className="text-[10px] text-subtle-foreground shrink-0">
                      {c.lastMessageAt ? formatRelativeTime(c.lastMessageAt) : ''}
                    </span>
                  </div>
                  {c.projectTitle && (
                    <p className="text-[10px] text-primary font-medium truncate">{c.projectTitle}</p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-muted-foreground truncate">
                      {c.lastMessageText || 'No messages yet'}
                    </p>
                    {unread && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right: Active Thread */}
      <section className="md:col-span-8 flex flex-col min-h-0">
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <MessageSquare className="w-8 h-8 text-subtle-foreground" />
            <p className="text-sm font-medium text-foreground">Select a conversation</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Every message and file attachment is stored securely in Cloud Firestore &amp; Firebase Storage.
            </p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground truncate">{otherName}</h3>
                <p className="text-[11px] text-subtle-foreground truncate">
                  {activeConv.projectTitle
                    ? `Project thread · ${activeConv.projectTitle}`
                    : 'Direct conversation'}
                  {activeConv.assignmentId &&
                    assignments.some((a) => a.id === activeConv.assignmentId) &&
                    ' · Workspace linked'}
                </p>
              </div>
              {otherId && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setReportTarget({
                        id: otherId,
                        label: otherName,
                        type: currentUser.role === 'student' ? 'business' : 'student',
                      })
                    }
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report
                  </Button>
                  {blocked ? (
                    <Button variant="outline" size="sm" onClick={() => unblockUser(otherId)}>
                      Unblock
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => blockUser(otherId, otherName)}>
                      <Ban className="w-3.5 h-3.5" />
                      Block
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-background/50">
              {msgError && (
                <div className="rounded-xl bg-destructive-bg border border-destructive-border p-3 text-xs text-destructive">
                  {msgError}
                </div>
              )}
              {loadingMsgs ? (
                <p className="text-xs text-subtle-foreground text-center py-8">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="text-xs text-subtle-foreground text-center py-10">
                  Send the first message to start collaborating.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUser.uid;
                  const readByPeer = otherId ? m.readBy?.includes(otherId) : false;
                  return (
                    <div
                      key={m.id}
                      className={cn('group flex flex-col', mine ? 'items-end' : 'items-start')}
                    >
                      <div className="flex items-center gap-2 text-[10px] text-subtle-foreground mb-1">
                        <span>{m.senderName}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(m.createdAt)}</span>
                        {!mine && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                id: m.id,
                                label: `Message from ${m.senderName}`,
                                type: 'message',
                              })
                            }
                            className="opacity-0 group-hover:opacity-100 hover:text-destructive cursor-pointer"
                            title="Report message"
                          >
                            <Flag className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div
                        className={cn(
                          'max-w-[78%] rounded-2xl px-4 py-2.5 text-sm',
                          mine
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-card border border-border text-card-foreground'
                        )}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                        {m.attachmentUrl && (
                          <a
                            href={m.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-xs underline opacity-90"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            {m.attachmentName || 'Download attachment'}
                          </a>
                        )}
                      </div>
                      {mine && (
                        <span className="mt-0.5 text-[10px] text-subtle-foreground inline-flex items-center gap-0.5">
                          {readByPeer ? (
                            <>
                              <CheckCheck className="w-3 h-3 text-info" /> Read
                            </>
                          ) : (
                            <>
                              <Check className="w-3 h-3" /> Sent
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {blocked ? (
              <div className="p-4 border-t border-border bg-destructive-bg text-destructive text-xs flex items-center justify-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                Messaging is disabled because one of you has blocked the other.
              </div>
            ) : (
              <form onSubmit={handleSend} className="p-4 border-t border-border bg-surface space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={sending || (!draft.trim() && !file)}
                  >
                    <Send className="w-4 h-4" />
                    {sending ? 'Sending...' : 'Send'}
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="file"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="text-[11px] text-muted-foreground file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-border file:bg-background file:text-foreground file:cursor-pointer"
                  />
                  {file && (
                    <span className="text-[11px] text-foreground truncate max-w-[180px]">
                      {file.name}
                    </span>
                  )}
                </div>
              </form>
            )}
          </>
        )}
      </section>

      {/* Start New Conversation Modal */}
      <Modal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="Start a New Conversation"
        description="Choose a verified member to open a private Firestore thread."
      >
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {contacts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No eligible contacts registered yet.
            </p>
          ) : (
            contacts.map((ct) => (
              <button
                key={ct.uid}
                type="button"
                onClick={async () => {
                  const conv = await getOrCreateConversation({
                    otherUserId: ct.uid,
                    otherUserName: ct.name,
                  });
                  if (conv) {
                    setSelectedId(conv.id);
                    setNewChatOpen(false);
                  }
                }}
                className="w-full text-left px-4 py-3 rounded-xl border border-border hover:border-border-strong hover:bg-elevated transition-colors cursor-pointer"
              >
                <p className="text-sm font-semibold text-foreground">{ct.name}</p>
                <p className="text-xs text-muted-foreground">{ct.subtitle}</p>
              </button>
            ))
          )}
        </div>
      </Modal>

      {reportTarget && (
        <ReportModal
          open={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
        />
      )}
    </div>
  );
}
