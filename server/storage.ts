import {
  stores, connections, orders, orderItems, shipments, syncLogs,
  organizations, organizationMembers, users,
  type Store, type InsertStore,
  type Connection, type InsertConnection,
  type Order, type InsertOrder, type OrderWithItems,
  type OrderItem, type InsertOrderItem,
  type Shipment, type InsertShipment,
  type SyncLog, type InsertSyncLog,
  type StoreWithConnection,
  type Organization, type InsertOrganization,
  type OrganizationMember, type InsertOrganizationMember,
  type User, type UserRole,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gte, lte, count, inArray } from "drizzle-orm";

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
  getOrders(filters?: { 
    platform?: string; 
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    minAmount?: number;
    maxAmount?: number;
    status?: string;
  }): Promise<Order[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, data: Partial<InsertOrder>): Promise<Order | undefined>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  updateOrderStatusBulk(ids: string[], status: string): Promise<number>;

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

  getDashboardChartData(): Promise<{
    date: string;
    orders: number;
    revenue: number;
  }[]>;

  // Organizations
  getOrganizations(): Promise<Organization[]>;
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined>;
  deleteOrganization(id: string): Promise<boolean>;

  // Organization Members
  getOrganizationMembers(organizationId: string): Promise<(OrganizationMember & { user?: User })[]>;
  getMembershipsByUser(userId: string): Promise<(OrganizationMember & { organization: Organization })[]>;
  getUserRole(userId: string, organizationId: string): Promise<UserRole | null>;
  isSystemAdmin(userId: string): Promise<boolean>;
  addMember(member: InsertOrganizationMember): Promise<OrganizationMember>;
  updateMemberRole(id: string, role: UserRole): Promise<OrganizationMember | undefined>;
  removeMember(id: string): Promise<boolean>;

  // Users
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(data: { email: string; password: string; firstName: string; lastName: string }): Promise<User>;
  updateUser(id: string, data: { email?: string; firstName?: string; lastName?: string; password?: string }): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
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
  async getOrders(filters?: { 
    platform?: string; 
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    minAmount?: number;
    maxAmount?: number;
    status?: string;
  }): Promise<Order[]> {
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

    // Apply date range filter
    if (filters?.dateFrom) {
      conditions.push(gte(orders.orderDate, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      const endDate = new Date(filters.dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    // Apply amount range filter
    if (filters?.minAmount !== undefined && filters.minAmount > 0) {
      conditions.push(gte(orders.totalAmount, String(filters.minAmount)));
    }
    if (filters?.maxAmount !== undefined && filters.maxAmount > 0) {
      conditions.push(lte(orders.totalAmount, String(filters.maxAmount)));
    }

    // Apply status filter
    if (filters?.status && filters.status !== "all") {
      conditions.push(eq(orders.status, filters.status));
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

  async updateOrder(id: string, data: Partial<InsertOrder>): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  async updateOrderStatusBulk(ids: string[], status: string): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db
      .update(orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(inArray(orders.id, ids));
    return ids.length;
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

  async getDashboardChartData(): Promise<{ date: string; orders: number; revenue: number }[]> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const ordersData = await db
      .select()
      .from(orders)
      .where(gte(orders.orderDate, thirtyDaysAgo))
      .orderBy(orders.orderDate);

    const dailyData: Record<string, { orders: number; revenue: number }> = {};

    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      const dateStr = date.toISOString().split("T")[0];
      dailyData[dateStr] = { orders: 0, revenue: 0 };
    }

    for (const order of ordersData) {
      const dateStr = new Date(order.orderDate).toISOString().split("T")[0];
      if (dailyData[dateStr]) {
        dailyData[dateStr].orders++;
        dailyData[dateStr].revenue += parseFloat(order.totalAmount);
      }
    }

    return Object.entries(dailyData).map(([date, data]) => ({
      date,
      orders: data.orders,
      revenue: Math.round(data.revenue),
    }));
  }

  // Organizations
  async getOrganizations(): Promise<Organization[]> {
    const result = await db.query.organizations.findMany({
      orderBy: [desc(organizations.createdAt)],
    });
    return result;
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    const result = await db.query.organizations.findFirst({
      where: eq(organizations.id, id),
    });
    return result || undefined;
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [newOrg] = await db.insert(organizations).values(org).returning();
    return newOrg;
  }

  async updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined> {
    const [updated] = await db
      .update(organizations)
      .set({ ...org, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteOrganization(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      await tx.delete(organizationMembers).where(eq(organizationMembers.organizationId, id));
      await tx.update(stores).set({ organizationId: null }).where(eq(stores.organizationId, id));
      const result = await tx.delete(organizations).where(eq(organizations.id, id)).returning();
      return result.length > 0;
    });
  }

  // Organization Members
  async getOrganizationMembers(organizationId: string): Promise<(OrganizationMember & { user?: User })[]> {
    const members = await db.query.organizationMembers.findMany({
      where: eq(organizationMembers.organizationId, organizationId),
    });
    
    // Fetch user details for each member
    const result = await Promise.all(
      members.map(async (member) => {
        const user = await db.query.users.findFirst({
          where: eq(users.id, member.userId),
        });
        return { ...member, user: user || undefined };
      })
    );
    
    return result;
  }

  async getMembershipsByUser(userId: string): Promise<(OrganizationMember & { organization: Organization })[]> {
    const members = await db.query.organizationMembers.findMany({
      where: eq(organizationMembers.userId, userId),
      with: {
        organization: true,
      },
    });
    return members as (OrganizationMember & { organization: Organization })[];
  }

  async getUserRole(userId: string, organizationId: string): Promise<UserRole | null> {
    const member = await db.query.organizationMembers.findFirst({
      where: and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.organizationId, organizationId)
      ),
    });
    return member?.role as UserRole || null;
  }

  async isSystemAdmin(userId: string): Promise<boolean> {
    const member = await db.query.organizationMembers.findFirst({
      where: and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.role, "system_admin")
      ),
    });
    return !!member;
  }

  async addMember(member: InsertOrganizationMember): Promise<OrganizationMember> {
    const [newMember] = await db.insert(organizationMembers).values(member).returning();
    return newMember;
  }

  async updateMemberRole(id: string, role: UserRole): Promise<OrganizationMember | undefined> {
    const [updated] = await db
      .update(organizationMembers)
      .set({ role })
      .where(eq(organizationMembers.id, id))
      .returning();
    return updated || undefined;
  }

  async removeMember(id: string): Promise<boolean> {
    const result = await db.delete(organizationMembers).where(eq(organizationMembers.id, id)).returning();
    return result.length > 0;
  }

  // Users
  async getAllUsers(): Promise<User[]> {
    const result = await db.query.users.findMany({
      orderBy: [desc(users.createdAt)],
    });
    return result;
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.query.users.findFirst({
      where: eq(users.id, id),
    });
    return result || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });
    return result || undefined;
  }

  async createUser(data: { email: string; password: string; firstName: string; lastName: string }): Promise<User> {
    const [newUser] = await db.insert(users).values({
      email: data.email.toLowerCase(),
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
    }).returning();
    return newUser;
  }

  async updateUser(id: string, data: { email?: string; firstName?: string; lastName?: string; password?: string }): Promise<User | undefined> {
    const updateData: Partial<{ email: string; firstName: string; lastName: string; password: string }> = {};
    if (data.email) updateData.email = data.email.toLowerCase();
    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.password) updateData.password = data.password;
    
    if (Object.keys(updateData).length === 0) return undefined;
    
    const [updated] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    await db.delete(organizationMembers).where(eq(organizationMembers.userId, id));
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  async deleteMockOrders(): Promise<number> {
    // Delete mock orders that match the pattern ORD-{timestamp}-{number}
    const mockOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(sql`${orders.externalOrderId} LIKE 'ORD-%'`);
    
    if (mockOrders.length === 0) {
      return 0;
    }

    const orderIds = mockOrders.map(o => o.id);
    
    // Delete related order items first
    for (const orderId of orderIds) {
      await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
    }
    
    // Delete related shipments
    for (const orderId of orderIds) {
      await db.delete(shipments).where(eq(shipments.orderId, orderId));
    }
    
    // Delete the orders
    for (const orderId of orderIds) {
      await db.delete(orders).where(eq(orders.id, orderId));
    }
    
    return orderIds.length;
  }
}

export const storage = new DatabaseStorage();
