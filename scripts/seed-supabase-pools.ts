import { createClient } from "@supabase/supabase-js";

type Category =
  | "Электроника"
  | "Красота"
  | "Одежда"
  | "Гейминг"
  | "Обувь"
  | "Аксессуары"
  | "ТВ и аудио"
  | "Бытовая техника";

type Shop = "Kaspi.kz" | "Sulpak" | "Farfetch";

interface Template {
  base: string;
  shop: Shop;
  minRetail: number;
  maxRetail: number;
  imageQuery: string;
}

interface PoolRow {
  id: string;
  title: string;
  category: Category;
  source_shop: Shop;
  retail_price: number;
  birge_price: number;
  landed_cost_kzt: number;
  current_count: number;
  target_moq: number;
  discount: number;
  status: "collecting" | "formed";
  image_url: string;
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY env vars"
  );
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const CATEGORIES: Category[] = [
  "Электроника",
  "Красота",
  "Одежда",
  "Гейминг",
  "Обувь",
  "Аксессуары",
  "ТВ и аудио",
  "Бытовая техника",
];

const VARIANTS = [
  "Pro",
  "Max",
  "Ultra",
  "Plus",
  "SE",
  "Edition",
  "2024",
  "2025",
  "Premium",
  "Studio",
  "Classic",
  "Advanced",
];

const TEMPLATES: Record<Category, Template[]> = {
  "Электроника": [
    { base: "iPhone 15 Pro Max", shop: "Sulpak", minRetail: 520000, maxRetail: 760000, imageQuery: "iphone smartphone" },
    { base: "Samsung Galaxy S24 Ultra", shop: "Sulpak", minRetail: 450000, maxRetail: 690000, imageQuery: "samsung smartphone" },
    { base: "MacBook Air M3 15", shop: "Sulpak", minRetail: 640000, maxRetail: 920000, imageQuery: "macbook laptop" },
    { base: "Xiaomi 14", shop: "Kaspi.kz", minRetail: 280000, maxRetail: 490000, imageQuery: "android smartphone" },
    { base: "iPad Pro 12.9", shop: "Sulpak", minRetail: 420000, maxRetail: 760000, imageQuery: "tablet ipad" },
    { base: "Apple Watch Series 9", shop: "Kaspi.kz", minRetail: 180000, maxRetail: 340000, imageQuery: "smartwatch wearable" },
  ],
  "Красота": [
    { base: "Dyson Airwrap", shop: "Kaspi.kz", minRetail: 290000, maxRetail: 360000, imageQuery: "dyson airwrap hair" },
    { base: "Dyson Supersonic", shop: "Kaspi.kz", minRetail: 220000, maxRetail: 300000, imageQuery: "hair dryer beauty" },
    { base: "Foreo Luna 4", shop: "Kaspi.kz", minRetail: 85000, maxRetail: 165000, imageQuery: "skincare device" },
    { base: "Philips Lumea Prestige", shop: "Sulpak", minRetail: 185000, maxRetail: 340000, imageQuery: "beauty epilator" },
    { base: "Braun Silk-epil", shop: "Sulpak", minRetail: 65000, maxRetail: 130000, imageQuery: "epilator beauty" },
    { base: "GHD Platinum Styler", shop: "Kaspi.kz", minRetail: 120000, maxRetail: 230000, imageQuery: "hair straightener" },
  ],
  "Одежда": [
    { base: "Maison Margiela Hoodie", shop: "Farfetch", minRetail: 180000, maxRetail: 380000, imageQuery: "hoodie fashion streetwear" },
    { base: "Balenciaga Oversize Tee", shop: "Farfetch", minRetail: 150000, maxRetail: 320000, imageQuery: "designer tshirt" },
    { base: "Off-White Sweatshirt", shop: "Farfetch", minRetail: 160000, maxRetail: 340000, imageQuery: "streetwear sweatshirt" },
    { base: "Fear of God Essentials", shop: "Farfetch", minRetail: 95000, maxRetail: 190000, imageQuery: "minimal hoodie" },
    { base: "Palm Angels Track Jacket", shop: "Farfetch", minRetail: 190000, maxRetail: 360000, imageQuery: "track jacket fashion" },
    { base: "Stone Island Overshirt", shop: "Farfetch", minRetail: 210000, maxRetail: 420000, imageQuery: "overshirt menswear" },
  ],
  "Гейминг": [
    { base: "PlayStation 5 Slim", shop: "Kaspi.kz", minRetail: 230000, maxRetail: 360000, imageQuery: "playstation console" },
    { base: "Xbox Series X", shop: "Sulpak", minRetail: 240000, maxRetail: 390000, imageQuery: "xbox console" },
    { base: "Nintendo Switch OLED", shop: "Kaspi.kz", minRetail: 150000, maxRetail: 260000, imageQuery: "nintendo switch" },
    { base: "Meta Quest 3", shop: "Sulpak", minRetail: 280000, maxRetail: 480000, imageQuery: "vr headset gaming" },
    { base: "DualSense Edge", shop: "Kaspi.kz", minRetail: 105000, maxRetail: 180000, imageQuery: "game controller" },
    { base: "ASUS ROG Ally", shop: "Sulpak", minRetail: 290000, maxRetail: 470000, imageQuery: "handheld gaming" },
  ],
  "Обувь": [
    { base: "Balenciaga Cargo Sneakers", shop: "Farfetch", minRetail: 320000, maxRetail: 620000, imageQuery: "luxury sneakers" },
    { base: "New Balance 9060", shop: "Farfetch", minRetail: 120000, maxRetail: 260000, imageQuery: "new balance sneakers" },
    { base: "Nike Air Jordan 1", shop: "Farfetch", minRetail: 140000, maxRetail: 310000, imageQuery: "jordan sneakers" },
    { base: "Adidas Samba OG", shop: "Farfetch", minRetail: 85000, maxRetail: 190000, imageQuery: "adidas samba" },
    { base: "Alexander McQueen Oversized", shop: "Farfetch", minRetail: 260000, maxRetail: 480000, imageQuery: "designer sneakers" },
    { base: "Maison Margiela Replica", shop: "Farfetch", minRetail: 210000, maxRetail: 420000, imageQuery: "replica sneakers" },
  ],
  "Аксессуары": [
    { base: "Jacquemus Le Chiquito", shop: "Farfetch", minRetail: 250000, maxRetail: 520000, imageQuery: "luxury bag" },
    { base: "Ray-Ban Wayfarer", shop: "Farfetch", minRetail: 65000, maxRetail: 180000, imageQuery: "sunglasses fashion" },
    { base: "Prada Re-Nylon Bag", shop: "Farfetch", minRetail: 420000, maxRetail: 760000, imageQuery: "prada bag" },
    { base: "Gucci GG Belt", shop: "Farfetch", minRetail: 170000, maxRetail: 330000, imageQuery: "luxury belt" },
    { base: "Celine Triomphe Wallet", shop: "Farfetch", minRetail: 190000, maxRetail: 360000, imageQuery: "wallet luxury" },
    { base: "Bottega Veneta Cassette", shop: "Farfetch", minRetail: 520000, maxRetail: 950000, imageQuery: "designer handbag" },
  ],
  "ТВ и аудио": [
    { base: "LG OLED C3 55", shop: "Sulpak", minRetail: 520000, maxRetail: 890000, imageQuery: "oled tv" },
    { base: "Sony BRAVIA XR 65", shop: "Sulpak", minRetail: 680000, maxRetail: 1200000, imageQuery: "sony tv" },
    { base: "Samsung QLED Q80 55", shop: "Kaspi.kz", minRetail: 440000, maxRetail: 760000, imageQuery: "qled tv" },
    { base: "JBL PartyBox 310", shop: "Kaspi.kz", minRetail: 180000, maxRetail: 310000, imageQuery: "party speaker" },
    { base: "Sonos Arc Soundbar", shop: "Sulpak", minRetail: 420000, maxRetail: 740000, imageQuery: "soundbar" },
    { base: "Marshall Stanmore III", shop: "Kaspi.kz", minRetail: 160000, maxRetail: 300000, imageQuery: "speaker audio" },
  ],
  "Бытовая техника": [
    { base: "Xiaomi Robot Vacuum X10+", shop: "Kaspi.kz", minRetail: 180000, maxRetail: 330000, imageQuery: "robot vacuum" },
    { base: "DeLonghi Magnifica Evo", shop: "Kaspi.kz", minRetail: 210000, maxRetail: 390000, imageQuery: "coffee machine" },
    { base: "Dyson V15 Detect", shop: "Sulpak", minRetail: 270000, maxRetail: 490000, imageQuery: "vacuum cleaner" },
    { base: "Bosch Series 6 Dishwasher", shop: "Sulpak", minRetail: 340000, maxRetail: 680000, imageQuery: "dishwasher kitchen" },
    { base: "LG WashTower", shop: "Sulpak", minRetail: 580000, maxRetail: 1100000, imageQuery: "washing machine" },
    { base: "Instant Pot Duo Crisp", shop: "Kaspi.kz", minRetail: 95000, maxRetail: 210000, imageQuery: "multicooker" },
  ],
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function roundToThousand(value: number): number {
  return Math.round(value / 1000) * 1000;
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-zа-я0-9]+/gi, "_").replace(/^_+|_+$/g, "");
}

function imageUrl(query: string, sig: number): string {
  return `https://source.unsplash.com/1200x1200/?${encodeURIComponent(query)}&sig=${sig}`;
}

function buildRowsForCategory(category: Category, perCategory: number): PoolRow[] {
  const templates = TEMPLATES[category];
  const rows: PoolRow[] = [];

  for (let i = 1; i <= perCategory; i++) {
    const template = templates[(i - 1) % templates.length];
    const variant = VARIANTS[(i - 1) % VARIANTS.length];
    const id = `pool_${slugify(category)}_${String(i).padStart(2, "0")}`;
    const retail = roundToThousand(randInt(template.minRetail, template.maxRetail));
    const discount = randInt(20, 40);
    const birge = Math.max(1000, roundToThousand(retail * (1 - discount / 100)));
    const moq = randInt(10, 30);
    const current = randInt(2, Math.max(2, moq - 1));

    rows.push({
      id,
      title: `${template.base} ${variant}`.trim(),
      category,
      source_shop: template.shop,
      retail_price: retail,
      birge_price: birge,
      landed_cost_kzt: birge,
      current_count: current,
      target_moq: moq,
      discount,
      status: current >= moq ? "formed" : "collecting",
      image_url: imageUrl(template.imageQuery, Math.abs(hashCode(`${category}_${i}_${template.base}`))),
    });
  }

  return rows;
}

function hashCode(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

function enforceDysonTrigger(rows: PoolRow[]) {
  const idx = rows.findIndex(
    (r) =>
      r.category === "Красота" &&
      r.source_shop === "Kaspi.kz" &&
      r.title.toLowerCase().includes("dyson airwrap")
  );

  const dyson: PoolRow = {
    id: "pool_krasota_01",
    title: "Dyson Airwrap Complete Long",
    category: "Красота",
    source_shop: "Kaspi.kz",
    retail_price: 330000,
    birge_price: 220000,
    landed_cost_kzt: 220000,
    current_count: 9,
    target_moq: 10,
    discount: 33,
    status: "collecting",
    image_url: imageUrl("dyson airwrap hair beauty", 301001),
  };

  if (idx >= 0) {
    rows[idx] = dyson;
  } else {
    rows.unshift(dyson);
  }
}

async function chunkInsert(rows: PoolRow[], chunkSize = 120) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from("pools").insert(chunk);
    if (error) throw error;
  }
}

async function run() {
  const perCategory = 30;
  const allRows: PoolRow[] = [];

  for (const category of CATEGORIES) {
    allRows.push(...buildRowsForCategory(category, perCategory));
  }

  enforceDysonTrigger(allRows);

  // optional cleanup before seeding
  const { error: deleteError } = await supabase
    .from("pools")
    .delete()
    .in("category", CATEGORIES);
  if (deleteError) throw deleteError;

  await chunkInsert(allRows, 120);

  console.log(`Seed done: ${allRows.length} rows inserted into pools.`);
}

run().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});

