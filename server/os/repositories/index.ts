import type {
  IOsAlertRepository,
  IOsInsightRepository,
  IOsDependencyRepository,
  IOsInventoryRepository,
  IOsProductRepository,
  IOsEngineConfigRepository,
  IOsProfitRepository,
  IOsOrganizationRepository,
  IOsAnalyticsQueryRepository,
  IOsJobRepository,
  IOsSystemSettingRepository,
  IOsReportRepository,
  IOsDecisionOsRepository,
} from "./types";

import { OsAlertRepository } from "./impl/alert-repository";
import { OsInsightRepository } from "./impl/insight-repository";
import { OsDependencyRepository } from "./impl/dependency-repository";
import { OsInventoryRepository } from "./impl/inventory-repository";
import { OsProductRepository } from "./impl/product-repository";
import { OsEngineConfigRepository } from "./impl/engine-config-repository";
import { OsProfitRepository } from "./impl/profit-repository";
import { OsOrganizationRepository } from "./impl/organization-repository";
import { OsAnalyticsQueryRepository } from "./impl/analytics-query-repository";
import { OsJobRepository } from "./impl/job-repository";
import { OsSystemSettingRepository } from "./impl/system-setting-repository";
import { OsReportRepository } from "./impl/report-repository";
import { OsDecisionOsRepository } from "./impl/decision-os-repository";

export interface OsRepositories {
  alert: IOsAlertRepository;
  insight: IOsInsightRepository;
  dependency: IOsDependencyRepository;
  inventory: IOsInventoryRepository;
  product: IOsProductRepository;
  engineConfig: IOsEngineConfigRepository;
  profit: IOsProfitRepository;
  organization: IOsOrganizationRepository;
  analyticsQuery: IOsAnalyticsQueryRepository;
  job: IOsJobRepository;
  systemSetting: IOsSystemSettingRepository;
  report: IOsReportRepository;
  decisionOs: IOsDecisionOsRepository;
}

let _instance: OsRepositories | null = null;

export function getOsRepositories(): OsRepositories {
  if (!_instance) {
    _instance = {
      alert: new OsAlertRepository(),
      insight: new OsInsightRepository(),
      dependency: new OsDependencyRepository(),
      inventory: new OsInventoryRepository(),
      product: new OsProductRepository(),
      engineConfig: new OsEngineConfigRepository(),
      profit: new OsProfitRepository(),
      organization: new OsOrganizationRepository(),
      analyticsQuery: new OsAnalyticsQueryRepository(),
      job: new OsJobRepository(),
      systemSetting: new OsSystemSettingRepository(),
      report: new OsReportRepository(),
      decisionOs: new OsDecisionOsRepository(),
    };
  }
  return _instance;
}

export type {
  IOsAlertRepository,
  IOsInsightRepository,
  IOsDependencyRepository,
  IOsInventoryRepository,
  IOsProductRepository,
  IOsEngineConfigRepository,
  IOsProfitRepository,
  IOsOrganizationRepository,
  IOsAnalyticsQueryRepository,
  IOsJobRepository,
  IOsSystemSettingRepository,
  IOsReportRepository,
  IOsDecisionOsRepository,
} from "./types";
