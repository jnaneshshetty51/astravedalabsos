"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { knowledgeBaseApi } from "@/lib/api";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Clock, User, Calendar, Edit, Trash2, CheckCircle } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

const CAT_LABELS: Record<string, string> = {
  DEVELOPMENT_STANDARDS: "Dev Standards",
  MARKETING_SOPs: "Marketing SOPs",
  AUTOMATION_PLAYBOOKS: "Automation",
  ONBOARDING: "Onboarding",
  GENERAL: "General",
};

export default function ArticleDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: article, isLoading } = useQuery({
    queryKey: ["knowledge-base", id],
    queryFn: () => knowledgeBaseApi.get(id as string).then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: () => knowledgeBaseApi.delete(id as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      router.push("/knowledge-base");
    },
  });

  const publishMutation = useMutation({
    mutationFn: () => knowledgeBaseApi.publish(id as string),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["knowledge-base", id] }),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-muted rounded" />
        <div className="h-12 w-3/4 bg-muted rounded" />
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    );
  }

  if (!article) return <div>Article not found</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <Link href="/knowledge-base" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Knowledge Base
        </Link>
        <div className="flex gap-3">
          {!article.isPublished && (
            <button 
              onClick={() => publishMutation.mutate()}
              className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-green-700 hover:bg-green-100 transition-colors"
            >
              <CheckCircle className="h-4 w-4" /> Publish
            </button>
          )}
          <button className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-[10px] font-black uppercase tracking-widest hover:bg-muted transition-colors">
            <Edit className="h-4 w-4" /> Edit
          </button>
          <button 
            onClick={() => { if(confirm("Are you sure?")) deleteMutation.mutate(); }}
            className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-4">
          <span className="rounded-md bg-primary/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-primary">
            {CAT_LABELS[article.category] ?? article.category}
          </span>
          <h1 className="text-5xl font-black tracking-tighter leading-tight text-foreground">{article.title}</h1>
          
          <div className="flex items-center gap-6 border-y py-6 text-[10px] font-black uppercase tracking-widest text-muted-foreground overflow-x-auto whitespace-nowrap">
             <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black">
                    {article.author?.name?.charAt(0) || "U"}
                </div>
                <div>
                    <p className="text-foreground">{article.author?.name || "Team Member"}</p>
                    <p className="font-medium opacity-60">Author</p>
                </div>
             </div>
             <div className="h-8 w-px bg-muted" />
             <div className="space-y-0.5">
                <p className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Published</p>
                <p className="text-foreground font-black">{format(new Date(article.createdAt), "MMM d, yyyy")}</p>
             </div>
             <div className="h-8 w-px bg-muted" />
             <div className="space-y-0.5">
                <p className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> Read Time</p>
                <p className="text-foreground font-black">5 min read</p>
             </div>
          </div>
        </div>

        <div className="prose prose-slate max-w-none dark:prose-invert">
           <div className="text-lg font-medium leading-loose text-foreground/80 space-y-6">
             <ReactMarkdown>
               {article.content}
             </ReactMarkdown>
           </div>
        </div>

        {article.tags && article.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-10 border-t">
            {article.tags.map((tag: string) => (
              <span key={tag} className="rounded-full bg-muted px-3 py-1 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
