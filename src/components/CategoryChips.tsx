import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryChipsProps {
  categories: string[];
  active: string;
  onSelect: (category: string) => void;
}

export const CategoryChips: React.FC<CategoryChipsProps> = ({ categories, active, onSelect }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: number) => {
    scrollerRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  return (
    <div className="sticky top-14 z-30 bg-[var(--bg)]/95 backdrop-blur-md border-b border-transparent">
      <div className="relative flex items-center px-3 sm:px-6 py-2.5">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          className="hidden md:flex absolute left-2 z-10 w-8 h-8 rounded-full bg-[var(--bg)] shadow-md border border-[var(--border)] items-center justify-center hover:bg-[var(--bg-chip)]"
          aria-label="Scroll categories left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollerRef}
          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar md:mx-7 py-0.5"
        >
          {categories.map((cat) => {
            const isActive = cat === active;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelect(cat)}
                className={`shrink-0 px-3.5 h-8 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--chip-active-bg)] text-[var(--chip-active-fg)]'
                    : 'bg-[var(--bg-chip)] text-[var(--text)] hover:bg-[var(--bg-chip-hover)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(1)}
          className="hidden md:flex absolute right-2 z-10 w-8 h-8 rounded-full bg-[var(--bg)] shadow-md border border-[var(--border)] items-center justify-center hover:bg-[var(--bg-chip)]"
          aria-label="Scroll categories right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
