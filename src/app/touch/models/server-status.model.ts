export interface ServerAlert {
  name: string;
  severity: string;
  /** Critical and error alerts are high, everything else is low. */
  level: 'high' | 'low';
  summary: string;
  description: string;
  activeAt: string;
}

export interface PrometheusAlert {
  labels: Record<string, string>;
  annotations: Record<string, string>;
  state: 'firing' | 'pending' | 'inactive';
  activeAt: string;
}

export interface PrometheusAlertsResponse {
  data: {alerts: PrometheusAlert[]};
}

export interface PrometheusQueryResponse {
  data: {result: {value: [number, string]}[]};
}
