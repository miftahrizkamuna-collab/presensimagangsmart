/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AttendanceStatus = 'OUT' | 'IN';

export interface AttendanceRecord {
  id: string;
  date: string; // ISO Date
  clockIn: string | null; // ISO Timestamp
  clockOut: string | null; // ISO Timestamp
  activities: string;
  status: AttendanceStatus;
  studentName: string;
  placement: string;
}

export interface UserStats {
  totalDays: number;
  totalHours: number;
}
