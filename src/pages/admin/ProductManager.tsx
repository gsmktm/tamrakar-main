import { Fragment, useMemo, useRef, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { formatEdgeFunctionError, cn, getErrorMessage } from "@/lib/utils";
import { assertEdgeFunctionAvailable } from "@/lib/edgeFunctions";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Search,
  Download,
  ExternalLink,
  Smartphone,
  Upload,
  ArrowUpDown,
  Filter,
  MoreHorizontal,
  CheckCircle2,
  XCircle,
  Star,
  Package,
  Store,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePermissions } from "@/hooks/usePermissions";
import { buildProductPayload, productSortColumn, escapeProductSearch, assertAffectedProducts } from "@/lib/productEditor";
import { useAuth } from "@/hooks/useAuth";
import { useStoreMembership } from "@/hooks/useStoreMembership";
import { isAdminRole } from "@/lib/roles";
import { resolveStorePackageContext } from "@/lib/storePackageRuntime";
import { handleSupabaseError } from "@/lib/supabaseErrorHandler";
import { IMAGE_UPLOAD_ACCEPT, uploadImage } from "@/lib/imageUpload";
import { ImageUploader } from "@/components/common/ImageUploader";
import { SafeImage } from "@/components/common/SafeImage";
import {
  formatNprPrice,
  groupDuplicateProducts,
  parseNprPrice,
} from "@/lib/productCatalogNormalization";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { PAGINATION } from "@/lib/supabaseColumnMaps";

interface ProductFormValues {
  name: string;
  slug: string;
  price: string;
  category: string;
  brand: string;
  series: string;
  image: string;
  images: string;
  highlights: string;
  specs: string;
  description: string;
  source_url: string;
  source_site: string;
  rating: string;
  reviews_count: string;
  featured: boolean;
  in_stock: boolean;
  store_id: string;
  video_url: string;
}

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

const emptyProductForm: ProductFormValues = {
  name: "", slug: "", price: "", category: "Smartphones", brand: "", series: "", image: "", images: "", highlights: "", specs: "", description: "", source_url: "", source_site: "", rating: "", reviews_count: "", featured: false, in_stock: false, store_id: "", video_url: "",
};

const ProductManager = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [primaryImageFile, setPrimaryImageFile] = useState<File | null>(null);
  const [primaryImageUploading, setPrimaryImageUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [importFeedback, setImportFeedback] = useState("");
  const primaryImageInputRef = useRef<HTMLInputElement>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof DBProduct | "sn";
    direction: "asc" | "desc";
  }>({ key: "created_at", direction: "desc" });

  const [editingProduct, setEditingProduct] = useState<DBProduct | null>(null);
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string>("All");
  const [selectedStore, setSelectedStore] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [page, setPage] = useState<number>(1);
  const pageSize = 30;
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [saveError, setSaveError] = useState("");
  const creationId = useRef(crypto.randomUUID());
  const baseline = useRef("");
  useEffect(() => { const timer = setTimeout(() => { setPage(1); setSelectedProducts([]); setDebouncedSearch(search); }, 250); return () => clearTimeout(timer); }, [search]);
  const [importUrl, setImportUrl] = useState(
    "https://www.gadgetbytenepal.com/sitemaps/products.xml",
  );
  const [importLimit, setImportLimit] = useState(200);
  const [isPriceSyncOpen, setIsPriceSyncOpen] = useState(false);
  const [priceSyncMode, setPriceSyncMode] = useState<"priceOnly" | "full">(
    "priceOnly",
  );
  const [priceSyncLimit, setPriceSyncLimit] = useState(500);
  const [priceSyncBrand, setPriceSyncBrand] = useState<string>("All");
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, watch, getValues } =
    useForm<ProductFormValues>({
      defaultValues: emptyProductForm,
    });

  const watchedStoreId = watch("store_id");
  const watchedCategory = watch("category");
  const watchedFeatured = watch("featured");
  const watchedInStock = watch("in_stock");
  const watchedImage = watch("image");
  const watchedImages = watch("images");

  const { user, role } = useAuth();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission("products", "create"), canEdit = hasPermission("products", "edit"), canDelete = hasPermission("products", "delete");
  const isPlatformAdmin = role === "suadmin" || role === "staffadmin";
  const isStoreAdmin = role === "storeadmin";
  const { storeIds } = useStoreMembership(user?.id);

  const parseList = (
    value: string | undefined,
    separator: "comma" | "line",
  ) => {
    const parts =
      separator === "comma" ? value?.split(",") : value?.split("\n");
    return parts?.map((s) => s.trim()).filter(Boolean) ?? [];
  };

  const normalizeStoreId = (value: string | undefined | null) => {
    if (!value || value === "none") return null;
    return value;
  };

  const normalizeSlug = (value: string | undefined, fallback: string) =>
    (value?.trim() || fallback)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const galleryImages = useMemo(
    () => parseList(watchedImages, "comma"),
    [watchedImages],
  );
  const previewImages = useMemo(
    () => [watchedImage, ...galleryImages].filter(Boolean).slice(0, 6),
    [watchedImage, galleryImages],
  );

  const updateGalleryImages = (urls: string[]) => {
    const uniqueUrls = Array.from(
      new Set(urls.map((url) => url.trim()).filter(Boolean)),
    );
    setValue("images", uniqueUrls.join(", "), { shouldDirty: true });
    if (!watchedImage && uniqueUrls[0]) {
      setValue("image", uniqueUrls[0], { shouldDirty: true });
    }
  };

  const handlePrimaryImageSelect = (url: string) => {
    setValue("image", url, { shouldDirty: true });
    toast.success("Primary image updated");
  };

  const handlePrimaryImageUpload = async (file: File) => {
    setPrimaryImageFile(file);
    setPrimaryImageUploading(true);
    try {
      const url = await uploadImage(file, "products");
      setValue("image", url, { shouldDirty: true });
      setPrimaryImageFile(null);
      toast.success("Primary image uploaded");
    } catch (error: unknown) {
      setPrimaryImageFile(null);
      toast.error("Primary image upload failed", {
        description: getErrorMessage(error),
      });
    } finally {
      setPrimaryImageUploading(false);
    }
  };

  const { data: allStores } = useQuery({
    queryKey: ["all-stores-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name")
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: isPlatformAdmin,
  });

  const { data: myStores } = useQuery({
    queryKey: ["my-stores-list", user?.id],
    queryFn: async () => {
      if (storeIds.length === 0) return [];

      const { data, error } = await supabase
        .from("stores")
        .select("id, name")
        .in("id", storeIds)
        .order("name");

      if (error) throw error;
      return data;
    },
    enabled: isStoreAdmin && !!user?.id && storeIds.length > 0,
  });

  const { data: productPage, isLoading, isFetching, error: productsError, refetch: refreshProducts } = useQuery({
    queryKey: ["products", "admin", role, user?.id, storeIds, page, debouncedSearch, selectedBrand, selectedStore, statusFilter, sortConfig],
    enabled: Boolean(user) && (isPlatformAdmin || isStoreAdmin), retry: 1,
    queryFn: async () => {
      if (isStoreAdmin && !storeIds.length) return { items: [] as DBProduct[], total: 0 };
      let query = supabase.from("products").select("*", { count: "exact" });
      if (isStoreAdmin) query = query.in("store_id", storeIds);
      if (selectedBrand !== "All") query = query.eq("brand", selectedBrand);
      if (selectedStore === "none") query = query.is("store_id", null);
      else if (selectedStore !== "All") query = query.eq("store_id", selectedStore);
      if (debouncedSearch) query = query.ilike("name", `%${escapeProductSearch(debouncedSearch)}%`);
      if (statusFilter === "featured") query = query.eq("featured", true);
      if (statusFilter === "instock") query = query.eq("in_stock", true);
      if (statusFilter === "outofstock") query = query.or("in_stock.eq.false,in_stock.is.null");
      const { data, error, count } = await query.order(productSortColumn(sortConfig.key), {ascending: sortConfig.direction === "asc", nullsFirst: false}).order("id").range((page - 1) * pageSize, page * pageSize - 1);
      if (error) throw error;
      return { items: (data ?? []) as unknown as DBProduct[], total: count ?? 0 };
    },
  });
  const products = productPage?.items;
  const totalProducts = productPage?.total ?? 0;
  const {data: catalogBrands = []} = useQuery({ queryKey: ["admin-product-brands"], queryFn: async () => {
    const {data, error} = await supabase.from("brands").select("name").order("name");
    if (error) throw error; return data ?? [];
  }});
  const invalidateProducts = () => {
    for (const key of ["products", "product", "catalog-overview", "catalog-deep-stats", "catalog-pricing-overview", "super-admin-dashboard", "admin_content_pages"])
      void queryClient.invalidateQueries({queryKey: [key]});
  };
  useEffect(() => { setSelectedProducts([]); }, [page, selectedBrand, selectedStore, statusFilter, debouncedSearch]);
  useEffect(() => { if (productPage && page > Math.max(1, Math.ceil(productPage.total / pageSize))) setPage(Math.max(1, Math.ceil(productPage.total / pageSize))); }, [productPage, page]);

  const createMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      // ─── Package Limit Enforcement ───────────────────────────────────
      const targetStoreId = normalizeStoreId(values.store_id);
      if (isStoreAdmin && targetStoreId) {
        if (!storeIds.includes(targetStoreId))
          throw new Error("You do not have access to this store.");
        // Fetch store details to get package tier
        const { data: storeData } = await supabase
          .from("stores")
          .select(
            "id, package_slug, subscription_status, subscription_end_date, package:store_packages(slug, product_limit, accessory_limit, staff_limit)",
          )
          .eq("id", targetStoreId)
          .single();

        if (storeData) {
          const packageContext = resolveStorePackageContext(storeData);
          const tier = packageContext.effectivePackageSlug;
          const productLimit = packageContext.entitlements.productListingLimit;

          // Count existing products for this store
          const { count } = await supabase
            .from("products")
            .select("*", { count: "exact", head: true })
            .eq("store_id", targetStoreId);

          if (count !== null && count >= productLimit) {
            throw new Error(
              `Product limit reached for your ${tier} plan (${productLimit} products). Please upgrade your package to add more.`,
            );
          }
        }
      }
      // ──────────────────────────────────────────────────────────────────

      if (!canCreate) throw new Error("You do not have permission to create products.");
      if (isStoreAdmin && (!targetStoreId || !storeIds.includes(targetStoreId))) throw new Error("Choose one of your stores.");
      const payload = buildProductPayload(values);
      const { data, error } = await supabase.from("products").insert({ ...payload, id: creationId.current }).select("id").single();
      if (error || !data) throw new Error(error?.code === "23505" ? "This product ID or slug already exists. Refresh the catalog to check a previous save, or choose a unique slug." : error?.message || "The new product could not be confirmed. Refresh the catalog before retrying.");
    },
    onSuccess: () => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
      setIsOpen(false);
      reset(emptyProductForm);
      toast.success("Product created successfully");
    },
    onError: (error) => {
      setSaveError(error.message); toast.error("Error creating product", { description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      if (!editingProduct || !canEdit) throw new Error("You do not have permission to edit this product.");
      const payload = buildProductPayload(values);
      if (isStoreAdmin && (!payload.store_id || !storeIds.includes(payload.store_id))) throw new Error("Choose one of your stores.");
      let request = supabase.from("products").update({ ...payload, ...(editingProduct.video_url && !values.video_url.trim() ? {video_url: null} : {}) }).eq("id", editingProduct.id);
      if (editingProduct.updated_at) request = request.eq("updated_at", editingProduct.updated_at);
      const { data, error } = await request.select("id").single();
      if (error || !data) throw new Error(error?.code === "PGRST116" ? "This product changed or access was removed. Your draft is preserved. Close and reopen the product to load its current version." : error?.message || "The update could not be confirmed.");
    },
    onSuccess: () => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
      setIsOpen(false);
      setEditingProduct(null);
      reset(emptyProductForm);
      toast.success("Product updated successfully");
    },
    onError: (error) => {
      void refreshProducts(); setSaveError(error.message); toast.error("Error updating product", { description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      // Store admins can only delete products belonging to their stores
      if (isStoreAdmin && !isPlatformAdmin) {
        const { data: product } = await supabase
          .from("products")
          .select("store_id")
          .eq("id", id)
          .single();
        if (
          product?.store_id &&
          !storeIds.includes(product.store_id)
        ) {
          throw new Error("You do not have permission to delete this product.");
        }
      }
      if (!canDelete) throw new Error("Product deletion permission required.");
      const { data, error } = await supabase.from("products").delete().eq("id", id).select("id");
      if (error) throw error;
      assertAffectedProducts(data, [id]);
    },
    onSuccess: () => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
      toast.success("Product deleted successfully");
    },
    onError: (error) => {
      toast.error(`Error deleting product: ${error.message}`);
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ ids, updates }: { ids: string[]; updates: any }) => {
      if (!canEdit) throw new Error("Product edit permission required.");
      const { data, error } = await supabase.from("products").update(updates).in("id", ids).select("id,featured,in_stock");
      if (error) throw error;
      assertAffectedProducts(data, ids);
      if (data?.some(row => (updates.in_stock !== undefined && row.in_stock !== updates.in_stock) || (updates.featured !== undefined && row.featured !== updates.featured))) throw new Error("The requested availability or featured status was not applied. Refresh and review the product details.");
    },
    onSuccess: () => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
      setSelectedProducts([]);
      toast.success("Bulk update successful");
    },
    onError: (error: any) => {
      toast.error(`Bulk update failed: ${error.message}`);
    },
  });

  const handleBulkDelete = async () => {
    if (!canDelete) return toast.error("Product deletion permission required.");
    if (
      !confirm(
        `Are you sure you want to delete ${selectedProducts.length} products?`,
      )
    )
      return;
    try {
      const { data, error } = await supabase.from("products").delete().in("id", selectedProducts).select("id");
      if (error) throw error;
      assertAffectedProducts(data, selectedProducts);
      toast.success(`Deleted ${selectedProducts.length} products`);
      setSelectedProducts([]);
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
    } catch (e: any) {
      toast.error(`Bulk delete failed: ${e.message}`);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(pagedProducts.map((p) => p.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const toggleProductSelection = (id: string) => {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };


  // ── Master Catalog Auto-Fill ──────────────────────────────────────────────
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogResults, setCatalogResults] = useState<
    {
      id: string;
      name: string;
      brand: string;
      image: string | null;
      specs: Record<string, unknown> | null;
      release_year: number | null;
    }[]
  >([]);
  const [isCatalogSearching, setIsCatalogSearching] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const searchMasterCatalog = async (q: string) => {
    if (q.length < 2) {
      setCatalogResults([]);
      return;
    }
    setIsCatalogSearching(true);
    try {
      const { data } = await supabase
        .from("phone_models")
        .select("id, name, image, release_year, specs, brand:brands(name)")
        .ilike("name", `%${q}%`)
        .eq("status", "active")
        .limit(10);
      setCatalogResults(
        (data ?? []).map((r: any) => ({
          id: r.id,
          name: r.name,
          brand: r.brand?.name ?? "",
          image: r.image ?? null,
          specs: r.specs ?? null,
          release_year: r.release_year ?? null,
        })),
      );
      setCatalogOpen(true);
    } catch {
      /* silent */
    } finally {
      setIsCatalogSearching(false);
    }
  };

  const applyMasterCatalogEntry = (entry: (typeof catalogResults)[0]) => {
    const specsObj = entry.specs ?? {};
    setValue("name", entry.name);
    setValue("brand", entry.brand);
    setValue("category", "Smartphones");
    if (entry.image) setValue("image", entry.image);
    setValue("specs", JSON.stringify(specsObj, null, 2));
    const slug = `${entry.brand}-${entry.name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    setValue("slug", slug);
    const desc = `${entry.brand} ${entry.name}${entry.release_year ? ` (${entry.release_year})` : ""}. Available at Tamrakar Complex — Nepal's premier mobile marketplace.`;
    setValue("description", desc);
    setCatalogQuery(entry.name);
    setCatalogOpen(false);
    setCatalogResults([]);
    toast.success("Auto-filled from master catalog");
  };
  // ─────────────────────────────────────────────────────────────────────────

  const selectedStoreId = normalizeStoreId(watchedStoreId);
  const currentStoreProductCount =
    products?.filter((p) => p.store_id === selectedStoreId).length || 0;
  const productLimit = -1; // Server enforces store entitlements; the create handler adds early feedback.
  const isAtLimit =
    productLimit >= 0 && currentStoreProductCount >= productLimit;

  const onSubmit = (values: ProductFormValues) => {
    if (primaryImageUploading || galleryUploading || createMutation.isPending || updateMutation.isPending) return;
    setSaveError("");
    try { buildProductPayload(values); } catch (error) { setSaveError(error instanceof Error ? error.message : "Check the product details."); return; }
    if (editingProduct) updateMutation.mutate(values);
    else createMutation.mutate(values);
  };

  const importMutation = useMutation({
    mutationFn: async (opts?: {
      priceOnly?: boolean;
      limitOverride?: number;
      brandOverride?: string;
      sitemapOverride?: string;
    }) => {
      if (role !== "suadmin") throw new Error("Only super admins can import products.");
      setImportFeedback("");
      const { data, error } = await supabase.functions.invoke(
        "import-gadgetbyte-products",
        {
          body: {
            sitemapUrl: opts?.sitemapOverride ?? importUrl,
            limit: opts?.limitOverride ?? importLimit,
            priceOnly: opts?.priceOnly ?? false,
            brandFilter:
              opts?.brandOverride && opts.brandOverride !== "All"
                ? opts.brandOverride
                : undefined,
            updateMode: opts?.priceOnly ? "priceOnly" : "upsert",
          },
        },
      );
      if (error) throw error;
      if (data?.error) throw new Error(String(data.error));
      if (!data || ![data.synced, data.failed, data.updatedPrices].every(value => Number.isSafeInteger(value) && value >= 0)) {
        throw new Error("The import service returned an invalid result. Refresh the catalog before retrying.");
      }
      return data as {
        synced?: number;
        failed?: number;
        parsed?: number;
        sitemapUrl?: string;
        updatedPrices?: number;
        skippedNewProducts?: number;
        mode?: string;
        brandFilter?: string | null;
      };
    },
    onSuccess: (data) => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: ["catalog-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin_content_pages"] });
      const changed = data.mode === "price" ? data.updatedPrices ?? 0 : data.synced ?? 0;
      if (data.failed || !changed) {
        const message = `${changed} products updated · ${data.failed ?? 0} pages failed. Review the source and catalog before retrying.`;
        setImportFeedback(message);
        toast.warning(message);
        return;
      }
      if (data?.mode === "price") {
        const brandInfo = data.brandFilter ? ` for ${data.brandFilter}` : "";
        toast.success(
          `Price sync complete${brandInfo}: ${data.updatedPrices ?? 0} prices updated · ${data.skippedNewProducts ?? 0} new pages skipped · ${data.failed ?? 0} errors.`,
        );
      } else {
        const brandInfo = data.brandFilter ? ` for ${data.brandFilter}` : "";
        toast.success(
          `Synced${brandInfo} ${data?.synced ?? 0} verified products (${data?.failed ?? 0} pages skipped).`,
        );
      }
      setIsPriceSyncOpen(false);
    },
    onError: (error) => {
      const message = `Import failed: ${formatEdgeFunctionError(error)}`;
      setImportFeedback(message);
      toast.error(message);
    },
  });

  const cleanupCatalogMutation = useMutation({
    mutationFn: async () => {
      await assertEdgeFunctionAvailable("cleanup-product-catalog");
      const { data: preview, error: previewError } =
        await supabase.functions.invoke("cleanup-product-catalog", {
          body: { apply: false },
        });
      if (previewError) throw previewError;
      const removeCount =
        Number(preview?.invalid || 0) + Number(preview?.duplicates || 0);
      if (!removeCount) return preview;
      if (
        !confirm(
          `Catalog audit found ${preview.invalid} invalid/mock rows and ${preview.duplicates} duplicate rows. Remove them and preserve ${preview.remaining} valid products?`,
        )
      ) {
        return { ...preview, cancelled: true };
      }
      const { data, error } = await supabase.functions.invoke(
        "cleanup-product-catalog",
        { body: { apply: true } },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data?.cancelled) return;
      invalidateProducts();
      toast.success(
        `Catalog cleaned: ${data?.removed || 0} removed, ${data?.normalized || 0} normalized.`,
      );
    },
    onError: (error) =>
      toast.error(`Catalog cleanup failed: ${formatEdgeFunctionError(error)}`),
  });

  const exportToCSV = () => {
    if (!products || products.length === 0) return;

    const headers = [
      "ID",
      "Name",
      "Price",
      "Category",
      "Brand",
      "Store",
      "Stock Status",
      "Created At",
    ];
    const csvContent = [
      headers.join(","),
      ...filteredProducts.map((p) =>
        [
          p.id,
          `"${p.name.replace(/"/g, '""')}"`,
          `"${p.price}"`,
          p.category,
          p.brand || "-",
          allStores?.find(
            (s: { id: string; name: string }) => s.id === p.store_id,
          )?.name || "Platform",
          p.in_stock === false ? "Out of Stock" : "In Stock",
          p.created_at,
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `tamrakar-products-${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Current page exported successfully");
  };

  const handleEdit = (product: DBProduct) => {
    if (!canEdit) return;
    setSaveError("");
    // Store admins can only edit products belonging to their stores
    if (isStoreAdmin && !isPlatformAdmin && product.store_id) {
      if (!storeIds.includes(product.store_id)) {
        toast.error("You do not have permission to edit this product.");
        return;
      }
    }
    setEditingProduct(product);
    setValue("name", product.name);
    setValue("slug", product.slug || "");
    setValue("price", product.price);
    setValue("category", product.category);
    setValue("brand", product.brand || "");
    setValue("series", product.series || "");
    setValue("image", product.image || "");
    setValue(
      "images",
      Array.isArray(product.images) ? product.images.join(", ") : "",
    );
    setValue(
      "highlights",
      Array.isArray(product.highlights) ? product.highlights.join("\n") : "",
    );
    setValue(
      "specs",
      product.specs ? JSON.stringify(product.specs, null, 2) : "",
    );
    setValue("description", product.description || "");
    setValue("source_url", product.source_url || "");
    setValue("source_site", product.source_site || "");
    setValue("rating", product.rating != null ? String(product.rating) : "");
    setValue(
      "reviews_count",
      product.reviews_count != null ? String(product.reviews_count) : "",
    );
    setValue("featured", product.featured || false);
    setValue("in_stock", product.in_stock === true);
    setValue("store_id", product.store_id || "");
    setValue("video_url", product.video_url || "");
    reset(getValues());
    baseline.current = JSON.stringify(getValues());
    setIsOpen(true);
  };

  const handleOpenChange = (open: boolean) => {
    if (primaryImageUploading || galleryUploading || createMutation.isPending || updateMutation.isPending) return;
    if (!open && JSON.stringify(getValues()) !== baseline.current && !confirm("Discard unsaved product changes?")) return;
    if (open && !editingProduct) { reset({...emptyProductForm, store_id: isStoreAdmin && storeIds.length === 1 ? storeIds[0] : ""}); setPrimaryImageFile(null); creationId.current = crypto.randomUUID(); baseline.current = JSON.stringify(getValues()); }
    setSaveError("");
    setIsOpen(open);
    if (!open) {
      setEditingProduct(null);
      reset({
        name: "",
        price: "",
        category: "Smartphones",
        brand: "",
        series: "",
        image: "",
        description: "",
        store_id: "",
        video_url: "",
        featured: false,
        in_stock: false,
        images: "",
        highlights: "",
        specs: "",
        source_site: "",
        source_url: "",
        slug: "",
        rating: "",
        reviews_count: "",
      });
      setCatalogQuery("");
      setCatalogResults([]);
      setCatalogOpen(false);
    }
  };

  const uniqueBrands = Array.from(
    new Set([...catalogBrands.map(b => b.name), ...(products || []).map(p => p.brand)].filter((b): b is string => Boolean(b))),
  ).sort();

  const duplicateGroups = useMemo(
    () => groupDuplicateProducts(products || []),
    [products],
  );
  const duplicateByPrimaryId = useMemo(
    () => new Map(duplicateGroups.map((group) => [group.primary.id, group])),
    [duplicateGroups],
  );
  const duplicateRows = duplicateGroups.reduce(
    (total, group) => total + group.duplicates.length,
    0,
  );
  const priceConflictGroups = duplicateGroups.filter(
    (group) => group.hasPriceConflict,
  ).length;
  const visibleProducts = duplicateGroups.map((group) => group.primary);

  const handleSort = (key: keyof DBProduct | "sn") => {
    setPage(1);
    setSortConfig((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const filteredProducts = products ?? [];
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));
  const currentPage = page;
  const startIndex = (page - 1) * pageSize;
  const pagedProducts = filteredProducts;

  if (isLoading && !search && page === 1 && selectedBrand === "All" && selectedStore === "All" && statusFilter === "All") {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (productsError) {
    return (
      <div className="p-8 text-center space-y-3">
        <div className="flex justify-center">
          <AlertCircle className="h-8 w-8 text-amber-500" />
        </div>
        <div>
          <p className="font-medium text-sm">Unable to load products</p>
          <p className="text-xs text-muted-foreground mt-1">
            Database connection issue. Please try again.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refreshProducts()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Catalog management</p><h1 className="text-3xl font-bold tracking-tight">Products</h1><p className="mt-1 text-sm text-muted-foreground">{totalProducts.toLocaleString()} matching products · edit details, pricing and availability.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => void refreshProducts()} disabled={isFetching}><RefreshCw size={16}/> Refresh</Button>
          {role === "suadmin" && <details className="relative"><summary className="cursor-pointer rounded-md border px-4 py-2 text-sm">Import & maintenance</summary><div className="absolute right-0 top-full z-20 mt-2 flex w-80 max-w-[85vw] flex-wrap gap-2 rounded-lg border bg-background p-4 shadow-lg">
          {isPlatformAdmin && (
            <Dialog
              open={isPriceSyncOpen}
              onOpenChange={(open) =>
                !importMutation.isPending && setIsPriceSyncOpen(open)
              }
            >
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Sync GadgetByte Prices
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                  <DialogTitle>Sync GadgetByte Nepal</DialogTitle>
                </DialogHeader>

                <div className="space-y-5 py-2">
                  {importFeedback && <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{importFeedback}</p>}
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                    Price-only mode updates matching GadgetByte references and never
                    creates a new catalog entry.
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border p-4">
                    <Checkbox
                      id="price-only-sync"
                      checked={priceSyncMode === "priceOnly"}
                      onCheckedChange={(checked) =>
                        setPriceSyncMode(
                          checked === true ? "priceOnly" : "full",
                        )
                      }
                    />
                    <div className="space-y-1">
                      <Label htmlFor="price-only-sync">
                        Update prices only
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {priceSyncMode === "priceOnly"
                          ? "Updates price, availability, and source metadata for existing products."
                          : "Full sync can create new products and replace imported product details."}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid content-start gap-2">
                      <Label htmlFor="price-sync-brand">Brand</Label>
                      <Select
                        value={priceSyncBrand}
                        onValueChange={setPriceSyncBrand}
                      >
                        <SelectTrigger id="price-sync-brand">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="All">All brands</SelectItem>
                          {uniqueBrands.map((brand) => (
                            <SelectItem key={brand} value={brand}>
                              {brand}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor="price-sync-limit">Maximum pages</Label>
                      <Input
                        id="price-sync-limit"
                        type="number"
                        min={1}
                        max={500}
                        value={priceSyncLimit}
                        onChange={(event) =>
                          setPriceSyncLimit(
                            Math.min(
                              500,
                              Math.max(1, Number(event.target.value) || 1),
                            ),
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="grid content-start gap-2">
                    <Label htmlFor="price-sync-sitemap">Product sitemap</Label>
                    <Input
                      id="price-sync-sitemap"
                      type="url"
                      value={importUrl}
                      onChange={(event) => setImportUrl(event.target.value)}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsPriceSyncOpen(false)}
                      disabled={importMutation.isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={() =>
                        importMutation.mutate({
                          priceOnly: priceSyncMode === "priceOnly",
                          limitOverride: priceSyncLimit,
                          brandOverride: priceSyncBrand,
                          sitemapOverride: importUrl,
                        })
                      }
                      disabled={importMutation.isPending || !importUrl.trim()}
                    >
                      {importMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="mr-2 h-4 w-4" />
                      )}
                      {importMutation.isPending
                        ? "Syncing…"
                        : priceSyncMode === "priceOnly"
                          ? "Sync Prices"
                          : "Run Full Sync"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}

          <Button
            variant="outline"
            className="gap-2 text-amber-700"
            onClick={() => cleanupCatalogMutation.mutate()}
            disabled={cleanupCatalogMutation.isPending}
          >
            {cleanupCatalogMutation.isPending ? (
              <Loader2 className="animate-spin h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            Clean Invalid Brands & Models
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ["products"] })
            }
            title="Refresh Data"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={exportToCSV}
            title="Export current page to CSV"
          >
            <Download className="h-4 w-4" />
          </Button>



          </div></details>}

          <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button className="gap-2" disabled={!canCreate}>
                <Plus className="h-4 w-4" /> Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] p-0 sm:max-w-[980px]">
              <DialogHeader>
                <DialogTitle className="px-6 pt-6">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
              </DialogHeader>
              <div className="max-h-[calc(92vh-200px)] overflow-y-auto px-6">
                <form id="product-editor"
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-5 pb-4 pt-2"
                >
                  {saveError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{saveError}</p>}
                  <h3 className="border-b pb-2 font-semibold">Product details</h3>
                  {/* Master Catalog Auto-Fill */}
                  {!editingProduct && (
                    <div className="grid gap-2 relative">
                      <Label className="flex items-center gap-2">
                        <Search className="h-3.5 w-3.5 text-primary" />
                        Search Master Catalog (Auto-Fill)
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Type model name e.g. iPhone 15 Pro…"
                          value={catalogQuery}
                          onChange={(e) => {
                            setCatalogQuery(e.target.value);
                            searchMasterCatalog(e.target.value);
                          }}
                        />
                        {isCatalogSearching && (
                          <Loader2 className="h-4 w-4 animate-spin self-center shrink-0 text-muted-foreground" />
                        )}
                      </div>
                      {catalogOpen && catalogResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-lg border bg-popover shadow-lg overflow-hidden">
                          {catalogResults.map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-accent transition-colors text-left"
                              onClick={() => applyMasterCatalogEntry(entry)}
                            >
                              <SafeImage
                                src={entry.image}
                                alt={entry.name}
                                className="h-8 w-8 rounded object-contain bg-muted shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-medium truncate">
                                  {entry.name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {entry.brand}
                                  {entry.release_year
                                    ? ` · ${entry.release_year}`
                                    : ""}
                                </div>
                              </div>
                              <Package className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                      {catalogOpen &&
                        catalogResults.length === 0 &&
                        catalogQuery.length >= 2 &&
                        !isCatalogSearching && (
                          <p className="text-xs text-muted-foreground px-1">
                            No master catalog results — fill form manually.
                          </p>
                        )}
                      <p className="text-xs text-muted-foreground">
                        Select a model to auto-fill name, brand, image, and
                        specs.
                      </p>
                    </div>
                  )}
                  <div className="grid content-start gap-2">
                    <Label htmlFor="name">Product Name</Label>
                    <Input
                      id="name"
                      required {...register("name")}
                    />
                  </div>
                  {(isPlatformAdmin || isStoreAdmin) && (
                    <div className="grid content-start gap-2">
                      <Label htmlFor="store_id">Assign to Store</Label>
                      <Select
                        disabled={isStoreAdmin && Boolean(editingProduct)} value={watchedStoreId || "none"}
                        onValueChange={(val) =>
                          setValue("store_id", val === "none" ? "" : val, {
                            shouldDirty: true,
                          })
                        }
                      >
                        <SelectTrigger id="store_id">
                          <SelectValue placeholder="Select a store" />
                        </SelectTrigger>
                        <SelectContent>
                          {isPlatformAdmin && <SelectItem value="none">Platform Default (No Store)</SelectItem>}
                          {(isStoreAdmin ? myStores : allStores)?.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid content-start gap-2">
                      <Label htmlFor="price">Price</Label>
                      <Input
                        id="price"
                        required {...register("price")}
                      />
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor="slug">Slug (Optional)</Label>
                      <Input
                        id="slug"
                        {...register("slug")}
                        placeholder="e.g. iphone-15-pro"
                      /><p className="text-xs text-muted-foreground">Used in the product URL. Keep existing slugs to preserve shared links.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid content-start gap-2">
                      <Label htmlFor="brand">Brand</Label>
                      <Input id="brand" {...register("brand")} />
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor="series">Series</Label>
                      <Input
                        id="series"
                        {...register("series")}
                        placeholder="e.g. Pro, Ultra, A Series"
                      />
                    </div>
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={watchedCategory || "Smartphones"}
                      onValueChange={(val) =>
                        setValue("category", val, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger id="category">
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Smartphones">Smartphones</SelectItem>
                        <SelectItem value="Laptops">Laptops</SelectItem>
                        <SelectItem value="Tablets">Tablets</SelectItem>
                        <SelectItem value="Used Phones">
                          Used Phones (Marketplace)
                        </SelectItem>
                        <SelectItem value="Repair Services">
                          Repair Services
                        </SelectItem>
                        <SelectItem value="Accessories">Accessories</SelectItem>
                        <SelectItem value="Earbuds">Earbuds & Audio</SelectItem>
                        <SelectItem value="Smartwatches">
                          Smartwatches
                        </SelectItem>
                        <SelectItem value="Drones">Drones & Cameras</SelectItem>
                        <SelectItem value="Gaming">Gaming Gadgets</SelectItem>
                        <SelectItem value="Others">Others</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-4 rounded-lg border p-4 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <div className="space-y-4">
                      <div className="grid content-start gap-2">
                        <Label htmlFor="image">Primary Image URL</Label>
                        <div className="flex gap-2">
                          <Input
                            id="image"
                            {...register("image")}
                            placeholder="https://example.com/product.jpg"
                          />
                          {watchedImage ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              asChild
                            >
                              <a
                                href={watchedImage}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Open primary image"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                        <div className="grid content-start gap-2">
                          <Label>{watchedImage ? "Replace Primary Image" : "Upload Primary Image"}</Label>
                          <div className="flex items-end gap-2">
                            <input
                              type="file"
                              accept={IMAGE_UPLOAD_ACCEPT}
                              aria-label="Upload primary image"
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                if (file) handlePrimaryImageUpload(file);
                                e.target.value = "";
                              }}
                              className="sr-only"
                              ref={primaryImageInputRef}
                              disabled={
                                primaryImageUploading || galleryUploading ||
                                createMutation.isPending ||
                                updateMutation.isPending
                              }
                            />
                            <label
                              className="cursor-pointer"
                              onClick={() =>
                                primaryImageInputRef.current?.click()
                              }
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={
                                  primaryImageUploading || galleryUploading ||
                                  createMutation.isPending ||
                                  updateMutation.isPending
                                }
                              >
                                {primaryImageUploading ? (
                                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                ) : (
                                  <Upload className="mr-2 h-3 w-3" />
                                )}
                                {primaryImageUploading
                                  ? "Uploading…"
                                  : "Upload file"}
                              </Button>
                            </label>
                          </div>
                          {primaryImageFile && (
                            <p className="text-xs text-muted-foreground">
                              {primaryImageFile.name} · {(
                                (primaryImageFile.size / 1024 / 1024).toFixed(2)
                              )} MB
                            </p>
                          )}
                        </div>
                      <div className="grid content-start gap-2">
                        <Label htmlFor="images">Gallery Image URLs</Label>
                        <Textarea
                          id="images"
                          {...register("images")}
                          placeholder="Paste image URLs separated by commas"
                          className="min-h-24"
                        />
                      </div>
                      <div className="grid content-start gap-2">
                        <Label>Upload Images</Label>
                        <ImageUploader
                          value={galleryImages}
                          onChange={updateGalleryImages}
                          folder="products"
                          onPendingChange={setGalleryUploading}
                          disabled={
                            primaryImageUploading || createMutation.isPending || updateMutation.isPending
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label>Desktop Preview</Label>
                      <div className="aspect-square overflow-hidden rounded-md border bg-muted">
                        {watchedImage ? (
                          <SafeImage
                            src={watchedImage}
                            alt="Primary product preview"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            No primary image
                          </div>
                        )}
                      </div>
                      {previewImages.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                          {previewImages.map((url, index) => (
                            <button
                              key={`${url}-${index}`}
                              type="button"
                              className={cn(
                                "aspect-square overflow-hidden rounded border bg-muted",
                                url === watchedImage && "ring-2 ring-primary",
                              )}
                              onClick={() => handlePrimaryImageSelect(url)}
                              title="Use as primary image"
                            >
                              <SafeImage
                                src={url}
                                alt={`Product preview ${index + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <h3 className="border-b pb-2 pt-4 font-semibold">Description & specifications</h3>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="highlights">
                      Highlights (one per line)
                    </Label>
                    <Textarea id="highlights" {...register("highlights")} />
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="specs">Specs (JSON format)</Label>
                    <Textarea
                      id="specs"
                      {...register("specs")}
                      placeholder='{"ram": "8GB", "storage": "256GB"}'
                    />
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="video_url">YouTube/Vimeo Review URL</Label>
                    <Input
                      id="video_url"
                      {...register("video_url")}
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" {...register("description")} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid content-start gap-2">
                      <Label htmlFor="source_url">Source URL</Label>
                      <Input id="source_url" {...register("source_url")} />
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor="source_site">Source Site</Label>
                      <Input id="source_site" {...register("source_site")} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid content-start gap-2">
                      <Label htmlFor="rating">Rating (from reviews)</Label>
                      <Input readOnly
                        id="rating"
                        type="number"
                        step="0.1"
                        {...register("rating")}
                      />
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor="reviews_count">Reviews count (read only)</Label>
                      <Input readOnly
                        id="reviews_count"
                        type="number"
                        {...register("reviews_count")}
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="featured"
                        checked={!!watchedFeatured}
                        onCheckedChange={(checked) =>
                          setValue("featured", !!checked)
                        }
                      />
                      <Label htmlFor="featured">Featured</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="in_stock"
                        checked={!!watchedInStock}
                        onCheckedChange={(checked) =>
                          setValue("in_stock", !!checked)
                        }
                      />
                      <Label htmlFor="in_stock">In Stock</Label>
                    </div>
                  </div>

                  {isAtLimit && !editingProduct && (
                    <div className="bg-destructive/10 p-3 rounded-md flex items-start gap-2 text-destructive text-sm">
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold">Product Limit Reached</p>
                        <p>
                          Your plan is limited to {productLimit} products.
                          Upgrade to add more.
                        </p>
                      </div>
                    </div>
                  )}

                </form>
              </div>
                  <div className="border-t bg-background px-6 py-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-muted-foreground">
                        {editingProduct
                          ? "Changes update the live product after save."
                          : "New product appears in catalog after save."}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleOpenChange(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit" form="product-editor"
                          disabled={
                            primaryImageUploading || galleryUploading || createMutation.isPending ||
                            updateMutation.isPending ||
                            (isAtLimit && !editingProduct)
                          }
                        >
                          {(createMutation.isPending ||
                            updateMutation.isPending) && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          {editingProduct ? "Update Product" : "Add Product"}
                        </Button>
                      </div>
                    </div>
                  </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {(search || selectedBrand !== "All" || selectedStore !== "All" || statusFilter !== "All") && <Button variant="link" onClick={() => {setSearch("");setSelectedBrand("All");setSelectedStore("All");setStatusFilter("All");setPage(1);}}>Clear filters</Button>}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              aria-label="Search products" placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" /> Filters
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Product Status</DropdownMenuLabel>
              <Select value={statusFilter} onValueChange={value => { setStatusFilter(value); setPage(1); }}>
                <SelectTrigger aria-label="Product status" className="border-none focus:ring-0">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Products</SelectItem>
                  <SelectItem value="featured">Featured Only</SelectItem>
                  <SelectItem value="instock">In Stock</SelectItem>
                  <SelectItem value="outofstock">Out of Stock</SelectItem>

                </SelectContent>
              </Select>
              {isPlatformAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter by Store</DropdownMenuLabel>
                  <Select
                    value={selectedStore}
                    onValueChange={value => { setSelectedStore(value); setPage(1); }}
                  >
                    <SelectTrigger aria-label="Filter by store" className="border-none focus:ring-0">
                      <SelectValue placeholder="All Stores" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Stores</SelectItem>
                      <SelectItem value="none">Platform Default</SelectItem>
                      {allStores?.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {selectedProducts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-primary/5 px-4 py-2 rounded-xl border border-primary/20 animate-in fade-in zoom-in duration-200">
            <span className="text-sm font-bold text-primary">
              {selectedProducts.length} selected
            </span>
            <div className="h-4 w-px bg-primary/20 mx-2" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" className="h-8 gap-2">
                  Bulk Actions <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem
                  onClick={() =>
                    bulkUpdateMutation.mutate({
                      ids: selectedProducts,
                      updates: { featured: true },
                    })
                  }
                >
                  <Star className="h-4 w-4 mr-2 text-yellow-500" /> Mark as
                  Featured
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    bulkUpdateMutation.mutate({
                      ids: selectedProducts,
                      updates: { in_stock: true },
                    })
                  }
                >
                  <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> Mark
                  In Stock
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    bulkUpdateMutation.mutate({
                      ids: selectedProducts,
                      updates: { in_stock: false },
                    })
                  }
                >
                  <XCircle className="h-4 w-4 mr-2 text-red-500" /> Mark Out of
                  Stock
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleBulkDelete}
                  className="text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Delete Selected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              size="sm"
              variant="ghost"
              className="h-8"
              onClick={() => setSelectedProducts([])}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Brand Menu */}
        <ScrollArea className="w-full whitespace-nowrap border rounded-md p-2">
          <div className="flex w-max space-x-2">
            <Button
              variant={selectedBrand === "All" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSelectedBrand("All"); setPage(1);
                setPage(1);
              }}
              className="rounded-full"
            >
              All
            </Button>
            {uniqueBrands.map((brand) => (
              <Button
                key={brand}
                variant={selectedBrand === brand ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedBrand(brand!); setPage(1);
                  setPage(1);
                }}
                className="rounded-full"
              >
                {brand}
              </Button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <Checkbox
                  checked={
                    selectedProducts.length === pagedProducts.length &&
                    pagedProducts.length > 0
                  }
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead
                className="w-[60px] cursor-pointer"
                onClick={() => handleSort("sn")}
              >
                S.N.{" "}
                {sortConfig.key === "sn" && (
                  <ArrowUpDown className="inline h-3 w-3 ml-1" />
                )}
              </TableHead>
              <TableHead>Image</TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("name")}
              >
                Name{" "}
                {sortConfig.key === "name" && (
                  <ArrowUpDown className="inline h-3 w-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("category")}
              >
                Category{" "}
                {sortConfig.key === "category" && (
                  <ArrowUpDown className="inline h-3 w-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("price")}
              >
                Price{" "}
                {sortConfig.key === "price" && (
                  <ArrowUpDown className="inline h-3 w-3 ml-1" />
                )}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("brand")}
              >
                Brand{" "}
                {sortConfig.key === "brand" && (
                  <ArrowUpDown className="inline h-3 w-3 ml-1" />
                )}
              </TableHead>
              {isPlatformAdmin && <TableHead>Store</TableHead>}
              <TableHead>Link</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={isPlatformAdmin ? 9 : 8}
                  className="text-center h-24"
                >
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isPlatformAdmin ? 9 : 8}
                  className="text-center h-24"
                >
                  No products found.
                </TableCell>
              </TableRow>
            ) : (
              pagedProducts.map((product, idx) => {
                const duplicateGroup = duplicateByPrimaryId.get(product.id);
                const prev = idx > 0 ? pagedProducts[idx - 1] : null;
                const showBrandHeader =
                  !prev || (prev.brand || "") !== (product.brand || "");
                return (
                  <Fragment key={product.id}>
                    {showBrandHeader && sortConfig.key === "brand" && (
                      <TableRow>
                        <TableCell
                          colSpan={isPlatformAdmin ? 9 : 8}
                          className="bg-secondary/40 font-semibold"
                        >
                          {(product.brand || "Unknown").toUpperCase()}
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow
                      className={cn(
                        selectedProducts.includes(product.id) && "bg-primary/5",
                      )}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedProducts.includes(product.id)}
                          onCheckedChange={() =>
                            toggleProductSelection(product.id)
                          }
                        />
                      </TableCell>
                      <TableCell className="font-medium text-muted-foreground">
                        {startIndex + idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="relative group/img">
                          <img
                            src={product.image || "/default-product.svg"}
                            alt={product.name}
                            className="h-10 w-10 object-cover rounded shadow-sm"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = "/default-product.svg";
                            }}
                          />
                          {product.featured && (
                            <div className="absolute -top-1 -right-1 bg-yellow-400 text-white rounded-full p-0.5 shadow-sm">
                              <Star className="h-2 w-2 fill-current" />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span className="truncate max-w-[200px]">
                            {product.name}
                          </span>
                          <div className="flex gap-1 mt-1">
                            {product.in_stock === false ? (
                              <Badge
                                variant="destructive"
                                className="text-[9px] h-4 px-1 uppercase"
                              >
                                Out of Stock
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[9px] h-4 px-1 uppercase text-green-600 border-green-200 bg-green-50"
                              >
                                In Stock
                              </Badge>
                            )}
                            {product.featured && (
                              <Badge
                                variant="outline"
                                className="text-[9px] h-4 px-1 uppercase text-yellow-600 border-yellow-200 bg-yellow-50"
                              >
                                Featured
                              </Badge>
                            )}
                            {duplicateGroup &&
                              duplicateGroup.duplicates.length > 0 && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] h-4 px-1 uppercase text-amber-700 border-amber-300 bg-amber-50"
                                >
                                  +{duplicateGroup.duplicates.length} duplicate
                                  {duplicateGroup.duplicates.length === 1
                                    ? ""
                                    : "s"}
                                </Badge>
                              )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {product.category}
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-primary">
                          {formatNprPrice(Number(product.price_value || 0))}
                        </div>
                        {duplicateGroup?.hasPriceConflict && (
                          <div className="mt-1 text-[10px] font-medium text-destructive">
                            Conflict: {formatNprPrice(duplicateGroup.prices[0])}
                            –{formatNprPrice(duplicateGroup.prices.at(-1) || 0)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {product.brand || "-"}
                      </TableCell>
                      {isPlatformAdmin && (
                        <TableCell>
                          {product.store_id ? (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge
                                    variant="outline"
                                    className="bg-blue-50 text-blue-700 border-blue-100 max-w-[120px] truncate cursor-help"
                                  >
                                    <Store className="h-3 w-3 mr-1" />
                                    {allStores?.find(
                                      (s: { id: string; name: string }) =>
                                        s.id === product.store_id,
                                    )?.name || "Store"}
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Managed by{" "}
                                  {allStores?.find(
                                    (s: { id: string; name: string }) =>
                                      s.id === product.store_id,
                                  )?.name || "Store"}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-muted-foreground italic bg-muted border-border"
                            >
                              Platform
                            </Badge>
                          )}
                        </TableCell>
                      )}
                      <TableCell>
                        <a
                          href={`/product/${encodeURIComponent(product.slug)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          View <ExternalLink className="h-3 w-3" />
                        </a>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Actions for ${product.name}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Quick Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              disabled={!canEdit} onClick={() => handleEdit(product)}
                            >
                              <Pencil className="h-4 w-4 mr-2" /> Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                bulkUpdateMutation.mutate({
                                  ids: [product.id],
                                  updates: { featured: !product.featured },
                                })
                              }
                            >
                              <Star
                                className={cn(
                                  "h-4 w-4 mr-2",
                                  product.featured &&
                                    "fill-yellow-400 text-yellow-400",
                                )}
                              />
                              {product.featured
                                ? "Unfeature"
                                : "Mark as Featured"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                bulkUpdateMutation.mutate({
                                  ids: [product.id],
                                  updates: { in_stock: !product.in_stock },
                                })
                              }
                            >
                              <Package
                                className={cn(
                                  "h-4 w-4 mr-2",
                                  product.in_stock
                                    ? "text-red-500"
                                    : "text-green-500",
                                )}
                              />
                              {product.in_stock
                                ? "Mark Out of Stock"
                                : "Mark In Stock"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                              <a
                                href={`/product/${encodeURIComponent(product.slug)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" /> View
                                Live
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              disabled={!canDelete} onClick={() => {
                                if (confirm(`Delete ${product.name}? Products used in orders or repairs cannot be deleted.`))
                                  deleteMutation.mutate(product.id);
                              }}
                              className="text-red-600 focus:text-red-600 focus:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Delete Product
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  </Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="text-sm text-muted-foreground">
            Showing {totalProducts ? startIndex + 1 : 0}–{Math.min(startIndex + pagedProducts.length, totalProducts)} of {totalProducts}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isFetching || currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <div className="text-sm font-medium">
              Page {currentPage} / {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={isFetching || currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductManager;
