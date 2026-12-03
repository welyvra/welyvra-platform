/** Geometry of the money-flow drawing: one line per deposit, gathered by customer, then into one line. */
export const FLOW = { width: 1000, height: 260, maxLines: 24, maxCustomers: 5 } as const;

const MIDDLE = 480;
const ATTRIBUTED_Y = 70;
const UNATTRIBUTED_Y = 216;

export interface FlowDeposit {
  id: string;
  customer_id: string | null;
}
export interface FlowLine {
  id: string;
  path: string;
  attributed: boolean;
}
export interface FlowGroup {
  /** null: the customers beyond `maxCustomers`, drawn together. */
  customerId: string | null;
  count: number;
  y: number;
}

/** The newest `maxLines` deposits become lines; group counts cover exactly the lines drawn. */
export function buildFlow(deposits: FlowDeposit[]): { lines: FlowLine[]; groups: FlowGroup[] } {
  const drawn = deposits.slice(0, FLOW.maxLines);
  const byCustomer = new Map<string, FlowDeposit[]>();
  const unattributed: FlowDeposit[] = [];
  for (const d of drawn) {
    if (!d.customer_id) unattributed.push(d);
    else byCustomer.set(d.customer_id, [...(byCustomer.get(d.customer_id) ?? []), d]);
  }
  const ranked = [...byCustomer].sort((a, b) => b[1].length - a[1].length);
  const shown: [string | null, FlowDeposit[]][] =
    ranked.length > FLOW.maxCustomers
      ? [
          ...ranked.slice(0, FLOW.maxCustomers - 1),
          [null, ranked.slice(FLOW.maxCustomers - 1).flatMap(([, d]) => d)],
        ]
      : ranked;

  const bottom = unattributed.length > 0 ? 160 : FLOW.height - 24;
  const groups = shown.map(([customerId, d], i) => ({
    customerId,
    count: d.length,
    y: spread(i, shown.length, 18, bottom),
  }));

  const lines: FlowLine[] = [];
  let row = 0;
  const startY = () => spread(row++, drawn.length, 12, FLOW.height - 12);
  shown.forEach(([, list], i) => {
    const y = groups[i]?.y ?? ATTRIBUTED_Y;
    for (const d of list)
      lines.push({
        id: d.id,
        attributed: true,
        path: `${curve(0, startY(), MIDDLE, y, true)} ${curve(MIDDLE, y, FLOW.width, ATTRIBUTED_Y)}`,
      });
  });
  for (const d of unattributed)
    lines.push({
      id: d.id,
      attributed: false,
      path: `${curve(0, startY(), MIDDLE, UNATTRIBUTED_Y, true)} L ${FLOW.width} ${UNATTRIBUTED_Y}`,
    });
  return { lines, groups };
}

function spread(i: number, n: number, top: number, bottom: number): number {
  return n <= 1 ? (top + bottom) / 2 : Math.round(top + (i * (bottom - top)) / (n - 1));
}

function curve(x1: number, y1: number, x2: number, y2: number, move = false): string {
  const mid = Math.round((x1 + x2) / 2);
  return `${move ? `M ${x1} ${y1} ` : ''}C ${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`;
}
