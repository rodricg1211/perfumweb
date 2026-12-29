import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Acceso del personal",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-section">
      <div className="w-full max-w-sm space-y-gutter-lg">
        <div className="text-center">
          <p className="font-display text-title-lg font-semibold tracking-[0.18em] text-on-surface">MAISON NOIR</p>
          <p className="font-sans text-label-sm uppercase text-on-surface-variant">Acceso del personal</p>
        </div>
        <Card>
          <LoginForm />
        </Card>
      </div>
    </main>
  );
}