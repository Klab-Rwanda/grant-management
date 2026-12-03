import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Menu,
  X,
  Shield,
  FileText,
  TrendingUp,
  Users,
  ChevronDown,
  Star,
  Zap,
  Lock,
  BarChart3,
  ClipboardList,
  Wallet,
  Building2,
} from 'lucide-react';

// ─── Nav ────────────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: "Who it's for", href: '#roles' },
];

// ─── Data ────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Wallet,
    title: 'Grant-aware ledger',
    description: 'Every expense is tagged to a grant and tranche the moment it is recorded. No reconstruction at submission time.',
    color: 'bg-[#E5EEF9] text-[#1E4E8C]',
  },
  {
    icon: Shield,
    title: 'Evidence vault',
    description: 'Upload receipts once, link them to line items, and get readiness checks before you submit a tranche package.',
    color: 'bg-[#E4F1E8] text-[#1D5E3A]',
  },
  {
    icon: ClipboardList,
    title: 'Milestone tracking',
    description: 'Set deliverables against each tranche. Reviewers see the same milestones founders are working toward.',
    color: 'bg-[#FBF0D9] text-[#7A4A00]',
  },
  {
    icon: BarChart3,
    title: 'Budget vs actuals',
    description: 'Live spend against each budget category. Over-cap warnings surface before they become a submission problem.',
    color: 'bg-[#F3E8FF] text-[#6B21A8]',
  },
  {
    icon: FileText,
    title: 'Tranche submissions',
    description: 'Package line items, sign off, and submit to your funder — all from one workspace with a full audit trail.',
    color: 'bg-[#FBE6E4] text-[#9B1C1C]',
  },
  {
    icon: TrendingUp,
    title: 'Disbursement & reconciliation',
    description: 'Funders approve, release and reconcile disbursements. Startups see the inflow posted to their ledger automatically.',
    color: 'bg-[#E5EEF9] text-[#0E6466]',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Create your startup',
    description: 'Register, set up your organisation profile, and invite your finance team. Your workspace is ready in minutes.',
  },
  {
    number: '02',
    title: 'Accept a grant offer',
    description: 'Review the award terms, accept the grant offer, and see your tranche schedule and budget categories pre-loaded.',
  },
  {
    number: '03',
    title: 'Record expenses & evidence',
    description: 'Post journal entries tagged to your grant. Upload receipts and link them to the right line items as you go.',
  },
  {
    number: '04',
    title: 'Submit & get paid',
    description: 'When a tranche is ready, submit the package. Your funder reviews, approves, and the disbursement closes the loop.',
  },
];

const ROLES = [
  {
    icon: Wallet,
    label: 'Startup founder',
    headline: 'Claim funds with confidence',
    description: 'Manage your grant ledger, track milestones, gather evidence and submit each tranche from one clear workspace.',
    perks: ['Live tranche readiness score', 'Evidence linked to every entry', 'Budget cap warnings before submission'],
    cta: 'Start as a founder',
    href: '/auth/register',
    accent: '#0E6466',
    bg: 'bg-[#F0FAFA]',
    border: 'border-[#0E6466]',
  },
  {
    icon: Building2,
    label: 'Institution officer',
    headline: 'Review with full context',
    description: 'See every line item, receipt and milestone the startup submitted. Apply decision codes and release disbursements.',
    perks: ['Shared review queue', 'Reason-coded decisions', 'Portfolio-level reporting'],
    cta: 'Start as a reviewer',
    href: '/auth/register',
    accent: '#1E4E8C',
    bg: 'bg-[#F0F4FF]',
    border: 'border-[#1E4E8C]',
  },
  {
    icon: Shield,
    label: 'Platform admin',
    headline: 'Govern the whole ecosystem',
    description: 'Provision institutions and startups, monitor platform health, and inspect the append-only audit log.',
    perks: ['Tenant provisioning', 'Platform health dashboard', 'Append-only audit history'],
    cta: 'Admin sign in',
    href: '/auth/login',
    accent: '#16213A',
    bg: 'bg-[#F1EEE7]',
    border: 'border-[#16213A]',
  },
];

const STATS = [
  { value: '100%', label: 'Traceable spend' },
  { value: '3×', label: 'Faster tranche submissions' },
  { value: '0', label: 'Spreadsheets needed' },
  { value: '1', label: 'Shared source of truth' },
];

const FAQS = [
  {
    q: 'Do I need an invitation to sign up?',
    a: 'Startups and institution officers are invited by a workspace admin. Platform admins are provisioned separately. If you have an invitation code, use it during registration.',
  },
  {
    q: 'Can multiple team members access the same workspace?',
    a: 'Yes. You can invite finance leads, operations staff, reviewers and auditors — each with their own role and permission scope.',
  },
  {
    q: 'Is the audit log tamper-proof?',
    a: 'Every status change, approval and disbursement is written to an append-only audit log. No one — including admins — can edit or delete entries.',
  },
  {
    q: 'What currencies are supported?',
    a: 'Grant Ledger supports USD and FRW with live FX conversion. Your functional currency is set at the grant level.',
  },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

const BrandMark: React.FC<{ light?: boolean }> = ({ light }) => (
  <Link to="/" className="flex items-center gap-2.5" aria-label="Grant Ledger home">
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E6466] text-white font-bold text-sm">
      G
    </span>
    <span className={`text-sm font-semibold tracking-tight ${light ? 'text-white' : 'text-[#16213A]'}`}>
      Grant Ledger
    </span>
  </Link>
);

const FaqItem: React.FC<{ q: string; a: string }> = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-[#DDD8CC] rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-[#F7F5F0] transition"
      >
        <span className="text-sm font-medium text-[#16213A]">{q}</span>
        <ChevronDown className={`w-4 h-4 text-[#5A6275] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-5 pb-4 bg-white text-sm text-[#5A6275] leading-relaxed border-t border-[#DDD8CC]">
          <p className="pt-3">{a}</p>
        </div>
      )}
    </div>
  );
};

// ─── Main ────────────────────────────────────────────────────────────────────

export const LandingPage: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#16213A] antialiased">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-[#DDD8CC]">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
          <BrandMark />

          <nav className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map(l => (
              <a key={l.href} href={l.href} className="text-sm text-[#3E4A63] hover:text-[#0E6466] transition font-medium">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/auth/login" className="text-sm font-medium text-[#3E4A63] hover:text-[#0E6466] transition px-3 py-2">
              Sign in
            </Link>
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white text-sm font-medium px-4 py-2 rounded-lg transition shadow-sm"
            >
              Get started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(o => !o)}
            className="md:hidden p-2 rounded-lg border border-[#DDD8CC] text-[#16213A]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-white border-t border-[#DDD8CC] px-5 py-4 space-y-3">
            {NAV_LINKS.map(l => (
              <a key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="block text-sm font-medium text-[#3E4A63] py-1">
                {l.label}
              </a>
            ))}
            <div className="pt-3 border-t border-[#DDD8CC] flex flex-col gap-2">
              <Link to="/auth/login" className="text-sm font-medium text-[#3E4A63] py-2 text-center border border-[#DDD8CC] rounded-lg">
                Sign in
              </Link>
              <Link to="/auth/register" className="text-sm font-medium text-white bg-[#0E6466] py-2 text-center rounded-lg">
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#16213A]">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#0E6466]/20 rounded-full blur-[120px] translate-x-1/3 -translate-y-1/3" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#1E4E8C]/20 rounded-full blur-[100px] -translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:py-28">
          <div className="max-w-3xl">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-8">
              <Zap className="w-3.5 h-3.5 text-[#8FD3D1]" />
              <span className="text-xs font-medium text-[#CBD5E1] tracking-wide">Grant management, simplified</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-normal text-white leading-[1.1] mb-6">
              From grant award<br />
              to <span className="text-[#8FD3D1]">reconciliation</span>,<br />
              in one place.
            </h1>

            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed mb-10 max-w-xl">
              Grant Ledger gives startups and funders a shared workspace to manage budgets, evidence, milestones and disbursements — with a full audit trail built in.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/auth/register"
                className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-medium px-6 py-3 rounded-lg transition shadow-lg text-sm"
              >
                Create your workspace <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-medium px-6 py-3 rounded-lg transition text-sm"
              >
                Sign in
              </Link>
            </div>

            {/* Trust signals */}
            <div className="mt-10 flex flex-wrap gap-5">
              {['Double-entry ledger', 'Append-only audit log', 'Role-based access'].map(t => (
                <span key={t} className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#8FD3D1]" />
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative border-t border-white/10 bg-white/5">
          <div className="mx-auto max-w-6xl px-5 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {STATS.map(s => (
              <div key={s.label} className="text-center">
                <div className="text-2xl font-serif text-white">{s.value}</div>
                <div className="text-xs text-[#94A3B8] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="scroll-mt-20 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#0E6466] mb-3">Features</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              Everything a grant needs, nothing it doesn't
            </h2>
            <p className="text-sm text-[#5A6275] leading-relaxed">
              Built around the real workflow of grant-funded startups and the institutions that fund them.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-white rounded-xl border border-[#DDD8CC] p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <div className={`w-10 h-10 rounded-lg ${f.color} flex items-center justify-center mb-4`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-[#16213A] mb-2">{f.title}</h3>
                <p className="text-xs text-[#5A6275] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="scroll-mt-20 py-20 lg:py-24 bg-white border-y border-[#DDD8CC]">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#0E6466] mb-3">How it works</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              Up and running in four steps
            </h2>
            <p className="text-sm text-[#5A6275] leading-relaxed">
              No complex setup. No training required. Just a clear path from award to reconciliation.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-5 left-[calc(100%_-_12px)] w-full h-px bg-[#DDD8CC] z-0" />
                )}
                <div className="relative z-10">
                  <div className="w-10 h-10 rounded-full bg-[#0E6466] text-white flex items-center justify-center font-mono text-xs font-bold mb-4">
                    {step.number}
                  </div>
                  <h3 className="text-sm font-semibold text-[#16213A] mb-2">{step.title}</h3>
                  <p className="text-xs text-[#5A6275] leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-medium px-6 py-3 rounded-lg transition text-sm shadow-sm"
            >
              Get started for free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Roles ── */}
      <section id="roles" className="scroll-mt-20 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#0E6466] mb-3">Who it&apos;s for</span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              One platform, three workspaces
            </h2>
            <p className="text-sm text-[#5A6275] leading-relaxed">
              Each role sees exactly what they need — nothing more, nothing less.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {ROLES.map(r => (
              <div
                key={r.label}
                className={`${r.bg} rounded-xl border-2 ${r.border} p-6 flex flex-col`}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 text-white"
                  style={{ backgroundColor: r.accent }}
                >
                  <r.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: r.accent }}>
                  {r.label}
                </span>
                <h3 className="text-lg font-serif text-[#16213A] mb-3">{r.headline}</h3>
                <p className="text-xs text-[#5A6275] leading-relaxed mb-5">{r.description}</p>
                <ul className="space-y-2 mb-6 flex-1">
                  {r.perks.map(p => (
                    <li key={p} className="flex items-start gap-2 text-xs text-[#3E4A63]">
                      <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: r.accent }} />
                      {p}
                    </li>
                  ))}
                </ul>
                <Link
                  to={r.href}
                  className="inline-flex items-center justify-center gap-2 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition"
                  style={{ backgroundColor: r.accent }}
                >
                  {r.cta} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trust / Governance banner ── */}
      <section className="py-16 bg-[#16213A]">
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Lock,
                title: 'Traceable by design',
                body: 'Every figure connects back to an entry, a document and a named decision. Nothing is reconstructed after the fact.',
              },
              {
                icon: Users,
                title: 'Role-based by default',
                body: 'Founders, reviewers and administrators only see the work their role requires. Permissions are set at invitation.',
              },
              {
                icon: Star,
                title: 'Audit-ready always',
                body: 'Status changes are written to an append-only log in order, with context an auditor can follow without asking questions.',
              },
            ].map(item => (
              <div key={item.title} className="flex gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5 text-[#8FD3D1]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 lg:py-24 bg-white border-t border-[#DDD8CC]">
        <div className="mx-auto max-w-3xl px-5">
          <div className="text-center mb-12">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#0E6466] mb-3">FAQ</span>
            <h2 className="text-3xl font-serif text-[#16213A]">Common questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 bg-[#F7F5F0] border-t border-[#DDD8CC]">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
            Ready to bring your grant under control?
          </h2>
          <p className="text-sm text-[#5A6275] leading-relaxed mb-8 max-w-xl mx-auto">
            Create your workspace, accept your grant offer, and start recording expenses with a full audit trail from day one.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-medium px-7 py-3 rounded-lg transition shadow-sm text-sm"
            >
              Create your workspace <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/auth/login"
              className="inline-flex items-center gap-2 bg-white border border-[#DDD8CC] hover:border-[#0E6466] text-[#16213A] font-medium px-7 py-3 rounded-lg transition text-sm"
            >
              Sign in to existing account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-[#16213A] border-t border-white/10">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <BrandMark light />
              <p className="mt-2 text-xs text-[#64748B]">Grant accounting and governance, in one ledger.</p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#64748B]">
              <a href="#features" className="hover:text-white transition">Features</a>
              <a href="#how-it-works" className="hover:text-white transition">How it works</a>
              <a href="#roles" className="hover:text-white transition">Who it&apos;s for</a>
              <Link to="/auth/login" className="hover:text-white transition">Sign in</Link>
              <Link to="/auth/register" className="hover:text-white transition">Register</Link>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#475569]">
            <span>© 2026 Grant Ledger. All rights reserved.</span>
            <span className="font-mono">Built for grant-funded teams</span>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
