import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Menu,
  X,
  Shield,
  FileText,
  Users,
  ChevronDown,
  Wallet,
  Building2,
  Receipt,
  BarChart2,
  Send,
  RefreshCw,
} from 'lucide-react';

// ─── Nav ─────────────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'For who', href: '#roles' },
  { label: 'FAQ', href: '#faq' },
];

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Wallet,
    title: 'Your grant, your ledger',
    description:
      "Tag every expense to a grant and tranche as you record it. When submission time comes, everything is already in order — no scrambling, no spreadsheets.",
    color: 'bg-[#E5EEF9] text-[#1E4E8C]',
  },
  {
    icon: Receipt,
    title: 'Receipts that stay put',
    description:
      "Upload a receipt once and it stays linked to the right line item. Before you submit, we tell you exactly what's missing so there are no surprises.",
    color: 'bg-[#E4F1E8] text-[#1D5E3A]',
  },
  {
    icon: CheckCircle2,
    title: 'Milestones you can actually track',
    description:
      "Set deliverables for each tranche. Your funder sees the same milestones you do — no more back-and-forth emails asking for updates.",
    color: 'bg-[#FBF0D9] text-[#7A4A00]',
  },
  {
    icon: BarChart2,
    title: 'Know before you overspend',
    description:
      "Live budget vs actuals for every category. If you're heading toward a cap, you'll know weeks before it becomes a problem.",
    color: 'bg-[#F3E8FF] text-[#6B21A8]',
  },
  {
    icon: Send,
    title: 'Submit in minutes, not days',
    description:
      "Package your line items, attach evidence, sign off and send — all from one screen. Your funder gets everything they need, neatly organised.",
    color: 'bg-[#FBE6E4] text-[#9B1C1C]',
  },
  {
    icon: RefreshCw,
    title: 'Disbursements that close the loop',
    description:
      "Once your funder approves and releases funds, the inflow posts straight to your ledger. No manual reconciliation, no guessing what arrived.",
    color: 'bg-[#E0F7F7] text-[#0E6466]',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Set up your workspace',
    description:
      "Register, add your organisation details, and invite your team. Takes about five minutes. No IT department required.",
  },
  {
    number: '02',
    title: 'Accept your grant offer',
    description:
      "Review the award terms and accept. Your tranche schedule, budget categories and milestones load automatically from the agreement.",
  },
  {
    number: '03',
    title: 'Record as you spend',
    description:
      "Log expenses and upload receipts as they happen — not in a panic the week before submission. Everything stays tagged and tidy.",
  },
  {
    number: '04',
    title: 'Submit and get paid',
    description:
      "When a tranche is ready, hit submit. Your funder reviews, approves, and the funds land in your ledger. Done.",
  },
];

const ROLES = [
  {
    icon: Wallet,
    label: 'Startup founder',
    headline: 'Stop dreading submission day',
    description:
      "Grant reporting used to mean a week of digging through emails and receipts. With Grant Ledger, everything is already in place when you need it.",
    perks: [
      'See exactly what is missing before you submit',
      'Receipts linked to entries from day one',
      'Budget warnings before you hit a cap',
    ],
    cta: 'Create your workspace',
    href: '/auth/register',
    accent: '#0E6466',
    bg: 'bg-[#F0FAFA]',
    border: 'border-[#0E6466]/30',
  },
  {
    icon: Building2,
    label: 'Institution officer',
    headline: 'Review with everything in front of you',
    description:
      "No more chasing startups for missing receipts or trying to match spreadsheets to bank statements. Every claim comes with its evidence attached.",
    perks: [
      'Line-item review with reason codes',
      'Evidence attached to every claim',
      'Full portfolio view across all grantees',
    ],
    cta: 'Set up your institution',
    href: '/auth/register',
    accent: '#1E4E8C',
    bg: 'bg-[#F0F4FF]',
    border: 'border-[#1E4E8C]/30',
  },
  {
    icon: Shield,
    label: 'Platform admin',
    headline: 'Keep the whole ecosystem in order',
    description:
      "Provision institutions and startups, check platform health, and inspect the audit log. Everything that happens on the platform is recorded.",
    perks: [
      'Provision tenants in seconds',
      'Platform health at a glance',
      'Append-only audit log for every action',
    ],
    cta: 'Admin sign in',
    href: '/auth/login',
    accent: '#16213A',
    bg: 'bg-[#F7F5F0]',
    border: 'border-[#16213A]/20',
  },
];

const FAQS = [
  {
    q: 'Do I need an invitation to sign up?',
    a: "Yes — accounts are created by invitation. If your institution or funder uses Grant Ledger, they'll send you an invite with a code. If you're setting up a new organisation, register and we'll get you started.",
  },
  {
    q: 'Can my whole team use the same workspace?',
    a: "Absolutely. Invite your finance lead, operations staff, or an external auditor. Each person gets their own login with the right level of access for their role — nothing more, nothing less.",
  },
  {
    q: 'What happens if a reviewer rejects a line item?',
    a: "They leave a reason code and a comment. You get notified, fix the issue, and resubmit. The whole conversation stays attached to that line item so nothing gets lost in email.",
  },
  {
    q: 'Is the audit log really tamper-proof?',
    a: "Every approval, rejection and status change is written to an append-only log. Nobody — not even platform admins — can edit or delete an entry. What happened, happened.",
  },
  {
    q: 'What currencies does it support?',
    a: "USD and FRW right now, with live FX conversion. Your functional currency is set at the grant level so reporting always uses the right numbers.",
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

const BrandMark: React.FC<{ light?: boolean }> = ({ light }) => (
  <Link to="/" className="flex items-center gap-2.5" aria-label="Grant Ledger home">
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E6466] text-white font-bold text-base">
      G
    </span>
    <span className={`text-base font-semibold tracking-tight ${light ? 'text-white' : 'text-[#16213A]'}`}>
      Grant Ledger
    </span>
  </Link>
);

const FaqItem: React.FC<{ q: string; a: string }> = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-[#DDD8CC] rounded-xl overflow-hidden bg-white">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-5 text-left hover:bg-[#F7F5F0] transition"
      >
        <span className="text-base font-medium text-[#16213A] pr-4">{q}</span>
        <ChevronDown className={`w-5 h-5 text-[#5A6275] shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-6 pb-5 border-t border-[#DDD8CC]">
          <p className="pt-4 text-base text-[#5A6275] leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const LandingPage: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#16213A] antialiased">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#DDD8CC]">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <BrandMark />

          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(l => (
              <a
                key={l.href}
                href={l.href}
                className="text-base text-[#3E4A63] hover:text-[#0E6466] transition font-medium"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/auth/login"
              className="text-base font-medium text-[#3E4A63] hover:text-[#0E6466] transition px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white text-base font-medium px-5 py-2.5 rounded-lg transition shadow-sm"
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
          <div className="md:hidden bg-white border-t border-[#DDD8CC] px-6 py-5 space-y-4">
            {NAV_LINKS.map(l => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="block text-base font-medium text-[#3E4A63] py-1"
              >
                {l.label}
              </a>
            ))}
            <div className="pt-4 border-t border-[#DDD8CC] flex flex-col gap-3">
              <Link
                to="/auth/login"
                className="text-base font-medium text-[#3E4A63] py-2.5 text-center border border-[#DDD8CC] rounded-lg"
              >
                Sign in
              </Link>
              <Link
                to="/auth/register"
                className="text-base font-medium text-white bg-[#0E6466] py-2.5 text-center rounded-lg"
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#16213A]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -right-32 w-[500px] h-[500px] bg-[#0E6466]/25 rounded-full blur-[100px]" />
          <div className="absolute -bottom-32 -left-32 w-[400px] h-[400px] bg-[#1E4E8C]/20 rounded-full blur-[90px]" />
        </div>

        <div className="relative lg:grid lg:grid-cols-2 lg:min-h-[620px]">
          {/* Left — copy */}
          <div className="flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-24 pt-20 pb-16 lg:py-0">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-2 mb-8 w-fit">
              <span className="w-2 h-2 rounded-full bg-[#8FD3D1]" />
              <span className="text-sm font-medium text-[#CBD5E1]">Built for grant-funded teams</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-serif font-normal text-white leading-[1.12] mb-6">
              Grant reporting shouldn&apos;t feel like a second job.
            </h1>

            <p className="text-lg text-[#94A3B8] leading-relaxed mb-10 max-w-lg">
              Grant Ledger keeps your expenses, receipts, milestones and submissions in one place — so you spend less time on paperwork and more time on the work that matters.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/auth/register"
                className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-semibold px-7 py-3.5 rounded-lg transition shadow-lg text-base"
              >
                Create your workspace <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-medium px-7 py-3.5 rounded-lg transition text-base"
              >
                Sign in
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-6">
              {['No spreadsheets', 'Full audit trail', 'Works for funders too'].map(t => (
                <span key={t} className="inline-flex items-center gap-2 text-sm text-[#94A3B8]">
                  <CheckCircle2 className="w-4 h-4 text-[#8FD3D1] shrink-0" />
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Right — photo, full bleed */}
          <div className="hidden lg:block relative">
            <img
              src="https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&q=85&auto=format&fit=crop"
              alt="Institution officer presenting a grant award to a startup founder across a desk"
              className="absolute inset-0 w-full h-full object-cover object-center"
              loading="eager"
            />
            {/* Dark gradient on left edge to blend into navy */}
            <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#16213A] to-transparent" />
            {/* Bottom overlay caption */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#16213A]/85 to-transparent px-8 py-7">
              <p className="text-sm font-medium text-white">Riverbend Innovation Trust</p>
              <p className="text-xs text-[#94A3B8] mt-0.5">Awarding the Climate-Smart Agriculture grant · 2026</p>
            </div>
            {/* Floating badge */}
            <div className="absolute bottom-8 right-8 bg-white rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 border border-[#DDD8CC]">
              <div className="w-9 h-9 rounded-full bg-[#E4F1E8] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-[#1D5E3A]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#16213A]">Tranche 2 approved</p>
                <p className="text-xs text-[#5A6275]">$50,000 released</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="relative border-t border-white/10 bg-white/5">
          <div className="mx-auto max-w-6xl px-6 py-7 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { value: '100%', label: 'Traceable spend' },
              { value: '4 steps', label: 'From award to payment' },
              { value: '0', label: 'Spreadsheets needed' },
              { value: '3 roles', label: 'One shared workspace' },
            ].map(s => (
              <div key={s.label}>
                <div className="text-2xl font-serif text-white">{s.value}</div>
                <div className="text-sm text-[#94A3B8] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="scroll-mt-20 py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl mb-14">
            <span className="inline-block text-sm font-semibold uppercase tracking-widest text-[#0E6466] mb-4">
              What it does
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              Everything you need to manage a grant properly
            </h2>
            <p className="text-base text-[#5A6275] leading-relaxed">
              We built this around how grant-funded teams actually work — not how accountants wish they did.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(f => (
              <div
                key={f.title}
                className="bg-white rounded-xl border border-[#DDD8CC] p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
              >
                <div className={`w-11 h-11 rounded-xl ${f.color} flex items-center justify-center mb-5`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-[#16213A] mb-2">{f.title}</h3>
                <p className="text-sm text-[#5A6275] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="scroll-mt-20 py-20 lg:py-28 bg-white border-y border-[#DDD8CC]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-block text-sm font-semibold uppercase tracking-widest text-[#0E6466] mb-4">
              How it works
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              You can be up and running today
            </h2>
            <p className="text-base text-[#5A6275] leading-relaxed">
              No lengthy onboarding. No training sessions. Just four steps and you're managing your grant properly.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-5 left-[calc(100%-10px)] w-full h-px bg-[#DDD8CC] z-0" />
                )}
                <div className="relative z-10">
                  <div className="w-10 h-10 rounded-full bg-[#0E6466] text-white flex items-center justify-center font-mono text-sm font-bold mb-5 shadow-sm">
                    {step.number}
                  </div>
                  <h3 className="text-base font-semibold text-[#16213A] mb-2">{step.title}</h3>
                  <p className="text-sm text-[#5A6275] leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-semibold px-8 py-3.5 rounded-lg transition text-base shadow-sm"
            >
              Start now — it's free <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Roles ── */}
      <section id="roles" className="scroll-mt-20 py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-block text-sm font-semibold uppercase tracking-widest text-[#0E6466] mb-4">
              Who it helps
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-4">
              One platform, built for both sides of a grant
            </h2>
            <p className="text-base text-[#5A6275] leading-relaxed">
              Founders and funders have always had different needs. Grant Ledger gives each side exactly what they need — and keeps them in sync.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {ROLES.map(r => (
              <div
                key={r.label}
                className={`${r.bg} rounded-xl border ${r.border} p-7 flex flex-col`}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 text-white shadow-sm"
                  style={{ backgroundColor: r.accent }}
                >
                  <r.icon className="w-6 h-6" />
                </div>
                <span
                  className="text-xs font-bold uppercase tracking-widest mb-3"
                  style={{ color: r.accent }}
                >
                  {r.label}
                </span>
                <h3 className="text-xl font-serif text-[#16213A] mb-3 leading-snug">{r.headline}</h3>
                <p className="text-sm text-[#5A6275] leading-relaxed mb-6">{r.description}</p>
                <ul className="space-y-2.5 mb-7 flex-1">
                  {r.perks.map(p => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-[#3E4A63]">
                      <CheckCircle2
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: r.accent }}
                      />
                      {p}
                    </li>
                  ))}
                </ul>
                <Link
                  to={r.href}
                  className="inline-flex items-center justify-center gap-2 text-white text-sm font-semibold px-5 py-3 rounded-lg transition hover:opacity-90"
                  style={{ backgroundColor: r.accent }}
                >
                  {r.cta} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trust strip ── */}
      <section className="py-16 bg-[#16213A]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid md:grid-cols-3 gap-10">
            {[
              {
                icon: FileText,
                title: 'Every figure has a source',
                body: "Nothing is reconstructed after the fact. Every number in a submission traces back to a journal entry, a receipt and the person who posted it.",
              },
              {
                icon: Users,
                title: 'People see what they need to see',
                body: "Founders see their workspace. Reviewers see submissions. Admins see the platform. Nobody stumbles into data that isn't theirs.",
              },
              {
                icon: Shield,
                title: 'The record never changes',
                body: "Approvals, rejections, disbursements — all written to an append-only log. If it happened, it's there. If it's not there, it didn't happen.",
              },
            ].map(item => (
              <div key={item.title} className="flex gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <item.icon className="w-5 h-5 text-[#8FD3D1]" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="scroll-mt-20 py-20 lg:py-28 bg-white border-t border-[#DDD8CC]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="text-center mb-12">
            <span className="inline-block text-sm font-semibold uppercase tracking-widest text-[#0E6466] mb-4">
              Questions
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A]">
              Things people usually ask
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-20 lg:py-28 bg-[#F7F5F0] border-t border-[#DDD8CC]">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-serif text-[#16213A] leading-tight mb-5">
            Your next submission can be the easy one.
          </h2>
          <p className="text-base text-[#5A6275] leading-relaxed mb-10 max-w-lg mx-auto">
            Set up your workspace today. By the time your next tranche is due, everything will already be in order.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 bg-[#0E6466] hover:bg-[#0A4F51] text-white font-semibold px-8 py-3.5 rounded-lg transition shadow-sm text-base"
            >
              Create your workspace <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/auth/login"
              className="inline-flex items-center gap-2 bg-white border border-[#DDD8CC] hover:border-[#0E6466] text-[#16213A] font-medium px-8 py-3.5 rounded-lg transition text-base"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-[#16213A]">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8">
            <div>
              <BrandMark light />
              <p className="mt-2 text-sm text-[#64748B] max-w-xs leading-relaxed">
                Grant accounting and governance, kept in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#64748B]">
              <a href="#features" className="hover:text-white transition">Features</a>
              <a href="#how-it-works" className="hover:text-white transition">How it works</a>
              <a href="#roles" className="hover:text-white transition">Who it helps</a>
              <a href="#faq" className="hover:text-white transition">FAQ</a>
              <Link to="/auth/login" className="hover:text-white transition">Sign in</Link>
              <Link to="/auth/register" className="hover:text-white transition">Register</Link>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#475569]">
            <span>© 2026 Grant Ledger</span>
            <span>Built for the people doing the work</span>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
