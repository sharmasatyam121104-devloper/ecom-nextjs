import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcrypt";
import { connectDB } from "@/lib/db";
import UserModel from "@/models/user.models";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        try {
          await connectDB();
          const user = await UserModel.findOne({ email }).select("+password");
          if (!user?.password) return null;

          const valid = await bcrypt.compare(password, user.password);
          if (!valid) return null;

          return {
            id: user._id.toString(),
            name: user.fullname,
            email: user.email,
            role: user.role,
          };
        } catch (error) {
          console.error("[auth] credentials authorize failed:", error);
          return null;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/auth-failed",
  },
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user, account }) {
      // Credentials sign-in is already verified inside authorize().
      if (account?.provider !== "google") return true;

      const email = user.email?.trim().toLowerCase();
      if (!email) return false;

      try {
        await connectDB();
        let dbUser = await UserModel.findOne({ email });
        if (!dbUser) {
          dbUser = await UserModel.create({
            fullname: user.name || email.split("@")[0],
            email,
          });
        }
        user.id = dbUser._id.toString();
        user.role = dbUser.role;
        return true;
      } catch (error) {
        console.error("[auth] google sign-in failed:", error);
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? "";
        session.user.role = (token.role as string) ?? "user";
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};