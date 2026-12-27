import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronRight,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  User,
  UserCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWaypoint } from '../services/dataStore';
import type { UserAccount } from '../types/waypoint';
import { cn, formatRelativeTime } from '../lib/utils';
import { WaypointLogo } from './ui/WaypointLogo';
<<<<<<< HEAD
import { SidebarIcon } from './ui/SidebarIcons';
=======
>>>>>>> origin/main
import { ImageWithFallback } from './ui/Primitives';
import { ThemeMenuButton } from './ui/ThemeSwitcher';
import { CommandSearchModal, SearchTriggerButton } from './ui/CommandSearch';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
<<<<<<< HEAD
  group?: string;
=======
>>>>>>> origin/main
}

interface DashboardShellProps {
  user: UserAccount;
  roleLabel: string;
  navItems: NavItem[];
  activeView: string;
  onSelectView: (viewId: string) => void;
  title: string;
  headerAction?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}

export function DashboardShell({
  user,
  roleLabel,
  navItems,
  activeView,
  onSelectView,
  title,
  headerAction,
  onLogout,
  children,
}: DashboardShellProps) {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    connectionStatus,
    dbError,
    retrySync,
    clearDbError,
  } = useWaypoint();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [accountFlyoutOpen, setAccountFlyoutOpen] = useState(false);
  const profileBtnRef = useRef<HTMLButtonElement>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ bottom: number; left: number }>({
    bottom: 72,
    left: 12,
  });

  const userNotifs = notifications.filter((n) => n.userId === user.uid);
  const unreadCount = userNotifs.filter((n) => !n.read).length;

  const hasProfileView = navItems.some((i) => i.id === 'profile');
  const hasSettingsView = navItems.some((i) => i.id === 'settings');

  const toggleProfileMenu = () => {
    if (!profileMenuOpen && profileBtnRef.current) {
      const rect = profileBtnRef.current.getBoundingClientRect();
      setMenuAnchor({
        bottom: Math.max(12, window.innerHeight - rect.top + 8),
        left: Math.max(10, Math.min(rect.left, window.innerWidth - 260)),
      });
    }
    setProfileMenuOpen((v) => !v);
    setAccountFlyoutOpen(false);
  };

  // Global Cmd+K / Ctrl+K shortcut for glass-tempered search bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Build 5-slot mobile bottom navigation with Home centered in the middle
  const mobileBottomItems = useMemo(() => {
    const homeItem = navItems.find((i) => i.id === 'overview') || navItems[0];
    const others = navItems.filter((i) => i.id !== homeItem.id);
    const preferredIds = [
      'explore',
      'post',
      'students',
      'active',
      'my-projects',
      'messages',
      'verification',
      'payments',
      'analytics',
      'settings',
      'profile',
    ];
    const prioritized = [
      ...preferredIds
        .map((id) => others.find((item) => item.id === id))
        .filter((x): x is NavItem => Boolean(x)),
      ...others.filter((item) => !preferredIds.includes(item.id)),
    ];
    const picked = prioritized.slice(0, 4);
    // Keep Chat/Messages right next to Home if available, and Settings/Profile on the far right
    const left1 = picked[0];
    const left2 = picked[1];
    const right1 = picked[2];
    const right2 = picked[3];
    return { left: [left1, left2].filter(Boolean), center: homeItem, right: [right1, right2].filter(Boolean) };
  }, [navItems]);

  const renderMobileBtn = (item: NavItem) => {
<<<<<<< HEAD
=======
    const Icon = item.icon;
>>>>>>> origin/main
    const active = activeView === item.id;
    const shortLabel = item.label
      .replace(/^My /, '')
      .replace(/^Explore /, '')
      .replace(/^Find /, '')
      .replace(/^Business /, '')
      .split(' ')[0];

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectView(item.id)}
        className={cn(
<<<<<<< HEAD
          'wp-nav-btn relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-2xl transition-all cursor-pointer min-w-0',
          active ? 'text-sky-400 font-semibold' : 'text-subtle-foreground hover:text-foreground'
=======
          'relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-2xl transition-all cursor-pointer min-w-0',
          active ? 'text-foreground font-semibold' : 'text-subtle-foreground hover:text-foreground'
>>>>>>> origin/main
        )}
      >
        <div
          className={cn(
            'relative p-1 rounded-xl transition-all duration-200',
<<<<<<< HEAD
            active && 'bg-sky-500/15'
          )}
        >
          <SidebarIcon id={item.id} active={active} className="w-[18px] h-[18px]" />
=======
            active && 'bg-elevated'
          )}
        >
          <Icon className="w-4.5 h-4.5" />
>>>>>>> origin/main
          {typeof item.badge === 'number' && item.badge > 0 && (
            <span className="absolute -top-1 -right-1.5 min-w-[14px] h-3.5 px-0.5 rounded-full bg-primary text-primary-foreground text-[9px] font-mono font-bold flex items-center justify-center">
              {item.badge}
            </span>
          )}
        </div>
        <span className="text-[10px] leading-none truncate max-w-full">{shortLabel}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors duration-200">
      {/* Mobile Sidebar Backdrop with smooth fade */}
      <div
        className={cn(
          'fixed inset-0 z-40 lg:hidden backdrop-blur-sm transition-opacity duration-300',
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        style={{ backgroundColor: 'var(--overlay)' }}
        onClick={() => setSidebarOpen(false)}
        aria-hidden={!sidebarOpen}
      />

      {/* Sidebar with smooth open/close & collapse/expand animations */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 h-screen shrink-0 wp-glass border-r border-t-0 border-b-0 border-l-0 flex flex-col overflow-hidden transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[236px]',
          'w-[252px]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className={cn('h-14 border-b border-border flex items-center', sidebarCollapsed ? 'lg:justify-center px-3' : 'justify-between px-4')}>
          {!sidebarCollapsed ? (
            <WaypointLogo size="sm" />
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="hidden lg:flex p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-elevated transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-1">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="hidden lg:flex p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-elevated transition-colors cursor-pointer"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-elevated cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

<<<<<<< HEAD
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5 wp-no-scrollbar">
          {navItems.map((item, idx) => {
            const active = activeView === item.id;
            const prevGroup = idx > 0 ? navItems[idx - 1].group : undefined;
            const showGroupHeader = Boolean(item.group && item.group !== prevGroup);

            return (
              <React.Fragment key={item.id}>
                {showGroupHeader && (
                  <div className={cn(idx > 0 ? 'pt-3.5 mt-2 border-t border-border/60' : 'pt-0.5', 'pb-1')}>
                    <span
                      className={cn(
                        'block px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle-foreground/80',
                        sidebarCollapsed && 'lg:hidden'
                      )}
                    >
                      {item.group}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    setSidebarOpen(false);
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    'wp-nav-btn group relative w-full flex items-center rounded-xl text-[13px] transition-all duration-200 cursor-pointer',
                    sidebarCollapsed ? 'lg:justify-center lg:px-0 px-3 py-2.5' : 'justify-between gap-2.5 px-3 py-2',
                    active
                      ? 'bg-gradient-to-r from-sky-500/20 via-cyan-500/12 to-transparent text-foreground font-semibold border border-sky-400/25 shadow-[0_6px_18px_-12px_rgba(14,165,233,0.65)]'
                      : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary/75 border border-transparent'
                  )}
                >
                  {active && (
                    <span
                      className={cn(
                        'absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-gradient-to-b from-sky-400 to-cyan-400',
                        sidebarCollapsed && 'lg:hidden'
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <span className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'lg:justify-center')}>
                    <SidebarIcon
                      id={item.id}
                      active={active}
                      className={active ? 'text-sky-400' : 'text-muted-foreground group-hover:text-foreground'}
                    />
                    <span className={cn('truncate transition-opacity duration-200', sidebarCollapsed && 'lg:hidden')}>
                      {item.label}
                    </span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={cn(
                        'font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full font-semibold',
                        sidebarCollapsed && 'lg:hidden',
                        active
                          ? 'bg-sky-500/25 text-sky-300 border border-sky-400/25'
                          : 'bg-elevated text-foreground'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </React.Fragment>
=======
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  setSidebarOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  'w-full flex items-center rounded-xl text-sm transition-all duration-200 cursor-pointer',
                  sidebarCollapsed ? 'lg:justify-center lg:px-0 px-3 py-2' : 'justify-between gap-2.5 px-3 py-2',
                  active
                    ? 'bg-selected-bg text-selected-fg font-semibold wp-btn-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary/75'
                )}
              >
                <span className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'lg:justify-center')}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={cn('truncate transition-opacity duration-200', sidebarCollapsed && 'lg:hidden')}>
                    {item.label}
                  </span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={cn(
                      'font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full font-semibold',
                      sidebarCollapsed && 'lg:hidden',
                      active
                        ? 'bg-background/20 text-selected-fg'
                        : 'bg-elevated text-foreground'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
>>>>>>> origin/main
            );
          })}
        </nav>

        {/* Clickable Sidebar User Row matching ChatGPT-style popover */}
        <div className="p-2.5 border-t border-border">
          <button
            ref={profileBtnRef}
            type="button"
            onClick={toggleProfileMenu}
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            title={sidebarCollapsed ? user.displayName : undefined}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-2xl p-2 transition-all duration-200 cursor-pointer text-left',
              profileMenuOpen
                ? 'bg-elevated border border-border-strong'
                : 'hover:bg-surface-secondary/80 border border-transparent',
              sidebarCollapsed && 'lg:justify-center lg:px-0'
            )}
          >
            <ImageWithFallback
              src={user.avatarUrl}
              alt={user.displayName}
              className="w-8 h-8 rounded-full shrink-0 text-xs ring-1 ring-border-strong"
              fallbackLabel={user.displayName}
            />
            <div className={cn('min-w-0 flex-1', sidebarCollapsed && 'lg:hidden')}>
              <p className="text-xs font-semibold text-foreground truncate">{user.displayName}</p>
              <p className="text-[11px] text-subtle-foreground truncate">{roleLabel}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Floating Sidebar Profile Popover Menu (outside aside so overflow-hidden never clips it) */}
      {profileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-50"
            onClick={() => {
              setProfileMenuOpen(false);
              setAccountFlyoutOpen(false);
            }}
          />
          <div
            role="menu"
            style={{ bottom: menuAnchor.bottom, left: menuAnchor.left }}
            className="wp-pop-in wp-glass-strong fixed z-[60] w-[248px] rounded-2xl p-1.5 text-foreground"
          >
            {/* Account Header Row (opens nested account flyout like reference) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountFlyoutOpen((v) => !v)}
                onMouseEnter={() => {
                  if (window.innerWidth >= 768) setAccountFlyoutOpen(true);
                }}
                className="w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 hover:bg-surface-secondary/85 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ImageWithFallback
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-8 h-8 rounded-full shrink-0 text-xs"
                    fallbackLabel={user.displayName}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {user.displayName}
                    </p>
                    <p className="text-[11px] text-subtle-foreground truncate">
                      {roleLabel}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-subtle-foreground shrink-0" />
              </button>

              {/* Nested Account Switcher Flyout */}
              {accountFlyoutOpen && (
                <div className="wp-pop-in wp-glass-strong md:absolute md:left-[calc(100%+10px)] md:top-0 mt-1 md:mt-0 w-full md:w-[238px] rounded-2xl p-1.5 border border-border-strong z-[70]">
                  <div className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground">
                    <UserCircle2 className="w-4 h-4 shrink-0 text-subtle-foreground" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setAccountFlyoutOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 bg-surface-secondary/75 text-xs font-medium text-foreground cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <ImageWithFallback
                        src={user.avatarUrl}
                        alt={user.displayName}
                        className="w-5 h-5 rounded-full text-[9px]"
                        fallbackLabel={user.displayName}
                      />
                      <span className="truncate">Personal account</span>
                    </span>
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                  </button>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setAccountFlyoutOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-secondary/85 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-muted-foreground" />
                    <span>Add / switch account</span>
                  </button>
                </div>
              )}
            </div>

            <div className="my-1.5 border-t border-border" />

            {/* Profile Button */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                setAccountFlyoutOpen(false);
                setSidebarOpen(false);
                if (hasProfileView) {
                  onSelectView('profile');
                } else {
                  toast.info(`${user.displayName} · ${user.email}`);
                }
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-secondary/85 transition-colors cursor-pointer"
            >
              <User className="w-4 h-4 text-muted-foreground" />
              <span>Profile</span>
            </button>

            {/* Settings Button */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                setAccountFlyoutOpen(false);
                setSidebarOpen(false);
                if (hasSettingsView) {
                  onSelectView('settings');
                } else {
                  toast.info('Admin preferences are managed via platform controls.');
                }
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-secondary/85 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-muted-foreground" />
              <span>Settings</span>
            </button>

            <div className="my-1.5 border-t border-border" />

            {/* Help Button */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                setAccountFlyoutOpen(false);
                toast.info('Press Cmd+K (or Ctrl+K) anytime to search projects, members, and chats.');
              }}
              className="w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-secondary/85 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <HelpCircle className="w-4 h-4 text-muted-foreground" />
                <span>Help</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-subtle-foreground" />
            </button>

            {/* Log out Button */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                setAccountFlyoutOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-destructive hover:bg-destructive-bg/70 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        </>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-30 h-14 px-4 lg:px-5 border-b border-border backdrop-blur-xl flex items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--topbar-bg)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-elevated cursor-pointer transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-foreground truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SearchTriggerButton onClick={() => setSearchOpen(true)} />
            <ThemeMenuButton compact />
            {headerAction && <div className="hidden sm:block">{headerAction}</div>}

            {/* Notifications popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="wp-glass relative p-2 rounded-full text-muted-foreground hover:text-foreground transition-all cursor-pointer active:scale-[0.96]"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-mono font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="wp-pop-in wp-glass-strong fixed right-4 top-14 sm:absolute sm:right-0 sm:top-auto sm:mt-2 w-[310px] sm:w-[340px] z-50 rounded-2xl overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-[300px] overflow-y-auto divide-y divide-border">
                      {userNotifs.length === 0 ? (
                        <p className="px-4 py-7 text-xs text-subtle-foreground text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        userNotifs.slice(0, 10).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (n.linkView) onSelectView(n.linkView);
                              setNotifOpen(false);
                            }}
                            className={cn(
                              'w-full text-left px-4 py-2.5 hover:bg-surface-secondary/70 transition-colors cursor-pointer',
                              !n.read && 'bg-elevated/60'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-foreground truncate">{n.title}</p>
                              <span className="text-[11px] text-subtle-foreground shrink-0">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 lg:p-5 lg:pb-6 max-w-[1400px] w-full mx-auto wp-fade-up space-y-4">
          {(dbError || (connectionStatus.checked && !connectionStatus.connected)) && (
            <div className="rounded-2xl border border-destructive-border bg-destructive-bg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-destructive">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="break-words">
                  {dbError || connectionStatus.message}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={retrySync}
                  className="inline-flex items-center gap-1 rounded-full border border-destructive-border px-2.5 py-1 text-[11px] font-medium hover:bg-destructive/10 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry
                </button>
                {dbError && (
                  <button
                    type="button"
                    onClick={clearDbError}
                    className="p-1 hover:opacity-75 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar with elevated centered Home button */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="lg:hidden fixed bottom-2.5 left-3 right-3 z-40"
      >
        <div className="wp-glass-strong rounded-full px-2 py-1 flex items-center justify-between gap-1">
          {mobileBottomItems.left.map(renderMobileBtn)}

          {/* Centered Home Button */}
          <button
            type="button"
            onClick={() => onSelectView(mobileBottomItems.center.id)}
            aria-label="Home"
            className={cn(
              'mx-1 -mt-5 w-13 h-13 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 cursor-pointer shrink-0 active:scale-95',
              activeView === mobileBottomItems.center.id
                ? 'bg-primary text-primary-foreground wp-btn-primary scale-105'
                : 'bg-secondary text-secondary-foreground wp-btn-secondary border border-border-strong'
            )}
          >
            <Home className="w-5 h-5" />
            <span className="text-[9px] font-semibold leading-none">Home</span>
          </button>

          {mobileBottomItems.right.map(renderMobileBtn)}
        </div>
      </nav>

      {/* Global Cmd+K / Ctrl+K Search Overlay */}
      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navItems={navItems.map((n) => ({ id: n.id, label: n.label, section: roleLabel }))}
        onSelectNav={(id) => onSelectView(id)}
      />
    </div>
  );
}
