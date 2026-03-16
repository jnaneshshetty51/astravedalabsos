"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Clock, User, BookOpen } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { knowledgeBaseApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

const CATEGORIES = ["ALL", "DEVELOPMENT_STANDARDS", "MARKETING_SOPs", "AUTOMATION_PLAYBOOKS", "ONBOARDING", "GENERAL"];
const CAT_LABELS: Record<string, string> = {
  ALL: "All",
  DEVELOPMENT_STANDARDS: "Dev Standards",
  MARKETING_SOPs: "Marketing SOPs",
  AUTOMATION_PLAYBOOKS: "Automation",
  ONBOARDING: "Onboarding",
  GENERAL: "General",
};
const CAT_COLORS: Record<string, string> = {
  DEVELOPMENT_STANDARDS: "bg-blue-100 text-blue-700",
  MARKETING_SOPs: "bg-orange-100 text-orange-700",
  AUTOMATION_PLAYBOOKS: "bg-purple-100 text-purple-700",
  ONBOARDING: "bg-green-100 text-green-700",
  GENERAL: "bg-slate-100 text-slate-700",
};

import Link from "next/link";

export default function KnowledgeBasePage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, unknown> = {};
  if (debouncedSearch) params.search = debouncedSearch;
  if (category !== "ALL") params.category = category;

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge-base", params],
    queryFn: () => knowledgeBaseApi.list(params).then((r) => r.data),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => knowledgeBaseApi.publish(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["knowledge-base"] }),
  });

  const articles: any[] = data?.data ?? data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Knowledge Base</h1>
          <p className="text-muted-foreground">Team SOPs, standards, and playbooks</p>
        </div>
        <Link 
          href="/knowledge-base/new"
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all"
        >
          <Plus className="h-4 w-4" /> New Article
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles..."
            className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${category === cat ? "bg-primary text-white border-primary shadow-sm" : "bg-background text-muted-foreground hover:bg-muted"}`}
            >
              {CAT_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.length === 0 && (
            <div className="col-span-3 py-20 text-center text-muted-foreground bg-muted/5 rounded-2xl border border-dashed">
              <BookOpen className="mx-auto h-12 w-12 mb-3 opacity-20" />
              <p className="font-bold uppercase tracking-widest text-[10px]">No articles found</p>
              <p className="text-xs mt-1">Start building your team&apos;s collective intelligence.</p>
            </div>
          )}
          {articles.map((article: any) => {
            const catKey = article.category ?? "GENERAL";
            return (
              <Link
                key={article.id}
                href={`/knowledge-base/${article.id}`}
                className="group relative rounded-xl border bg-card p-5 hover:shadow-xl hover:-translate-y-1 transition-all border-b-4 border-b-transparent hover:border-b-primary/40"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${CAT_COLORS[catKey] ?? "bg-muted text-muted-foreground"}`}>
                    {CAT_LABELS[catKey] ?? catKey}
                  </span>
                  {!article.isPublished && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-black uppercase text-amber-700">
                      Draft
                    </span>
                  )}
                </div>
                <h3 className="font-bold leading-tight group-hover:text-primary transition-colors">{article.title}</h3>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {article.excerpt ?? article.content?.replace(/[#*`]/g, '').slice(0, 120)}
                </p>
                <div className="mt-6 flex items-center gap-4 text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-t pt-4">
                  {article.author?.name && (
                    <span className="flex items-center gap-1.5">
                      <div className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center text-[8px] text-primary">
                        {article.author.name.charAt(0)}
                      </div>
                      {article.author.name}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {article.createdAt
                      ? formatDistanceToNow(new Date(article.createdAt), { addSuffix: true })
                      : ""}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
