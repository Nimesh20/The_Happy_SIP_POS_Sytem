import type { Category, Product, QuickOrder } from "./types";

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

export function seedProducts(): Product[] {
  return [
    {
      id: "french-fries",
      name: "French Fries",
      price: 80,
      categoryId: "fries",
      icon: "🍟",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 0,
    },
    {
      id: "chicken-momos",
      name: "Chicken Momos",
      price: 120,
      categoryId: "momos",
      icon: "🥟",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 1,
    },
    {
      id: "paneer-momos",
      name: "Paneer Momos",
      price: 110,
      categoryId: "momos",
      icon: "🥟",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 2,
    },
    {
      id: "oreo-shake",
      name: "Oreo Shake",
      price: 120,
      categoryId: "shakes",
      icon: "🥤",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 3,
    },
    {
      id: "kitkat-shake",
      name: "KitKat Shake",
      price: 130,
      categoryId: "shakes",
      icon: "🍫",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 4,
    },
    {
      id: "peri-peri-fries",
      name: "Peri Peri Fries",
      price: 100,
      categoryId: "fries",
      icon: "🌶️",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 5,
    },
    {
      id: "cheese-balls",
      name: "Cheese Balls",
      price: 90,
      categoryId: "snacks",
      icon: "🧀",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 6,
    },
    {
      id: "watermelon-juice",
      name: "Watermelon Juice",
      price: 70,
      categoryId: "juices",
      icon: "🍉",
      imageUrl: "",
      active: true,
      soldOut: false,
      sortOrder: 7,
    },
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
