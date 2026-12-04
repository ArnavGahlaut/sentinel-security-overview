import { describe, expect, it } from "vitest";
import { canUseLocalRunner, CONFIRMED_LAB_TARGET } from "@/lib/red-team-lab";

describe("confirmed Red Team laptop scope", () => {
  it("uses the private IPv4 address supplied for the owned laptop", () => {
    expect(CONFIRMED_LAB_TARGET).toBe("192.168.29.74");
    expect(canUseLocalRunner("192.168.29.74")).toBe(true);
  });
  it("does not allow the scoped download for a different target", () => {
    expect(canUseLocalRunner("192.168.29.75")).toBe(false);
    expect(canUseLocalRunner("8.8.8.8")).toBe(false);
    expect(canUseLocalRunner("")).toBe(false);
  });
});
