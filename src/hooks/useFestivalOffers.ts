import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type {
  FestivalOfferRow,
  FestivalOfferInsert,
  FestivalOfferUpdate,
} from "@/types/app";

export type FestivalOffer = FestivalOfferRow;
export type { FestivalOfferInsert, FestivalOfferUpdate };

export interface UseFestivalOffersOptions {
  placement?: string;
  limit?: number;
  festivalType?: string;
}

export const useFestivalOffers = (options: UseFestivalOffersOptions = {}) => {
  const { placement = "homepage_hero", limit = 10, festivalType } = options;

  return useQuery({
    queryKey: ["festival-offers", placement, limit, festivalType],
    queryFn: async () => {
      let query = supabase
        .from("festival_offers")
        .select("*")
        .eq("is_active", true)
        .eq("placement", placement)
        .eq("target_audience", "all")
        .is("deleted_at", null)
        .or(`starts_at.is.null,starts_at.lte.${new Date().toISOString()}`)
        .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
        .order("priority", { ascending: false })
        .order("sort_order", { ascending: true })
        .limit(limit);

      if (festivalType) {
        query = query.eq("festival_type", festivalType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).filter(
        (offer) =>
          (offer.max_impressions == null ||
            (offer.current_impressions ?? 0) < offer.max_impressions) &&
          (offer.max_clicks == null ||
            (offer.current_clicks ?? 0) < offer.max_clicks),
      );
    },
    retry: 1,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
};

export const useFestivalOffer = (id: string) => {
  return useQuery({
    queryKey: ["festival-offer", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("festival_offers")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as FestivalOffer;
    },
    enabled: !!id,
  });
};
export const useTrackFestivalImpression = () => {
  return useMutation({
    mutationFn: async ({
      offerId,
      userId,
      sessionId,
      pageUrl,
      placement,
    }: {
      offerId: string;
      userId?: string;
      sessionId?: string;
      pageUrl?: string;
      placement?: string;
    }) => {
      const { error } = await (supabase as any).rpc(
        "track_festival_offer_impression",
        {
          p_offer_id: offerId,
          p_user_id: userId,
          p_session_id: sessionId,
          p_page_url: pageUrl,
          p_placement: placement,
        },
      );
      if (error) throw error;
    },
  });
};

export const useTrackFestivalClick = () => {
  return useMutation({
    mutationFn: async ({
      offerId,
      userId,
      sessionId,
      pageUrl,
      placement,
      linkUrl,
    }: {
      offerId: string;
      userId?: string;
      sessionId?: string;
      pageUrl?: string;
      placement?: string;
      linkUrl?: string;
    }) => {
      const { data, error } = await (supabase as any).rpc(
        "track_festival_offer_click",
        {
          p_offer_id: offerId,
          p_user_id: userId,
          p_session_id: sessionId,
          p_page_url: pageUrl,
          p_placement: placement,
          p_link_url: linkUrl,
        },
      );
      if (error) throw error;
      return data as {
        success: boolean;
        token_awarded: boolean;
        token_amount: number;
        token_type: string;
      };
    },
  });
};

export const useFestivalOfferAdmin = () => {
  const queryClient = useQueryClient();

  const {
    data: offers,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["festival-offers-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("festival_offers")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (offer: FestivalOfferInsert) => {
      const { data, error } = await (supabase as any)
        .from("festival_offers")
        .insert(offer)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["festival-offers-admin"] });
      queryClient.invalidateQueries({ queryKey: ["festival-offers"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      ...offer
    }: FestivalOfferUpdate & { id: string }) => {
      const { data, error } = await (supabase as any)
        .from("festival_offers")
        .update(offer)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["festival-offers-admin"] });
      queryClient.invalidateQueries({ queryKey: ["festival-offers"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("festival_offers")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["festival-offers-admin"] });
      queryClient.invalidateQueries({ queryKey: ["festival-offers"] });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({
      id,
      is_active,
    }: {
      id: string;
      is_active: boolean;
    }) => {
      const { data, error } = await (supabase as any)
        .from("festival_offers")
        .update({ is_active })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["festival-offers-admin"] });
      queryClient.invalidateQueries({ queryKey: ["festival-offers"] });
    },
  });

  return {
    offers: offers ?? [],
    isLoading,
    error,
    create: createMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    del: deleteMutation.mutateAsync,
    toggleActive: toggleActiveMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isToggling: toggleActiveMutation.isPending,
  };
};
