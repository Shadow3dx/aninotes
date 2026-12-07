"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  FileText,
  Tags,
  FolderOpen,
  MessageCircle,
  Users,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const sidebarLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/posts", label: "Posts", icon: FileText },
  { href: "/admin/tags", label: "Tags", icon: Tags },
  { href: "/admin/categories", label: "Categories", icon: FolderOpen },
  { href: "/admin/comments", label: "Comments", icon: MessageCircle },
  { href: "/admin/users", label: "Users", icon: Users, adminOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface AdminSidebarProps {
  isAdmin?: boolean;
}

interface AdminNavContentProps {
  isAdmin?: boolean;
  pathname: string;
  onNavigate?: () => void;
}

function AdminNavContent({
  isAdmin,
  pathname,
  onNavigate,
}: AdminNavContentProps) {
  return (
    <>
      <nav className="flex-1 space-y-1 p-4">
        {sidebarLinks
          .filter((link) => !("adminOnly" in link && link.adminOnly) || isAdmin)
          .map((link) => {
            const isActive =
              link.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
      </nav>

      <div className="space-y-1 border-t border-border/40 p-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" />
          View Site
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          onClick={() => {
            onNavigate?.();
            signOut({ callbackUrl: "/" });
          }}
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </>
  );
}

export function AdminSidebar({ isAdmin }: AdminSidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile Header + Drawer */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border/50 bg-card/95 px-4 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-3">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9"
                aria-label="Open admin menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-64 flex-col p-0">
              <div className="flex h-14 items-center gap-2.5 border-b border-border/40 px-5">
                <span className="hanko-seal h-7 w-7 text-sm">記</span>
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="font-display text-lg font-extrabold tracking-tight"
                >
                  Ani<span className="text-primary">Notes</span>
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    Admin
                  </span>
                </Link>
              </div>
              <AdminNavContent
                isAdmin={isAdmin}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>

          <Link href="/admin" className="flex items-center gap-2">
            <span className="hanko-seal h-6 w-6 text-xs">記</span>
            <span className="font-display text-base font-extrabold tracking-tight">
              Ani<span className="text-primary">Notes</span>
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                Admin
              </span>
            </span>
          </Link>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Site
        </Link>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col border-r border-border/40 bg-card">
        <div className="flex h-16 items-center gap-2.5 border-b border-border/40 px-6">
          <span className="hanko-seal h-7 w-7 text-sm">記</span>
          <Link
            href="/admin"
            className="font-display text-lg font-extrabold tracking-tight"
          >
            Ani<span className="text-primary">Notes</span>
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              Admin
            </span>
          </Link>
        </div>

        <AdminNavContent isAdmin={isAdmin} pathname={pathname} />
      </aside>
    </>
  );
}
