"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Cloud,
  FileText,
  Folder,
  FolderOpen,
  Grid2X2,
  Home,
  LayoutDashboard,
  LockKeyhole,
  Monitor,
  MoreHorizontal,
  Search,
  Settings,
  StickyNote,
  Terminal,
  Wifi,
  X,
} from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/utils/cn";

interface DesktopItem {
  label: string;
  type: "folder" | "file" | "app";
  Icon: typeof Folder;
  tone?: string;
}

const DESKTOP_ITEMS: DesktopItem[] = [
  { label: "This PC", type: "folder", Icon: Monitor },
  { label: "Projects", type: "folder", Icon: Folder },
  { label: "Notes", type: "file", Icon: StickyNote, tone: "text-amber-300" },
  { label: "Archive", type: "folder", Icon: Archive },
];

const APPS = [
  { label: "Home", Icon: Home },
  { label: "Calendar", Icon: CalendarDays },
  { label: "Notes", Icon: StickyNote },
  { label: "Terminal", Icon: Terminal },
  { label: "Settings", Icon: Settings },
];

export function DesktopHome() {
  const desktopRef = React.useRef<HTMLElement>(null);
  const [startOpen, setStartOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [activeWindow, setActiveWindow] = React.useState<"home" | "projects" | "notes">("home");
  const [completed, setCompleted] = React.useState<string[]>(["reply"]);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const root = desktopRef.current;
    if (!root) return;

    const handlePointerMove = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      root.style.setProperty("--flow-x", `${x * 16}px`);
      root.style.setProperty("--flow-y", `${y * 12}px`);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  const toggleTask = (id: string) => {
    setCompleted((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const openApp = (label: string) => {
    if (label === "Notes") setActiveWindow("notes");
    else if (label === "Projects") setActiveWindow("projects");
    else setActiveWindow("home");
    setStartOpen(false);
    setSearchOpen(false);
  };

  return (
    <main
      ref={desktopRef}
      id="orovi-main"
      className="desktop-surface relative min-h-dvh overflow-hidden bg-[#080b10] text-[#f3f6fa] selection:bg-[#5b9bd5]/35"
    >
      <div aria-hidden="true" className="desktop-wallpaper pointer-events-none absolute inset-0">
        <div className="desktop-wallpaper-orb desktop-wallpaper-orb-a" />
        <div className="desktop-wallpaper-orb desktop-wallpaper-orb-b" />
        <div className="desktop-wallpaper-orb desktop-wallpaper-orb-c" />
        <div className="desktop-wallpaper-grid" />
        <div className="desktop-flow-line desktop-flow-line-a" />
        <div className="desktop-flow-line desktop-flow-line-b" />
      </div>

      <div className="relative flex min-h-dvh flex-col px-4 pb-20 pt-4 sm:px-7 sm:pt-7 lg:px-10">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-white/90"
            aria-label="Orovi home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] shadow-[0_8px_30px_rgba(0,0,0,.18)]">
              <BrandMark size={24} className="text-white" />
            </span>
            <span className="text-sm font-semibold tracking-[0.02em]">Orovi desktop</span>
          </Link>

          <div className="hidden items-center gap-3 text-xs text-white/55 sm:flex">
            <span className="flex items-center gap-1.5">
              <LockKeyhole className="h-3.5 w-3.5" /> Private workspace
            </span>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <span>Windows-inspired, not Windows-limited</span>
          </div>

          <Link
            href="/login"
            className="rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
          >
            Sign in
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-[1460px] flex-1 items-center justify-center py-8 lg:py-12">
          <section className="desktop-window w-full overflow-hidden rounded-[22px] border border-white/[0.16] bg-[#111821]/80 shadow-[0_30px_100px_rgba(0,0,0,.48)] backdrop-blur-2xl">
            <div className="flex h-11 items-center justify-between border-b border-white/[0.08] bg-white/[0.035] px-4 sm:px-5">
              <div className="flex items-center gap-3 text-xs text-white/60">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#3a76aa]/30 text-[#9bc9f1]">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                </span>
                <span>Personal workspace</span>
                <ChevronRight className="h-3.5 w-3.5 text-white/25" />
                <span className="text-white/85">Home</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Minimize window"
                  className="flex h-7 w-8 items-center justify-center rounded-md text-white/45 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="mt-2 block h-px w-3 bg-current" />
                </button>
                <button
                  type="button"
                  aria-label="Maximize window"
                  className="flex h-7 w-8 items-center justify-center rounded-md text-white/45 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="block h-3 w-3 rounded-[2px] border border-current" />
                </button>
                <button
                  type="button"
                  aria-label="Close window"
                  className="flex h-7 w-8 items-center justify-center rounded-md text-white/45 transition hover:bg-[#c94f5c] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid min-h-[560px] lg:grid-cols-[220px_minmax(0,1fr)]">
              <aside className="hidden border-r border-white/[0.08] bg-black/10 p-3 lg:block">
                <div className="mb-5 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  Places
                </div>
                <nav className="space-y-1" aria-label="Desktop navigation">
                  <SideNavItem
                    active
                    Icon={Home}
                    label="Home"
                    onClick={() => setActiveWindow("home")}
                  />
                  <SideNavItem
                    Icon={FolderOpen}
                    label="Projects"
                    onClick={() => setActiveWindow("projects")}
                  />
                  <SideNavItem
                    Icon={StickyNote}
                    label="Notes"
                    onClick={() => setActiveWindow("notes")}
                  />
                </nav>
                <div className="my-5 border-t border-white/[0.08]" />
                <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  Pinned
                </div>
                <nav className="space-y-1">
                  <SideNavItem
                    Icon={CalendarDays}
                    label="Calendar"
                    onClick={() => setActiveWindow("home")}
                  />
                  <SideNavItem
                    Icon={Settings}
                    label="Settings"
                    onClick={() => setActiveWindow("home")}
                  />
                </nav>
                <div className="mt-auto hidden rounded-xl border border-white/10 bg-white/[0.035] p-3 xl:block">
                  <div className="mb-2 flex items-center gap-2 text-xs text-white/75">
                    <Cloud className="h-3.5 w-3.5 text-[#8ebde6]" /> Synced
                  </div>
                  <p className="text-[11px] leading-relaxed text-white/40">
                    Everything is up to date across your devices.
                  </p>
                </div>
              </aside>

              <div className="min-w-0 bg-white/[0.012] p-5 sm:p-7 lg:p-9">
                {activeWindow === "home" ? (
                  <HomeView completed={completed} onToggleTask={toggleTask} onOpenApp={openApp} />
                ) : activeWindow === "projects" ? (
                  <ProjectsView onBack={() => setActiveWindow("home")} />
                ) : (
                  <NotesView onBack={() => setActiveWindow("home")} />
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <LandingMarketing />

      {startOpen ? (
        <div className="absolute bottom-[5.25rem] left-1/2 z-30 w-[min(92vw,430px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/15 bg-[#18222e]/95 p-4 shadow-[0_24px_80px_rgba(0,0,0,.55)] backdrop-blur-2xl">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search apps, files, settings"
              className="h-10 w-full rounded-lg border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#79aede]/60"
            />
          </div>
          <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
            Pinned
          </p>
          <div className="grid grid-cols-3 gap-2">
            {APPS.filter((app) => app.label.toLowerCase().includes(query.toLowerCase())).map(
              ({ label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => openApp(label)}
                  className="flex flex-col items-center gap-2 rounded-xl px-2 py-3 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#a9ccec]">
                    <Icon className="h-5 w-5" />
                  </span>
                  {label}
                </button>
              ),
            )}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 text-[11px] text-white/40">
            <span>Built for focus</span>
            <Link href="/dashboard" className="text-[#a9ccec] hover:text-white">
              Open Orovi <ChevronRight className="inline h-3 w-3" />
            </Link>
          </div>
        </div>
      ) : null}

      {searchOpen ? (
        <div className="absolute inset-x-4 top-20 z-20 mx-auto max-w-xl rounded-xl border border-white/15 bg-[#17212c]/95 p-2 shadow-2xl backdrop-blur-2xl sm:inset-x-auto sm:left-1/2 sm:w-[min(90vw,540px)] sm:-translate-x-1/2">
          <div className="flex items-center gap-3 px-3 py-2">
            <Search className="h-4 w-4 text-white/45" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search this desktop"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="text-white/40 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="border-t border-white/[0.08] px-3 py-2 text-xs text-white/45">
            Try “projects”, “notes”, or “calendar”.
          </div>
        </div>
      ) : null}

      <footer className="desktop-taskbar fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-between border-t border-white/10 bg-[#111821]/85 px-3 shadow-[0_-10px_40px_rgba(0,0,0,.18)] backdrop-blur-2xl sm:px-6">
        <button
          type="button"
          aria-label="Open Start menu"
          onClick={() => {
            setStartOpen((open) => !open);
            setSearchOpen(false);
          }}
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg transition",
            startOpen
              ? "bg-white/15 text-white"
              : "text-white/65 hover:bg-white/10 hover:text-white",
          )}
        >
          <Grid2X2 className="h-5 w-5" />
        </button>
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5">
          <TaskbarButton
            label="Search"
            onClick={() => {
              setSearchOpen((open) => !open);
              setStartOpen(false);
            }}
          >
            <Search className="h-[18px] w-[18px]" />
          </TaskbarButton>
          <TaskbarButton
            label="Home"
            active={activeWindow === "home"}
            onClick={() => openApp("Home")}
          >
            <Home className="h-[18px] w-[18px]" />
          </TaskbarButton>
          <TaskbarButton
            label="Projects"
            active={activeWindow === "projects"}
            onClick={() => openApp("Projects")}
          >
            <Folder className="h-[18px] w-[18px]" />
          </TaskbarButton>
          <TaskbarButton
            label="Notes"
            active={activeWindow === "notes"}
            onClick={() => openApp("Notes")}
          >
            <StickyNote className="h-[18px] w-[18px]" />
          </TaskbarButton>
        </div>
        <div className="flex items-center gap-3 text-white/55">
          <div className="hidden items-center gap-2 sm:flex">
            <Wifi className="h-4 w-4" />
            <Cloud className="h-4 w-4" />
          </div>
          <div className="hidden h-6 w-px bg-white/10 sm:block" />
          <div className="text-right text-[11px] leading-tight">
            <div className="text-white/80">10:42 AM</div>
            <div>Thu, Aug 16</div>
          </div>
          <button
            type="button"
            aria-label="Notifications"
            className="rounded-md p-1.5 transition hover:bg-white/10 hover:text-white"
          >
            <Bell className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </main>
  );
}

function HomeView({
  completed,
  onToggleTask,
  onOpenApp,
}: {
  completed: string[];
  onToggleTask: (id: string) => void;
  onOpenApp: (label: string) => void;
}) {
  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-medium text-[#86b5df]">Thursday, August 16</p>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[2.45rem]">
            Good morning.
          </h1>
          <p className="mt-2 text-sm text-white/45">
            A clear desk. A short list. Room to do good work.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenApp("Calendar")}
          className="flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/65 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
        >
          <CalendarDays className="h-4 w-4 text-[#94bee3]" />
          View calendar
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(260px,.75fr)]">
        <div className="relative overflow-hidden rounded-2xl border border-[#5f91bb]/30 bg-[#20374b]/45 p-5 sm:p-6">
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#7aaedf]/10 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a3c9eb]/75">
                Focus session
              </p>
              <h2 className="mt-2 text-xl font-medium text-white">Finish the project brief</h2>
              <p className="mt-1 text-sm text-white/45">Deep work · 45 minutes</p>
            </div>
            <span className="rounded-md border border-[#92bfe6]/20 bg-[#92bfe6]/10 px-2 py-1 text-[10px] text-[#b8d8f2]">
              Next up
            </span>
          </div>
          <div className="relative mt-7 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[34%] rounded-full bg-[#91bde6]" />
            </div>
            <span className="text-xs tabular-nums text-white/55">15 / 45 min</span>
          </div>
          <button
            type="button"
            onClick={() => onOpenApp("Projects")}
            className="relative mt-5 flex items-center gap-2 text-xs font-medium text-[#afd2f1] transition hover:text-white"
          >
            Open project <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
              At a glance
            </p>
            <MoreHorizontal className="h-4 w-4 text-white/35" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <Stat label="Tasks" value="04" detail="2 due today" />
            <Stat label="Projects" value="03" detail="1 active" />
            <Stat label="Notes" value="18" detail="2 this week" />
            <Stat label="Streak" value="07" detail="days" />
          </div>
        </div>
      </div>

      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
          Desktop
        </p>
        <div className="mb-7 flex flex-wrap gap-2">
          {DESKTOP_ITEMS.map(({ label, Icon, type, tone }) => (
            <button
              type="button"
              key={label}
              onClick={() => onOpenApp(label)}
              className="group flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-left text-xs text-white/55 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
            >
              <Icon className={cn("h-4 w-4 text-[#a8cbed]", tone)} />
              <span>{label}</span>
              <span className="hidden text-[10px] text-white/25 group-hover:inline">{type}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,.82fr)]">
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-white/90">Today</h2>
              <p className="mt-1 text-xs text-white/40">Keep the list honest.</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenApp("Calendar")}
              className="text-xs text-[#9fc7e9] hover:text-white"
            >
              View all
            </button>
          </div>
          <div className="mt-5 space-y-1">
            <Task
              id="reply"
              label="Reply to Maya about the launch plan"
              meta="Work · 10:30 AM"
              done={completed.includes("reply")}
              onToggle={onToggleTask}
            />
            <Task
              id="brief"
              label="Finish the project brief"
              meta="Work · 2:00 PM"
              done={completed.includes("brief")}
              onToggle={onToggleTask}
            />
            <Task
              id="walk"
              label="Take a proper lunch break"
              meta="Personal · flexible"
              done={completed.includes("walk")}
              onToggle={onToggleTask}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-white/90">Quick launch</h2>
              <p className="mt-1 text-xs text-white/40">Your regular places.</p>
            </div>
            <button
              type="button"
              aria-label="More quick launch options"
              className="text-white/35 hover:text-white"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {APPS.slice(0, 4).map(({ label, Icon }) => (
              <button
                type="button"
                key={label}
                onClick={() => onOpenApp(label)}
                className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 text-left text-xs text-white/65 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.07] text-[#a8cbed]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectsView({ onBack }: { onBack: () => void }) {
  return (
    <SimpleView eyebrow="Projects" title="Make space for the work that matters." onBack={onBack}>
      <div className="grid gap-3 sm:grid-cols-2">
        <ProjectCard title="Orovi launch" detail="3 open tasks" progress="68%" />
        <ProjectCard title="Home studio" detail="Planning" progress="24%" />
        <ProjectCard title="Reading list" detail="8 saved notes" progress="—" />
      </div>
    </SimpleView>
  );
}

function NotesView({ onBack }: { onBack: () => void }) {
  return (
    <SimpleView eyebrow="Notes" title="A place for the thoughts worth keeping." onBack={onBack}>
      <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-[#a9ccec]" />
          <div>
            <h2 className="text-sm font-medium text-white/85">A quiet system beats a busy one.</h2>
            <p className="mt-1 text-xs text-white/40">Last edited today · Personal</p>
          </div>
        </div>
        <p className="mt-6 max-w-xl text-sm leading-7 text-white/55">
          The goal isn't to optimize every minute. It's to make the next right thing easy to see,
          then leave attention for what matters.
        </p>
      </div>
    </SimpleView>
  );
}

function SimpleView({
  eyebrow,
  title,
  onBack,
  children,
}: {
  eyebrow: string;
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-7">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-[#9fc7e9] hover:text-white"
      >
        <ChevronRight className="h-3.5 w-3.5 rotate-180" />
        Back to home
      </button>
      <div>
        <p className="mb-2 text-xs font-medium text-[#86b5df]">{eyebrow}</p>
        <h1 className="max-w-xl text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[2.45rem]">
          {title}
        </h1>
      </div>
      {children}
    </div>
  );
}

function SideNavItem({
  Icon,
  label,
  active,
  onClick,
}: {
  Icon: typeof Home;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition",
        active
          ? "bg-[#8bb7dd]/15 text-[#c6e1f8]"
          : "text-white/48 hover:bg-white/[0.06] hover:text-white/80",
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function Task({
  id,
  label,
  meta,
  done,
  onToggle,
}: {
  id: string;
  label: string;
  meta: string;
  done: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-white/[0.04]">
      <button
        type="button"
        aria-label={`${done ? "Mark incomplete" : "Complete"}: ${label}`}
        onClick={() => onToggle(id)}
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
          done
            ? "border-[#83b2da] bg-[#83b2da] text-[#0e1822]"
            : "border-white/20 text-transparent hover:border-[#83b2da]",
        )}
      >
        {done ? <Check className="h-3.5 w-3.5" /> : null}
      </button>
      <div className="min-w-0">
        <p
          className={cn("truncate text-sm", done ? "text-white/35 line-through" : "text-white/78")}
        >
          {label}
        </p>
        <p className="mt-0.5 text-[11px] text-white/35">{meta}</p>
      </div>
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div>
      <p className="text-[11px] text-white/40">{label}</p>
      <p className="mt-1 text-2xl font-light tabular-nums tracking-tight text-white/90">{value}</p>
      <p className="mt-0.5 text-[10px] text-white/30">{detail}</p>
    </div>
  );
}

function ProjectCard({
  title,
  detail,
  progress,
}: {
  title: string;
  detail: string;
  progress: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-white/85">{title}</h2>
          <p className="mt-1 text-xs text-white/40">{detail}</p>
        </div>
        <Folder className="h-4 w-4 text-[#9fc7e9]" />
      </div>
      <div className="mt-6 flex items-center gap-3">
        <div className="h-1 flex-1 rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#84b1d8]"
            style={{ width: progress === "—" ? "0%" : progress }}
          />
        </div>
        <span className="text-[11px] text-white/40">{progress}</span>
      </div>
    </div>
  );
}

function TaskbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white",
        active &&
          "bg-white/10 text-[#b5d6f2] after:absolute after:bottom-0.5 after:h-0.5 after:w-4 after:rounded-full after:bg-[#91bde6]",
      )}
    >
      {children}
    </button>
  );
}

function LandingMarketing() {
  return (
    <section
      className="relative z-10 bg-[#0a0e14] px-5 pb-28 pt-20 sm:px-8 sm:pt-24"
      aria-label="Why Orovi"
    >
      <div className="mx-auto max-w-[1060px]">
        {/* What is Orovi? */}
        <div className="text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#5DCAA5]/30 bg-[#5DCAA5]/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7fd9b8]">
            <LockKeyhole className="h-3.5 w-3.5" />
            Private by default
          </p>
          <h2 className="mx-auto max-w-3xl text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
            A calmer day starts with a clearer next step.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/50 sm:text-lg sm:leading-8">
            Bring journaling, planning, habits, goals, reading, and focus into one workspace.
            Cloud AI helps you reflect and move forward using your messages and allowed context.
          </p>
        </div>

        {/* Why is it different? */}
        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <PillarCard
            Icon={LockKeyhole}
            title="Memory you control"
            body="Review what Orovi remembers and choose which context can help personalize AI responses. Cloud provider data policies apply."
          />
          <PillarCard
            Icon={Check}
            title="Calm by default"
            body="One sentence sets the tone. Orovi asks for a single note and surfaces the next right thing — not a dashboard of guilt."
          />
          <PillarCard
            Icon={FileText}
            title="Grounded in your week"
            body="The AI reads your actual journal, tasks, and reading, so it suggests what to do about your Tuesday — not generic advice from the internet."
          />
        </div>

        {/* What does it help me do? */}
        <div className="mt-14 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <FeatureLine
            Icon={StickyNote}
            title="Journaling"
            text="Capture a thought in two sentences. Orovi helps you notice the patterns."
          />
          <FeatureLine
            Icon={LayoutDashboard}
            title="Planning"
            text="A short list that stays honest — no notification firehose."
          />
          <FeatureLine
            Icon={CalendarDays}
            title="Reading & habits"
            text="Streaks and pages that compound, quietly, in the background."
          />
          <FeatureLine
            Icon={Cloud}
            title="Thoughtful AI"
            text="Cloud AI helps you find the next step. You choose what it can remember."
          />
        </div>

        {/* CTA */}
        <div className="mt-16 flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center sm:p-12">
          <h3 className="text-xl font-medium text-white sm:text-2xl">
            A calmer way to move forward.
          </h3>
          <p className="max-w-md text-sm leading-6 text-white/45">
            The whole workspace — journal, planning, AI — is live today.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-[#5DCAA5] px-6 py-3 text-sm font-semibold text-[#0a1410] shadow-[0_12px_40px_rgba(93,202,165,.35)] transition hover:brightness-110"
            >
              Start your private workspace
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white/75 transition hover:border-white/30 hover:text-white"
            >
              Create an account
            </Link>
          </div>
          <Link
            href="/blog"
            className="mt-5 text-xs text-white/35 underline-offset-4 transition hover:text-white/70 hover:underline"
          >
            Read the journal — essays on privacy & calm productivity
          </Link>
        </div>
      </div>
    </section>
  );
}

function PillarCard({
  Icon,
  title,
  body,
}: {
  Icon: typeof LockKeyhole;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition hover:border-[#5DCAA5]/30 hover:bg-white/[0.04]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#5DCAA5]/25 bg-[#5DCAA5]/10 text-[#7fd9b8]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-5 text-base font-medium text-white/90">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-white/45">{body}</p>
    </div>
  );
}

function FeatureLine({
  Icon,
  title,
  text,
}: {
  Icon: typeof StickyNote;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#a9ccec]">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h3 className="text-sm font-medium text-white/85">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-white/40">{text}</p>
      </div>
    </div>
  );
}
