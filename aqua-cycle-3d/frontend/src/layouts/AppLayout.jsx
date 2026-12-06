import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronRight,
  Cpu,
  FlaskConical,
  Gauge,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Sprout,
  Waves,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";
import { api, docsUrl } from "../lib/api";
import { NAV_ITEMS, SIMULATION_DISCLAIMER } from "../lib/constants";
import { initials } from "../lib/format";

const ICONS = {
  layout: LayoutDashboard,
  flask: FlaskConical,
  waves: Waves,
  gauge: Gauge,
  shield: ShieldCheck,
  sprout: Sprout,
  chart: BarChart3,
  history: History,
  info: BookOpen,
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api
      .config
      .publicConfig?.()
      .then((data) => active && setHealth(data))
      .catch(() => active && setHealth(null));
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const current = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Application sections">
      {NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.icon] || LayoutDashboard;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                isActive
                  ? "border border-cyan/25 bg-cyan/[0.09] text-ice shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                  : "border border-transparent text-mist hover:bg-white/[0.04] hover:text-ice"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={16} className={isActive ? "text-cyan" : "text-mist/70 group-hover:text-cyan/80"} />
                <span className="flex-1">{item.label}</span>
                {isActive && <span className="h-1.5 w-1.5 rounded-full bg-aqua shadow-[0_0_8px_rgba(0,255,198,0.8)]" />}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.07] bg-abyss/70 backdrop-blur-2xl lg:flex">
        <div className="px-5 py-6">
          <Logo to="/app/dashboard" />
        </div>

        <div className="mx-3 mb-4 rounded-xl border border-cyan/15 bg-gradient-to-br from-cyan/[0.07] to-transparent p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-aqua">
            <Cpu size={11} /> Simulation mode
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-mist/80">
            Measured samples in, modelled results out. No sensors or physical treatment.
          </p>
        </div>

        {nav}

        <div className="border-t border-white/10 p-3">
          <a
            href={docsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] text-mist transition hover:text-cyan"
          >
            <Sparkles size={12} /> API documentation
            <ChevronRight size={12} className="ml-auto" />
          </a>
          <div className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan/30 to-aqua/10 font-display text-xs font-semibold text-cyan">
              {initials(user?.full_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-ice">{user?.full_name}</p>
              <p className="truncate text-[10px] text-mist/70">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-white/10 p-1.5 text-mist transition hover:border-red-400/40 hover:text-red-300"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-abyss/80 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="relative flex h-full w-[268px] flex-col border-r border-white/10 bg-abyss"
            >
              <div className="flex items-center justify-between px-4 py-5">
                <Logo to="/app/dashboard" />
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/10 p-1.5 text-mist"
                  aria-label="Close navigation"
                >
                  <X size={16} />
                </button>
              </div>
              {nav}
              <div className="border-t border-white/10 p-3">
                <button onClick={handleLogout} className="btn-ghost w-full text-xs">
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-navy/80 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg border border-white/10 p-2 text-mist lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] uppercase tracking-[0.16em] text-mist/60">
                Aqua Cycle 3D
              </p>
              <p className="truncate font-display text-sm font-medium text-ice">
                {current?.label || "Dashboard"}
              </p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="chip border-aqua/25 bg-aqua/[0.08] text-aqua">
                <span className="h-1.5 w-1.5 rounded-full bg-aqua shadow-[0_0_6px_rgba(0,255,198,0.9)]" />
                Simulation online
              </span>
              <span className="chip border-cyan/20 bg-cyan/[0.06] text-cyan">
                <Activity size={11} /> Model v1.0
              </span>
            </div>
            <Link to="/" className="btn-ghost btn-sm hidden md:inline-flex">
              Public site
            </Link>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
            <footer className="mt-12 border-t border-white/[0.07] pt-6">
              <p className="text-[11px] leading-relaxed text-mist/55">{SIMULATION_DISCLAIMER}</p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
