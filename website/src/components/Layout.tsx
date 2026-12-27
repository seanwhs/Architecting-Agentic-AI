import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { markVisited, loadMastery } from "../lib/mastery";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/reader", label: "Reader" },
  { to: "/tutorials", label: "Tutorials" },
  { to: "/live-demo", label: "Live App" },
  { to: "/simulator", label: "3D Tower" },
  { to: "/quizzes", label: "Mastery" },
  { to: "/library", label: "Library" },
  { to: "/downloads", label: "Downloads" },
];

export default function Layout() {
  const location = useLocation();
  useEffect(() => {
    markVisited(loadMastery(), location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-700/70 bg-slate-950/90 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-4 py-3" aria-label="Main navigation">
          <span className="mr-4 font-extrabold tracking-tight text-sky-300">Architecting Agentic AI</span>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-700/70 px-4 py-4 text-center text-xs text-slate-500">
        Architecting Agentic AI · Draft Edition · Code: MIT · Docs & media: CC BY-SA 4.0 · Author: Sean Wong (Singapore)
      </footer>
    </div>
  );
}
