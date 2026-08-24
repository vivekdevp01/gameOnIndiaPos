// src/cron/scheduler.ts
//
// The single place node-cron actually gets used. Both price schedules
// and automation rules are DYNAMIC, database-stored rules that can be
// created/edited/cancelled at any time through the API - node-cron
// itself only knows how to run STATIC tasks registered once at
// startup, so it's not used to schedule each rule individually.
// Instead, ONE node-cron task runs every minute and asks each
// service "is anything due right now?" - the services themselves
// (via cron-parser for recurring rules) do the actual due-or-not
// logic. This is also why the whole system self-heals from a missed
// tick or a server restart: nothing depends on node-cron having fired
// at an exact moment, only on this check happening at least once a
// minute.
import cron from "node-cron";
import priceScheduleService from "../services/priceSchedule.service";
import automationRuleService from "../services/automationRule.service";

let started = false;

export function startScheduler() {
  if (started) return; // guards against double-registration if this ever gets imported twice
  started = true;

  cron.schedule("* * * * *", async () => {
    try {
      await priceScheduleService.runDueSchedules();
    } catch (err) {
      console.error("[scheduler] price schedule tick failed:", err);
    }
    try {
      await automationRuleService.runDueRules();
    } catch (err) {
      console.error("[scheduler] automation rule tick failed:", err);
    }
  });

  console.log("[scheduler] started - checking for due schedules every minute");
}
