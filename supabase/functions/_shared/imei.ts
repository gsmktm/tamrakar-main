export function normalizeImei(value: string) {
  return value.trim().replace(/[\s-]/g, "");
}
export function validImei(value: string) {
  if (!/^\d{15}$/.test(value) || /^(\d)\1{14}$/.test(value)) return false;
  const sum = [...value].reduce((total, char, index) => {
    let n = Number(char) * (index % 2 ? 2 : 1);
    if (n > 9) n -= 9;
    return total + n;
  }, 0);
  return sum % 10 === 0;
}
export const maskImei = (value: string) => `•••••••••••${value.slice(-4)}`;
export type DeviceReport = {
  deviceName: string | null;
  modelDescription: string | null;
  warranty: string | null;
  simLocked: boolean | null;
  findMyEnabled: boolean | null;
  lostMode: boolean | null;
  usBlacklist: string | null;
};
function text(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.replace(/<[^>]*>/g, "").replace(/\d(?:[\s-]?\d){14}/g, "[identifier hidden]").trim().slice(0, 240) || null : null;
}
function bool(value: unknown) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}
export function parseImeiCheckReport(value: unknown, expectedImei: string): DeviceReport {
  if (!value || typeof value !== "object") throw new Error("Invalid provider response");
  const result = value as Record<string, unknown>;
  if (result.status !== "successful" || !result.properties || typeof result.properties !== "object") throw new Error("Provider has not returned a completed report");
  if (result.deviceId !== undefined && result.deviceId !== expectedImei) throw new Error("Provider returned a different device");
  const properties = result.properties as Record<string, unknown>;
  if (properties.imei !== undefined && properties.imei !== expectedImei) throw new Error("Provider returned a different device");
  const report: DeviceReport = {
    deviceName: text(properties.deviceName), modelDescription: text(properties.modelDesc), warranty: text(properties.warrantyStatus),
    simLocked: bool(properties.simLock), findMyEnabled: bool(properties.fmiOn), lostMode: bool(properties.lostMode), usBlacklist: text(properties.usaBlockStatus),
  };
  if (Object.values(report).every(item => item === null)) throw new Error("Provider returned no supported report fields");
  return report;
}
