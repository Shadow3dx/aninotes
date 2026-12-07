import type { NextAuthConfig } from "next-auth";

// Edge-compatible config (no Prisma, no bcrypt)
// Used by middleware only
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isAdmin = nextUrl.pathname.startsWith("/admin");
      const isMyList = nextUrl.pathname.startsWith("/my-list");
      const isMessages = nextUrl.pathname.startsWith("/messages");
      const isLoggedIn = !!auth?.user;

      if ((isAdmin || isMyList || isMessages) && !isLoggedIn) {
        return false; // redirects to signIn page
      }

      if (isAdmin && !["ADMIN", "EDITOR"].includes(auth?.user?.role ?? "")) {
        return Response.redirect(new URL("/my-list", nextUrl));
      }

      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = (user as { role?: string }).role ?? "READER";
        token.username = (user as { username?: string }).username ?? "";
      }
      if (trigger === "update" && session) {
        if (typeof session.name === "string") token.name = session.name;
        if (typeof session.email === "string") token.email = session.email;
        if (typeof session.username === "string") token.username = session.username;
        if (session.image !== undefined) token.picture = session.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id: string }).id = token.id as string;
        (session.user as { role: string }).role = (token.role as string) || "READER";
        (session.user as { username: string }).username = (token.username as string) || "";
      }
      return session;
    },
  },
  providers: [], // providers added in full auth.ts
} satisfies NextAuthConfig;
