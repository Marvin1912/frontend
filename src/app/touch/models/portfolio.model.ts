export interface PortfolioValue {
  total_value: string;
  currency: string;
  as_of: string;
}

export interface BitcoinValue {
  ticker: string;
  name: string;
  quantity: string;
  current_price: string;
  current_value: string;
  percentage_of_portfolio: string;
}

export interface PortfolioReportLine {
  ticker: string;
  name: string;
  quantity: string;
  price_start: string | null;
  price_end: string | null;
  delta_eur: string | null;
  delta_pct: string | null;
}

export interface PortfolioReport {
  year: number;
  month: number;
  period_start: string;
  period_end: string;
  total_value_start: string | null;
  total_value_end: string | null;
  total_delta_eur: string | null;
  total_delta_pct: string | null;
  read: boolean;
  lines: PortfolioReportLine[];
}
