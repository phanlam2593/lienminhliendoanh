import type { BizTopic } from "./bizAdvisor";

// The destination belongs to the shortcut, even when another module offers it.
// Keep the same labels when rebuilding actions for saved conversations.
export const shortcuts = {
  offersOnly: "Chỉ xem nơi có ưu đãi",
  clearOffer: "Bỏ lọc ưu đãi",
  promo: "Tư vấn ưu đãi cho chỗ mình",
  quiet: "Làm sao hút khách lúc vắng?",
  loyalty: "Làm sao giữ khách quen?",
  customers: "Làm sao hút khách cho quán?",
  business: "Tư vấn kinh doanh",
  talk: "Tâm sự với Lomi",
  meal: "Hôm nay ăn gì?",
  drink: "Hôm nay uống gì? 🎲",
  coffeeOffer: "Tìm quán cà phê có ưu đãi",
  spaOffer: "Tìm spa có ưu đãi",
  coffeeNear: "Tìm quán cà phê gần đây",
  restaurantNear: "Tìm quán ăn gần mình",
  weekend: "Cuối tuần đi đâu chơi?",
} as const;

export const businessShortcuts = new Map<string,BizTopic>([
  [shortcuts.promo,"offer"], [shortcuts.quiet,"slow"],
  [shortcuts.loyalty,"loyal"], [shortcuts.customers,"newcust"],
]);
export const searchShortcuts = new Set<string>([
  shortcuts.coffeeOffer, shortcuts.spaOffer, shortcuts.coffeeNear,
  shortcuts.restaurantNear, shortcuts.weekend,
]);
