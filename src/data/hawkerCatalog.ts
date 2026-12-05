import type {
  CrowdPreset,
  OrderLineItem,
  QueueTicket,
  StallMenuItem,
  StallPaymentConfig,
  StallRuntimeState,
  TrialPaymentMethod,
} from '../types/hawker.ts';
import {
  DEFAULT_HAWKER_CENTRE_ID,
  getSgHawkerCentreById,
} from './sgHawkerCentres.ts';
import {
  MAXWELL_SLOT_BY_ID,
  MAXWELL_UNIT_SLOTS,
  MaxwellUnitSlot,
} from './maxwellLayout.ts';

export interface StallSeedMeta {
  id: string;
  unitCode: string;
  name: string;
  subLabel: string;
  tagline: string;
  description: string;
  cuisineType: string;
  bgHex: string;
  accentHex: string;
  position: [number, number, number];
  rotationY: number;
  widthScale: number;
  zone: string;
  rating: number;
  reviewCount: number;
  accolades: string[];
  dietaryTags: string[];
  reviewSummary: string;
  displayPropType:
    | 'roast'
    | 'wok'
    | 'kopi'
    | 'laksa'
    | 'satay'
    | 'rice'
    | 'dessert'
    | 'rojak';
}

interface VerifiedMaxwellStallDefinition {
  id: string;
  name: string;
  subLabel: string;
  tagline: string;
  description: string;
  cuisineType: string;
  bgHex: string;
  accentHex: string;
  rating: number;
  reviewCount: number;
  accolades: string[];
  dietaryTags: string[];
  reviewSummary: string;
  displayPropType: StallSeedMeta['displayPropType'];
  ticketPrefix: string;
  defaultPayment: Partial<StallPaymentConfig> & { trialUen: string; merchantLabel: string };
  dishes: Array<{
    id: string;
    name: string;
    price: string;
    priceCents: number;
    description: string;
    prepMinutes: number;
    customizations: string[];
    signature?: boolean;
  }>;
}

const VERIFIED_MAXWELL_DEFS: VerifiedMaxwellStallDefinition[] = [
  {
    id: 'stall-01-05',
    name: 'Maxwell Fuzhou Oyster Cake',
    subLabel: '福州蚝饼 · Crispy Heritage UFO Fritter',
    tagline: 'Oyster & Prawn UFO · Fuzhou Fishball Soup',
    description:
      'Operating since 1962; crisp savory batter pocket fried golden with oysters, prawns, minced pork, and coriander.',
    cuisineType: 'Fuzhou · Heritage Snack',
    bgHex: '#78350f',
    accentHex: '#fbbf24',
    rating: 4.4,
    reviewCount: 420,
    accolades: ['Michelin Guide Listed', 'Since 1962'],
    dietaryTags: ['Non-Halal', 'Snack'],
    reviewSummary:
      'Praised across Google Maps and The Fat Guide for its rare 1960s crispy UFO crust and plump oyster-prawn filling.',
    displayPropType: 'rojak',
    ticketPrefix: 'FO',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T05MX0105A', merchantLabel: 'Maxwell Oyster Cake' },
    dishes: [
      { id: 'fo-oyster', name: 'Fuzhou Oyster Cake', price: '$2.50', priceCents: 250, description: 'Crisp savory fritter stuffed with juicy oysters, minced pork, and coriander.', prepMinutes: 3, customizations: ['Freshly Fried', 'Cut into Halves', 'Extra Garlic Chili'], signature: true },
      { id: 'fo-prawn', name: 'Prawn & Scallop Oyster Cake', price: '$2.80', priceCents: 280, description: 'Upgraded UFO cake crowned with whole fresh prawn.', prepMinutes: 3, customizations: ['Standard', 'Extra Crispy Crust'] },
      { id: 'fo-fishball', name: 'Fuzhou Fishball Soup', price: '$4.00', priceCents: 400, description: 'Bouncy minced-pork stuffed fishballs in clear seaweed broth.', prepMinutes: 2, customizations: ['4 Fishballs', '6 Fishballs (+$1.50)'] },
    ],
  },
  {
    id: 'stall-01-07',
    name: 'Ah Tai Hainanese Chicken Rice',
    subLabel: '阿仔海南鸡饭 · Former Head Chef Poached & Roast',
    tagline: 'Velvety Poached Chicken · Fragrant Pandan Rice',
    description:
      'Founded by Tian Tian’s former head chef; silky poached chicken with rich sesame-soy dressing and punchy garlic chili.',
    cuisineType: 'Hainanese · Chicken Rice',
    bgHex: '#991b1b',
    accentHex: '#fde047',
    rating: 4.4,
    reviewCount: 610,
    accolades: ['Local Favourite', 'Short Queue Pick'],
    dietaryTags: ['Non-Halal', 'Rice'],
    reviewSummary:
      'Reviewers on I Wander and Google Maps frequently rate Ah Tai as equal or superior to Tian Tian with much faster queue turnover.',
    displayPropType: 'roast',
    ticketPrefix: 'AT',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T07MX0107B', merchantLabel: 'Ah Tai Chicken Rice' },
    dishes: [
      { id: 'at-steamed', name: 'Steamed Chicken Rice', price: '$5.00', priceCents: 500, description: 'Tender poached chicken glazed with sesame soy over chicken stock rice.', prepMinutes: 3, customizations: ['Breast Meat', 'Drumstick / Thigh', 'Extra Chili & Ginger'], signature: true },
      { id: 'at-roasted', name: 'Roasted Chicken Rice', price: '$5.00', priceCents: 500, description: 'Golden caramelized skin roast chicken with fragrant rice.', prepMinutes: 3, customizations: ['Regular', 'Add Char Siu (+$2.00)'] },
      { id: 'at-half', name: 'Half Steamed Chicken Platter', price: '$15.00', priceCents: 1500, description: 'Half heritage chicken carved to order with 2 bowls of rice.', prepMinutes: 5, customizations: ['Steamed', 'Half & Half'] },
    ],
  },
  {
    id: 'stall-01-10',
    name: 'Tian Tian Hainanese Chicken Rice',
    subLabel: '天天海南鸡饭 · Michelin Bib Gourmand Icon',
    tagline: 'Signature Poached Chicken · Aromatic Stock Rice',
    description:
      'Maxwell’s world-renowned turquoise chicken rice stall celebrated for smooth chilled-bathed chicken and rich lime chili.',
    cuisineType: 'Hainanese · Chicken Rice',
    bgHex: '#0f766e',
    accentHex: '#f59e0b',
    rating: 4.2,
    reviewCount: 3850,
    accolades: ['Michelin Bib Gourmand', 'Tourist Landmark'],
    dietaryTags: ['Non-Halal', 'Rice'],
    reviewSummary:
      'Averages ~4.2 stars across 3,800+ Google reviews; praised for pandan-garlic rice while queues peak heavily during lunch.',
    displayPropType: 'roast',
    ticketPrefix: 'TT',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T10MX0110C', merchantLabel: 'Tian Tian Chicken' },
    dishes: [
      { id: 'tt-poached', name: 'Signature Poached Chicken Rice', price: '$5.50', priceCents: 550, description: 'Silky ice-bathed poached kampung chicken over garlicky pandan oil rice.', prepMinutes: 4, customizations: ['Breast', 'Thigh / Drumstick', 'Extra Signature Chili'], signature: true },
      { id: 'tt-roasted', name: 'Roasted Chicken Rice', price: '$5.50', priceCents: 550, description: 'Crispy bronzed roasted chicken served with aromatic stock-cooked rice.', prepMinutes: 4, customizations: ['Regular', 'Drumstick (+$0.80)'] },
      { id: 'tt-half', name: 'Half Kampung Chicken Platter', price: '$16.00', priceCents: 1600, description: 'Half whole poached chicken bathed in light soy sauce and sesame oil.', prepMinutes: 5, customizations: ['Steamed', 'Add Kai Lan (+$4.00)'] },
    ],
  },
  {
    id: 'stall-01-19',
    name: 'Oriental Stall',
    subLabel: '潮州卤鸭饭 · Teochew Braised Duck & Kway Chap',
    tagline: 'Five-Spice Braised Duck · Yam Rice & Kway Chap',
    description:
      'Slow-braised Teochew duck steeped in herbal dark soy master stock, paired with yam rice or silky kway chap sheets.',
    cuisineType: 'Teochew · Braised Duck',
    bgHex: '#451a03',
    accentHex: '#fb923c',
    rating: 4.3,
    reviewCount: 290,
    accolades: ['Heritage Stall'],
    dietaryTags: ['Non-Halal', 'Rice', 'Noodles'],
    reviewSummary:
      'Well-reviewed on Google Maps (4.3★) for tender boneless braised duck, aromatic yam rice, and comforting herbal broth.',
    displayPropType: 'rice',
    ticketPrefix: 'OR',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: true, cash: true, trialUen: 'T19MX0119D', merchantLabel: 'Oriental Duck Stall' },
    dishes: [
      { id: 'or-duckrice', name: 'Teochew Braised Duck Rice', price: '$5.50', priceCents: 550, description: 'Tender sliced duck doused in thick star-anise herbal lor gravy.', prepMinutes: 3, customizations: ['Yam Rice', 'White Rice', 'Extra Lor Gravy'], signature: true },
      { id: 'or-kwaychap', name: 'Braised Duck Kway Chap', price: '$6.00', priceCents: 600, description: 'Silky flat rice sheets in herbal soup with duck, tau pok, and egg.', prepMinutes: 3, customizations: ['Standard', 'Extra Braised Tau Kwa'] },
      { id: 'or-drumstick', name: 'Duck Drumstick Noodle', price: '$6.50', priceCents: 650, description: 'Whole braised duck drumstick over springy egg noodles.', prepMinutes: 3, customizations: ['Dry Chili Toss', 'Herbal Soup'] },
    ],
  },
  {
    id: 'stall-01-23',
    name: '1980 Penang Prawn Noodle',
    subLabel: '1980 槟城虾面 · Prawn Stock & Crispy Shallots',
    tagline: 'Penang Hokkien Prawn Mee · Pork Ribs & Laksa',
    description:
      'Rich crustacean broth simmered with roasted prawn shells and spices, served with yellow mee, bee hoon, prawns, and pork slices.',
    cuisineType: 'Penang · Prawn Noodles',
    bgHex: '#7c2d12',
    accentHex: '#fb923c',
    rating: 4.3,
    reviewCount: 185,
    accolades: ['The Fat Guide Pick'],
    dietaryTags: ['Non-Halal', 'Noodles', 'Spicy Option'],
    reviewSummary:
      'Featured in The Fat Guide for sweet-umami prawn broth, fresh peeled prawns, and generous Penang chili kick.',
    displayPropType: 'laksa',
    ticketPrefix: 'PN',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: true, cash: true, trialUen: 'T23MX0123P', merchantLabel: '1980 Penang Prawn' },
    dishes: [
      { id: 'pn-classic', name: 'Signature Penang Prawn Noodle', price: '$5.50', priceCents: 550, description: 'Yellow noodles and thin bee hoon in deep umami prawn-pork broth.', prepMinutes: 4, customizations: ['Soup', 'Dry', 'Extra Chili Paste'], signature: true },
      { id: 'pn-ribs', name: 'Big Prawn & Pork Ribs Mee', price: '$7.50', priceCents: 750, description: 'Upgraded bowl with tender braised pork ribs and king prawns.', prepMinutes: 4, customizations: ['Soup', 'Dry'] },
      { id: 'pn-assam', name: 'Penang Assam Laksa', price: '$5.50', priceCents: 550, description: 'Tangy tamarind mackerel broth topped with mint, pineapple, and shrimp paste.', prepMinutes: 4, customizations: ['With Hae Ko', 'Less Spicy'] },
    ],
  },
  {
    id: 'stall-01-31',
    name: 'Heng Heng Ondeh-Ondeh & Tapioca',
    subLabel: '兴兴传统娘惹糕 · Handmade Nyonya Kueh',
    tagline: 'Warm Gula Melaka Ondeh · Steamed Tapioca Cake',
    description:
      'Freshly hand-rolled pandan ondeh-ondeh bursting with liquid gula melaka and grated coconut-coated tapioca kueh.',
    cuisineType: 'Nyonya · Heritage Kueh',
    bgHex: '#14532d',
    accentHex: '#86efac',
    rating: 4.5,
    reviewCount: 240,
    accolades: ['I Wander Top Pick', 'Handmade Daily'],
    dietaryTags: ['Vegetarian-Friendly', 'Dessert'],
    reviewSummary:
      'Rated 4.5★ by Google reviewers and I Wander for soft chewy pandan skins and generous coconut tapioca portions.',
    displayPropType: 'dessert',
    ticketPrefix: 'HH',
    defaultPayment: { paynow: true, nets: false, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T31MX0131H', merchantLabel: 'Heng Heng Kueh' },
    dishes: [
      { id: 'hh-ondeh', name: 'Pandan Ondeh-Ondeh (6 pcs)', price: '$2.50', priceCents: 250, description: 'Soft glutinous rice balls filled with molten gula melaka palm sugar.', prepMinutes: 1, customizations: ['Box of 6', 'Box of 12 ($4.80)'], signature: true },
      { id: 'hh-tapioca', name: 'Steamed Tapioca Cake (Kueh Ubi)', price: '$2.20', priceCents: 220, description: 'Fragrant steamed cassava slabs rolled in freshly grated coconut.', prepMinutes: 1, customizations: ['Original Yellow', 'Pandan Green'] },
      { id: 'hh-kosui', name: 'Nyonya Kueh Kosui Platter', price: '$3.00', priceCents: 300, description: 'Assorted traditional steamed gula melaka rice puddings.', prepMinutes: 1, customizations: ['Mixed 4 pcs'] },
    ],
  },
  {
    id: 'stall-01-35',
    name: 'Marina South Delicious Food',
    subLabel: '炒粿条福建面 · Wok-Hei Char Kway Teow & Hokkien Mee',
    tagline: 'Smoky Wok Char Kway Teow · Prawn Hokkien Mee',
    description:
      'Blistering wok station frying dark sweet Char Kway Teow with cockles, crispy pork lard, and rich prawn-stock Hokkien Mee.',
    cuisineType: 'Teochew & Hokkien · Wok Fry',
    bgHex: '#1c1917',
    accentHex: '#ef4444',
    rating: 4.2,
    reviewCount: 310,
    accolades: ['Wok-Hei Classic'],
    dietaryTags: ['Non-Halal', 'Noodles'],
    reviewSummary:
      'Solid 4.2★ rating on Google Maps; diners highlight generous cockles, wok aroma, and quick plate-to-order pace.',
    displayPropType: 'wok',
    ticketPrefix: 'MS',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T35MX0135E', merchantLabel: 'Marina South CKT' },
    dishes: [
      { id: 'ms-ckt', name: 'Wok-Hei Char Kway Teow', price: '$5.00', priceCents: 500, description: 'Smoky flat rice noodles fried with cockles, lap cheong, and pork lard.', prepMinutes: 5, customizations: ['Spicy', 'Non-Spicy', 'No Cockles'], signature: true },
      { id: 'ms-hkm', name: 'Fried Hokkien Prawn Mee', price: '$5.50', priceCents: 550, description: 'Yellow mee and bee hoon braised in prawn broth with sambal & lime.', prepMinutes: 5, customizations: ['Wet Gravy', 'Dry Charred'] },
      { id: 'ms-orluak', name: 'Crispy Oyster Omelette', price: '$6.50', priceCents: 650, description: 'Golden crisp tapioca-egg omelette studded with plump oysters.', prepMinutes: 6, customizations: ['Extra Crispy', 'Standard'] },
    ],
  },
  {
    id: 'stall-01-44',
    name: 'Maxwell Wah Soon Kei Carrot Cake',
    subLabel: '华顺记菜头粿 · Black & White Fried Carrot Cake',
    tagline: 'Yuan Yang Black & White · Crisp Chye Poh Radish',
    description:
      'Soft house-steamed radish cake pan-fried with egg and fragrant preserved radish in sweet dark sauce or crispy white style.',
    cuisineType: 'Teochew · Chai Tow Kway',
    bgHex: '#713f12',
    accentHex: '#fde047',
    rating: 4.3,
    reviewCount: 215,
    accolades: ['The Fat Guide Pick'],
    dietaryTags: ['Vegetarian-Friendly', 'Breakfast & Lunch'],
    reviewSummary:
      'Reviewed on The Fat Guide (4.3★) for soft-center carrot cake and crowd-pleasing Yuan Yang half-black, half-white plates.',
    displayPropType: 'wok',
    ticketPrefix: 'WS',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T44MX0144W', merchantLabel: 'Wah Soon Kei CKT' },
    dishes: [
      { id: 'ws-yuanyang', name: 'Yuan Yang Carrot Cake (Black & White)', price: '$5.00', priceCents: 500, description: 'Both caramelized black sweet soy and crispy eggy white carrot cake.', prepMinutes: 4, customizations: ['With Chili', 'No Chili', 'Extra Crispy'], signature: true },
      { id: 'ws-black', name: 'Black Sweet Carrot Cake', price: '$4.50', priceCents: 450, description: 'Savory radish cubes tossed in thick sweet dark soy glaze and egg.', prepMinutes: 4, customizations: ['Regular', 'Large ($5.50)'] },
      { id: 'ws-white', name: 'White Crispy Carrot Cake', price: '$4.50', priceCents: 450, description: 'Golden egg-crusted radish cake with crunchy chye poh topping.', prepMinutes: 4, customizations: ['Extra Chye Poh', 'With Chili'] },
    ],
  },
  {
    id: 'stall-01-54',
    name: 'Zhen Zhen Porridge',
    subLabel: '真真粥品 · Silky Cantonese Congee',
    tagline: 'Sliced Fish Porridge · Chicken & Century Egg',
    description:
      'Long-simmered velvety rice porridge whisked smooth to order with fresh batang fish slices, shredded chicken, and crisp youtiao.',
    cuisineType: 'Cantonese · Congee',
    bgHex: '#064e3b',
    accentHex: '#fcd34d',
    rating: 4.4,
    reviewCount: 940,
    accolades: ['Breakfast Legend', 'Sells Out Early'],
    dietaryTags: ['Comfort Food', 'Morning & Lunch'],
    reviewSummary:
      'Averages 4.4★ across ~940 Google reviews; beloved for velvety broken-grain congee, generous fish slices, and century egg.',
    displayPropType: 'laksa',
    ticketPrefix: 'ZZ',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T54MX0154F', merchantLabel: 'Zhen Zhen Porridge' },
    dishes: [
      { id: 'zz-fish', name: 'Sliced Fish Porridge', price: '$4.50', priceCents: 450, description: 'Creamy Cantonese congee with fresh thick fish slices and shallots.', prepMinutes: 3, customizations: ['Regular', 'Large ($5.50)', 'Add Egg (+$0.80)'], signature: true },
      { id: 'zz-chicken', name: 'Shredded Chicken & Century Egg', price: '$4.50', priceCents: 450, description: 'Velvety porridge topped with tender chicken strips and century egg.', prepMinutes: 3, customizations: ['Regular', 'Add Youtiao (+$1.20)'] },
      { id: 'zz-trio', name: 'Trio Mixed Congee', price: '$5.50', priceCents: 550, description: 'Hearty combination of sliced fish, minced pork balls, and century egg.', prepMinutes: 4, customizations: ['With Ginger Strips', 'No Spring Onion'] },
    ],
  },
  {
    id: 'stall-01-56',
    name: 'Rojak, Popiah & Cockle',
    subLabel: '罗惹薄饼 · Heritage Fruit Rojak & Hand-Rolled Popiah',
    tagline: 'Prawn Paste Rojak · Fresh Popiah & Cockles',
    description:
      'Charcoal-toasted youtiao, turnip, pineapple, and cucumber tossed in fragrant fermented prawn paste and crushed peanuts.',
    cuisineType: 'Heritage Snacks · Rojak',
    bgHex: '#3f3f46',
    accentHex: '#facc15',
    rating: 4.3,
    reviewCount: 360,
    accolades: ['Michelin Guide Listed'],
    dietaryTags: ['Heritage Snack', 'Shellfish Option'],
    reviewSummary:
      'Michelin-listed Maxwell staple (4.3★) praised for crispy charcoal-grilled youtiao and punchy hae ko prawn paste.',
    displayPropType: 'rojak',
    ticketPrefix: 'RP',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: false, fast: true, cash: true, trialUen: 'T56MX0156G', merchantLabel: 'Maxwell Rojak' },
    dishes: [
      { id: 'rp-rojak', name: 'Traditional Fruit Rojak', price: '$4.50', priceCents: 450, description: 'Charcoal-crisped youtiao, tau pok, pineapple, and turnip in thick prawn paste.', prepMinutes: 3, customizations: ['Spicy', 'Mild', 'Extra Crushed Peanuts'], signature: true },
      { id: 'rp-popiah', name: 'Hand-Rolled Fresh Popiah (2 pcs)', price: '$4.40', priceCents: 440, description: 'Thin skins wrapped with braised turnip, egg, and crispy bits.', prepMinutes: 3, customizations: ['With Garlic Chili', 'Non-Spicy'] },
      { id: 'rp-cockles', name: 'Boiled Hum (Blood Cockles)', price: '$6.00', priceCents: 600, description: 'Quick-blanched fresh blood cockles with garlic chili lime dip.', prepMinutes: 3, customizations: ['Medium-Rare', 'Well Done'] },
    ],
  },
  {
    id: 'stall-01-57',
    name: '75 China Street Peanut Soup',
    subLabel: '中国街75号花生汤 · Traditional Hot Dessert',
    tagline: 'Creamy Boiled Peanut Soup · Ah Balling Tang Yuan',
    description:
      'Simmered for hours until peanuts turn melt-in-mouth tender in subtly sweet broth, served plain or with glutinous rice balls.',
    cuisineType: 'Chinese · Traditional Dessert',
    bgHex: '#78350f',
    accentHex: '#fcd34d',
    rating: 4.3,
    reviewCount: 195,
    accolades: ['Seth Lui Featured'],
    dietaryTags: ['Vegetarian', 'Dessert', 'Contains Nuts'],
    reviewSummary:
      'Highlighted on SethLui.com and Google Maps (4.3★) for nostalgic soft peanuts and comforting non-cloying sweetness.',
    displayPropType: 'dessert',
    ticketPrefix: 'PS',
    defaultPayment: { paynow: true, nets: false, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T57MX0157P', merchantLabel: '75 Peanut Soup' },
    dishes: [
      { id: 'ps-peanut', name: 'Signature Hot Peanut Soup', price: '$2.20', priceCents: 220, description: 'Silky sweet broth packed with fork-tender boiled peanuts.', prepMinutes: 1, customizations: ['Less Sweet', 'With Fried Dough (Youtiao +$0.80)'], signature: true },
      { id: 'ps-tangyuan', name: 'Peanut Soup + 4 Tang Yuan', price: '$3.20', priceCents: 320, description: 'Peanut and black sesame stuffed glutinous rice balls in warm peanut broth.', prepMinutes: 2, customizations: ['Mixed Fillings', 'Black Sesame Only'] },
      { id: 'ps-black', name: 'Black Glutinous Rice (Pulut Hitam)', price: '$2.50', priceCents: 250, description: 'Warm hearty black rice dessert finished with coconut cream.', prepMinutes: 1, customizations: ['Extra Coconut Milk', 'Less Sweet'] },
    ],
  },
  {
    id: 'stall-01-60',
    name: 'Somerset Delicacies',
    subLabel: '滑蛋河粉炒河粉 · Wok-Fried Hor Fun & Beef Kway Teow',
    tagline: 'Dry Beef Hor Fun · San Lao Fish Hor Fun',
    description:
      'Silky flat rice noodles seared over high flame for smoky wok char, served dry or bathed in silky egg gravy.',
    cuisineType: 'Cantonese · Fried Hor Fun',
    bgHex: '#27272a',
    accentHex: '#f59e0b',
    rating: 4.2,
    reviewCount: 160,
    accolades: ['The Fat Guide Pick'],
    dietaryTags: ['Non-Halal', 'Noodles'],
    reviewSummary:
      'Noted in The Fat Guide (4.2★) for crisp wok-seared rice noodles and savory San Lao fish hor fun.',
    displayPropType: 'wok',
    ticketPrefix: 'SD',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: true, cash: true, trialUen: 'T60MX0160S', merchantLabel: 'Somerset Hor Fun' },
    dishes: [
      { id: 'sd-sanlao', name: 'San Lao Sliced Fish Hor Fun', price: '$5.50', priceCents: 550, description: 'Charred hor fun drenched in savoury fish-egg gravy and bean sprouts.', prepMinutes: 4, customizations: ['With Green Chili', 'Extra Crispy Noodles'], signature: true },
      { id: 'sd-beef', name: 'Dry Wok-Seared Beef Hor Fun', price: '$6.00', priceCents: 600, description: 'Tender marinated beef slices tossed with dark soy wok-hei hor fun.', prepMinutes: 4, customizations: ['With Raw Egg', 'Standard'] },
    ],
  },
  {
    id: 'stall-01-68',
    name: 'China Street Hainanese Curry Rice',
    subLabel: '中国街海南咖喱饭 · Pork Chop & Curry Scissors Rice',
    tagline: 'Crispy Pork Chop · Braised Pork Belly & Curry Gravy',
    description:
      'Steamed white rice drenched in aromatic Hainanese curry and dark braised gravy, topped with crispy pork chop and chap chye.',
    cuisineType: 'Hainanese · Curry Rice',
    bgHex: '#9a3412',
    accentHex: '#fbbf24',
    rating: 4.3,
    reviewCount: 280,
    accolades: ['Comfort Classic'],
    dietaryTags: ['Non-Halal', 'Rice', 'Curry'],
    reviewSummary:
      'Averages 4.3★ on Google Reviews for generous double-gravy rice plates, biscuit-crusted pork cutlet, and soft cabbage.',
    displayPropType: 'rice',
    ticketPrefix: 'CS',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T68MX0168H', merchantLabel: 'China St Curry Rice' },
    dishes: [
      { id: 'cs-porkchop', name: 'Crispy Pork Chop Curry Rice', price: '$5.50', priceCents: 550, description: 'Biscuit-crusted pork cutlet, braised cabbage, and sunny egg with curry gravy.', prepMinutes: 2, customizations: ['Full Curry + Lor Sauce', 'Extra Curry Gravy'], signature: true },
      { id: 'cs-belly', name: 'Braised Pork Belly Curry Rice', price: '$6.00', priceCents: 600, description: 'Melt-in-mouth soy-braised kong bak belly paired with chap chye and egg.', prepMinutes: 2, customizations: ['More Lean', 'Extra Chili'] },
      { id: 'cs-fishhead', name: 'Hainanese Curry Fish Head', price: '$8.50', priceCents: 850, description: 'Snapper fish head simmered with okra, tau pok, and coconut curry.', prepMinutes: 4, customizations: ['With 1 Rice', 'With 2 Rice (+$0.80)'] },
    ],
  },
  {
    id: 'stall-01-71',
    name: 'Fu Shun Shao La Mian Jia',
    subLabel: '福顺烧腊面家 · Cantonese Charcoal Roast Duck & Char Siu',
    tagline: 'Charcoal Roast Duck · Crispy Sio Bak & Char Siu',
    description:
      'One of Maxwell’s highest-rated roast meat counters with juicy duck, crackling roast pork, and springy wanton noodles.',
    cuisineType: 'Cantonese · Roast Meats',
    bgHex: '#7f1d1d',
    accentHex: '#fbbf24',
    rating: 4.5,
    reviewCount: 520,
    accolades: ['4.5★ Google Top Rated', 'Seth Lui Favourite'],
    dietaryTags: ['Non-Halal', 'Roast Meats'],
    reviewSummary:
      'Holds a strong 4.5★ rating across 500+ Google reviews; praised on SethLui and ZoyToTheWorld for tender roast duck.',
    displayPropType: 'roast',
    ticketPrefix: 'FS',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T71MX0171R', merchantLabel: 'Fu Shun Shao La' },
    dishes: [
      { id: 'fs-duck', name: 'Roast Duck & Char Siu Noodle', price: '$5.50', priceCents: 550, description: 'Tender herbal roast duck and caramelized char siu over springy noodles.', prepMinutes: 3, customizations: ['Dry with Chili', 'Soup', 'Rice Instead'], signature: true },
      { id: 'fs-trio', name: '3-Treasure Roast Meat Rice', price: '$6.80', priceCents: 680, description: 'Roast duck, crackling sio bak pork belly, and honey char siu over rice.', prepMinutes: 3, customizations: ['Extra Roast Gravy', 'Chili on Side'] },
      { id: 'fs-siobak', name: 'Crispy Sio Bak Wanton Mee', price: '$5.00', priceCents: 500, description: 'Crisp-skinned roast pork belly paired with handmade pork wantons.', prepMinutes: 3, customizations: ['Dry', 'Soup'] },
    ],
  },
  {
    id: 'stall-01-73',
    name: 'Danlao',
    subLabel: '蛋佬 · HK-Style Silky Scrambled Egg Rice Bowls',
    tagline: 'Chicken Cutlet Egg Bowl · Char Siu Scrambled Egg',
    description:
      'Founded by ex-Eggslut chefs; creamy wok-folded Hong Kong scrambled eggs draped over crispy chicken cutlet or glazed char siu.',
    cuisineType: 'HK Cha Chaan Teng · Egg Bowls',
    bgHex: '#b45309',
    accentHex: '#fef08a',
    rating: 4.3,
    reviewCount: 480,
    accolades: ['Modern Viral Hit', 'Cashless Ready'],
    dietaryTags: ['Modern Hawker', 'Rice Bowls'],
    reviewSummary:
      'Rated 4.3★ across nearly 500 Google reviews; diners rave about the molten HK scrambled eggs and crunchy chicken cutlet.',
    displayPropType: 'wok',
    ticketPrefix: 'DL',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: false, trialUen: 'T73MX0173J', merchantLabel: 'Danlao Egg Bowls' },
    dishes: [
      { id: 'dl-cutlet', name: 'Scrambled Egg Chicken Cutlet Rice', price: '$7.00', priceCents: 700, description: 'Silky HK soft scrambled eggs blanketed over crispy chicken cutlet.', prepMinutes: 4, customizations: ['House Soy Glaze', 'Creamy Truffle (+$1.00)'], signature: true },
      { id: 'dl-charsiu', name: 'Scrambled Egg Char Siu Rice', price: '$7.00', priceCents: 700, description: 'Glazed caramelized char siu slices folded into fluffy scrambled eggs.', prepMinutes: 4, customizations: ['Spicy Chili Oil', 'Classic Sweet Soy'] },
      { id: 'dl-luncheon', name: 'Luncheon Meat Scrambled Egg Bowl', price: '$5.50', priceCents: 550, description: 'Pan-seared thick-cut spiced luncheon meat over molten scrambled eggs.', prepMinutes: 3, customizations: ['Crispy Edges', 'Add Seaweed'] },
    ],
  },
  {
    id: 'stall-01-77',
    name: 'Jin Hua Fish Head Bee Hoon',
    subLabel: '金华鱼头米粉 · Milky Braised Fish Broth Noodles',
    tagline: 'Fried Fish Head Bee Hoon · Clear Sliced Fish Soup',
    description:
      'Sweet bone-boiled fish broth finished with evaporated milk, golden fried fish chunks, thick bee hoon, salted vegetables, and tomato.',
    cuisineType: 'Cantonese · Fish Soup',
    bgHex: '#1e3a8a',
    accentHex: '#38bdf8',
    rating: 4.4,
    reviewCount: 780,
    accolades: ['Maxwell Icon', 'Healthy Choice'],
    dietaryTags: ['Seafood', 'Soup Noodles'],
    reviewSummary:
      'Consistent 4.4★ on Google Maps with ~780 reviews; celebrated for rich milky ginger-fish broth and crisp fish chunks.',
    displayPropType: 'laksa',
    ticketPrefix: 'JH',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T77MX0177K', merchantLabel: 'Jin Hua Fish Soup' },
    dishes: [
      { id: 'jh-fried', name: 'Milky Fried Fish Head Bee Hoon', price: '$6.50', priceCents: 650, description: 'Double-boiled fish bone broth with milk, golden fried fish, and vermicelli.', prepMinutes: 4, customizations: ['With Evaporated Milk', 'XO Brandy Dash (+$1.50)', 'No Milk'], signature: true },
      { id: 'jh-sliced', name: 'Clear Sliced Fish Soup', price: '$5.50', priceCents: 550, description: 'Fresh poached batang fish slices in clean ginger-salted veg broth.', prepMinutes: 3, customizations: ['With Bee Hoon', 'With White Rice (+$0.70)'] },
      { id: 'jh-mixed', name: 'Mixed Fried & Sliced Fish Bee Hoon', price: '$7.50', priceCents: 750, description: 'Crisp fried fish fillet and tender sliced fish in milky broth.', prepMinutes: 4, customizations: ['Thick Bee Hoon', 'Thin Bee Hoon'] },
    ],
  },
  {
    id: 'stall-01-78',
    name: 'Maxwell Satay',
    subLabel: '麦士威沙爹 · Charcoal Grilled Skewers & Peanut Sauce',
    tagline: 'Charcoal Chicken, Pork & Mutton Satay · Ketupat',
    description:
      'Marinated turmeric-spiced skewers charred over glowing charcoal and served with chunky pineapple peanut dip, onion, and ketupat.',
    cuisineType: 'Satay · Charcoal Grill',
    bgHex: '#7c2d12',
    accentHex: '#f59e0b',
    rating: 4.2,
    reviewCount: 210,
    accolades: ['The Fat Guide Pick'],
    dietaryTags: ['Evening Grill', 'Contains Peanuts'],
    reviewSummary:
      'Reviewed on The Fat Guide (4.2★) for tender marinated skewers and nutty slightly-spicy dipping gravy.',
    displayPropType: 'satay',
    ticketPrefix: 'ST',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T78MX0178S', merchantLabel: 'Maxwell Satay' },
    dishes: [
      { id: 'st-10', name: 'Charcoal Satay Set (10 Sticks)', price: '$9.00', priceCents: 900, description: 'Choice of chicken, pork, or mutton skewers with ketupat and peanut gravy.', prepMinutes: 6, customizations: ['Chicken + Pork Mix', 'All Chicken', 'All Mutton (+$1.00)'], signature: true },
      { id: 'st-ketupat', name: 'Ketupat Rice & Peanut Sauce Bowl', price: '$1.50', priceCents: 150, description: 'Woven coconut-leaf rice cakes with extra crushed peanut dipping gravy.', prepMinutes: 1, customizations: ['Standard'] },
    ],
  },
  {
    id: 'stall-01-86',
    name: 'Sultan Kebab',
    subLabel: '苏丹烤肉卷 · Halal Turkish Doner Wraps & Rice',
    tagline: 'Chicken & Lamb Doner Kebabs · Garlic Hummus Bowls',
    description:
      'Halal-certified vertical-spit grilled chicken and lamb shaved into warm pita wraps or fragrant butter rice bowls.',
    cuisineType: 'Halal · Turkish Kebab',
    bgHex: '#14532d',
    accentHex: '#34d399',
    rating: 4.4,
    reviewCount: 260,
    accolades: ['Halal Certified', 'Quick Service'],
    dietaryTags: ['Halal', 'Wraps & Bowls'],
    reviewSummary:
      'Popular Halal option at Maxwell (4.4★) praised for juicy spit-roasted chicken wraps and crisp garlic yogurt sauce.',
    displayPropType: 'satay',
    ticketPrefix: 'SK',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T86MX0186K', merchantLabel: 'Sultan Kebab Halal' },
    dishes: [
      { id: 'sk-wrap', name: 'Grilled Chicken Doner Kebab Wrap', price: '$6.50', priceCents: 650, description: 'Spit-roasted marinated chicken wrapped with lettuce, tomato, and garlic sauce.', prepMinutes: 3, customizations: ['Garlic + Chili Sauce', 'Mild Yogurt Only'], signature: true },
      { id: 'sk-lamb', name: 'Lamb & Chicken Mix Kebab Rice', price: '$8.50', priceCents: 850, description: 'Fragrant saffron-butter rice topped with mixed carved meats and hummus.', prepMinutes: 3, customizations: ['Extra Garlic Sauce', 'No Onion'] },
    ],
  },
  {
    id: 'stall-01-88',
    name: 'Coffee Queen',
    subLabel: '咖啡皇后 · Heritage Kopi, Teh & Toast',
    tagline: 'Classic Nanyang Kopi · Kaya Butter Toast & Teh Peng',
    description:
      'Bustling morning beverage stall pouring bold roasted Nanyang kopi, silky teh tarik, and crisp kaya toast.',
    cuisineType: 'Kopitiam · Beverages',
    bgHex: '#713f12',
    accentHex: '#fde047',
    rating: 4.3,
    reviewCount: 175,
    accolades: ['ZoyToTheWorld Pick'],
    dietaryTags: ['Vegetarian', 'Halal-Friendly Drinks'],
    reviewSummary:
      'Highlighted on The Fat Guide and ZoyToTheWorld (4.3★) for smooth balanced teh and crisp morning toast.',
    displayPropType: 'kopi',
    ticketPrefix: 'CQ',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T88MX0188Q', merchantLabel: 'Coffee Queen Maxwell' },
    dishes: [
      { id: 'cq-teh', name: 'Teh / Teh C (Hot or Iced)', price: '$1.80', priceCents: 180, description: 'Smooth brewed Ceylon milk tea sweetened to local hawker balance.', prepMinutes: 1, customizations: ['Hot Teh', 'Iced Teh Peng (+$0.50)', 'Teh O Kosong'], signature: true },
      { id: 'cq-yuanyang', name: 'Iced Yuan Yang (Coffee + Tea)', price: '$2.40', priceCents: 240, description: 'Chilled Hong Kong-style blend of roasted kopi and milk tea.', prepMinutes: 1, customizations: ['Normal', 'Siu Dai (Less Sweet)'] },
    ],
  },
  {
    id: 'stall-01-90',
    name: 'The 1950s Coffee',
    subLabel: '五零年代南洋咖啡 · Sock-Brewed Kopi & Charcoal Toast',
    tagline: 'Nanyang Kopi · Charcoal Kaya Butter Toast Set',
    description:
      'Old-school butter-roasted Robusta coffee pulled through cotton socks, paired with crispy charcoal kaya butter toast and runny eggs.',
    cuisineType: 'Kopitiam · Breakfast & Drinks',
    bgHex: '#065f46',
    accentHex: '#34d399',
    rating: 4.3,
    reviewCount: 230,
    accolades: ['Heritage Kopi'],
    dietaryTags: ['Vegetarian', 'Breakfast'],
    reviewSummary:
      'Rated 4.3★ for robust butter-roasted kopi aroma and crunchy traditional charcoal-toasted kaya bread.',
    displayPropType: 'kopi',
    ticketPrefix: 'KP',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: true, cash: true, trialUen: 'T90MX0190L', merchantLabel: 'The 1950s Coffee' },
    dishes: [
      { id: 'kp-kopi', name: 'Nanyang Kopi / Kopi C', price: '$1.60', priceCents: 160, description: 'Traditional sock-pulled 1950s Nanyang coffee with condensed or evaporated milk.', prepMinutes: 2, customizations: ['Kopi', 'Kopi C', 'Iced Peng (+$0.50)'], signature: true },
      { id: 'kp-kaya', name: 'Charcoal Kaya Butter Toast Set', price: '$3.80', priceCents: 380, description: 'Charcoal-toasted bread with pandan kaya, cold butter, 2 eggs, and hot kopi.', prepMinutes: 3, customizations: ['Hot Kopi', 'Hot Teh'] },
      { id: 'kp-eggs', name: 'Soft-Boiled Kampung Eggs (2 pcs)', price: '$2.20', priceCents: 220, description: 'Runny 63°C eggs with dark soy sauce and Sarawak white pepper.', prepMinutes: 2, customizations: ['Runny Classic'] },
    ],
  },
  {
    id: 'stall-01-91',
    name: 'Lao Ban Soya Beancurd',
    subLabel: '老伴豆花 · Chilled Pudding-Style Tau Huey',
    tagline: 'Original Silk Soya Beancurd · Almond Beancurd',
    description:
      'Pioneer of Singapore’s chilled pudding-smooth tau huey served lightly sweetened without syrup, chilled in grab-and-go tubs.',
    cuisineType: 'Dessert · Soya Beancurd',
    bgHex: '#0284c7',
    accentHex: '#fef08a',
    rating: 4.3,
    reviewCount: 640,
    accolades: ['Maxwell Dessert Icon', 'Zero Wait Grab & Go'],
    dietaryTags: ['Vegetarian', 'Dairy-Free', 'Dessert'],
    reviewSummary:
      'Rated 4.3★ across 640+ reviews; praised as refreshing chilled dessert after heavy hawker meals with near-zero wait time.',
    displayPropType: 'dessert',
    ticketPrefix: 'LB',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T91MX0191B', merchantLabel: 'Lao Ban Soya' },
    dishes: [
      { id: 'lb-orig', name: 'Original Chilled Soya Beancurd', price: '$2.00', priceCents: 200, description: 'Velvety melt-in-mouth chilled tau huey pudding.', prepMinutes: 1, customizations: ['1 Tub Chilled', 'Bundle of 3 ($5.80)'], signature: true },
      { id: 'lb-almond', name: 'Chilled Almond Beancurd', price: '$2.30', priceCents: 230, description: 'Fragrant roasted almond-infused silky soya pudding.', prepMinutes: 1, customizations: ['1 Tub Chilled'] },
      { id: 'lb-milk', name: 'Fresh Soya Bean Milk (Bottle)', price: '$1.80', priceCents: 180, description: 'Chilled house-pressed soya bean drink.', prepMinutes: 1, customizations: ['Normal Sweet', 'Less Sweet'] },
    ],
  },
  {
    id: 'stall-01-92',
    name: 'Tong Xin Ju Special Shanghai Tim Sum',
    subLabel: '同心居上海点心 · Handmade Potstickers & Xiao Long Bao',
    tagline: 'Pan-Fried Guotie · Steamed Xiao Long Bao & Nian Gao',
    description:
      'Veteran Shanghainese family stall wrapping crispy-skirt guotie potstickers, soupy xiao long bao, and stir-fried rice cakes.',
    cuisineType: 'Shanghainese · Dim Sum',
    bgHex: '#881337',
    accentHex: '#fda4af',
    rating: 4.3,
    reviewCount: 390,
    accolades: ['Handmade Dumplings', 'Seth Lui Featured'],
    dietaryTags: ['Non-Halal', 'Dim Sum'],
    reviewSummary:
      'Averages 4.3★ on Google Maps; diners praise the crispy lace-bottom potstickers and affordable hawker Xiao Long Bao.',
    displayPropType: 'wok',
    ticketPrefix: 'TX',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: true, cash: true, trialUen: 'T92MX0192T', merchantLabel: 'Tong Xin Ju Dim Sum' },
    dishes: [
      { id: 'tx-guotie', name: 'Pan-Fried Shanghai Guotie (6 pcs)', price: '$5.50', priceCents: 550, description: 'Crispy-bottom handmade pork & chive potstickers with ginger vinegar.', prepMinutes: 5, customizations: ['With Ginger Vinegar', 'Add Chili Oil'], signature: true },
      { id: 'tx-xlb', name: 'Steamed Xiao Long Bao (6 pcs)', price: '$5.50', priceCents: 550, description: 'Delicate pleated soup dumplings filled with savory pork broth.', prepMinutes: 5, customizations: ['Standard Basket'] },
      { id: 'tx-niangao', name: 'Shanghai Fried Rice Cakes (Nian Gao)', price: '$5.00', priceCents: 500, description: 'Chewy sliced rice cakes wok-fried with pork shreds and greens.', prepMinutes: 5, customizations: ['Standard'] },
    ],
  },
  {
    id: 'stall-01-94',
    name: 'Ye Lai Xiang Tasty Barbecue',
    subLabel: '夜来香美味烧烤 · Heritage Hainanese Western Cutlets',
    tagline: 'Old-School Chicken Chop · Crispy Pork Cutlet',
    description:
      'Nostalgic Hainanese-Western grill serving pan-seared chicken chop in sweet-savory brown sauce, cream cracker pork chop, and crinkle fries.',
    cuisineType: 'Hainanese Western · Grill',
    bgHex: '#4c1d95',
    accentHex: '#fbbf24',
    rating: 4.2,
    reviewCount: 410,
    accolades: ['Heritage Western', 'Old-School Sauce'],
    dietaryTags: ['Non-Halal', 'Western'],
    reviewSummary:
      'Reviewed across Google (4.2★) and Eatbook for nostalgic 1980s Hainanese brown gravy and cracker-crusted cutlets.',
    displayPropType: 'satay',
    ticketPrefix: 'YL',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: false, cash: true, trialUen: 'T94MX0194M', merchantLabel: 'Ye Lai Xiang Grill' },
    dishes: [
      { id: 'yl-chickenchop', name: 'Hainanese Chicken Chop', price: '$8.00', priceCents: 800, description: 'Pan-grilled boneless thigh smothered in sweet-tangy brown sauce with fries.', prepMinutes: 6, customizations: ['Brown Onion Gravy', 'Black Pepper Sauce'], signature: true },
      { id: 'yl-porkcutlet', name: 'Crispy Hainanese Pork Cutlet', price: '$8.50', priceCents: 850, description: 'Cracker-crumb breaded pork chop fried golden with retro tomato sauce.', prepMinutes: 6, customizations: ['Classic Tomato Gravy', 'Chili & Mustard'] },
      { id: 'yl-fishchips', name: 'Old-School Fish & Chips', price: '$8.50', priceCents: 850, description: 'Crisp battered dory fillet served with tartar sauce and buttered bun.', prepMinutes: 6, customizations: ['Tartar Sauce'] },
    ],
  },
  {
    id: 'stall-01-97',
    name: 'Hup Kee Wu Xiang Guan Chang',
    subLabel: '合记五香贯肠 · Traditional Hokkien Ngoh Hiang & Bee Hoon',
    tagline: 'Crispy Guan Chang · Prawn Cracker & Fried Bee Hoon',
    description:
      'Classic Hokkien five-spice sausage, prawn fritters, liver roll, and century egg fried crisp to order alongside pink sweet chili.',
    cuisineType: 'Hokkien · Wu Xiang',
    bgHex: '#92400e',
    accentHex: '#fbbf24',
    rating: 4.4,
    reviewCount: 295,
    accolades: ['The Fat Guide Pick', 'Heritage Craft'],
    dietaryTags: ['Non-Halal', 'Sharing Platter'],
    reviewSummary:
      'Strong 4.4★ rating on Google & The Fat Guide; praised for crunchy guan chang sausage, crisp prawn crackers, and nostalgic pink chili.',
    displayPropType: 'rojak',
    ticketPrefix: 'HK',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T97MX0197H', merchantLabel: 'Hup Kee Wu Xiang' },
    dishes: [
      { id: 'hk-set', name: 'Signature Wu Xiang Platter + Bee Hoon', price: '$6.50', priceCents: 650, description: 'Guan chang sausage, prawn cracker, ngoh hiang roll, fishcake & economic bee hoon.', prepMinutes: 4, customizations: ['Spicy Pink Chili', 'Extra Bee Hoon (+$1.00)'], signature: true },
      { id: 'hk-prawn', name: 'Crispy Prawn Fritter & Ngoh Hiang Set', price: '$5.50', priceCents: 550, description: 'Freshly re-fried crunchy prawn crackers and five-spice pork roll.', prepMinutes: 3, customizations: ['Cut Bite-Size'] },
    ],
  },
  {
    id: 'stall-01-98',
    name: 'Teochew Rice & Porridge',
    subLabel: '潮州糜饭 · Traditional Braised Dishes & Plain Muay',
    tagline: 'Braised Pork Belly · Steamed Pomfret & Salted Veg',
    description:
      'Decades-old Teochew porridge counter displaying 20+ comforting home-style braised and steamed dishes to pair with watery rice muay.',
    cuisineType: 'Teochew · Porridge',
    bgHex: '#334155',
    accentHex: '#fde047',
    rating: 4.4,
    reviewCount: 320,
    accolades: ['Heritage Comfort', '20+ Sides'],
    dietaryTags: ['Comfort Food', 'Customizable'],
    reviewSummary:
      'Rated 4.4★ on Google Reviews & Tatler for comforting braised pork belly, preserved olive greens, and clean traditional Teochew flavors.',
    displayPropType: 'rice',
    ticketPrefix: 'TR',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: true, cash: true, trialUen: 'T98MX0198T', merchantLabel: 'Teochew Porridge' },
    dishes: [
      { id: 'tr-set', name: '3-Dish Teochew Porridge Value Set', price: '$5.50', priceCents: 550, description: 'Braised pork belly, chye poh omelette, and stewed salted vegetables with muay.', prepMinutes: 2, customizations: ['Porridge (Muay)', 'Steamed White Rice'], signature: true },
      { id: 'tr-fish', name: 'Teochew Steamed Fish & Tau Kwa Set', price: '$7.00', priceCents: 700, description: 'Salted-plum steamed fish paired with braised tau kwa and minced pork.', prepMinutes: 2, customizations: ['Extra Lor Gravy', 'With Porridge'] },
    ],
  },
  {
    id: 'stall-01-100',
    name: 'The Grean Lea Authentic Nasi Lemak',
    subLabel: '正宗椰浆饭 · Halal Pandan Coconut Rice & Sambal',
    tagline: 'Crispy Chicken Wing Nasi Lemak · Ikan Kuning Set',
    description:
      'Fragrant pandan coconut rice served Halal with crunchy spiced chicken wing, crispy ikan bilis, egg, and house sweet-spicy sambal.',
    cuisineType: 'Halal · Nasi Lemak',
    bgHex: '#065f46',
    accentHex: '#fde047',
    rating: 4.3,
    reviewCount: 190,
    accolades: ['Halal Certified', 'Crisp Chicken Wing'],
    dietaryTags: ['Halal', 'Spicy Option', 'Rice'],
    reviewSummary:
      'Well-liked Halal stall (4.3★) praised for fluffy coconut-pandan rice and punchy sweet-savoury chili sambal.',
    displayPropType: 'rice',
    ticketPrefix: 'GL',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T00MX0100G', merchantLabel: 'Grean Lea Nasi Lemak' },
    dishes: [
      { id: 'gl-wing', name: 'Chicken Wing Nasi Lemak Set', price: '$4.50', priceCents: 450, description: 'Pandang coconut rice, crispy wing, sunny egg, ikan bilis & sambal.', prepMinutes: 2, customizations: ['Extra Sambal', 'Add Otah (+$1.50)'], signature: true },
      { id: 'gl-rendang', name: 'Beef Rendang Nasi Lemak', price: '$6.50', priceCents: 650, description: 'Slow-braised spiced beef rendang over aromatic coconut rice.', prepMinutes: 2, customizations: ['Extra Rendang Gravy'] },
    ],
  },
  {
    id: 'stall-01-101',
    name: 'Fortune Popiah',
    subLabel: '福气薄饼 · Handmade Fresh Popiah & Kueh Pie Tee',
    tagline: 'Traditional Fresh Popiah · Crispy Kueh Pie Tee Cups',
    description:
      'Delicate hand-made popiah wraps stuffed with juicy slow-stewed bangkuang turnip, egg, prawn, and crunchy garlic bits.',
    cuisineType: 'Heritage Snacks · Popiah',
    bgHex: '#78350f',
    accentHex: '#a7f3d0',
    rating: 4.3,
    reviewCount: 165,
    accolades: ['ZoyToTheWorld Pick'],
    dietaryTags: ['Light Meal', 'Vegetarian Option'],
    reviewSummary:
      'Featured on ZoyToTheWorld (4.3★) for juicy sweet-turnip filling and crisp Peranakan Kueh Pie Tee shells.',
    displayPropType: 'rojak',
    ticketPrefix: 'FP',
    defaultPayment: { paynow: true, nets: false, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T01MX0101F', merchantLabel: 'Fortune Popiah' },
    dishes: [
      { id: 'fp-popiah', name: 'Original Fresh Popiah (2 Rolls)', price: '$4.40', priceCents: 440, description: 'Soft thin wrap packed with stewed turnip, crushed peanuts, egg, and sweet sauce.', prepMinutes: 3, customizations: ['With Chili', 'No Garlic / Chili', 'Vegetarian'], signature: true },
      { id: 'fp-pietee', name: 'Crispy Kueh Pie Tee (4 Cups)', price: '$4.80', priceCents: 480, description: 'Golden top-hat pastry shells loaded with savoury turnip & prawn garnish.', prepMinutes: 3, customizations: ['With Chili Sauce'] },
    ],
  },
  {
    id: 'stall-01-102',
    name: 'Hong Kong Soy Sauce Chicken Rice & Noodle',
    subLabel: '香港油鸡饭面 · Braised Rose-Wine Soy Chicken',
    tagline: 'Rose Soy Sauce Chicken · Char Siu Hor Fun',
    description:
      'Glossy braised soy sauce chicken steeped in caramelized master stock, served over springy egg noodles or steamed jasmine rice.',
    cuisineType: 'Cantonese · Soy Chicken',
    bgHex: '#7f1d1d',
    accentHex: '#fcd34d',
    rating: 4.2,
    reviewCount: 180,
    accolades: ['Seth Lui Featured'],
    dietaryTags: ['Non-Halal', 'Roast & Braised'],
    reviewSummary:
      'Averages 4.2★ on Google Maps for savory rose-wine braised soy sauce skin and value-priced noodle sets.',
    displayPropType: 'roast',
    ticketPrefix: 'HY',
    defaultPayment: { paynow: true, nets: true, card: false, ewallet: true, fast: false, cash: true, trialUen: 'T02MX0102S', merchantLabel: 'HK Soy Sauce Chicken' },
    dishes: [
      { id: 'hy-noodle', name: 'Soy Sauce Chicken Egg Noodle', price: '$4.80', priceCents: 480, description: 'Tender soy-braised chicken quarter over tossed thin egg noodles.', prepMinutes: 3, customizations: ['Drumstick (+$0.80)', 'Dry with Chili'], signature: true },
      { id: 'hy-rice', name: 'Soy Chicken & Char Siu Rice', price: '$5.50', priceCents: 550, description: 'Double combo of glossy soy chicken and roasted char siu.', prepMinutes: 3, customizations: ['Extra Braised Sauce'] },
    ],
  },
  {
    id: 'stall-01-103',
    name: 'Hajmeer Kwaja Muslim Food',
    subLabel: '哈米尔清真美食 · Halal Roti Prata, Murtabak & Briyani',
    tagline: 'Crispy Roti Prata · Mutton Murtabak & Maggi Goreng',
    description:
      'Corner Halal Indian-Muslim kitchen flipping crisp flaky prata, stuffed mutton murtabak, and smoky wok-fried Maggi goreng.',
    cuisineType: 'Halal · Indian-Muslim',
    bgHex: '#065f46',
    accentHex: '#fbbf24',
    rating: 4.3,
    reviewCount: 255,
    accolades: ['Halal Certified', 'Corner Landmark'],
    dietaryTags: ['Halal', 'Vegetarian Options'],
    reviewSummary:
      'Rated 4.3★ on Google Maps; popular corner stall for freshly flipped egg prata, fragrant mutton murtabak, and Teh Halia.',
    displayPropType: 'wok',
    ticketPrefix: 'HJ',
    defaultPayment: { paynow: true, nets: true, card: true, ewallet: true, fast: false, cash: true, trialUen: 'T03MX0103M', merchantLabel: 'Hajmeer Kwaja Halal' },
    dishes: [
      { id: 'hj-prata', name: 'Crispy Plain & Egg Prata (2 pcs)', price: '$3.50', priceCents: 350, description: 'Crisp hand-stretched griddled flatbread served with rich fish & dhal curry.', prepMinutes: 3, customizations: ['1 Plain + 1 Egg', '2 Onion Egg Prata (+$1.00)'], signature: true },
      { id: 'hj-murtabak', name: 'Savoury Mutton Murtabak', price: '$8.00', priceCents: 800, description: 'Stuffed griddled parcel packed with spiced minced mutton, egg & onions.', prepMinutes: 5, customizations: ['Mutton', 'Chicken', 'Sardine'] },
      { id: 'hj-maggi', name: 'Smoky Maggi Goreng Pattaya', price: '$6.00', priceCents: 600, description: 'Spicy Indian-Muslim stir-fried noodles wrapped in a fluffy egg blanket.', prepMinutes: 4, customizations: ['Spicy', 'Less Spicy'] },
    ],
  },
];

export const STALL_SEED_LIST: StallSeedMeta[] = VERIFIED_MAXWELL_DEFS.map((def) => {
  const slot = MAXWELL_SLOT_BY_ID.get(def.id);
  if (!slot) {
    throw new Error(`Missing Maxwell layout slot for ${def.id}`);
  }
  return {
    id: def.id,
    unitCode: slot.unitCode,
    name: def.name,
    subLabel: def.subLabel,
    tagline: def.tagline,
    description: def.description,
    cuisineType: def.cuisineType,
    bgHex: def.bgHex,
    accentHex: def.accentHex,
    position: slot.position,
    rotationY: slot.rotationY,
    widthScale: slot.widthScale,
    zone: slot.zone,
    rating: def.rating,
    reviewCount: def.reviewCount,
    accolades: def.accolades,
    dietaryTags: def.dietaryTags,
    reviewSummary: def.reviewSummary,
    displayPropType: def.displayPropType,
  };
});

const ACTIVE_MAXWELL_IDS = new Set(STALL_SEED_LIST.map((s) => s.id));

// All remaining 74 unlisted / vacant units (#01-01..#01-103) rendered as empty grey stalls
export const MAXWELL_EMPTY_UNITS: MaxwellUnitSlot[] = MAXWELL_UNIT_SLOTS.filter(
  (slot) => !ACTIVE_MAXWELL_IDS.has(slot.id)
);

export interface CatalogDish extends StallMenuItem {
  id: string;
  stallId: string;
  priceCents: number;
  description: string;
  prepMinutes: number;
  customizations: string[];
}

export interface StallCatalogEntry {
  stall: StallSeedMeta;
  ticketPrefix: string;
  defaultPayment: StallPaymentConfig;
  dishes: CatalogDish[];
}

export interface PaymentRailMeta {
  id: TrialPaymentMethod;
  label: string;
  shortLabel: string;
  description: string;
  providers: string[];
}

export const SG_PAYMENT_RAILS: PaymentRailMeta[] = [
  {
    id: 'paynow',
    label: 'PayNow / SGQR',
    shortLabel: 'SGQR',
    description: 'Scan unified SGQR with DBS PayLah!, OCBC Digital, or UOB TMRW',
    providers: ['DBS PayLah!', 'OCBC Digital', 'UOB TMRW', 'PayNow UEN'],
  },
  {
    id: 'nets',
    label: 'NETS / FlashPay',
    shortLabel: 'NETS',
    description: 'Tap NETS ATM bank card, NETS FlashPay, or scan NETS QR',
    providers: ['NETS QR', 'NETS Contactless', 'NETS FlashPay'],
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    shortLabel: 'Card',
    description: 'Contactless Visa, Mastercard, or Amex tap & chip authorization',
    providers: ['Visa PayWave', 'Mastercard Tap', 'American Express'],
  },
  {
    id: 'ewallet',
    label: 'Alipay / WeChat / Grab',
    shortLabel: 'E-Wallet',
    description: 'Cross-border & local wallets: Alipay+, WeChat Pay, GrabPay',
    providers: ['Alipay+', 'WeChat Pay', 'GrabPay', 'ShopeePay'],
  },
  {
    id: 'fast',
    label: 'FAST Bank Transfer',
    shortLabel: 'FAST',
    description: 'Instant SGD interbank FAST transfer via stall UEN reference',
    providers: ['DBS/POSB FAST', 'OCBC FAST', 'UOB FAST', 'Maybank FAST'],
  },
  {
    id: 'cash',
    label: 'Cash / CDC Voucher',
    shortLabel: 'Cash',
    description: 'Pay physical cash or redeem CDC Hawker Vouchers at counter',
    providers: ['SGD Cash at Counter', 'CDC Hawker Voucher'],
  },
];

export const STALL_CATALOG: StallCatalogEntry[] = VERIFIED_MAXWELL_DEFS.map(
  (def, idx) => ({
    stall: STALL_SEED_LIST[idx],
    ticketPrefix: def.ticketPrefix,
    defaultPayment: {
      paynow: def.defaultPayment.paynow ?? true,
      nets: def.defaultPayment.nets ?? true,
      card: def.defaultPayment.card ?? false,
      ewallet: def.defaultPayment.ewallet ?? true,
      fast: def.defaultPayment.fast ?? false,
      cash: def.defaultPayment.cash ?? true,
      trialUen: def.defaultPayment.trialUen,
      merchantLabel: def.defaultPayment.merchantLabel,
    },
    dishes: def.dishes.map((d) => ({
      ...d,
      stallId: def.id,
    })),
  })
);

export function getStallCatalogEntry(stallId: string): StallCatalogEntry | undefined {
  return STALL_CATALOG.find((entry) => entry.stall.id === stallId);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getCentreStallCatalog(centreId: string): StallCatalogEntry[] {
  const resolvedId = centreId || DEFAULT_HAWKER_CENTRE_ID;
  if (resolvedId === 'maxwell-food-centre') {
    return STALL_CATALOG;
  }

  const centre = getSgHawkerCentreById(resolvedId);
  const shortEstate = centre.name
    .replace(/\b(Market|Food Centre|Hawker Centre|Interim)\b/gi, '')
    .replace(/&/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ');
  const uenPrefix = `T${(hashString(centre.id) % 89) + 10}`;

  return STALL_CATALOG.map((base, idx) => {
    const verified = centre.verifiedStalls?.[idx];
    const customDish = verified?.name ?? centre.notableDishes?.[idx];
    const stallName = customDish
      ? customDish
      : idx === 2
        ? `${shortEstate} Heritage Chicken Rice`
        : idx === 6
          ? `${shortEstate} Charcoal Char Kway Teow`
          : idx === 19
            ? `${shortEstate} Nanyang Kopi & Toast`
            : base.stall.name;

    return {
      ...base,
      stall: {
        ...base.stall,
        unitCode: verified?.unitCode ?? base.stall.unitCode,
        name: stallName,
        cuisineType: verified?.cuisine ?? base.stall.cuisineType,
        rating: verified?.rating ?? base.stall.rating,
        subLabel: `${centre.name} · ${verified?.cuisine ?? base.stall.cuisineType}`,
        tagline: verified
          ? `${verified.provenance} · ${centre.region} District`
          : `${centre.region} District · Prepared Fresh to Order`,
      },
      defaultPayment: {
        ...base.defaultPayment,
        trialUen: `${uenPrefix}SG${base.stall.unitCode.slice(-2)}`,
        merchantLabel: stallName.slice(0, 24),
      },
    };
  });
}

function baseQueueForStall(sIdx: number, preset: CrowdPreset): number {
  // Realistic queue spread across 26 Maxwell stalls (Tian Tian, Zhen Zhen, Jin Hua, Danlao highest)
  const rushWeight = [4, 5, 9, 3, 3, 2, 5, 3, 7, 4, 2, 2, 5, 6, 7, 6, 3, 3, 2, 4, 2, 5, 4, 3, 3, 2, 2, 3, 3];
  const base = rushWeight[sIdx] ?? 3;
  if (preset === 'off_peak') return Math.max(0, Math.floor(base * 0.35));
  if (preset === 'dinner_peak') {
    return sIdx === 16 || sIdx === 22 ? Math.min(9, base + 3) : Math.max(1, Math.round(base * 0.8));
  }
  return base;
}

export function createSeedStallStates(
  preset: CrowdPreset,
  centreId: string = DEFAULT_HAWKER_CENTRE_ID
): Record<string, StallRuntimeState> {
  const catalog = getCentreStallCatalog(centreId);
  const seedHash = hashString(centreId);
  const now = Date.now();
  const states: Record<string, StallRuntimeState> = {};

  const methods: TrialPaymentMethod[] = ['paynow', 'nets', 'card', 'ewallet', 'fast', 'cash'];
  const sources: Array<'kiosk' | 'mobile' | 'walkup'> = ['mobile', 'kiosk', 'walkup'];

  catalog.forEach((entry, sIdx) => {
    const variance =
      centreId === 'maxwell-food-centre' ? 0 : ((seedHash >> (sIdx % 16)) % 3) - 1;
    const targetCount = Math.max(0, Math.min(11, baseQueueForStall(sIdx, preset) + variance));
    const tickets: QueueTicket[] = [];
    let seq = 101;

    for (let i = 0; i < targetCount; i++) {
      const dish = entry.dishes[i % entry.dishes.length];
      const qty = (i + sIdx) % 3 === 0 ? 2 : 1;
      const item: OrderLineItem = {
        itemId: dish.id,
        name: dish.name,
        quantity: qty,
        unitPriceCents: dish.priceCents,
        option: dish.customizations[0],
      };

      const allowedMethods = methods.filter((m) => entry.defaultPayment[m]);
      const method = allowedMethods[(i + sIdx) % allowedMethods.length] ?? 'paynow';
      const prepStatus = i === 0 ? 'ready' : i <= 2 ? 'preparing' : 'queued';

      tickets.push({
        id: `${centreId}-${entry.stall.id}-seed-${seq}`,
        centreId,
        stallId: entry.stall.id,
        stallName: entry.stall.name,
        unitCode: entry.stall.unitCode,
        ticketNumber: `${entry.ticketPrefix}-${seq}`,
        items: [item],
        totalCents: dish.priceCents * qty,
        paymentMethod: method,
        paymentProviderLabel:
          method === 'paynow'
            ? 'PayNow SGQR'
            : method === 'nets'
              ? 'NETS QR'
              : method === 'card'
                ? 'Visa •••• 4242'
                : method === 'ewallet'
                  ? 'GrabPay'
                  : method === 'fast'
                    ? 'DBS FAST'
                    : 'Cash at Stall',
        authCode: method === 'cash' ? undefined : `SG${102900 + seq + sIdx * 17}`,
        paymentStatus: method === 'cash' ? 'pay_at_stall' : 'trial_paid',
        prepStatus,
        source: sources[(i + sIdx) % sources.length],
        tableCode: i % 2 === 0 ? `N-0${(i % 4) + 1}` : `S-0${(i % 4) + 1}`,
        createdAt: now - (targetCount - i) * 90_000,
      });
      seq++;
    }

    states[entry.stall.id] = {
      stallId: entry.stall.id,
      nextSequence: seq,
      tickets,
      soldOutItemIds: [],
      paymentConfig: { ...entry.defaultPayment },
    };
  });

  return states;
}

export function estimateCentreQueueTotal(centreId: string, preset: CrowdPreset): number {
  const seedHash = hashString(centreId);
  let total = 0;
  for (let sIdx = 0; sIdx < STALL_CATALOG.length; sIdx++) {
    const variance =
      centreId === 'maxwell-food-centre' ? 0 : ((seedHash >> (sIdx % 16)) % 3) - 1;
    const q = Math.max(0, Math.min(11, baseQueueForStall(sIdx, preset) + variance));
    total += Math.max(0, q - 1);
  }
  return total;
}
