import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueries, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Smartphone, Laptop, Tablet, Headphones, Watch, Gamepad2, Package, Filter, RefreshCw } from "lucide-react";
import { SafeImage } from "@/components/common/SafeImage";
import { formatNprPrice } from "@/lib/productCatalogNormalization";
import { Link } from "react-router-dom";

interface DBProduct {
  id: string;
  name: string;
  slug: string;
  price: string;
  category: string;
  brand: string | null;
  series: string | null;
  price_value: number | null;
  image: string | null;
  images: string[] | null;
  highlights: string[] | null;
  specs: Record<string, unknown> | null;
  description: string | null;
  source_url: string | null;
  source_site: string | null;
  rating: number | null;
  reviews_count: number | null;
  featured: boolean | null;
  in_stock: boolean | null;
  created_at: string;
  updated_at?: string;
  store_id: string | null;
  stores?: { id: string; name: string } | null;
  video_url?: string;
}

const CATEGORY_CONFIG = {
  Smartphones: { icon: Smartphone, label: "Smartphones", color: "text-blue-500" },
  Laptops: { icon: Laptop, label: "Laptops", color: "text-purple-500" },
  Tablets: { icon: Tablet, label: "Tablets", color: "text-green-500" },
  "Earbuds & Headphones": { icon: Headphones, label: "Earbuds & Headphones", color: "text-orange-500" },
  Smartwatches: { icon: Watch, label: "Smartwatches", color: "text-pink-500" },
  Gaming: { icon: Gamepad2, label: "Gaming", color: "text-red-500" },
  Accessories: { icon: Package, label: "Accessories", color: "text-gray-500" },
} as const;

type CategoryKey = keyof typeof CATEGORY_CONFIG;

const ProductCard = ({ product }: { product: DBProduct }) => {
  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-shadow">
      <Link to={`/product/${product.slug}`} className="block">
        <div className="aspect-square relative overflow-hidden bg-muted">
          {product.image ? (
            <SafeImage
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <Package className="h-12 w-12 text-muted-foreground/50" />
            </div>
          )}
          {product.featured && (
            <span className="absolute top-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded">
              Featured
            </span>
          )}
          {!product.in_stock && (
            <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded">
              Out of Stock
            </span>
          )}
        </div>
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">{product.category}</Badge>
            {product.brand && (
              <Badge variant="secondary" className="text-xs">{product.brand}</Badge>
            )}
          </div>
          <h3 className="font-semibold line-clamp-1">{product.name}</h3>
          <p className="text-lg font-bold text-primary">
            {product.price_value ? formatNprPrice(product.price_value) : product.price}
          </p>
          <p className="text-xs text-muted-foreground">{product.stores?.name || "Platform"}</p>
          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-sm text-muted-foreground">
              {product.in_stock ? "In Stock" : "Out of Stock"}
            </span>
            <Badge variant={product.featured ? "default" : "outline"} className="text-xs">
              {product.featured ? "Featured" : "Normal"}
            </Badge>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
};

const ProductCatalogByCategory = () => {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("Smartphones");
  const [brandFilters, setBrandFilters] = useState<Record<CategoryKey, string>>({
    Smartphones: "All",
    Laptops: "All",
    Tablets: "All",
    "Earbuds & Headphones": "All",
    Smartwatches: "All",
    Gaming: "All",
    Accessories: "All",
  });
  const [page, setPage] = useState<Record<CategoryKey, number>>({
    Smartphones: 1,
    Laptops: 1,
    Tablets: 1,
    "Earbuds & Headphones": 1,
    Smartwatches: 1,
    Gaming: 1,
    Accessories: 1,
  });
  const pageSize = 24;
 
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(prev => {
      const next = { ...prev };
      (Object.keys(next) as CategoryKey[]).forEach(key => { next[key] = 1; });
      return next;
    });
  }, [debouncedSearch]);

  // Fetch categories and their products
  const categoryKeys = Object.keys(CATEGORY_CONFIG) as CategoryKey[];

  // Fetch products per category. Hooks cannot be called inside a callback,
  // so one useQueries call handles every category.
  const categoryQueries = useQueries({
    queries: categoryKeys.map(category => {
      const brandFilter = brandFilters[category];
      const currentPage = page[category];

      return {
        queryKey: ["products-by-category", category, debouncedSearch, brandFilter, currentPage],
        queryFn: async () => {
          let query = supabase
            .from("products")
            .select("*", { count: "exact" })
            .eq("category", category);

          if (debouncedSearch) {
            query = query.ilike("name", `%${debouncedSearch}%`);
          }
          if (brandFilter !== "All") {
            query = query.eq("brand", brandFilter);
          }

          const from = (currentPage - 1) * pageSize;
          const to = from + pageSize - 1;

          const { data, error, count } = await query
            .order("created_at", { ascending: false, nullsFirst: false })
            .range(from, to);

          if (error) throw error;
          return { items: (data ?? []) as DBProduct[], total: count ?? 0 };
        },
        staleTime: 30 * 1000,
      };
    }),
  });

  // Get unique brands per category. Supabase caps a single response at
  // 1000 rows, so page through all products in batches.
  const { data: brandsByCategory } = useQuery({
    queryKey: ["brands-by-category"],
    queryFn: async () => {
      const brandsMap: Record<string, string[]> = {};
      const batchSize = 1000;

      for (let from = 0; ; from += batchSize) {
        const { data, error } = await supabase
          .from("products")
          .select("category, brand")
          .not("brand", "is", null)
          .order("id", { ascending: true })
          .range(from, from + batchSize - 1);

        if (error) throw error;

        (data || []).forEach(item => {
          if (!item.brand) return;
          if (!brandsMap[item.category]) brandsMap[item.category] = [];
          if (!brandsMap[item.category].includes(item.brand)) {
            brandsMap[item.category].push(item.brand);
          }
        });

        if (!data || data.length < batchSize) break;
      }

      Object.keys(brandsMap).forEach(key => {
        brandsMap[key].sort();
      });

      return brandsMap;
    },
    staleTime: 5 * 60 * 1000,
  });

  const handleCategoryChange = (category: CategoryKey) => {
    setActiveCategory(category);
    setPage(prev => ({ ...prev, [category]: 1 }));
  };

  const handleBrandFilterChange = (category: CategoryKey, brand: string) => {
    setBrandFilters(prev => ({ ...prev, [category]: brand }));
    setPage(prev => ({ ...prev, [category]: 1 }));
  };

  const handlePageChange = (category: CategoryKey, newPage: number) => {
    setPage(prev => ({ ...prev, [category]: Math.max(1, newPage) }));
  };

  const renderCategoryTab = (category: CategoryKey, index: number) => {
    const config = CATEGORY_CONFIG[category];
    const query = categoryQueries[index];
    const products = query.data?.items || [];
    const isLoading = query.isLoading;
    const currentPage = page[category];
    const totalPages = Math.max(1, Math.ceil((query.data?.total || 0) / pageSize));
    const currentBrandFilter = brandFilters[category];
    const availableBrands = brandsByCategory?.[category] || [];

    const Icon = config.icon;

    return (
      <TabsContent value={category} className="space-y-6">
        {/* Category Header with Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Icon className={`h-6 w-6 ${config.color}`} />
              <h2 className="text-2xl font-bold">{config.label}</h2>
            </div>
            <Badge variant="outline" className="text-sm">
              {debouncedSearch ? `Filtered: ${query.data?.total || 0}` : `${query.data?.total || 0} products`}
            </Badge>
          </div>
         
          <div className="flex flex-wrap items-center gap-3">
            {/* Brand Filter */}
            <div className="relative">
              <Filter className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Select value={brandFilters[category]} onValueChange={brand => handleBrandFilterChange(category, brand)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Brands</SelectItem>
                  {(brandsByCategory?.[category] || []).map(brand => (
                    <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
           
            {/* Search */}
            <div className="relative w-64">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 h-9"
              />
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-xl" />
                <div className="mt-2 h-4 bg-muted animate-pulse rounded w-3/4" />
                <div className="mt-1 h-3 bg-muted animate-pulse rounded w-1/2" />
              </div>
            ))
          ) : products.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <Package className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No products found</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                {debouncedSearch ? "Try adjusting your search or filters" : "No products in this category yet"}
              </p>
            </div>
          ) : (
            products.map(product => (
              <ProductCard key={product.id} product={product} />
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={e => { e.preventDefault(); if (currentPage > 1) handlePageChange(category, currentPage - 1); }}
                    disabled={currentPage === 1}
                  />
                </PaginationItem>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;
                 
                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        isActive={currentPage === pageNum}
                        onClick={e => { e.preventDefault(); handlePageChange(category, pageNum); }}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                <PaginationItem>
                  <PaginationNext
                    onClick={e => { e.preventDefault(); if (currentPage < totalPages) handlePageChange(category, currentPage + 1); }}
                    disabled={currentPage === totalPages}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </TabsContent>
    );
  };

  const isRefreshing = categoryQueries.some(query => query.isFetching);

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["products-by-category"] });
    void queryClient.invalidateQueries({ queryKey: ["brands-by-category"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Catalog by Category</p>
          <h1 className="text-3xl font-bold tracking-tight">Products by Category</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse products organized by category with brand filtering
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw size={16} className={isRefreshing ? "animate-spin" : undefined} /> Refresh
          </Button>
        </div>
      </div>

      <Tabs value={activeCategory} onValueChange={(v: string) => setActiveCategory(v as CategoryKey)} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
            <TabsTrigger key={key} value={key} className="gap-2">
              <config.icon className="h-4 w-4" />
              {config.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {Object.entries(CATEGORY_CONFIG).map(([category, config], index) => (
          renderCategoryTab(category as CategoryKey, index)
        ))}
      </Tabs>
    </div>
  );
};

export default ProductCatalogByCategory;
