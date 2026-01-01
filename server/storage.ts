import {
  stores, connections, orders, orderItems, shipments, syncLogs,
  type Store, type InsertStore,
  type Connection, type InsertConnection,
  type Order, type InsertOrder, type OrderWithItems,
  type OrderItem, type InsertOrderItem,
  type Shipment, type InsertShipment,
  type SyncLog, type InsertSyncLog,
  type StoreWithConnection,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Stores
  getStores(): Promise<StoreWithConnection[]>;
  getStore(id: string): Promise<StoreWithConnection | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: string, store: Partial<InsertStore>): Promise<Store | undefined>;
  deleteStore(id: string): Promise<boolean>;

  // Connections
  getConnection(storeId: string): Promise<Connection | undefined>;
  upsertConnection(connection: InsertConnection): Promise<Connection>;
  updateConnectionLastSyncAt(storeId: string): Promise<Connection | undefined>;

  // Orders
  getOrders(filters?: { platform?: string; search?: string }): Promise<Order[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;

  // Order Items
  createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]>;

  // Order Items
  getOrderItems(orderId: string): Promise<OrderItem[]>;

  // Shipments
  getShipments(): Promise<(Shipment & { order: Order })[]>;
  createShipment(shipment: InsertShipment): Promise<Shipment>;
  updateShipmentSyncStatus(id: string, synced: boolean, externalFulfillmentId?: string): Promise<Shipment | undefined>;

  // Sync Logs
  getSyncLogs(filters?: { status?: string }): Promise<(SyncLog & { store?: Store })[]>;
  createSyncLog(log: InsertSyncLog): Promise<SyncLog>;

  // Dashboard
  getDashboardStats(): Promise<{
    totalOrders: number;
    pendingOrders: number;
    shippedOrders: number;
    todayOrders: number;
    totalRevenue: string;
    recentOrders: Order[];
    stores: Store[];
    recentLogs: SyncLog[];
  }>;
}

export class DatabaseStorage implements IStorage {
  // Stores
  async getStores(): Promise<StoreWithConnection[]> {
    const result = await db.query.stores.findMany({
      with: {
        connection: true,
      },
      orderBy: [desc(stores.createdAt)],
    });
    return result;
  }

  async getStore(id: string): Promise<StoreWithConnection | undefined> {
    const result = await db.query.stores.findFirst({
      where: eq(stores.id, id),
      with: {
        connection: true,
      },
    });
    return result || undefined;
  }

  async createStore(store: InsertStore): Promise<Store> {
    const [newStore] = await db.insert(stores).values(store).returning();
    return newStore;
  }

  async updateStore(id: string, store: Partial<InsertStore>): Promise<Store | undefined> {
    const [updated] = await db.update(stores).set(store).where(eq(stores.id, id)).returning();
    return updated || undefined;
  }

  async deleteStore(id: string): Promise<boolean> {
    const result = await db.delete(stores).where(eq(stores.id, id)).returning();
    return result.length > 0;
  }

  // Connections
  async getConnection(storeId: string): Promise<Connection | undefined> {
    const result = await db.query.connections.findFirst({
      where: eq(connections.storeId, storeId),
    });
    return result || undefined;
  }

  async upsertConnection(connection: InsertConnection): Promise<Connection> {
    const existing = await this.getConnection(connection.storeId);
    if (existing) {
      const [updated] = await db
        .update(connections)
        .set({ ...connection, updatedAt: new Date() })
        .where(eq(connections.storeId, connection.storeId))
        .returning();
      return updated;
    }
    const [newConnection] = await db.insert(connections).values(connection).returning();
    return newConnection;
  }

  async updateConnectionLastSyncAt(storeId: string): Promise<Connection | undefined> {
    const [updated] = await db
      .update(connections)
      .set({ lastSyncAt: new Date(), updatedAt: new Date() })
      .where(eq(connections.storeId, storeId))
      .returning();
    return updated || undefined;
  }

  // Orders
  async getOrders(filters?: { platform?: string; search?: string }): Promise<Order[]> {
    const conditions: any[] = [];
    
    // Apply platform filter
    if (filters?.platform && filters.platform !== "all") {
      conditions.push(eq(orders.platform, filters.platform));
    }
    
    // Apply search filter
    if (filters?.search && filters.search.trim() !== "") {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${orders.externalOrderId}) LIKE ${searchTerm} OR LOWER(${orders.customerName}) LIKE ${searchTerm})`
      );
    }
    
    if (conditions.length > 0) {
      const result = await db
        .select()
        .from(orders)
        .where(and(...conditions))
        .orderBy(desc(orders.orderDate));
      return result;
    }
    
    const result = await db.query.orders.findMany({
      orderBy: [desc(orders.orderDate)],
    });
    
    return result;
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const result = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        items: true,
        shipment: true,
        store: true,
      },
    });
    return result || undefined;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  // Order Items
  async createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]> {
    if (items.length === 0) return [];
    const newItems = await db.insert(orderItems).values(items).returning();
    return newItems;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    const result = await db.query.orderItems.findMany({
      where: eq(orderItems.orderId, orderId),
    });
    return result;
  }

  // Shipments
  async getShipments(): Promise<(Shipment & { order: Order })[]> {
    const result = await db.query.shipments.findMany({
      with: {
        order: true,
      },
      orderBy: [desc(shipments.shippedAt)],
    });
    return result as (Shipment & { order: Order })[];
  }

  async createShipment(shipment: InsertShipment): Promise<Shipment> {
    const [newShipment] = await db.insert(shipments).values(shipment).returning();
    return newShipment;
  }

  async updateShipmentSyncStatus(id: string, synced: boolean, externalFulfillmentId?: string): Promise<Shipment | undefined> {
    const [updated] = await db
      .update(shipments)
      .set({ 
        syncedToExternal: synced, 
        externalFulfillmentId: externalFulfillmentId || null,
      })
      .where(eq(shipments.id, id))
      .returning();
    return updated || undefined;
  }

  // Sync Logs
  async getSyncLogs(filters?: { status?: string }): Promise<(SyncLog & { store?: Store })[]> {
    const result = await db.query.syncLogs.findMany({
      with: {
        store: true,
      },
      orderBy: [desc(syncLogs.createdAt)],
      limit: 100,
    });
    return result as (SyncLog & { store?: Store })[];
  }

  async createSyncLog(log: InsertSyncLog): Promise<SyncLog> {
    const [newLog] = await db.insert(syncLogs).values(log).returning();
    return newLog;
  }

  // Dashboard
  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [allOrders, pendingCount, shippedCount, todayCount, storesList, recentLogsList] = await Promise.all([
      db.select().from(orders),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "pending")),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "shipped")),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(gte(orders.orderDate, today)),
      db.select().from(stores).orderBy(desc(stores.createdAt)),
      db.query.syncLogs.findMany({
        with: { store: true },
        orderBy: [desc(syncLogs.createdAt)],
        limit: 5,
      }),
    ]);

    const totalRevenue = allOrders.reduce((sum, order) => {
      return sum + parseFloat(order.totalAmount);
    }, 0);

    const recentOrders = await db.query.orders.findMany({
      orderBy: [desc(orders.orderDate)],
      limit: 5,
    });

    return {
      totalOrders: allOrders.length,
      pendingOrders: Number(pendingCount[0]?.count ?? 0),
      shippedOrders: Number(shippedCount[0]?.count ?? 0),
      todayOrders: Number(todayCount[0]?.count ?? 0),
      totalRevenue: totalRevenue.toFixed(0),
      recentOrders,
      stores: storesList,
      recentLogs: recentLogsList,
    };
  }
}

export const storage = new DatabaseStorage();
