"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  Tags,
  Users,
  BarChart3,
  Library,
  Tv,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import type { PostWithRelations } from "@/types";

interface CommandSearchProps {
  isLoggedIn?: boolean;
}

export function CommandSearch({ isLoggedIn }: CommandSearchProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PostWithRelations[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (
        e.key === "/" &&
        !open &&
        !(
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement ||
          (document.activeElement as HTMLElement | null)?.isContentEditable
        )
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data: PostWithRelations[] = await res.json();
          setResults(data.slice(0, 8));
        }
      } catch {
        // Ignore aborted or failed searches
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  function navigate(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="hidden h-9 items-center gap-2 border-border/60 bg-card/70 px-3 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground lg:inline-flex"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Quick search...</span>
        <kbd className="ml-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search anime reviews, manga chapters, or jump to a page..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>
            {loading
              ? "Searching reviews..."
              : query.trim()
                ? `No reviews matching "${query.trim()}".`
                : "Type to search reviews."}
          </CommandEmpty>

          {results.length > 0 && (
            <CommandGroup heading="Reviews">
              {results.map((post) => (
                <CommandItem
                  key={post.id}
                  value={`${post.title} ${post.animeTitle ?? ""} ${post.mangaTitle ?? ""}`}
                  onSelect={() => navigate(`/posts/${post.slug}`)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {post.reviewType === "MANGA" ? (
                      <BookOpen className="h-4 w-4 shrink-0 text-manga-indigo" />
                    ) : (
                      <Tv className="h-4 w-4 shrink-0 text-anime-sky" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{post.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {post.reviewType === "MANGA"
                          ? `${post.mangaTitle ?? "Manga"} Ch. ${post.chapterNumber ?? "?"}`
                          : `${post.animeTitle ?? "Anime"} ${post.season ?? ""} E${post.episodeNumber ?? "?"}`}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-score-gold tabular-nums">
                    ★ {post.rating}/10
                  </span>
                </CommandItem>
              ))}
              {query.trim() && (
                <CommandItem
                  value={`search-all-${query}`}
                  onSelect={() =>
                    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
                  }
                >
                  <Search className="h-4 w-4 text-primary" />
                  <span>View all search results for &quot;{query.trim()}&quot;</span>
                </CommandItem>
              )}
            </CommandGroup>
          )}

          {results.length > 0 && <CommandSeparator />}

          <CommandGroup heading="Navigate">
            <CommandItem onSelect={() => navigate("/")}>
              <Home className="h-4 w-4" />
              <span>Home Feed</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate("/search")}>
              <Search className="h-4 w-4" />
              <span>Full Search</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate("/tags")}>
              <Tags className="h-4 w-4" />
              <span>Browse Tags</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate("/members")}>
              <Users className="h-4 w-4" />
              <span>Community Members</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate("/stats")}>
              <BarChart3 className="h-4 w-4" />
              <span>Stats &amp; Leaderboards</span>
            </CommandItem>
            {isLoggedIn && (
              <CommandItem onSelect={() => navigate("/my-list")}>
                <Library className="h-4 w-4" />
                <span>My Anime &amp; Manga List</span>
              </CommandItem>
            )}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
