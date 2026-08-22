import type {
  Category,
  ExpenseCategory,
  Product,
  QuickOrder,
} from "./types";

export const ALL_CATEGORY_ID = "all";

export function seedCategories(): Category[] {
  return [
    { id: "fries", name: "Fries", sortOrder: 0 },
    { id: "momos", name: "Momos", sortOrder: 1 },
    { id: "shakes", name: "Shakes", sortOrder: 2 },
    { id: "juices", name: "Juices", sortOrder: 3 },
    { id: "snacks", name: "Snacks", sortOrder: 4 },
  ];
}

export function seedExpenseCategories(): ExpenseCategory[] {
  return [
    { id: "raw", name: "Raw Material", sortOrder: 0 },
    { id: "packaging", name: "Packaging", sortOrder: 1 },
    { id: "gas", name: "Gas", sortOrder: 2 },
    { id: "transport", name: "Transport", sortOrder: 3 },
    { id: "electricity", name: "Electricity", sortOrder: 4 },
    { id: "maintenance", name: "Maintenance", sortOrder: 5 },
    { id: "other", name: "Other", sortOrder: 6 },
  ];
}

function item(
  id: string,
  name: string,
  price: number,
  categoryId: string,
  icon: string,
  sortOrder: number,
  extra: Partial<Product> = {},
): Product {
  return {
    id,
    name,
    price,
    halfPrice: 0,
    categoryId,
    icon,
    imageUrl: "",
    active: true,
    soldOut: false,
    sortOrder,
    trackStock: false,
    productType: "single",
    ...extra,
  };
}

export function seedProducts(): Product[] {
  return [
    item("french-fries", "French Fries", 80, "fries", "🍟", 0, { trackStock: true }),
    item("chicken-momos", "Chicken Momos", 120, "momos", "🥟", 1, {
      productType: "momo",
      halfPrice: 70,
      trackStock: true,
    }),
    item("paneer-momos", "Paneer Momos", 110, "momos", "🥟", 2, {
      productType: "momo",
      halfPrice: 70,
      trackStock: true,
    }),
    item("veg-momos", "Veg Momos", 100, "momos", "🥟", 3, {
      productType: "momo",
      halfPrice: 60,
      trackStock: true,
    }),
    item("oreo-shake", "Oreo Shake", 120, "shakes", "🥤", 4, { trackStock: true }),
    item("kitkat-shake", "KitKat Shake", 130, "shakes", "🍫", 5, { trackStock: true }),
    item("peri-peri-fries", "Peri Peri Fries", 100, "fries", "🌶️", 6, { trackStock: true }),
    item("cheese-balls", "Cheese Balls", 90, "snacks", "🧀", 7),
    item("watermelon-juice", "Watermelon Juice", 70, "juices", "🍉", 8),
  ];
}

export function seedQuickOrders(): QuickOrder[] {
  return [
    {
      id: "fries-oreo",
      name: "Fries + Oreo Shake",
      items: [
        { productId: "french-fries", qty: 1 },
        { productId: "oreo-shake", qty: 1 },
      ],
      comboPrice: 200,
      sortOrder: 0,
      enabled: true,
    },
  ];
}

export const FOOD_ICONS = [
  "🍟",
  "🥟",
  "🥤",
  "🍫",
  "🌶️",
  "🧀",
  "🍉",
  "🍔",
  "🌮",
  "🌯",
  "🍕",
  "🍗",
  "🥪",
  "🍦",
  "🧋",
  "🍋",
  "🥭",
  "🍓",
  "🍿",
  "🍩",
];
