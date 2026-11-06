import { redirect } from "next/navigation";
import { configured } from "@/lib/firebase/admin";
import { workspace } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  let admin = false;
  if (configured()) {
    let context;
    try {
      context = await workspace();
    } catch {
      redirect("/login");
    }
    admin = ["owner", "admin"].includes(String(context.user.platformRole));
  }
  return (
    <AppShell admin={admin}>
      {!configured() && (
        <div className="notice">
          Setup required · Connect Firebase and the worker to enable your
          workspace. No live searches or saved data are available yet.
        </div>
      )}
      {children}
    </AppShell>
  );
}
