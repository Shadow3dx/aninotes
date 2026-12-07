import type { Post, Tag, Category, AnimeEntry, MangaEntry } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role?: string;
    username?: string;
  }
  interface Session {
    user: {
      id: string;
      role: string;
      username: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    username: string;
  }
}

export type PublicAuthor = {
  id: string;
  name: string;
  username: string;
  image: string | null;
};

export type PublicMediaEntry = {
  malId: number;
  title: string;
  imageUrl: string | null;
  synopsis: string | null;
  mediaType: string | null;
  malScore: number | null;
  totalEpisodes?: number | null;
  airingStatus?: string | null;
  totalChapters?: number | null;
  totalVolumes?: number | null;
  publishingStatus?: string | null;
};

export type PostWithRelations = Post & {
  author: PublicAuthor;
  tags: { tag: Tag }[];
  categories: { category: Category }[];
};

export type PostStatus = "DRAFT" | "PUBLISHED" | "SCHEDULED";

export type { AnimeEntry, MangaEntry };

export interface TrackingStats {
  total: number;
  watching: number;
  completed: number;
  onHold: number;
  dropped: number;
  planTo: number;
  avgScore: number | null;
  totalProgress: number;
}
