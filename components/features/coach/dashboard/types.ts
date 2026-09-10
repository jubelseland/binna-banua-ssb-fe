/* API dashboard masih mengembalikan bentuk record yang fleksibel. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type DashboardRecord = Record<string, any>;

export type DashboardSchedule = DashboardRecord & {
  id: string | number;
};

export type DashboardLeave = DashboardRecord & {
  id: string | number;
};

export type DashboardProfile = DashboardRecord;
