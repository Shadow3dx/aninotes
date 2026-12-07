import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CategoryBadgeProps {
  name: string;
  slug: string;
}

export function CategoryBadge({ name, slug }: CategoryBadgeProps) {
  return (
    <Link href={`/categories/${slug}`}>
      <Badge
        variant="outline"
        className="cursor-pointer gap-1 border-primary/35 bg-primary/5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
      >
        <Bookmark className="h-2.5 w-2.5" />
        {name}
      </Badge>
    </Link>
  );
}
