"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TocHeading } from "@/lib/markdown";

interface TableOfContentsProps {
  headings: TocHeading[];
  variant?: "sidebar" | "mobile";
}

export function TableOfContents({
  headings,
  variant = "sidebar",
}: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-80px 0px -75% 0px" }
    );

    for (const heading of headings) {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  function scrollToHeading(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
    });
    setOpen(false);
  }

  if (variant === "mobile") {
    return (
      <div className="rounded-xl border border-border/60 bg-card/70 p-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <span className="flex items-center gap-1.5">
            <List className="h-3.5 w-3.5 text-primary" />
            Jump to Section ({headings.length})
          </span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </button>
        {open && (
          <nav className="mt-3 space-y-1 border-l-2 border-border pl-3">
            {headings.map((heading) => (
              <a
                key={heading.id}
                href={`#${heading.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToHeading(heading.id);
                }}
                className={cn(
                  "block py-1 text-sm transition-colors",
                  heading.level === 3 ? "pl-3" : "",
                  activeId === heading.id
                    ? "font-medium text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {heading.text}
              </a>
            ))}
          </nav>
        )}
      </div>
    );
  }

  return (
    <nav className="sticky top-24 rounded-xl border border-border/60 bg-card/60 p-4">
      <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        On this page
      </p>
      <div className="space-y-1 border-l-2 border-border pl-3">
        {headings.map((heading) => {
          const isActive = activeId === heading.id;
          return (
            <a
              key={heading.id}
              href={`#${heading.id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToHeading(heading.id);
              }}
              className={cn(
                "-ml-[14px] block border-l-2 py-1 pl-3 text-xs leading-snug transition-colors",
                heading.level === 3 ? "pl-6" : "",
                isActive
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {heading.text}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
