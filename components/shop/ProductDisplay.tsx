"use client"

import { useState, useMemo } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { useCartStore } from "@/lib/store/cart-store"
import { useRouter } from "next/navigation"

const cleanImageUrl = (imgData: any): string => {
  if (!imgData) return "";
  if (typeof imgData === 'object' && imgData !== null) return cleanImageUrl(imgData.url || imgData.image_url || "");
  if (typeof imgData === 'string') {
    return imgData.replace(/['"[\]]/g, '').replace('/render/image/public/', '/object/public/').trim();
  }
  return "";
};

const isVideo = (url: string) => {
  return typeof url === 'string' && /\.(mp4|webm|ogg|mov)$/i.test(url);
};

const SIZE_ORDER = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];

export default function ProductDisplay({ product, variants }: { product: any; variants: any[] }) {
  const [isAdding, setIsAdding] = useState(false)
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const { addItem } = useCartStore();
  const router = useRouter()

  const getEffectiveStock = (variant: any) => {
    if (!variant) return 0;

    if (typeof variant.effective_stock === 'number') {
      return Math.max(0, variant.effective_stock);
    }

    if (Array.isArray(variant.bundle_children) && variant.bundle_children.length >= 2) {
      return Math.max(
        0,
        Math.min(...variant.bundle_children.map((c: any) => Number(c.stock_quantity) || 0))
      );
    }

    return Math.max(0, Number(variant.stock_quantity) || 0);
  };

  const optionGroups = useMemo(() => {
    const groups: Record<string, Set<string>> = {};
    if (variants) {
      variants.forEach(v => {
        if (v.attributes) {
          Object.entries(v.attributes).forEach(([key, val]) => {
            if (typeof val === 'string' && val.trim() !== '') {
              if (!groups[key]) groups[key] = new Set();
              groups[key].add(val);
            }
          });
        }
      });
    }
    return groups;
  }, [variants]);

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (variants && variants.length > 0 && variants[0].attributes) {
      Object.entries(variants[0].attributes).forEach(([key, val]) => {
        initial[key] = val as string;
      });
    }
    return initial;
  });

  // ROBUST VARIANT FINDER: Ignores case and whitespace mismatches
  const selectedVariant = useMemo(() => {
    return variants?.find(v => {
      if (!v.attributes) return false;
      return Object.entries(selectedOptions).every(([selectedKey, selectedVal]) => {
        const matchingKey = Object.keys(v.attributes).find(
          k => k.toLowerCase() === selectedKey.toLowerCase()
        );
        if (!matchingKey) return false;
        const vVal = v.attributes[matchingKey];
        return String(vVal).trim().toLowerCase() === String(selectedVal).trim().toLowerCase();
      });
    });
  }, [selectedOptions, variants]);

  const displayImages = useMemo(() => {
    let imgs = (product.images || []).map(cleanImageUrl).filter(Boolean);
    const vImg = cleanImageUrl(selectedVariant?.image_url);
    if (vImg) {
      imgs = [vImg, ...imgs.filter((img: string) => img !== vImg)];
    }
    return imgs;
  }, [selectedVariant, product.images]);

  const handleAddToBag = () => {
    const effectiveStock = getEffectiveStock(selectedVariant);
    if (!selectedVariant || effectiveStock <= 0) return;
    setIsAdding(true);
    addItem(product, 1, selectedOptions, {
      id: selectedVariant.id || selectedVariant.variant_id,
      price: selectedVariant.price,
      weight_kg: selectedVariant.weight_kg,
      stock_quantity: selectedVariant.stock_quantity,
      effective_stock: effectiveStock,
      image_url: cleanImageUrl(selectedVariant.image_url) || null,
      attributes: selectedVariant.attributes || selectedOptions,
      bundle_parent_id: selectedVariant.bundle_parent_id || null,
    });
    router.push("/cart");
  };

  const sortOptions = (name: string, values: Set<string>) => {
    const arr = Array.from(values);
    if (name.toLowerCase() === 'size') {
      return arr.sort((a, b) => {
        const idxA = SIZE_ORDER.indexOf(a.toUpperCase());
        const idxB = SIZE_ORDER.indexOf(b.toUpperCase());
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b);
      });
    }
    return arr.sort();
  };

  const activeEffectiveStock = getEffectiveStock(selectedVariant);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-6xl mx-auto px-6 py-12 text-zinc-900 dark:text-zinc-100 items-start">

      {/* LEFT COLUMN: NIKE-STYLE THUMBNAIL GALLERY */}
      <div className="flex flex-col-reverse md:flex-row gap-4 w-full md:h-[calc(100vh-120px)] md:sticky md:top-28">

        {/* THUMBNAILS */}
        <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto w-full md:w-20 shrink-0 snap-x md:snap-y scrollbar-hide pb-2 md:pb-0 md:h-full">
          {displayImages.map((img: string, idx: number) => (
            <button
              key={idx}
              onClick={() => setActiveImageIdx(idx)}
              className={`relative shrink-0 snap-center w-20 md:w-full aspect-[4/5] rounded-md overflow-hidden transition-all duration-200 border-2 ${
                activeImageIdx === idx
                  ? 'border-black dark:border-white opacity-100'
                  : 'border-transparent opacity-50 hover:opacity-100'
              }`}
            >
              {isVideo(img) ? (
                <video src={img} className="w-full h-full object-cover" autoPlay muted loop playsInline />
              ) : (
                <Image src={img} alt={`Thumbnail ${idx + 1}`} fill sizes="(max-width: 768px) 80px, 100px" className="object-cover" />
              )}
            </button>
          ))}
        </div>

        {/* MAIN ACTIVE IMAGE */}
        <div className="w-full aspect-[4/5] md:aspect-auto md:h-full md:flex-1 bg-zinc-50 dark:bg-[#0C0C10] rounded-lg overflow-hidden relative flex items-center justify-center md:p-4">
          {isVideo(displayImages[activeImageIdx] || displayImages[0]) ? (
            <video src={displayImages[activeImageIdx] || displayImages[0]} className="w-full h-full object-cover md:object-contain transition-opacity duration-300" autoPlay muted loop playsInline />
          ) : (
            <Image src={displayImages[activeImageIdx] || displayImages[0]} alt={product.name} fill priority={true} sizes="(max-width: 768px) 100vw, 50vw" className="object-cover md:object-contain transition-opacity duration-300" />
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: STICKY PRODUCT DETAILS */}
      <div className="sticky top-28 space-y-10 h-[calc(100vh-120px)] overflow-y-auto pb-12 pr-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">

        {/* Title & Price */}
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter">{product.name}</h1>
          <p className="text-lg font-bold">Ksh {selectedVariant?.price?.toLocaleString() || product.price?.toLocaleString()}</p>
        </div>

        <hr className="border-zinc-100 dark:border-zinc-900" />

        {/* Attributes (Sizes/Colors) */}
        <div className="space-y-8">
          {Object.entries(optionGroups).map(([name, values]) => {
            const sortedValues = sortOptions(name, values);

            return (
              <div key={name} className="space-y-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">{name}</span>
                <div className="flex flex-wrap gap-2">
                  {sortedValues.map(val => {
                    const isActive = selectedOptions[name] === val;
                    const isAvailable = variants?.some(v => {
                      if (!v.attributes) return false;
                      const hypotheticalSelection = { ...selectedOptions, [name]: val };

                      const isMatch = Object.entries(hypotheticalSelection).every(([selectedKey, selectedVal]) => {
                        const matchingKey = Object.keys(v.attributes).find(
                          k => k.toLowerCase() === selectedKey.toLowerCase()
                        );
                        if (!matchingKey) return false;
                        const vVal = v.attributes[matchingKey];
                        return String(vVal).trim().toLowerCase() === String(selectedVal).trim().toLowerCase();
                      });

                      const effectiveStock = getEffectiveStock(v);
                      return isMatch && effectiveStock > 0;
                    });

                    return (
                      <button
                        key={val}
                        onClick={() => setSelectedOptions(prev => ({ ...prev, [name]: val }))}
                        className={`px-6 py-3 border text-[10px] font-bold uppercase tracking-wider transition-all duration-300
                          ${isActive
                            ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                            : 'bg-transparent text-zinc-600 border-zinc-200 dark:text-zinc-400 dark:border-zinc-800 hover:border-zinc-400'
                          }
                          ${!isAvailable ? 'opacity-30 line-through decoration-2' : ''}
                        `}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add to Bag */}
        <div className="pt-2">
          <Button
            className={`w-full h-14 uppercase tracking-[0.25em] text-xs font-black rounded-none transition-transform active:scale-95 ${
              (!selectedVariant || activeEffectiveStock <= 0) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            onClick={handleAddToBag}
            disabled={!selectedVariant || activeEffectiveStock <= 0 || isAdding}
          >
            {isAdding ? "Adding..." : (selectedVariant && activeEffectiveStock > 0) ? "Add to Bag" : "Sold Out"}
          </Button>
        </div>

        {/* Description */}
        <div className="pt-8 border-t border-zinc-100 dark:border-zinc-900 mt-8">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 block mb-4">
            // Product Intel
          </span>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 font-light leading-relaxed whitespace-pre-wrap">
            {product.description}
          </p>
        </div>

      </div>
    </div>
  )
}