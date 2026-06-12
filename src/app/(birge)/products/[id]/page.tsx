"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SEED, SHOP_STYLE, type Product, type SourceShop } from "@/lib/birge-products";
import { addToCartStorage, getCartIds } from "@/lib/cart-storage";
import { DealBanner } from "@/components/birge/DealBanner";

// ─── helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number) { return n.toLocaleString("ru-KZ") + " ₸"; }

function ShopBadge({ shop }: { shop: SourceShop }) {
  const s = SHOP_STYLE[shop];
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold",
      s.border, s.bg, s.text
    )}>
      <span className="h-2 w-2 rounded-full" style={{ background: s.dot }} />
      via {shop}
    </span>
  );
}

function PoolBar({ current, target, formed }: { current: number; target: number; formed: boolean }) {
  const pct = Math.min((current / target) * 100, 100);
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
      <div
        className={cn(
          "h-full rounded-full transition-all duration-700",
          formed
            ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
            : pct >= 80
            ? "bg-[#FF6363] shadow-[0_0_8px_rgba(255,99,99,0.55)]"
            : "bg-[#FF6363]/65"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function JoinerAvatars({ joiners, max = 8 }: { joiners: Product["joiners"]; max?: number }) {
  return (
    <div className="flex">
      {joiners.slice(0, max).map((j, i) => (
        <span key={i}
          className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full border-2 border-[#07080a] text-[9px] font-bold text-white"
          style={{ background: j.bg, marginLeft: i === 0 ? 0 : -9 }}>
          {j.initials}
        </span>
      ))}
    </div>
  );
}

// ─── page ──────────────────────────────────────────────────────────────────────
export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [dealBanner, setDealBanner] = useState<{
    poolId: number; productName: string; groupPrice: number; discount: number;
  } | null>(null);

  useEffect(() => {
    const found = SEED.find((p) => p.id === params.id) ?? null;
    setProduct(found);
    if (found) setJoined(getCartIds().includes(found.id));
  }, [params.id]);

  const handleJoin = async () => {
    if (!product || joining) return;
    setJoining(true);

    const nextCount = Math.min(product.poolCurrent + 1, product.poolTarget);
    const nowFormed = nextCount >= product.poolTarget;

    // Optimistically update UI immediately
    setProduct((p) =>
      p
        ? { ...p, poolCurrent: nextCount, formed: nowFormed,
            joiners: [...p.joiners, { initials: "ВЫ", bg: "#FF6363" }] }
        : p
    );

    // Call backend (fire and forget — UI already updated)
    try {
      const res = await fetch("/api/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: product.title, action: "join" }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          pool: { current_count: number } | null;
          triggerDealFormed: boolean;
        };
        if (data.pool?.current_count !== undefined) {
          setProduct((p) =>
            p ? { ...p, poolCurrent: data.pool!.current_count } : p
          );
        }
      }
    } catch {
      // network failure — optimistic update stays
    } finally {
      setJoining(false);
    }

    // Persist to cart (shared with dashboard via localStorage)
    addToCartStorage(product.id);
    setJoined(true);

    // Trigger deal banner if pool just formed
    if (nowFormed) {
      setTimeout(() => {
        setDealBanner({
          poolId: parseInt(product.id.replace(/\D/g, ""), 10),
          productName: product.title,
          groupPrice: product.birgePrice,
          discount: product.discount,
        });
      }, 400);
    }
  };

  const handleAfterDeal = () => {
    setDealBanner(null);
    // Navigate to dashboard and open the chat
    router.push(`/dashboard?openChat=${product?.id ?? ""}`);
  };

  if (!product) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-[14px] text-white/40">Загрузка товара…</p>
          <Link href="/dashboard" className="mt-4 block text-[12px] text-[#FF6363] hover:underline">
            ← Вернуться в витрину
          </Link>
        </div>
      </div>
    );
  }

  const pct = Math.round((product.poolCurrent / product.poolTarget) * 100);
  const remaining = product.poolTarget - product.poolCurrent;

  return (
    <>
      {dealBanner && (
        <DealBanner
          poolId={dealBanner.poolId}
          productName={dealBanner.productName}
          groupPrice={dealBanner.groupPrice}
          discount={dealBanner.discount}
          onClose={handleAfterDeal}
        />
      )}

      <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1100px]">

          {/* breadcrumb */}
          <nav className="mb-6 flex items-center gap-2 text-[12px]">
            <Link href="/dashboard" className="text-white/35 transition-colors hover:text-white/60">
              Витрина
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-white/35">{product.category}</span>
            <span className="text-white/20">/</span>
            <span className="text-white/55 line-clamp-1 max-w-[200px]">{product.title}</span>
          </nav>

          {/* main grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_420px]">

            {/* ── LEFT: image ── */}
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl bg-[#0d0f14]">
                {/* badges on image */}
                <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-[#07080a]/80 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FF6363] backdrop-blur-sm">
                    −{product.discount}%
                  </span>
                  {!product.formed && pct >= 90 && (
                    <span className="animate-pulse rounded-lg border border-[#FF6363]/30 bg-[#FF6363]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FF6363] backdrop-blur-sm">
                      ⚡ ПОСЛЕДНЕЕ МЕСТО
                    </span>
                  )}
                  {product.formed && (
                    <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-400 backdrop-blur-sm">
                      ✓ ОПТОВАЯ ЦЕНА АКТИВИРОВАНА
                    </span>
                  )}
                </div>

                <img
                  src={product.image}
                  alt={product.title}
                  className="aspect-[4/3] w-full object-cover"
                />

                {/* shop badge over image */}
                <div className="absolute bottom-4 left-4">
                  <ShopBadge shop={product.sourceShop} />
                </div>
              </div>

              {/* description */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0d0f14] p-5">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-white/30">
                  О товаре
                </p>
                <p className="text-[13.5px] leading-relaxed text-white/65">
                  {product.description}
                </p>
              </div>

              {/* specs */}
              {Object.keys(product.specs).length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d0f14]">
                  <div className="border-b border-white/[0.06] px-5 py-3">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-white/30">
                      Характеристики
                    </p>
                  </div>
                  <div className="divide-y divide-white/[0.04]">
                    {Object.entries(product.specs).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between px-5 py-3">
                        <span className="text-[12.5px] text-white/40">{key}</span>
                        <span className="text-right text-[12.5px] font-medium text-white/80">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── RIGHT: details + pool + CTA ── */}
            <div className="flex flex-col gap-5">

              {/* title + price block */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0d0f14] p-6">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/30">
                  {product.category}
                </p>
                <h1 className="mt-2 text-[22px] font-bold leading-tight tracking-tight text-white">
                  {product.title}
                </h1>
                <p className="mt-1 text-[13px] text-white/40">{product.subtitle}</p>

                <div className="mt-5 border-t border-white/[0.06] pt-5">
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <p className="text-[12px] text-white/30">Розница в {product.sourceShop}</p>
                      <p className="mt-0.5 text-[16px] font-medium text-white/35 line-through">
                        {fmt(product.retailPrice)}
                      </p>
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[12px] text-white/30">Цена IntentGrid</p>
                      <p className={cn(
                        "mt-0.5 text-[28px] font-bold leading-none",
                        product.formed ? "text-emerald-400" : "text-[#FF6363]"
                      )}>
                        {fmt(product.birgePrice)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#FF6363]/[0.07] px-3 py-2">
                    <span className="text-[12px] text-[#FF6363]">
                      Вы сэкономите{" "}
                      <strong>{fmt(product.retailPrice - product.birgePrice)}</strong>
                      {" "}({product.discount}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* pool progress block */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0d0f14] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-white/30">
                    Пул участников
                  </p>
                  <span className="font-mono text-[12px] font-bold text-white">
                    {product.poolCurrent}
                    <span className="text-white/35">/{product.poolTarget}</span>
                  </span>
                </div>

                <PoolBar
                  current={product.poolCurrent}
                  target={product.poolTarget}
                  formed={product.formed}
                />

                <div className="mt-3 flex items-center justify-between">
                  <JoinerAvatars joiners={product.joiners} />
                  <span className="text-[11px] text-white/35">
                    {product.formed
                      ? "Пул закрыт"
                      : `${pct}% до оптовой цены`}
                  </span>
                </div>

                <p className={cn(
                  "mt-3 rounded-xl px-3 py-2.5 text-[12px]",
                  product.formed
                    ? "border border-emerald-400/20 bg-emerald-500/[0.06] text-emerald-400"
                    : remaining === 1
                    ? "border border-[#FF6363]/25 bg-[#FF6363]/[0.06] font-semibold text-[#FF6363]"
                    : "border border-white/[0.07] bg-white/[0.025] text-white/45"
                )}>
                  {product.formed
                    ? "Групповая закупка уже запущена. IntentGrid формирует заказ."
                    : remaining === 1
                    ? "⚡ Остался 1 участник — следующий замкнёт сделку для всего города!"
                    : `Осталось ${remaining} участников до оптовой цены`}
                </p>
              </div>

              {/* CTA block */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0d0f14] p-6">
                {product.formed ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4 text-center">
                      <p className="text-[14px] font-bold text-emerald-400">
                        ОПТОВАЯ ЦЕНА АКТИВИРОВАНА ✓
                      </p>
                      <p className="mt-1 text-[11.5px] text-white/40">
                        Все {product.poolTarget} участников собраны. Групповая закупка запущена.
                      </p>
                    </div>
                    <Link href="/dashboard"
                      className="flex h-11 w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[13px] font-medium text-white/60 transition-colors hover:bg-white/[0.08]">
                      ← Вернуться в витрину
                    </Link>
                  </div>
                ) : joined ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4 text-center">
                      <p className="text-[13px] font-bold text-emerald-400">Вы в пуле ✓</p>
                      <p className="mt-1 text-[11.5px] text-white/40">
                        Ещё {product.poolTarget - product.poolCurrent} участников до оптовой цены.
                      </p>
                    </div>
                    <Link href="/dashboard"
                      className="flex h-11 w-full items-center justify-center rounded-xl bg-white/[0.05] border border-white/10 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/[0.08]">
                      Открыть чат пула →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button
                      onClick={handleJoin}
                      disabled={joining}
                      className={cn(
                        "h-12 w-full rounded-xl text-[14px] font-bold text-white transition-all active:scale-[0.98]",
                        joining
                          ? "cursor-not-allowed bg-[#FF6363]/60"
                          : "bg-[#FF6363] hover:bg-[#ff4d4d] hover:shadow-[0_0_32px_rgba(255,99,99,0.45)]"
                      )}>
                      {joining ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.25)" strokeWidth="2"/>
                            <path d="M8 2A6 6 0 0 1 14 8" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                          </svg>
                          Проверяем eSIM ID…
                        </span>
                      ) : remaining === 1
                        ? "⚡ Встать в пул · Замкнуть сделку"
                        : "Вступить в пул"}
                    </button>
                    <p className="text-center text-[10.5px] text-white/20">
                      Оплата только после формирования пула · Защита eSIM
                    </p>
                  </div>
                )}
              </div>

              {/* back link */}
              <Link href="/dashboard"
                className="flex items-center gap-1.5 text-[12px] text-white/25 transition-colors hover:text-white/50">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Вернуться в витрину
              </Link>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
