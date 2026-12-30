import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db, dbEnabled } from "@/lib/db";

/**
 * Auth.js v5 — phone/email + password (bcrypt) against User.passwordHash.
 * Role (SUPER_ADMIN / BROKER / TENANT) rides in the JWT + session.
 *
 * Demo mode: without DATABASE_URL, authorize() always returns null and the
 * /login page keeps its preview behaviour. Setting DATABASE_URL +
 * AUTH_SECRET on Vercel activates real login — no code change.
 */

export type AppRole = "SUPER_ADMIN" | "BROKER" | "TENANT";

declare module "next-auth" {
  interface User {
    role?: AppRole;
    phone?: string | null;
  }
  interface Session {
    user: {
      id: string;
      role: AppRole;
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      image?: string | null;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: AppRole;
    phone?: string | null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Phone or email",
      credentials: {
        identifier: { label: "Phone or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!dbEnabled) return null; // demo mode — no real accounts yet
        const identifier = String(credentials?.identifier ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!identifier || !password) return null;

        const user = await db.user.findFirst({
          where: identifier.includes("@")
            ? { email: identifier.toLowerCase() }
            : { phone: identifier },
        });
        if (!user?.passwordHash) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role as AppRole,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.phone = user.phone;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = (token.role as AppRole) ?? "TENANT";
      session.user.phone = token.phone ?? null;
      return session;
    },
  },
});
