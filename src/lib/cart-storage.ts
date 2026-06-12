const CART_KEY = "birge_cart_v1";

export function getCartIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function addToCartStorage(id: string): void {
  const current = getCartIds();
  if (!current.includes(id)) {
    localStorage.setItem(CART_KEY, JSON.stringify([...current, id]));
  }
}

export function setCartStorage(ids: string[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(ids));
}
