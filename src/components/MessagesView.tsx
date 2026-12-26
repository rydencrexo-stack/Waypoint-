import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Film,
  Hash,
  Image as ImageIcon,
  Link2,
  Mic,
  MicOff,
  MonitorUp,
  Paperclip,
  Phone,
  PhoneOff,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Smile,
  Sparkles,
  UserPlus,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import { cn, formatRelativeTime } from '../lib/utils';
import { Button, ImageWithFallback, Input, Label, Modal } from './ui/Primitives';
import { CommunityReels } from './CommunityReels';

interface CommunityMember {
  id: string;
  name: string;
  role: 'Student' | 'Business' | 'Admin';
  subtitle: string;
  avatarUrl?: string;
  online: boolean;
}

interface CommunityMedia {
  type: 'image' | 'video' | 'gif' | 'sticker';
  src: string;
  name?: string;
  label?: string;
  accent?: string;
  anim?: 'pulse' | 'bounce' | 'shimmer';
}

interface CommunityMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderRole: 'Student' | 'Business' | 'Admin';
  text: string;
  createdAt: string;
  attachmentName?: string;
  media?: CommunityMedia;
  replyTo?: { senderName: string; text: string };
  reactions: Record<string, string[]>;
}

interface CommunityChannel {
  id: string;
  name: string;
  description: string;
  memberIds: string[];
  inviteCode: string;
}

interface CommunityState {
  channels: CommunityChannel[];
  members: CommunityMember[];
  messages: CommunityMessage[];
}

const STORAGE_KEY = 'waypoint_community_v1';
const QUICK_EMOJIS = ['👍', '🔥', '❤️', '🎯', '👏'];
const PICKER_EMOJIS = [
  '😀', '🔥', '🚀', '💯', '❤️', '👏', '🎯', '🙌',
  '😎', '🤝', '✨', '💡', '🎉', '👀', '🤩', '💻',
  '🎨', '🎬', '⚡', '✅', '🙏', '🥳', '📌', '💬',
];

const LOCAL_GIFS: { id: string; label: string; emoji: string; accent: string; anim: 'pulse' | 'bounce' | 'shimmer' }[] = [
  { id: 'gif-ship', label: 'SHIPPED!', emoji: '🚀', accent: 'from-sky-500 via-indigo-500 to-violet-600', anim: 'shimmer' },
  { id: 'gif-fire', label: 'PURE FIRE', emoji: '🔥', accent: 'from-amber-500 via-orange-500 to-rose-600', anim: 'pulse' },
  { id: 'gif-boom', label: 'NAILED IT', emoji: '🎯', accent: 'from-emerald-500 via-teal-500 to-cyan-600', anim: 'bounce' },
  { id: 'gif-vibe', label: 'GOOD VIBES', emoji: '✨', accent: 'from-fuchsia-500 via-pink-500 to-rose-500', anim: 'shimmer' },
  { id: 'gif-paid', label: 'INR RELEASED', emoji: '₹', accent: 'from-green-600 via-emerald-500 to-teal-500', anim: 'pulse' },
  { id: 'gif-work', label: 'IN THE ZONE', emoji: '💻', accent: 'from-slate-700 via-zinc-800 to-black', anim: 'bounce' },
];

const LOCAL_STICKERS: { id: string; label: string; emoji: string; accent: string }[] = [
  { id: 'stk-gg', label: 'GG TEAM', emoji: '🏆', accent: 'bg-amber-400 text-amber-950' },
  { id: 'stk-lgtm', label: 'LGTM ✓', emoji: '👌', accent: 'bg-emerald-400 text-emerald-950' },
  { id: 'stk-col', label: 'LET’S BUILD', emoji: '🛠️', accent: 'bg-sky-400 text-sky-950' },
  { id: 'stk-edit', label: 'FINAL CUT', emoji: '🎬', accent: 'bg-rose-500 text-white' },
  { id: 'stk-star', label: '5★ WORK', emoji: '⭐', accent: 'bg-violet-500 text-white' },
  { id: 'stk-thx', label: 'THANKS!', emoji: '🙏', accent: 'bg-orange-400 text-orange-950' },
];

function randomCode(len = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function buildInitialCommunity(
  students: { userId: string; fullName: string; college: string; avatarUrl?: string }[],
  businesses: { userId: string; businessName: string; industry: string }[]
): CommunityState {
  const members: CommunityMember[] = [
    ...students.map((s, idx) => ({
      id: s.userId,
      name: s.fullName,
      role: 'Student' as const,
      subtitle: s.college,
      avatarUrl: s.avatarUrl,
      online: idx < 3,
    })),
    ...businesses.map((b, idx) => ({
      id: b.userId,
      name: b.businessName,
      role: 'Business' as const,
      subtitle: b.industry,
      online: idx === 0,
    })),
    {
      id: 'community-mod',
      name: 'WAYPOINT Moderator',
      role: 'Admin',
      subtitle: 'Community & Safety',
      online: true,
    },
  ];

  const allIds = members.map((m) => m.id);
  const firstStudent = members.find((m) => m.role === 'Student');
  const secondStudent = members.filter((m) => m.role === 'Student')[1] || firstStudent;
  const firstBiz = members.find((m) => m.role === 'Business');
  const now = Date.now();

  const channels: CommunityChannel[] = [
    {
      id: 'general',
      name: 'general',
      description: 'Community introductions, wins, and open project announcements',
      memberIds: allIds,
      inviteCode: 'GEN84K',
    },
    {
      id: 'developers',
      name: 'developers',
      description: 'Frontend, backend, APIs, code reviews, and stack tips',
      memberIds: allIds.slice(0, Math.max(3, allIds.length - 1)),
      inviteCode: 'DEV29X',
    },
    {
      id: 'designers',
      name: 'designers',
      description: 'UI/UX feedback, Figma systems, portfolios, and typography critiques',
      memberIds: allIds.slice(0, Math.max(2, allIds.length - 1)),
      inviteCode: 'DSN41M',
    },
    {
      id: 'project-leads',
      name: 'project-leads',
      description: 'Milestone scoping, founder tips, and student hiring conversations',
      memberIds: allIds.filter((_, i) => i % 2 === 0 || i < 2),
      inviteCode: 'LED72Q',
    },
  ];

  const messages: CommunityMessage[] = [
    {
      id: 'cm-1',
      channelId: 'general',
      senderId: 'community-mod',
      senderName: 'WAYPOINT Moderator',
      senderRole: 'Admin',
      text: 'Welcome to the WAYPOINT Community Chat! Introduce what you are building, invite teammates, or hop into a quick call for sprint reviews.',
      createdAt: new Date(now - 1000 * 60 * 140).toISOString(),
      reactions: { '🔥': [firstStudent?.id || 'a', firstBiz?.id || 'b'], '👍': [secondStudent?.id || 'c'] },
    },
    ...(firstStudent
      ? [
          {
            id: 'cm-2',
            channelId: 'general',
            senderId: firstStudent.id,
            senderName: firstStudent.name,
            senderRole: 'Student' as const,
            text: 'Hey everyone! Just wrapped Milestone 1 on a billing console redesign. Happy to share component patterns with anyone working on React + Tailwind v4.',
            createdAt: new Date(now - 1000 * 60 * 52).toISOString(),
            reactions: { '👏': [firstBiz?.id || 'b'] },
          },
        ]
      : []),
    ...(firstBiz
      ? [
          {
            id: 'cm-3',
            channelId: 'general',
            senderId: firstBiz.id,
            senderName: firstBiz.name,
            senderRole: 'Business' as const,
            text: 'We are posting two scoped 2-week briefs later today—feel free to drop your portfolio links in #developers or #designers!',
            createdAt: new Date(now - 1000 * 60 * 18).toISOString(),
            reactions: { '🎯': [firstStudent?.id || 'a', secondStudent?.id || 'c'] },
          },
        ]
      : []),
    ...(secondStudent
      ? [
          {
            id: 'cm-4',
            channelId: 'developers',
            senderId: secondStudent.id,
            senderName: secondStudent.name,
            senderRole: 'Student' as const,
            text: 'Quick tip: switching charts to read active CSS theme variables makes dark/brown/sage transitions completely seamless.',
            createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
            reactions: { '👍': [firstStudent?.id || 'a'] },
          },
        ]
      : []),
    ...(firstStudent
      ? [
          {
            id: 'cm-5',
            channelId: 'designers',
            senderId: firstStudent.id,
            senderName: firstStudent.name,
            senderRole: 'Student' as const,
            text: 'Sharing the new glass-tempered card explorations and typography scale for review later on a quick call.',
            createdAt: new Date(now - 1000 * 60 * 64).toISOString(),
            reactions: {},
          },
        ]
      : []),
  ];

  return { channels, members, messages };
}

function loadCommunity(
  students: { userId: string; fullName: string; college: string; avatarUrl?: string }[],
  businesses: { userId: string; businessName: string; industry: string }[]
): CommunityState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CommunityState;
      if (Array.isArray(parsed.channels) && parsed.channels.length > 0) return parsed;
    }
  } catch {
    // ignore storage parse failure
  }
  return buildInitialCommunity(students, businesses);
}

export function MessagesView() {
  const { currentUser, students, businesses, assignments, messages, sendMessage, markConversationRead } =
    useWaypoint();

  const [community, setCommunity] = useState<CommunityState>(() =>
    loadCommunity(students, businesses)
  );
  const [mode, setMode] = useState<'channel' | 'project'>('channel');
  const [communityTab, setCommunityTab] = useState<'chat' | 'reels'>('chat');
  const [activeChannelId, setActiveChannelId] = useState<string>('general');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [channelQuery, setChannelQuery] = useState('');

  const [showMembersPane, setShowMembersPane] = useState(true);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState('');
  const [showAttachmentInput, setShowAttachmentInput] = useState(false);
  const [mediaTrayOpen, setMediaTrayOpen] = useState(false);
  const [mediaTrayTab, setMediaTrayTab] = useState<'emoji' | 'gif' | 'sticker' | 'upload'>('emoji');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name?: string } | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [replyingTo, setReplyingTo] = useState<CommunityMessage | null>(null);
  const [emojiMenuFor, setEmojiMenuFor] = useState<string | null>(null);

  // Modals
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [customMemberName, setCustomMemberName] = useState('');
  const [customMemberRole, setCustomMemberRole] = useState<'Student' | 'Business'>('Student');
  const [customMemberSub, setCustomMemberSub] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Call overlay state
  const [callState, setCallState] = useState<{
    active: boolean;
    type: 'audio' | 'video';
    micOn: boolean;
    camOn: boolean;
    screenShare: boolean;
    seconds: number;
  }>({
    active: false,
    type: 'video',
    micOn: true,
    camOn: true,
    screenShare: false,
    seconds: 0,
  });

  const myAssignments = useMemo(
    () =>
      assignments.filter(
        (a) =>
          currentUser &&
          (currentUser.role === 'admin' ||
            a.studentId === currentUser.uid ||
            a.businessId === currentUser.uid)
      ),
    [assignments, currentUser]
  );

  // Persist community changes (strip large blob/video URLs to avoid localStorage quota errors)
  useEffect(() => {
    try {
      const safeState: CommunityState = {
        ...community,
        messages: community.messages.map((m) => {
          if (
            m.media &&
            (m.media.type === 'video' || m.media.type === 'image') &&
            (m.media.src.startsWith('blob:') || m.media.src.length > 180000)
          ) {
            return { ...m, media: undefined, attachmentName: m.media.name || m.attachmentName };
          }
          return m;
        }),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
    } catch {
      // ignore storage quota errors
    }
  }, [community]);

  // Call timer
  useEffect(() => {
    if (!callState.active) return;
    const id = window.setInterval(() => {
      setCallState((s) => ({ ...s, seconds: s.seconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState.active]);

  // Mark project thread read when selected
  useEffect(() => {
    if (mode === 'project' && selectedProjectId) {
      markConversationRead(selectedProjectId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedProjectId]);

  const activeChannel =
    community.channels.find((c) => c.id === activeChannelId) || community.channels[0];
  const activeAssignment =
    myAssignments.find((a) => a.id === selectedProjectId) || myAssignments[0];

  const channelMembers = useMemo(() => {
    if (!activeChannel) return [];
    const list = community.members.filter((m) => activeChannel.memberIds.includes(m.id));
    if (
      currentUser &&
      !list.some((m) => m.id === currentUser.uid)
    ) {
      return [
        {
          id: currentUser.uid,
          name: currentUser.displayName,
          role:
            currentUser.role === 'admin'
              ? ('Admin' as const)
              : currentUser.role === 'business'
              ? ('Business' as const)
              : ('Student' as const),
          subtitle: 'You',
          avatarUrl: currentUser.avatarUrl,
          online: true,
        },
        ...list,
      ];
    }
    return list;
  }, [activeChannel, community.members, currentUser]);

  const channelMessages = useMemo(
    () => community.messages.filter((m) => m.channelId === activeChannel?.id),
    [community.messages, activeChannel]
  );

  const projectMessages = useMemo(
    () => (activeAssignment ? messages.filter((m) => m.assignmentId === activeAssignment.id) : []),
    [messages, activeAssignment]
  );

  const filteredChannels = useMemo(() => {
    const q = channelQuery.trim().toLowerCase();
    if (!q) return community.channels;
    return community.channels.filter(
      (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [community.channels, channelQuery]);

  if (!currentUser) return null;

  const myRoleLabel: 'Student' | 'Business' | 'Admin' =
    currentUser.role === 'admin'
      ? 'Admin'
      : currentUser.role === 'business'
      ? 'Business'
      : 'Student';

  const inviteUrl = `https://waypoint.app/community/join/${activeChannel?.name || 'general'}-${
    activeChannel?.inviteCode || 'WP2026'
  }`;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    if (mode === 'project' && activeAssignment) {
      sendMessage(activeAssignment.id, text, attachment || undefined);
      setText('');
      setAttachment('');
      setShowAttachmentInput(false);
      return;
    }

    const newMsg: CommunityMessage = {
      id: `cm-${Date.now()}`,
      channelId: activeChannel.id,
      senderId: currentUser.uid,
      senderName: currentUser.displayName,
      senderRole: myRoleLabel,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      attachmentName: attachment.trim() || undefined,
      replyTo: replyingTo
        ? { senderName: replyingTo.senderName, text: replyingTo.text.slice(0, 72) }
        : undefined,
      reactions: {},
    };

    setCommunity((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));
    setText('');
    setAttachment('');
    setShowAttachmentInput(false);
    setReplyingTo(null);
    setMediaTrayOpen(false);
  };

  const sendMediaToActiveChannel = (media: CommunityMedia, captionText?: string) => {
    if (mode !== 'channel') {
      toast.info('Switch to a community group channel to send stickers, GIFs, or media.');
      return;
    }
    const newMsg: CommunityMessage = {
      id: `cm-media-${Date.now()}`,
      channelId: activeChannel.id, // Scoped strictly to selected group!
      senderId: currentUser.uid,
      senderName: currentUser.displayName,
      senderRole: myRoleLabel,
      text: captionText || '',
      createdAt: new Date().toISOString(),
      media,
      reactions: {},
    };
    setCommunity((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));
    setMediaTrayOpen(false);
    toast.success(`Sent to #${activeChannel.name}`);
  };

  const handleGroupFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      toast.error('Please pick a photo or video file.');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    sendMediaToActiveChannel({
      type: isVideo ? 'video' : 'image',
      src: objectUrl,
      name: file.name,
    });
    e.target.value = '';
  };

  const toggleReaction = (messageId: string, emoji: string) => {
    setCommunity((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        const current = m.reactions[emoji] || [];
        const hasMine = current.includes(currentUser.uid);
        const updated = hasMine
          ? current.filter((id) => id !== currentUser.uid)
          : [...current, currentUser.uid];
        const nextReactions = { ...m.reactions };
        if (updated.length === 0) delete nextReactions[emoji];
        else nextReactions[emoji] = updated;
        return { ...m, reactions: nextReactions };
      }),
    }));
    setEmojiMenuFor(null);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = newGroupName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-\s]/g, '')
      .replace(/\s+/g, '-');
    if (!slug) return;
    const ch: CommunityChannel = {
      id: `${slug}-${Date.now()}`,
      name: slug,
      description: newGroupDesc.trim() || 'Community group discussion',
      memberIds: [currentUser.uid, ...community.members.slice(0, 3).map((m) => m.id)],
      inviteCode: randomCode(6),
    };
    setCommunity((prev) => ({
      ...prev,
      channels: [...prev.channels, ch],
      messages: [
        ...prev.messages,
        {
          id: `cm-sys-${Date.now()}`,
          channelId: ch.id,
          senderId: currentUser.uid,
          senderName: currentUser.displayName,
          senderRole: myRoleLabel,
          text: `Created #${ch.name}. Invite members or start a call whenever you are ready!`,
          createdAt: new Date().toISOString(),
          reactions: {},
        },
      ],
    }));
    setActiveChannelId(ch.id);
    setMode('channel');
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupOpen(false);
    toast.success(`Group #${ch.name} created`);
  };

  const handleAddExistingMember = (member: CommunityMember) => {
    if (!activeChannel) return;
    if (activeChannel.memberIds.includes(member.id)) {
      toast.info(`${member.name} is already in #${activeChannel.name}`);
      return;
    }
    setCommunity((prev) => ({
      ...prev,
      channels: prev.channels.map((c) =>
        c.id === activeChannel.id ? { ...c, memberIds: [...c.memberIds, member.id] } : c
      ),
    }));
    toast.success(`Added ${member.name} to #${activeChannel.name}`);
  };

  const handleAddCustomMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMemberName.trim() || !activeChannel) return;
    const id = `ext-${Date.now()}`;
    const newMember: CommunityMember = {
      id,
      name: customMemberName.trim(),
      role: customMemberRole,
      subtitle: customMemberSub.trim() || 'Invited member',
      online: true,
    };
    setCommunity((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
      channels: prev.channels.map((c) =>
        c.id === activeChannel.id ? { ...c, memberIds: [...c.memberIds, id] } : c
      ),
    }));
    setCustomMemberName('');
    setCustomMemberSub('');
    toast.success(`${newMember.name} added to #${activeChannel.name}`);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // ignore clipboard restrictions
    }
    setInviteCopied(true);
    toast.success('Invite link copied');
    window.setTimeout(() => setInviteCopied(false), 1800);
  };

  const handleRegenerateInvite = () => {
    if (!activeChannel) return;
    setCommunity((prev) => ({
      ...prev,
      channels: prev.channels.map((c) =>
        c.id === activeChannel.id ? { ...c, inviteCode: randomCode(6) } : c
      ),
    }));
    toast.success('New invite link generated');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const nonMembers = community.members.filter(
    (m) => activeChannel && !activeChannel.memberIds.includes(m.id)
  );

  return (
    <div className="space-y-3">
      {/* Top Community Switcher: WhatsApp/Instagram Group Chat vs Reels */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full wp-glass gap-1">
          <button
            type="button"
            onClick={() => setCommunityTab('chat')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
              communityTab === 'chat'
                ? 'bg-primary text-primary-foreground wp-btn-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Hash className="w-3.5 h-3.5" />
            Group Chat
          </button>
          <button
            type="button"
            onClick={() => setCommunityTab('reels')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
              communityTab === 'reels'
                ? 'bg-primary text-primary-foreground wp-btn-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Film className="w-3.5 h-3.5" />
            Job Reels
          </button>
        </div>
        {communityTab === 'chat' && mode === 'channel' && (
          <p className="text-xs text-muted-foreground">
            Media sent here posts strictly to <span className="font-bold text-foreground">#{activeChannel?.name}</span>
          </p>
        )}
      </div>

      {communityTab === 'reels' ? (
        <CommunityReels />
      ) : (
      <div className="wp-glass-card rounded-3xl overflow-hidden grid lg:grid-cols-12 h-[calc(100vh-196px)] min-h-[520px] max-h-[760px]">
      {/* Left Sidebar: Channels + Project Threads */}
      <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border flex flex-col min-h-0 max-h-[210px] lg:max-h-none">
        <div className="p-3 border-b border-border space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-foreground">Community Chat</h2>
            <button
              type="button"
              onClick={() => setNewGroupOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-elevated hover:bg-elevated-hover px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
              title="Create group channel"
            >
              <Plus className="w-3 h-3" />
              Group
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-subtle-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              placeholder="Filter channels..."
              className="w-full rounded-full bg-input-bg border border-border pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-border-strong"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {/* Group Channels */}
          <div>
            <p className="px-2.5 pb-1 text-[10px] font-semibold text-subtle-foreground">
              Channels ({filteredChannels.length})
            </p>
            <div className="space-y-0.5">
              {filteredChannels.map((ch) => {
                const active = mode === 'channel' && activeChannel?.id === ch.id;
                const count = community.messages.filter((m) => m.channelId === ch.id).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setMode('channel');
                      setActiveChannelId(ch.id);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-all cursor-pointer',
                      active
                        ? 'bg-selected-bg text-selected-fg font-semibold wp-btn-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary/70'
                    )}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Hash className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{ch.name}</span>
                    </span>
                    <span
                      className={cn(
                        'font-mono tabular-nums text-[10px]',
                        active ? 'opacity-80' : 'text-subtle-foreground'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Private Project Threads */}
          {myAssignments.length > 0 && (
            <div>
              <p className="px-2.5 pb-1 text-[10px] font-semibold text-subtle-foreground">
                Project Threads ({myAssignments.length})
              </p>
              <div className="space-y-0.5">
                {myAssignments.map((asg) => {
                  const convMsgs = messages.filter((m) => m.assignmentId === asg.id);
                  const unread = convMsgs.filter((m) => !m.readBy.includes(currentUser.uid)).length;
                  const counterpart =
                    currentUser.uid === asg.studentId ? asg.businessName : asg.studentName;
                  const active = mode === 'project' && activeAssignment?.id === asg.id;
                  return (
                    <button
                      key={asg.id}
                      type="button"
                      onClick={() => {
                        setMode('project');
                        setSelectedProjectId(asg.id);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-all cursor-pointer',
                        active
                          ? 'bg-selected-bg text-selected-fg font-semibold wp-btn-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary/70'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{counterpart}</p>
                        <p className={cn('text-[10px] truncate', active ? 'opacity-75' : 'text-subtle-foreground')}>
                          {asg.projectTitle}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground font-semibold">
                          {unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Group Chat Stream */}
      <div
        className={cn(
          'flex flex-col min-h-0 bg-background/40',
          showMembersPane && mode === 'channel' ? 'lg:col-span-6' : 'lg:col-span-9'
        )}
      >
        {/* Chat Header */}
        <div className="px-4 py-2.5 border-b border-border bg-surface/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {mode === 'channel' && <Hash className="w-4 h-4 text-muted-foreground shrink-0" />}
              <h3 className="text-sm font-semibold text-foreground truncate">
                {mode === 'channel' ? activeChannel?.name : activeAssignment?.projectTitle}
              </h3>
            </div>
            <p className="text-[11px] text-subtle-foreground truncate">
              {mode === 'channel'
                ? `${channelMembers.length} members · ${activeChannel?.description}`
                : `${activeAssignment?.studentName} · ${activeAssignment?.businessName}`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {mode === 'channel' && (
              <>
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(true)}
                  className="wp-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:border-border-strong transition-all cursor-pointer"
                  title="Add members"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="wp-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:border-border-strong transition-all cursor-pointer"
                  title="Invite link"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Invite</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                setCallState({
                  active: true,
                  type: 'audio',
                  micOn: true,
                  camOn: false,
                  screenShare: false,
                  seconds: 0,
                })
              }
              className="wp-glass p-1.5 rounded-full text-foreground hover:border-border-strong transition-all cursor-pointer"
              aria-label="Start audio call"
              title="Start audio call"
            >
              <Phone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCallState({
                  active: true,
                  type: 'video',
                  micOn: true,
                  camOn: true,
                  screenShare: false,
                  seconds: 0,
                })
              }
              className="p-1.5 rounded-full bg-primary text-primary-foreground wp-btn-primary transition-all cursor-pointer"
              aria-label="Start video call"
              title="Start video call"
            >
              <Video className="w-3.5 h-3.5" />
            </button>
            {mode === 'channel' && (
              <button
                type="button"
                onClick={() => setShowMembersPane((v) => !v)}
                className={cn(
                  'wp-glass p-1.5 rounded-full transition-all cursor-pointer',
                  showMembersPane ? 'text-foreground border-border-strong' : 'text-muted-foreground'
                )}
                aria-label="Toggle members list"
                title="Toggle members list"
              >
                <Users className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {mode === 'channel' ? (
            channelMessages.length === 0 ? (
              <p className="text-xs text-subtle-foreground text-center py-10">
                No messages in #{activeChannel?.name} yet. Start the conversation below!
              </p>
            ) : (
              channelMessages.map((msg) => {
                const mine = msg.senderId === currentUser.uid;
                const member = community.members.find((m) => m.id === msg.senderId);
                return (
                  <div
                    key={msg.id}
                    className={cn('group flex gap-2.5 items-start', mine && 'flex-row-reverse')}
                  >
                    <ImageWithFallback
                      src={mine ? currentUser.avatarUrl : member?.avatarUrl}
                      alt={msg.senderName}
                      className="w-8 h-8 rounded-full shrink-0 text-[10px] mt-0.5"
                      fallbackLabel={msg.senderName}
                    />
                    <div className={cn('max-w-[78%] flex flex-col', mine ? 'items-end' : 'items-start')}>
                      <div className="flex items-center gap-1.5 text-[11px] text-subtle-foreground mb-1">
                        <span className="font-semibold text-foreground">{msg.senderName}</span>
                        <span>·</span>
                        <span>{msg.senderRole}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(msg.createdAt)}</span>
                      </div>

                      {msg.replyTo && (
                        <div className="mb-1 px-2.5 py-1 rounded-xl bg-elevated/70 border border-border text-[11px] text-muted-foreground max-w-full truncate">
                          Replying to <span className="font-semibold">{msg.replyTo.senderName}</span>: “
                          {msg.replyTo.text}”
                        </div>
                      )}

                      <div
                        className={cn(
                          'rounded-2xl text-sm leading-relaxed relative overflow-hidden',
                          msg.media?.type === 'sticker'
                            ? 'bg-transparent p-0'
                            : mine
                              ? 'bg-primary text-primary-foreground wp-btn-primary rounded-tr-sm px-3.5 py-2'
                              : 'wp-glass-card text-card-foreground rounded-tl-sm px-3.5 py-2'
                        )}
                      >
                        {msg.media?.type === 'image' && (
                          <button
                            type="button"
                            onClick={() => setLightboxImage({ src: msg.media!.src, name: msg.media!.name })}
                            className="block rounded-xl overflow-hidden mb-1.5 cursor-pointer"
                          >
                            <img
                              src={msg.media.src}
                              alt={msg.media.name || 'Shared photo'}
                              className="max-w-[260px] max-h-[220px] object-cover rounded-xl"
                            />
                          </button>
                        )}
                        {msg.media?.type === 'video' && (
                          <video
                            src={msg.media.src}
                            controls
                            playsInline
                            className="max-w-[270px] max-h-[220px] rounded-xl mb-1.5 bg-black"
                          />
                        )}
                        {msg.media?.type === 'gif' && (
                          <div
                            className={cn(
                              'w-[190px] h-[112px] rounded-xl bg-gradient-to-br text-white flex flex-col items-center justify-center gap-1 shadow-inner wp-gif-shimmer',
                              msg.media.accent || 'from-sky-500 to-indigo-600'
                            )}
                          >
                            <span
                              className={cn(
                                'text-3xl font-extrabold',
                                msg.media.anim === 'bounce' ? 'wp-gif-bounce' : 'wp-gif-pulse'
                              )}
                            >
                              {msg.media.src}
                            </span>
                            <span className="text-[11px] font-black tracking-widest uppercase">
                              {msg.media.label}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/35 font-mono">
                              GIF
                            </span>
                          </div>
                        )}
                        {msg.media?.type === 'sticker' && (
                          <div
                            className={cn(
                              'px-5 py-3.5 rounded-3xl shadow-lg flex flex-col items-center gap-1 wp-gif-pulse',
                              msg.media.accent || 'bg-primary text-primary-foreground'
                            )}
                          >
                            <span className="text-4xl leading-none">{msg.media.src}</span>
                            <span className="text-[11px] font-black tracking-wider uppercase">
                              {msg.media.label}
                            </span>
                          </div>
                        )}
                        {msg.text && <p>{msg.text}</p>}
                        {msg.attachmentName && (
                          <p className="mt-1 text-[11px] inline-flex items-center gap-1 opacity-80">
                            <Paperclip className="w-3 h-3" />
                            {msg.attachmentName}
                          </p>
                        )}
                        {mine && msg.media?.type !== 'sticker' && (
                          <div className="mt-1 flex justify-end">
                            <CheckCheck className="w-3.5 h-3.5 opacity-75" />
                          </div>
                        )}
                      </div>

                      {/* Reactions + Quick Actions */}
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {Object.entries(msg.reactions).map(([emoji, users]) => {
                          const reacted = users.includes(currentUser.uid);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => toggleReaction(msg.id, emoji)}
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer',
                                reacted
                                  ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold'
                                  : 'bg-surface/70 text-foreground border-border hover:border-border-strong'
                              )}
                            >
                              <span>{emoji}</span>
                              <span className="font-mono tabular-nums">{users.length}</span>
                            </button>
                          );
                        })}

                        <div className="relative inline-flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() =>
                              setEmojiMenuFor(emojiMenuFor === msg.id ? null : msg.id)
                            }
                            className="p-1 rounded-full text-subtle-foreground hover:text-foreground hover:bg-elevated cursor-pointer"
                            aria-label="React"
                          >
                            <Smile className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingTo(msg)}
                            className="p-1 rounded-full text-subtle-foreground hover:text-foreground hover:bg-elevated cursor-pointer"
                            aria-label="Reply"
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </button>

                          {emojiMenuFor === msg.id && (
                            <div className="wp-pop-in wp-glass-strong absolute bottom-7 left-0 z-20 flex items-center gap-1 rounded-full px-2 py-1">
                              {QUICK_EMOJIS.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => toggleReaction(msg.id, em)}
                                  className="px-1.5 py-0.5 rounded-full hover:bg-elevated text-sm cursor-pointer transition-transform hover:scale-110"
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : projectMessages.length === 0 ? (
            <p className="text-xs text-subtle-foreground text-center py-10">
              No messages in this project thread yet.
            </p>
          ) : (
            projectMessages.map((msg) => {
              const mine = msg.senderId === currentUser.uid;
              return (
                <div
                  key={msg.id}
                  className={mine ? 'flex flex-col items-end' : 'flex flex-col items-start'}
                >
                  <p className="text-[11px] text-subtle-foreground mb-1">
                    {msg.senderName} · {formatRelativeTime(msg.createdAt)}
                  </p>
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
                      mine
                        ? 'bg-primary text-primary-foreground wp-btn-primary rounded-tr-sm'
                        : 'wp-glass-card text-card-foreground rounded-tl-sm'
                    )}
                  >
                    <p>{msg.text}</p>
                    {msg.attachmentName && (
                      <p className="mt-1 text-[11px] inline-flex items-center gap-1 opacity-80">
                        <Paperclip className="w-3 h-3" />
                        {msg.attachmentName}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer with WhatsApp/Instagram Emoji, GIF, Sticker, Photo & Video Tray */}
        <form onSubmit={handleSend} className="relative p-3 border-t border-border bg-surface/65 backdrop-blur-md space-y-2">
          <input
            ref={mediaInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleGroupFileUpload}
            className="hidden"
          />

          {mediaTrayOpen && mode === 'channel' && (
            <div className="wp-pop-in wp-glass-strong rounded-2xl p-3 space-y-3 border border-border-strong">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'emoji', label: 'Emoji', icon: Smile },
                      { id: 'gif', label: 'GIFs', icon: Sparkles },
                      { id: 'sticker', label: 'Stickers', icon: Sparkles },
                      { id: 'upload', label: 'Photo/Video', icon: ImageIcon },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMediaTrayTab(t.id)}
                      className={cn(
                        'rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer',
                        mediaTrayTab === t.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-elevated text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setMediaTrayOpen(false)}
                  className="p-1 rounded-full text-subtle-foreground hover:text-foreground cursor-pointer"
                  aria-label="Close media tray"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {mediaTrayTab === 'emoji' && (
                <div className="grid grid-cols-8 gap-1">
                  {PICKER_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setText((prev) => prev + em)}
                      className="py-1.5 rounded-xl hover:bg-elevated text-lg transition-transform hover:scale-115 cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {mediaTrayTab === 'gif' && (
                <div className="grid grid-cols-3 gap-2">
                  {LOCAL_GIFS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        sendMediaToActiveChannel({
                          type: 'gif',
                          src: g.emoji,
                          label: g.label,
                          accent: g.accent,
                          anim: g.anim,
                        })
                      }
                      className={cn(
                        'h-20 rounded-xl bg-gradient-to-br text-white flex flex-col items-center justify-center gap-0.5 hover:scale-[1.03] transition-transform cursor-pointer wp-gif-shimmer',
                        g.accent
                      )}
                    >
                      <span className="text-xl font-bold">{g.emoji}</span>
                      <span className="text-[10px] font-black tracking-wider">{g.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {mediaTrayTab === 'sticker' && (
                <div className="grid grid-cols-3 gap-2">
                  {LOCAL_STICKERS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        sendMediaToActiveChannel({
                          type: 'sticker',
                          src: st.emoji,
                          label: st.label,
                          accent: st.accent,
                        })
                      }
                      className={cn(
                        'h-20 rounded-2xl flex flex-col items-center justify-center gap-1 shadow-sm hover:scale-[1.04] transition-transform cursor-pointer',
                        st.accent
                      )}
                    >
                      <span className="text-2xl leading-none">{st.emoji}</span>
                      <span className="text-[10px] font-black tracking-wider">{st.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {mediaTrayTab === 'upload' && (
                <div className="space-y-2 text-center py-2">
                  <p className="text-xs text-muted-foreground">
                    Shares strictly inside <span className="font-bold text-foreground">#{activeChannel?.name}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong bg-surface hover:bg-surface-secondary py-4 text-xs font-bold text-foreground cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Pick Photo or Video for #{activeChannel?.name}
                  </button>
                </div>
              )}
            </div>
          )}

          {replyingTo && mode === 'channel' && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-elevated text-xs text-muted-foreground">
              <span className="truncate">
                Replying to <span className="font-semibold text-foreground">{replyingTo.senderName}</span>:{' '}
                {replyingTo.text}
              </span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="p-0.5 hover:text-foreground cursor-pointer"
                aria-label="Cancel reply"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showAttachmentInput && (
            <Input
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              placeholder="Attachment filename (e.g. wireframe-v2.fig)"
              className="text-xs py-1.5"
            />
          )}

          <div className="flex items-center gap-1.5 sm:gap-2">
            {mode === 'channel' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMediaTrayTab('emoji');
                    setMediaTrayOpen((v) => !v);
                  }}
                  className={cn(
                    'wp-glass p-2 rounded-full transition-colors cursor-pointer shrink-0',
                    mediaTrayOpen ? 'text-primary border-border-strong' : 'text-muted-foreground hover:text-foreground'
                  )}
                  aria-label="Emoji, GIFs & Stickers"
                  title="Emoji, GIFs & Stickers"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  className="wp-glass p-2 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                  aria-label="Send photo or video"
                  title={`Send photo or video to #${activeChannel?.name || 'group'}`}
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAttachmentInput((v) => !v)}
              className="wp-glass p-2 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0 hidden sm:flex"
              aria-label="Attach file"
              title="Attach file name"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'channel'
                  ? `Message #${activeChannel?.name || 'general'}...`
                  : 'Write to project thread...'
              }
              className="flex-1 rounded-full"
            />
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Right Sidebar: Community Members */}
      {showMembersPane && mode === 'channel' && (
        <aside className="hidden lg:flex lg:col-span-3 border-l border-border flex-col min-h-0 bg-surface/40">
          <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Members ({channelMembers.length})
            </span>
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="text-[11px] text-link hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <UserPlus className="w-3 h-3" />
              Add
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {channelMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-surface-secondary/70 transition-colors"
              >
                <div className="relative shrink-0">
                  <ImageWithFallback
                    src={member.avatarUrl}
                    alt={member.name}
                    className="w-8 h-8 rounded-full text-[10px]"
                    fallbackLabel={member.name}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">{member.name}</p>
                  <p className="text-[10px] text-subtle-foreground truncate">
                    {member.role} · {member.online ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-border space-y-2">
            <Button variant="outline" size="sm" className="w-full" onClick={() => setInviteOpen(true)}>
              <Link2 className="w-3.5 h-3.5" />
              Copy Invite Link
            </Button>
          </div>
        </aside>
      )}
      </div>
      )}

      {/* Lightbox Modal for shared group photos */}
      <Modal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name || 'Shared Photo'}
        maxWidth="max-w-2xl"
      >
        {lightboxImage && (
          <img
            src={lightboxImage.src}
            alt={lightboxImage.name || 'Preview'}
            className="w-full max-h-[70vh] object-contain rounded-2xl bg-black"
          />
        )}
      </Modal>

      {/* Create Group Modal */}
      <Modal
        open={newGroupOpen}
        onClose={() => setNewGroupOpen(false)}
        title="Create Community Group"
        description="Start a dedicated group chat channel for a skill, project, or cohort."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <Label>Channel name</Label>
            <Input
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="e.g. mobile-builders"
              required
            />
          </div>
          <div>
            <Label>Description</Label>
            <Input
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              placeholder="What should members share in this group?"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setNewGroupOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Create Group
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Members Modal */}
      <Modal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title={`Add Members to #${activeChannel?.name || 'general'}`}
        description="Select members from WAYPOINT or add someone by name."
      >
        <div className="space-y-4">
          {nonMembers.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">Available platform members</p>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {nonMembers.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-card/70"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-card-foreground truncate">{m.name}</p>
                      <p className="text-[11px] text-subtle-foreground truncate">
                        {m.role} · {m.subtitle}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleAddExistingMember(m)}>
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleAddCustomMember} className="space-y-3 pt-3 border-t border-border">
            <p className="text-xs font-semibold text-foreground">Invite someone new</p>
            <Input
              value={customMemberName}
              onChange={(e) => setCustomMemberName(e.target.value)}
              placeholder="Full name"
              required
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={customMemberRole}
                onChange={(e) => setCustomMemberRole(e.target.value as 'Student' | 'Business')}
                className="rounded-xl bg-input-bg border border-border px-3 py-2 text-xs text-foreground focus:outline-none"
              >
                <option value="Student">Student</option>
                <option value="Business">Business</option>
              </select>
              <Input
                value={customMemberSub}
                onChange={(e) => setCustomMemberSub(e.target.value)}
                placeholder="College or company"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setAddMemberOpen(false)}>
                Done
              </Button>
              <Button type="submit" size="sm">
                <UserPlus className="w-3.5 h-3.5" />
                Add to Channel
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Invite Link Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite to #${activeChannel?.name || 'general'}`}
        description="Share this invite link so students and businesses can join directly."
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-full border border-border bg-input-bg px-4 py-2">
            <Link2 className="w-4 h-4 text-subtle-foreground shrink-0" />
            <span className="font-mono text-xs text-foreground truncate flex-1">{inviteUrl}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={handleRegenerateInvite}>
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate Link
            </Button>
            <Button size="sm" onClick={handleCopyInvite}>
              {inviteCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {inviteCopied ? 'Copied!' : 'Copy Invite Link'}
            </Button>
          </div>
          <p className="text-[11px] text-subtle-foreground">
            Demo link preview — copy and share with teammates inside this workspace session.
          </p>
        </div>
      </Modal>

      {/* Audio / Video Call Room Overlay */}
      <Modal
        open={callState.active}
        onClose={() => setCallState((s) => ({ ...s, active: false }))}
        title={`${callState.type === 'video' ? 'Video' : 'Audio'} Call · ${
          mode === 'channel' ? `#${activeChannel?.name}` : activeAssignment?.projectTitle
        }`}
        description={`Demo room preview · ${formatTimer(callState.seconds)} elapsed · ${Math.min(
          4,
          channelMembers.length || 2
        )} participants`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {(channelMembers.length > 0 ? channelMembers : [
              { id: currentUser.uid, name: currentUser.displayName, role: myRoleLabel, subtitle: 'You', online: true },
            ]).slice(0, 4).map((m, idx) => (
              <div
                key={m.id}
                className={cn(
                  'wp-glass-card rounded-2xl p-5 flex flex-col items-center justify-center gap-2 min-h-[140px]',
                  idx === 0 && callState.micOn && 'ring-2 ring-primary'
                )}
              >
                <ImageWithFallback
                  src={m.id === currentUser.uid ? currentUser.avatarUrl : m.avatarUrl}
                  alt={m.name}
                  className="w-14 h-14 rounded-full text-base"
                  fallbackLabel={m.name}
                />
                <div className="text-center">
                  <p className="text-xs font-semibold text-card-foreground">{m.name}</p>
                  <p className="text-[10px] text-subtle-foreground">
                    {idx === 0
                      ? `${callState.micOn ? 'Mic on' : 'Muted'} · ${callState.camOn ? 'Camera on' : 'Camera off'}`
                      : m.role}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              variant={callState.micOn ? 'secondary' : 'danger'}
              size="sm"
              onClick={() => setCallState((s) => ({ ...s, micOn: !s.micOn }))}
            >
              {callState.micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              {callState.micOn ? 'Mute' : 'Unmute'}
            </Button>
            <Button
              variant={callState.camOn ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setCallState((s) => ({ ...s, camOn: !s.camOn, type: s.camOn ? 'audio' : 'video' }))}
            >
              {callState.camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              {callState.camOn ? 'Stop Video' : 'Start Video'}
            </Button>
            <Button
              variant={callState.screenShare ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setCallState((s) => ({ ...s, screenShare: !s.screenShare }));
                toast.info(callState.screenShare ? 'Screen share stopped' : 'Screen sharing preview active');
              }}
            >
              <MonitorUp className="w-4 h-4" />
              {callState.screenShare ? 'Sharing' : 'Share Screen'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyInvite}>
              <Link2 className="w-4 h-4" />
              Invite
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setCallState((s) => ({ ...s, active: false }))}
            >
              <PhoneOff className="w-4 h-4" />
              Leave Call
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
