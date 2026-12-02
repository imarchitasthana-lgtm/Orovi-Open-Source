/**
 * Orovi — calendar time constants.
 *
 * Single source of truth for the time-unit arithmetic the calendar
 * derivers share. The factor-of-60 relationship is intentional and
 * explicit so anyone reading `24 * MS_PER_MINUTE` cannot mistake it
 * for a real day. Every calendar deriver imports from here — never
 * redeclare these locally.
 */
export const MS_PER_MINUTE = 60 * 1000;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
