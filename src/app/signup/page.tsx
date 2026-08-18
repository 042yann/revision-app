"use client";

import { Suspense } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-6 py-10">
      <div className="flex items-center gap-2">
        <GraduationCap className="h-7 w-7 text-indigo-600" />
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Créer un compte</h1>
      </div>
      <Suspense fallback={null}>
        <AuthForm mode="signup" />
      </Suspense>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Déjà un compte ?{" "}
        <Link href="/login" className="text-indigo-600 underline">
          Connecte-toi
        </Link>
      </p>
    </div>
  );
}
