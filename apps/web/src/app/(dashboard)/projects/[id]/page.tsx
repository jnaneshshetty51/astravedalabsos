"use client";

import { useState } from "react";
import { ArrowLeft, CheckSquare, Users, Calendar, DollarSign, Clock, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "@/lib/api";
import { useParams } from "next/navigation";
import { format } from "date-fns";

const TABS = ["Overview", "Tasks", "Team", "Milestones"];

const TASK_STATUS_COLORS: Record<string, string> = {
  TODO: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  REVIEW: "bg-yellow-100 text-yellow-700",
  COMPLETED: "bg-green-100 text-green-700",
};

const STATUS_COLORS: Record<string, string> = {
  PLANNING: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  ON_HOLD: "bg-red-100 text-red-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-slate-100 text-slate-700",
};

export default function ProjectDetailPage() {
  const { id } = useParams() as { id: string };
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("Overview");

  const { data: project, isLoading } = useQuery({
    queryKey: ["projects", id],
    queryFn: () => projectsApi.get(id).then((r) => r.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => projectsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects", id] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Project not found</h2>
        <Link href="/projects" className="text-primary hover:underline mt-2 inline-block">Back to projects</Link>
      </div>
    );
  }

  const completed = project.tasks?.filter((t: any) => t.status === "COMPLETED").length ?? 0;
  const totalTasks = project.tasks?.length ?? 0;
  const progress = project.completionPercentage ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/projects" className="rounded-lg p-1.5 hover:bg-muted">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-muted-foreground">{project.client?.name || "No Client"}</p>
        </div>
        <select 
          value={project.status} 
          onChange={(e) => updateStatusMutation.mutate(e.target.value)}
          disabled={updateStatusMutation.isPending}
          className={`rounded-full px-3 py-1 text-sm font-medium border-none focus:ring-2 focus:ring-primary ${STATUS_COLORS[project.status] || "bg-muted text-muted-foreground"}`}
        >
          <option value="PLANNING">Planning</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Progress", value: `${progress}%`, icon: CheckSquare },
          { label: "Team Size", value: String(project.members?.length ?? 0), icon: Users },
          { label: "Deadline", value: project.endDate ? format(new Date(project.endDate), "PP") : "Ongoing", icon: Calendar },
          { label: "Budget", value: `${project.currency === "INR" ? "₹" : "$"}${project.budget ? (project.budget >= 100000 ? (project.budget / 100000).toFixed(1) + "L" : project.budget.toLocaleString()) : "0"}`, icon: DollarSign },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <s.icon className="h-3.5 w-3.5" />
              <p className="text-xs">{s.label}</p>
            </div>
            <p className="text-xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="border-b flex overflow-x-auto">
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-2 font-semibold">Description</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{project.description || "No description provided."}</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-3 font-semibold">Overall Progress</h3>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-3 rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-sm font-medium">{progress}%</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{completed} of {totalTasks} tasks completed</p>
          </div>
        </div>
      )}

      {activeTab === "Tasks" && (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50"><tr className="border-b text-sm text-muted-foreground"><th className="px-4 py-3 text-left font-medium">Task</th><th className="px-4 py-3 text-left font-medium">Assignee</th><th className="px-4 py-3 text-left font-medium">Priority</th><th className="px-4 py-3 text-left font-medium">Status</th></tr></thead>
            <tbody className="divide-y">
              {project.tasks?.length > 0 ? (
                project.tasks.map((task: any) => (
                  <tr key={task.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium">{task.title}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${task.priority === "URGENT" ? "bg-red-100 text-red-700" : task.priority === "HIGH" ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-600"}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TASK_STATUS_COLORS[task.status] || "bg-muted text-muted-foreground"}`}>
                        {task.status?.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">No tasks found for this project.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "Team" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {project.members?.map((member: any) => (
            <div key={member.id} className="flex items-center gap-3 rounded-xl border bg-card p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                {member.user?.firstName?.[0]}{member.user?.lastName?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{member.user?.firstName} {member.user?.lastName}</p>
                <p className="text-xs text-muted-foreground truncate">{member.role}</p>
              </div>
            </div>
          ))}
          {(!project.members || project.members.length === 0) && (
            <div className="col-span-full py-8 text-center text-sm text-muted-foreground">No team members assigned yet.</div>
          )}
        </div>
      )}

      {activeTab === "Milestones" && (
        <div className="space-y-3">
          {project.milestones?.length > 0 ? (
            project.milestones.map((ms: any, i: number) => (
              <div key={ms.id} className="flex items-center gap-4 rounded-xl border bg-card p-4">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${ms.completedAt ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                  {ms.completedAt ? "✓" : i + 1}
                </div>
                <div className="flex-1 underline-offset-4">
                  <p className={`font-medium ${ms.completedAt ? "line-through text-muted-foreground" : ""}`}>{ms.title}</p>
                  <p className="text-xs text-muted-foreground">Due: {ms.dueDate ? format(new Date(ms.dueDate), "PP") : "No date"}</p>
                </div>
                {ms.completedAt && <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">Completed</span>}
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-muted-foreground rounded-xl border border-dashed">No milestones defined for this project.</div>
          )}
        </div>
      )}
    </div>
  );
}
