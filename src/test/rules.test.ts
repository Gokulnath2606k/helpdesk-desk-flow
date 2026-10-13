import { describe, expect, it } from "vitest";
import { canReopen, canTransition, canViewTicket, DEFAULT_SLA, slaInfo } from "@/lib/hd/rules";
import type { Ticket } from "@/lib/hd/types";

const H = 3_600_000;
const base = { createdAt: 0, status: "open" as const };

describe("status workflow", () => {
  it("allows New -> Open", () => expect(canTransition("new", "open")).toBe(true));
  it("blocks Closed -> anything", () => expect(canTransition("closed", "open")).toBe(false));
  it("blocks New -> Closed", () => expect(canTransition("new", "closed")).toBe(false));
  it("allows Reopen Resolved -> Open", () => expect(canTransition("resolved", "open")).toBe(true));
});

describe("SLA thresholds", () => {
  it("urgent breaches after 4h", () => expect(slaInfo({ ...base, priority: "urgent" }, DEFAULT_SLA, 4 * H + 1).state).toBe("breached"));
  it("high is at risk with under 25% of 12h left", () => expect(slaInfo({ ...base, priority: "high" }, DEFAULT_SLA, 10 * H).state).toBe("at_risk"));
  it("medium on track at 12h of 24h", () => expect(slaInfo({ ...base, priority: "medium" }, DEFAULT_SLA, 12 * H).state).toBe("on_track"));
  it("low has 48h resolution", () => expect(slaInfo({ ...base, priority: "low" }, DEFAULT_SLA, 47 * H).state).toBe("at_risk"));
});

describe("permissions", () => {
  const t = { requesterId: "u1", status: "resolved", resolvedAt: 0 } as Ticket;
  it("employee cannot view others' tickets", () => expect(canViewTicket(t, "u2", "employee")).toBe(false));
  it("agent can view any ticket", () => expect(canViewTicket(t, "u2", "agent")).toBe(true));
  it("reopen allowed within window", () => expect(canReopen(t, 6 * 24 * H, 7)).toBe(true));
  it("reopen blocked after window", () => expect(canReopen(t, 8 * 24 * H, 7)).toBe(false));
});
