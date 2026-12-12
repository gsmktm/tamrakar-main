import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStoreMembership } from "@/hooks/useStoreMembership";
import { useAuth } from "@/hooks/useAuth";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type StoreSettingsUpdate = Pick<
  TablesUpdate<"stores">,
  "name" | "phone" | "email" | "location" | "opening_hours_text" | "description"
>;
export default function StoreSettings() {
  const { user } = useAuth();
  const membership = useStoreMembership(user?.id);
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const storesQuery = useQuery({
    queryKey: ["store-settings", user?.id, membership.storeIds],
    enabled: !!user && !membership.isLoading && !membership.error,
    queryFn: async () => {
      if (!membership.storeIds.length) return [];
      const { data, error } = await supabase
        .from("stores")
        .select("id,name,phone,email,location,opening_hours_text,description")
        .in("id", membership.storeIds)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const stores = storesQuery.data ?? [];
  const store = stores.find((row) => row.id === selectedId) ?? stores[0];
  const save = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: StoreSettingsUpdate;
    }) => {
      const { data, error } = await supabase
        .from("stores")
        .update(updates)
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
      if (!data)
        throw new Error(
          "This store could not be updated. Refresh your access and try again.",
        );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-stores"] });
      toast.success("Store settings saved");
    },
    onError: (error: Error) => toast.error(error.message),
  });
  if (membership.isLoading || (storesQuery.isPending && !membership.error))
    return <p role="status">Loading store settings…</p>;
  if (membership.error || storesQuery.isError)
    return (
      <div role="alert" className="space-y-3">
        <h1 className="text-2xl font-bold">Store settings</h1>
        <p>Your store settings could not be loaded.</p>
        <Button
          onClick={() => {
            queryClient.invalidateQueries({ queryKey: ["store-membership"] });
            storesQuery.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  if (!store)
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Store settings</h1>
        <p>No store is assigned to your account.</p>
      </div>
    );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Store settings</h1>
        <p className="mt-2 text-muted-foreground">
          Keep your contact details, location and opening hours up to date.
        </p>
      </div>
      {stores.length > 1 && (
        <div className="max-w-sm space-y-2">
          <Label htmlFor="settings-store">Store</Label>
          <select
            id="settings-store"
            className="h-11 w-full rounded-md border bg-background px-3"
            value={store.id}
            disabled={save.isPending}
            onChange={(e) => {
              save.reset();
              setSelectedId(e.target.value);
            }}
          >
            {stores.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Basic information</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            key={store.id}
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const field = (key: string) => String(form.get(key) ?? "").trim();
              const name = field("name");
              if (!name) {
                toast.error("Enter a store name");
                return;
              }
              save.mutate({
                id: store.id,
                updates: {
                  name,
                  phone: field("phone") || null,
                  email: field("email") || null,
                  location: field("location") || null,
                  opening_hours_text: field("hours") || null,
                  description: field("description") || null,
                },
              });
            }}
          >
            <fieldset disabled={save.isPending} className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="settings-name">Store name</Label>
                  <Input
                    id="settings-name"
                    name="name"
                    required
                    maxLength={160}
                    defaultValue={store.name}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-phone">Phone</Label>
                  <Input
                    id="settings-phone"
                    name="phone"
                    type="tel"
                    maxLength={30}
                    defaultValue={store.phone ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-email">Email</Label>
                  <Input
                    id="settings-email"
                    name="email"
                    type="email"
                    maxLength={320}
                    defaultValue={store.email ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-location">Location</Label>
                  <Input
                    id="settings-location"
                    name="location"
                    maxLength={300}
                    defaultValue={store.location ?? ""}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-hours">Opening hours</Label>
                <Textarea
                  id="settings-hours"
                  name="hours"
                  maxLength={1000}
                  defaultValue={store.opening_hours_text ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-description">About your store</Label>
                <Textarea
                  id="settings-description"
                  name="description"
                  maxLength={3000}
                  defaultValue={store.description ?? ""}
                />
              </div>
            </fieldset>
            {save.isError && (
              <p role="alert" className="text-sm text-destructive">
                {save.error.message}
              </p>
            )}
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
