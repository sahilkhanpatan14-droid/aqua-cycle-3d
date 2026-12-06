import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";

const LINKS = [
  { href: "#process", label: "Technology" },
  { href: "#impact", label: "Impact" },
  { href: "#workflow", label: "Workflow" },
  { href: "#about", label: "About" },
];

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "border-b border-white/[0.08] bg-navy/80 backdrop-blur-2xl"
            : "border-b border-transparent"
        }`}
      >
        <div className="container-page flex h-[68px] items-center justify-between gap-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Site sections">
            {LINKS.map((link) =>
              location.pathname === "/" ? (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-3.5 py-2 text-[13px] text-mist transition hover:bg-white/[0.04] hover:text-ice"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  to={`/${link.href}`}
                  className="rounded-lg px-3.5 py-2 text-[13px] text-mist transition hover:bg-white/[0.04] hover:text-ice"
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>
          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <Link to="/app/dashboard" className="btn-primary btn-sm">
                Open dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary btn-sm">
                  Start simulation <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
          <button
            className="rounded-lg border border-white/10 p-2 text-mist md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-0 top-[68px] z-40 border-b border-white/10 bg-navy/95 px-4 py-4 backdrop-blur-2xl md:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile site sections">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={`/${link.href}`}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm text-mist hover:bg-white/5 hover:text-ice"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {user ? (
                  <Link
                    to="/app/dashboard"
                    className="btn-primary btn-sm col-span-2"
                    onClick={() => setOpen(false)}
                  >
                    Open dashboard <ArrowRight size={14} />
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>
                      Sign in
                    </Link>
                    <Link to="/register" className="btn-primary btn-sm" onClick={() => setOpen(false)}>
                      Start free
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
