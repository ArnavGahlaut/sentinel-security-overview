import { describe, expect, it } from "vitest";
import { expectedBlueTeamSignal, isPrivateLabAddress } from "@/lib/atomic";

describe("lab target safety", () => {
  it("accepts private lab addresses", () => {
    expect(isPrivateLabAddress("192.168.56.101")).toBe(true);
    expect(isPrivateLabAddress("10.0.2.15")).toBe(true);
    expect(isPrivateLabAddress("172.16.0.5")).toBe(true);
  });
  it("rejects localhost, public and malformed addresses", () => {
    expect(isPrivateLabAddress("127.0.0.1")).toBe(false);
    expect(isPrivateLabAddress("8.8.8.8")).toBe(false);
    expect(isPrivateLabAddress("172.32.0.1")).toBe(false);
    expect(isPrivateLabAddress("192.168.1.999")).toBe(false);
    expect(isPrivateLabAddress("example.com")).toBe(false);
  });
  it("only maps techniques to Blue Team rules that exist", () => {
    expect(expectedBlueTeamSignal("T1046")).toContain("port_scan");
    expect(expectedBlueTeamSignal("T1059.001")).toBeNull();
  });
});
