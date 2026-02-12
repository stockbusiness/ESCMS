import { Check, ChevronsUpDown, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useState } from "react";

const storeOptions = [
  { value: "all", label: "すべての店舗" },
  { value: "amazon_jp", label: "Amazon JP" },
  { value: "amazon_us", label: "Amazon US" },
  { value: "shopify", label: "Shopify" },
  { value: "wix", label: "WIX" },
  { value: "rakuten", label: "楽天市場" },
  { value: "yahoo_shopping", label: "Yahoo!ショッピング" },
];

interface StoreSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
}

export function StoreSelector({ value, onValueChange }: StoreSelectorProps) {
  const [open, setOpen] = useState(false);

  const selectedStore = storeOptions.find((store) => store.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[180px] justify-between"
          data-testid="button-store-selector"
        >
          <Store className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          {selectedStore?.label ?? "店舗を選択"}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[180px] p-0">
        <Command>
          <CommandInput placeholder="店舗を検索..." />
          <CommandList>
            <CommandEmpty>店舗が見つかりません</CommandEmpty>
            <CommandGroup>
              {storeOptions.map((store) => (
                <CommandItem
                  key={store.value}
                  value={store.value}
                  onSelect={(currentValue) => {
                    onValueChange(currentValue);
                    setOpen(false);
                  }}
                  data-testid={`option-store-${store.value}`}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === store.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {store.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
