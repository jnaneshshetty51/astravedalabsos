"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Handshake,
  Building2,
  FolderKanban,
  CheckSquare,
  Receipt,
  BarChart3,
  Zap,
  MessageSquare,
  BookOpen,
  Plug,
  Megaphone,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";

const nav = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Sales",
    items: [
      { href: "/leads", label: "Leads", icon: Target },
      { href: "/deals", label: "Deals", icon: Handshake },
      { href: "/clients", label: "Clients", icon: Building2 },
      { href: "/campaigns", label: "Campaigns", icon: Megaphone },
    ],
  },
  {
    label: "Work",
    items: [
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/tasks", label: "Tasks", icon: CheckSquare },
      { href: "/team", label: "Team", icon: Users },
      { href: "/communication", label: "Chat", icon: MessageSquare },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/billing", label: "Billing", icon: Receipt },
      { href: "/quotations", label: "Quotations", icon: FileText },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/automation", label: "Automation", icon: Zap },
      { href: "/knowledge-base", label: "Knowledge", icon: BookOpen },
      { href: "/integrations", label: "Integrations", icon: Plug },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved) setIsCollapsed(saved === "true");
    setIsMounted(true);
  }, []);

  const toggleSidebar = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (!isMounted)
    return (
      <aside className="h-full w-[220px] shrink-0 bg-sidebar border-r border-sidebar-border" />
    );

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col bg-sidebar border-r border-sidebar-border",
        "transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
        isCollapsed ? "w-[56px]" : "w-[220px]"
      )}
    >
      {/* ── Workspace header ── */}
      <div
        className={cn(
          "flex h-[52px] shrink-0 items-center border-b border-sidebar-border",
          isCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
        )}
      >
        <div className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-md bg-primary text-white text-[12px] font-bold shadow-sm">
          A
        </div>
        {!isCollapsed && (
          <div className="flex-1 min-w-0 animate-fade-in">
            <p className="text-[13px] font-semibold text-sidebar-foreground truncate leading-none">
              Astraveda Labs
            </p>
            <p className="text-[10px] text-sidebar-foreground/40 mt-0.5 truncate">
              Agency OS
            </p>
          </div>
        )}
        {!isCollapsed && (
          <button
            onClick={toggleSidebar}
            className="ml-auto flex h-6 w-6 items-center justify-center rounded-md text-sidebar-foreground/30 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto py-2 scrollbar-hide">
        {isCollapsed && (
          <button
            onClick={toggleSidebar}
            className="mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-md text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        {nav.map((group) => (
          <div key={group.label} className={cn("mb-0.5", !isCollapsed ? "px-2" : "px-1.5")}>
            {!isCollapsed && (
              <p className="px-2 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-sidebar-foreground/35 select-none">
                {group.label}
              </p>
            )}
            {isCollapsed && (
              <div className="my-2 h-px bg-sidebar-foreground/8" />
            )}

            <div className="space-y-px">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active =
                  pathname === href || pathname.startsWith(href + "/");
                return (
                  <Link
                    key={href}
                    href={href}
                    title={isCollapsed ? label : undefined}
                    className={cn(
                      "group relative flex items-center rounded-md text-[13px] font-medium transition-all duration-100",
                      isCollapsed
                        ? "h-8 w-8 justify-center mx-auto"
                        : "gap-2 px-2 py-[5px]",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                    )}
                  >
                    <Icon
                      className={cn(
                        "shrink-0 transition-none",
                        isCollapsed ? "h-[17px] w-[17px]" : "h-[15px] w-[15px]",
                        active ? "text-primary" : ""
                      )}
                    />
                    {!isCollapsed && (
                      <span className="flex-1 truncate">{label}</span>
                    )}
                    {active && !isCollapsed && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary/70" />
                    )}

                    {/* Collapsed tooltip */}
                    {isCollapsed && (
                      <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md border bg-popover px-2.5 py-1 text-[12px] font-medium text-popover-foreground shadow-md opacity-0 transition-opacity group-hover:opacity-100 invisible group-hover:visible">
                        {label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ── User footer ── */}
      <div className={cn("shrink-0 border-t border-sidebar-border p-2")}>
        <div
          className={cn(
            "flex items-center rounded-md transition-colors",
            isCollapsed
              ? "h-8 w-8 justify-center mx-auto"
              : "gap-2.5 px-2 py-2 hover:bg-sidebar-accent cursor-default"
          )}
        >
          <div className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-[11px] font-bold">
            {getInitials(user?.name ?? "Admin")}
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-sidebar-foreground/90 truncate leading-none">
                  {user?.name ?? "Admin"}
                </p>
                <p className="text-[10px] text-sidebar-foreground/40 truncate mt-0.5">
                  {user?.role?.replace(/_/g, " ") ?? "Admin"}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="shrink-0 rounded-md p-1 text-sidebar-foreground/30 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/30 transition-all"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
