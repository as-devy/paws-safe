import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password | Paws Safe",
  description: "Request a one-time link to reset your Paws Safe password.",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <Header />
      <main className="pt-[40px]">
        <AuthShell mode="forgot">
          <ForgotPasswordForm />
        </AuthShell>
      </main>
    </>
  );
}
