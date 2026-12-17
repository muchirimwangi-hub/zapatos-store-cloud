"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, X, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export function ProductForm({ 
  productId, 
  initialData, 
  isEmployee = false 
}: { 
  productId?: string, 
  initialData?: any, 
  isEmployee?: boolean 
}) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [name, setName] = useState(initialData?.name || "");
  const [category, setCategory] = useState(initialData?.category || "Men");
  const [description, setDescription] = useState(initialData?.description || "");
  const [isActive, setIsActive] = useState<boolean>(initialData?.is_active ?? true);
  const [images, setImages] = useState<string[]>(initialData?.images || []);
  const [deletedVariantIds, setDeletedVariantIds] = useState<string[]>([]);
  
  // Stores label, physical stock_quantity, and bundle_parent_id for component -> parent MIN calculation
  const [bundleParents, setBundleParents] = useState<
    { id: string; label: string; stock_quantity: number; bundle_parent_id: string | null }[]
  >([]);
  const [derivedStockByParentId, setDerivedStockByParentId] = useState(
  () => new Map<string, number>()
);

  useEffect(() => {
    const fetchBundleParents = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('products')
        .select('id, name, product_variants(id, sku, attributes, stock_quantity, bundle_parent_id)');

      if (!data) return;

      const allRows = data.flatMap((p) =>
        (p.product_variants || []).map((pv: any) => ({
          id: pv.id,
          label: `${p.name} - ${pv.attributes ? Object.values(pv.attributes).join(' / ') : pv.sku}`,
          stock_quantity: Number(pv.stock_quantity) || 0,
          bundle_parent_id: pv.bundle_parent_id || null,
        }))
      );
      setBundleParents(allRows);

      const childrenMap = new Map<string, number[]>();
      for (const row of allRows) {
        if (!row.bundle_parent_id) continue;
        const list = childrenMap.get(row.bundle_parent_id) || [];
        list.push(row.stock_quantity);
        childrenMap.set(row.bundle_parent_id, list);
      }

      const derived = new Map<string, number>();
      for (const [parentId, stocks] of childrenMap.entries()) {
        if (stocks.length >= 2) {
          derived.set(parentId, Math.max(0, Math.min(...stocks)));
        }
      }
      setDerivedStockByParentId(derived);
    };
    fetchBundleParents();
  }, []);

  const [optionKeys, setOptionKeys] = useState<string[]>(
    initialData?.product_variants?.[0]?.attributes 
      ? Object.keys(initialData.product_variants[0].attributes) 
      : ["Size", "Color"]
  );

  const [variants, setVariants] = useState(initialData?.product_variants?.map((v: any) => ({
    id: v.id || undefined,
    sku: v.sku || undefined,
    attributes: v.attributes || {},
    stock_quantity: v.stock_quantity || 0,
    price: v.price || 0,
    compare_at_price: v.compare_at_price || 0,
    weight_kg: v.weight_kg || 0,
    image_url: v.image_url || "",
    bundle_parent_id: v.bundle_parent_id || "",
    searchQuery: "" 
  })) || []);

  const [variantFilter, setVariantFilter] = useState("");
  const [bulkFindValue, setBulkFindValue] = useState("");
  const [bulkReplaceValue, setBulkReplaceValue] = useState("");

  const isVideo = (url: string) => {
    return /\.(mp4|webm|ogg|mov)$/i.test(url);
  };

  const uniqueAttributeValues = Array.from(
    new Set(
      variants.flatMap((v: any) => Object.values(v.attributes).map((val: any) => String(val).trim()))
    )
  ).filter(Boolean) as string[];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsUploading(true);
    const supabase = createClient();
    const newImageUrls = [...images];
    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    for (const file of Array.from(e.target.files)) {
      if (file.size > MAX_FILE_SIZE) {
        alert(`File "${file.name}" is too large. Max 10MB.`);
        continue;
      }
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `products/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('product-images').upload(filePath, file);

      if (uploadError) {
        alert(`Failed to upload "${file.name}": ${uploadError.message}`);
      } else {
        const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
        newImageUrls.push(data.publicUrl);
      }
    }
    setImages(newImageUrls);
    setIsUploading(false);
    e.target.value = "";
  };

  const addOptionKey = () => setOptionKeys([...optionKeys, `Option ${optionKeys.length + 1}`]);
  const removeOptionKey = (index: number) => {
    const newKeys = optionKeys.filter((_, i) => i !== index);
    setOptionKeys(newKeys);
    const newVariants = variants.map((v: any) => {
      const newAttrs = { ...v.attributes };
      delete newAttrs[optionKeys[index]];
      return { ...v, attributes: newAttrs };
    });
    setVariants(newVariants);
  };

  const updateVariantAttribute = (vIndex: number, key: string, value: string) => {
    const newVariants = [...variants];
    newVariants[vIndex].attributes = { ...newVariants[vIndex].attributes, [key]: value };
    setVariants(newVariants);
  };

  const handleBulkRenameValue = () => {
    const findTrimmed = bulkFindValue.trim();
    const replaceTrimmed = bulkReplaceValue.trim();
    if (!findTrimmed || !replaceTrimmed) return;

    let updatedCount = 0;
    const nextVariants = variants.map((v: any) => {
      let rowChanged = false;
      const nextAttrs: Record<string, string> = { ...v.attributes };
      Object.keys(nextAttrs).forEach((k) => {
        if (String(nextAttrs[k]).trim() === findTrimmed) {
          nextAttrs[k] = replaceTrimmed;
          rowChanged = true;
        }
      });
      if (rowChanged) updatedCount += 1;
      return rowChanged ? { ...v, attributes: nextAttrs } : v;
    });

    if (updatedCount === 0) {
      alert(`No variant rows matched "${findTrimmed}".`);
      return;
    }

    setVariants(nextVariants);
    if (variantFilter === findTrimmed) setVariantFilter(replaceTrimmed);
    setBulkFindValue("");
    setBulkReplaceValue("");
  };

  const handleRemoveVariantRow = (indexToRemove: number) => {
    const target = variants[indexToRemove];
    if (target?.id) {
      setDeletedVariantIds((prev) => [...prev, target.id]);
    }
    setVariants(variants.filter((_: any, idx: number) => idx !== indexToRemove));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEmployee) return; 
    setIsSaving(true);
    const supabase = createClient();
    const generatedSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const basePrice = variants.length > 0 ? parseFloat(variants[0].price) || 0 : 0;

    const productPayload = {
      name,
      slug: generatedSlug,
      price: basePrice,
      category,
      description,
      images,
      is_active: isActive,
    };

    const { data: parent, error: pErr } = productId
      ? await supabase
          .from("products")
          .update(productPayload)
          .eq("id", productId)
          .select()
          .single()
      : await supabase
          .from("products")
          .insert(productPayload)
          .select()
          .single();

    if (pErr || !parent) {
      alert(`Failed to save product record: ${pErr?.message || "Database rejected update."}`);
      setIsSaving(false);
      return;
    }

    // 1. Delete only variants explicitly removed by clicking the trash icon
    if (deletedVariantIds.length > 0) {
      const { error: delErr } = await supabase
        .from("product_variants")
        .delete()
        .in("id", deletedVariantIds);

      if (delErr) {
        alert(
          `Note: One or more removed variants are tied to historical customer orders and could not be deleted (${delErr.message}). Your other changes will still be saved.`
        );
      }
    }

    // 2. Update existing variants in place and verify row update succeeded
    // Skip overwriting stock_quantity on derived bundle parent rows (computed from children MIN)
    const existingVariants = variants.filter((v: any) => Boolean(v.id));
    for (const v of existingVariants) {
      const isDerivedParent = Boolean(v.id && derivedStockByParentId.has(v.id));
      const updatePayload: Record<string, any> = {
        attributes: v.attributes,
        image_url: v.image_url || "",
        price: parseFloat(v.price) || 0,
        compare_at_price: parseFloat(v.compare_at_price) || 0,
        weight_kg: parseFloat(v.weight_kg) || 0,
        bundle_parent_id: v.bundle_parent_id || null,
      };
      if (!isDerivedParent) {
        updatePayload.stock_quantity = parseInt(v.stock_quantity) || 0;
      }

      const { data: updatedRows, error: updErr } = await supabase
        .from("product_variants")
        .update(updatePayload)
        .eq("id", v.id)
        .select("id");

      if (updErr || !updatedRows || updatedRows.length === 0) {
        alert(
          `Database blocked variant update: ${
            updErr?.message || "Check UPDATE RLS policy on product_variants."
          }`
        );
        setIsSaving(false);
        return;
      }
    }

    // 3. Insert newly appended variants
    const newVariants = variants.filter((v: any) => !v.id);
    if (newVariants.length > 0) {
      const formattedNewVariants = newVariants.map((v: any) => {
        const attrString = Object.values(v.attributes).join("-");
        const randomSuffix = Math.random().toString(36).substring(2, 6);
        const skuCode = `${generatedSlug}-${attrString}-${randomSuffix}`.toLowerCase().replace(/[^a-z0-9-]/g, "");

        return {
          product_id: parent.id,
          sku: skuCode,
          attributes: v.attributes,
          stock_quantity: parseInt(v.stock_quantity) || 0,
          image_url: v.image_url || "",
          price: parseFloat(v.price) || 0,
          compare_at_price: parseFloat(v.compare_at_price) || 0,
          weight_kg: parseFloat(v.weight_kg) || 0,
          bundle_parent_id: v.bundle_parent_id || null,
        };
      });

      const { error: insErr } = await supabase
        .from("product_variants")
        .insert(formattedNewVariants);

      if (insErr) {
        alert(`Failed to add new variants: ${insErr.message}`);
        setIsSaving(false);
        return;
      }
    }

    setIsSaving(false);
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 sm:space-y-8 p-4 sm:p-8 max-w-5xl mx-auto border border-zinc-200 shadow-sm bg-white text-zinc-900">

      {isEmployee && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 sm:p-4 flex items-center gap-3 text-xs sm:text-sm font-bold tracking-wider uppercase rounded-none">
          <Lock className="w-5 h-5 shrink-0" />
          Read-Only Mode: You are viewing this record as an employee. Modifications are disabled.
        </div>
      )}

      {/* SECTION 1: IDENTITY */}
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-100 pb-2">
          <h2 className="text-lg font-bold text-zinc-900">Identity</h2>
          <select 
            disabled={isEmployee}
            className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-widest rounded-none outline-none ${isActive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-zinc-100 text-zinc-600 border-zinc-200'} ${isEmployee ? 'opacity-60 cursor-not-allowed' : ''}`} 
            value={isActive ? "true" : "false"} 
            onChange={e => setIsActive(e.target.value === "true")}
          >
            <option value="true" className="bg-white text-zinc-900">Live (Active)</option>
            <option value="false" className="bg-white text-zinc-900">Hidden (Draft)</option>
          </select>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <Input
            disabled={isEmployee}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Product Name"
            className="rounded-none h-11 bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 disabled:opacity-60"
            required
          />
          <select
            disabled={isEmployee}
            className="border border-zinc-200 px-3 rounded-none h-11 bg-white text-zinc-900 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="Men" className="bg-white text-zinc-900">Men</option>
            <option value="Women" className="bg-white text-zinc-900">Women</option>
            <option value="Unisex" className="bg-white text-zinc-900">Unisex</option>
          </select>
        </div>
        <textarea
          disabled={isEmployee}
          className="w-full p-3 border border-zinc-200 rounded-none min-h-[100px] bg-white text-zinc-900 placeholder:text-zinc-400 text-sm outline-none focus:border-black disabled:opacity-60 disabled:bg-zinc-50"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Description..."
        />
      </div>

      {/* SECTION 2: DIRECT MEDIA UPLOAD */}
      <div className="space-y-4 p-4 border border-zinc-200 bg-zinc-50 text-zinc-900 rounded-none">
        <h2 className="text-lg font-bold text-zinc-900">2. Upload Media</h2>
        
        {!isEmployee && (
          <>
            <p className="text-xs text-zinc-500 font-mono -mt-2">Supports Images & Short Videos (Max 10MB per file)</p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <Input
                type="file"
                multiple
                accept="image/*, video/mp4, video/quicktime, video/webm"
                onChange={handleImageUpload}
                disabled={isUploading}
                className="w-full sm:max-w-xs cursor-pointer rounded-none bg-white text-zinc-900 border-zinc-200"
              />
              {isUploading && <span className="text-xs font-mono text-zinc-500 animate-pulse">Uploading to Database...</span>}
            </div>
          </>
        )}
        
        {images.length > 0 ? (
          <div className="flex flex-wrap gap-3 sm:gap-4 mt-4 pt-4 border-t border-zinc-200">
            {images.filter(Boolean).map((img, i) => (
              <div key={i} className="relative w-20 h-24 border border-zinc-200 rounded-none overflow-hidden group bg-black shadow-sm">
                
                {isVideo(img) ? (
                  <video src={img} className="w-full h-full object-cover opacity-90" autoPlay muted loop playsInline />
                ) : (
                  <img src={img} alt={`Upload ${i}`} className="w-full h-full object-cover" />
                )}

                {!isEmployee && (
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-none p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-10"
                    aria-label="Remove media"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          isEmployee && <p className="text-sm font-mono text-zinc-400">No media attached to this product.</p>
        )}
      </div>

      {/* SECTION 3: DYNAMIC VARIANT BUILDER */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2">
          <h2 className="text-lg font-bold text-zinc-900">3. Variant Matrix</h2>
          {!isEmployee && (
            <Button type="button" variant="outline" size="sm" onClick={addOptionKey} className="rounded-none h-8 text-[10px] uppercase font-bold tracking-widest bg-white text-zinc-900 border-zinc-300">
              <Plus className="w-3.5 h-3.5 mr-1"/> Add Attribute Column
            </Button>
          )}
        </div>

        <div className="flex gap-2 flex-wrap mb-4">
          {optionKeys.map((key, i) => (
            <div key={i} className={`flex items-center border border-zinc-200 rounded-none overflow-hidden max-w-[160px] shadow-sm ${isEmployee ? 'opacity-70' : ''}`}>
              <Input
                disabled={isEmployee}
                className="border-0 h-8 text-xs font-bold uppercase tracking-wider bg-zinc-100 text-zinc-900 rounded-none disabled:cursor-not-allowed"
                value={key}
                onChange={e => {
                  const newKeys = [...optionKeys]; newKeys[i] = e.target.value; setOptionKeys(newKeys);
                }}
              />
              {!isEmployee && (
                <button type="button" onClick={() => removeOptionKey(i)} className="px-2 h-8 bg-zinc-100 text-zinc-500 hover:text-red-500 hover:bg-red-50 transition-colors">
                  <X className="w-3 h-3"/>
                </button>
              )}
            </div>
          ))}
        </div>

        {variants.length > 0 && uniqueAttributeValues.length > 0 && (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-zinc-50 p-3 border border-zinc-200 mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500 shrink-0">Filter View:</span>
              <select
                className="flex-1 md:flex-none h-8 px-2 border border-zinc-200 text-xs font-bold bg-white text-zinc-900 rounded-none outline-none focus:border-black cursor-pointer"
                value={variantFilter}
                onChange={(e) => setVariantFilter(e.target.value)}
              >
                <option value="" className="bg-white text-zinc-900">Show All Variants</option>
                {uniqueAttributeValues.map((val: string) => (
                  <option key={val} value={val} className="bg-white text-zinc-900">Only show: {val}</option>
                ))}
              </select>
            </div>

            {!isEmployee && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Bulk Rename:</span>
                <select
                  value={bulkFindValue}
                  onChange={(e) => setBulkFindValue(e.target.value)}
                  className="h-8 px-2 border border-zinc-200 text-xs bg-white text-zinc-900 rounded-none outline-none focus:border-black"
                >
                  <option value="" className="bg-white text-zinc-900">Select value...</option>
                  {uniqueAttributeValues.map((val: string) => (
                    <option key={val} value={val} className="bg-white text-zinc-900">{val}</option>
                  ))}
                </select>
                <Input
                  value={bulkReplaceValue}
                  onChange={(e) => setBulkReplaceValue(e.target.value)}
                  placeholder="New name..."
                  className="h-8 w-full sm:w-36 text-xs rounded-none bg-white text-zinc-900 placeholder:text-zinc-400 border-zinc-200"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleBulkRenameValue}
                  disabled={!bulkFindValue || !bulkReplaceValue.trim()}
                  className="h-8 px-3 text-[10px] font-mono uppercase font-bold rounded-none bg-white text-zinc-900 border-black hover:bg-black hover:text-white"
                >
                  Rename All
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3 md:space-y-2">
          {variants.map((v: any, i: number) => {
            if (variantFilter) {
              const rowValues = Object.values(v.attributes).map(val => String(val).trim());
              if (!rowValues.includes(variantFilter)) return null;
            }

            const isDerivedParent = Boolean(v.id && derivedStockByParentId.has(v.id));

            return (
              <div
                key={v.id || `new-${i}`}
                className={`grid grid-cols-2 gap-2.5 md:flex md:flex-wrap md:gap-2 border border-zinc-200 p-3 md:p-2 md:pl-3 md:items-center bg-zinc-50 rounded-none relative ${isEmployee ? 'opacity-80' : 'group hover:border-zinc-400 transition-colors'}`}
              >
                {optionKeys.map(key => (
                  <div key={key} className="min-w-0">
                    <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5 truncate">{key}</span>
                    <Input
                      disabled={isEmployee}
                      className="w-full md:w-24 placeholder:text-zinc-300 rounded-none h-9 text-xs bg-white text-zinc-900 border-zinc-200 disabled:cursor-not-allowed"
                      placeholder={key}
                      value={v.attributes[key] || ""}
                      onChange={e => updateVariantAttribute(i, key, e.target.value)}
                    />
                  </div>
                ))}
                
                {/* Stock Quantity: components are editable; bundle parents show read-only MIN */}
                <div className="min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">
                    Stock Qty{isDerivedParent ? " (MIN)" : ""}
                  </span>
                  <Input 
                    disabled={isEmployee || isDerivedParent} 
                    className={`w-full md:w-16 rounded-none h-9 text-xs font-mono bg-white text-zinc-900 border-zinc-200 disabled:cursor-not-allowed ${
                      isDerivedParent ? 'font-bold text-green-700 bg-green-50/50 border-green-200' : ''
                    }`} 
                    type="number" 
                    placeholder="Qty" 
                    title={
                      isDerivedParent
                        ? "Auto-calculated MIN of linked components (edit Jacket/Jogger stock instead)"
                        : v.bundle_parent_id
                          ? "Component physical stock (feeds parent Tracksuit MIN)"
                          : "Stock Quantity"
                    }
                    value={isDerivedParent ? (derivedStockByParentId.get(v.id) ?? 0) : v.stock_quantity} 
                    onChange={e => { 
                      if (!isDerivedParent) {
                        const nv = [...variants]; 
                        nv[i].stock_quantity = e.target.value; 
                        setVariants(nv); 
                      }
                    }} 
                  />
                </div>
                
                {/* Compare-at Price */}
                <div className="min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">Orig. KES</span>
                  <Input
                    disabled={isEmployee}
                    className="w-full md:w-20 rounded-none h-9 text-xs font-mono bg-white border-red-200 text-red-500 placeholder:text-red-300 disabled:cursor-not-allowed"
                    type="number"
                    placeholder="Orig. KES"
                    title="Original Price (Leave 0 for no discount)"
                    value={v.compare_at_price || ""}
                    onChange={e => { const nv = [...variants]; nv[i].compare_at_price = e.target.value; setVariants(nv); }}
                  />
                </div>
                
                {/* Active Sale Price */}
                <div className="min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">Sale KES</span>
                  <Input
                    disabled={isEmployee}
                    className="w-full md:w-20 rounded-none h-9 text-xs font-mono bg-white border-zinc-200 font-bold text-green-700 disabled:cursor-not-allowed"
                    type="number"
                    placeholder="Sale KES"
                    title="Active Sale Price"
                    value={v.price}
                    onChange={e => { const nv = [...variants]; nv[i].price = e.target.value; setVariants(nv); }}
                  />
                </div>
                
                {/* Weight (kg) */}
                <div className="min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">Weight (kg)</span>
                  <Input
                    disabled={isEmployee}
                    className="w-full md:w-16 rounded-none h-9 text-xs font-mono bg-white text-zinc-900 border-blue-200 disabled:cursor-not-allowed"
                    type="number"
                    placeholder="Wt(kg)"
                    title="Weight (kg)"
                    value={v.weight_kg}
                    onChange={e => { const nv = [...variants]; nv[i].weight_kg = e.target.value; setVariants(nv); }}
                  />
                </div>
                
                {/* Variant Media Selector */}
                <div className="col-span-2 md:col-span-1 md:flex-1 md:min-w-[130px] min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">Variant Media</span>
                  <select
                    disabled={isEmployee}
                    className="w-full border border-zinc-200 px-2 rounded-none text-xs h-9 bg-white text-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
                    value={v.image_url}
                    onChange={e => { const nv = [...variants]; nv[i].image_url = e.target.value; setVariants(nv); }}
                  >
                    <option value="" className="bg-white text-zinc-900">No Variant Media</option>
                    {images.map((img, idx) => (
                      <option key={idx} value={img} className="bg-white text-zinc-900">Media {idx + 1} {isVideo(img) ? '(Video)' : '(Image)'}</option>
                    ))}
                  </select>
                </div>

                {/* SEARCHABLE COMBOBOX FOR MASTER LINK */}
                <div className="col-span-2 md:col-span-1 md:flex-1 md:min-w-[200px] relative min-w-0">
                  <span className="md:hidden text-[9px] font-mono uppercase text-zinc-400 block mb-0.5">Master Link</span>
                  <input 
                    type="text"
                    disabled={isEmployee}
                    placeholder="Search Master Tracksuit..."
                    className="w-full border border-zinc-200 px-2 rounded-none text-[10px] font-mono font-bold tracking-tight h-9 bg-white text-zinc-900 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:opacity-60"
                    value={
                      bundleParents.find(p => p.id === v.bundle_parent_id)?.label || v.searchQuery || ""
                    }
                    onChange={e => {
                      const q = e.target.value;
                      const nv = [...variants];
                      nv[i].searchQuery = q;
                      setVariants(nv);
                    }}
                    onFocus={() => {
                      const nv = [...variants];
                      if (!nv[i].searchQuery && v.bundle_parent_id) {
                        const match = bundleParents.find(p => p.id === v.bundle_parent_id);
                        if (match) nv[i].searchQuery = match.label;
                      }
                      setVariants(nv);
                    }}
                  />
                  {v.searchQuery !== undefined && v.searchQuery !== "" && (
                    <div className="absolute z-50 left-0 right-0 top-full bg-white text-zinc-900 border border-black shadow-xl max-h-48 overflow-y-auto">
                      <div 
                        className="p-2 text-[10px] text-red-600 font-bold cursor-pointer hover:bg-zinc-100 border-b"
                        onClick={() => {
                          const nv = [...variants];
                          nv[i].bundle_parent_id = "";
                          nv[i].searchQuery = "";
                          setVariants(nv);
                        }}
                      >
                        ✕ Clear Master Link (Standalone)
                      </div>
                      {bundleParents
                        .filter(p => p.label.toLowerCase().includes((v.searchQuery || "").toLowerCase()))
                        .map(parent => (
                          <div 
                            key={parent.id}
                            className="p-2 text-[10px] font-mono cursor-pointer hover:bg-black hover:text-white border-b last:border-0"
                            onClick={() => {
                              const nv = [...variants];
                              nv[i].bundle_parent_id = parent.id;
                              nv[i].searchQuery = ""; 
                              setVariants(nv);
                            }}
                          >
                            {parent.label}
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {!isEmployee && (
                  <div className="col-span-2 md:col-span-1 flex justify-end md:block pt-1 md:pt-0 border-t md:border-t-0 border-zinc-200/70">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 md:h-9 px-2 md:w-9 md:px-0 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-none text-[10px] font-mono uppercase"
                      onClick={() => handleRemoveVariantRow(i)}
                    >
                      <Trash2 className="w-4 h-4 md:mr-0 mr-1" />
                      <span className="md:hidden">Remove Variant</span>
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {!isEmployee && (
          <Button
            type="button"
            variant="outline"
            className="rounded-none h-10 w-full border-dashed border-2 border-zinc-300 bg-white text-zinc-900 hover:border-black text-xs uppercase tracking-widest font-bold"
            onClick={() => setVariants([...variants, { attributes: {}, stock_quantity: 0, price: 0, compare_at_price: 0, weight_kg: 0, image_url: '', bundle_parent_id: '', searchQuery: '' }])}
          >
            <Plus className="w-4 h-4 mr-2" /> Append Variant Row
          </Button>
        )}
      </div>

      {!isEmployee && (
        <Button type="submit" disabled={isSaving || isUploading} className="w-full h-12 sm:h-14 bg-black text-white hover:bg-zinc-800 rounded-none uppercase tracking-[0.15em] sm:tracking-[0.2em] text-xs sm:text-sm font-black">
          {isSaving ? "Transmitting to Database..." : "Commit Apparel Record"}
        </Button>
      )}
    </form>
  );
}