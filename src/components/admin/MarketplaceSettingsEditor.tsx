import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { marketplaceSettingsQueryKey, useMarketplaceSettings } from "@/hooks/useMarketplaceSettings";
import { DEFAULT_MARKETPLACE_SETTINGS, isMarketplaceBannerImage, MARKETPLACE_SETTINGS_KEY, normalizeMarketplaceSettings, type MarketplaceSettings } from "@/lib/marketplaceSettings";

export function MarketplaceSettingsEditor() {
  const query = useMarketplaceSettings();
  const client = useQueryClient();
  const [draft, setDraft] = useState<MarketplaceSettings | null>(null);
  const settings = draft ?? query.data ?? DEFAULT_MARKETPLACE_SETTINGS;
  const change = <K extends keyof MarketplaceSettings>(key: K, value: MarketplaceSettings[K]) => setDraft({ ...settings, [key]: value });
  const save = useMutation({
    mutationFn: async () => {
      if (!settings.bannerTitle.trim()) throw new Error("Enter a banner slogan.");
      if (!isMarketplaceBannerImage(settings.bannerImageUrl)) throw new Error("Use a local image path or HTTPS image URL.");
      if (!Number.isFinite(settings.rotationSeconds) || settings.rotationSeconds < 10 || settings.rotationSeconds > 120) throw new Error("Rotation must be between 10 and 120 seconds.");
      const value = normalizeMarketplaceSettings(settings);
      const { data, error } = await supabase.from("app_settings").upsert({ key: MARKETPLACE_SETTINGS_KEY, value, updated_at: new Date().toISOString() }, { onConflict: "key" }).select("value").single();
      if (error) throw error;
      return normalizeMarketplaceSettings(data.value);
    },
    onSuccess: (value) => {
      client.setQueryData(marketplaceSettingsQueryKey, value);
      setDraft(null);
      void client.invalidateQueries({ queryKey: marketplaceSettingsQueryKey });
      toast.success("Marketplace settings saved");
    },
    onError: (error: Error) => toast.error(error.message),
  });
  if (query.isLoading) return <p role="status">Loading marketplace settings…</p>;
  if (query.isError) return <div role="alert" className="space-y-3 rounded-xl border p-5"><p>Marketplace settings could not load.</p><Button onClick={() => query.retry()}>Retry settings</Button></div>;

  return <form className="space-y-6" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
    <Card>
      <CardHeader><CardTitle>Marketplace banner</CardTitle><CardDescription>Edit the slogan and top banner shown on the marketplace.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4"><Label htmlFor="market-banner-enabled">Show promotional banner</Label><Switch id="market-banner-enabled" checked={settings.bannerEnabled} onCheckedChange={value => change("bannerEnabled", value)} /></div>
        <div className="grid gap-2"><Label htmlFor="market-eyebrow">Banner label</Label><Input id="market-eyebrow" maxLength={80} value={settings.bannerEyebrow} onChange={event => change("bannerEyebrow", event.target.value)} /></div>
        <div className="grid gap-2"><Label htmlFor="market-slogan">Slogan</Label><Input id="market-slogan" required maxLength={140} value={settings.bannerTitle} onChange={event => change("bannerTitle", event.target.value)} /></div>
        <div className="grid gap-2"><Label htmlFor="market-description">Description</Label><Textarea id="market-description" maxLength={400} value={settings.bannerDescription} onChange={event => change("bannerDescription", event.target.value)} /></div>
        <div className="grid gap-2"><Label htmlFor="market-image">Banner image URL</Label><Input id="market-image" value={settings.bannerImageUrl} onChange={event => change("bannerImageUrl", event.target.value)} placeholder="/marketplace/shop-mobile.webp" /><p className="text-sm text-muted-foreground">Use a local path or HTTPS image URL. Leave blank for a plain banner.</p></div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Store discovery</CardTitle><CardDescription>Up to four eligible stores appear in each tier. Larger pools rotate randomly; expired or inactive subscriptions are excluded.</CardDescription></CardHeader>
      <CardContent className="space-y-5">
        {([["diamondEnabled", "Diamond stores"], ["goldEnabled", "Gold stores"], ["usedPhonesEnabled", "Used phones by store"]] as const).map(([key, label]) => <div key={key} className="flex items-center justify-between gap-4"><Label htmlFor={`market-${key}`}>{label}</Label><Switch id={`market-${key}`} checked={settings[key]} onCheckedChange={value => change(key, value)} /></div>)}
        <div className="grid max-w-sm gap-2"><Label htmlFor="market-rotation">Rotation interval (seconds)</Label><Input id="market-rotation" type="number" required min={10} max={120} value={settings.rotationSeconds} onChange={event => change("rotationSeconds", event.target.valueAsNumber)} /><p className="text-sm text-muted-foreground">Rotation pauses while browsing cards. Visitors can pause it or show another selection.</p></div>
        <p className="text-sm text-muted-foreground">Free stores appear in the directory. Silver, Gold and Diamond stores can show eligible used-phone stock. Gold and Diamond receive their own promoted row. Package limits, publication and stock status still apply.</p>
      </CardContent>
    </Card>
    <div className="flex flex-wrap gap-3"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save marketplace settings"}</Button><Button type="button" variant="outline" asChild><Link to="/marketplace">View marketplace</Link></Button></div>
  </form>;
}
