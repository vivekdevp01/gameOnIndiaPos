// Adds temporary/casual employee support (employmentType + hourlyRate
// on employees) and hours-worked/overtime tracking on daily
// attendance.
//
// hourlyRate is completely OPTIONAL at every layer, for every
// employment type - permanent and temporary alike. It's just a
// number you can fill in if you want an estimated pay figure to show
// up on the monthly summary; leaving it blank never blocks adding or
// marking attendance for anyone.
//
// HOUSE STYLE: raw SQL via queryInterface.sequelize.query(), per
// project convention for migrations on populated tables.
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE employees
      ADD COLUMN employment_type ENUM('permanent', 'temporary')
        NOT NULL DEFAULT 'permanent'
        AFTER status;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE employees
      ADD COLUMN hourly_rate DECIMAL(10, 2) NULL
        AFTER employment_type;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE employee_attendance
      ADD COLUMN hours_worked DECIMAL(5, 2) NULL
        AFTER remarks;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE employee_attendance
      ADD COLUMN overtime_hours DECIMAL(5, 2) NULL
        AFTER hours_worked;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE employee_attendance DROP COLUMN overtime_hours;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE employee_attendance DROP COLUMN hours_worked;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE employees DROP COLUMN hourly_rate;
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE employees DROP COLUMN employment_type;
    `);
  },
};