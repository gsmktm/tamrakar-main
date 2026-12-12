import { describe, expect, it, vi, afterEach } from "vitest";
import { normalizeImei, validImei, maskImei, parseImeiCheckReport } from "../../supabase/functions/_shared/imei";
import { requestImeiReport } from "./imeiCheckService";
import { supabase } from "@/integrations/supabase/client";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
const imei = "490154203237518";
afterEach(() => vi.restoreAllMocks());
describe("IMEI number checks", () => {
  it("validates Luhn after harmless formatting is removed", () => {
    expect(normalizeImei(" 49015420 323751-8 ")).toBe(imei);
    expect(validImei(imei)).toBe(true);
    expect(maskImei(imei)).toBe("•••••••••••7518");
  });
  it.each(["000000000000000", "111111111111111", "490154203237519", "49015420323751", "4901542032375181", "49015420323751x"])("rejects invalid identifier %s", value => expect(validImei(value)).toBe(false));
});
describe("provider report normalization", () => {
  it("preserves explicit false values and leaves omitted checks unknown", () => {
    const report = parseImeiCheckReport({status:"successful", deviceId:imei, properties:{deviceName:"iPhone 11", simLock:false, lostMode:"false", usaBlockStatus:"Clean"}},imei);
    expect(report).toMatchObject({deviceName:"iPhone 11", simLocked:false, lostMode:false, findMyEnabled:null, warranty:null, usBlacklist:"Clean"});
  });
  it("never turns vague status values into a clean or unlocked result", () => {
    expect(parseImeiCheckReport({status:"successful",properties:{deviceName:"Device",simLock:"unknown",fmiOn:"off"}},imei)).toMatchObject({simLocked:null,findMyEnabled:null});
  });
  it.each([{status:"pending",properties:{}},{status:"failed",properties:{}},{status:"successful",properties:{}},{status:"successful",deviceId:"another",properties:{deviceName:"Phone"}}])("rejects unsupported or mismatched responses", result => expect(()=>parseImeiCheckReport(result,imei)).toThrow());
  it("allows only selected fields, strips HTML and redacts full identifiers", () => {
    const report=parseImeiCheckReport({status:"successful",properties:{deviceName:`<b>Phone</b> ${imei}`,customerEmail:"private@example.test",imei,simLock:true}},imei);
    expect(report.deviceName).toBe("Phone [identifier hidden]");
    expect(report).not.toHaveProperty("imei");expect(report).not.toHaveProperty("customerEmail");
  });
  it("redacts identifiers embedded in text or formatted with separators", () => {
    const report = parseImeiCheckReport({status:"successful",properties:{deviceName:`IMEI${imei}`,modelDesc:"Device 49015420 323751-8"}},imei);
    expect(report.deviceName).toBe("IMEI[identifier hidden]");
    expect(report.modelDescription).toBe("Device [identifier hidden]");
  });
});
it("sends a single request and preserves request keys without provider keys or service choice", async () => {
  const invoke=vi.mocked(supabase.functions.invoke).mockResolvedValue({data:null,error:new Error("offline")});
  const input={imei,consent:true,requestKey:"00000000-0000-4000-8000-000000000001"};
  await expect(requestImeiReport(input)).rejects.toThrow("could not confirm");
  expect(invoke).toHaveBeenCalledTimes(1);expect(invoke).toHaveBeenCalledWith("imei-check",{body:input});
});
