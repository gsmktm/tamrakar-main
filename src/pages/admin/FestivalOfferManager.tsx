import { usePermissions } from "@/hooks/usePermissions";
import {
  festivalDestination,
  fromNepalInput,
  toNepalInput,
} from "@/lib/festivalOffers";
import { useState } from "react";
import {
  Plus,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
  Calendar,
  Clock,
  Flame,
  Tag,
  Rocket,
  Timer,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead as TableHeaderCell,
  TableRow,
  TableHeader,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useFestivalOfferAdmin } from "@/hooks/useFestivalOffers";
import type { FestivalOfferRow } from "@/types/app";
import { handleSupabaseError } from "@/lib/supabaseErrorHandler";

const PLACEMENT_OPTIONS = [
  { value: "homepage_hero", label: "Homepage Hero" },
  { value: "homepage_mid", label: "Homepage Mid" },
  { value: "marketplace_top", label: "Marketplace Top" },
  { value: "marketplace_mid", label: "Marketplace Deals" },
  { value: "category_top", label: "Product Catalog" },
  { value: "product_detail", label: "Product Details" },
  { value: "store_page", label: "Store Pages" },
  { value: "mobile_banner", label: "Sticky Mobile Banner" },
];

const FESTIVAL_TYPE_OPTIONS = [
  { value: "dashain", label: "Dashain" },
  { value: "tihar", label: "Tihar" },
  { value: "holi", label: "Holi" },
  { value: "new_year", label: "New Year" },
  { value: "christmas", label: "Christmas" },
  { value: "back_to_school", label: "Back to School" },
  { value: "festive_season", label: "Festive Season" },
  { value: "custom", label: "Custom" },
];

export default function FestivalOfferManager() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission("content_pages", "create");
  const canEdit = hasPermission("content_pages", "edit");
  const canDelete = hasPermission("content_pages", "delete") && canEdit;
  const {
    offers,
    isLoading,
    error,
    create,
    update,
    del,
    toggleActive,
    isCreating,
    isUpdating,
    isDeleting,
    isToggling,
  } = useFestivalOfferAdmin();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FestivalOfferRow | null>(null);

  const handleSave = async (offer: FestivalOfferRow | null) => {
    if (!offer || !(offer.id ? canEdit : canCreate)) return;
    try {
      if (!offer.title.trim()) throw new Error("Enter an offer title.");
      if (!festivalDestination(offer.image_url))
        throw new Error("Use a local or HTTPS banner image URL.");
      if (!festivalDestination(offer.link_url))
        throw new Error("Enter a local page or HTTPS destination.");
      if (
        offer.starts_at &&
        offer.ends_at &&
        Date.parse(offer.ends_at) <= Date.parse(offer.starts_at)
      )
        throw new Error("End time must be after start time.");
      if (offer.show_countdown && !offer.ends_at)
        throw new Error("A countdown requires an end time.");
      if (
        offer.is_active &&
        offer.ends_at &&
        Date.parse(offer.ends_at) <= Date.now()
      )
        throw new Error("An active offer needs a future end time.");
      const {
        id,
        created_at,
        updated_at,
        current_clicks,
        current_impressions,
        created_by,
        updated_by,
        ...payload
      } = offer;
      const values = {
        ...payload,
        title: offer.title.trim(),
        token_reward: 0,
        target_audience: "all",
        timezone: "Asia/Kathmandu",
      };
      if (offer.id) {
        await update({ id: offer.id, ...values });
        toast.success("Festival offer updated");
      } else {
        await create(values);
        toast.success("Festival offer created");
      }
      setIsDialogOpen(false);
      setEditing(null);
    } catch (err) {
      handleSupabaseError(
        err,
        "FestivalOfferManager: Failed to save offer",
        false,
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to save festival offer",
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!canDelete || !confirm(`Delete festival offer?`)) return;
    try {
      await del(id);
      toast.success("Festival offer deleted");
    } catch (err) {
      handleSupabaseError(
        err,
        "FestivalOfferManager: Failed to delete offer",
        false,
      );
      toast.error("Failed to delete festival offer");
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    if (!canEdit) return;
    try {
      await toggleActive({ id, is_active: isActive });
      toast.success(isActive ? "Offer activated" : "Offer deactivated");
    } catch (err) {
      handleSupabaseError(
        err,
        "FestivalOfferManager: Failed to toggle offer",
        false,
      );
      toast.error("Failed to update offer status");
    }
  };

  const handleEdit = (offer: FestivalOfferRow) => {
    setEditing(offer);
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditing({
      id: "",
      title: "",
      subtitle: "",
      description: "",
      image_url: "",
      link_url: "",
      button_text: "Shop Now",
      festival_type: "custom",
      festival_name: "",
      theme_color: "#ff681d",
      secondary_color: "#f1f5f9",
      accent_color: "#3b82f6",
      gradient_from: "#071629",
      gradient_to: "#17324f",
      background_pattern: null,
      animation_type: "shimmer",
      placement: "homepage_hero",
      target_audience: "all",
      target_store_ids: null,
      is_active: false,
      starts_at: null,
      ends_at: null,
      timezone: "Asia/Kathmandu",
      auto_activate: false,
      auto_deactivate: false,
      sort_order: 0,
      priority: 0,
      max_impressions: null,
      current_impressions: 0,
      max_clicks: null,
      current_clicks: 0,
      badge_text: "",
      badge_color: "",
      badge_bg_color: "",
      show_countdown: false,
      countdown_format: "full",
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      track_impressions: true,
      track_clicks: true,
      token_reward: null,
      token_type: null,
      min_purchase_for_token: null,
      created_by: null,
      updated_by: null,
      created_at: null,
      updated_at: null,
      deleted_at: null,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Festival Offer Manager
          </h1>
          <p className="text-muted-foreground">
            Manage festival promotions, scheduled banners across marketplace
            placements.
          </p>
        </div>
        <Button
          onClick={handleAddNew}
          className="hero-gradient gap-2"
          disabled={isCreating || !canCreate}
        >
          <Plus className="h-4 w-4" /> Create New Offer
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          {error.message}
        </div>
      )}

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-primary" />
              Festival Offers & Placements
            </CardTitle>
            <CardDescription>
              Configure active offers by placement, schedule, badge, countdown,
              and destinations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Preview</TableHeaderCell>
                  <TableHeaderCell>Title & Placement</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Schedule</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offers.map((offer: FestivalOfferRow) => (
                  <TableRow key={offer.id} className="group">
                    <TableCell>
                      <div className="h-12 w-24 rounded-lg bg-muted overflow-hidden border border-border/50">
                        {offer.image_url ? (
                          <img
                            src={offer.image_url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
                            No Image
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold">{offer.title}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge
                            variant="outline"
                            className="text-[10px] uppercase font-bold tracking-wider"
                          >
                            {offer.placement}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="text-[10px] uppercase font-bold tracking-wider"
                          >
                            {offer.festival_type}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            Order: {offer.sort_order ?? 0} · Priority:{" "}
                            {offer.priority ?? 0}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`Activate ${offer.title}`}
                          checked={offer.is_active}
                          onCheckedChange={(checked) =>
                            handleToggle(offer.id, checked)
                          }
                          disabled={isToggling || !canEdit}
                        />
                        {offer.is_active ? (
                          <Badge className="bg-green-500/10 text-green-600 border-none flex items-center gap-1">
                            <Eye className="h-3 w-3" />{" "}
                            {offer.ends_at &&
                            Date.parse(offer.ends_at) <= Date.now()
                              ? "Expired"
                              : offer.starts_at &&
                                  Date.parse(offer.starts_at) > Date.now()
                                ? "Scheduled"
                                : "Active"}
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="flex items-center gap-1"
                          >
                            <EyeOff className="h-3 w-3" /> Hidden
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-xs">
                        {offer.starts_at && (
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Starts:{" "}
                            {format(new Date(offer.starts_at), "MMM d, yyyy")}
                          </div>
                        )}
                        {offer.ends_at && (
                          <div className="flex items-center gap-1 text-orange-500 font-medium">
                            <Timer className="h-3 w-3" />
                            Ends:{" "}
                            {format(new Date(offer.ends_at), "MMM d, yyyy")}
                          </div>
                        )}
                        {!offer.starts_at && !offer.ends_at && (
                          <span className="text-xs text-muted-foreground italic">
                            No schedule
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={isUpdating || isDeleting || !canEdit}
                          aria-label={`Edit ${offer.title}`}
                          onClick={() => handleEdit(offer)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          disabled={isDeleting || isUpdating || !canDelete}
                          aria-label={`Delete ${offer.title}`}
                          onClick={() => handleDelete(offer.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {offers.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-32 text-center text-muted-foreground italic"
                    >
                      No festival offers found. Create your first offer to boost
                      sales!
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Edit Festival Offer" : "New Festival Offer"}
            </DialogTitle>
            <DialogDescription>
              Configure the offer content, placement, and schedule. All times
              use Nepal time (UTC+05:45).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-offer-title">Offer Title</Label>
                <Input
                  id="festival-offer-title"
                  value={editing?.title ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                    } as FestivalOfferRow)
                  }
                  placeholder="e.g., Dashain Mega Sale"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-placement-zone">Placement Zone</Label>
                <Select
                  value={editing?.placement ?? "homepage_hero"}
                  onValueChange={(val) =>
                    setEditing({
                      ...editing,
                      placement: val,
                    } as FestivalOfferRow)
                  }
                >
                  <SelectTrigger id="festival-placement-zone">
                    <SelectValue placeholder="Select placement" />
                  </SelectTrigger>
                  <SelectContent>
                    {PLACEMENT_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-festival-type">Festival Type</Label>
                <Select
                  value={editing?.festival_type ?? "custom"}
                  onValueChange={(val) =>
                    setEditing({
                      ...editing,
                      festival_type: val,
                    } as FestivalOfferRow)
                  }
                >
                  <SelectTrigger id="festival-festival-type">
                    <SelectValue placeholder="Select festival" />
                  </SelectTrigger>
                  <SelectContent>
                    {FESTIVAL_TYPE_OPTIONS.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-festival-name">Festival Name</Label>
                <Input
                  id="festival-festival-name"
                  value={editing?.festival_name ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      festival_name: e.target.value,
                    } as FestivalOfferRow)
                  }
                  placeholder="e.g., Dashain 2083"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="festival-subtitle-description">
                Subtitle / Description
              </Label>
              <Input
                id="festival-subtitle-description"
                value={editing?.subtitle ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    subtitle: e.target.value,
                  } as FestivalOfferRow)
                }
                placeholder="Brief description shown under the title"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-image-url">Image URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="festival-image-url"
                    value={editing?.image_url ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        image_url: e.target.value,
                      } as FestivalOfferRow)
                    }
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-link-destination">
                  Link Destination
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="festival-link-destination"
                    value={editing?.link_url ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        link_url: e.target.value,
                      } as FestivalOfferRow)
                    }
                    placeholder="/product/..."
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-button-text">Button Text</Label>
                <Input
                  id="festival-button-text"
                  value={editing?.button_text ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      button_text: e.target.value,
                    } as FestivalOfferRow)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-sort-order">Sort Order</Label>
                <Input
                  id="festival-sort-order"
                  type="number"
                  value={editing?.sort_order ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sort_order: parseInt(e.target.value) || 0,
                    } as FestivalOfferRow)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-priority">Priority</Label>
                <Input
                  id="festival-priority"
                  type="number"
                  value={editing?.priority ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      priority: parseInt(e.target.value) || 0,
                    } as FestivalOfferRow)
                  }
                />
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Banners use the Tamrakar navy and orange design. Add your artwork,
              message and destination above.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-badge-text">Badge Text</Label>
                <Input
                  id="festival-badge-text"
                  value={editing?.badge_text ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      badge_text: e.target.value,
                    } as FestivalOfferRow)
                  }
                  placeholder="e.g., Limited Time"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-show-countdown">Show Countdown</Label>
                <div className="flex items-center h-10 gap-2">
                  <Switch
                    id="festival-show-countdown"
                    checked={editing?.show_countdown ?? false}
                    onCheckedChange={(val) =>
                      setEditing({
                        ...editing,
                        show_countdown: val,
                      } as FestivalOfferRow)
                    }
                  />
                  <span className="text-sm font-medium">
                    {editing?.show_countdown ? "On" : "Off"}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-track-impressions">
                  Track Impressions
                </Label>
                <div className="flex items-center h-10 gap-2">
                  <Switch
                    id="festival-track-impressions"
                    checked={editing?.track_impressions ?? true}
                    onCheckedChange={(val) =>
                      setEditing({
                        ...editing,
                        track_impressions: val,
                      } as FestivalOfferRow)
                    }
                  />
                  <span className="text-sm font-medium">
                    {editing?.track_impressions ? "On" : "Off"}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-track-clicks">Track Clicks</Label>
                <div className="flex items-center h-10 gap-2">
                  <Switch
                    id="festival-track-clicks"
                    checked={editing?.track_clicks ?? true}
                    onCheckedChange={(val) =>
                      setEditing({
                        ...editing,
                        track_clicks: val,
                      } as FestivalOfferRow)
                    }
                  />
                  <span className="text-sm font-medium">
                    {editing?.track_clicks ? "On" : "Off"}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="festival-starts-at">Starts At</Label>
                <Input
                  id="festival-starts-at"
                  type="datetime-local"
                  value={toNepalInput(editing?.starts_at ?? null)}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      starts_at: fromNepalInput(e.target.value),
                    } as FestivalOfferRow)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="festival-ends-at">Ends At</Label>
                <Input
                  id="festival-ends-at"
                  type="datetime-local"
                  value={toNepalInput(editing?.ends_at ?? null)}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      ends_at: fromNepalInput(e.target.value),
                    } as FestivalOfferRow)
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="festival-live-status">Live Status</Label>
              <div className="flex items-center h-10 gap-2">
                <Switch
                  id="festival-live-status"
                  checked={editing?.is_active ?? false}
                  onCheckedChange={(val) =>
                    setEditing({
                      ...editing,
                      is_active: val,
                    } as FestivalOfferRow)
                  }
                />
                <span className="text-sm font-medium">
                  {editing?.is_active ? "Active" : "Hidden"}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              className="hero-gradient"
              disabled={isCreating || isUpdating}
              onClick={() => handleSave(editing)}
            >
              {(isCreating || isUpdating) && (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              )}
              {editing?.id ? "Update Offer" : "Create Offer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
