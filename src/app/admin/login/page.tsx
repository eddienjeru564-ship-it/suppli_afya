import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/app/login/AuthCard";
import { getAdmin } from "@/server/admin/auth";
import { AdminLoginForm } from "./AdminLoginForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function AdminLogin(props: PageProps<"/admin/login">) {
  if (await getAdmin()) redirect("/admin");
  const sp = await props.searchParams;
  return (
    <AuthCard title="Company dashboard" lede="For the Suppli Afya team. We'll email you a link to sign in.">
      {sp.expired ? (
        <p role="alert" className="mt-6 rounded-xl bg-clay-soft/60 px-4 py-3 text-[0.9rem] text-[#6b3a1f]">
          That link has expired or was already used. Ask for a new one.
        </p>
      ) : null}
      <AdminLoginForm />
    </AuthCard>
  );
}
