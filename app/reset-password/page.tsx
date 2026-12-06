import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset password | Paws Safe",
  description: "Choose a new password for your Paws Safe account.",
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams;

  return (
    <>
      <Header />
      <main className="pt-[40px]">
        <AuthShell mode="reset">
          <ResetPasswordForm token={token ?? ""} />
        </AuthShell>
      </main>
    </>
  );
}
