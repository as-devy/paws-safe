import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      const isPasswordHelp =
        pathname.startsWith("/forgot-password") ||
        pathname.startsWith("/reset-password");

      // Password help must work whether or not someone is signed in: a stale
      // session is exactly when people need it.
      if (isPasswordHelp) return true;

      const isAuthPage =
        pathname.startsWith("/login") || pathname.startsWith("/signup");
      const isCompleteProfile = pathname.startsWith("/complete-profile");

      if (isAuthPage) {
        if (isLoggedIn) {
          return Response.redirect(new URL("/", nextUrl));
        }
        return true;
      }

      if (isCompleteProfile) {
        return isLoggedIn;
      }

      if (pathname.startsWith("/profile")) {
        return isLoggedIn;
      }

      if (pathname.startsWith("/settings")) {
        return isLoggedIn;
      }

      if (pathname.startsWith("/admin")) {
        return isLoggedIn;
      }

      return true;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
