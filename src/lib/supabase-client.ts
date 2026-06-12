// Lazy browser-safe Supabase singleton.
// createBrowserClient() is called once, only in the browser.
// Safe to import in any "use client" component.
import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// createBrowserClient internally memoises the instance per (url+key) pair,
// so this module-level call is safe even in Fast Refresh cycles.
export const supabase = createBrowserClient(supabaseUrl, supabaseKey);
