import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface FilterSidebarProps {
  brands: string[];
  selectedBrand: string | null;
  onBrandChange: (brand: string) => void;
  priceRange: [number, number];
  setPriceRange: (range: [number, number]) => void;
  onPriceApply: () => void;
  onClear?: () => void;
  maxPriceLimit?: number;
  inStockOnly?: boolean;
  onStockChange?: (checked: boolean) => void;
}

export function FilterSidebar({
  brands,
  selectedBrand,
  onBrandChange,
  priceRange,
  setPriceRange,
  onPriceApply,
  onClear,
  inStockOnly,
  onStockChange,
}: FilterSidebarProps) {
  const id = useId();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-base">Filters</h2>
        {onClear && (
          <button onClick={onClear} className="text-xs underline min-h-10">
            Reset
          </button>
        )}
      </div>
      <fieldset>
        <legend className="font-semibold text-sm mb-3">Brand</legend>
        <div className="max-h-72 overflow-y-auto space-y-1">
          {brands.map((brand, index) => (
            <label
              key={brand}
              htmlFor={`${id}-${index}`}
              className="flex items-center gap-3 min-h-10 cursor-pointer text-sm"
            >
              <Checkbox
                id={`${id}-${index}`}
                checked={selectedBrand?.toLowerCase() === brand.toLowerCase()}
                onCheckedChange={() => onBrandChange(brand)}
              />
              {brand}
            </label>
          ))}
          {!brands.length && (
            <p className="text-sm text-muted-foreground">
              No brands in this category.
            </p>
          )}
        </div>
      </fieldset>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onPriceApply();
        }}
        className="border-t pt-5"
      >
        <fieldset>
          <legend className="font-semibold text-sm mb-3">Price in NPR</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">
              Minimum
              <Input
                type="number"
                min={0}
                max={10000000}
                step={1}
                value={priceRange[0]}
                onChange={(event) =>
                  setPriceRange([
                    Math.max(0, Number(event.target.value)),
                    priceRange[1],
                  ])
                }
                className="mt-2 h-11 px-2"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Maximum
              <Input
                type="number"
                min={0}
                max={10000000}
                step={1}
                value={priceRange[1]}
                onChange={(event) =>
                  setPriceRange([
                    priceRange[0],
                    Math.max(0, Number(event.target.value)),
                  ])
                }
                className="mt-2 h-11 px-2"
              />
            </label>
          </div>
          <Button type="submit" variant="outline" className="w-full mt-3">
            Apply price
          </Button>
        </fieldset>
      </form>
      {onStockChange && (
        <label
          htmlFor={`${id}-stock`}
          className="flex gap-3 items-center border-t pt-5 text-sm cursor-pointer"
        >
          <Checkbox
            id={`${id}-stock`}
            checked={inStockOnly}
            onCheckedChange={(value) => onStockChange(value === true)}
          />
          Available to order
        </label>
      )}
    </div>
  );
}
