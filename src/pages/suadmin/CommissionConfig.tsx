import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Search, RefreshCw, DollarSign, TrendingUp, Wallet, ReceiptText } from "lucide-react";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatNPR } from "@/lib/utils";

interface Commission {
  id: string;
  order_id: string;
  store_id: string;
  gross_amount: number;
  commission_percent: number;
  commission_amount: number;
  store_earning: number;
  status: string;
  created_at: string;
  store?: { name: string } | null;
}

const pageSize = 50;

export default function CommissionConfig() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data: stores } = useQuery({
    queryKey: ["commission-stores"],
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("id, name").order("name");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: statusOptions } = useQuery({
    queryKey: ["commission-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_commissions").select("status").limit(1000);
      if (error) throw error;
      return [...new Set((data ?? []).map((row) => row.status))].sort();
    },
    staleTime: 60 * 1000,
  });

  const { data: stats } = useQuery({
    queryKey: ["commission-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_commissions")
        .select("gross_amount, commission_amount, store_earning")
        .limit(1000);
      if (error) throw error;
      const rows = data ?? [];
      return {
        gross: rows.reduce((sum, row) => sum + (row.gross_amount ?? 0), 0),
        commission: rows.reduce((sum, row) => sum + (row.commission_amount ?? 0), 0),
        earnings: rows.reduce((sum, row) => sum + (row.store_earning ?? 0), 0),
        count: rows.length,
      };
    },
    staleTime: 60 * 1000,
  });

  const { data: commissions, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["store-commissions-admin", search, statusFilter, storeFilter, page],
    queryFn: async () => {
      let storeIds: string[] | null = null;
      if (search) {
        const { data: matchedStores } = await supabase
          .from("stores")
          .select("id")
          .ilike("name", `%${search}%`);
        storeIds = (matchedStores ?? []).map((store) => store.id);
      }

      let query = supabase
        .from("store_commissions")
        .select("*, store:stores(name)", { count: "exact" })
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }
      if (storeFilter !== "all") {
        query = query.eq("store_id", storeFilter);
      }
      if (search) {
        query = storeIds && storeIds.length > 0
          ? query.or(`order_id.ilike.%${search}%,store_id.in.(${storeIds.join(",")})`)
          : query.ilike("order_id", `%${search}%`);
      }

      const from = (page - 1) * pageSize;
      const { data, error, count } = await query.range(from, from + pageSize - 1);
      if (error) throw error;
      return { items: (data ?? []) as Commission[], total: count ?? 0 };
    },
    staleTime: 30000,
  });

  const totalPages = Math.max(1, Math.ceil((commissions?.total ?? 0) / pageSize));

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["store-commissions-admin"] });
    queryClient.invalidateQueries({ queryKey: ["commission-stats"] });
    queryClient.invalidateQueries({ queryKey: ["commission-statuses"] });
    refetch();
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "outline" => {
    if (status === "calculated") return "default";
    if (status === "paid") return "secondary";
    return "outline";
  };

  const statCards = [
    { label: "Commission (latest 1,000)", value: stats?.commission ?? 0, icon: DollarSign },
    { label: "Store earnings (latest 1,000)", value: stats?.earnings ?? 0, icon: Wallet },
    { label: "Gross order volume (latest 1,000)", value: stats?.gross ?? 0, icon: TrendingUp },
    { label: "Commission records", value: stats?.count ?? 0, icon: ReceiptText, raw: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Commissions</h2>
          <p className="text-sm text-muted-foreground">
            Platform commission recorded per order. Payouts are managed from Payouts.
          </p>
        </div>
        <Button variant="outline" onClick={handleRefresh} disabled={isFetching}>
          {isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.label}</CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {card.raw ? card.value.toLocaleString("en-NP") : formatNPR(card.value)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Commission records</CardTitle>
          <CardDescription>
            {(commissions?.total ?? 0).toLocaleString("en-NP")} records across all stores.
          </CardDescription>
          <div className="flex flex-col gap-3 pt-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by order ID or store name"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="md:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {(statusOptions ?? []).map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={storeFilter}
              onValueChange={(value) => {
                setStoreFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="md:w-56">
                <SelectValue placeholder="Store" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stores</SelectItem>
                {(stores ?? []).map((store) => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (commissions?.items.length ?? 0) === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              No commission records match the current filters.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Store</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Store earning</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(commissions?.items ?? []).map((commission) => (
                    <TableRow key={commission.id}>
                      <TableCell className="font-medium">{commission.store?.name ?? "—"}</TableCell>
                      <TableCell className="font-mono text-sm">{commission.order_id.slice(0, 8)}…</TableCell>
                      <TableCell className="text-right">{formatNPR(commission.gross_amount)}</TableCell>
                      <TableCell className="text-right">{commission.commission_percent}%</TableCell>
                      <TableCell className="text-right font-medium">{formatNPR(commission.commission_amount)}</TableCell>
                      <TableCell className="text-right">{formatNPR(commission.store_earning)}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(commission.status)}>{commission.status}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {format(new Date(commission.created_at), "MMM d, yyyy")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
