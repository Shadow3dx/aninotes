"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

interface MemberSearchProps {
  initialQuery: string;
}

export function MemberSearch({ initialQuery }: MemberSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed === initialQuery.trim()) return;

    const timeout = setTimeout(() => {
      if (trimmed) {
        router.push(`/members?q=${encodeURIComponent(trimmed)}`);
      } else {
        router.push("/members");
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [query, initialQuery, router]);

  return (
    <div className="relative mb-6">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="text"
        placeholder="Search by name or username..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-9 pr-9"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear member search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
