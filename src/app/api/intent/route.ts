import { NextResponse } from "next/server";

type IntentAction = "analyze" | "join";

interface IntentRequestBody {
  text?: string;
  action?: IntentAction;
}

interface PoolPayload {
  id: string;
  title: string;
  category: string;
  landed_cost_kzt: number;
  current_count: number;
  target_moq: number;
  discount: number;
  status?: string;
}

interface IntentResponse {
  pool: PoolPayload;
  triggerDealFormed: boolean;
}

const PIPELINE_DELAY_MS = 2400;
const DEMO_POOL_ID = "pool_142";
const DEMO_TARGET_MOQ = 25;
const DEMO_TITLE = "Беспроводные наушники с шумоподавлением";
const DEMO_CATEGORY = "Электроника";
const DEMO_LANDED_COST_KZT = 14200;
const DEMO_DISCOUNT = 34;
const DEMO_DEFAULT_COUNT = 24;

// Demo-safe cache triggers for stage presentation.
const CACHED_TRIGGERS = [
  "presentation-demo",
  "pool_142",
  "headphone",
  "наушник",
  "шумоподав",
  "wh-1000",
  "airpods",
  "jbl",
  "temu.com",
  "aliexpress.com",
  "amazon.com",
] as const;

const demoCounter = new Map<string, number>([[DEMO_POOL_ID, DEMO_DEFAULT_COUNT]]);

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isCachedIntent(text: string): boolean {
  const lowered = text.toLowerCase();
  return CACHED_TRIGGERS.some((token) => lowered.includes(token));
}

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { url, serviceRole, anon };
}

async function supabaseFetch<T>(
  path: string,
  init: RequestInit = {},
  useServiceRole = true
): Promise<T | null> {
  const { url, serviceRole, anon } = getSupabaseConfig();
  const key = useServiceRole ? serviceRole : anon;
  if (!url || !key) return null;

  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) return null;

  if (response.status === 204) {
    return null;
  }

  return (await response.json()) as T;
}

async function readPoolCountFromDb(poolId: string): Promise<number | null> {
  const rows = await supabaseFetch<Array<{ current_count: number | null }>>(
    `pools?id=eq.${poolId}&select=current_count&limit=1`
  );
  if (!rows || rows.length === 0) return null;
  const current = rows[0]?.current_count;
  return typeof current === "number" ? current : null;
}

async function upsertDemoPool(currentCount: number, status: "collecting" | "formed"): Promise<void> {
  await supabaseFetch(
    "pools?on_conflict=id",
    {
      method: "POST",
      headers: {
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify([
        {
          id: DEMO_POOL_ID,
          title: DEMO_TITLE,
          category: DEMO_CATEGORY,
          landed_cost_kzt: DEMO_LANDED_COST_KZT,
          current_count: currentCount,
          target_moq: DEMO_TARGET_MOQ,
          discount: DEMO_DISCOUNT,
          status,
        },
      ]),
    },
    true
  );
}

async function ensureDemoCount(): Promise<number> {
  const dbCount = await readPoolCountFromDb(DEMO_POOL_ID);
  if (typeof dbCount === "number") {
    demoCounter.set(DEMO_POOL_ID, dbCount);
    return dbCount;
  }

  const memoryCount = demoCounter.get(DEMO_POOL_ID) ?? DEMO_DEFAULT_COUNT;
  await upsertDemoPool(memoryCount, memoryCount >= DEMO_TARGET_MOQ ? "formed" : "collecting");
  return memoryCount;
}

async function joinDemoPool(): Promise<{ count: number; triggerDealFormed: boolean; status: "collecting" | "formed" }> {
  const current = await ensureDemoCount();
  const next = Math.min(current + 1, DEMO_TARGET_MOQ);
  const formed = next >= DEMO_TARGET_MOQ;
  const status: "collecting" | "formed" = formed ? "formed" : "collecting";

  demoCounter.set(DEMO_POOL_ID, next);

  await supabaseFetch(
    `pools?id=eq.${DEMO_POOL_ID}`,
    {
      method: "PATCH",
      headers: {
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        current_count: next,
        status,
      }),
    },
    true
  );

  return {
    count: next,
    triggerDealFormed: formed,
    status,
  };
}

function buildPoolResponse(currentCount: number, status: "collecting" | "formed"): PoolPayload {
  return {
    id: DEMO_POOL_ID,
    title: DEMO_TITLE,
    category: DEMO_CATEGORY,
    landed_cost_kzt: DEMO_LANDED_COST_KZT,
    current_count: currentCount,
    target_moq: DEMO_TARGET_MOQ,
    discount: DEMO_DISCOUNT,
    status,
  };
}

export async function POST(request: Request) {
  let body: IntentRequestBody;
  try {
    body = (await request.json()) as IntentRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.text?.trim() ?? "";
  const action: IntentAction = body.action === "join" ? "join" : "analyze";

  if (!text) {
    return NextResponse.json({ error: "Field `text` is required" }, { status: 400 });
  }

  if (!isCachedIntent(text)) {
    return NextResponse.json(
      {
        pool: null,
        triggerDealFormed: false,
        message: "Для демо доступны только закешированные интенты",
      },
      { status: 200 }
    );
  }

  // Keep timing synchronized with visible frontend pipeline.
  await sleep(PIPELINE_DELAY_MS);

  if (action === "join") {
    const joined = await joinDemoPool();
    const response: IntentResponse = {
      pool: buildPoolResponse(joined.count, joined.status),
      triggerDealFormed: joined.triggerDealFormed,
    };
    return NextResponse.json(response, { status: 200 });
  }

  const current = await ensureDemoCount();
  const status: "collecting" | "formed" = current >= DEMO_TARGET_MOQ ? "formed" : "collecting";
  const response: IntentResponse = {
    pool: buildPoolResponse(current, status),
    triggerDealFormed: false,
  };

  return NextResponse.json(response, { status: 200 });
}
