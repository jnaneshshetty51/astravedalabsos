"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { 
  Hash, 
  Lock, 
  Plus, 
  Send, 
  Paperclip, 
  MessageSquare, 
  Search, 
  X, 
  MoreVertical,
  UserPlus,
  FileText,
  Image as ImageIcon,
  Smile,
  Check,
  CheckCheck,
  Loader2
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { communicationApi } from "@/lib/api";
import { format, formatDistanceToNow, isSameDay } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const USER_COLORS = [
  "bg-purple-500", "bg-blue-500", "bg-pink-500",
  "bg-orange-500", "bg-green-500", "bg-teal-500",
];

function colorFor(userId: string) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}

function getInitials(name: string) {
  return name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "?";
}

const channelSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["INTERNAL", "CLIENT"]),
  isPrivate: z.boolean().default(false),
});

export default function CommunicationPage() {
  const queryClient = useQueryClient();
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: channelsData } = useQuery({
    queryKey: ["channels"],
    queryFn: () => communicationApi.channels().then((r) => r.data),
  });

  const channels: any[] = channelsData ?? [];
  const activeChannel = channels.find((c: any) => c.id === activeChannelId) ?? channels[0];

  useEffect(() => {
    if (!activeChannelId && channels.length > 0) {
      setActiveChannelId(channels[0].id);
    }
  }, [channels, activeChannelId]);

  const { data: messagesData, isLoading: isMessagesLoading } = useQuery({
    queryKey: ["messages", activeChannel?.id],
    queryFn: () =>
      communicationApi.messages(activeChannel.id, { limit: 100 }).then((r) => r.data),
    enabled: !!activeChannel?.id,
    refetchInterval: 5000,
  });

  const messages: any[] = useMemo(() => {
    const rawMessages = messagesData?.data ?? messagesData ?? [];
    if (!searchTerm) return rawMessages;
    return rawMessages.filter((m: any) => 
      m.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user?.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [messagesData, searchTerm]);

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      communicationApi.sendMessage(activeChannel.id, { content }),
    onMutate: async (newContent) => {
      await queryClient.cancelQueries({ queryKey: ["messages", activeChannel?.id] });
      const previousMessages = queryClient.getQueryData(["messages", activeChannel?.id]);
      
      const optimisticMessage = {
        id: `temp-${Date.now()}`,
        content: newContent,
        userId: "me",
        createdAt: new Date().toISOString(),
        user: { name: "You" },
        status: "sending"
      };

      queryClient.setQueryData(["messages", activeChannel?.id], (old: any) => {
         const oldData = old?.data ?? old ?? [];
         return { ...old, data: [...oldData, optimisticMessage] };
      });

      return { previousMessages };
    },
    onError: (err, newContent, context: any) => {
      queryClient.setQueryData(["messages", activeChannel?.id], context.previousMessages);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["messages", activeChannel?.id] });
    },
  });

  const createChannelMutation = useMutation({
    mutationFn: (data: any) => communicationApi.createChannel(data),
    onSuccess: (newChannel) => {
      queryClient.invalidateQueries({ queryKey: ["channels"] });
      setIsModalOpen(false);
      setActiveChannelId(newChannel.data.id);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const internalChannels = channels.filter((c: any) => c.type === "INTERNAL");
  const clientChannels = channels.filter((c: any) => c.type === "CLIENT");

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<z.infer<typeof channelSchema>>({
    resolver: zodResolver(channelSchema),
    defaultValues: { type: "INTERNAL", isPrivate: false }
  });

  function handleSend() {
    if (!message.trim() || !activeChannel) return;
    sendMutation.mutate(message.trim());
    setMessage("");
  }

  function renderMessages() {
    return messages.map((msg: any, index: number) => {
      const prevMsg = messages[index - 1];
      const isGrouped = prevMsg && 
                        prevMsg.userId === msg.userId && 
                        isSameDay(new Date(prevMsg.createdAt), new Date(msg.createdAt)) &&
                        (new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() < 300000); // 5 min group

      const userName = msg.user?.name ?? "Unknown";

      return (
        <div key={msg.id} className={`group flex items-start gap-4 px-4 py-1 hover:bg-muted/30 transition-colors ${isGrouped ? "mt-0" : "mt-4"}`}>
          {!isGrouped ? (
             <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${colorFor(msg.userId)} text-xs font-black text-white shadow-lg shadow-black/5`}>
               {getInitials(userName)}
             </div>
          ) : (
             <div className="w-10 shrink-0 text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 text-right pr-2 mt-1">
               {format(new Date(msg.createdAt), "HH:mm")}
             </div>
          )}
          
          <div className="flex-1 space-y-1">
            {!isGrouped && (
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-black text-foreground hover:underline cursor-pointer">{userName}</span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">
                   {format(new Date(msg.createdAt), "h:mm a")}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
               <p className="text-sm font-medium leading-relaxed text-foreground/80">{msg.content}</p>
               {msg.status === "sending" && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
            </div>
          </div>
        </div>
      );
    });
  }

  return (
    <div className="-m-6 flex h-[calc(100vh-56px)] bg-background overflow-hidden">
      {/* Channels Sidebar */}
      <div className="w-72 shrink-0 border-r bg-card/30 backdrop-blur-xl flex flex-col">
        <div className="p-6 border-b flex items-center justify-between">
          <h2 className="font-black text-xs uppercase tracking-widest text-primary">Workspace</h2>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="h-7 w-7 flex items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all shadow-sm"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-8 custom-scrollbar">
          <div>
            <div className="flex items-center justify-between px-3 py-2 mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Internal Channels</p>
            </div>
            <div className="space-y-0.5">
              {internalChannels.map((ch: any) => (
                <button
                  key={ch.id}
                  onClick={() => setActiveChannelId(ch.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all group ${activeChannelId === ch.id ? "bg-primary text-white shadow-lg shadow-primary/20 scale-[1.02]" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
                >
                  <Hash className={`h-4 w-4 shrink-0 ${activeChannelId === ch.id ? "text-white" : "text-muted-foreground group-hover:text-primary transition-colors"}`} />
                  <span className="flex-1 text-left truncate tracking-tight">{ch.name}</span>
                  {ch._count?.messages > 0 && activeChannelId !== ch.id && (
                     <span className="text-[9px] font-black bg-muted px-1.5 py-0.5 rounded-full text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary">
                        {ch._count.messages}
                     </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 py-2 mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Client Partners</p>
            </div>
            <div className="space-y-0.5">
              {clientChannels.map((ch: any) => (
                <button
                  key={ch.id}
                  onClick={() => setActiveChannelId(ch.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all group ${activeChannelId === ch.id ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20 scale-[1.02]" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
                >
                  <Lock className={`h-4 w-4 shrink-0 ${activeChannelId === ch.id ? "text-white" : "text-muted-foreground group-hover:text-orange-500 transition-colors"}`} />
                  <span className="flex-1 text-left truncate tracking-tight">{ch.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t bg-muted/20">
            <div className="flex items-center gap-3 bg-card border p-3 rounded-2xl shadow-sm">
                <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-white font-black text-xs">A</div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-black truncate leading-none mb-1">AstraVeda Team</p>
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Online
                    </p>
                </div>
            </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col overflow-hidden bg-background">
        {activeChannel ? (
          <>
            <div className="flex h-16 items-center justify-between border-b bg-card/30 backdrop-blur-xl px-6 shrink-0">
               <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 flex items-center justify-center rounded-xl ${activeChannel.type === 'CLIENT' ? 'bg-orange-100 text-orange-600' : 'bg-primary/10 text-primary'}`}>
                    {activeChannel.type === "CLIENT" ? <Lock className="h-5 w-5" /> : <Hash className="h-5 w-5" />}
                  </div>
                  <div>
                    <span className="text-lg font-black tracking-tighter">{activeChannel.name}</span>
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest opacity-60">Active Channel • 12 Members</p>
                  </div>
               </div>
               
               <div className="flex items-center gap-4">
                  <div className="relative group/search">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground transition-colors group-focus-within/search:text-primary" />
                    <input 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search messages..." 
                      className="w-48 bg-muted/50 border-none rounded-full pl-9 pr-4 py-1.5 text-xs font-bold focus:ring-2 focus:ring-primary focus:w-64 transition-all"
                    />
                    {searchTerm && (
                      <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                        <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                      </button>
                    )}
                  </div>
                  <button className="p-2 hover:bg-muted rounded-full transition-colors"><UserPlus className="h-4 w-4 text-muted-foreground" /></button>
                  <button className="p-2 hover:bg-muted rounded-full transition-colors"><MoreVertical className="h-4 w-4 text-muted-foreground" /></button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pb-6">
              {isMessagesLoading ? (
                 <div className="flex flex-col items-center justify-center h-full opacity-20">
                    <Loader2 className="h-12 w-12 animate-spin mb-4" />
                    <p className="text-xs font-black uppercase tracking-widest">Decrypting history...</p>
                 </div>
              ) : (
                <>
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full py-20 text-center">
                      <div className="h-20 w-20 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                         <MessageSquare className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                      <h3 className="font-black text-xl tracking-tighter mb-1">Start of something new</h3>
                      <p className="text-xs text-muted-foreground font-medium max-w-[240px]">This is the very beginning of the #{activeChannel.name} channel. Be the first to say hello!</p>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-end min-h-full">
                       {renderMessages()}
                       <div ref={messagesEndRef} />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="p-6 shrink-0 bg-gradient-to-t from-background via-background/95 to-transparent">
              <div className="relative bg-card border rounded-2xl shadow-xl shadow-black/5 p-2 transition-shadow focus-within:shadow-2xl focus-within:shadow-primary/5">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Message #${activeChannel.name}`}
                  className="w-full min-h-[44px] max-h-40 bg-transparent px-4 py-3 text-sm font-medium placeholder:text-muted-foreground/40 focus:outline-none resize-none custom-scrollbar"
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend())}
                />
                
                <div className="flex items-center justify-between px-3 pb-2 pt-1 border-t mt-1 border-muted/30">
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 hover:bg-muted rounded-xl transition-colors text-muted-foreground hover:text-primary"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
                    <button className="p-2 hover:bg-muted rounded-xl transition-colors text-muted-foreground hover:text-primary">
                      <ImageIcon className="h-4 w-4" />
                    </button>
                    <button className="p-2 hover:bg-muted rounded-xl transition-colors text-muted-foreground hover:text-primary">
                      <Smile className="h-4 w-4" />
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" />
                  </div>
                  
                  <button
                    onClick={handleSend}
                    disabled={!message.trim() || sendMutation.isPending}
                    className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white hover:bg-primary/90 shadow-lg shadow-primary/20 disabled:opacity-50 transition-all"
                  >
                    Send <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground bg-muted/5">
            <div className="text-center">
              <div className="relative inline-block mb-6">
                 <MessageSquare className="h-20 w-20 text-muted-foreground/10" />
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                 </div>
              </div>
              <h3 className="text-2xl font-black tracking-tighter text-foreground mb-1">Assemble the Team</h3>
              <p className="text-xs font-bold uppercase tracking-widest opacity-40">Select a channel to broadcast messages</p>
            </div>
          </div>
        )}
      </div>

      {/* Create Channel Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
            <div className="relative w-full max-w-md rounded-3xl border bg-card p-8 shadow-2xl animate-in zoom-in duration-200">
                <div className="mb-8">
                    <h3 className="text-2xl font-black tracking-tighter mb-1">Establish New Channel</h3>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Centralize your team communications</p>
                </div>

                <form onSubmit={handleSubmit((d) => createChannelMutation.mutate(d))} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Channel Name</label>
                        <div className="relative">
                            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input 
                              {...register("name")}
                              placeholder="marketing-sync" 
                              className="w-full bg-muted/30 border-none rounded-2xl pl-10 pr-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all" 
                            />
                        </div>
                        {errors.name && <p className="text-xs text-destructive font-black mt-1 uppercase tracking-tight">{errors.name.message}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                         <button 
                            type="button"
                            onClick={() => setValue("type", "INTERNAL")}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${watch("type") === "INTERNAL" ? "bg-primary/5 border-primary shadow-sm" : "hover:bg-muted"}`}
                         >
                            <Hash className={`h-6 w-6 ${watch("type") === "INTERNAL" ? "text-primary" : "text-muted-foreground"}`} />
                            <span className={`text-[10px] font-black uppercase ${watch("type") === "INTERNAL" ? "text-primary" : "text-muted-foreground"}`}>Internal</span>
                         </button>
                         <button 
                            type="button"
                            onClick={() => setValue("type", "CLIENT")}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${watch("type") === "CLIENT" ? "bg-orange-50 border-orange-200 shadow-sm" : "hover:bg-muted"}`}
                         >
                            <Lock className={`h-6 w-6 ${watch("type") === "CLIENT" ? "text-orange-600" : "text-muted-foreground"}`} />
                            <span className={`text-[10px] font-black uppercase ${watch("type") === "CLIENT" ? "text-orange-600" : "text-muted-foreground"}`}>Client</span>
                         </button>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-2xl">
                        <input type="checkbox" {...register("isPrivate")} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                        <div>
                            <p className="text-xs font-black">Private Channel</p>
                            <p className="text-[10px] font-medium text-muted-foreground">Only invited team members can join this space.</p>
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                        <button 
                            type="button" 
                            onClick={() => setIsModalOpen(false)}
                            className="flex-1 rounded-2xl border px-4 py-3 text-xs font-black uppercase tracking-widest hover:bg-muted transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            disabled={createChannelMutation.isPending}
                            className="flex-1 rounded-2xl bg-primary px-4 py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
                        >
                            {createChannelMutation.isPending ? "Creating..." : "Launch Channel"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Styles for scrollbar */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 10px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 0, 0, 0.2);
        }
      `}</style>
    </div>
  );
}
