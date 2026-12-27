import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Check, ChevronRight, Menu, ShieldCheck, Star, X } from 'lucide-react';
import { BUSINESS_WORKSPACE_IMAGE, HERO_IMAGE } from '../data/seedData';
import { useWaypoint } from '../services/dataStore';
import type { AppRoute, Project, StudentProfile } from '../types/waypoint';
import { formatCurrency } from '../lib/utils';
import { WaypointLogo } from './ui/WaypointLogo';
import { Button, ImageWithFallback, Modal, StatusText } from './ui/Primitives';
import { ThemeMenuButton } from './ui/ThemeSwitcher';
import { CountUpValue } from './ui/CountUpNumber';
import { CommandSearchModal, SearchTriggerButton } from './ui/CommandSearch';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { projects, students, businesses, reviews, loadingData } = useWaypoint();
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const openProjects = projects.filter((p) => p.status === 'open');
  const completedProjects = projects.filter((p) => p.status === 'completed');
  const featuredProjects = openProjects.slice(0, 3);
  const featuredStudents = students.filter((s) => s.status !== 'suspended').slice(0, 3);
  const featuredReviews = reviews.filter((r) => !r.hidden).slice(0, 2);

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

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <header
        className="sticky top-0 z-40 border-b border-border backdrop-blur-xl"
        style={{ backgroundColor: 'var(--topbar-bg)' }}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-6 px-5 h-14">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer whitespace-nowrap shrink-0"
          >
            <WaypointLogo size="md" />
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#projects" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Explore Projects
            </a>
            <a href="#talent" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              Find Talent
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#about" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <SearchTriggerButton onClick={() => setSearchOpen(true)} />
            <ThemeMenuButton compact />
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
            <Button size="sm" onClick={() => onNavigate('register-student')}>
              Get Started
            </Button>
          </div>

          <div className="md:hidden flex items-center gap-1.5">
            <SearchTriggerButton compact onClick={() => setSearchOpen(true)} />
            <ThemeMenuButton compact />
            <button
              type="button"
              className="p-2 text-muted-foreground hover:text-foreground cursor-pointer"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-surface px-6 py-4 space-y-3">
            <a href="#projects" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-muted-foreground hover:text-foreground">
              Explore Projects
            </a>
            <a href="#talent" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-muted-foreground hover:text-foreground">
              Find Talent
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-muted-foreground hover:text-foreground">
              How It Works
            </a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm text-muted-foreground hover:text-foreground">
              About
            </a>
            <div className="pt-3 border-t border-border flex flex-col gap-2">
              <Button variant="outline" size="sm" onClick={() => onNavigate('login')}>
                Login
              </Button>
              <Button size="sm" onClick={() => onNavigate('register-student')}>
                Get Started
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-[1320px] px-5 pt-8 pb-10 lg:pt-12 lg:pb-12">
        <div className="grid lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="hero-stagger text-xs font-medium tracking-[0.06em] text-muted-foreground">
              Find Your Direction. Build Your Future.
            </p>
            <h1
              className="hero-stagger mt-3.5 font-semibold tracking-[-0.03em] leading-[1.06] text-foreground"
              style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
            >
              Your Skills Deserve Real Opportunities.
            </h1>
            <p className="hero-stagger mt-4 text-base leading-relaxed text-muted-foreground max-w-[54ch]">
              Discover paid projects, work with real businesses, build your verified portfolio, and
              turn your skills into professional experience.
            </p>

            <div className="hero-stagger mt-6 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => onNavigate('register-student')}>
                Find Projects
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => onNavigate('register-business')}>
                Hire Student Talent
              </Button>
            </div>

            <div className="hero-stagger mt-6 pt-4 border-t border-border flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-subtle-foreground">
              <span>Already registered?</span>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="text-foreground hover:text-link underline underline-offset-4 cursor-pointer transition-colors"
              >
                Sign in to your workspace
              </button>
            </div>
          </div>

          <div className="hero-stagger lg:col-span-6 relative min-h-[280px] lg:min-h-[400px] rounded-3xl overflow-hidden wp-glass-card">
            <ImageWithFallback
              src={HERO_IMAGE}
              alt="Student engineers and designers collaborating in a minimalist studio"
              className="w-full h-full object-cover object-center"
              fallbackLabel="WP"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-white/90">
              <span>Direct milestone collaboration</span>
              <span className="font-mono tabular-nums text-white/75">Live Marketplace</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Firestore Platform Statistics */}
      <section className="mx-auto max-w-[1320px] px-5">
        <div className="wp-glass-card rounded-3xl px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-card-foreground">
              <CountUpValue value={students.length} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Registered student profiles</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-card-foreground">
              <CountUpValue value={businesses.length} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Businesses on WAYPOINT</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-card-foreground">
              <CountUpValue value={openProjects.length} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Open paid projects right now</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-card-foreground">
              <CountUpValue value={completedProjects.length} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Completed marketplace projects</p>
          </div>
        </div>
      </section>

      {/* How WAYPOINT Works */}
      <section id="how-it-works" className="mx-auto max-w-[1320px] px-5 py-12">
        <div className="max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Structured to move work from brief to payout.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Every project follows clear scope, verified participants, milestone submissions, and
            business review before completion.
          </p>
        </div>

        <div className="mt-7 grid md:grid-cols-3 gap-4">
          {[
            {
              num: '01.',
              title: 'Build your profile in two minutes',
              body: 'Students complete a guided setup highlighting their degree, skills, availability, and portfolio — plus timed skill verification challenges.',
            },
            {
              num: '02.',
              title: 'Apply or bid on scoped paid briefs',
              body: 'Businesses publish fixed or negotiable briefs with optional open bidding and multi-student role slots.',
            },
            {
              num: '03.',
              title: 'Deliver inside a shared workspace',
              body: 'Upload milestone deliverables, communicate in real-time Firestore chat, earn verified reviews, and track genuine contributions.',
            },
          ].map((step) => (
            <div key={step.num} className="wp-glass-card wp-glass-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs text-subtle-foreground">{step.num}</p>
                <h3 className="mt-3 text-base font-semibold text-card-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="border-t border-border bg-surface/50">
        <div className="mx-auto max-w-[1320px] px-5 py-12 grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">For Students & Businesses</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                Real experience for students. Focused execution for teams.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground max-w-[54ch]">
                Small, well-defined projects rarely justify a full-time hire or expensive agency
                retainer. WAYPOINT pairs verified students with businesses that value speed,
                clarity, and transparent feedback.
              </p>

              <div className="mt-10 grid sm:grid-cols-2 gap-8 pt-8 border-t border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">For Students</h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Paid scoped projects and open bidding</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Verified skill badges & GitHub-style activity heatmap</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Downloadable PDF receipts & verified reviews</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground">For Businesses</h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Smart talent matching & private collections</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Strict submit-then-approve milestone tracking</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-foreground shrink-0 mt-0.5" />
                      <span>Real-time chat, deliverable storage, and invoices</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap gap-3">
              <Button size="sm" onClick={() => onNavigate('register-student')}>
                Create Student Profile
              </Button>
              <Button variant="outline" size="sm" onClick={() => onNavigate('register-business')}>
                Post Your First Project
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl overflow-hidden wp-glass-card min-h-[280px]">
            <ImageWithFallback
              src={BUSINESS_WORKSPACE_IMAGE}
              alt="Founders collaborating at a minimalist office desk"
              className="w-full h-full object-cover object-center"
              fallbackLabel="WP"
            />
          </div>
        </div>
      </section>

      {/* Live Featured Projects */}
      <section id="projects" className="mx-auto max-w-[1320px] px-5 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Open Projects</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Live opportunities published by businesses on WAYPOINT.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate('login')}>
            Browse Marketplace
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="mt-6">
          {loadingData ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Loading live projects from Firestore...</p>
          ) : featuredProjects.length === 0 ? (
            <div className="wp-glass-card rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-medium text-card-foreground">No open projects published yet</p>
              <p className="text-xs text-muted-foreground">
                Be the first business to publish a real paid project for student talent.
              </p>
              <Button size="sm" onClick={() => onNavigate('register-business')}>
                Post a Project
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {featuredProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="wp-glass-card wp-glass-card-hover group text-left text-card-foreground rounded-2xl p-5 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">
                        {project.businessName}
                        {project.businessVerified ? ' · Verified' : ''}
                      </span>
                      <StatusText status={project.status} />
                    </div>
                    <h3 className="mt-2.5 text-base font-semibold text-card-foreground">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                      {project.description}
                    </p>
                    <p className="mt-3 text-xs text-subtle-foreground truncate">
                      {project.requiredSkills.join(' · ')}
                    </p>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-card-foreground font-semibold">
                      {formatCurrency(project.budget)}
                    </span>
                    <span className="text-subtle-foreground">
                      {project.duration} · {project.workMode}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Live Featured Students */}
      <section id="talent" className="border-t border-border bg-surface/50">
        <div className="mx-auto max-w-[1320px] px-5 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Student Talent</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Real registered students ready for scoped project engagements.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate('register-business')}>
              Hire Talent
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="mt-6">
            {featuredStudents.length === 0 ? (
              <div className="wp-glass-card rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm font-medium text-card-foreground">No public student profiles yet</p>
                <p className="text-xs text-muted-foreground">
                  Students who finish onboarding appear here automatically.
                </p>
                <Button size="sm" onClick={() => onNavigate('register-student')}>
                  Create Student Profile
                </Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-4">
                {featuredStudents.map((student) => (
                  <button
                    key={student.userId}
                    type="button"
                    onClick={() => setSelectedStudent(student)}
                    className="wp-glass-card wp-glass-card-hover text-left text-card-foreground rounded-2xl p-5 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <ImageWithFallback
                        src={student.avatarUrl}
                        alt={student.fullName}
                        className="w-11 h-11 rounded-full shrink-0"
                        fallbackLabel={student.fullName}
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-card-foreground truncate">
                          {student.fullName}
                        </h3>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{student.college}</p>
                        <p className="text-xs text-subtle-foreground">
                          {student.educationLevel} · {student.academicYear}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                      {student.bio}
                    </p>
                    <p className="mt-3 text-xs text-subtle-foreground truncate">
                      {student.skills.slice(0, 4).join(' · ')}
                    </p>
                    <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-card-foreground font-mono tabular-nums font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {student.rating > 0 ? student.rating.toFixed(1) : 'New'}
                      </span>
                      <span className="text-muted-foreground">
                        {student.completedProjects} completed ·{' '}
                        {student.verified ? 'Verified' : 'Standard'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Verified Community Reviews (shown only when real reviews exist) */}
      <section className="mx-auto max-w-[1320px] px-5 py-12">
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <ShieldCheck className="w-6 h-6 text-foreground" />
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
              Verified identities, moderated briefs, dispute coverage.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Administrators review uploaded documents, moderate reported content, enforce role-based
              Firestore rules, and resolve disagreements inside an auditable workspace record.
            </p>
          </div>
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {featuredReviews.length === 0 ? (
              <div className="sm:col-span-2 wp-glass-card rounded-2xl p-6 text-center text-xs text-muted-foreground">
                Verified two-way reviews from completed projects will appear here automatically.
              </div>
            ) : (
              featuredReviews.map((rev) => (
                <div key={rev.id} className="wp-glass-card text-card-foreground rounded-2xl p-5">
                  <p className="text-sm leading-relaxed text-card-foreground">“{rev.comment}”</p>
                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-card-foreground">{rev.reviewerName}</p>
                      <p className="text-xs text-subtle-foreground">{rev.projectTitle}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold">{rev.rating}/5</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border bg-surface/50">
        <div className="mx-auto max-w-[1320px] px-5 py-12 text-center">
          <h2
            className="mx-auto max-w-2xl text-3xl sm:text-4xl font-semibold tracking-tight text-foreground"
            style={{ textWrap: 'balance' }}
          >
            Find Your Direction. Build Your Future.
          </h2>
          <p className="mt-4 text-sm text-muted-foreground max-w-lg mx-auto">
            Create your account with Firebase Authentication and start collaborating on real paid work.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => onNavigate('register-student')}>
              Join as Student
            </Button>
            <Button variant="outline" size="lg" onClick={() => onNavigate('register-business')}>
              Join as Business
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto max-w-[1280px] px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <WaypointLogo size="sm" />
            <p className="mt-2 text-xs text-subtle-foreground">
              Student talent and paid project marketplace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
            <a href="#projects" className="hover:text-foreground transition-colors">Projects</a>
            <a href="#talent" className="hover:text-foreground transition-colors">Talent</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How It Works</a>
<<<<<<< HEAD
            <button type="button" onClick={() => onNavigate('verify-certificate')} className="hover:text-foreground transition-colors cursor-pointer">
              Verify Certificate
            </button>
=======
>>>>>>> origin/main
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-foreground transition-colors cursor-pointer">
              Login
            </button>
          </div>
          <p className="text-xs text-subtle-foreground">© 2026 WAYPOINT</p>
        </div>
      </footer>

      {/* Project Preview Modal */}
      <Modal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title || ''}
        description={
          selectedProject
            ? `${selectedProject.businessName} · ${selectedProject.category} · ${selectedProject.workMode}`
            : undefined
        }
      >
        {selectedProject && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-6 pb-4 border-b border-border text-sm">
              <div>
                <p className="text-xs text-subtle-foreground">Budget</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {formatCurrency(selectedProject.budget)}
                </p>
              </div>
              <div>
                <p className="text-xs text-subtle-foreground">Duration</p>
                <p className="mt-0.5 text-foreground">{selectedProject.duration}</p>
              </div>
              <div>
                <p className="text-xs text-subtle-foreground">Deadline</p>
                <p className="mt-0.5 text-foreground font-mono">{selectedProject.deadline}</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-foreground">{selectedProject.description}</p>
            <div className="pt-4 border-t border-border flex justify-end gap-3">
              <Button variant="outline" size="sm" onClick={() => setSelectedProject(null)}>Close</Button>
              <Button
                size="sm"
                onClick={() => {
                  setSelectedProject(null);
                  onNavigate('register-student');
                }}
              >
                Apply as Student
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Student Preview Modal */}
      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName || ''}
        description={
          selectedStudent
            ? `${selectedStudent.college} · ${selectedStudent.educationLevel}`
            : undefined
        }
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <ImageWithFallback
                src={selectedStudent.avatarUrl}
                alt={selectedStudent.fullName}
                className="w-16 h-16 rounded-xl"
                fallbackLabel={selectedStudent.fullName}
              />
              <div>
                <p className="text-sm text-foreground font-medium">
                  {selectedStudent.specialisation} · {selectedStudent.academicYear}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Class of {selectedStudent.graduationYear} · {selectedStudent.availability}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-foreground">{selectedStudent.bio}</p>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Skills</p>
              <p className="mt-1.5 text-sm text-foreground">{selectedStudent.skills.join(' · ')}</p>
            </div>
            <div className="pt-4 border-t border-border flex justify-end gap-3">
              <Button variant="outline" size="sm" onClick={() => setSelectedStudent(null)}>Close</Button>
              <Button
                size="sm"
                onClick={() => {
                  setSelectedStudent(null);
                  onNavigate('register-business');
                }}
              >
                Hire on WAYPOINT
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navItems={[
          { id: 'projects', label: 'Explore Projects', section: 'Marketplace' },
          { id: 'talent', label: 'Find Student Talent', section: 'Marketplace' },
          { id: 'login', label: 'Sign In', section: 'Account' },
          { id: 'register-student', label: 'Register as Student', section: 'Onboarding' },
          { id: 'register-business', label: 'Register as Business', section: 'Onboarding' },
        ]}
        onSelectNav={(id) => {
          if (id === 'projects' || id === 'talent') {
            document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
          } else {
            onNavigate(id as AppRoute);
          }
        }}
        onSelectProject={(projectId) => {
          const found = projects.find((p) => p.id === projectId);
          if (found) setSelectedProject(found);
        }}
        onSelectStudent={(studentId) => {
          const found = students.find((s) => s.userId === studentId);
          if (found) setSelectedStudent(found);
        }}
      />
    </div>
  );
}
