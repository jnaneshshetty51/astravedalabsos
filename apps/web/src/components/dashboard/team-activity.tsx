"use client";

import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "@/lib/api";

const COLORS = [
  "bg-purple-500", "bg-blue-500", "bg-green-500",
  "bg-orange-500", "bg-pink-500", "bg-yellow-500", "bg-teal-500",
];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TeamActivity() {
  const { data } = useQuery({
    queryKey: ["reports", "team"],
    queryFn: () => reportsApi.team().then((r) => r.data),
  });

  const users: any[] = data?.users ?? [];

  return (
    <div className="rounded-xl border bg-card p-5">
      <h3 className="mb-4 font-semibold">Team Workload</h3>
      <div className="space-y-3">
        {users.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No team data</p>
        )}
        {users.map((u: any, i: number) => (
          <div key={u.id} className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${COLORS[i % COLORS.length]} text-xs font-bold text-white`}
            >
              {getInitials(u.name ?? "?")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{u.name}</p>
              <p className="text-xs text-muted-foreground">
                {u.assignedTasks} task{u.assignedTasks !== 1 ? "s" : ""}
                {u.managedProjects > 0 && ` · ${u.managedProjects} project${u.managedProjects !== 1 ? "s" : ""}`}
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {u.role?.replace(/_/g, " ")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
