"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { projectsApi } from "@/lib/api";
import { format, isAfter } from "date-fns";

const TYPE_META: Record<string, { label: string; color: string }> = {
  WEB_DEVELOPMENT:   { label: "Web Dev",  color: "badge badge-blue" },
  APP_DEVELOPMENT:   { label: "App Dev",  color: "badge badge-purple" },
  MOBILE_APP:        { label: "Mobile",   color: "badge badge-purple" },
  DIGITAL_MARKETING: { label: "Mktg",     color: "badge badge-orange" },
  SEO:               { label: "SEO",      color: "badge badge-green" },
  SOCIAL_MEDIA:      { label: "Social",   color: "badge badge-yellow" },
  BRANDING:          { label: "Brand",    color: "badge badge-blue" },
  AUTOMATION:        { label: "Auto",     color: "badge badge-green" },
  CONSULTING:        { label: "Consult",  color: "badge badge-gray" },
  OTHER:             { label: "Other",    color: "badge badge-gray" },
};

const STATUS_BAR: Record<string, string> = {
  PLANNING:    "bg-gray-400",
  IN_PROGRESS: "bg-blue-500",
  DESIGN:      "bg-purple-500",
  DEVELOPMENT: "bg-indigo-500",
  TESTING:     "bg-yellow-500",
  DEPLOYMENT:  "bg-orange-500",
  COMPLETED:   "bg-emerald-500",
  ON_HOLD:     "bg-red-400",
  MAINTENANCE: "bg-teal-500",
};

export function ActiveProjects() {
  const { data, isLoading } = useQuery({
    queryKey: ["projects", { limit: 5 }],
    queryFn: () => projectsApi.list({ limit: 5 }).then((r) => r.data),
  });

  const projects: any[] = data?.data ?? data ?? [];

  return (
    <div className="card-hover flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">Active Projects</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Current work in progress</p>
        </div>
        <Link
          href="/projects"
          className="flex items-center gap-1 text-[12px] font-medium text-primary hover:text-primary/80 transition-colors"
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Projects */}
      <div className="flex-1 divide-y divide-border/40">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="px-5 py-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-4 w-14 shimmer rounded-md" />
                <div className="h-3 w-32 shimmer rounded" />
              </div>
              <div className="h-1.5 w-full shimmer rounded-full" />
            </div>
          ))}

        {!isLoading && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-[13px] text-muted-foreground">No projects yet</p>
            <Link href="/projects" className="mt-2 text-[12px] text-primary hover:underline">
              Create a project →
            </Link>
          </div>
        )}

        {!isLoading &&
          projects.map((project: any) => {
            const progress = project.completionPercentage ?? 0;
            const tm = TYPE_META[project.type] ?? { label: project.type, color: "badge badge-gray" };
            const barColor = STATUS_BAR[project.status] ?? "bg-primary";
            const overdue =
              project.endDate && isAfter(new Date(), new Date(project.endDate)) && progress < 100;

            return (
              <div key={project.id} className="px-5 py-3.5 hover:bg-muted/30 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={tm.color}>{tm.label}</span>
                    <p className="text-[13px] font-medium text-foreground truncate">
                      {project.name}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ml-2 ${
                      progress === 100
                        ? "text-emerald-600"
                        : overdue
                        ? "text-red-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {progress}%
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${barColor}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>

                {/* Meta */}
                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground/60">
                  <span>{project.client?.companyName ?? project.client?.name ?? "—"}</span>
                  {project.endDate && (
                    <>
                      <span>·</span>
                      <span className={`flex items-center gap-0.5 ${overdue ? "text-red-400" : ""}`}>
                        <Clock className="h-2.5 w-2.5" />
                        {format(new Date(project.endDate), "d MMM yy")}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
