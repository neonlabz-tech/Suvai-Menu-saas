import type { LucideIcon } from "lucide-react";
import {
  Beef,
  Beer,
  CakeSlice,
  Citrus,
  Coffee,
  Cookie,
  CookingPot,
  Croissant,
  CupSoda,
  Donut,
  Drumstick,
  EggFried,
  Fish,
  Flame,
  GlassWater,
  Hamburger,
  IceCreamBowl,
  Martini,
  Milk,
  Pizza,
  Popcorn,
  Salad,
  Sandwich,
  Soup,
  Utensils,
  Wine,
} from "lucide-react";

type Rule = { re: RegExp; Icon: LucideIcon };

// Ordered from specific dishes/drinks to broader groups for single-item matching.
const RULES: Rule[] = [
  { re: /mojito|mocktail|cocktail|martini|margarita|spritz|sangria|gin|rum|vodka/i, Icon: Martini },
  { re: /falooda|milkshake|shake|smoothie|lassi|boba|bubble\s*tea|frappe|float|juice|soda|fizz|lemonade|cooler|iced\s*tea|ஜூஸ்|பானம்/i, Icon: CupSoda },
  { re: /coffee|espresso|cappuccino|latte|americano|mocha|macchiato|tea|chai|matcha|cocoa|hot\s*chocolate|brew|cafe|தேநீர்|தேனீர்|கோப்பி|තේ|කෝපි/i, Icon: Coffee },
  { re: /ice\s*cream|gelato|sundae|sorbet|kulfi|scoop|soft\s*serve|frozen|பனிக்கட்டி|අයිස්/i, Icon: IceCreamBowl },
  { re: /donut|doughnut|bagel/i, Icon: Donut },
  { re: /cookie|biscuit|macaron/i, Icon: Cookie },
  { re: /cake|pastry|brownie|tiramisu|cheesecake|pudding|mousse|tart|pie|waffle|pancake|crepe|dessert|sweet|gulab|laddu|halwa|jalebi|wattalappam|watalappan|இனிப்பு|கேக்|කේක්/i, Icon: CakeSlice },
  { re: /burger|cheeseburger|whopper|slider/i, Icon: Hamburger },
  { re: /pizza|calzone|flatbread/i, Icon: Pizza },
  { re: /sandwich|submarine|sub|panini|wrap|shawarma|taco|burrito|club|toast/i, Icon: Sandwich },
  { re: /croissant|bakery|bread|bun|puff|patty|samosa|vadai|cutlet|short\s*eat|snack|bite|பலகாரம்|சிற்றுண்டி|කෑම/i, Icon: Croissant },
  { re: /soup|broth|noodle|ramen|spaghetti|pasta|macaroni|penne|fettuccine|chow|laksa|rasam|soto|congee|porridge/i, Icon: Soup },
  { re: /rice|kottu|biryani|briyani|nasi|curry|meal|thali|lamprais|parotta|paratha|roti|naan|chapati|stew|masala|lunch|dinner|சாப்பாடு|கொத்து|බත්/i, Icon: CookingPot },
  { re: /chicken|wing|nugget|drumstick|tikka|tandoori|broast|crispy/i, Icon: Drumstick },
  { re: /beef|mutton|lamb|steak|pork|ribs|kebab|meat|brisket/i, Icon: Beef },
  { re: /fish|seafood|prawn|shrimp|crab|lobster|calamari|squid|cuttlefish|tuna|salmon|sushi/i, Icon: Fish },
  { re: /breakfast|egg|omelet|hopper|string\s*hopper|dosa|thosai|idli|puttu|pittu|upma|poori|appam|இடியப்பம்|தோசை/i, Icon: EggFried },
  { re: /salad|vegan|veggie|vegetarian|vegetable|greens|coleslaw|healthy/i, Icon: Salad },
  { re: /popcorn|nachos|fries|french\s*fries|wedges|chips|starter|appetizer/i, Icon: Popcorn },
  { re: /bbq|grill|sizzler|devilled|devil|spicy|peri|chilli|chili/i, Icon: Flame },
  { re: /milk|curd|yogurt|yoghurt|buttermilk|badam/i, Icon: Milk },
  { re: /lime|lemon|orange|citrus|grapefruit|passion|mango|watermelon|pineapple|melon|fruit/i, Icon: Citrus },
  { re: /wine/i, Icon: Wine },
  { re: /beer|lager|ale|cider/i, Icon: Beer },
  { re: /water|drink|beverage|refreshment|බීම/i, Icon: GlassWater },
];

/** Returns the best matching food/drink Lucide icon for an item name/description. */
export function pickFoodIcon(text: string): LucideIcon {
  for (const r of RULES) {
    if (r.re.test(text)) return r.Icon;
  }
  return Utensils;
}

/**
 * Picks a category icon by scoring both the category title and every item inside it.
 * This ensures custom category names (e.g. "Specials" or "House Picks") still get
 * an icon matching the items the restaurant actually added.
 */
export function pickCategoryIcon(
  category: {
    name: Record<string, string>;
    items: { name: Record<string, string>; description?: Record<string, string> }[];
  },
  lang: string
): LucideIcon {
  const scores = new Map<LucideIcon, number>();
  const catText = [category.name.en, category.name.ta, category.name.si, category.name[lang]]
    .filter(Boolean)
    .join(" ");

  for (const r of RULES) {
    if (r.re.test(catText)) {
      scores.set(r.Icon, (scores.get(r.Icon) || 0) + 3);
    }
  }

  for (const item of category.items) {
    const itemText = [
      item.name.en,
      item.name.ta,
      item.name.si,
      item.name[lang],
      item.description?.en,
      item.description?.[lang],
    ]
      .filter(Boolean)
      .join(" ");

    const matched = new Set<LucideIcon>();
    for (const r of RULES) {
      if (!matched.has(r.Icon) && r.re.test(itemText)) {
        matched.add(r.Icon);
        scores.set(r.Icon, (scores.get(r.Icon) || 0) + 1);
      }
    }
  }

  let best: LucideIcon = Utensils;
  let bestScore = 0;
  for (const [Icon, score] of scores) {
    if (score > bestScore) {
      best = Icon;
      bestScore = score;
    }
  }
  return best;
}
