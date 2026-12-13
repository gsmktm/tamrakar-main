import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Search, Filter, AlertTriangle, Package, Warehouse, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatNPR } from "@/lib/utils";

interface InventoryItem {
  id: string;
  product_name: string;
  sku: string | null;
  brand: string;
  store_name: string;
  store_id: string;
  quantity: number;
  reserved: number;
  available: number;
  price: number;
  status: "in_stock" | "low_stock" | "out_of_stock" | "discontinued";
  last_restocked: string | null;
  last_sold: string | null;
}

type StoreProductRow = {
  id: string;
  title: string | null;
  brand: string | null;
  store_id: string;
  stores: { name: string } | null;
  price: number | null;
  price_sale: number | null;
  stock_quantity: number | null;
  stock: number | null;
  status: string | null;
  updated_at: string | null;
};

function deriveStatus(
  row: StoreProductRow,
): InventoryItem["status"] {
  if (row.status === "discontinued") return "discontinued";
  const qty = Number(row.stock_quantity ?? row.stock ?? 0);
  if (qty <= 0) return "out_of_stock";
  if (qty <= 5) return "low_stock";
  return "in_stock";
}

function effectivePrice(row: StoreProductRow): number {
  return Number(row.price_sale ?? row.price ?? 0);
}

export default function InventoryMonitoring() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const { data: stores } = useQuery({
    queryKey: ["all-stores-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: inventory, isLoading, refetch } = useQuery({
    queryKey: ["inventory-monitoring", search, statusFilter, storeFilter, page],
    queryFn: async () => {
      let query = supabase
        .from("store_products")
        .select("id, title, brand, store_id, stores(name), price, price_sale, stock_quantity, stock, status, updated_at", { count: "exact" })
        .order("updated_at", { ascending: false });

      if (search) {
        query = query.or(`title.ilike.%${search}%,brand.ilike.%${search}%`);
      }
      if (statusFilter === "discontinued") {
        query = query.eq("status", "discontinued");
      } else if (statusFilter === "out_of_stock") {
        query = query.lte("stock_quantity", 0);
      } else if (statusFilter === "low_stock") {
        query = query.gt("stock_quantity", 0).lte("stock_quantity", 5);
      } else if (statusFilter === "in_stock") {
        query = query.gt("stock_quantity", 5);
      }
      if (storeFilter !== "all") {
        query = query.eq("store_id", storeFilter);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data, error, count } = await query.range(from, to);
      if (error) throw error;
      const rows = (data ?? []) as unknown as StoreProductRow[];
      const items: InventoryItem[] = rows.map((row) => ({
        id: row.id,
        product_name: row.title ?? "Unnamed product",
        sku: null,
        brand: row.brand ?? "—",
        store_name: row.stores?.name ?? "Unknown store",
        store_id: row.store_id,
        quantity: Number(row.stock_quantity ?? row.stock ?? 0),
        reserved: 0,
        available: Number(row.stock_quantity ?? row.stock ?? 0),
        price: effectivePrice(row),
        status: deriveStatus(row),
        last_restocked: row.updated_at,
        last_sold: null,
      }));
      return { items, total: count ?? 0 };
    },
    staleTime: 30000,
  });

  const { data: stats } = useQuery({
    queryKey: ["inventory-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_products")
        .select("price, price_sale, stock_quantity, stock, status");
      if (error) throw error;
      const rows = (data ?? []) as Array<{
        price: number | null;
        price_sale: number | null;
        stock_quantity: number | null;
        stock: number | null;
        status: string | null;
      }>;
      let total_products = 0;
      let low_stock_count = 0;
      let out_of_stock_count = 0;
      let total_value = 0;
      for (const row of rows) {
        if (row.status === "discontinued") continue;
        total_products += 1;
        const qty = Number(row.stock_quantity ?? row.stock ?? 0);
        if (qty <= 0) out_of_stock_count += 1;
        else if (qty <= 5) low_stock_count += 1;
        total_value += Number(row.price_sale ?? row.price ?? 0) * qty;
      }
      return { total_products, low_stock_count, out_of_stock_count, total_value };
    },
    staleTime: 60000,
  });

  const totalPages = Math.max(1, Math.ceil((inventory?.total ?? 0) / 50));

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline" | "warning"> = {
      in_stock: "secondary",
      low_stock: "warning",
      out_of_stock: "destructive",
      discontinued: "outline",
    };
    return <Badge variant={variants[status] || "default"} className="capitalize">{status.replace("_", " ")}</Badge>;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "in_stock": return <Package className="h-4 w-4 text-green-600" />;
      case "low_stock": return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case "out_of_stock": return <TrendingDown className="h-4 w-4 text-red-600" />;
      case "discontinued": return <TrendingDown className="h-4 w-4 text-gray-600" />;
      default: return <Package className="h-4 w-4" />;
    }
  };

  return (
    <div className="container py-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Warehouse className="h-8 w-8 text-primary" />
          Inventory Monitoring
        </h1>
        <p className="text-muted-foreground">
          Monitor stock levels across all stores. Identify low stock and replenishment needs.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Products Tracked</p>
              <p className="mt-1 text-2xl font-bold">{stats?.total_products ?? 0}</p>
            </div>
            <Package className="h-8 w-8 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Low Stock Alerts</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{stats?.low_stock_count ?? 0}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-amber-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Out of Stock</p>
              <p className="mt-1 text-2xl font-bold text-red-600">{stats?.out_of_stock_count ?? 0}</p>
            </div>
            <TrendingDown className="h-8 w-8 text-red-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Inventory Value</p>
              <p className="mt-1 text-2xl font-bold">{formatNPR(stats?.total_value ?? 0)}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-green-600" />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative w-64">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="in_stock">In Stock</SelectItem>
            <SelectItem value="low_stock">Low Stock</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            <SelectItem value="discontinued">Discontinued</SelectItem>
          </SelectContent>
        </Select>
        <Select value={storeFilter} onValueChange={setStoreFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stores</SelectItem>
            {stores?.map(store => (
              <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Restocked</TableHead>
              <TableHead className="text-right">Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : inventory?.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.product_name}</TableCell>
                <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                <TableCell>{item.brand}</TableCell>
                <TableCell>
                  <Badge variant="outline">{item.store_name}</Badge>
                </TableCell>
                <TableCell className="font-mono">{item.quantity}</TableCell>
                <TableCell className="font-mono">{item.reserved}</TableCell>
                <TableCell className="font-mono font-semibold">{item.available}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(item.status)}
                    <Badge variant="secondary" className="capitalize">{item.status.replace("_", " ")}</Badge>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {item.last_restocked ? format(new Date(item.last_restocked), "MMM d, yyyy") : "—"}
                </TableCell>
                <TableCell className="text-right font-mono">{formatNPR(item.price * item.quantity)}</TableCell>
              </TableRow>
            )) || (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No inventory items found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
