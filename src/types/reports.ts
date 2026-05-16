export type GroupBy = 'day' | 'week' | 'month';

export interface ReportSummary {
  totalOrders:     number;
  totalOrdersPrev: number;
  delivered:       number;
  rto:             number;
  inTransit:       number;
  revenue:         number;
  codPending:      number;
  deliveryRate:    number;
  rtoRate:         number;
  totalClients:    number;
  activeClients:   number;
  invitedClients:  number;
  newClients:      number;
  newClientsPrev:  number;
}

export interface OrdersOverTimePoint {
  date:  string;
  count: number;
}

export interface OrdersOverTimeResponse {
  groupBy: GroupBy;
  series:  OrdersOverTimePoint[];
}

export interface ClientActivityItem {
  clientId:    string;
  clientName:  string | null;
  clientEmail: string;
  count:       number;
}

export interface ClientGrowthPoint {
  date:       string;
  newClients: number;
  cumulative: number;
}

export interface ClientGrowthResponse {
  groupBy: GroupBy;
  series:  ClientGrowthPoint[];
}

export interface ClientStatusItem {
  status: string;
  count:  number;
}

export interface DeliveryRateTrendPoint {
  date:         string;
  deliveryRate: number;
  rtoRate:      number;
  total:        number;
}

export interface DeliveryRateTrendResponse {
  groupBy: GroupBy;
  series:  DeliveryRateTrendPoint[];
}

export interface StatePerformanceItem {
  state:        string;
  total:        number;
  delivered:    number;
  rto:          number;
  exceptions:   number;
  deliveryRate: number;
  rtoRate:      number;
}

export interface StatusFunnelItem {
  status: string;
  count:  number;
}

export interface WeeklyPatternItem {
  day:   string;
  count: number;
}

export interface AdminVsClientPoint {
  date:     string;
  byClient: number;
  byAdmin:  number;
}

export interface AdminVsClientResponse {
  groupBy: GroupBy;
  series:  AdminVsClientPoint[];
}

export interface ReportFiltersState {
  from:     string;
  to:       string;
  clientId: string;
}
