import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe slice of the Auth.js config. Used by middleware.ts.
 * Provider callbacks that need Node-only modules (like bcryptjs) live in auth.ts.
 */
export const authConfig: NextAuthConfig = {
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnLogin = nextUrl.pathname.startsWith("/login");
      if (isOnLogin) {
        if (isLoggedIn) return Response.redirect(new URL("/", nextUrl));
        return true;
      }
      return isLoggedIn;
    },
  },
  providers: [], // Filled in auth.ts
};
