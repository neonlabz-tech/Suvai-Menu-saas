const PREFIX_LIST = "sm-orders-";
const PREFIX_ONE = "sm-order-";

function parseList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string" && x.length > 0) : [];
  } catch {
    return [];
  }
}

export function readStoredOrders(orderToken: string): string[] {
  try {
    const list = parseList(localStorage.getItem(`${PREFIX_LIST}${orderToken}`));
    const single = localStorage.getItem(`${PREFIX_ONE}${orderToken}`) || "";
    const out = [...list];
    if (single && !out.includes(single)) out.push(single);
    return out;
  } catch {
    return [];
  }
}

export function addStoredOrder(orderToken: string, orderId: string) {
  try {
    const next = readStoredOrders(orderToken).filter((id) => id !== orderId);
    next.push(orderId);
    localStorage.setItem(`${PREFIX_LIST}${orderToken}`, JSON.stringify(next));
    localStorage.setItem(`${PREFIX_ONE}${orderToken}`, orderId);
  } catch {}
}

export function removeStoredOrder(orderToken: string, orderId: string) {
  try {
    const next = readStoredOrders(orderToken).filter((id) => id !== orderId);
    if (next.length) {
      localStorage.setItem(`${PREFIX_LIST}${orderToken}`, JSON.stringify(next));
      localStorage.setItem(`${PREFIX_ONE}${orderToken}`, next[next.length - 1]);
    } else {
      localStorage.removeItem(`${PREFIX_LIST}${orderToken}`);
      localStorage.removeItem(`${PREFIX_ONE}${orderToken}`);
    }
  } catch {}
}

export function findOrdersContext(orderId: string): { token: string; ids: string[] } {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(PREFIX_LIST)) {
        const token = k.slice(PREFIX_LIST.length);
        const ids = readStoredOrders(token);
        if (ids.includes(orderId)) return { token, ids };
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(PREFIX_ONE)) continue;
      if (localStorage.getItem(k) === orderId) {
        const token = k.slice(PREFIX_ONE.length);
        return { token, ids: [orderId] };
      }
    }
  } catch {}
  return { token: "", ids: [orderId] };
}

export function removeOrderEverywhere(orderId: string) {
  try {
    const tokens = new Set<string>();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(PREFIX_LIST)) tokens.add(k.slice(PREFIX_LIST.length));
      else if (k.startsWith(PREFIX_ONE)) tokens.add(k.slice(PREFIX_ONE.length));
    }
    tokens.forEach((token) => {
      if (readStoredOrders(token).includes(orderId)) removeStoredOrder(token, orderId);
    });
  } catch {}
}
