"use client";

import { Bell, Search, Plus, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";

const routeMeta: Record<string, { title: string; parent?: string }> = {
  "/dashboard":    { title: "Dashboard" },
  "/leads":        { title: "Leads",        parent: "Sales" },
  "/deals":        { title: "Deals",        parent: "Sales" },
  "/clients":      { title: "Clients",      parent: "Sales" },
  "/campaigns":    { title: "Campaigns",    parent: "Sales" },
  "/projects":     { title: "Projects",     parent: "Work" },
  "/tasks":        { title: "Tasks",        parent: "Work" },
  "/team":         { title: "Team",         parent: "Work" },
  "/communication":{ title: "Chat",         parent: "Work" },
  "/billing":      { title: "Billing",      parent: "Finance" },
  "/quotations":   { title: "Quotations",   parent: "Finance" },
  "/reports":      { title: "Reports",      parent: "Finance" },
  "/automation":   { title: "Automation",   parent: "System" },
  "/knowledge-base":{ title: "Knowledge Base", parent: "System" },
  "/integrations": { title: "Integrations", parent: "System" },
  "/settings":     { title: "Settings",     parent: "System" },
};

export function Header() {
  const pathname = usePathname();
  const base = "/" + pathname.split("/")[1];
  const meta = routeMeta[base] ?? { title: "AgencyOS" };

  const { data: unread } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationsApi.unreadCount().then((r) => r.data?.count ?? 0),
    refetchInterval: 30_000,
  });
  const unreadCount = typeof unread === "number" ? unread : 0;

  return (
    <header className="flex h-[52px] shrink-0 items-center gap-3 border-b bg-background/95 backdrop-blur-sm px-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-[13px]">
        {meta.parent && (
          <>
            <span className="text-muted-foreground/50">{meta.parent}</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
          </>
        )}
        <span className="font-semibold text-foreground/90">{meta.title}</span>
      </div>

      {/* Search */}
      <div className="relative ml-3 flex-1 max-w-[320px]">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/40 pointer-events-none" />
        <input
          placeholder="Search…"
          className="h-8 w-full rounded-lg border bg-muted/40 pl-8 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 focus:bg-background transition-all duration-150"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:flex h-4 select-none items-center gap-0.5 rounded border bg-muted px-1 text-[9px] font-medium text-muted-foreground/50">
          ⌘K
        </kbd>
      </div>

      <div className="ml-auto flex items-center gap-1">
        {/* Quick add */}
        <button className="hidden sm:flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-border/80 hover:shadow-sm transition-all">
          <Plus className="h-3.5 w-3.5" />
          <span>New</span>
        </button>

        {/* Notifications */}
        <button className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all">
          <Bell className="h-[15px] w-[15px]" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-[14px] min-w-[14px] items-center justify-center rounded-full bg-primary px-0.5 text-[9px] font-bold text-white leading-none">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
