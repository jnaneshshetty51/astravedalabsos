"use client";

import { Plus, Mail, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { usersApi } from "@/lib/api";

const ROLE_COLOR: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-red-700",
  ADMIN: "bg-red-100 text-red-700",
  SALES: "bg-blue-100 text-blue-700",
  PROJECT_MANAGER: "bg-purple-100 text-purple-700",
  DEVELOPER: "bg-green-100 text-green-700",
  DESIGNER: "bg-pink-100 text-pink-700",
  MARKETER: "bg-orange-100 text-orange-700",
  AUTOMATION_ENGINEER: "bg-teal-100 text-teal-700",
  ACCOUNT_MANAGER: "bg-yellow-100 text-yellow-700",
  CLIENT: "bg-slate-100 text-slate-600",
};

const AVATAR_COLORS = ["bg-purple-500", "bg-blue-500", "bg-green-500", "bg-orange-500", "bg-pink-500", "bg-teal-500"];

export default function TeamPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => usersApi.list().then((r) => r.data),
  });

  const team: any[] = data?.data ?? data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Team</h1>
          <p className="text-muted-foreground">
            {isLoading ? "Loading..." : `${team.length} team member${team.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90">
          <Plus className="h-4 w-4" />
          Invite Member
        </button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card p-5 animate-pulse">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 bg-muted rounded" />
                  <div className="h-3 w-16 bg-muted rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((member: any, i: number) => (
            <div key={member.id} className="rounded-xl border bg-card p-5 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-start gap-3">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${AVATAR_COLORS[i % AVATAR_COLORS.length]} text-lg font-bold text-white`}>
                  {(member.name ?? "?")
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{member.name}</p>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${ROLE_COLOR[member.role] ?? "bg-muted"}`}>
                    {member.role?.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail className="h-3 w-3" /> <span className="truncate">{member.email}</span>
                </div>
                {member.phone && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" /> {member.phone}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-4 border-t pt-3">
                <div className="text-center">
                  <p className="text-lg font-bold">{member._count?.projects ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Projects</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold">{member._count?.assignedTasks ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Open Tasks</p>
                </div>
                <div className="ml-auto text-xs text-muted-foreground">
                  Joined {new Date(member.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                </div>
              </div>
            </div>
          ))}
          {team.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">No team members found. Invite your first member!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
