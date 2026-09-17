
import cron from "node-cron";
import priceScheduleService from "../services/priceSchedule.service";
import automationRuleService from "../services/automationRule.service";
import platformService from "../services/platform.service";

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

  // NEW - subscription expiry reminders. Runs once daily at 9am,
  // not every minute like the ticks above - there's no need to
  // re-check hundreds of tenants' expiry dates 1,440 times a day
  // when the answer only meaningfully changes once every 24 hours.
  cron.schedule("0 9 * * *", async () => {
    try {
      const result = await platformService.checkExpiringSubscriptions();
      console.log(
        `[scheduler] subscription reminders: checked ${result.checked}, sent ${result.sent}, failed ${result.failed}`,
      );
    } catch (err) {
      console.error("[scheduler] subscription reminder tick failed:", err);
    }
  });

  console.log(
    "[scheduler] started - checking for due schedules every minute, subscription reminders daily at 9am",
  );
}
