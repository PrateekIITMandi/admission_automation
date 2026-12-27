import { Suspense } from "react";
import AdminLoginForm from "./AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold text-slate-950">Admin login</h1>
      <div className="mt-6">
        <Suspense fallback={<p>Loading login...</p>}>
          <AdminLoginForm />
        </Suspense>
      </div>
    </main>
  );
}
