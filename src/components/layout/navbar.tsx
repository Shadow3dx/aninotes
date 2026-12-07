"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Menu,
  Search,
  Shield,
  Library,
  LogIn,
  User,
  Settings,
  LogOut,
  MessageCircle,
  Bell,
} from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CommandSearch } from "@/components/search/command-search";
import { UnreadBadge } from "./unread-badge";
import { NotificationBadge } from "./notification-badge";
import { Container } from "./container";
import { cn } from "@/lib/utils";
import { useState } from "react";

const publicNavLinks = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/tags", label: "Tags" },
  { href: "/members", label: "Members" },
  { href: "/stats", label: "Stats" },
];

export function Navbar() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const { data: session, status } = useSession();
  const role = session?.user?.role;
  const [open, setOpen] = useState(false);

  const navLinks = session
    ? [
        ...publicNavLinks.slice(0, 1),
        { href: "/my-list", label: "My List" },
        ...publicNavLinks.slice(1),
      ]
    : publicNavLinks;

  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/85 backdrop-blur-lg">
      <Container>
        <nav className="flex h-16 items-center justify-between gap-3">
          {/* Brand Lockup with Hanko Seal */}
          <Link href="/" className="group flex items-center gap-2.5 shrink-0">
            <span className="hanko-seal h-7 w-7 text-sm transition-transform group-hover:rotate-0">
              記
            </span>
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight">
                Ani<span className="text-primary">Notes</span>
              </span>
              <span className="mt-0.5 hidden font-jp text-[10px] tracking-[0.22em] text-muted-foreground sm:block">
                アニメノート
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {link.label}
                  {isActive &&
                    (shouldReduceMotion ? (
                      <span className="absolute inset-x-1 -bottom-[1px] h-0.5 rounded-full bg-primary" />
                    ) : (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute inset-x-1 -bottom-[1px] h-0.5 rounded-full bg-primary"
                        transition={{ type: "spring", stiffness: 500, damping: 32 }}
                      />
                    ))}
                </Link>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <CommandSearch isLoggedIn={!!session} />

            <Link href="/search" className="lg:hidden">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Search">
                <Search className="h-4 w-4" />
              </Button>
            </Link>
            <ThemeToggle />

            {/* Notification bell (logged in) */}
            {session && (
              <Link href="/notifications" className="relative hidden md:inline-flex">
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Notifications">
                  <Bell className="h-4 w-4" />
                  <NotificationBadge />
                </Button>
              </Link>
            )}

            {/* User dropdown (logged in) */}
            {session && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild className="hidden md:inline-flex">
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full ring-1 ring-border">
                    <UserAvatar
                      name={session.user.name ?? ""}
                      image={session.user.image}
                      size="sm"
                      className="h-8 w-8"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{session.user.name}</p>
                    <p className="text-xs text-muted-foreground">@{session.user.username}</p>
                  </div>
                  <DropdownMenuSeparator />
                  {session.user.username && (
                    <DropdownMenuItem asChild>
                      <Link href={`/profile/${session.user.username}`}>
                        <User className="mr-2 h-4 w-4" />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/my-list">
                      <Library className="mr-2 h-4 w-4" />
                      My List
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/messages" className="relative">
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Messages
                      <UnreadBadge />
                    </Link>
                  </DropdownMenuItem>
                  {(role === "ADMIN" || role === "EDITOR") && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin">
                        <Shield className="mr-2 h-4 w-4" />
                        Admin
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/my-list/settings">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Sign in (logged out) */}
            {!session && status !== "loading" && (
              <Link href="/login" className="hidden md:inline-flex">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Button>
              </Link>
            )}

            {/* Mobile menu */}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Open menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <div className="mt-6 flex flex-col gap-6">
                  {session && (
                    <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/40 p-3">
                      <UserAvatar
                        name={session.user.name ?? ""}
                        image={session.user.image}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{session.user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          @{session.user.username}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                      Explore
                    </p>
                    {publicNavLinks.map((link) => {
                      const active =
                        pathname === link.href ||
                        (link.href !== "/" && pathname.startsWith(link.href));
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                            active
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {link.label}
                        </Link>
                      );
                    })}
                  </div>

                  {session ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">
                        Account &amp; Library
                      </p>
                      {session.user.username && (
                        <Link
                          href={`/profile/${session.user.username}`}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                            pathname.startsWith(`/profile/${session.user.username}`)
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Profile
                        </Link>
                      )}
                      <Link
                        href="/my-list"
                        onClick={() => setOpen(false)}
                        className={cn(
                          "rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                          pathname === "/my-list"
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        My List
                      </Link>
                      <Link
                        href="/messages"
                        onClick={() => setOpen(false)}
                        className={cn(
                          "relative inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                          pathname.startsWith("/messages")
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Messages
                        <UnreadBadge />
                      </Link>
                      <Link
                        href="/notifications"
                        onClick={() => setOpen(false)}
                        className={cn(
                          "relative inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                          pathname.startsWith("/notifications")
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Notifications
                        <NotificationBadge />
                      </Link>
                      <Link
                        href="/my-list/settings"
                        onClick={() => setOpen(false)}
                        className={cn(
                          "rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                          pathname === "/my-list/settings"
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Settings
                      </Link>
                      {(role === "ADMIN" || role === "EDITOR") && (
                        <Link
                          href="/admin"
                          onClick={() => setOpen(false)}
                          className={cn(
                            "rounded-md px-2 py-1.5 text-base font-medium transition-colors",
                            pathname.startsWith("/admin")
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Admin
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          setOpen(false);
                          signOut({ callbackUrl: "/" });
                        }}
                        className="mt-2 rounded-md px-2 py-1.5 text-left text-base font-medium text-destructive hover:bg-destructive/10"
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    status !== "loading" && (
                      <Link
                        href="/login"
                        onClick={() => setOpen(false)}
                        className="rounded-md bg-primary/10 px-3 py-2 text-center text-base font-semibold text-primary hover:bg-primary/20"
                      >
                        Sign In
                      </Link>
                    )
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </Container>
    </header>
  );
}
