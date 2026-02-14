import { storage } from "../../storage";

export class NotFoundError extends Error {
  constructor(message: string = "リソースが見つかりません") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = "この操作の権限がありません") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class ValidationError extends Error {
  constructor(message: string = "入力データが不正です") {
    super(message);
    this.name = "ValidationError";
  }
}

export class PlanLimitError extends Error {
  limitType: string;
  constructor(message: string, limitType: string) {
    super(message);
    this.name = "PlanLimitError";
    this.limitType = limitType;
  }
}

export async function getStoreWithOwnershipCheck(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await storage.getStore(storeId);
  if (!store) {
    throw new NotFoundError("店舗が見つかりません");
  }
  if (orgId && store.organizationId !== orgId) {
    throw new NotFoundError("店舗が見つかりません");
  }
  return store;
}

export async function getOrderWithOwnershipCheck(
  orderId: string,
  orgId: string | null | undefined,
) {
  const order = await storage.getOrder(orderId);
  if (!order) {
    throw new NotFoundError("注文が見つかりません");
  }
  if (orgId) {
    const store = await storage.getStore(order.storeId);
    if (!store || store.organizationId !== orgId) {
      throw new NotFoundError("注文が見つかりません");
    }
  }
  return order;
}

export async function getCustomerWithOwnershipCheck(
  customerId: string,
  orgId: string | null,
) {
  const customer = await storage.getCustomer(customerId);
  if (!customer) {
    throw new NotFoundError("顧客が見つかりません");
  }
  if (orgId && customer.organizationId !== orgId) {
    throw new NotFoundError("顧客が見つかりません");
  }
  return customer;
}
