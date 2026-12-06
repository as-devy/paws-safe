import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AccountSettings from "@/components/account/AccountSettings";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import "./settings.css";

export const metadata: Metadata = {
  title: "Account settings | Paws Safe",
  description: "Change your name, password or email, or delete your Paws Safe account.",
};

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/settings");
  }
  if (!session.user.isEmailVerified) {
    redirect("/verify-email");
  }

  const user = await prisma.users.findUnique({
    where: { id: session.user.id },
    select: { username: true, email: true, password: true },
  });
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <Header />
      <main className="settings">
        <section className="settings__hero">
          <div className="settings__hero-inner">
            <p className="settings__kicker">Your account</p>
            <h1>Account settings</h1>
            <p>Change how you sign in, or close your account for good.</p>
          </div>
        </section>
        <div className="settings__body">
          <AccountSettings
            name={user.username ?? ""}
            email={user.email ?? ""}
            hasPassword={Boolean(user.password)}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
