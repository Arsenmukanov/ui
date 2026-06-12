interface PoolRow {
  id: string;
  title: string;
  category: string;
  landed_cost_kzt: number;
  current_count: number;
  target_moq: number;
  status: string;
}

interface ClusterAggregate {
  key: string;
  category: string;
  skuTitle: string;
  volumeKzt: number;
  buyers: number;
  status: "formed" | "collecting" | "forming";
}

const FALLBACK_ROWS: PoolRow[] = [
  {
    id: "pool_142",
    title: "Беспроводные наушники с шумоподавлением",
    category: "Электроника",
    landed_cost_kzt: 14200,
    current_count: 25,
    target_moq: 25,
    status: "formed",
  },
  {
    id: "pool_206",
    title: "Робот-пылесос S10+",
    category: "Бытовая техника",
    landed_cost_kzt: 120000,
    current_count: 11,
    target_moq: 20,
    status: "collecting",
  },
  {
    id: "pool_233",
    title: "Протеин ON 2.27 кг",
    category: "Спорт",
    landed_cost_kzt: 28000,
    current_count: 31,
    target_moq: 40,
    status: "collecting",
  },
];

function formatMoney(value: number): string {
  return `${value.toLocaleString("ru-KZ")} ₸`;
}

function normalizeStatus(status: string): "formed" | "collecting" | "forming" {
  if (status === "formed") return "formed";
  if (status === "collecting") return "collecting";
  return "forming";
}

function statusLabel(status: "formed" | "collecting" | "forming") {
  if (status === "formed") return "Сформирован";
  if (status === "collecting") return "Идёт сбор";
  return "Формируется";
}

function statusClass(status: "formed" | "collecting" | "forming") {
  if (status === "formed") return "text-emerald-400";
  if (status === "collecting") return "text-[#FF6363]";
  return "text-white/50";
}

async function fetchPools(): Promise<PoolRow[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return FALLBACK_ROWS;
  }

  const response = await fetch(
    `${url}/rest/v1/pools?select=id,title,category,landed_cost_kzt,current_count,target_moq,status&order=category.asc,title.asc`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return FALLBACK_ROWS;
  }

  const rows = (await response.json()) as PoolRow[];
  return rows.length > 0 ? rows : FALLBACK_ROWS;
}

function buildAggregates(rows: PoolRow[]): ClusterAggregate[] {
  const grouped = new Map<string, ClusterAggregate>();

  for (const row of rows) {
    const key = `${row.title}__${row.category}`;
    const existing = grouped.get(key);
    const lineVolume = row.landed_cost_kzt * row.current_count;
    const status = normalizeStatus(row.status);

    if (!existing) {
      grouped.set(key, {
        key,
        category: row.category,
        skuTitle: row.title,
        volumeKzt: lineVolume,
        buyers: row.current_count,
        status,
      });
      continue;
    }

    existing.volumeKzt += lineVolume;
    existing.buyers += row.current_count;
    if (existing.status !== "formed" && status === "formed") {
      existing.status = "formed";
    } else if (existing.status === "forming" && status === "collecting") {
      existing.status = "collecting";
    }
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.status !== b.status) {
      if (a.status === "formed") return -1;
      if (b.status === "formed") return 1;
      if (a.status === "collecting") return -1;
      if (b.status === "collecting") return 1;
    }
    return b.volumeKzt - a.volumeKzt;
  });
}

export default async function B2BPage() {
  const rows = await fetchPools();
  const aggregates = buildAggregates(rows);

  return (
    <main className="min-h-screen bg-[#07080a] px-4 py-10 text-white">
      <div className="mx-auto w-full max-w-[1080px]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/35">
              B2B · Алматы · Оптовый триггер спроса
            </p>
            <h1 className="mt-2 text-[26px] font-semibold tracking-tight">
              Пулы спроса для фабрик и оптовиков
            </h1>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-2 text-right">
            <p className="font-mono text-[11px] text-white/35">Активных кластеров</p>
            <p className="text-[18px] font-semibold text-[#FF6363]">{aggregates.length}</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f14]">
          <div className="grid grid-cols-[1.2fr_180px_220px_160px] border-b border-white/10 px-5 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-white/30">
              Кластер спроса (SKU/Категория)
            </p>
            <p className="text-right font-mono text-[11px] uppercase tracking-wider text-white/30">
              Объем пула (₸)
            </p>
            <p className="text-right font-mono text-[11px] uppercase tracking-wider text-white/30">
              Готовые покупатели (QTY)
            </p>
            <p className="text-right font-mono text-[11px] uppercase tracking-wider text-white/30">
              Статус сбора
            </p>
          </div>

          {aggregates.map((item) => (
            <div
              key={item.key}
              className="grid grid-cols-[1.2fr_180px_220px_160px] items-center border-b border-white/[0.06] px-5 py-3.5 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-white">{item.skuTitle}</p>
                <p className="mt-1 text-[11px] text-white/35">{item.category}</p>
              </div>
              <p className="text-right font-mono text-[12px] text-white/80">{formatMoney(item.volumeKzt)}</p>
              <p className="text-right font-mono text-[12px] text-white/80">{item.buyers}</p>
              <p className={`text-right text-[12px] font-semibold ${statusClass(item.status)}`}>
                {statusLabel(item.status)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
