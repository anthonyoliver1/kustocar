// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_init.sql';
import m0001 from './0001_vehicle_photo.sql';
import m0002 from './0002_reminder_expense.sql';
import m0003 from './0003_price_milli.sql';
import m0004 from './0004_powertrain.sql';
import m0005 from './0005_reminder_paid_at.sql';
import m0006 from './0006_expense_recurrence.sql';
import m0007 from './0007_expense_recurrence_cursor.sql';
import m0008 from './0008_fueling_location.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006,
m0007,
m0008
    }
  }
  