export interface PriceChange {
  arrow: string;
  label: string;
  /** ui-styles palette of the badge; unchanged prices keep the neutral badge. */
  palette: 'amber' | 'green' | null;
}

const UP: PriceChange = {arrow: '▲', label: 'gestiegen', palette: 'amber'};
const DOWN: PriceChange = {arrow: '▼', label: 'gesunken', palette: 'green'};
const SAME: PriceChange = {arrow: '=', label: 'unverändert', palette: null};

/** Direction of a change as displayed, i.e. rounded to one decimal place. */
export function priceChange(percent: number): PriceChange {
  const rounded = Math.round(percent * 10);
  if (rounded > 0) return UP;
  if (rounded < 0) return DOWN;
  return SAME;
}
