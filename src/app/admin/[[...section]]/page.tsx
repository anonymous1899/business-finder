import { redirect, notFound } from "next/navigation";
import { administrator } from "@/lib/auth";
import { configured } from "@/lib/firebase/admin";
import { AppShell } from "@/components/app-shell";
import { AdminPanel } from "@/components/admin-panel";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section = [] } = await params;
  const route = section.join("/");
  if (
    ![
      "",
      "users",
      "workspaces",
      "jobs",
      "providers",
      "usage",
      "settings",
    ].includes(route)
  )
    notFound();
  if (!configured())
    return (
      <AppShell>
        <div className="notice">
          Configure Firebase and bootstrap the owner to access platform
          administration.
        </div>
      </AppShell>
    );
  try {
    await administrator();
  } catch {
    redirect("/dashboard");
  }
  return (
    <AppShell admin>
      <AdminPanel section={route} />
    </AppShell>
  );
}
