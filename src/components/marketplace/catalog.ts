import {
  Headphones,
  Laptop,
  Smartphone,
  Tablet,
  Watch,
  Wrench,
} from "lucide-react";

export const marketplaceCategories = [
  {
    name: "Smartphones",
    slug: "smartphones",
    description: "iPhone, Samsung, Xiaomi & more",
    image: "iphone.jpg",
    icon: Smartphone,
  },
  {
    name: "Laptops",
    slug: "laptops",
    description: "Work, study & play",
    image: "laptop.jpg",
    icon: Laptop,
  },
  {
    name: "Tablets",
    slug: "tablets",
    description: "iPad, Android & more",
    image: "ipad.jpg",
    icon: Tablet,
  },
  {
    name: "Wearables",
    slug: "wearables",
    description: "Smartwatches & fitness",
    image: "wearables.webp",
    icon: Watch,
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Cases, chargers, audio & more",
    image: "accessory-category.webp",
    icon: Headphones,
  },
  {
    name: "Repairs",
    slug: "repairs",
    description: "Screen, battery, software & more",
    image: "repair.webp",
    icon: Wrench,
  },
] as const;

export const categoryDestination = (slug: string) =>
  slug === "repairs" ? "/repairs" : `/categories/${slug}`;

export const marketplaceBrands = [
  { name: "Apple", slug: "apple" },
  { name: "Samsung", slug: "samsung" },
  { name: "Xiaomi", slug: "xiaomi" },
  { name: "OnePlus", slug: "oneplus" },
  { name: "Nothing", slug: "nothing" },
  { name: "Vivo", slug: "vivo" },
  { name: "OPPO", slug: "oppo" },
  { name: "Realme", slug: "realme" },
];

export const deviceCollections = [
  {
    name: "iPhone",
    description: "Discover Apple",
    image: "iphone.jpg",
    category: "Smartphones",
    href: "/products?brand=Apple",
  },
  {
    name: "Samsung Galaxy",
    description: "Explore the Galaxy",
    image: "samsung.jpg",
    category: "Smartphones",
    href: "/products?brand=Samsung",
  },
  {
    name: "Xiaomi",
    description: "Find your next upgrade",
    image: "xiaomi.jpg",
    category: "Smartphones",
    href: "/products?brand=Xiaomi",
  },
  {
    name: "OnePlus",
    description: "Explore OnePlus",
    image: "oneplus.jpg",
    category: "Smartphones",
    href: "/products?brand=OnePlus",
  },
  {
    name: "Laptops",
    description: "Windows & Mac",
    image: "laptop.jpg",
    category: "Laptops",
    href: "/categories/laptops",
  },
  {
    name: "Tablets",
    description: "iPad & Android",
    image: "ipad.jpg",
    category: "Tablets",
    href: "/categories/tablets",
  },
  {
    name: "Audio & Accessories",
    description: "The perfect companions",
    image: "earbuds.jpg",
    category: "Accessories",
    href: "/categories/accessories",
  },
];
