from pathlib import Path
p=Path('src/pages/admin/ProductManager.tsx');s=p.read_text()
s=s.replace('import { Fragment, useMemo, useState }', 'import { Fragment, useMemo, useState, useEffect, useRef }')
s=s.replace('import { useAuth }', 'import { usePermissions } from "@/hooks/usePermissions";\nimport { buildProductPayload, productSortColumn, escapeProductSearch, assertAffectedProducts } from "@/lib/productEditor";\nimport { useAuth }')
s=s.replace('  created_at: string;','  created_at: string;\n  updated_at?: string;')
s=s.replace('  const pageSize = 54;', '  const pageSize = 30;\n  const [debouncedSearch, setDebouncedSearch] = useState("");\n  const [saveError, setSaveError] = useState("");\n  const creationId = useRef(crypto.randomUUID());\n  const baseline = useRef("");\n  useEffect(() => { const timer = setTimeout(() => { setPage(1); setSelectedProducts([]); setDebouncedSearch(search); }, 250); return () => clearTimeout(timer); }, [search]);')
s=s.replace('const { register, handleSubmit, reset, setValue, watch } =','const { register, handleSubmit, reset, setValue, watch, getValues } =')
s=s.replace('        featured: false,\n        in_stock: true,', '        name: "", price: "", category: "Smartphones", brand: "", image: "", description: "", store_id: "",\n        featured: false,\n        in_stock: false,',1)
s=s.replace('source_site: "gadgetbytenepal.com"','source_site: ""')
s=s.replace('  const { user, role } = useAuth();','  const { user, role } = useAuth();\n  const { hasPermission } = usePermissions();\n  const canCreate = hasPermission("products", "create"), canEdit = hasPermission("products", "edit"), canDelete = hasPermission("products", "delete");')
start=s.index('  const {\n    data: products,');end=s.index('\n  const createMutation',start)
s=s[:start]+'''  const { data: productPage, isLoading, isFetching, error: productsError, refetch: refreshProducts } = useQuery({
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
''' +s[end:]
# Replace create payload construction, keep package enforcement.
start=s.index('      const images = parseList(values.images',s.index('const createMutation'))
end=s.index('\n    },\n    onSuccess:',start)
s=s[:start]+'''      if (!canCreate) throw new Error("You do not have permission to create products.");
      if (isStoreAdmin && (!targetStoreId || !storeIds.includes(targetStoreId))) throw new Error("Choose one of your stores.");
      const payload = buildProductPayload(values);
      const { data, error } = await supabase.from("products").insert({ ...payload, id: creationId.current }).select("id").single();
      if (error || !data) throw new Error(error?.message || "The new product could not be confirmed. Refresh the catalog before retrying.");''' + s[end:]
start=s.index('      if (!editingProduct) throw', s.index('const updateMutation'))
end=s.index('\n    },\n    onSuccess:',start)
s=s[:start]+'''      if (!editingProduct || !canEdit) throw new Error("You do not have permission to edit this product.");
      const payload = buildProductPayload(values);
      if (isStoreAdmin && (!payload.store_id || !storeIds.includes(payload.store_id))) throw new Error("Choose one of your stores.");
      let request = supabase.from("products").update({ ...payload, ...(editingProduct.video_url && !values.video_url.trim() ? {video_url: null} : {}) }).eq("id", editingProduct.id);
      if (editingProduct.updated_at) request = request.eq("updated_at", editingProduct.updated_at);
      const { data, error } = await request.select("id").single();
      if (error || !data) throw new Error(error?.code === "PGRST116" ? "This product changed or access was removed. Your draft is preserved. Close and reopen the product to load its current version." : error?.message || "The update could not be confirmed.");''' +s[end:]
# Central invalidation existing repeated calls.
s=s.replace('queryClient.invalidateQueries({ queryKey: ["products"] });','invalidateProducts();')
s=s.replace('toast.error("Error creating product", { description: error.message });','setSaveError(error.message); toast.error("Error creating product", { description: error.message });')
s=s.replace('toast.error("Error updating product", { description: error.message });','setSaveError(error.message); toast.error("Error updating product", { description: error.message });')
s=s.replace('const { error } = await supabase.from("products").delete().eq("id", id);\n      if (error) throw error;', 'if (!canDelete) throw new Error("Product deletion permission required.");\n      const { data, error } = await supabase.from("products").delete().eq("id", id).select("id");\n      if (error) throw error;\n      assertAffectedProducts(data, [id]);')
s=s.replace('const { error } = await supabase\n        .from("products")\n        .update(updates)\n        .in("id", ids);\n      if (error) throw error;', 'if (!canEdit) throw new Error("Product edit permission required.");\n      const { data, error } = await supabase.from("products").update(updates).in("id", ids).select("id");\n      if (error) throw error;\n      assertAffectedProducts(data, ids);')
s=s.replace('  const handleBulkDelete = async () => {','  const handleBulkDelete = async () => {\n    if (!canDelete) return toast.error("Product deletion permission required.");')
s=s.replace('const { error } = await supabase\n        .from("products")\n        .delete()\n        .in("id", selectedProducts);\n      if (error) throw error;', 'const { data, error } = await supabase.from("products").delete().in("id", selectedProducts).select("id");\n      if (error) throw error;\n      assertAffectedProducts(data, selectedProducts);')
start=s.index('    const primaryImage =',s.index('  const onSubmit ='))
end=s.index('\n  const importMutation',start)
s=s[:start]+'''    if (createMutation.isPending || updateMutation.isPending) return;
    setSaveError("");
    try { buildProductPayload(values); } catch (error) { setSaveError(error instanceof Error ? error.message : "Check the product details."); return; }
    if (editingProduct) updateMutation.mutate(values);
    else createMutation.mutate(values);
  };
''' +s[end:]
s=s.replace('  const handleEdit = (product: DBProduct) => {','  const handleEdit = (product: DBProduct) => {\n    if (!canEdit) return;\n    setSaveError("");')
s=s.replace('    setIsOpen(true);\n  };\n\n  const handleOpenChange', '    reset(getValues());\n    baseline.current = JSON.stringify(getValues());\n    setIsOpen(true);\n  };\n\n  const handleOpenChange')
s=s.replace('  const handleOpenChange = (open: boolean) => {\n    setIsOpen(open);', '''  const handleOpenChange = (open: boolean) => {
    if (createMutation.isPending || updateMutation.isPending) return;
    if (!open && JSON.stringify(getValues()) !== baseline.current && !confirm("Discard unsaved product changes?")) return;
    if (open && !editingProduct) { creationId.current = crypto.randomUUID(); baseline.current = JSON.stringify(getValues()); }
    setSaveError("");
    setIsOpen(open);''')
s=s.replace('        in_stock: true,','        in_stock: false,')
s=s.replace('    setValue("in_stock", product.in_stock !== false);','    setValue("in_stock", product.in_stock === true);')
s=s.replace('new Set((products || []).map((p) => p.brand).filter(Boolean))','new Set([...catalogBrands.map(b => b.name), ...(products || []).map(p => p.brand)].filter(Boolean))')
s=s.replace('    setSortConfig((current)', '    setPage(1);\n    setSortConfig((current)')
start=s.index('  const filteredProducts = visibleProducts');end=s.index('\n  if (isLoading)',start)
s=s[:start]+'''  const filteredProducts = products ?? [];
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));
  const currentPage = page;
  const startIndex = (page - 1) * pageSize;
  const pagedProducts = filteredProducts;
''' +s[end:]
# Keep filters mounted during loading; disable pagination while pending.
s=s.replace('  if (isLoading) {','  if (isLoading && !search && page === 1 && selectedBrand === "All" && selectedStore === "All" && statusFilter === "All") {',1)
s=s.replace('  if (productsError || !products) {','  if (productsError) {',1)
s=s.replace('onClick={() => window.location.reload()}', 'onClick={() => void refreshProducts()}')
# Reorganize toolbar and remove destructive duplicate automation from UI.
s=s.replace('<h1 className="text-3xl font-bold tracking-tight">Products</h1>', '<div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Catalog management</p><h1 className="text-3xl font-bold tracking-tight">Products</h1><p className="mt-1 text-sm text-muted-foreground">{totalProducts.toLocaleString()} matching products · edit details, pricing and availability.</p></div>')
marker='        <div className="flex flex-wrap items-center gap-2">\n          {isPlatformAdmin && ('
s=s.replace(marker,'        <div className="flex flex-wrap items-center gap-2">\n          {role === "suadmin" && <details className="relative"><summary className="cursor-pointer rounded-md border px-4 py-2 text-sm">Import & maintenance</summary><div className="absolute right-0 top-full z-20 mt-2 flex w-80 max-w-[85vw] flex-wrap gap-2 rounded-lg border bg-background p-4 shadow-lg">\n          {isPlatformAdmin && (',1)
start=s.index('          <Button\n            variant="outline"\n            className="gap-2 text-red-500 hover:text-red-600"\n            onClick={handleRemoveDuplicates}')
end=s.index('          <Dialog open={isOpen}',start)
s=s[:start]+'          </div></details>}\n\n'+s[end:]
s=s.replace('<Button className="gap-2">\n                <Plus', '<Button className="gap-2" disabled={!canCreate}>\n                <Plus',1)
s=s.replace('<ScrollArea className="max-h-[calc(92vh-92px)] px-6">','<div className="max-h-[calc(92vh-92px)] overflow-y-auto px-6">')
s=s.replace('              </ScrollArea>\n            </DialogContent>\n          </Dialog>', '              </div>\n            </DialogContent>\n          </Dialog>')
s=s.replace('                  {/* Master Catalog Auto-Fill */}', '                  {saveError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{saveError}</p>}\n                  <h3 className="border-b pb-2 font-semibold">Product details</h3>\n                  {/* Master Catalog Auto-Fill */}')
s=s.replace('                  <div className="grid gap-2">\n                    <Label htmlFor="highlights">','                  <h3 className="border-b pb-2 pt-4 font-semibold">Description & specifications</h3>\n                  <div className="grid gap-2">\n                    <Label htmlFor="highlights">')
s=s.replace('{...register("name", { required: true })}', 'required {...register("name")}')
s=s.replace('{...register("price", { required: true })}', 'required {...register("price")}')
s=s.replace('<Input\n                        id="rating"', '<Input readOnly\n                        id="rating"')
s=s.replace('<Input\n                        id="reviews_count"', '<Input readOnly\n                        id="reviews_count"')
s=s.replace('<Label htmlFor="rating">Rating</Label>', '<Label htmlFor="rating">Rating (from reviews)</Label>')
s=s.replace('<Label htmlFor="reviews_count">Reviews Count</Label>', '<Label htmlFor="reviews_count">Reviews count (read only)</Label>')
# Remove misleading duplicate summary/filter on paginated results.
start=s.index('      {(duplicateRows > 0 || priceConflictGroups > 0) && (');end=s.index('      <div className="flex flex-col md:flex-row',start);s=s[:start]+s[end:]
s=s.replace('              placeholder="Search products..."','              aria-label="Search products" placeholder="Search products..."')
s=s.replace('onValueChange={setStatusFilter}', 'onValueChange={value => { setStatusFilter(value); setPage(1); }}')
s=s.replace('onValueChange={setSelectedStore}', 'onValueChange={value => { setSelectedStore(value); setPage(1); }}')
s=s.replace('                  <SelectItem value="duplicates">Duplicate Models</SelectItem>\n                  <SelectItem value="priceconflict">Price Conflicts</SelectItem>','')
s=s.replace('setSelectedBrand("All")','(setSelectedBrand("All"), setPage(1))').replace('setSelectedBrand(brand!)','(setSelectedBrand(brand!), setPage(1))').replace('setSelectedBrand(brand as string)','(setSelectedBrand(brand as string), setPage(1))')
s=s.replace('          <div className="flex items-center gap-2 bg-primary/5', '          <div className="flex flex-wrap items-center gap-2 bg-primary/5')
s=s.replace('disabled={currentPage <= 1}', 'disabled={isFetching || currentPage <= 1}').replace('disabled={currentPage >= totalPages}', 'disabled={isFetching || currentPage >= totalPages}')
s=s.replace('Showing {startIndex + 1}-\n            {Math.min(startIndex + pageSize, filteredProducts.length)} of{" "}\n            {filteredProducts.length}', 'Showing {totalProducts ? startIndex + 1 : 0}–{Math.min(startIndex + pagedProducts.length, totalProducts)} of {totalProducts}')
s=s.replace('      <div className="border rounded-md">','      <div className="min-w-0 overflow-hidden rounded-lg border">')
s=s.replace('        <div className="flex items-center justify-between p-3">','        <div className="flex flex-wrap items-center justify-between gap-3 p-3">')
s=s.replace('className="h-8 w-8"\n                            >','className="h-8 w-8"\n                              aria-label={`Actions for ${product.name}`}\n                            >')
s=s.replace('onClick={() => handleEdit(product)}','disabled={!canEdit} onClick={() => handleEdit(product)}')
s=s.replace('onClick={() => {\n                                if (confirm("Are you sure?"))','disabled={!canDelete} onClick={() => {\n                                if (confirm(`Delete ${product.name}? Products used in orders or repairs cannot be deleted.`))')
s=s.replace('href={`/product/${product.slug}`}', 'href={`/product/${encodeURIComponent(product.slug)}`}')
s=s.replace('toast.success("Catalog exported successfully");','URL.revokeObjectURL(url);\n    toast.success("Current page exported successfully");')
p.write_text(s)
