import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ShieldCheck,
  Box,
  Cpu,
  Compass,
  Layers,
  Activity,
  GitCompare,
  FileSpreadsheet,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { useAuthStore } from '../store/authStore';

const HeroHabitat3D = lazy(() =>
  import('../components/visualization/HeroHabitat3D').then((m) => ({ default: m.HeroHabitat3D }))
);

const CAPABILITIES = [
  {
    code: 'SYS-01',
    title: 'Parametric 2D Floor-Plan CAD',
    desc: 'Interactive Konva workspace in real-world metres with snap-to-grid, boundary locking, rotation, and live area budgets.',
    icon: Layers,
  },
  {
    code: 'SYS-02',
    title: 'Deterministic Validation Engine',
    desc: 'Geometric overlap detection, acoustic separation checks, mission volume compliance, and configurable engineering rules.',
    icon: ShieldCheck,
  },
  {
    code: 'SYS-03',
    title: 'Graph-Based Evacuation Analysis',
    desc: 'BFS/Dijkstra pathfinding across zones, corridors, and exits to verify crew escape routes and flag dead-ends.',
    icon: Activity,
  },
  {
    code: 'SYS-04',
    title: 'Synchronized 3D Habitat Twin',
    desc: 'Instant Three.js conversion of your 2D geometry into walls, partitions, equipment volumes, and orbit/first-person views.',
    icon: Box,
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:border focus:border-[#00D9FF] focus:bg-[#050505] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-[#00D9FF]"
      >
        Skip to main content
      </a>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#242424] bg-[#050505]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <nav aria-label="Platform sections" className="hidden md:flex items-center gap-7 text-xs font-medium text-[#929292]">
            <a href="#overview" className="hover:text-[#F5F5F5] transition-colors">
              Platform
            </a>
            <a href="#capabilities" className="hover:text-[#F5F5F5] transition-colors">
              Capabilities
            </a>
            <a href="#validation" className="hover:text-[#F5F5F5] transition-colors">
              Validation
            </a>
            <a href="#visualization" className="hover:text-[#F5F5F5] transition-colors">
              3D Engine
            </a>
            <a href="#ai-optimization" className="hover:text-[#F5F5F5] transition-colors">
              AI &amp; Optimizer
            </a>
            <a href="#mission-planning" className="hover:text-[#F5F5F5] transition-colors">
              Planning
            </a>
          </nav>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="rounded border border-[#00D9FF]/50 bg-[#00D9FF]/10 px-4 py-1.5 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/20 transition-colors"
              >
                Open Mission Control
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded border border-[#242424] bg-[#101010] px-3.5 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[#3A3A3A]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-1.5 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7] transition-colors"
                >
                  Start Designing
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
      {/* Hero Section */}
      <section className="relative border-b border-[#242424] aerospace-grid">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded border border-[#242424] bg-[#101010] px-3 py-1 font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
                HABITATX // SPACE HABITAT ENGINEERING SUITE
              </div>

              <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-[#F5F5F5] sm:text-5xl">
                DESIGN THE NEXT GENERATION OF SPACE HABITATS.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#929292] sm:text-base">
                An intelligent habitat engineering platform for designing safer, smarter, and more
                efficient living environments beyond Earth. Built for lunar outposts, Mars transit
                modules, and orbital stations.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#050505] uppercase hover:bg-[#00A6C7] transition-colors"
                >
                  <span>Start Designing</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#overview"
                  className="inline-flex items-center gap-2 rounded border border-[#242424] bg-[#101010] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#F5F5F5] uppercase hover:border-[#3A3A3A] hover:bg-[#151515] transition-colors"
                >
                  <span>Explore Platform</span>
                </a>
              </div>

              {/* Technical Spec Strip */}
              <div className="grid grid-cols-3 gap-3 border-t border-[#242424] pt-5">
                <div>
                  <div className="font-mono text-[10px] text-[#858585] uppercase">VALIDATION</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#F5F5F5]">
                    7 Rule Engines
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] text-[#858585] uppercase">PATHFINDING</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#00D9FF]">
                    Graph Egress
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] text-[#858585] uppercase">TWIN SYNC</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#F5F5F5]">
                    2D CAD ↔ 3D
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <ErrorBoundary fallbackTitle="3D Preview Unavailable">
                <Suspense
                  fallback={
                    <div
                      role="status"
                      className="flex h-[420px] items-center justify-center rounded border border-[#242424] bg-[#070707] font-mono text-xs text-[#929292] lg:h-[500px]"
                    >
                      INITIALIZING 3D PREVIEW...
                    </div>
                  }
                >
                  <HeroHabitat3D />
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 1. Platform Overview */}
      <section id="overview" className="border-b border-[#242424] bg-[#0A0A0A] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                01 // PLATFORM OVERVIEW
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
                End-to-End Habitat Architecture &amp; Systems Verification
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#929292]">
              Every compartment is modeled in physical metres, checked against mission volume and
              acoustic constraints, and verified for emergency evacuation before deployment.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                label: 'MISSION ENVELOPE',
                title: 'Configurable Constraints',
                text: 'Define crew size, mission duration, destination gravity/environment, and hull geometry (Rectangular, Cylindrical, Circular, Modular).',
              },
              {
                label: 'ENGINEERING RULES',
                title: 'Deterministic Scoring',
                text: 'Transparent 100-point rubric across Space Efficiency, Safety, Zone Separation, Accessibility, Crew Comfort, and Mission Requirements.',
              },
              {
                label: 'DECISION SUPPORT',
                title: 'Comparisons & Reports',
                text: 'Compare up to four candidate layouts side-by-side with radar telemetry and export audit-ready PDF, JSON, and CSV packages.',
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded border border-[#242424] bg-[#101010] p-5 transition-colors hover:border-[#3A3A3A]"
              >
                <div className="font-mono text-[10px] tracking-widest text-[#00D9FF]">
                  {card.label}
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-[#F5F5F5]">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#929292]">{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Design Capabilities */}
      <section id="capabilities" className="border-b border-[#242424] bg-[#050505] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10">
            <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
              02 // DESIGN CAPABILITIES
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#F5F5F5] sm:text-3xl">
              Precision Layout Engineering Tools
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.code}
                  className="flex flex-col justify-between rounded border border-[#242424] bg-[#101010] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-[#858585]">{cap.code}</span>
                      <Icon className="h-4 w-4 text-[#00D9FF]" />
                    </div>
                    <h3 className="mt-3 font-display text-sm font-semibold text-[#F5F5F5]">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#929292]">{cap.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Intelligent Validation */}
      <section id="validation" className="border-b border-[#242424] bg-[#0A0A0A] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                03 // INTELLIGENT VALIDATION
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                Zero-Guesswork Spatial &amp; Safety Verification
              </h2>
              <p className="text-xs leading-relaxed text-[#929292]">
                HabitatX never relies on an LLM to decide if a corridor is wide enough or if a
                hatch is blocked. Our deterministic backend geometry engine inspects every zone
                against configurable engineering constraints.
              </p>
              <ul className="space-y-2 text-xs text-[#929292]">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D4D]" />
                  Exact geometric overlap &amp; hull boundary containment checks
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F5B942]" />
                  Acoustic decibel &amp; adjacency conflict matrix (Exercise vs. Sleeping)
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#20C997]" />
                  Graph-based BFS/Dijkstra evacuation connectivity from all crewed zones
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded border border-[#242424] bg-[#101010] p-4 font-mono text-xs">
                <div className="mb-3 flex items-center justify-between border-b border-[#242424] pb-2 text-[11px] text-[#929292]">
                  <span>SAMPLE TELEMETRY // VALIDATION REPORT</span>
                  <span className="text-[#20C997]">SCORE: 88 / 100</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded border border-[#20C997]/30 bg-[#20C997]/10 px-3 py-2">
                    <span className="text-[#F5F5F5]">[PASS] Boundary Containment &amp; Overlap</span>
                    <span className="text-[#20C997]">0 CONFLICTS</span>
                  </div>
                  <div className="flex items-center justify-between rounded border border-[#20C997]/30 bg-[#20C997]/10 px-3 py-2">
                    <span className="text-[#F5F5F5]">[PASS] Emergency Egress Graph (2 Exits)</span>
                    <span className="text-[#20C997]">100% REACHABLE</span>
                  </div>
                  <div className="flex items-center justify-between rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-3 py-2">
                    <span className="text-[#F5F5F5]">[WARN] Exercise Zone Acoustic Buffer</span>
                    <span className="text-[#F5B942]">1.4m &lt; 2.0m</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3D Habitat Visualization & 5. AI Layout Optimization */}
      <section id="visualization" className="border-b border-[#242424] bg-[#050505] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded border border-[#242424] bg-[#101010] p-6">
              <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                04 // 3D HABITAT VISUALIZATION
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[#F5F5F5]">
                Unified 2D-to-3D Spatial Inspection
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#929292]">
                Switch seamlessly between the 2D CAD drafting canvas and a Three.js interior scene
                generated directly from your layout coordinates. Inspect bulkheads, sleeping
                quarters, exercise equipment, medical bays, and egress hatches in isometric,
                top-down, or crew-eye perspective.
              </p>
            </div>

            <div id="ai-optimization" className="rounded border border-[#242424] bg-[#101010] p-6">
              <div className="flex items-center justify-between">
                <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                  05 // AI LAYOUT OPTIMIZATION
                </div>
                <Cpu className="h-4 w-4 text-[#00D9FF]" />
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-[#F5F5F5]">
                Constraint Optimizer &amp; Engineering Copilot
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#929292]">
                Run deterministic candidate search to reduce noise conflicts and improve escape
                paths, or issue natural-language commands in English, Hindi, or Marathi. Every
                AI-suggested layout mutation is validated on the backend before preview or apply.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Mission Planning */}
      <section id="mission-planning" className="border-b border-[#242424] bg-[#0A0A0A] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="font-mono text-[11px] tracking-widest text-[#00D9FF] uppercase">
                06 // MISSION PLANNING
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#F5F5F5]">
                Resources, Comparisons &amp; Mission Briefs
              </h2>
            </div>
            <Link
              to={isAuthenticated ? '/missions/new' : '/register'}
              className="inline-flex items-center gap-2 rounded border border-[#00D9FF]/50 bg-[#00D9FF]/10 px-4 py-2 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/20"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded border border-[#242424] bg-[#101010] p-5">
              <Compass className="h-4 w-4 text-[#00D9FF]" />
              <h3 className="mt-3 font-display text-sm font-semibold text-[#F5F5F5]">
                Resource &amp; ECLSS Budgeting
              </h3>
              <p className="mt-1.5 text-xs text-[#929292]">
                Transparent gross vs. net resupply estimates for food, water, oxygen, spares, and
                waste with editable recycling assumptions.
              </p>
            </div>
            <div className="rounded border border-[#242424] bg-[#101010] p-5">
              <GitCompare className="h-4 w-4 text-[#00D9FF]" />
              <h3 className="mt-3 font-display text-sm font-semibold text-[#F5F5F5]">
                Multi-Layout Trade Studies
              </h3>
              <p className="mt-1.5 text-xs text-[#929292]">
                Compare up to four saved habitat configurations across radar and bar telemetry to
                justify architectural trades.
              </p>
            </div>
            <div className="rounded border border-[#242424] bg-[#101010] p-5">
              <FileSpreadsheet className="h-4 w-4 text-[#00D9FF]" />
              <h3 className="mt-3 font-display text-sm font-semibold text-[#F5F5F5]">
                PDF, JSON &amp; CSV Export
              </h3>
              <p className="mt-1.5 text-xs text-[#929292]">
                Generate downloadable engineering reports containing real geometry, validation logs,
                evacuation routes, and score histories.
              </p>
            </div>
          </div>
        </div>
      </section>
      </main>

      {/* 7. Footer */}
      <footer className="bg-[#050505] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#858585] sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span>HABITATX // Intelligent Space Habitat Layout Creator</span>
          </div>
          <div className="font-mono text-[11px]">
            METRIC UNITS | DETERMINISTIC VALIDATION | MERN + R3F + KONVA
          </div>
        </div>
      </footer>
    </div>
  );
}
