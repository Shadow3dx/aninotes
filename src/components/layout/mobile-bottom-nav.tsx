"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Home, Search, Library, BarChart3, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const profileHref = session?.user?.username
    ? `/profile/${session.user.username}`
    : "/login";

  const items = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    {
      href: "/search",
      label: "Search",
      icon: Search,
      match: (p: string) => p.startsWith("/search"),
    },
    {
      href: "/my-list",
      label: "My List",
      icon: Library,
      match: (p: string) => p.startsWith("/my-list"),
    },
    {
      href: "/stats",
      label: "Stats",
      icon: BarChart3,
      match: (p: string) => p.startsWith("/stats"),
    },
    {
      href: profileHref,
      label: session?.user ? "Profile" : "Sign In",
      icon: User,
      match: (p: string) => p.startsWith("/profile") || p === "/login",
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 bg-background/90 backdrop-blur-lg md:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        {items.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.25]")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
