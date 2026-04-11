import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Package, Users, Search } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface SearchResult {
  orders: {
    id: string;
    externalOrderId: string;
    customerName: string | null;
    platform: string;
    status: string;
    totalAmount: string;
    currency: string;
  }[];
  products: {
    id: string;
    name: string;
    sku: string | null;
    price: string | null;
    stockQuantity: number | null;
  }[];
  customers: {
    id: string;
    canonicalName: string | null;
    email: string | null;
    totalOrders: number | null;
  }[];
}

function useCommandSearch(query: string) {
  return useQuery<SearchResult>({
    queryKey: ["/api/search", query],
    queryFn: async () => {
      if (!query || query.length < 2) return { orders: [], products: [], customers: [] };
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { credentials: "include" });
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: query.length >= 2,
    staleTime: 30000,
  });
}

let _setCommandPaletteOpen: ((v: boolean) => void) | null = null;
export function openCommandPalette() {
  _setCommandPaletteOpen?.(true);
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const [, navigate] = useLocation();

  const { data } = useCommandSearch(debouncedQuery);

  useEffect(() => {
    _setCommandPaletteOpen = setOpen;
    return () => { _setCommandPaletteOpen = null; };
  }, [setOpen]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelect = useCallback(
    (url: string) => {
      setOpen(false);
      setQuery("");
      navigate(url);
    },
    [navigate]
  );

  const hasResults =
    (data?.orders?.length ?? 0) > 0 ||
    (data?.products?.length ?? 0) > 0 ||
    (data?.customers?.length ?? 0) > 0;

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="受注・商品・顧客を検索... (Cmd+K)"
        value={query}
        onValueChange={setQuery}
        data-testid="input-command-search"
      />
      <CommandList>
        {debouncedQuery.length >= 2 && !hasResults && (
          <CommandEmpty data-testid="text-no-results">
            「{debouncedQuery}」の検索結果はありません
          </CommandEmpty>
        )}
        {debouncedQuery.length < 2 && (
          <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
            <Search className="h-8 w-8 opacity-30" />
            <p className="text-sm">2文字以上入力してください</p>
          </div>
        )}

        {(data?.orders?.length ?? 0) > 0 && (
          <>
            <CommandGroup heading="受注">
              {data!.orders.map((order) => (
                <CommandItem
                  key={order.id}
                  value={`order-${order.externalOrderId}-${order.customerName}`}
                  onSelect={() => handleSelect(`/orders/${order.id}`)}
                  data-testid={`command-order-${order.id}`}
                >
                  <ShoppingCart className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-sm font-medium truncate">{order.externalOrderId}</span>
                    {order.customerName && (
                      <span className="text-xs text-muted-foreground truncate">{order.customerName}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <Badge variant="outline" className="text-xs no-default-hover-elevate">
                      {order.platform}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      ¥{Number(order.totalAmount).toLocaleString()}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {(data?.products?.length ?? 0) > 0 && (
          <>
            <CommandGroup heading="商品">
              {data!.products.map((product) => (
                <CommandItem
                  key={product.id}
                  value={`product-${product.name}-${product.sku}`}
                  onSelect={() => handleSelect(`/products`)}
                  data-testid={`command-product-${product.id}`}
                >
                  <Package className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-sm font-medium truncate">{product.name}</span>
                    {product.sku && (
                      <span className="text-xs text-muted-foreground">SKU: {product.sku}</span>
                    )}
                  </div>
                  {product.stockQuantity !== null && (
                    <Badge
                      variant={product.stockQuantity <= 0 ? "destructive" : product.stockQuantity <= 5 ? "secondary" : "outline"}
                      className="text-xs no-default-hover-elevate shrink-0 ml-2"
                    >
                      在庫 {product.stockQuantity}
                    </Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {(data?.customers?.length ?? 0) > 0 && (
          <CommandGroup heading="顧客">
            {data!.customers.map((customer) => (
              <CommandItem
                key={customer.id}
                value={`customer-${customer.canonicalName}-${customer.email}`}
                onSelect={() => handleSelect(`/customers/${customer.id}`)}
                data-testid={`command-customer-${customer.id}`}
              >
                <Users className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-medium truncate">{customer.canonicalName ?? "名前なし"}</span>
                  {customer.email && (
                    <span className="text-xs text-muted-foreground truncate">{customer.email}</span>
                  )}
                </div>
                {customer.totalOrders !== null && (
                  <span className="text-xs text-muted-foreground shrink-0 ml-2">
                    {customer.totalOrders}件
                  </span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
