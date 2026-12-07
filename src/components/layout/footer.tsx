import Link from "next/link";
import { Container } from "./container";

const footerLinks = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/tags", label: "Tags" },
  { href: "/members", label: "Members" },
  { href: "/stats", label: "Stats" },
  { href: "/rss.xml", label: "RSS" },
  { href: "/sitemap.xml", label: "Sitemap" },
];

export function Footer() {
  return (
    <footer className="border-t border-border/50 bg-card/40 py-10">
      <Container>
        <div className="divider-sakura mb-6">
          <span>✦</span>
        </div>

        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="hanko-seal h-7 w-7 text-sm">記</span>
            <div>
              <p className="font-display text-sm font-bold text-foreground">
                Ani<span className="text-primary">Notes</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Personal anime &amp; manga review zine and list tracker.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <p className="mt-6 text-xs text-muted-foreground/80">
          &copy; {new Date().getFullYear()} AniNotes. All rights reserved.
        </p>
      </Container>
    </footer>
  );
}
