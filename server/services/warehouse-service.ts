import { storage } from "../storage";
import type { Warehouse, WarehouseShipment, Order, WarehouseShipmentStatus } from "@shared/schema";
import { onWarehouseShipmentCompleted } from "./automation-engine";

export interface WarehouseProvider {
  submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }>;
  getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }>;
  cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean>;
}

class FbaMultiChannelProvider implements WarehouseProvider {
  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    console.log(`[FBA] Submitting shipment for order ${order.id} to warehouse ${warehouse.name}`);
    const externalId = `FBA-MCF-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    return { externalShipmentId: externalId };
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    console.log(`[FBA] Polling status for ${externalShipmentId}`);
    return { status: "processing" };
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    console.log(`[FBA] Cancelling shipment ${externalShipmentId}`);
    return true;
  }
}

class OpenlogiProvider implements WarehouseProvider {
  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    console.log(`[OpenLogi] Submitting shipment for order ${order.id} to warehouse ${warehouse.name}`);
    const externalId = `OL-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    return { externalShipmentId: externalId };
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    console.log(`[OpenLogi] Polling status for ${externalShipmentId}`);
    return { status: "processing" };
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    console.log(`[OpenLogi] Cancelling shipment ${externalShipmentId}`);
    return true;
  }
}

class StockcrewProvider implements WarehouseProvider {
  async submitShipment(warehouse: Warehouse, order: Order, items: { sku: string; quantity: number }[]): Promise<{ externalShipmentId: string }> {
    console.log(`[StockCrew] Submitting shipment for order ${order.id} to warehouse ${warehouse.name}`);
    const externalId = `SC-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    return { externalShipmentId: externalId };
  }

  async getShipmentStatus(warehouse: Warehouse, externalShipmentId: string): Promise<{ status: WarehouseShipmentStatus; trackingNumber?: string; carrier?: string }> {
    console.log(`[StockCrew] Polling status for ${externalShipmentId}`);
    return { status: "processing" };
  }

  async cancelShipment(warehouse: Warehouse, externalShipmentId: string): Promise<boolean> {
    console.log(`[StockCrew] Cancelling shipment ${externalShipmentId}`);
    return true;
  }
}

function getProvider(warehouseType: string): WarehouseProvider {
  switch (warehouseType) {
    case "fba":
      return new FbaMultiChannelProvider();
    case "openlogi":
      return new OpenlogiProvider();
    case "stockcrew":
      return new StockcrewProvider();
    default:
      throw new Error(`Unsupported warehouse type: ${warehouseType}`);
  }
}

export async function submitWarehouseShipment(warehouseId: string, orderId: string): Promise<WarehouseShipment> {
  const warehouse = await storage.getWarehouse(warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");
  if (!warehouse.isActive) throw new Error("この倉庫は無効です");

  const order = await storage.getOrder(orderId);
  if (!order) throw new Error("注文が見つかりません");

  const orderItems = await storage.getOrderItems(orderId);
  const items = orderItems.map(item => ({
    sku: item.sku || "",
    quantity: item.quantity,
  }));

  const provider = getProvider(warehouse.type);
  const result = await provider.submitShipment(warehouse, order, items);

  const shipment = await storage.createWarehouseShipment({
    orderId,
    warehouseId,
    externalShipmentId: result.externalShipmentId,
    status: "submitted",
    submittedAt: new Date(),
  });

  return shipment;
}

export async function pollWarehouseShipmentStatus(shipmentId: string): Promise<WarehouseShipment> {
  const shipment = await storage.getWarehouseShipment(shipmentId);
  if (!shipment) throw new Error("出荷指示が見つかりません");

  if (shipment.status === "shipped" || shipment.status === "cancelled" || shipment.status === "failed") {
    return shipment;
  }

  const warehouse = await storage.getWarehouse(shipment.warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");

  if (!shipment.externalShipmentId) {
    return shipment;
  }

  const provider = getProvider(warehouse.type);
  const status = await provider.getShipmentStatus(warehouse, shipment.externalShipmentId);

  const updateData: Record<string, any> = { status: status.status };
  if (status.trackingNumber) updateData.trackingNumber = status.trackingNumber;
  if (status.carrier) updateData.carrier = status.carrier;
  if (status.status === "shipped") updateData.shippedAt = new Date();

  const updated = await storage.updateWarehouseShipment(shipmentId, updateData);

  if (status.status === "shipped") {
    const order = await storage.getOrder(shipment.orderId);
    if (order) {
      if (status.trackingNumber && status.carrier) {
        await storage.createShipment({
          orderId: shipment.orderId,
          carrier: status.carrier,
          trackingNumber: status.trackingNumber,
        });
        await storage.updateOrderStatus(shipment.orderId, "shipped");
      }
      try {
        await onWarehouseShipmentCompleted(order);
      } catch (e) {
        console.error("[warehouse] Failed to trigger shipment_completed automation:", e);
      }
    }
  }

  return updated || shipment;
}

export async function retryWarehouseShipment(shipmentId: string): Promise<WarehouseShipment> {
  const shipment = await storage.getWarehouseShipment(shipmentId);
  if (!shipment) throw new Error("出荷指示が見つかりません");

  if (shipment.status !== "failed") {
    throw new Error("リトライできるのは失敗した出荷指示のみです");
  }

  const warehouse = await storage.getWarehouse(shipment.warehouseId);
  if (!warehouse) throw new Error("倉庫が見つかりません");

  const order = await storage.getOrder(shipment.orderId);
  if (!order) throw new Error("注文が見つかりません");

  const orderItems = await storage.getOrderItems(shipment.orderId);
  const items = orderItems.map(item => ({
    sku: item.sku || "",
    quantity: item.quantity,
  }));

  const provider = getProvider(warehouse.type);

  try {
    const result = await provider.submitShipment(warehouse, order, items);
    const updated = await storage.updateWarehouseShipment(shipmentId, {
      status: "submitted",
      externalShipmentId: result.externalShipmentId,
      submittedAt: new Date(),
      errorMessage: null,
    });
    return updated || shipment;
  } catch (err: any) {
    await storage.updateWarehouseShipment(shipmentId, {
      status: "failed",
      errorMessage: err.message,
    });
    throw err;
  }
}
