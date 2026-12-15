import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/app/login/AuthCard";
import { Button } from "@/components/ui/Button";
import { confirmAdminLink } from "../actions";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

/**
 * Where the emailed link lands. Signing in takes a press of the button, never just the visit, so
 * a mail app or virus scanner that opens links on its own can't use up the one-time link.
 */
export default async function AdminAuth(props: PageProps<"/admin/auth">) {
  const sp = await props.searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!token) redirect("/admin/login");
  return (
    <AuthCard title="Sign in" lede="Open the Suppli Afya company dashboard on this device.">
      <form action={confirmAdminLink} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <Button type="submit" size="lg" className="w-full" arrow>
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
