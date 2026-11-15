import React from "react";
import { Discover } from "../components/screens";
import { useWorkspace } from "../components/workspace";
export default function DiscoverScreen() {
  const w = useWorkspace();
  return <Discover key={w.job?.id || "new"} />;
}
