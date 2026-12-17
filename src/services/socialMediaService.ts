import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { handleSupabaseError } from "@/lib/supabaseErrorHandler";
import { toast } from "sonner";

export interface SocialMediaPost {
  id: string;
  store_id: string | null;
  provider: 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'youtube';
  content: string;
  media_urls: string[];
  link_url: string | null;
  status: 'draft' | 'scheduled' | 'posting' | 'posted' | 'failed' | 'cancelled';
  scheduled_at: string;
  posted_at: string | null;
  error_message: string | null;
  external_post_id: string | null;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SocialMediaTemplate {
  id: string;
  name: string;
  store_id: string | null;
  provider: 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'youtube';
  template_content: string;
  template_media_urls: string[];
  variables: Record<string, unknown>;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SocialMediaPostLog {
  id: string;
  post_id: string;
  provider: string;
  attempt_number: number;
  status: 'success' | 'failed' | 'retry';
  request_payload: Record<string, unknown> | null;
  response_payload: Record<string, unknown> | null;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface CreatePostInput {
  store_id?: string | null;
  provider: SocialMediaPost['provider'];
  content: string;
  media_urls?: string[];
  link_url?: string | null;
  scheduled_at: string;
  metadata?: Record<string, unknown>;
}

export interface CreateTemplateInput {
  name: string;
  store_id?: string | null;
  provider: SocialMediaTemplate['provider'];
  template_content: string;
  template_media_urls?: string[];
  variables?: Record<string, unknown>;
}

export const socialMediaService = {
  // Posts
  async getPosts(filters?: {
    store_id?: string | null;
    provider?: SocialMediaPost['provider'];
    status?: SocialMediaPost['status'];
    limit?: number;
    offset?: number;
  }) {
    let query = supabase
      .from('social_media_posts')
      .select('*')
      .order('scheduled_at', { ascending: false });

    if (filters?.store_id !== undefined) {
      query = filters.store_id ? query.eq('store_id', filters.store_id) : query.is('store_id', null);
    }
    if (filters?.provider) {
      query = query.eq('provider', filters.provider);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);
    }

    const { data, error } = await query;
    if (error) throw handleSupabaseError(error, 'Failed to fetch social media posts');
    return data as SocialMediaPost[];
  },

  async getPost(id: string) {
    const { data, error } = await supabase
      .from('social_media_posts')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (error) throw handleSupabaseError(error, 'Failed to fetch post');
    return data as SocialMediaPost | null;
  },

  async createPost(input: CreatePostInput) {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('social_media_posts')
      .insert({
        store_id: input.store_id || null,
        provider: input.provider,
        content: input.content,
        media_urls: input.media_urls || [],
        link_url: input.link_url || null,
        scheduled_at: input.scheduled_at,
        status: 'scheduled',
        metadata: (input.metadata || {}) as Json,
        created_by: user?.id || null
      })
      .select()
      .single();

    if (error) throw handleSupabaseError(error, 'Failed to create post');
    toast.success('Post scheduled successfully');
    return data as SocialMediaPost;
  },

  async updatePost(id: string, updates: Partial<CreatePostInput>) {
    const { metadata, ...rest } = updates;
    const { data, error } = await supabase
      .from('social_media_posts')
      .update({
        ...rest,
        ...(metadata !== undefined ? { metadata: metadata as Json } : {}),
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleSupabaseError(error, 'Failed to update post');
    toast.success('Post updated successfully');
    return data as SocialMediaPost;
  },

  async deletePost(id: string) {
    const { error } = await supabase
      .from('social_media_posts')
      .delete()
      .eq('id', id);

    if (error) throw handleSupabaseError(error, 'Failed to delete post');
    toast.success('Post deleted successfully');
  },

  async cancelPost(id: string) {
    const { data, error } = await supabase
      .from('social_media_posts')
      .update({ 
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleSupabaseError(error, 'Failed to cancel post');
    toast.success('Post cancelled');
    return data as SocialMediaPost;
  },

  async publishNow(id: string) {
    const { data, error } = await supabase.functions.invoke('social-media-poster', {
      body: { post_id: id }
    });

    if (error) throw handleSupabaseError(error, 'Failed to publish post');
    toast.success('Post published!');
    return data;
  },

  async processDuePosts() {
    const { data, error } = await supabase.functions.invoke('social-media-poster', {
      body: { process_due: true }
    });

    if (error) throw handleSupabaseError(error, 'Failed to process due posts');
    return data;
  },

  // Templates
  async getTemplates(filters?: {
    store_id?: string | null;
    provider?: SocialMediaTemplate['provider'];
    is_active?: boolean;
  }) {
    let query = supabase
      .from('social_media_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.store_id !== undefined) {
      query = filters.store_id ? query.eq('store_id', filters.store_id) : query.is('store_id', null);
    }
    if (filters?.provider) {
      query = query.eq('provider', filters.provider);
    }
    if (filters?.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }

    const { data, error } = await query;
    if (error) throw handleSupabaseError(error, 'Failed to fetch templates');
    return data as SocialMediaTemplate[];
  },

  async getTemplate(id: string) {
    const { data, error } = await supabase
      .from('social_media_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (error) throw handleSupabaseError(error, 'Failed to fetch template');
    return data as SocialMediaTemplate | null;
  },

  async createTemplate(input: CreateTemplateInput) {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('social_media_templates')
      .insert({
        name: input.name,
        store_id: input.store_id || null,
        provider: input.provider,
        template_content: input.template_content,
        template_media_urls: input.template_media_urls || [],
        variables: (input.variables || {}) as Json,
        is_active: true,
        created_by: user?.id || null
      })
      .select()
      .single();

    if (error) throw handleSupabaseError(error, 'Failed to create template');
    toast.success('Template created successfully');
    return data as SocialMediaTemplate;
  },

  async updateTemplate(id: string, updates: Partial<CreateTemplateInput>) {
    const { variables, ...rest } = updates;
    const { data, error } = await supabase
      .from('social_media_templates')
      .update({
        ...rest,
        ...(variables !== undefined ? { variables: variables as Json } : {}),
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleSupabaseError(error, 'Failed to update template');
    toast.success('Template updated successfully');
    return data as SocialMediaTemplate;
  },

  async deleteTemplate(id: string) {
    const { error } = await supabase
      .from('social_media_templates')
      .delete()
      .eq('id', id);

    if (error) throw handleSupabaseError(error, 'Failed to delete template');
    toast.success('Template deleted successfully');
  },

  async createPostFromTemplate(templateId: string, variables: Record<string, unknown>, scheduledAt: string, storeId?: string | null) {
    const { data, error } = await supabase.rpc('create_social_post_from_template', {
      p_template_id: templateId,
      p_variables: (variables ?? {}) as Json,
      p_scheduled_at: scheduledAt,
      p_store_id: storeId
    });

    if (error) throw handleSupabaseError(error, 'Failed to create post from template');
    toast.success('Post created from template');
    return data as string;
  },

  // Logs
  async getPostLogs(postId: string) {
    const { data, error } = await supabase
      .from('social_media_post_logs')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: false });

    if (error) throw handleSupabaseError(error, 'Failed to fetch post logs');
    return data as SocialMediaPostLog[];
  },

  // Helper functions
  getProviderLabel(provider: SocialMediaPost['provider']): string {
    const labels: Record<SocialMediaPost['provider'], string> = {
      facebook: 'Facebook',
      instagram: 'Instagram',
      twitter: 'X (Twitter)',
      linkedin: 'LinkedIn',
      tiktok: 'TikTok',
      youtube: 'YouTube'
    };
    return labels[provider] || provider;
  },

  getProviderIcon(provider: SocialMediaPost['provider']): string {
    const icons: Record<SocialMediaPost['provider'], string> = {
      facebook: 'facebook',
      instagram: 'instagram',
      twitter: 'twitter',
      linkedin: 'linkedin',
      tiktok: 'music',
      youtube: 'youtube'
    };
    return icons[provider] || 'share2';
  },

  getStatusColor(status: SocialMediaPost['status']): string {
    const colors: Record<SocialMediaPost['status'], string> = {
      draft: 'bg-gray-100 text-gray-800',
      scheduled: 'bg-blue-100 text-blue-800',
      posting: 'bg-yellow-100 text-yellow-800',
      posted: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-600'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  },

  getStatusLabel(status: SocialMediaPost['status']): string {
    const labels: Record<SocialMediaPost['status'], string> = {
      draft: 'Draft',
      scheduled: 'Scheduled',
      posting: 'Posting...',
      posted: 'Posted',
      failed: 'Failed',
      cancelled: 'Cancelled'
    };
    return labels[status] || status;
  }
};