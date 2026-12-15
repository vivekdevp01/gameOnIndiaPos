// Professional attendance (week off, holidays, leaves, shifts, in/out time,
// device-ready tables).
//
// 1. employee_attendance: status gets Week Off / Holiday / Paid / Sick /
//    Casual Leave; new in/out time, late / early-exit minutes, source and
//    shift columns. Every existing row keeps its status and stays valid.
// 2. employees: employee code, weekly-off days (+ date they start applying),
//    shift, device user id. All nullable - nothing changes for existing staff
//    until a manager fills them in.
// 3. New tables: attendance_settings, attendance_shifts, attendance_holidays,
//    attendance_devices, attendance_punches.
//
// Safe to run twice (each step checks first). `down` removes what `up` added,
// but REFUSES to shrink the status list while rows use the new statuses,
// so nobody's attendance is silently lost.
import { QueryInterface } from "sequelize";

const hasColumn = async (qi: QueryInterface, table: string, col: string) => {
  const d: any = await qi.describeTable(table);
  return Object.prototype.hasOwnProperty.call(d, col);
};
const hasTable = async (qi: QueryInterface, table: string) => {
  const t: any = await qi.showAllTables();
  return t
    .map((x: any) => (typeof x === "string" ? x : x.tableName))
    .includes(table);
};

export default {
  up: async (qi: QueryInterface) => {
    const q = (sql: string) => qi.sequelize.query(sql);

    // ---- employee_attendance
    await q(`
      ALTER TABLE employee_attendance
      MODIFY COLUMN status ENUM('present','absent','half_day','week_off',
        'holiday','paid_leave','sick_leave','casual_leave') NOT NULL;
    `);
    const attCols: Array<[string, string]> = [
      ["check_in_time", "TIME NULL AFTER overtime_hours"],
      ["check_out_time", "TIME NULL AFTER check_in_time"],
      ["late_minutes", "INT NOT NULL DEFAULT 0 AFTER check_out_time"],
      ["early_exit_minutes", "INT NOT NULL DEFAULT 0 AFTER late_minutes"],
      [
        "source",
        "ENUM('manual','auto','device') NOT NULL DEFAULT 'manual' AFTER early_exit_minutes",
      ],
      ["shift_id", "CHAR(36) NULL AFTER source"],
    ];
    for (const [c, def] of attCols) {
      if (!(await hasColumn(qi, "employee_attendance", c))) {
        await q(`ALTER TABLE employee_attendance ADD COLUMN ${c} ${def};`);
      }
    }

    // ---- employees
    const empCols: Array<[string, string]> = [
      ["employee_code", "VARCHAR(30) NULL AFTER name"],
      ["weekly_off_days", "JSON NULL"],
      ["weekly_off_from", "DATE NULL"],
      ["shift_id", "CHAR(36) NULL"],
      ["device_user_id", "VARCHAR(40) NULL"],
    ];
    for (const [c, def] of empCols) {
      if (!(await hasColumn(qi, "employees", c))) {
        await q(`ALTER TABLE employees ADD COLUMN ${c} ${def};`);
      }
    }

    // ---- new tables
    if (!(await hasTable(qi, "attendance_settings"))) {
      await q(`
        CREATE TABLE attendance_settings (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NULL,
          config JSON NOT NULL,
          updated_by CHAR(36) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_att_settings_tenant_location (tenant_id, location_id)
        );
      `);
    }
    if (!(await hasTable(qi, "attendance_shifts"))) {
      await q(`
        CREATE TABLE attendance_shifts (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NOT NULL,
          name VARCHAR(60) NOT NULL,
          start_time TIME NOT NULL,
          end_time TIME NOT NULL,
          grace_minutes INT NOT NULL DEFAULT 10,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_att_shifts_location (tenant_id, location_id)
        );
      `);
    }
    if (!(await hasTable(qi, "attendance_holidays"))) {
      await q(`
        CREATE TABLE attendance_holidays (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NOT NULL,
          holiday_date DATE NOT NULL,
          name VARCHAR(100) NOT NULL,
          created_by CHAR(36) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_att_holiday_location_date (location_id, holiday_date),
          INDEX idx_att_holiday_tenant (tenant_id)
        );
      `);
    }
    if (!(await hasTable(qi, "attendance_devices"))) {
      await q(`
        CREATE TABLE attendance_devices (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NOT NULL,
          name VARCHAR(80) NOT NULL,
          serial_no VARCHAR(80) NULL,
          token_hash CHAR(64) NOT NULL,
          status ENUM('active','disabled') NOT NULL DEFAULT 'active',
          last_seen_at DATETIME NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_att_device_token (token_hash),
          INDEX idx_att_device_location (tenant_id, location_id)
        );
      `);
    }
    if (!(await hasTable(qi, "attendance_punches"))) {
      await q(`
        CREATE TABLE attendance_punches (
          id CHAR(36) NOT NULL PRIMARY KEY,
          tenant_id CHAR(36) NOT NULL,
          location_id CHAR(36) NOT NULL,
          device_id CHAR(36) NOT NULL,
          employee_id CHAR(36) NULL,
          device_user_id VARCHAR(40) NOT NULL,
          punch_date DATE NOT NULL,
          punch_time TIME NOT NULL,
          processed TINYINT(1) NOT NULL DEFAULT 0,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_att_punch (device_id, device_user_id, punch_date, punch_time),
          INDEX idx_att_punch_employee_date (employee_id, punch_date)
        );
      `);
    }
  },

  down: async (qi: QueryInterface) => {
    const q = (sql: string) => qi.sequelize.query(sql);
    const [rows]: any = await q(`
      SELECT COUNT(*) AS n FROM employee_attendance
      WHERE status IN ('week_off','holiday','paid_leave','sick_leave','casual_leave');
    `);
    if (Number(rows?.[0]?.n ?? 0) > 0) {
      throw new Error(
        "Cannot roll back: employee_attendance still has Week Off / Holiday / Leave rows. Remove or convert them first.",
      );
    }
    for (const t of [
      "attendance_punches",
      "attendance_devices",
      "attendance_holidays",
      "attendance_shifts",
      "attendance_settings",
    ]) {
      if (await hasTable(qi, t)) await q(`DROP TABLE ${t};`);
    }
    for (const c of [
      "device_user_id",
      "shift_id",
      "weekly_off_from",
      "weekly_off_days",
      "employee_code",
    ]) {
      if (await hasColumn(qi, "employees", c))
        await q(`ALTER TABLE employees DROP COLUMN ${c};`);
    }
    for (const c of [
      "shift_id",
      "source",
      "early_exit_minutes",
      "late_minutes",
      "check_out_time",
      "check_in_time",
    ]) {
      if (await hasColumn(qi, "employee_attendance", c))
        await q(`ALTER TABLE employee_attendance DROP COLUMN ${c};`);
    }
    await q(`
      ALTER TABLE employee_attendance
      MODIFY COLUMN status ENUM('present','absent','half_day') NOT NULL;
    `);
  },
};
