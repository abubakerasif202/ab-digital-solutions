import type { ShopFilters } from "../logic";
import type { ShippingMethod } from "../types";

export type Route =
  | { name: "home" }
  | { name: "shop" }
  | { name: "product"; id: string }
  | { name: "wishlist" }
  | { name: "checkout" }
  | { name: "confirmation"; id: string }
  | { name: "track"; id: string | null };

export interface CustomerNav {
  route: Route;
  setRoute: (r: Route) => void;
  filters: ShopFilters;
  setFilters: (f: ShopFilters) => void;
  method: ShippingMethod;
  setMethod: (m: ShippingMethod) => void;
}
