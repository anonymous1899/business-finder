import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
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
      "search",
      "search/history",
      "leads",
      "audits",
      "analytics",
      "usage",
      "billing",
      "settings",
    ].includes(route) &&
    !(section[0] === "leads" && section.length === 2)
  )
    notFound();
  return <Dashboard section={route} />;
}
