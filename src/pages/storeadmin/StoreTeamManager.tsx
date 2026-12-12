import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  STORE_ADMIN_PERMISSION_MODULES,
  type StoreAdminPermissionModule,
} from "@/lib/permissions";
import {
  getStoreTeam,
  removeStoreTeamMember,
  setStoreTeamMember,
  type StoreTeamMember,
} from "@/services/storeTeamService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const labels: Record<StoreAdminPermissionModule, string> = {
  products: "Products and accessories",
  orders: "Orders and repairs",
  leads: "Inquiries and exchanges",
  settings: "Store settings and subscriptions",
  branding: "Store appearance",
  staff: "Team page",
  payouts: "Payouts",
};

type MemberChange = {
  storeId: string;
  email: string;
  permissions: StoreAdminPermissionModule[];
};
export default function StoreTeamManager() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedStore, setSelectedStore] = useState("");
  const [editing, setEditing] = useState<StoreTeamMember | "new" | null>(null);
  const [removing, setRemoving] = useState<StoreTeamMember | null>(null);
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState<StoreAdminPermissionModule[]>(
    [],
  );
  const storesQuery = useQuery({
    queryKey: ["owned-stores-for-team", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id,name")
        .or(`owner_id.eq.${user!.id},owner_user_id.eq.${user!.id}`)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const stores = storesQuery.data ?? [];
  const storeId = stores.some((store) => store.id === selectedStore)
    ? selectedStore
    : stores[0]?.id;
  const teamQuery = useQuery({
    queryKey: ["store-team", storeId],
    enabled: !!storeId,
    queryFn: () => getStoreTeam(storeId!),
  });
  const team = teamQuery.data?.members ?? [];
  const limit = teamQuery.data?.staff_limit ?? 0;
  const activeCount = team.filter(
    (member) => member.status === "active" && !member.is_owner,
  ).length;
  const atCapacity = limit >= 0 && activeCount >= limit;
  const invalidate = async (id: string) => {
    await queryClient.invalidateQueries({ queryKey: ["store-team", id] });
    await queryClient.invalidateQueries({
      queryKey: ["store-admin-permissions"],
    });
  };
  const save = useMutation({
    mutationFn: (change: MemberChange) =>
      setStoreTeamMember(change.storeId, change.email, change.permissions),
    onSuccess: async (_, change) => {
      await invalidate(change.storeId);
      setEditing(null);
      toast.success("Store access updated");
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (change: { storeId: string; userId: string }) =>
      removeStoreTeamMember(change.storeId, change.userId),
    onSuccess: async (_, change) => {
      await invalidate(change.storeId);
      setRemoving(null);
      toast.success("Store access removed");
    },
    onError: (error: Error) => toast.error(error.message),
  });
  function openEditor(member: StoreTeamMember | "new") {
    save.reset();
    setEditing(member);
    setEmail(member === "new" ? "" : member.email);
    setPermissions(member === "new" ? [] : member.permissions);
  }
  if (storesQuery.isPending)
    return (
      <p role="status" className="p-6">
        Loading your stores…
      </p>
    );
  if (storesQuery.isError)
    return (
      <div role="alert" className="space-y-4 p-6">
        <h1 className="text-2xl font-bold">Store team</h1>
        <p>We couldn’t load your stores.</p>
        <Button onClick={() => storesQuery.refetch()}>Retry</Button>
      </div>
    );
  if (!storeId)
    return (
      <div className="space-y-3 p-6">
        <h1 className="text-2xl font-bold">Store team</h1>
        <p>
          Only store owners can manage team access here. Contact your owner for
          membership changes.
        </p>
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Store team</h1>
          <p className="mt-2 text-muted-foreground">
            Choose who can manage each part of your store.
          </p>
        </div>
        <Button
          disabled={atCapacity || !teamQuery.data || teamQuery.isError}
          onClick={() => openEditor("new")}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add team member
        </Button>
      </div>
      {stores.length > 1 && (
        <div className="max-w-sm space-y-2">
          <Label htmlFor="team-store">Store</Label>
          <select
            id="team-store"
            className="h-11 w-full rounded-md border bg-background px-3"
            value={storeId}
            onChange={(event) => setSelectedStore(event.target.value)}
            disabled={save.isPending || remove.isPending}
          >
            {stores.map((store) => (
              <option value={store.id} key={store.id}>
                {store.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {teamQuery.isPending ? (
        <p role="status">Loading store access…</p>
      ) : teamQuery.isError ? (
        <div role="alert" className="space-y-3">
          <p>
            We couldn’t load the team and current plan. No changes were made.
          </p>
          <Button onClick={() => teamQuery.refetch()}>Retry</Button>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {teamQuery.data.plan_name} plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                {activeCount} / {limit < 0 ? "Unlimited" : limit} active team
                members
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                The owner does not use a team seat. Each member can use the
                modules you select for this store.
              </p>
              {atCapacity && (
                <p className="mt-3 text-sm">
                  Your team limit is reached. Remove a member or change your
                  subscription to add someone.
                </p>
              )}
            </CardContent>
          </Card>
          <div className="space-y-3">
            {team.length ? (
              team.map((member) => (
                <Card key={member.user_id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                    <div className="min-w-0">
                      <p className="break-all font-semibold">{member.email}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {member.is_owner
                          ? "Owner"
                          : member.status === "active"
                            ? "Active team member"
                            : "Inactive member"}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {member.is_owner ? (
                          <Badge>Full store access</Badge>
                        ) : (
                          member.permissions.map((permission) => (
                            <Badge variant="secondary" key={permission}>
                              {labels[permission]}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                    {!member.is_owner && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => openEditor(member)}
                        >
                          Edit access
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            remove.reset();
                            setRemoving(member);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <h2 className="font-semibold">Your store team starts here</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Add a colleague with a verified account and select their
                    access.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? "Add team member" : "Edit store access"}
            </DialogTitle>
            <DialogDescription>
              Use an existing verified account. Only the store owner can add or
              remove team access here.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate({ storeId, email, permissions });
            }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="team-email">Account email</Label>
              <Input
                id="team-email"
                type="email"
                required
                value={email}
                disabled={editing !== "new" || save.isPending}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <fieldset className="space-y-3" disabled={save.isPending}>
              <legend className="mb-3 text-sm font-semibold">
                Allowed modules
              </legend>
              {STORE_ADMIN_PERMISSION_MODULES.map((permission) => (
                <div key={permission} className="flex items-center gap-3">
                  <Checkbox
                    id={`team-${permission}`}
                    checked={permissions.includes(permission)}
                    onCheckedChange={(checked) =>
                      setPermissions((previous) =>
                        checked === true
                          ? [...previous, permission]
                          : previous.filter((value) => value !== permission),
                      )
                    }
                  />
                  <Label
                    className="cursor-pointer"
                    htmlFor={`team-${permission}`}
                  >
                    {labels[permission]}
                  </Label>
                </div>
              ))}
            </fieldset>
            {save.isError && (
              <p role="alert" className="text-sm text-destructive">
                {save.error.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  save.isPending || !email.trim() || !permissions.length
                }
              >
                {save.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save access
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove store access?</DialogTitle>
            <DialogDescription>
              {removing?.email} will lose access to this store. Their customer
              account and other store memberships remain available.
            </DialogDescription>
          </DialogHeader>
          {remove.isError && (
            <p role="alert" className="text-sm text-destructive">
              {remove.error.message}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={remove.isPending}
              onClick={() => setRemoving(null)}
            >
              Keep member
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                removing && remove.mutate({ storeId, userId: removing.user_id })
              }
            >
              {remove.isPending ? "Removing…" : "Remove access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
