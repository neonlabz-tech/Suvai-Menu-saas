import type { Lang } from "./models";

export const LANG_LABEL: Record<Lang, string> = { ta: "தமிழ்", en: "English", si: "සිංහල" };

/** Customer-facing UI strings. Menu content itself is entered by the restaurant. */
export const UI: Record<Lang, Record<string, string>> = {
  ta: {
    pickHint: "மெனுவிலிருந்து உங்களுக்கு பிடித்ததைத் தேர்ந்தெடுங்கள்",
    exploreMenu: "எங்கள் மெனுவைப் பாருங்கள்",
    dishes: "உணவுகள்",
    inCart: "பொருட்கள் கூடையில்",
    viewOrder: "ஆர்டரைப் பார்",
    popularTag: "பிரபலம்",
    mostOrdered: "மிகவும் ஆர்டர் செய்யப்பட்டவை",
    openNow: "திறந்திருக்கிறது",
    closedNow: "மூடப்பட்டது",
    categories: "பிரிவுகள்",
    review: "மதிப்பாய்வு",
    search: "உணவைத் தேடுக",
    all: "அனைத்தும்",
    soldOut: "தீர்ந்துவிட்டது",
    empty: "இந்த மெனுவில் இன்னும் உணவுகள் இல்லை",
    noResults: "பொருத்தமான உணவு இல்லை",
    table: "மேசை",
    poweredBy: "இயக்குவது",
    unavailable: "இந்த மெனு தற்போது கிடைக்கவில்லை",
    myPicks: "என் தேர்வுகள்",
    showStaff: "ஊழியரிடம் காட்டுங்கள்",
    total: "மொத்தம்",
    clear: "அழி",
    add: "சேர்",
    placeOrder: "ஆர்டர் செய்",
    yourOrder: "உங்கள் ஆர்டர்",
    yourName: "உங்கள் பெயர் (விருப்பம்)",
    note: "குறிப்பு (விருப்பம்)",
    cashOnly: "பணமாக மட்டும் செலுத்தவும்",
    sending: "அனுப்பப்படுகிறது...",
    trackOrder: "என் ஆர்டரைப் பார்",
    s_pending: "செயல்பாட்டில் - ஊழியர் உறுதிப்படுத்த காத்திருக்கிறது",
    s_confirmed: "ஆர்டர் உறுதி செய்யப்பட்டது",
    s_preparing: "தயாராகிறது",
    s_ready: "தயார்! விரைவில் வரும்",
    s_served: "பரிமாறப்பட்டது",
    s_rejected: "மன்னிக்கவும், ஆர்டர் ஏற்கப்படவில்லை",
    s_cancelled: "ஆர்டர் ரத்து செய்யப்பட்டது",
    unpaid: "பணம் செலுத்த வேண்டும் (பணம்)",
    paid: "பணம் பெறப்பட்டது. நன்றி!",
    orderMore: "மேலும் ஆர்டர் செய்",
    reason: "காரணம்",
    updating: "தானாகப் புதுப்பிக்கப்படுகிறது",
    cancelOrder: "ஆர்டரை ரத்து செய்",
    cancelling: "ரத்து செய்யப்படுகிறது...",
    cancelConfirm: "இந்த ஆர்டரை ரத்து செய்யவா?",
    cancelTooLate: "ஊழியர்கள் ஏற்கனவே ஆர்டரை உறுதிப்படுத்திவிட்டார்கள், எனவே ரத்து செய்ய முடியாது.",
  },
  en: {
    pickHint: "Pick your favourites from the menu",
    exploreMenu: "Explore our menu",
    dishes: "dishes",
    inCart: "items in cart",
    viewOrder: "View order",
    popularTag: "Popular",
    mostOrdered: "Most ordered",
    openNow: "Open now",
    closedNow: "Closed",
    categories: "Categories",
    review: "Review us",
    search: "Search the menu",
    all: "All",
    soldOut: "Sold out",
    empty: "No items on this menu yet",
    noResults: "No matching items",
    table: "Table",
    poweredBy: "Powered by",
    unavailable: "This menu is not available right now",
    myPicks: "My picks",
    showStaff: "Show this to the staff",
    total: "Total",
    clear: "Clear",
    add: "Add",
    placeOrder: "Place order",
    yourOrder: "Your order",
    yourName: "Your name (optional)",
    note: "Note (optional)",
    cashOnly: "Pay by cash only",
    sending: "Sending...",
    trackOrder: "Track my order",
    s_pending: "Processing - waiting for staff to confirm",
    s_confirmed: "Order confirmed",
    s_preparing: "Being prepared",
    s_ready: "Ready! Coming to your table",
    s_served: "Served",
    s_rejected: "Sorry, the order was not accepted",
    s_cancelled: "Order cancelled",
    unpaid: "Please pay cash to the staff",
    paid: "Cash received. Thank you!",
    orderMore: "Order more",
    reason: "Reason",
    updating: "Updates automatically",
    cancelOrder: "Cancel order",
    cancelling: "Cancelling...",
    cancelConfirm: "Cancel this order?",
    cancelTooLate: "Staff already confirmed this order, so it cannot be cancelled.",
  },
  si: {
    pickHint: "මෙනුවෙන් ඔබේ කැමති දේ තෝරන්න",
    exploreMenu: "අපගේ මෙනුව බලන්න",
    dishes: "ආහාර",
    inCart: "අයිතම කූඩයේ",
    viewOrder: "ඇණවුම බලන්න",
    popularTag: "ජනප්‍රිය",
    mostOrdered: "වැඩිපුරම ඇණවුම් කළ",
    openNow: "විවෘතයි",
    closedNow: "වසා ඇත",
    categories: "ප්‍රවර්ග",
    review: "සමාලෝචනය",
    search: "මෙනුව සොයන්න",
    all: "සියල්ල",
    soldOut: "අවසන්",
    empty: "මෙම මෙනුවේ තවම අයිතම නැත",
    noResults: "ගැළපෙන අයිතම නැත",
    table: "මේසය",
    poweredBy: "බලගන්වන්නේ",
    unavailable: "මෙම මෙනුව දැනට ලබාගත නොහැක",
    myPicks: "මගේ තේරීම්",
    showStaff: "මෙය කාර්ය මණ්ඩලයට පෙන්වන්න",
    total: "එකතුව",
    clear: "මකන්න",
    add: "එක් කරන්න",
    placeOrder: "ඇණවුම කරන්න",
    yourOrder: "ඔබේ ඇණවුම",
    yourName: "ඔබේ නම (අවශ්‍ය නම්)",
    note: "සටහන (අවශ්‍ය නම්)",
    cashOnly: "මුදලින් පමණක් ගෙවන්න",
    sending: "යවමින්...",
    trackOrder: "මගේ ඇණවුම බලන්න",
    s_pending: "සැකසෙමින් - කාර්ය මණ්ඩලය තහවුරු කරන තුරු රැඳී සිටී",
    s_confirmed: "ඇණවුම තහවුරු කළා",
    s_preparing: "සූදානම් කරමින්",
    s_ready: "සූදානම්! ඉක්මනින් එයි",
    s_served: "පිළිගන්වා ඇත",
    s_rejected: "සමාවන්න, ඇණවුම පිළිගත නොහැක",
    s_cancelled: "ඇණවුම අවලංගු කළා",
    unpaid: "කරුණාකර කාර්ය මණ්ඩලයට මුදල් ගෙවන්න",
    paid: "මුදල් ලැබුණා. ස්තූතියි!",
    orderMore: "තවත් ඇණවුම් කරන්න",
    reason: "හේතුව",
    updating: "ස්වයංක්‍රීයව යාවත්කාලීන වේ",
    cancelOrder: "ඇණවුම අවලංගු කරන්න",
    cancelling: "අවලංගු කරමින්...",
    cancelConfirm: "මෙම ඇණවුම අවලංගු කරන්නද?",
    cancelTooLate: "කාර්ය මණ්ඩලය දැනටමත් ඇණවුම තහවුරු කර ඇති බැවින් අවලංගු කළ නොහැක.",
  },
};

/** Pick text in the chosen language, falling back to English, then any filled language. */
export function pick(v: Partial<Record<Lang, string>> | undefined, lang: Lang): string {
  if (!v) return "";
  return v[lang] || v.en || v.ta || v.si || "";
}

const normName = (s: string | undefined) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();

/** Returns true if any non-empty language name in `candidate` already exists in `existing`. */
export function hasDuplicateCategoryName(
  existing: { _id?: unknown; name?: Partial<Record<Lang, string>> }[],
  candidate: Partial<Record<Lang, string>>,
  excludeId?: string
): boolean {
  const keys: Lang[] = ["ta", "en", "si"];
  const used = new Set<string>();
  for (const c of existing) {
    if (excludeId && String(c._id) === String(excludeId)) continue;
    for (const l of keys) {
      const v = normName(c.name?.[l]);
      if (v) used.add(v);
    }
  }
  return keys.some((l) => {
    const v = normName(candidate[l]);
    return Boolean(v && used.has(v));
  });
}

export const rs = (n: number) => "Rs. " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 2 });
