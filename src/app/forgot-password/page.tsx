import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Password reset for Boostersforyou.",
};

export default function ForgotPasswordPage() {
  return (
    <article className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-white">Forgot password</h1>
      <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
        Password reset by email is not available yet. Sign in with the password on your account.
      </p>
      <Link href="/sign-in" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-5 text-sm font-semibold text-[#ffffff]">
        Back to sign in
      </Link>
    </article>
  );
}
