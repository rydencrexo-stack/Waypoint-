import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Heart,
  MessageCircle,
  Play,
  Plus,
  Send,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BUSINESS_WORKSPACE_IMAGE,
  HERO_IMAGE,
  STUDENT_AVATAR_1,
  STUDENT_AVATAR_2,
  STUDENT_AVATAR_3,
} from '../data/seedData';
import { useWaypoint } from '../services/dataStore';
import { cn, formatCurrency } from '../lib/utils';
import { Button, ImageWithFallback, Input, Label, Modal, Textarea } from './ui/Primitives';

interface ReelComment {
  id: string;
  author: string;
  text: string;
  time: string;
}

interface JobReel {
  id: string;
  title: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar?: string;
  category: string;
  budget: number;
  caption: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  gradient: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  comments: ReelComment[];
}

const INITIAL_REELS: JobReel[] = [
  {
    id: 'reel-1',
    title: '60s Fintech Launch Film Edit',
    creatorName: 'Harbor Health Studio',
    creatorHandle: '@harborstudio',
    creatorAvatar: BUSINESS_WORKSPACE_IMAGE,
    category: 'Video Editing',
    budget: 18500,
    caption:
      'Looking for a student editor to turn raw screen captures + founder VO into a crisp 60-second LinkedIn launch cut with kinetic captions.',
    mediaType: 'image',
    mediaUrl: HERO_IMAGE,
    gradient: 'from-black/25 via-transparent to-black/85',
    likes: 128,
    liked: false,
    saved: false,
    comments: [
      { id: 'rc-1', author: 'Ananya Nair', text: 'Sent my motion showreel link in #general!', time: '14m ago' },
      { id: 'rc-2', author: 'Rohan Kulkarni', text: 'Can deliver 4K master + 9:16 cutdown in 5 days.', time: '6m ago' },
    ],
  },
  {
    id: 'reel-2',
    title: 'Dark-Mode SaaS UI Motion Pack',
    creatorName: 'Ananya Nair',
    creatorHandle: '@ananya.design',
    creatorAvatar: STUDENT_AVATAR_2,
    category: 'UI/UX & Motion',
    budget: 24000,
    caption:
      'Before & after breakdown of our Figma component token kit + subtle micro-interactions built for a Bengaluru fintech team.',
    mediaType: 'image',
    mediaUrl: BUSINESS_WORKSPACE_IMAGE,
    gradient: 'from-black/30 via-transparent to-black/85',
    likes: 214,
    liked: true,
    saved: true,
    comments: [
      { id: 'rc-3', author: 'Northline Labs', text: 'Super crisp typography hierarchy. DMing for our Q1 sprint!', time: '1h ago' },
    ],
  },
  {
    id: 'reel-3',
    title: 'React Warehouse Scanner Demo',
    creatorName: 'Aarav Mehta',
    creatorHandle: '@aarav.build',
    creatorAvatar: STUDENT_AVATAR_1,
    category: 'Development',
    budget: 32000,
    caption:
      'Instant SKU search under 40ms across 5,000 inventory records, offline queue sync, and tablet-friendly keyboard controls.',
    mediaType: 'image',
    mediaUrl: STUDENT_AVATAR_1,
    gradient: 'from-black/20 via-transparent to-black/88',
    likes: 186,
    liked: false,
    saved: false,
    comments: [
      { id: 'rc-4', author: 'Vektor Pay', text: 'Clean mobile responsiveness!', time: '2h ago' },
    ],
  },
  {
    id: 'reel-4',
    title: 'Cohort Retention Storyboard',
    creatorName: 'Kenji Takahashi',
    creatorHandle: '@kenji.data',
    creatorAvatar: STUDENT_AVATAR_3,
    category: 'Data Analysis',
    budget: 14500,
    caption:
      'Turning 18 months of messy SaaS churn CSV logs into a 3-slide executive briefing with reproducible Python charts.',
    mediaType: 'image',
    mediaUrl: STUDENT_AVATAR_3,
    gradient: 'from-black/25 via-transparent to-black/88',
    likes: 97,
    liked: false,
    saved: false,
    comments: [],
  },
];

export function CommunityReels() {
  const { currentUser } = useWaypoint();
  const [reels, setReels] = useState<JobReel[]>(INITIAL_REELS);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Video Editing');
  const [newBudget, setNewBudget] = useState('15000');
  const [newCaption, setNewCaption] = useState('');
  const [newMediaType, setNewMediaType] = useState<'image' | 'video'>('image');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaName, setNewMediaName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const activeCommentReel = reels.find((r) => r.id === activeCommentReelId) || null;

  const toggleLike = (id: string) => {
    setReels((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, liked: !r.liked, likes: r.liked ? r.likes - 1 : r.likes + 1 }
          : r
      )
    );
  };

  const toggleSave = (id: string) => {
    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = !r.saved;
        toast.success(next ? 'Saved reel to bookmarks' : 'Removed from saved');
        return { ...r, saved: next };
      })
    );
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentReel || !commentInput.trim()) return;
    const text = commentInput.trim();
    setReels((prev) =>
      prev.map((r) =>
        r.id === activeCommentReel.id
          ? {
              ...r,
              comments: [
                ...r.comments,
                {
                  id: `rc-${Date.now()}`,
                  author: currentUser?.displayName || 'You',
                  text,
                  time: 'Just now',
                },
              ],
            }
          : r
      )
    );
    setCommentInput('');
  };

  const handlePickReelMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setNewMediaType(file.type.startsWith('video/') ? 'video' : 'image');
    setNewMediaUrl(url);
    setNewMediaName(file.name);
  };

  const handleCreateReel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: JobReel = {
      id: `reel-${Date.now()}`,
      title: newTitle.trim(),
      creatorName: currentUser?.displayName || 'Creator',
      creatorHandle: `@${(currentUser?.displayName || 'member').toLowerCase().replace(/\s+/g, '.')}`,
      creatorAvatar: currentUser?.avatarUrl,
      category: newCategory,
      budget: Math.max(0, Number(newBudget) || 0),
      caption: newCaption.trim() || 'New job edit reel posted to the WAYPOINT community feed.',
      mediaType: newMediaUrl ? newMediaType : 'image',
      mediaUrl: newMediaUrl || HERO_IMAGE,
      gradient: 'from-black/25 via-transparent to-black/88',
      likes: 1,
      liked: true,
      saved: false,
      comments: [],
    };
    setReels((prev) => [created, ...prev]);
    setUploadOpen(false);
    setNewTitle('');
    setNewCaption('');
    setNewMediaUrl('');
    setNewMediaName('');
    toast.success('Reel published to feed');
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Floating top control bar */}
      <div className="w-full max-w-[440px] flex items-center justify-between gap-2 mb-3">
        <p className="text-xs font-medium text-muted-foreground">
          Scroll vertically to explore job edit reels
        </p>
        <Button size="sm" onClick={() => setUploadOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Post Reel
        </Button>
      </div>

      {/* Vertical Snap Scroll Feed (Instagram Reels style) */}
      <div className="w-full max-w-[440px] h-[calc(100vh-235px)] min-h-[500px] max-h-[700px] overflow-y-auto snap-y snap-mandatory space-y-5 pr-0.5 wp-no-scrollbar">
        {reels.map((reel) => (
          <article
            key={reel.id}
            className="relative h-full w-full snap-start shrink-0 rounded-[32px] overflow-hidden border border-border-strong bg-black shadow-2xl select-none"
          >
            {/* Background Media */}
            {reel.mediaType === 'video' ? (
              <video
                src={reel.mediaUrl}
                controls
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={reel.mediaUrl}
                alt={reel.title}
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            )}

            {/* Cinematic vignette overlay */}
            <div
              className={cn(
                'pointer-events-none absolute inset-0 bg-gradient-to-b',
                reel.gradient
              )}
            />

            {/* Top tag overlay */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                <Play className="w-3 h-3 fill-white" />
                {reel.category}
              </span>
              <span className="rounded-full bg-white text-black px-3 py-1 text-xs font-extrabold font-mono shadow-md">
                {formatCurrency(reel.budget)}
              </span>
            </div>

            {/* Right-side Instagram-style vertical action rail */}
            <div className="absolute right-3.5 bottom-24 flex flex-col items-center gap-4 text-white">
              <button
                type="button"
                onClick={() => toggleLike(reel.id)}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Like reel"
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center border transition-all group-active:scale-90',
                    reel.liked
                      ? 'bg-rose-500 border-rose-400 text-white'
                      : 'bg-black/45 border-white/20 text-white hover:bg-black/65'
                  )}
                >
                  <Heart className={cn('w-5 h-5', reel.liked && 'fill-white')} />
                </div>
                <span className="text-[11px] font-bold drop-shadow">{reel.likes}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCommentReelId(reel.id)}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Comments"
              >
                <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-all group-active:scale-90">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold drop-shadow">{reel.comments.length}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleSave(reel.id)}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Save reel"
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center border transition-all group-active:scale-90',
                    reel.saved
                      ? 'bg-white text-black border-white'
                      : 'bg-black/45 border-white/20 text-white hover:bg-black/65'
                  )}
                >
                  <Bookmark className={cn('w-5 h-5', reel.saved && 'fill-black')} />
                </div>
                <span className="text-[11px] font-bold drop-shadow">Save</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`https://waypoint.app/reels/${reel.id}`);
                  toast.success('Reel link copied');
                }}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                aria-label="Share reel"
              >
                <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/65 transition-all group-active:scale-90">
                  <Share2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold drop-shadow">Share</span>
              </button>
            </div>

            {/* Bottom Creator & Brief Info */}
            <div className="absolute left-4 right-18 bottom-4 text-white space-y-2.5">
              <div className="flex items-center gap-2.5">
                <ImageWithFallback
                  src={reel.creatorAvatar}
                  alt={reel.creatorName}
                  className="w-9 h-9 rounded-full border border-white/40 text-xs"
                  fallbackLabel={reel.creatorName}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight truncate">{reel.creatorName}</p>
                  <p className="text-[11px] text-white/75 truncate">{reel.creatorHandle}</p>
                </div>
              </div>
              <h3 className="text-lg font-extrabold tracking-tight leading-snug">{reel.title}</h3>
              <p className="text-xs leading-relaxed text-white/85 line-clamp-2">{reel.caption}</p>
              <button
                type="button"
                onClick={() => toast.success(`Interest sent to ${reel.creatorName} for "${reel.title}"`)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-black px-4 py-2 text-xs font-extrabold hover:bg-white/90 transition-all cursor-pointer active:scale-95"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Interested · Pitch Edit
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Comments Drawer Modal */}
      <Modal
        open={Boolean(activeCommentReel)}
        onClose={() => setActiveCommentReelId(null)}
        title={`Comments · ${activeCommentReel?.title || ''}`}
      >
        <div className="space-y-4">
          <div className="space-y-3 max-h-[260px] overflow-y-auto">
            {activeCommentReel && activeCommentReel.comments.length === 0 ? (
              <p className="text-xs text-subtle-foreground text-center py-6">
                No comments yet. Drop your pitch or feedback!
              </p>
            ) : (
              activeCommentReel?.comments.map((c) => (
                <div key={c.id} className="rounded-2xl bg-surface border border-border p-3 text-xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-foreground">{c.author}</span>
                    <span className="text-subtle-foreground">{c.time}</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{c.text}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-2 border-t border-border">
            <Input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Write a comment or pitch..."
              className="flex-1 rounded-full"
            />
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      </Modal>

      {/* Post New Job Edit Reel Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Post a Job Edit Reel"
        description="Upload a short video or image preview to showcase your edit or project brief."
      >
        <form onSubmit={handleCreateReel} className="space-y-4">
          <div>
            <Label>Reel title</Label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. 45s SaaS Teaser Motion Cut"
              required
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
            </div>
            <div>
              <Label>Budget (INR ₹)</Label>
              <Input type="number" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Caption / brief</Label>
            <Textarea
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Describe the edit style, timeline, or deliverables..."
            />
          </div>
          <div>
            <Label>Video or photo preview</Label>
            <input
              ref={fileRef}
              type="file"
              accept="video/*,image/*"
              onChange={handlePickReelMedia}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong bg-surface/60 hover:bg-surface-secondary py-4 text-xs font-semibold text-foreground cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4" />
              {newMediaName ? `Selected: ${newMediaName}` : 'Choose Video or Photo from device'}
            </button>
            {newMediaUrl && (
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Ready ({newMediaType})</span>
                <button
                  type="button"
                  onClick={() => {
                    setNewMediaUrl('');
                    setNewMediaName('');
                  }}
                  className="inline-flex items-center gap-1 text-destructive cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Publish Reel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
