import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookHeart,
  Bot,
  CalendarCheck2,
  CircleHelp,
  Flame,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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

function App() {
  return (
    <Routes>
      <Route path="/" element={<MarketingPage />} />
      <Route path="/app" element={<AppBridgePage />} />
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
          <p>© {new Date().getFullYear()} The Staff Journal. Made for grateful hearts.</p>
          <div className="flex gap-4">
            <a href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
              Google Play
            </a>
            <a href={APP_STORE_URL} target="_blank" rel="noreferrer">
              App Store
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`}>Support</a>
            <a href={BLOG_URL}>Blog</a>
            <a href={`${APP_URL}/privacy`} target="_blank" rel="noreferrer">
              Privacy
            </a>
            <a href={`${APP_URL}/terms`} target="_blank" rel="noreferrer">
              Terms
            </a>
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
