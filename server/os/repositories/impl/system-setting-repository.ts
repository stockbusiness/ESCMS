import { storage } from "../../../storage";

export class OsSystemSettingRepository {
  async getSystemSetting(key: string): Promise<{ value: string } | undefined> {
    const setting = await storage.getSystemSetting(key);
    if (!setting?.value) return undefined;
    return { value: setting.value };
  }
}
