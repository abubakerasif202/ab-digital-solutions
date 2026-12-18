import { photos } from "../../photos";
export interface MediaAsset {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
}

/**
 * Approved Nano Banana 3 commercial photography for Ember & Olive.
 * Optimised locally to WebP under public/demo/ember-olive/.
 */
const scenes = {
  heroDesktop: {
    src: "/demo/ember-olive/hero-desktop.webp",
    width: 1600,
    height: 1000,
    alt: "Ember & Olive wood-fired dining room in Newtown with seared dry-aged rib-eye steak and red wine on an aged ironbark table beside the glowing open hearth",
  },
  heroMobile: {
    src: "/demo/ember-olive/hero-mobile.webp",
    width: 900,
    height: 1125,
    alt: "Dry-aged bone-in rib-eye steak searing over glowing red gum embers on an open iron grill at Ember & Olive",
  },
  interiorDining: {
    src: "/demo/ember-olive/interior-dining.webp",
    width: 1400,
    height: 875,
    alt: "Candlelit Inner West dining room with exposed brick walls, dark timber booths, handmade stoneware plates and olive branches at dusk",
  },
  woodFire: {
    src: "/demo/ember-olive/wood-fire.webp",
    width: 1400,
    height: 875,
    alt: "Glowing Australian red gum and ironbark embers burning beneath seasoned black steel grill grates inside the brick wood-fired hearth",
  },
} as const satisfies Record<string, MediaAsset>;

const dishes: Readonly<Record<string, MediaAsset>> = {
  "d-sourdough": {
    src: "/demo/ember-olive/dishes/d-sourdough.webp",
    width: 800,
    height: 500,
    alt: "Thick charred slices of wood-fired sourdough served with whipped ricotta, Hawkesbury honey and native thyme on stoneware",
  },
  "d-burrata": {
    src: "/demo/ember-olive/dishes/d-burrata.webp",
    width: 800,
    height: 500,
    alt: "Creamy torn burrata cheese with wood-charred nectarine wedges, crushed pistachios and aged balsamic on speckled stoneware",
  },
  "d-prawns": {
    src: "/demo/ember-olive/dishes/d-prawns.webp",
    width: 800,
    height: 500,
    alt: "Six ember-grilled Australian king prawns glossed with slow-cooked crimson chilli oil, lemon myrtle and charred lemon on dark basalt ceramic",
  },
  "d-beet": {
    src: "/demo/ember-olive/dishes/d-beet.webp",
    width: 800,
    height: 500,
    alt: "Ember-roasted baby beetroots over creamy labne with hazelnut dukkah, crispy saltbush and pickled red onion",
  },
  "d-ribeye": {
    src: "/demo/ember-olive/dishes/d-ribeye.webp",
    width: 800,
    height: 500,
    alt: "300g grass-fed rib-eye steak seared medium-rare over ironbark coals and topped with melting bone marrow herb butter and rosemary",
  },
  "d-lamb": {
    src: "/demo/ember-olive/dishes/d-lamb.webp",
    width: 800,
    height: 500,
    alt: "Eight-hour wood-roasted lamb shoulder dressed in vibrant green salsa verde with charred lemon and crisp rosemary potatoes",
  },
  "d-ragu": {
    src: "/demo/ember-olive/dishes/d-ragu.webp",
    width: 800,
    height: 500,
    alt: "Hand-cut pappardelle ribbons glossed in ten-hour slow beef ragu with shaved pecorino and fresh thyme in an oatmeal stoneware bowl",
  },
  "d-cake": {
    src: "/demo/ember-olive/dishes/d-cake.webp",
    width: 800,
    height: 500,
    alt: "Golden olive oil and honey cake glazed in burnt honey syrup with a quenelle of crème fraîche and candied orange",
  },
  "d-pot": {
    src: "/demo/ember-olive/dishes/d-pot.webp",
    width: 800,
    height: 500,
    alt: "70% Tasmanian dark chocolate pot in a charcoal ceramic ramekin finished with olive oil, flaky sea salt and an artisan wafer shard",
  },
  "d-pinot": {
    src: "/demo/ember-olive/dishes/d-pinot.webp",
    width: 800,
    height: 500,
    alt: "Ruby-garnet Pinot Noir from Orange NSW in a fine Burgundy crystal glass on dark timber beside candlelight",
  },
};

export const EMBER_SCENES: Record<keyof typeof scenes | "reservation", MediaAsset> = {
  ...scenes,
  heroDesktop: photos["ember-olive-hero"] ?? scenes.heroDesktop,
  heroMobile: photos["ember-olive-hero"] ?? scenes.heroMobile,
  woodFire: photos["ember-olive-chef-prep"] ?? scenes.woodFire,
  reservation: photos["ember-olive-reservation-table"] ?? scenes.interiorDining,
};
export const EMBER_DISH_PHOTOS: Record<string, MediaAsset> = { ...dishes };
for (const [stem, photo] of Object.entries(photos)) {
  if (photo && stem.startsWith("ember-olive-d-")) EMBER_DISH_PHOTOS[stem.slice("ember-olive-".length)] = photo;
}
