import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Truck, Package } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Order } from "@shared/schema";

const carriers = [
  { value: "yamato", label: "ヤマト運輸" },
  { value: "sagawa", label: "佐川急便" },
  { value: "japan_post", label: "日本郵便" },
  { value: "fedex", label: "FedEx" },
  { value: "ups", label: "UPS" },
  { value: "dhl", label: "DHL" },
  { value: "other", label: "その他" },
];

const shipmentFormSchema = z.object({
  carrier: z.string().min(1, "配送業者を選択してください"),
  trackingNumber: z.string().min(1, "追跡番号を入力してください"),
});

type ShipmentFormValues = z.infer<typeof shipmentFormSchema>;

interface ShipmentDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (orderId: string, data: ShipmentFormValues) => void;
  isPending?: boolean;
}

export function ShipmentDialog({
  order,
  open,
  onOpenChange,
  onSubmit,
  isPending = false,
}: ShipmentDialogProps) {
  const form = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentFormSchema),
    defaultValues: {
      carrier: "",
      trackingNumber: "",
    },
  });

  const handleSubmit = (data: ShipmentFormValues) => {
    if (order) {
      onSubmit(order.id, data);
      form.reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            出荷登録
          </DialogTitle>
          <DialogDescription>
            {order && (
              <span className="font-mono text-sm">
                注文番号: {order.externalOrderId}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="carrier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>配送業者</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-carrier">
                        <SelectValue placeholder="配送業者を選択" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {carriers.map((carrier) => (
                        <SelectItem key={carrier.value} value={carrier.value} data-testid={`option-carrier-${carrier.value}`}>
                          {carrier.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="trackingNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>追跡番号</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="例: 1234-5678-9012"
                      className="font-mono"
                      data-testid="input-tracking-number"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel-shipment"
              >
                キャンセル
              </Button>
              <Button type="submit" disabled={isPending} data-testid="button-submit-shipment">
                <Package className="mr-2 h-4 w-4" />
                {isPending ? "登録中..." : "出荷を登録"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
