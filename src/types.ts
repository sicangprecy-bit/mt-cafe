export type Category =
  | "Coffee"
  | "Frappe"
  | "Milk Tea"
  | "Fruit Tea"
  | "Ice Blended"
  | "Milk Series"
  | "Lemon Series"
  | "Food";

export type Size = "Medium" | "Large";

// For items with a single price
type SinglePriceCategories =
  | "Milk Tea"
  | "Ice Blended"
  | "Milk Series"
  | "Lemon Series";

// For Food variants (like Chicken Burger)
export type FoodVariant = "Ala Carte" | "With Fries";

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  category: Category;
  image: string;

  // Conditional pricing
  prices:
    | Record<Size, number>       // for categories with sizes
    | number                     // for single-price categories
    | Record<FoodVariant, number> // for Food variants like Chicken Burger
}