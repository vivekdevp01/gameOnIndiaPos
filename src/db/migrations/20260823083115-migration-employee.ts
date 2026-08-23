// migrations/20260823000000-create-employee-attendance.ts
import { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  // employees - the store manager's digital replacement for the paper
  // register. Deliberately NEVER hard-deleted: a "deleted" employee
  // still needs their attendance history intact for monthly reports,
  // so this is a deactivate-with-reason pattern, same as how cards
  // and customers are handled elsewhere in this system.
  await queryInterface.sequelize.query(`
    CREATE TABLE employees (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      name VARCHAR(150) NOT NULL,
      category ENUM(
        'sweeper',
        'game_operator',
        'cashier',
        'technician',
        'manager',
        'security',
        'housekeeping',
        'other'
      ) NOT NULL DEFAULT 'other',
      custom_category VARCHAR(100) NULL,
      phone VARCHAR(20) NULL,
      date_of_joining DATE NOT NULL,
      status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
      deactivated_at DATETIME NULL,
      deactivated_reason TEXT NULL,
      deactivated_by CHAR(36) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_employees_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_employees_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_employees_deactivated_by FOREIGN KEY (deactivated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_employees_tenant_location (tenant_id, location_id),
      INDEX idx_employees_status (status)
    );
  `);

  // employee_attendance - one row per employee per day. remarks is a
  // free note the store manager can add any time; edit_remarks is
  // SPECIFICALLY the required-on-change reason, kept as a separate
  // column so the two purposes never get confused in the UI or in
  // reporting.
  await queryInterface.sequelize.query(`
    CREATE TABLE employee_attendance (
      id CHAR(36) NOT NULL PRIMARY KEY,
      tenant_id CHAR(36) NOT NULL,
      location_id CHAR(36) NOT NULL,
      employee_id CHAR(36) NOT NULL,
      attendance_date DATE NOT NULL,
      status ENUM('present', 'absent', 'half_day') NOT NULL,
      remarks TEXT NULL,
      marked_by CHAR(36) NOT NULL,
      edited_by CHAR(36) NULL,
      edited_at DATETIME NULL,
      edit_remarks TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_attendance_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
      CONSTRAINT fk_attendance_location FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
      CONSTRAINT fk_attendance_marked_by FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE RESTRICT,
      CONSTRAINT fk_attendance_edited_by FOREIGN KEY (edited_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE KEY uq_attendance_employee_date (employee_id, attendance_date),
      INDEX idx_attendance_tenant_location_date (tenant_id, location_id, attendance_date)
    );
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE employee_attendance;`);
  await queryInterface.sequelize.query(`DROP TABLE employees;`);
}
