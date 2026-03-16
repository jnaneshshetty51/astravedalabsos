"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Send, Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { knowledgeBaseApi } from "@/lib/api";
import Link from "next/link";

const articleSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: z.enum(["DEVELOPMENT_STANDARDS", "MARKETING_SOPs", "AUTOMATION_PLAYBOOKS", "ONBOARDING", "GENERAL"]),
  content: z.string().min(10, "Content must be at least 10 characters"),
  tags: z.string().optional(),
  isPublished: z.boolean().default(false),
});

type ArticleFormValues = z.infer<typeof articleSchema>;

export default function NewArticlePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      category: "GENERAL",
      isPublished: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => knowledgeBaseApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      router.push("/knowledge-base");
    },
  });

  const onSubmit = (values: ArticleFormValues) => {
    const formattedData = {
      ...values,
      tags: values.tags ? values.tags.split(",").map(t => t.trim()) : [],
    };
    createMutation.mutate(formattedData);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <Link href="/knowledge-base" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Knowledge Base
        </Link>
        <div className="flex gap-3">
          <button 
            type="button"
            onClick={handleSubmit((d) => onSubmit({ ...d, isPublished: false }))}
            disabled={createMutation.isPending}
            className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-muted transition-colors disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button 
            type="button"
            onClick={handleSubmit((d) => onSubmit({ ...d, isPublished: true }))}
            disabled={createMutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Publish
          </button>
        </div>
      </div>

      <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
        <div className="p-8 space-y-8">
          <div className="space-y-2">
            <input 
              {...register("title")}
              placeholder="Article Title..." 
              className="w-full bg-transparent text-4xl font-black tracking-tighter placeholder:text-muted-foreground/30 focus:outline-none"
            />
            {errors.title && <p className="text-xs text-destructive font-bold">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-8 border-y py-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Category</label>
              <select {...register("category")} className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-primary">
                <option value="DEVELOPMENT_STANDARDS">Dev Standards</option>
                <option value="MARKETING_SOPs">Marketing SOPs</option>
                <option value="AUTOMATION_PLAYBOOKS">Automation</option>
                <option value="ONBOARDING">Onboarding</option>
                <option value="GENERAL">General</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Tags (comma separated)</label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input {...register("tags")} placeholder="seo, workflow, internal" className="w-full rounded-xl border bg-background pl-10 pr-4 py-2.5 text-sm font-bold focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
             <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Content (Markdown supported)</label>
             <textarea 
               {...register("content")}
               placeholder="Write your article content here..."
               className="w-full min-h-[400px] bg-transparent text-sm font-medium leading-relaxed placeholder:text-muted-foreground/30 focus:outline-none resize-none"
             />
             {errors.content && <p className="text-xs text-destructive font-bold">{errors.content.message}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
