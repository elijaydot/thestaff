import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookHeart,
  Bot,
  CalendarCheck2,
  Camera,
  CircleHelp,
  Flame,
  Menu,
  Mic,
  Moon,
  ReceiptText,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
  Sun,
  Target,
  Users,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import staffLogoImage from "./assets/staff-logo.png";

const APP_URL = import.meta.env.VITE_APP_URL ?? "https://online.thestaffjournal.app";
const SUPPORT_EMAIL = "support@thestaffjournal.app";
const DONATE_URL = import.meta.env.VITE_DONATE_URL ?? `${APP_URL}/donate`;
const BLOG_URL = import.meta.env.VITE_BLOG_URL ?? "/blog";
const PLAY_STORE_URL =
  import.meta.env.VITE_PLAY_STORE_URL ?? "https://play.google.com/store/apps/details?id=com.thestaffjournal.app";
const APP_STORE_URL =
  import.meta.env.VITE_APP_STORE_URL ?? "https://apps.apple.com/us/search?term=the%20staff%20journal";

type Resource = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  readTime: string;
};

type PolicySection = {
  title: string;
  body?: string[];
  bullets?: string[];
};

const features = [
  {
    title: "Daily Gratitude Ritual",
    text: "Write quick gratitude entries with scripture, categories, media, and prayer intent in one flow.",
    icon: BookHeart,
  },
  {
    title: "Streaks and Milestones",
    text: "Build momentum with encouraging streaks, achievements, and a weekly grace shield.",
    icon: Flame,
  },
  {
    title: "Prayer Tracking",
    text: "Mark prayer requests and celebrate answered prayers as living reminders of faithfulness.",
    icon: ShieldCheck,
  },
  {
    title: "Insights and Reflection",
    text: "Review themes, consistency, and annual summaries to understand your spiritual growth.",
    icon: Bot,
  },
  {
    title: "Family and Challenges",
    text: "Stay accountable with loved ones through groups, challenge rooms, and shared encouragement.",
    icon: Users,
  },
  {
    title: "Gentle Habit Support",
    text: "Use reminders and smart timing suggestions to keep gratitude close every day.",
    icon: CalendarCheck2,
  },
];

const testimonials = [
  {
    quote:
      "The Staff Journal helped me turn gratitude from a thought into a daily worship habit.",
    name: "Rachel M.",
    role: "Worship Leader",
  },
  {
    quote:
      "Tracking answered prayers changed how I see hard seasons. I can actually see God's faithfulness over time.",
    name: "Daniel T.",
    role: "Young Adults Mentor",
  },
  {
    quote:
      "Our family challenge room made gratitude part of our nightly routine. It feels simple and meaningful.",
    name: "Alicia P.",
    role: "Parent of 3",
  },
];

const resources: Resource[] = [
  {
    slug: "build-a-five-minute-gratitude-rhythm",
    title: "How to Build a 5-Minute Gratitude Rhythm",
    category: "Guide",
    summary: "A practical template for starting and sustaining your daily remembrance habit.",
    readTime: "4 min read",
  },
  {
    slug: "seven-scriptures-for-spiritual-dry-seasons",
    title: "7 Scriptures for Days You Feel Spiritually Dry",
    category: "Devotional",
    summary: "A short reading plan for honest prayer and renewed perspective.",
    readTime: "5 min read",
  },
  {
    slug: "family-gratitude-challenges-that-stick",
    title: "Family Gratitude Challenges That Actually Stick",
    category: "Community",
    summary: "Simple challenge ideas for households, small groups, and ministry teams.",
    readTime: "6 min read",
  },
];

function getInitialTheme(): "light" | "dark" {
  const storedTheme = window.localStorage.getItem("staff-theme");
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function trackOutboundClick(label: string, url: string) {
  const analyticsData = {
    event: "cta_click",
    label,
    destination: url,
    location: "marketing-site",
  };

  const analyticsWindow = window as Window & {
    gtag?: (eventName: string, action: string, params: Record<string, string>) => void;
    dataLayer?: Array<Record<string, string>>;
  };

  if (typeof analyticsWindow.gtag === "function") {
    analyticsWindow.gtag("event", "select_content", analyticsData);
  }

  if (Array.isArray(analyticsWindow.dataLayer)) {
    analyticsWindow.dataLayer.push(analyticsData);
  }
}

const privacySections: PolicySection[] = [
  {
    title: "Overview",
    body: [
      "This Privacy Policy explains how THE STAFF (\"we\", \"us\", \"our\") collects, uses, and protects your information when you use the app. Our goal is to keep your gratitude journaling data private, secure, and under your control.",
    ],
  },
  {
    title: "Information We Collect",
    body: ["We collect only the information needed to deliver core app functionality:"],
    bullets: [
      "Account information, such as your email address and profile display name.",
      "Journal content you create, including entries, letters, prayers, and reflections.",
      "Media you choose to upload, such as photos and audio recordings.",
      "Operational telemetry (for example, app errors and diagnostic events) used to improve reliability.",
    ],
  },
  {
    title: "How We Use Your Information",
    bullets: [
      "Provide and maintain your journaling experience.",
      "Sync your data across devices when you are signed in.",
      "Send reminders and notifications only when you enable them.",
      "Improve product quality, performance, and accessibility.",
    ],
  },
  {
    title: "Legal Bases and Consent",
    body: [
      "Where required by law, we process data based on your consent, our contractual obligation to provide the app, and our legitimate interests in security and product reliability.",
      "You may withdraw optional consents (for example, smart features and notifications) in app settings at any time.",
    ],
  },
  {
    title: "Data Storage and Security",
    body: [
      "We apply industry-standard safeguards to protect your data in transit and at rest. While no method of transmission or storage is 100% secure, we continuously improve our controls and monitor for abuse.",
    ],
  },
  {
    title: "Permissions We Request",
    body: ["Our app requests the following permissions:"],
    bullets: [
      "Camera: Capture photos for journal entries.",
      "Microphone: Record voice notes and audio reflections.",
      "Photos/Storage: Select and save media you attach to entries.",
      "Notifications: Deliver reminders and updates you opt into.",
    ],
  },
  {
    title: "Data Sharing",
    body: [
      "We do not sell your personal data. We share data only with essential service providers that help us run the app (for example, authentication, storage, and delivery services) under contractual confidentiality and security obligations.",
    ],
  },
  {
    title: "Data Retention",
    body: [
      "We retain your data while your account is active, or as needed to provide the service and meet legal obligations. You can request account deletion and data export from support.",
    ],
  },
  {
    title: "Your Rights",
    bullets: [
      "Access a copy of your personal data.",
      "Correct inaccurate or incomplete data.",
      "Request deletion of your account and associated data.",
      "Export your journal content in supported formats.",
    ],
  },
  {
    title: "Changes to This Policy",
    body: [
      'We may update this policy periodically. Material updates will be reflected by changing the "Last updated" date and, where appropriate, by in-app notice.',
    ],
  },
  {
    title: "Contact Us",
    body: [
      "For privacy questions or rights requests, contact support@thestaffjournal.app.",
      "We typically respond within 24-48 hours.",
    ],
  },
];

const termsSections: PolicySection[] = [
  {
    title: "Acceptance of Terms",
    body: [
      "By downloading, installing, or using THE STAFF (\"Service\"), you agree to these Terms of Service. If you do not agree, do not use the Service.",
    ],
  },
  {
    title: "Description of Service",
    body: ["THE STAFF is a gratitude journaling application that allows you to:"],
    bullets: [
      "Create entries with text, photos, audio, and scripture references.",
      "Track prayers, reflections, streaks, and milestones.",
      "Share selected content through supported collaboration features.",
      "View analytics and insights from your journaling activity.",
    ],
  },
  {
    title: "User Responsibilities",
    bullets: [
      "You are responsible for account confidentiality and activities under your account.",
      "You agree to provide accurate information and keep it updated.",
      "You must use the Service in compliance with applicable laws and regulations.",
      "You are responsible for content you create, upload, or share.",
      "You must not attempt unauthorized access to systems, accounts, or data.",
    ],
  },
  {
    title: "Content Ownership and Rights",
    body: [
      "You retain ownership of your content. You grant us a limited, revocable license to host, process, and display your content solely to operate and improve the Service for you.",
    ],
  },
  {
    title: "Privacy and Data Protection",
    body: [
      "Your privacy matters. Our Privacy Policy explains how we collect, use, and protect information. The Privacy Policy is incorporated into these Terms by reference.",
    ],
  },
  {
    title: "Prohibited Uses",
    bullets: [
      "Using the Service for unlawful, abusive, deceptive, or harmful activities.",
      "Uploading malware or attempting to exploit app vulnerabilities.",
      "Harassing, threatening, or impersonating others.",
      "Attempting reverse engineering except where legally permitted.",
      "Interfering with platform integrity, availability, or security controls.",
    ],
  },
  {
    title: "Subscriptions and Billing",
    body: [
      "If paid features are offered, pricing, renewal terms, and cancellation details are shown before purchase. App store billing terms may apply based on your platform.",
    ],
  },
  {
    title: "Service Availability and Changes",
    body: [
      "We work to keep the Service available and reliable, but do not guarantee uninterrupted operation. We may modify features, perform maintenance, or discontinue features when needed.",
    ],
  },
  {
    title: "Account Suspension or Termination",
    body: [
      "You may stop using the Service at any time. We may suspend or terminate accounts that violate these Terms or create legal/security risk.",
    ],
  },
  {
    title: "Disclaimer of Warranties",
    body: [
      'The Service is provided "as is" and "as available" without warranties of any kind, express or implied, except where prohibited by law.',
    ],
  },
  {
    title: "Limitation of Liability",
    body: [
      "To the extent permitted by law, we are not liable for indirect, incidental, consequential, special, exemplary, or punitive damages arising from your use of the Service.",
    ],
  },
  {
    title: "Governing Law",
    body: [
      "These Terms are governed by applicable laws of the jurisdiction in which the service provider operates, unless otherwise required by local consumer protection law.",
    ],
  },
  {
    title: "Changes to Terms",
    body: [
      'We may update these Terms periodically. Material updates will be reflected by changing the "Last updated" date and, where appropriate, through in-app notice.',
    ],
  },
  {
    title: "Contact Information",
    body: [
      "Questions about these Terms can be sent to support@thestaffjournal.app.",
      "Support response target: 24-48 hours.",
    ],
  },
];

function formatPolicyDate() {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

function sectionId(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<MarketingPage />} />
      <Route path="/app" element={<AppBridgePage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
    </Routes>
  );
}

function MarketingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("staff-theme", theme);
  }, [theme]);

  const nav = useMemo(
    () => [
      { label: "Mission", href: "#mission" },
      { label: "Staff", href: "#staff-visual" },
      { label: "How It Works", href: "#how-it-works" },
      { label: "Features", href: "#features" },
      { label: "Testimonials", href: "#testimonials" },
      { label: "Blog", href: BLOG_URL },
      { label: "Resources", href: "#resources" },
      { label: "Donate", href: "#donate" },
      { label: "Download", href: "#download" },
      { label: "Support", href: "#support" },
    ],
    [],
  );

  return (
    <div className="relative overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur-lg">
        <nav className="container flex h-16 items-center justify-between" aria-label="Main navigation">
          <a href="#" className="flex items-center gap-3">
            <img src={staffLogoImage} alt="The Staff Journal logo" className="h-10 w-auto object-contain" />
            <span className="font-display text-lg tracking-wide">The Staff Journal</span>
          </a>
          <div className="hidden items-center gap-6 md:flex">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className="text-sm text-foreground/80 hover:text-foreground">
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              className="glass rounded-full p-2"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              className="glass rounded-full p-2 md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            <a
              href={APP_URL}
              onClick={() => trackOutboundClick("nav_open_app", APP_URL)}
              className="hidden rounded-full bg-primary px-4 py-2 text-sm font-medium text-white shadow-glass md:block"
            >
              Open App
            </a>
          </div>
        </nav>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="glass mx-4 mb-4 rounded-2xl p-4 md:hidden"
            >
              <div className="flex flex-col gap-3">
                {nav.map((item) => (
                  <a key={item.href} href={item.href} className="text-sm" onClick={() => setMenuOpen(false)}>
                    {item.label}
                  </a>
                ))}
                <a
                  href={APP_URL}
                  onClick={() => trackOutboundClick("menu_open_app", APP_URL)}
                  className="mt-2 rounded-xl bg-primary px-4 py-2 text-center text-sm text-white"
                >
                  Open App
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content">
        <section className="container py-16 md:py-20">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-wider">
                <Sparkles size={14} /> Faith-centered gratitude app
              </p>
              <h1 className="font-display text-4xl leading-tight md:text-5xl">
                Remember God's faithfulness, one carved gratitude at a time.
              </h1>
              <p className="mt-5 max-w-xl text-foreground/80">
                The Staff Journal helps you capture blessings, track prayers, and build a meaningful daily spiritual
                rhythm through a beautifully designed reflection experience.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={APP_URL}
                  onClick={() => trackOutboundClick("hero_open_journal", APP_URL)}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-white"
                >
                  Open My Journal <ArrowRight size={16} />
                </a>
                <a href="#how-it-works" className="inline-flex rounded-full border px-6 py-3 text-sm font-medium">
                  See How It Works
                </a>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="glass relative rounded-3xl p-6 shadow-glass"
            >
              <img
                src={staffLogoImage}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -right-6 h-40 w-auto opacity-10"
              />
              <div className="absolute -right-5 -top-5 animate-float-slow rounded-2xl border bg-card p-3 text-xs shadow-glass">
                <p className="font-medium">Today's Blessing</p>
                <p className="mt-1 text-foreground/70">Grace in ordinary moments.</p>
              </div>
              <p className="text-xs uppercase tracking-[0.16em] text-foreground/60">Today</p>
              <h2 className="mt-3 font-display text-2xl">What are you grateful for?</h2>
              <div className="mt-4 rounded-2xl border bg-card/75 p-4 text-sm text-foreground/80">
                I am thankful for the peace God gave me during a difficult conversation today...
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border bg-card/70 p-3">Prayer request: On</div>
                <div className="rounded-xl border bg-card/70 p-3">Streak: 12 days</div>
              </div>
              <button className="mt-5 w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-black">
                Carve a Remembrance
              </button>
            </motion.div>
          </div>
        </section>

        <section id="mission" className="container py-12 md:py-14">
          <div className="glass rounded-3xl p-7 md:p-10">
            <h2 className="font-display text-3xl">Our Mission</h2>
            <p className="mt-4 max-w-3xl text-foreground/80">
              We built The Staff Journal to help believers practice daily remembrance. In Scripture, moments of God's
              faithfulness were marked so they would not be forgotten. This app brings that same spirit into modern
              life through simple journaling, prayer testimony, and shared encouragement.
            </p>
          </div>
        </section>

        <section id="staff-visual" className="container py-12 md:py-14">
          <div className="glass overflow-hidden rounded-3xl p-6 md:p-10">
            <div className="grid items-center gap-8 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-foreground/65">The Signature Experience</p>
                <h2 className="mt-3 font-display text-3xl">Your staff fills with marks of remembrance.</h2>
                <p className="mt-4 text-sm text-foreground/80">
                  Every gratitude you record becomes a visible mark on your staff, helping you see spiritual growth over
                  time. This visual is inspired by your in-app staff experience and keeps the same rich, warm tone.
                </p>
                <div className="mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" />
                  70 marks so far
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative mx-auto w-full max-w-md"
              >
                <img
                  src="/staff-marks.png"
                  alt="The Staff view with colorful marked beads and a 70 mark count"
                  className="w-full rounded-3xl border border-white/10 object-cover shadow-glass"
                  loading="lazy"
                />
              </motion.div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="container py-12 md:py-14">
          <h2 className="font-display text-3xl">How It Works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Capture",
                text: "Write your gratitude, add a verse, attach a photo or voice note, and mark prayer intent.",
                icon: Sparkles,
              },
              {
                title: "Carve",
                text: "Save your remembrance, build streaks, and celebrate spiritual milestones with gentle motivation.",
                icon: Target,
              },
              {
                title: "Reflect & Share",
                text: "Revisit entries, track answered prayers, and encourage others in family groups and challenges.",
                icon: Users,
              },
            ].map((step, i) => (
              <motion.article
                key={step.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass rounded-2xl p-5"
              >
                <step.icon className="text-accent" size={22} />
                <h3 className="mt-4 text-xl font-medium">{step.title}</h3>
                <p className="mt-2 text-sm text-foreground/75">{step.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="features" className="container py-12 md:py-14">
          <h2 className="font-display text-3xl">Key Features</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="glass rounded-2xl p-5"
              >
                <feature.icon size={22} className="text-accent" />
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-foreground/75">{feature.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="testimonials" className="container py-12 md:py-14">
          <h2 className="font-display text-3xl">Stories from the Community</h2>
          <p className="mt-3 text-sm text-foreground/70">Stories shared by early users building a daily gratitude habit.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {testimonials.map((item) => (
              <article key={item.name} className="glass rounded-2xl p-5">
                <p className="text-sm leading-relaxed text-foreground/85">"{item.quote}"</p>
                <p className="mt-5 text-sm font-semibold">{item.name}</p>
                <p className="text-xs text-foreground/65">{item.role}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="resources" className="container py-12 md:py-14">
          <h2 className="font-display text-3xl">Blog & Resources</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {resources.map((item) => (
              <article key={item.title} className="glass rounded-2xl p-5">
                <p className="text-xs uppercase tracking-wider text-foreground/60">{item.category}</p>
                <h3 className="mt-3 text-lg font-medium">{item.title}</h3>
                <p className="mt-2 text-sm text-foreground/75">{item.summary}</p>
                <p className="mt-3 text-xs text-foreground/60">{item.readTime}</p>
                <a
                  href={BLOG_URL}
                  onClick={() => trackOutboundClick(`resource_open_blog_${item.slug}`, BLOG_URL)}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"
                >
                  Read on Blog <ArrowRight size={14} />
                </a>
              </article>
            ))}
          </div>
          <a
            href={BLOG_URL}
            onClick={() => trackOutboundClick("resources_browse_blog", BLOG_URL)}
            className="mt-6 inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-medium"
          >
            Browse All Blog Posts <ArrowRight size={15} />
          </a>
        </section>

        <section id="donate" className="container py-12 md:py-14">
          <div className="glass rounded-3xl p-8 md:p-10">
            <h2 className="font-display text-3xl">Support the Mission</h2>
            <p className="mt-4 max-w-2xl text-foreground/80">
              The Staff Journal is offered to users for free. If this ministry helps your faith journey, your donation
              helps us keep improving the app, supporting families, and expanding gratitude resources for more people.
            </p>
            <a
              href={DONATE_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackOutboundClick("donate_support_mission", DONATE_URL)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-white"
            >
              Donate to Support <ArrowRight size={16} />
            </a>
          </div>
        </section>

        <section id="download" className="container py-12 md:py-14">
          <div className="glass rounded-3xl p-7 md:p-9">
            <p className="text-xs uppercase tracking-[0.15em] text-foreground/70">Mobile Apps</p>
            <h2 className="mt-2 font-display text-3xl">Download The Staff Journal</h2>
            <p className="mt-3 max-w-2xl text-sm text-foreground/80">
              Prefer native apps? Install on Android or iPhone and keep your gratitude practice with you everywhere.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackOutboundClick("download_google_play", PLAY_STORE_URL)}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-white"
              >
                Get it on Google Play <ArrowRight size={15} />
              </a>
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackOutboundClick("download_app_store", APP_STORE_URL)}
                className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-medium"
              >
                Download on the App Store <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>

        <section id="support" className="container py-12 md:py-14">
          <div className="glass rounded-3xl p-7 md:p-9">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-foreground/70">
                  <CircleHelp size={14} />
                  Support
                </p>
                <h2 className="mt-2 font-display text-3xl">Need help with your gratitude journey?</h2>
                <p className="mt-3 max-w-2xl text-sm text-foreground/80">
                  Our team is here for account, technical, and app guidance questions. We typically reply as quickly as
                  possible.
                </p>
              </div>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                onClick={() => trackOutboundClick("support_email", `mailto:${SUPPORT_EMAIL}`)}
                className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-white"
              >
                Email Support
              </a>
            </div>
            <p className="mt-4 text-sm text-foreground/75">
              Contact:{" "}
              <a className="font-medium text-primary underline" href={`mailto:${SUPPORT_EMAIL}`}>
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6">
        <div className="container flex flex-col justify-between gap-4 text-sm text-foreground/70 md:flex-row">
          <p>© {new Date().getFullYear()} All rights reserved. LIDEON Technologies for grateful hearts.</p>
          <div className="flex gap-4">
            <a href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
              Google Play
            </a>
            <a href={APP_STORE_URL} target="_blank" rel="noreferrer">
              App Store
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`}>Support</a>
            <a href={BLOG_URL}>Blog</a>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/app">Open App Route</Link>
          </div>
        </div>
      </footer>

      <a
        href={APP_URL}
        aria-label="Open My Journal"
        onClick={() => trackOutboundClick("floating_open_journal", APP_URL)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white shadow-glass transition hover:translate-y-[-1px] md:bottom-6 md:right-6"
      >
        <BookHeart size={16} />
        Open My Journal
      </a>
    </div>
  );
}

function PrivacyPage() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <div className="relative overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur-lg">
        <nav className="container flex h-16 items-center justify-between" aria-label="Privacy page navigation">
          <Link to="/" className="flex items-center gap-3">
            <img src={staffLogoImage} alt="The Staff Journal logo" className="h-10 w-auto object-contain" />
            <span className="font-display text-lg tracking-wide">The Staff Journal</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              className="glass rounded-full p-2"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <Link
              to="/"
              className="hidden rounded-full border px-4 py-2 text-sm font-medium text-foreground/85 md:inline-flex"
            >
              Back to site
            </Link>
          </div>
        </nav>
      </header>

      <main className="container py-14 md:py-20">
        <PolicyHero
          badgeIcon={<ShieldPlus size={14} className="text-accent" />}
          badgeLabel="Privacy Policy"
          title="Your journal is personal. Your privacy should be too."
          description="This Privacy Policy explains how THE STAFF collects, uses, and protects your information while keeping your gratitude journaling experience private, secure, and under your control."
          contactLabel="Contact support"
        />

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Core account data",
              text: "Email address and profile display name used to provide your signed-in experience.",
              icon: ShieldCheck,
            },
            {
              title: "Journal content",
              text: "Entries, letters, prayers, reflections, and the media you choose to attach.",
              icon: BookHeart,
            },
            {
              title: "Permissions",
              text: "Camera, microphone, storage, and notifications only for the features you enable.",
              icon: Camera,
            },
            {
              title: "Reliability signals",
              text: "Operational telemetry like app errors and diagnostics to improve reliability.",
              icon: Mic,
            },
          ].map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="glass rounded-2xl p-5"
            >
              <item.icon size={20} className="text-accent" />
              <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-foreground/75">{item.text}</p>
            </motion.article>
          ))}
        </section>

        <PolicyContent sections={privacySections} />

        <section className="mt-8">
          <div className="glass rounded-3xl p-7 md:p-9">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-foreground/60">Need a privacy response?</p>
                <h2 className="mt-2 font-display text-3xl">Contact us about privacy or your data rights.</h2>
                <p className="mt-3 max-w-2xl text-sm text-foreground/80">
                  For privacy questions, rights requests, account deletion, or data export support, email our team and
                  we typically respond within 24-48 hours.
                </p>
              </div>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-white"
              >
                Email Privacy Support
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function TermsPage() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <div className="relative overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur-lg">
        <nav className="container flex h-16 items-center justify-between" aria-label="Terms page navigation">
          <Link to="/" className="flex items-center gap-3">
            <img src={staffLogoImage} alt="The Staff Journal logo" className="h-10 w-auto object-contain" />
            <span className="font-display text-lg tracking-wide">The Staff Journal</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              className="glass rounded-full p-2"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <Link
              to="/"
              className="hidden rounded-full border px-4 py-2 text-sm font-medium text-foreground/85 md:inline-flex"
            >
              Back to site
            </Link>
          </div>
        </nav>
      </header>

      <main className="container py-14 md:py-20">
        <PolicyHero
          badgeIcon={<ReceiptText size={14} className="text-accent" />}
          badgeLabel="Terms of Service"
          title="Clear terms for using The Staff Journal."
          description="These Terms of Service explain the rules, rights, responsibilities, and expectations that apply when you download, access, or use THE STAFF."
          contactLabel="Questions about terms"
        />

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Use of the service",
              text: "Use THE STAFF lawfully and responsibly, and only in ways that respect other users and the platform.",
              icon: ShieldCheck,
            },
            {
              title: "Your content",
              text: "You keep ownership of your journal content while allowing limited service operation rights.",
              icon: BookHeart,
            },
            {
              title: "Account responsibility",
              text: "You are responsible for your account security, accuracy of information, and activity under your account.",
              icon: Users,
            },
            {
              title: "Changes and availability",
              text: "Features may evolve over time, and service availability is provided without a guarantee of uninterrupted operation.",
              icon: Sparkles,
            },
          ].map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="glass rounded-2xl p-5"
            >
              <item.icon size={20} className="text-accent" />
              <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-foreground/75">{item.text}</p>
            </motion.article>
          ))}
        </section>

        <PolicyContent sections={termsSections} />

        <section className="mt-8">
          <div className="glass rounded-3xl p-7 md:p-9">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-foreground/60">Need help understanding these terms?</p>
                <h2 className="mt-2 font-display text-3xl">Contact us with terms or billing questions.</h2>
                <p className="mt-3 max-w-2xl text-sm text-foreground/80">
                  If you have questions about these Terms of Service, account access, or platform policies, email our
                  support team and we typically respond within 24-48 hours.
                </p>
              </div>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-white"
              >
                Email Terms Support
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

type PolicyHeroProps = {
  badgeIcon: ReactNode;
  badgeLabel: string;
  title: string;
  description: string;
  contactLabel: string;
};

function PolicyHero({ badgeIcon, badgeLabel, title, description, contactLabel }: PolicyHeroProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-[2rem] p-7 shadow-glass md:p-10"
    >
      <div className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em] text-foreground/70">
          {badgeIcon} {badgeLabel}
        </p>
        <h1 className="mt-5 font-display text-4xl leading-tight md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-foreground/80 md:text-base">{description}</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm text-foreground/75">
          <span className="rounded-full border px-4 py-2">Last updated: {formatPolicyDate()}</span>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="rounded-full border px-4 py-2 hover:text-foreground">
            {contactLabel}
          </a>
        </div>
      </div>
    </motion.section>
  );
}

type PolicyContentProps = {
  sections: PolicySection[];
};

function PolicyContent({ sections }: PolicyContentProps) {
  return (
    <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <aside className="glass rounded-3xl p-6 md:p-7 lg:sticky lg:top-24 lg:h-fit">
        <p className="text-xs uppercase tracking-[0.16em] text-foreground/60">On this page</p>
        <nav className="mt-4 flex flex-col gap-3 text-sm">
          {sections.map((section) => (
            <a key={section.title} href={`#${sectionId(section.title)}`} className="text-foreground/75 hover:text-foreground">
              {section.title}
            </a>
          ))}
        </nav>
      </aside>

      <div className="space-y-5">
        {sections.map((section, index) => (
          <motion.section
            key={section.title}
            id={sectionId(section.title)}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.03 }}
            className="glass rounded-3xl p-6 md:p-8"
          >
            <h2 className="font-display text-2xl md:text-3xl">{section.title}</h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-foreground/80 md:text-base">
              {section.body?.map((paragraph: string) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets ? (
                <ul className="space-y-3 pl-5">
                  {section.bullets.map((bullet: string) => (
                    <li key={bullet} className="list-disc marker:text-accent">
                      {bullet}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </motion.section>
        ))}
      </div>
    </section>
  );
}

function AppBridgePage() {
  const [showFrame, setShowFrame] = useState(true);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [frameUnavailable, setFrameUnavailable] = useState(false);

  useEffect(() => {
    if (!showFrame) {
      return;
    }

    setFrameLoaded(false);
    setFrameUnavailable(false);

    const frameTimeout = window.setTimeout(() => {
      setFrameUnavailable(true);
    }, 3500);

    return () => {
      window.clearTimeout(frameTimeout);
    };
  }, [showFrame]);

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/" className="text-sm font-medium text-foreground/75 hover:text-foreground">
            ← Back to site
          </Link>
          <a
            href={APP_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Open in New Tab
          </a>
        </div>

        <section className="glass rounded-3xl p-5 md:p-8">
          <h1 className="font-display text-3xl">Your Journal</h1>
          <p className="mt-2 text-sm text-foreground/75">
            This route keeps the experience seamless by loading the live app below when embedding is allowed.
          </p>
          <div className="mt-4">
            <button className="text-sm underline" onClick={() => setShowFrame((v) => !v)}>
              {showFrame ? "Use link-only mode instead" : "Try embedded mode again"}
            </button>
          </div>
          {showFrame ? (
            <>
              {!frameLoaded && !frameUnavailable ? (
                <div className="mt-5 flex h-[30vh] items-center justify-center rounded-2xl border border-dashed text-sm text-foreground/65">
                  Loading your journal experience...
                </div>
              ) : null}

              <iframe
                title="The Staff Journal app"
                src={APP_URL}
                onLoad={() => {
                  setFrameLoaded(true);
                  setFrameUnavailable(false);
                }}
                className={`mt-5 h-[75vh] w-full rounded-2xl border ${!frameLoaded ? "hidden" : "block"}`}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />

              {frameUnavailable ? (
                <div className="mt-5 rounded-2xl border border-dashed p-5 text-sm text-foreground/75">
                  Embedding appears to be blocked in this browser. Use Open in New Tab for the full app experience.
                </div>
              ) : null}
            </>
          ) : null}
          <p className="mt-4 text-xs text-foreground/65">If embedding is blocked, use the Open in New Tab button above.</p>
        </section>
      </div>
    </main>
  );
}

export default App;
