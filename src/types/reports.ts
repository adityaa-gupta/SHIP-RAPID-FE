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

export interface ClientSeriesPoint {
  date:     string;
  clientId: string;
  count:    number;
}

export interface ClientInfo {
  clientId:    string;
  clientName:  string | null;
  clientEmail?: string;
}

export interface OrdersPerClientOverTimeResponse {
  groupBy: GroupBy;
  clients: ClientInfo[];
  series:  ClientSeriesPoint[];
}

export interface ReportFiltersState {
  from:     string;
  to:       string;
  clientId: string;
}
