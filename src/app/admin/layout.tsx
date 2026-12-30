import { Suspense } from "react";
import AdminShell from "@/components/admin-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-night px-6">
          <p className="text-sm text-mist">Checking admin access…</p>
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
