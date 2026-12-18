import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Send, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  socialMediaService,
  SocialMediaPost,
  CreatePostInput
} from "@/services/socialMediaService";
import { format } from "date-fns";

export default function MarketplaceManager() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"posts" | "templates" | "settings">("posts");

  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ["social-media-posts"],
    queryFn: () => socialMediaService.getPosts({ limit: 100 }),
    staleTime: 30000
  });

  const createPostMutation = useMutation({ mutationFn: (input: CreatePostInput) => socialMediaService.createPost(input), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["social-media-posts"] }); toast.success("Post scheduled successfully"); }, onError: (error) => toast.error(error.message) });

  const processDueMutation = useMutation({ mutationFn: () => socialMediaService.processDuePosts(), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["social-media-posts"] }); toast.success("Due posts processed"); }, onError: (error) => toast.error(error.message) });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Social Media Manager</h1><p className="text-muted-foreground">Schedule and manage posts across Facebook, Instagram, X, LinkedIn, TikTok, and YouTube</p></div>
        <div className="flex gap-2"><Button variant="outline" onClick={() => processDueMutation.mutate()} disabled={processDueMutation.isPending}><Clock className="mr-2 h-4 w-4" /> Process Due Posts</Button><Button onClick={() => {}} disabled={createPostMutation.isPending}><Plus className="mr-2 h-4 w-4" /> {createPostMutation.isPending ? "Scheduling..." : "New Post"}</Button></div>
      </div>

      <Tabs defaultValue="posts" onValueChange={(v) => setActiveTab(v as "posts" | "templates" | "settings")} className="w-full">
        <TabsList className="grid w-full grid-cols-3"><TabsTrigger value="posts">Posts ({posts?.length || 0})</TabsTrigger><TabsTrigger value="templates">Templates</TabsTrigger><TabsTrigger value="settings">OAuth Settings</TabsTrigger></TabsList>

        <TabsContent value="posts" className="space-y-6 mt-6">
          <Card><CardContent className="p-0">{postsLoading ? <div className="p-8 text-center">Loading posts...</div> : <div className="divide-y">{posts?.map(post => <div key={post.id} className="p-4 hover:bg-muted/30 transition-colors"><div className="flex flex-wrap items-start gap-4"><div className="flex items-center gap-2"><span className="font-medium capitalize">{post.provider}</span></div><div className="flex-1 min-w-[200px]"><p className="text-sm line-clamp-2">{post.content}</p></div></div><div className="flex items-center gap-2 text-sm text-muted-foreground"><span className="flex items-center gap-1">{format(new Date(post.scheduled_at), "MMM d, yyyy HH:mm")}</span></div></div>)}</div>}</CardContent></Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6 mt-6"><div className="flex justify-between items-center"><h3 className="text-lg font-medium">Post Templates</h3></div><Card><CardContent className="p-0"><div className="p-8 text-center text-muted-foreground">Templates feature coming soon.</div></CardContent></Card></TabsContent>

        <TabsContent value="settings" className="space-y-6 mt-6"><Card><CardHeader><CardTitle>OAuth Token Configuration</CardTitle><CardDescription>Configure API credentials for each social media platform. Tokens are stored securely and auto-refreshed.</CardDescription></CardHeader><CardContent className="space-y-6"><div className="border rounded-lg p-4"><div className="flex items-center justify-between"><div><h4 className="font-medium">Facebook</h4><p className="text-sm text-muted-foreground">Configure API credentials for Facebook posting</p></div><Button variant="outline" onClick={() => toast.info("Configure in Supabase Dashboard > Edge Functions > Secrets")}>Configure</Button></div></div></CardContent></Card></TabsContent>
      </Tabs>
    </div>
  );
}
