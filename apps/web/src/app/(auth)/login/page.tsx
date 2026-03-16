"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Loader2, ArrowRight } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Min 6 characters"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { setUser, setTokens } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      setError(null);
      const res = await api.post("/auth/login", data);
      setUser(res.data.user);
      setTokens(res.data.accessToken, res.data.refreshToken);
      router.push("/dashboard");
    } catch {
      setError("Invalid email or password");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b0c10] p-4 relative overflow-hidden">
      {/* Ambient gradient blobs */}
      <div className="absolute top-[-40%] left-[-20%] w-[600px] h-[600px] rounded-full bg-purple-600/8 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-30%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/6 blur-3xl pointer-events-none" />

      <div className="w-full max-w-[380px] relative z-10 animate-fade-up">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mb-3 flex justify-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/70 shadow-lg shadow-primary/20">
              <Building2 className="h-5 w-5 text-white" />
            </div>
          </div>
          <h1 className="text-xl font-semibold text-white tracking-tight">AgencyOS</h1>
          <p className="mt-0.5 text-[13px] text-white/30 font-medium">Astraveda Labs</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-7 backdrop-blur-sm">
          <h2 className="mb-5 text-[15px] font-medium text-white/90">Sign in to your account</h2>

          {error && (
            <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/15 px-3 py-2.5 text-[13px] text-red-300 animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-white/40 uppercase tracking-wider">Email</label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@company.com"
                className="w-full rounded-lg border border-white/[0.06] bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-white placeholder-white/20 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
              />
              {errors.email && (
                <p className="mt-1 text-[11px] text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-white/40 uppercase tracking-wider">Password</label>
              <input
                {...register("password")}
                type="password"
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/[0.06] bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-white placeholder-white/20 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
              />
              {errors.password && (
                <p className="mt-1 text-[11px] text-red-400">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-white transition-all hover:bg-primary/85 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-50 mt-5"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-[11px] text-white/15 font-medium">
          © {new Date().getFullYear()} Astraveda Labs
        </p>
      </div>
    </div>
  );
}
