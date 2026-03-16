"use client";

import { useState, useEffect } from "react";
import { Plus, MoreHorizontal, Clock, AlertCircle, X, MessageSquare, Send, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, projectsApi, usersApi } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";

const COLUMNS = [
  { key: "TODO", label: "To Do", color: "bg-slate-50 border-slate-200" },
  { key: "IN_PROGRESS", label: "In Progress", color: "bg-blue-50 border-blue-200" },
  { key: "IN_REVIEW", label: "Review", color: "bg-yellow-50 border-yellow-200" },
  { key: "DONE", label: "Completed", color: "bg-green-50 border-green-200" },
];

const PRIORITY_COLORS: Record<string, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-100 text-blue-700",
  HIGH: "bg-orange-100 text-orange-700",
  URGENT: "bg-red-100 text-red-700",
};

const taskSchema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  projectId: z.string().min(1, "Project is required"),
  status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE", "CANCELLED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  assignedToId: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.preprocess((val) => (val === "" ? undefined : Number(val)), z.number().min(0).optional()),
});

type TaskFormValues = z.infer<typeof taskSchema>;

function getAssigneeName(assignedTo: any) {
  if (!assignedTo) return null;
  return assignedTo.name || "Unknown User";
}

export default function TasksPage() {
  const queryClient = useQueryClient();
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      status: "TODO",
      priority: "MEDIUM",
    },
  });

  const params: Record<string, unknown> = {};
  if (projectFilter !== "ALL") params.projectId = projectFilter;
  if (priorityFilter !== "ALL") params.priority = priorityFilter;

  const { data: tasksData, isLoading } = useQuery({
    queryKey: ["tasks", params],
    queryFn: () => tasksApi.list(params).then((r) => r.data),
  });

  const { data: projectsData } = useQuery({
    queryKey: ["projects", { limit: 100 }],
    queryFn: () => projectsApi.list({ limit: 100 }).then((r) => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ["users", { limit: 100 }],
    queryFn: () => usersApi.list().then((r) => r.data),
  });

  const { data: selectedTask, isLoading: isLoadingTask } = useQuery({
    queryKey: ["tasks", selectedTaskId],
    queryFn: () => tasksApi.get(selectedTaskId!).then((r) => r.data),
    enabled: !!selectedTaskId,
  });

  const createMutation = useMutation({
    mutationFn: (data: TaskFormValues) => tasksApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setIsAddModalOpen(false);
      reset();
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      tasksApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      if (selectedTaskId) queryClient.invalidateQueries({ queryKey: ["tasks", selectedTaskId] });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => tasksApi.addComment(id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", selectedTaskId] });
      setCommentText("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setSelectedTaskId(null);
    },
  });

  const allTasks: any[] = tasksData?.data ?? tasksData ?? [];
  const projects: any[] = projectsData?.data ?? projectsData ?? [];
  const users: any[] = Array.isArray(usersData) ? usersData : (usersData as any)?.data ?? [];
  const totalTasks = tasksData?.meta?.total ?? allTasks.length;

  const byStatus = (status: string) => allTasks.filter((t: any) => t.status === status);

  const onAddTask = (data: TaskFormValues) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Task Board</h1>
          <p className="text-muted-foreground">{totalTasks} task{totalTasks !== 1 ? "s" : ""} across all projects</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p: any) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[calc(100vh-250px)]">
        {COLUMNS.map((col) => {
          const colTasks = byStatus(col.key);
          return (
            <div key={col.key} className="w-72 shrink-0">
              <div className={`rounded-t-lg border px-3 py-2 ${col.color}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{col.label}</span>
                  <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium">
                    {isLoading ? "…" : colTasks.length}
                  </span>
                </div>
              </div>
              <div className="min-h-[400px] rounded-b-lg border border-t-0 bg-muted/20 p-2 space-y-2">
                {isLoading &&
                  Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="rounded-lg border bg-white p-3 h-24 animate-pulse" />
                  ))}
                {!isLoading && colTasks.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-8">No tasks</p>
                )}
                {!isLoading &&
                  colTasks.map((task: any) => {
                    const assigneeName = getAssigneeName(task.assignedTo);
                    return (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="rounded-lg border bg-white p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow group relative"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-sm font-medium leading-snug">{task.title}</p>
                          <button className="shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {task.project?.name ?? "—"}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_COLORS[task.priority] ?? "bg-muted text-muted-foreground"}`}>
                            {task.priority}
                          </span>
                          {task.dueDate && (
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {format(new Date(task.dueDate), "dd MMM")}
                            </div>
                          )}
                        </div>
                        {assigneeName && (
                          <div className="mt-2 flex items-center gap-1">
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary border border-primary/20">
                              {assigneeName.split(" ").map((n: string) => n[0]).join("")}
                            </div>
                            <span className="text-[10px] text-muted-foreground font-medium">{assigneeName}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card w-full max-w-lg rounded-xl border shadow-xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Create New Task</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onAddTask)} className="p-4 space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Task Title *</label>
                <input {...register("title")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" placeholder="Task summary" />
                {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Project *</label>
                  <select {...register("projectId")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="">Select Project</option>
                    {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  {errors.projectId && <p className="text-xs text-destructive">{errors.projectId.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Assignee</label>
                  <select {...register("assignedToId")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="">Unassigned</option>
                    {users.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Priority</label>
                  <select {...register("priority")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Status</label>
                  <select {...register("status")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Hours</label>
                  <input type="number" {...register("estimatedHours")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" placeholder="Est. hrs" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Due Date</label>
                <input type="date" {...register("dueDate")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Description</label>
                <textarea {...register("description")} rows={3} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none resize-none" placeholder="Task details..." />
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
                <button type="submit" disabled={createMutation.isPending} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50">
                  {createMutation.isPending ? "Adding..." : "Add Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card w-full max-w-2xl rounded-xl border shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            {isLoadingTask ? (
              <div className="p-12 flex justify-center"><Clock className="h-8 w-8 animate-spin text-muted-foreground" /></div>
            ) : selectedTask ? (
              <>
                <div className="flex items-center justify-between p-4 border-b">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${PRIORITY_COLORS[selectedTask.priority]}`}>
                      {selectedTask.priority}
                    </span>
                    <span className="text-xs text-muted-foreground">in {selectedTask.project?.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { if(confirm("Are you sure?")) deleteMutation.mutate(selectedTask.id) }} 
                      className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => setSelectedTaskId(null)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  <div>
                    <h2 className="text-xl font-bold mb-2">{selectedTask.title}</h2>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedTask.description || "No description provided."}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">Status</p>
                      <select 
                        value={selectedTask.status} 
                        onChange={(e) => statusMutation.mutate({ id: selectedTask.id, status: e.target.value })}
                        className="text-sm font-semibold bg-transparent border-none p-0 focus:ring-0 cursor-pointer text-primary"
                      >
                        {COLUMNS.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">Assignee</p>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                          {selectedTask.assignedTo ? `${selectedTask.assignedTo.name?.[0]?.toUpperCase() ?? "?"}` : "?"}
                        </div>
                        <span className="text-sm font-medium">{getAssigneeName(selectedTask.assignedTo) || "Unassigned"}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">Due Date</p>
                      <p className="text-sm font-medium">{selectedTask.dueDate ? format(new Date(selectedTask.dueDate), "PP") : "No date"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">Estimate</p>
                      <p className="text-sm font-medium">{selectedTask.estimatedHours || 0} hrs</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Comments ({selectedTask.comments?.length || 0})
                    </h3>
                    
                    <div className="space-y-4">
                      {selectedTask.comments?.map((comment: any) => (
                        <div key={comment.id} className="flex gap-3">
                          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0 border">
                            {comment.user?.name?.[0]?.toUpperCase() ?? "?"}
                          </div>
                          <div className="flex-1 bg-muted/40 rounded-xl p-3 text-sm">
                            <div className="flex justify-between mb-1">
                              <span className="font-bold text-xs">{comment.user?.name}</span>
                              <span className="text-[10px] text-muted-foreground">{format(new Date(comment.createdAt), "HH:mm")}</span>
                            </div>
                            <p className="text-muted-foreground leading-relaxed">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                      {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                        <p className="text-center py-4 text-sm text-muted-foreground">No comments yet. Start the conversation!</p>
                      )}
                    </div>

                    <div className="relative pt-2">
                      <textarea 
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a comment..." 
                        className="w-full rounded-xl border bg-background p-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                        rows={2}
                      />
                      <button 
                        disabled={!commentText.trim() || addCommentMutation.isPending}
                        onClick={() => addCommentMutation.mutate({ id: selectedTask.id, content: commentText })}
                        className="absolute right-2 bottom-4 p-2 text-primary hover:bg-primary/10 rounded-lg disabled:opacity-30 transition-all shadow-sm"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
