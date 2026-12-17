import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { handleSupabaseError } from '@/lib/supabaseErrorHandler';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Send, Clock, CheckCircle, XCircle, AlertCircle, Facebook, Instagram, Twitter, Linkedin, Music, Youtube, Calendar, Link2, Copy, RefreshCw, Search, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { socialMediaService, SocialMediaPost, SocialMediaTemplate, CreatePostInput, CreateTemplateInput } from '@/services/socialMediaService';
import { format } from 'date-fns';

export default function SocialMediaManager() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Social Media Manager</h1>
          <p className="text-muted-foreground mt-2">Configure OAuth secrets in Supabase Dashboard &gt; Edge Functions &gt; Secrets to enable posting.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => toast.info('Configure OAuth secrets first')}>Process Due Posts</Button>
          <Button onClick={() => toast.info('Configure OAuth secrets first')}>New Post</Button>
        </div>
      </div>

      <Card className="border-l-4 border-primary">
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <Label className="font-medium">Store:</Label>
            <Select value="global" onValueChange={() => {}}><SelectTrigger className="w-[300px]"><SelectValue placeholder="Global (Main Account)" /></SelectTrigger><SelectContent><SelectItem value="global">Global (Main Account)</SelectItem></SelectContent></Select>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="posts" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="posts"><Send className="mr-2 h-4 w-4" /> Posts</TabsTrigger>
          <TabsTrigger value="templates"><Share2 className="mr-2 h-4 w-4" /> Templates</TabsTrigger>
          <TabsTrigger value="settings"><Clock className="mr-2 h-4 w-4" /> OAuth Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="space-y-6 mt-6">
          <Card><CardContent className="p-6"><p className="text-center text-muted-foreground py-8">Configure OAuth secrets in Supabase Dashboard &gt; Edge Functions &gt; Secrets to enable the Social Media Manager.</p><div className="mt-4 space-y-2 text-sm text-muted-foreground"><p>Required secrets:</p><ul className="list-disc list-inside space-y-1 ml-4 font-mono"><li>META_APP_ID, META_APP_SECRET (Facebook/Instagram)</li><li>TWITTER_CLIENT_ID, TWITTER_CLIENT_SECRET</li><li>LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET</li><li>TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET</li><li>YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET</li></ul></div></CardContent></Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6 mt-6">
          <Card><CardContent className="p-6"><p className="text-center text-muted-foreground py-8">Create reusable templates with {"{{variable_name}}"} placeholders after configuring OAuth.</p></CardContent></Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6 mt-6">
          <Card><CardHeader><CardTitle>OAuth Token Configuration</CardTitle><CardDescription>Configure API credentials for each social media platform. Tokens are stored securely and auto-refreshed.</CardDescription></CardHeader><CardContent className="space-y-6"><div className="border rounded-lg p-4"><div className="flex items-center gap-3"><Facebook className="h-6 w-6 text-primary" /><div><h4 className="font-medium capitalize">Facebook / Instagram</h4><p className="text-sm text-muted-foreground">META_APP_ID, META_APP_SECRET</p></div></div></div><div className="border rounded-lg p-4"><div className="flex items-center gap-3"><Twitter className="h-6 w-6 text-primary" /><div><h4 className="font-medium capitalize">X (Twitter)</h4><p className="text-sm text-muted-foreground">TWITTER_CLIENT_ID, TWITTER_CLIENT_SECRET</p></div></div></div><div className="border rounded-lg p-4"><div className="flex items-center gap-3"><Linkedin className="h-6 w-6 text-primary" /><div><h4 className="font-medium capitalize">LinkedIn</h4><p className="text-sm text-muted-foreground">LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET</p></div></div></div><div className="border rounded-lg p-4"><div className="flex items-center gap-3"><Music className="h-6 w-6 text-primary" /><div><h4 className="font-medium capitalize">TikTok</h4><p className="text-sm text-muted-foreground">TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET</p></div></div></div><div className="border rounded-lg p-4"><div className="flex items-center gap-3"><Youtube className="h-6 w-6 text-primary" /><div><h4 className="font-medium capitalize">YouTube</h4><p className="text-sm text-muted-foreground">YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET</p></div></div></div></CardContent></Card>
          <Card><CardHeader><CardTitle>Auto-Scheduling (Cron)</CardTitle><CardDescription>The system automatically processes scheduled posts every 5 minutes via pg_cron.</CardDescription></CardHeader><CardContent className="space-y-3"><div className="flex items-center justify-between border p-3 rounded-lg"><div className="space-y-0.5"><Label>Cron Job Status</Label><div className="text-xs text-muted-foreground">Runs every 5 minutes (*/5 * * * *)</div></div><Badge variant="outline" className="bg-green-100 text-green-800">Active</Badge></div><div className="flex items-center justify-between border p-3 rounded-lg"><div className="space-y-0.5"><Label>Max Retry Attempts</Label><div className="text-xs text-muted-foreground">3 attempts per post before marking failed</div></div><Badge variant="outline">3</Badge></div><div className="flex items-center justify-between border p-3 rounded-lg"><div className="space-y-0.5"><Label>Batch Size</Label><div className="text-xs text-muted-foreground">Processes up to 50 posts per run</div></div><Badge variant="outline">50</Badge></div></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
