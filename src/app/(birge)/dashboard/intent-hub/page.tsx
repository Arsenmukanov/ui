"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/birge/ThemeToggle";
import { SHOP_STYLE, type SourceShop } from "@/lib/birge-products";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ProductHit {
  id: string;
  title: string;
  category: string;
  image: string;
  retailPrice: number;
  birgePrice: number;
  discount: number;
  poolCurrent: number;
  poolTarget: number;
  sourceShop: SourceShop;
}

interface ApiResponse {
  reply: string;
  products: ProductHit[];
  usage: { prompt_tokens: number; completion_tokens: number } | null;
}

interface Turn {
  id: string;
  query: string;
  reply: string;
  products: ProductHit[];
  tokens: number | null;
}

// ── Lightweight Markdown → JSX renderer ──────────────────────────────────────
function MarkdownBlock({ text }: { text: string }) {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) { i++; continue; }

    if (trimmed.startsWith("### ")) {
      nodes.push(<h3 key={i} className="mt-4 mb-1.5 text-[14px] font-semibold text-stone-800 dark:text-white/90">{inlineFormat(trimmed.slice(4))}</h3>);
      i++; continue;
    }
    if (trimmed.startsWith("## ")) {
      nodes.push(<h2 key={i} className="mt-5 mb-2 text-[15px] font-bold text-stone-900 dark:text-white">{inlineFormat(trimmed.slice(3))}</h2>);
      i++; continue;
    }
    if (trimmed.startsWith("# ")) {
      nodes.push(<h1 key={i} className="mt-5 mb-2 text-[16px] font-bold text-stone-900 dark:text-white">{inlineFormat(trimmed.slice(2))}</h1>);
      i++; continue;
    }
    if (/^[-*_]{3,}$/.test(trimmed)) {
      nodes.push(<hr key={i} className="my-3 border-black/[0.08] dark:border-white/[0.08]" />);
      i++; continue;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i].trim();
        if (l.startsWith("- ") || l.startsWith("* ")) { items.push(l.slice(2)); i++; } else break;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-3">
          {items.map((item, idx) => (
            <li key={idx} className="flex gap-2 text-[13px] leading-relaxed text-stone-600 dark:text-white/70">
              <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6363]/70" />
              <span>{inlineFormat(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i].trim();
        if (/^\d+\.\s/.test(l)) { items.push(l.replace(/^\d+\.\s/, "")); i++; } else break;
      }
      nodes.push(
        <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-3">
          {items.map((item, idx) => (
            <li key={idx} className="flex gap-2 text-[13px] leading-relaxed text-stone-600 dark:text-white/70">
              <span className="shrink-0 font-mono text-[11px] text-[#FF6363]/80 mt-[2px]">{idx + 1}.</span>
              <span>{inlineFormat(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }
    if (trimmed.startsWith("> ")) {
      nodes.push(<blockquote key={i} className="my-2 border-l-2 border-[#FF6363]/40 pl-3 text-[12.5px] italic text-stone-500 dark:text-white/45">{inlineFormat(trimmed.slice(2))}</blockquote>);
      i++; continue;
    }
    if (trimmed.startsWith("```")) {
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) { codeLines.push(lines[i]); i++; }
      i++;
      nodes.push(<pre key={`code-${i}`} className="my-3 overflow-x-auto rounded-xl border border-black/[0.07] bg-black/[0.03] p-3 font-mono text-[11.5px] text-stone-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/60">{codeLines.join("\n")}</pre>);
      continue;
    }
    nodes.push(<p key={i} className="text-[13.5px] leading-relaxed text-stone-600 dark:text-white/70">{inlineFormat(trimmed)}</p>);
    i++;
  }
  return <div className="space-y-1">{nodes}</div>;
}

function inlineFormat(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i} className="font-semibold text-stone-900 dark:text-white/90">{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*"))
      return <em key={i} className="italic text-stone-700 dark:text-white/75">{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.endsWith("`"))
      return <code key={i} className="rounded bg-black/[0.06] px-1 py-0.5 font-mono text-[11.5px] text-[#FF6363]/90 dark:bg-white/[0.07]">{part.slice(1, -1)}</code>;
    return part;
  });
}

// ── Product mini-card ─────────────────────────────────────────────────────────
function ProductMiniCard({ p }: { p: ProductHit }) {
  const left = p.poolTarget - p.poolCurrent;
  const pct = Math.min((p.poolCurrent / p.poolTarget) * 100, 100);
  const shop = SHOP_STYLE[p.sourceShop] ?? SHOP_STYLE["Kaspi.kz"];
  const urgent = left <= 2;

  return (
    <Link href={`/products/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border transition-all duration-200 backdrop-blur-md border-black/[0.05] bg-white/70 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-black/[0.10] hover:shadow-[0_8px_30px_rgba(0,0,0,0.07)] dark:border-white/[0.08] dark:bg-white/[0.025] dark:shadow-none dark:hover:border-white/[0.15] dark:hover:bg-white/[0.04] dark:hover:shadow-[0_0_24px_rgba(255,99,99,0.08)]">

      {/* image */}
      <div className="relative h-[110px] w-full overflow-hidden bg-stone-100 dark:bg-[#0d0f14]">
        <img src={p.image} alt={p.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        {urgent && (
          <span className="absolute left-2 top-2 rounded-md bg-[#FF6363] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-[0_0_8px_rgba(255,99,99,0.5)]">
            HOT {left === 1 ? "🔥 1 место" : `${left} места`}
          </span>
        )}
        <span className={cn(
          "absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border font-mono font-medium",
          shop.border, shop.bg, shop.text, "px-1.5 py-0.5 text-[9px]"
        )}>
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: shop.dot }} />
          {p.sourceShop}
        </span>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 text-[12px] font-medium leading-snug text-stone-800 dark:text-white/85">{p.title}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-[14px] font-bold text-[#FF6363]">
            {p.birgePrice.toLocaleString("ru-KZ")} ₸
          </span>
          <span className="text-[10px] line-through text-stone-300 dark:text-white/30">
            {p.retailPrice.toLocaleString("ru-KZ")} ₸
          </span>
          <span className="ml-auto rounded-md bg-[#FF6363]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF6363]">
            −{p.discount}%
          </span>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] text-stone-400 dark:text-white/30">{p.poolCurrent}/{p.poolTarget} уч.</span>
            <span className={cn("text-[10px] font-mono", urgent ? "text-[#FF6363]" : "text-stone-300 dark:text-white/25")}>
              {left <= 0 ? "Пул закрыт ✓" : `−${left} до MOQ`}
            </span>
          </div>
          <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.06]">
            <div className={cn("h-full rounded-full transition-all",
              pct >= 100 ? "bg-emerald-400" : urgent ? "bg-[#FF6363] shadow-[0_0_5px_rgba(255,99,99,0.5)]" : "bg-[#FF6363]/60")}
              style={{ width: `${pct}%` }} />
          </div>
        </div>
        <span className="mt-auto flex h-7 w-full items-center justify-center rounded-xl text-[11px] font-semibold transition-colors bg-[#FF6363]/10 text-[#FF6363] group-hover:bg-[#FF6363]/20">
          Вступить в пул →
        </span>
      </div>
    </Link>
  );
}

// ── Scanning animation label ──────────────────────────────────────────────────
const SCAN_PHRASES = [
  "DeepSeek анализирует каталоги Kaspi, Sulpak и Farfetch…",
  "Сравниваю цены по 120 активным пулам…",
  "Ищу лучшее совпадение по вашему запросу…",
  "Вычисляю оптовую экономию и прогресс пулов…",
  "Почти готово — формирую рекомендации…",
];

function ScanLabel() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % SCAN_PHRASES.length), 1400);
    return () => clearInterval(t);
  }, []);
  return <span className="text-[12px] text-stone-400 dark:text-white/40 transition-all duration-700">{SCAN_PHRASES[idx]}</span>;
}

// ── Quick-prompt chips ────────────────────────────────────────────────────────
const CHIPS = [
  "Какой пул самый выгодный?",
  "Что ближе всего к закрытию MOQ?",
  "Хочу беспроводные наушники",
  "Посоветуй что-то для геймера",
  "Лучшие товары для красоты",
  "Смартфон до 200 000 ₸",
];

// ── Main page ─────────────────────────────────────────────────────────────────
export default function IntentHubPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const buildHistory = useCallback(() => {
    return turns.slice(-3).flatMap(t => [
      { role: "user" as const, content: t.query },
      { role: "assistant" as const, content: t.reply },
    ]);
  }, [turns]);

  const handleSubmit = useCallback(async (text?: string) => {
    const q = (text ?? query).trim();
    if (!q || loading) return;
    setQuery("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history: buildHistory() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as ApiResponse;
      setTurns(prev => [...prev, {
        id: `turn-${Date.now()}`,
        query: q,
        reply: data.reply,
        products: data.products ?? [],
        tokens: data.usage ? data.usage.prompt_tokens + data.usage.completion_tokens : null,
      }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setLoading(false);
    }
  }, [query, loading, buildHistory]);

  useEffect(() => {
    if (turns.length > 0) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }, [turns, loading]);

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setQuery(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  return (
    <main className="relative flex h-screen flex-col overflow-hidden transition-colors duration-300 bg-[#f0ede8] dark:bg-[#07080a]">

      {/* ── Background neon glows ── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full blur-[120px] bg-[#FF6363]/[0.06] dark:bg-[#FF6363]/[0.09]" />
        <div className="absolute -right-60 top-1/3 h-[600px] w-[600px] rounded-full blur-[150px] bg-[#c4b5fd]/[0.07] dark:bg-[#a78bfa]/[0.06]" />
        <div className="absolute bottom-0 left-1/2 h-[400px] w-[400px] -translate-x-1/2 rounded-full blur-[110px] bg-[#7dd3fc]/[0.06] dark:bg-[#56C2FF]/[0.05]" />
      </div>

      {/* ── Top bar ── */}
      <header className="relative z-10 flex items-center gap-3 border-b px-5 py-3.5 transition-colors duration-300 border-black/[0.05] bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-transparent">
        <button onClick={() => router.push("/dashboard")}
          className="flex items-center gap-1.5 text-[12px] transition-colors text-stone-400 hover:text-stone-700 dark:text-white/30 dark:hover:text-white/65">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Витрина
        </button>
        <span className="text-stone-300 dark:text-white/15">/</span>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-stone-700 dark:text-white/80">
          <span className="text-base">✨</span> Хочу+
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-[#a78bfa]/20 bg-[#a78bfa]/5 px-2.5 py-1 text-[10.5px] text-[#a78bfa]/70">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#a78bfa]" />
            Llama LLM · 120 пулов
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* ── Scrollable conversation area ── */}
      <div className="relative z-10 flex-1 overflow-y-auto">

        {/* Hero */}
        {turns.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FF6363]/20 bg-[#FF6363]/10 text-[28px] shadow-[0_0_32px_rgba(255,99,99,0.12)]">
              ✨
            </div>
            <h1 className="bg-clip-text text-[26px] font-bold leading-tight tracking-tight text-transparent bg-gradient-to-br from-stone-900 via-stone-700 to-stone-500 dark:from-white dark:via-white/80 dark:to-white/35">
              Умный поиск по пулам
            </h1>
            <p className="mt-2 max-w-[400px] text-[13px] leading-relaxed text-stone-400 dark:text-white/35">
              Интеллектуальный поиск по 120 активным пулам маркетплейсов через Llama LLM
            </p>
            <div className="mt-7 flex max-w-[520px] flex-wrap justify-center gap-2">
              {CHIPS.map(chip => (
                <button key={chip}
                  onClick={() => handleSubmit(chip)}
                  className="rounded-full border px-3.5 py-1.5 text-[12px] backdrop-blur-sm transition-all border-black/[0.07] bg-white/60 text-stone-500 hover:border-black/[0.12] hover:bg-white/80 hover:text-stone-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/50 dark:hover:border-white/[0.14] dark:hover:bg-white/[0.06] dark:hover:text-white/80">
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation turns */}
        {turns.map(turn => (
          <div key={turn.id} className="mx-auto max-w-[760px] px-5 py-5">
            {/* User query */}
            <div className="mb-5 flex justify-end">
              <div className="max-w-[75%] rounded-2xl rounded-br-sm border px-4 py-2.5 text-[13.5px] leading-relaxed backdrop-blur-sm border-black/[0.06] bg-white/70 text-stone-800 dark:border-white/[0.07] dark:bg-white/[0.05] dark:text-white/85">
                {turn.query}
              </div>
            </div>

            {/* AI response card */}
            <div className="overflow-hidden rounded-2xl border backdrop-blur-md transition-colors duration-300 border-black/[0.05] bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-white/[0.02] dark:shadow-none">
              <div className="flex items-center gap-2.5 border-b px-4 py-2.5 border-black/[0.05] dark:border-white/[0.05]">
                <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[#a78bfa]/15">
                  <span className="text-[11px]">🤖</span>
                </div>
                <span className="font-mono text-[10.5px] text-[#a78bfa]/70 uppercase tracking-widest">IntentGrid AI · Llama</span>
                {turn.tokens !== null && (
                  <span className="ml-auto font-mono text-[10px] text-stone-300 dark:text-white/20">
                    {turn.tokens.toLocaleString()} токенов
                  </span>
                )}
              </div>
              <div className="px-5 py-4">
                <MarkdownBlock text={turn.reply} />
              </div>
              {turn.products.length > 0 && (
                <div className="border-t px-4 pb-4 pt-3 border-black/[0.05] dark:border-white/[0.05]">
                  <p className="mb-3 text-[11px] font-medium uppercase tracking-widest text-stone-400 dark:text-white/25">
                    Найденные товары · {turn.products.length}
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {turn.products.map(p => <ProductMiniCard key={p.id} p={p} />)}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading skeleton */}
        {loading && (
          <div className="mx-auto max-w-[760px] px-5 py-5">
            <div className="overflow-hidden rounded-2xl border backdrop-blur-md border-black/[0.05] bg-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-white/[0.02] dark:shadow-none">
              <div className="flex items-center gap-2.5 border-b px-4 py-2.5 border-black/[0.05] dark:border-white/[0.05]">
                <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[#a78bfa]/15">
                  <span className="text-[11px] animate-spin inline-block">⚙</span>
                </div>
                <span className="font-mono text-[10.5px] text-[#a78bfa]/70 uppercase tracking-widest">IntentGrid AI · Llama</span>
              </div>
              {/* Running neon line */}
              <div className="relative h-[2px] w-full overflow-hidden bg-black/[0.05] dark:bg-white/[0.04]">
                <div className="absolute inset-y-0 w-1/3 animate-[scan_1.6s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-transparent via-[#FF6363] to-transparent" />
              </div>
              <div className="px-5 py-5 space-y-3">
                <ScanLabel />
                {[70, 90, 55, 80].map((w, i) => (
                  <div key={i} className="h-3 animate-pulse rounded-full bg-black/[0.05] dark:bg-white/[0.05]"
                    style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mx-auto max-w-[760px] px-5 pb-4">
            <div className="flex items-start gap-3 rounded-2xl border border-red-400/25 bg-red-50 px-4 py-3.5 dark:border-red-500/20 dark:bg-red-500/5">
              <span className="text-[16px]">⚠</span>
              <div>
                <p className="text-[13px] font-medium text-red-500 dark:text-red-400/90">Ошибка запроса</p>
                <p className="mt-0.5 text-[12px] text-stone-400 dark:text-white/40">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="ml-auto text-[11px] text-stone-300 hover:text-stone-500 dark:text-white/25 dark:hover:text-white/50">✕</button>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar (fixed bottom) ── */}
      <div className="relative z-10 border-t px-4 py-3 backdrop-blur-xl transition-colors duration-300 border-black/[0.05] bg-white/80 dark:border-white/[0.06] dark:bg-[#08090c]/80">
        <div className={cn(
          "relative overflow-hidden rounded-2xl border transition-all duration-300",
          focused
            ? "border-[#FF6363]/40 shadow-[0_0_0_3px_rgba(255,99,99,0.07),0_0_28px_rgba(255,99,99,0.10)]"
            : "border-black/[0.07] dark:border-white/[0.08]"
        )}>
          {focused && <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[#FF6363]/[0.02] dark:bg-[#FF6363]/[0.03]" />}
          <textarea
            ref={textareaRef}
            value={query}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            disabled={loading}
            placeholder='Введите ваш запрос (например: "хочу черную куртку" или "какой пул самый близкий к закрытию?")...'
            rows={1}
            className="relative z-10 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[14px] leading-relaxed outline-none disabled:opacity-50 text-stone-900 placeholder:text-stone-300 dark:text-white dark:placeholder:text-white/20"
            style={{ minHeight: 52 }}
          />
          <div className="relative z-10 flex items-center justify-between border-t px-3 py-2 border-black/[0.04] dark:border-white/[0.04]">
            <span className="text-[10.5px] text-stone-300 dark:text-white/20">
              Интеллектуальный поиск по 120 активным пулам маркетплейсов через Llama LLM
            </span>
            <div className="flex items-center gap-2">
              {turns.length > 0 && (
                <button onClick={() => setTurns([])}
                  className="rounded-lg px-2.5 py-1 text-[11px] transition-colors text-stone-400 hover:bg-black/[0.04] hover:text-stone-600 dark:text-white/25 dark:hover:bg-white/[0.04] dark:hover:text-white/50">
                  Очистить
                </button>
              )}
              <button
                onClick={() => handleSubmit()}
                disabled={!query.trim() || loading}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-semibold transition-all",
                  query.trim() && !loading
                    ? "bg-[#FF6363] text-white hover:bg-[#ff4d4d] hover:shadow-[0_0_20px_rgba(255,99,99,0.4)]"
                    : "cursor-not-allowed bg-black/[0.05] text-stone-300 dark:bg-white/[0.05] dark:text-white/20"
                )}>
                {loading ? (
                  <>
                    <svg className="animate-spin" width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                      <path d="M6 1.5A4.5 4.5 0 0 1 10.5 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    Анализ…
                  </>
                ) : <>Анализировать спрос <span className="opacity-50">↵</span></>}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0%   { left: -33%; }
          100% { left: 100%;  }
        }
      `}</style>
    </main>
  );
}
