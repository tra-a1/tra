import React from 'react';
import { NavLink } from 'react-router-dom';
import { Flame, Home, PlusCircle, User, UserCheck } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[48px] text-[10px] transition-colors ${
      isActive ? 'text-[var(--text)] font-bold' : 'text-[var(--text-secondary)] font-medium'
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg)]/95 backdrop-blur-md border-t border-[var(--border)] pb-safe flex items-stretch">
      <NavLink to="/" end className={itemClass}>
        <Home className="w-5 h-5" />
        <span>Home</span>
      </NavLink>
      <NavLink to="/shorts" className={itemClass}>
        <Flame className="w-5 h-5" />
        <span>Shorts</span>
      </NavLink>
      <NavLink to="/upload" className={itemClass} aria-label="Create video">
        <PlusCircle className="w-6 h-6 stroke-[1.75]" />
        <span>Create</span>
      </NavLink>
      <NavLink to="/subscriptions" className={itemClass}>
        <UserCheck className="w-5 h-5" />
        <span>Subs</span>
      </NavLink>
      <NavLink to="/library" className={itemClass}>
        <User className="w-5 h-5" />
        <span>You</span>
      </NavLink>
    </nav>
  );
};
