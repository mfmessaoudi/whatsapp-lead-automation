import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Search, Send, CheckCircle2, X } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";

interface Conversation {
  id: string;
  customer_phone: string;
  customer_name?: string;
  status: "open" | "closed";
  last_message?: string;
  last_message_at?: string;
}

interface Message {
  id: string;
  direction: "inbound" | "outbound";
  message_body: string;
  status: string;
  created_at: string;
}

export default function Conversations() {
  const workspaceId = getWorkspaceId();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [tab, setTab] = useState("open");

  const { data: conversations = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ["conversations", workspaceId, tab],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/conversations?status=${tab}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
    refetchInterval: 15000,
  });

  const { data: detail } = useQuery<{ conversation: Conversation; messages: Message[] }>({
    queryKey: ["conversation-detail", selected?.id],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/conversations/${selected!.id}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!selected,
    refetchInterval: 10000,
  });

  const sendReply = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/conversations/${selected!.id}/reply`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ message: reply }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["conversation-detail", selected?.id] });
      qc.invalidateQueries({ queryKey: ["conversations", workspaceId] });
    },
    onError: () => toast({ title: "Failed to send reply", variant: "destructive" }),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/workspaces/${workspaceId}/conversations/${id}`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversations", workspaceId] });
      setSelected(null);
      toast({ title: "Conversation updated" });
    },
  });

  const filtered = conversations.filter(c =>
    c.customer_phone.includes(search) || c.customer_name?.toLowerCase().includes(search.toLowerCase())
  );

  function formatTime(ts?: string) {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return "just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  }

  return (
    <DashboardLayout>
      <div className="flex h-full" style={{ height: "calc(100vh - 56px)" }}>
        {/* Left panel */}
        <div className="w-80 border-r border-border flex flex-col bg-background flex-shrink-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-3">
              <h1 className="font-bold text-lg">Conversations</h1>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input placeholder="Search..." className="pl-8 h-8 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="mx-4 mt-3 mb-2 shrink-0">
              <TabsTrigger value="open" className="flex-1 text-xs">Open</TabsTrigger>
              <TabsTrigger value="closed" className="flex-1 text-xs">Closed</TabsTrigger>
            </TabsList>
            <div className="flex-1 overflow-y-auto px-2 pb-2">
              {isLoading ? (
                <div className="space-y-2 p-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />)}</div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-muted-foreground text-sm">
                  <MessageSquare className="w-8 h-8 mb-2 opacity-30" />
                  <p>No {tab} conversations</p>
                </div>
              ) : (
                filtered.map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => setSelected(conv)}
                    className={cn(
                      "w-full text-left p-3 rounded-lg mb-1 transition-colors hover:bg-muted/50",
                      selected?.id === conv.id && "bg-muted"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
                        {conv.customer_phone[1]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium truncate">{conv.customer_name ?? conv.customer_phone}</p>
                          <span className="text-[10px] text-muted-foreground shrink-0 ml-1">{formatTime(conv.last_message_at)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Tabs>
        </div>

        {/* Right panel */}
        <div className="flex-1 flex flex-col bg-muted/10">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
              <div>
                <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="font-medium">Select a conversation</p>
                <p className="text-sm">Choose a conversation to view messages</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-background">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                    {selected.customer_phone[1]}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{selected.customer_name ?? selected.customer_phone}</p>
                    <p className="text-xs text-muted-foreground">{selected.customer_phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selected.status === "open" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                      onClick={() => updateStatus.mutate({ id: selected.id, status: "closed" })}
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Mark closed
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                      onClick={() => updateStatus.mutate({ id: selected.id, status: "open" })}
                    >
                      Reopen
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setSelected(null)}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {detail?.messages?.map(msg => (
                  <div key={msg.id} className={cn("flex", msg.direction === "outbound" ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-xs lg:max-w-md px-3.5 py-2.5 rounded-2xl text-sm",
                      msg.direction === "outbound"
                        ? "bg-primary text-white rounded-br-sm"
                        : "bg-card border border-border rounded-bl-sm"
                    )}>
                      <p className="leading-relaxed">{msg.message_body}</p>
                      <p className={cn("text-[10px] mt-1", msg.direction === "outbound" ? "text-white/60 text-right" : "text-muted-foreground")}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {msg.direction === "outbound" && <span className="ml-1">· {msg.status}</span>}
                      </p>
                    </div>
                  </div>
                ))}
                {(!detail?.messages || detail.messages.length === 0) && (
                  <div className="text-center text-muted-foreground text-sm py-8">No messages yet</div>
                )}
              </div>

              {/* Reply box */}
              {selected.status === "open" && (
                <div className="p-4 border-t border-border bg-background">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type a reply..."
                      value={reply}
                      onChange={e => setReply(e.target.value)}
                      className="resize-none min-h-[40px] max-h-32 text-sm"
                      rows={1}
                      onKeyDown={e => {
                        if (e.key === "Enter" && !e.shiftKey && reply.trim()) {
                          e.preventDefault();
                          sendReply.mutate();
                        }
                      }}
                      data-testid="input-reply"
                    />
                    <Button
                      onClick={() => sendReply.mutate()}
                      disabled={!reply.trim() || sendReply.isPending}
                      size="icon"
                      className="h-auto"
                      data-testid="button-send"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1.5">Press Enter to send, Shift+Enter for new line</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
