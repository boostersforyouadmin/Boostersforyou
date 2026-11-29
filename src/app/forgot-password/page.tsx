import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Password reset is not connected on this demo.",
};

export default function ForgotPasswordPage() {
  return (
    <article className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-white">Forgot password</h1>
      <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
        Reset emails are not sent yet. This is a demo sign-in: any password works for the email you type.
      </p>
      <Link href="/sign-in" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-5 text-sm font-semibold text-[#041316]">
        Back to sign in
      </Link>
    </article>
  );
}
