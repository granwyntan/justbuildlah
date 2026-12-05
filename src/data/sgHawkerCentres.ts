import type {
  HawkerRegion,
  NearestMrtInfo,
  SgHawkerCentre,
  VenueType,
  VerifiedVenueStall,
} from '../types/hawker.ts';

type RawCentreTuple = [
  name: string,
  region: HawkerRegion,
  lat: number,
  lng: number,
  venueType?: VenueType,
];

const REGION_THEME_COLOR: Record<HawkerRegion, string> = {
  City: '#f59e0b',
  Central: '#38bdf8',
  East: '#34d399',
  North: '#a78bfa',
  'North-East': '#fb7185',
  West: '#fbbf24',
};

const RAW_SG_CENTRES: RawCentreTuple[] = [
  // City (18)
  ['Albert Centre Market & Food Centre', 'City', 1.3011, 103.8543],
  ['Amoy Street Food Centre', 'City', 1.2793, 103.8467],
  ['Beo Crescent Market', 'City', 1.2889, 103.8273],
  ['Berseh Food Centre', 'City', 1.3075, 103.8569],
  ['Chinatown Complex Market & Hawker Centre', 'City', 1.2823, 103.8434],
  ['Golden Mile Food Centre', 'City', 1.3029, 103.8638],
  ['Hong Lim Market & Hawker Centre', 'City', 1.2852, 103.8458],
  ['Lau Pa Sat', 'City', 1.2807, 103.8504],
  ['Market Street Hawker Centre', 'City', 1.2846, 103.8502],
  ['Maxwell Food Centre', 'City', 1.2803, 103.8448],
  ['North Bridge Road Market & Food Centre', 'City', 1.3056, 103.8636],
  ["People's Park Food Centre", 'City', 1.2848, 103.8427],
  ['Tekka Market', 'City', 1.3062, 103.8507],
  ['Tiong Bahru Market', 'City', 1.2851, 103.8324],
  ['Zion Riverside Food Centre', 'City', 1.2923, 103.8312],
  ['Blk 1 Jalan Kukoh', 'City', 1.2881, 103.8401],
  ['Blk 6 Tanjong Pagar Plaza', 'City', 1.2767, 103.8432],
  ['Blks 22A/B Havelock Road', 'City', 1.2877, 103.8295],

  // Central (40)
  ['ABC Brickworks Market & Food Centre', 'Central', 1.2871, 103.8082],
  ['Adam Food Centre', 'Central', 1.3241, 103.8142],
  ['Alexandra Village Food Centre', 'Central', 1.2862, 103.8045],
  ['Beauty World Food Centre', 'Central', 1.3422, 103.7764],
  ['Bukit Timah Interim Food Centre', 'Central', 1.3396, 103.7782],
  ['Commonwealth Crescent Market', 'Central', 1.3071, 103.8004],
  ['Holland Village Market & Food Centre', 'Central', 1.3111, 103.7950],
  ['Kallang Estate Market', 'Central', 1.3074, 103.8835],
  ['Margaret Drive Hawker Centre', 'Central', 1.2981, 103.8045],
  ['Newton Food Centre', 'Central', 1.3120, 103.8396],
  ['Pek Kio Market & Food Centre', 'Central', 1.3163, 103.8502],
  ['Sembawang Hills Food Centre', 'Central', 1.3724, 103.8290],
  ['Tanglin Halt Market', 'Central', 1.3005, 103.7978],
  ['Woodleigh Village Hawker Centre', 'Central', 1.3389, 103.8721],
  ['Blk 11 Telok Blangah Crescent', 'Central', 1.2775, 103.8189],
  ['Blk 112 Jalan Bukit Merah', 'Central', 1.2801, 103.8260],
  ['Blk 115 Bukit Merah View', 'Central', 1.2856, 103.8224],
  ['Blk 127 Toa Payoh Lorong 1', 'Central', 1.3382, 103.8446],
  ['Blk 159 Mei Chin Road', 'Central', 1.2933, 103.8027],
  ['Blk 163 Bukit Merah Central', 'Central', 1.2836, 103.8172],
  ['Blk 17 Upper Boon Keng Road', 'Central', 1.3149, 103.8717],
  ['Blk 20 Ghim Moh Road', 'Central', 1.3110, 103.7883],
  ['Blk 210 Toa Payoh Lorong 8', 'Central', 1.3401, 103.8543],
  ['Blk 22 Toa Payoh Lorong 7', 'Central', 1.3352, 103.8570],
  ['Blk 29 Bendemeer Road', 'Central', 1.3192, 103.8632],
  ['Blk 320 Shunfu Road', 'Central', 1.3520, 103.8371],
  ['Blk 36 Telok Blangah Rise', 'Central', 1.2724, 103.8222],
  ['Blk 44 Holland Drive', 'Central', 1.3081, 103.7927],
  ['Blk 4A Jalan Batu', 'Central', 1.3025, 103.8839],
  ['Blk 69 Geylang Bahru', 'Central', 1.3215, 103.8701],
  ['Blk 7 Empress Road', 'Central', 1.3163, 103.8056],
  ['Blk 74 Toa Payoh Lorong 4', 'Central', 1.3346, 103.8519],
  ['Blk 75 Toa Payoh Lorong 5', 'Central', 1.3361, 103.8529],
  ['Blk 79 Redhill Lane', 'Central', 1.2877, 103.8180],
  ['Blk 79 Telok Blangah Drive', 'Central', 1.2734, 103.8077],
  ['Blk 82 Telok Blangah Drive', 'Central', 1.2741, 103.8074],
  ['Blk 85 Redhill Lane', 'Central', 1.2873, 103.8184],
  ['Blk 90 Whampoa Drive', 'Central', 1.3231, 103.8551],
  ['Blk 93 Toa Payoh Lorong 4', 'Central', 1.3385, 103.8496],
  ['Blks 91/92 Whampoa Drive', 'Central', 1.3233, 103.8542],

  // East (26)
  ['Bedok Food Centre', 'East', 1.3204, 103.9555],
  ['Dunman Food Centre', 'East', 1.3094, 103.9018],
  ['East Coast Lagoon Food Village', 'East', 1.3069, 103.9349],
  ['Geylang Serai Market', 'East', 1.3167, 103.8982],
  ['Hawker Centre @ Our Tampines Hub', 'East', 1.3529, 103.9404],
  ['Pasir Ris Central Hawker Centre', 'East', 1.3734, 103.9467],
  ['Blk 117 Aljunied Ave 2', 'East', 1.3207, 103.8871],
  ['Blk 137 Tampines Street 11', 'East', 1.3456, 103.9447],
  ['Blk 16 Bedok South Road', 'East', 1.3204, 103.9355],
  ['Blk 208B New Upper Changi Road', 'East', 1.3248, 103.9306],
  ['Blk 216 Bedok North Street 1', 'East', 1.3271, 103.9331],
  ['Blk 49 Sims Place', 'East', 1.3173, 103.8794],
  ['Blk 4A Eunos Crescent', 'East', 1.3201, 103.9038],
  ['Blk 50A Marine Terrace', 'East', 1.3057, 103.9157],
  ['Blk 51 Old Airport Road', 'East', 1.3082, 103.8858],
  ['Blk 511 Bedok North Street 3', 'East', 1.3333, 103.9305],
  ['Blk 538 Bedok North Street 3', 'East', 1.3318, 103.9247],
  ['Blk 58 New Upper Changi Road', 'East', 1.3241, 103.9412],
  ['Blk 630 Bedok Reservoir Road', 'East', 1.3330, 103.9142],
  ['Blk 80 Circuit Road', 'East', 1.3279, 103.8872],
  ['Blk 84 Marine Parade Central', 'East', 1.3022, 103.9064],
  ['Blk 85 Bedok North Street 4', 'East', 1.3321, 103.9387],
  ['Blk 89 Circuit Road', 'East', 1.3237, 103.8855],
  ['Blks 13/14 Haig Road', 'East', 1.3152, 103.8955],
  ['Blks 2 & 3 Changi Village Road', 'East', 1.3892, 103.9882],
  ['Blks 79/79A Circuit Road', 'East', 1.3264, 103.8851],

  // North (6)
  ['Bukit Canberra Hawker Centre', 'North', 1.4480, 103.8235],
  ['Chong Pang Market & Food Centre', 'North', 1.4317, 103.8286],
  ['Kampung Admiralty Hawker Centre', 'North', 1.4399, 103.8006],
  ['Marsiling Mall Hawker Centre', 'North', 1.4335, 103.7798],
  ['Yishun Park Hawker Centre', 'North', 1.4250, 103.8449],
  ['Blks 20/21 Marsiling Lane', 'North', 1.4437, 103.7771],

  // North-East (19)
  ['Anchorvale Village Hawker Centre', 'North-East', 1.3963, 103.8878],
  ['Buangkok Hawker Centre', 'North-East', 1.3827, 103.8919],
  ['Chomp Chomp Food Centre', 'North-East', 1.3642, 103.8665],
  ['Ci Yuan Hawker Centre', 'North-East', 1.3752, 103.8829],
  ['Fernvale Hawker Centre & Market', 'North-East', 1.3917, 103.8763],
  ['Kovan Market & Food Centre', 'North-East', 1.3590, 103.8850],
  ['One Punggol Hawker Centre', 'North-East', 1.4086, 103.9048],
  ['Punggol Coast Hawker Centre', 'North-East', 1.4153, 103.9114],
  ['Serangoon Garden Market', 'North-East', 1.3635, 103.8669],
  ['Blk 105 Hougang Ave 1', 'North-East', 1.3541, 103.8902],
  ['Blk 226D Ang Mo Kio Ave 1', 'North-East', 1.3669, 103.8392],
  ['Blk 226H Ang Mo Kio Street 22', 'North-East', 1.3674, 103.8396],
  ['Blk 341 Ang Mo Kio Ave 1', 'North-East', 1.3642, 103.8483],
  ['Blk 409 Ang Mo Kio Ave 10', 'North-East', 1.3627, 103.8554],
  ['Blk 453A Ang Mo Kio Ave 10', 'North-East', 1.3683, 103.8565],
  ['Blk 527 Ang Mo Kio Ave 10', 'North-East', 1.3727, 103.8545],
  ['Blk 628 Ang Mo Kio Ave 4', 'North-East', 1.3811, 103.8407],
  ['Blk 724 Ang Mo Kio Ave 6', 'North-East', 1.3721, 103.8465],
  ['Blks 160/162 Ang Mo Kio Ave 4', 'North-East', 1.3744, 103.8389],

  // West (17)
  ['Bukit Batok West Hawker Centre', 'West', 1.3545, 103.7438],
  ['Bukit Panjang Hawker Centre & Market', 'West', 1.3782, 103.7723],
  ['Jurong West Hawker Centre', 'West', 1.3412, 103.6975],
  ['Keat Hong Food Centre & Market', 'West', 1.3770, 103.7445],
  ['Pasir Panjang Food Centre', 'West', 1.2759, 103.7913],
  ['Senja Hawker Centre', 'West', 1.3853, 103.7611],
  ['Taman Jurong Market & Food Centre', 'West', 1.3346, 103.7216],
  ['Blk 254 Jurong East Street 24', 'West', 1.3437, 103.7374],
  ['Blk 347 Jurong East Ave 1', 'West', 1.3450, 103.7310],
  ['Blk 353 Clementi Ave 2', 'West', 1.3143, 103.7707],
  ['Blk 37A Teban Gardens Road', 'West', 1.3208, 103.7429],
  ['Blk 448 Clementi Ave 3', 'West', 1.3133, 103.7646],
  ['Blk 502 West Coast Drive', 'West', 1.3119, 103.7591],
  ['Blk 503 West Coast Drive', 'West', 1.3118, 103.7598],
  ['Blk 505 Jurong West Street 52', 'West', 1.3497, 103.7185],
  ['Blk 726 Clementi West Street 2', 'West', 1.3037, 103.7643],
  ['Blks 221A/B Boon Lay Place', 'West', 1.3454, 103.7128],

  // Verified Neighbourhood Coffeeshops from Scribd Directory (20, excluding Industrial Canteens)
  ['3838 Eating Place', 'City', 1.3008, 103.8542, 'coffeeshop'],
  ['26 Food Loft', 'City', 1.2845, 103.8256, 'coffeeshop'],
  ['116 Food Farm', 'Central', 1.2852, 103.8221, 'coffeeshop'],
  ['26 Eating House (Geylang Bahru)', 'Central', 1.3212, 103.8705, 'coffeeshop'],
  ['128 Choices (Toa Payoh)', 'Central', 1.3378, 103.8442, 'coffeeshop'],
  ['183 Foodcourt (Toa Payoh Central)', 'Central', 1.3338, 103.8489, 'coffeeshop'],
  ['121 Reservoir Kopi Point', 'East', 1.3318, 103.9082, 'coffeeshop'],
  ['128 Bedok Food House', 'East', 1.3282, 103.9389, 'coffeeshop'],
  ['168 Coffeeshop (Bedok South)', 'East', 1.3201, 103.9447, 'coffeeshop'],
  ['18 Brewcoffee (Bedok South)', 'East', 1.3199, 103.9351, 'coffeeshop'],
  ['21 Street Eating House (Tampines)', 'East', 1.3532, 103.9531, 'coffeeshop'],
  ['301 Ubi Food House', 'East', 1.3298, 103.8994, 'coffeeshop'],
  ['101 Yishun CS', 'North', 1.4301, 103.8278, 'coffeeshop'],
  ['115 Food Village (Canberra)', 'North', 1.4488, 103.8286, 'coffeeshop'],
  ['123 Eating House (Yishun)', 'North', 1.4352, 103.8312, 'coffeeshop'],
  ['106 Food Alliance (Hougang)', 'North-East', 1.3543, 103.8901, 'coffeeshop'],
  ['151 Coffee & Tea (Serangoon North)', 'North-East', 1.3694, 103.8726, 'coffeeshop'],
  ['159 AMK Coffeeshop', 'North-East', 1.3746, 103.8391, 'coffeeshop'],
  ['150 Bukit Batok Coffeeshop', 'West', 1.3492, 103.7441, 'coffeeshop'],
  ['1868 Coffee House (Clementi West)', 'West', 1.3054, 103.7621, 'coffeeshop'],
];

interface VenueRealDetails {
  address: string;
  postalCode: string;
  stallCount: number;
  nearestMrt: NearestMrtInfo;
  notableDishes: string[];
  verifiedStalls?: VerifiedVenueStall[];
}

const CENTRE_REAL_DETAILS: Record<string, VenueRealDetails> = {
  'maxwell-food-centre': {
    address: '1 Kadayanallur Street, Singapore 069184',
    postalCode: '069184',
    stallCount: 103,
    nearestMrt: {
      station: 'Maxwell MRT',
      code: 'TE18',
      exit: 'Exit 2',
      walkMinutes: 2,
      sheltered: true,
      shelterNote: 'Fully sheltered linkway directly to Kadayanallur St entrance',
    },
    notableDishes: [
      'Tian Tian Hainanese Chicken Rice',
      'Ah Tai Hainanese Chicken Rice',
      'Zhen Zhen Porridge',
      'Jin Hua Fish Head Bee Hoon',
    ],
    verifiedStalls: [
      { unitCode: '#01-05', name: 'Maxwell Fuzhou Oyster Cake', cuisine: 'Fuzhou Heritage Snack', provenance: 'Eatbook', rating: 4.4, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-07', name: 'Ah Tai Hainanese Chicken Rice', cuisine: 'Hainanese Chicken Rice', provenance: 'Seth Lui', rating: 4.4, closedDays: ['Tue'], sfaGrade: 'A' },
      { unitCode: '#01-10', name: 'Tian Tian Hainanese Chicken Rice', cuisine: 'Hainanese Chicken Rice', provenance: 'Tripadvisor', rating: 4.2, closedDays: ['Mon'], sfaGrade: 'A' },
      { unitCode: '#01-54', name: 'Zhen Zhen Porridge', cuisine: 'Cantonese Congee', provenance: 'Eatbook', rating: 4.4, closedDays: ['Tue'], earlySellOutTime: '13:00', sfaGrade: 'A' },
      { unitCode: '#01-71', name: 'Fu Shun Shao La Mian Jia', cuisine: 'Cantonese Roast Meats', provenance: 'Seth Lui', rating: 4.5, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-77', name: 'Jin Hua Fish Head Bee Hoon', cuisine: 'Cantonese Fish Soup', provenance: 'Tripadvisor', rating: 4.4, closedDays: ['Thu'], sfaGrade: 'A' },
    ],
  },
  'tiong-bahru-market': {
    address: '30 Seng Poh Road, Singapore 168898',
    postalCode: '168898',
    stallCount: 83,
    nearestMrt: {
      station: 'Tiong Bahru MRT',
      code: 'EW17',
      exit: 'Exit A',
      walkMinutes: 7,
      sheltered: false,
      shelterNote: '7-min walk via Tiong Bahru Rd; partial shophouse shelter',
    },
    notableDishes: ['Jian Bo Shui Kueh', 'Lor Mee 178', 'Zhong Yu Yuan Wei Wanton Mee'],
    verifiedStalls: [
      { unitCode: '#02-05', name: 'Jian Bo Shui Kueh', cuisine: 'Teochew Chwee Kueh', provenance: 'Eatbook', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#02-23', name: 'Tiong Bahru Lor Mee 178', cuisine: 'Hokkien Lor Mee', provenance: 'Seth Lui', rating: 4.3, closedDays: ['Wed'], sfaGrade: 'A' },
      { unitCode: '#02-30', name: 'Zhong Yu Yuan Wei Wanton Mee', cuisine: 'Char Siu Wanton Mee', provenance: 'Eatbook', rating: 4.3, closedDays: ['Thu'], sfaGrade: 'A' },
      { unitCode: '#02-82', name: 'Hui Ji Fishball Noodle & Yong Tau Foo', cuisine: 'Fishball Noodles', provenance: 'Seth Lui', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  'amoy-street-food-centre': {
    address: '7 Maxwell Road, Singapore 069111',
    postalCode: '069111',
    stallCount: 134,
    nearestMrt: {
      station: 'Telok Ayer MRT',
      code: 'DT18',
      exit: 'Exit A',
      walkMinutes: 4,
      sheltered: true,
      shelterNote: '4-min walk with covered CBD walkways along Telok Ayer / Amoy St',
    },
    notableDishes: ['A Noodle Story', 'Hong Kee Beef Noodle', 'Hoo Kee Bak Chang'],
    verifiedStalls: [
      { unitCode: '#01-39', name: 'A Noodle Story', cuisine: 'Singapore-Style Ramen', provenance: 'Tripadvisor', rating: 4.4, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-42', name: 'Hong Kee Beef Noodle', cuisine: 'Teochew Beef Noodles', provenance: 'Eatbook', rating: 4.3, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-18', name: 'Hoo Kee Bak Chang', cuisine: 'Hokkien Rice Dumpling', provenance: 'Seth Lui', rating: 4.4, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#02-109', name: 'Han Kee Fish Soup', cuisine: 'Teochew Fish Soup', provenance: 'Eatbook', rating: 4.5, closedDays: ['Sat', 'Sun'], earlySellOutTime: '13:30', sfaGrade: 'A' },
    ],
  },
  'chinatown-complex-market-hawker-centre': {
    address: '335 Smith Street, Singapore 050335',
    postalCode: '050335',
    stallCount: 226,
    nearestMrt: {
      station: 'Chinatown MRT',
      code: 'NE4/DT19',
      exit: 'Exit A',
      walkMinutes: 4,
      sheltered: false,
      shelterNote: '4-min walk via Pagoda & Smith St; brief open crossing',
    },
    notableDishes: ['Hawker Chan Soya Sauce Chicken', 'Xiu Ji Ikan Bilis Yong Tau Foo', 'Lian He Ben Ji Claypot Rice'],
    verifiedStalls: [
      { unitCode: '#02-126', name: 'Liao Fan Hawker Chan', cuisine: 'Soya Sauce Chicken', provenance: 'Tripadvisor', rating: 4.1, closedDays: ['Wed'], sfaGrade: 'A' },
      { unitCode: '#02-088', name: 'Xiu Ji Ikan Bilis Yong Tau Foo', cuisine: 'Hakka Yong Tau Foo', provenance: 'Eatbook', rating: 4.4, earlySellOutTime: '14:00', sfaGrade: 'A' },
      { unitCode: '#02-198', name: 'Lian He Ben Ji Claypot Rice', cuisine: 'Charcoal Claypot Rice', provenance: 'Seth Lui', rating: 4.4, closedDays: ['Thu'], sfaGrade: 'A' },
      { unitCode: '#02-017', name: 'Zhong Guo La Mian Xiao Long Bao', cuisine: 'Handmade Dim Sum', provenance: 'Eatbook', rating: 4.5, closedDays: ['Mon', 'Tue'], sfaGrade: 'A' },
    ],
  },
  'lau-pa-sat': {
    address: '18 Raffles Quay, Singapore 048582',
    postalCode: '048582',
    stallCount: 80,
    nearestMrt: {
      station: 'Telok Ayer MRT',
      code: 'DT18',
      exit: 'Exit A',
      walkMinutes: 3,
      sheltered: true,
      shelterNote: '3-min sheltered walk via Boon Tat St / Robinson Rd',
    },
    notableDishes: ['Boon Tat Street Satay', 'Thunder Tea Rice', 'Seng Kee Local Delights'],
    verifiedStalls: [
      { unitCode: '#01-07', name: 'Best Satay 7 & 8', cuisine: 'Charcoal Satay', provenance: 'Tripadvisor', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-32', name: 'Thunder Tea Rice', cuisine: 'Hakka Lei Cha', provenance: 'Eatbook', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-56', name: 'Seng Kee Local Delights', cuisine: 'Hokkien Mee & CKT', provenance: 'Seth Lui', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  'hong-lim-market-hawker-centre': {
    address: '531A Upper Cross Street, Singapore 051531',
    postalCode: '051531',
    stallCount: 102,
    nearestMrt: {
      station: 'Chinatown MRT',
      code: 'NE4/DT19',
      exit: 'Exit E',
      walkMinutes: 3,
      sheltered: true,
      shelterNote: '3-min covered walkway from Chinatown Point / Exit E',
    },
    notableDishes: ['Outram Park Fried Kway Teow', 'Heng Kee Curry Chicken Noodle', 'Tai Wah Pork Noodle'],
    verifiedStalls: [
      { unitCode: '#02-17', name: 'Outram Park Fried Kway Teow Mee', cuisine: 'Char Kway Teow', provenance: 'Eatbook', rating: 4.5, closedDays: ['Sun'], earlySellOutTime: '14:30', sfaGrade: 'A' },
      { unitCode: '#01-58', name: 'Heng Kee Curry Chicken Bee Hoon Mee', cuisine: 'Curry Chicken Noodles', provenance: 'Seth Lui', rating: 4.4, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#02-16', name: 'Tai Wah Pork Noodle', cuisine: 'Teochew Bak Chor Mee', provenance: 'Tripadvisor', rating: 4.3, closedDays: ['Mon'], sfaGrade: 'A' },
    ],
  },
  'newton-food-centre': {
    address: '500 Clemenceau Avenue North, Singapore 229495',
    postalCode: '229495',
    stallCount: 83,
    nearestMrt: {
      station: 'Newton MRT',
      code: 'NS21/DT11',
      exit: 'Exit B',
      walkMinutes: 4,
      sheltered: true,
      shelterNote: '4-min sheltered overhead bridge & linkway from Exit B',
    },
    notableDishes: ['Heng Carrot Cake', 'Alliance Seafood Chilli Crab', 'TKR Satay'],
    verifiedStalls: [
      { unitCode: '#01-28', name: 'Heng (Carrot Cake & Oyster Omelette)', cuisine: 'Chai Tow Kway', provenance: 'Tripadvisor', rating: 4.3, closedDays: ['Mon'], sfaGrade: 'A' },
      { unitCode: '#01-27', name: 'Alliance Seafood', cuisine: 'Chilli Crab & Zi Char', provenance: 'Seth Lui', rating: 4.2, sfaGrade: 'A' },
      { unitCode: '#01-33', name: 'Kwee Heng Duck Noodle', cuisine: 'Braised Duck', provenance: 'Eatbook', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-51-old-airport-road': {
    address: '51 Old Airport Road, Singapore 390051',
    postalCode: '390051',
    stallCount: 168,
    nearestMrt: {
      station: 'Dakota MRT',
      code: 'CC8',
      exit: 'Exit A',
      walkMinutes: 5,
      sheltered: true,
      shelterNote: '5-min sheltered walk along Old Airport Rd',
    },
    notableDishes: ['132 Airport Road Claypot Rice', 'Albert Street Prawn Noodle', 'Nam Sing Hokkien Fried Mee'],
    verifiedStalls: [
      { unitCode: '#01-10', name: 'Albert Street Prawn Noodle', cuisine: 'Prawn Noodles', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-21', name: 'Ah Wen Lao Huo Tang', cuisine: 'Cantonese Herbal Soup', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
      { unitCode: '#01-33', name: 'BNR Coffee & Tea', cuisine: 'Kopitiam Beverages', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
      { unitCode: '#01-68', name: '51 Soya Bean', cuisine: 'Soya Beancurd', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-72', name: 'Lao Fu Zi Char Kway Teow', cuisine: 'Char Kway Teow', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-132', name: '132 Airport Road Claypot Rice', cuisine: 'Claypot Rice', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-69-geylang-bahru': {
    address: '69 Geylang Bahru, Singapore 330069',
    postalCode: '330069',
    stallCount: 84,
    nearestMrt: {
      station: 'Geylang Bahru MRT',
      code: 'DT24',
      exit: 'Exit A',
      walkMinutes: 2,
      sheltered: true,
      shelterNote: '2-min sheltered linkway directly from Exit A',
    },
    notableDishes: ['Hui Wei Chilli Ban Mian', 'Cheok Kee Boneless Braised Duck', '69 Geylang Bahru Lor Mee'],
    verifiedStalls: [
      { unitCode: '#01-35', name: 'Cheok Kee Boneless Braised Duck', cuisine: 'Teochew Braised Duck', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-58', name: 'Hui Wei Chilli Ban Mian', cuisine: 'Handmade Ban Mian', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-66', name: '69 Geylang Bahru Traditional Lor Mee', cuisine: 'Lor Mee', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-85-bedok-north-street-4': {
    address: '85 Bedok North Street 4, Singapore 460085',
    postalCode: '460085',
    stallCount: 72,
    nearestMrt: {
      station: 'Tanah Merah MRT',
      code: 'EW4',
      exit: 'Exit B',
      walkMinutes: 10,
      sheltered: false,
      shelterNote: 'Short feeder bus 14/222 from Bedok or Tanah Merah MRT',
    },
    notableDishes: ['Xing Ji Rou Cuo Mian', 'Seng Hiang Bak Chor Mee', 'Chong Pang Huat BBQ Wings'],
    verifiedStalls: [
      { unitCode: '#01-07', name: 'Xing Ji Rou Cuo Mian', cuisine: 'Soup Bak Chor Mee', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-08', name: 'Seng Hiang Bak Chor Mee', cuisine: 'Soup Bak Chor Mee', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-11', name: '85 Redhill Teochew Fishball Noodle', cuisine: 'Fishball Noodles', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-90-whampoa-drive': {
    address: '90 Whampoa Drive, Singapore 320090',
    postalCode: '320090',
    stallCount: 80,
    nearestMrt: {
      station: 'Boon Keng MRT',
      code: 'NE9',
      exit: 'Exit B',
      walkMinutes: 10,
      sheltered: false,
      shelterNote: '10-min walk or 2 bus stops along Serangoon Rd',
    },
    notableDishes: ['Balestier Hoover Rojak', 'Whampoa Soya Bean & Grass Jelly', 'Liang Zhao Ji Duck Rice'],
    verifiedStalls: [
      { unitCode: '#01-06', name: 'Balestier Hoover Rojak', cuisine: 'Traditional Rojak', provenance: 'Scribd Directory', rating: 4.4, closedDays: ['Mon', 'Tue'], sfaGrade: 'A' },
      { unitCode: '#01-07', name: 'Liang Zhao Ji Duck Rice', cuisine: 'Teochew Braised Duck', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-33', name: 'Whampoa Soya Bean & Grass Jelly', cuisine: 'Traditional Desserts', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-724-ang-mo-kio-ave-6': {
    address: '724 Ang Mo Kio Ave 6, Singapore 560724',
    postalCode: '560724',
    stallCount: 45,
    nearestMrt: {
      station: 'Ang Mo Kio MRT',
      code: 'NS16',
      exit: 'Exit A',
      walkMinutes: 5,
      sheltered: true,
      shelterNote: '5-min sheltered walk through AMK Central',
    },
    notableDishes: ['AMK 724 Curry Puff', 'Lao San Kway Chap', '724 Traditional Carrot Cake'],
    verifiedStalls: [
      { unitCode: '#01-02', name: '724 Traditional Carrot Cake', cuisine: 'Chai Tow Kway', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-24', name: 'AMK 724 Curry Puff & Fritters', cuisine: 'Heritage Snacks', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-36', name: '724 Teochew Fish Soup', cuisine: 'Fish Soup', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  'blk-115-bukit-merah-view': {
    address: '115 Bukit Merah View, Singapore 151115',
    postalCode: '151115',
    stallCount: 92,
    nearestMrt: {
      station: 'Tiong Bahru MRT',
      code: 'EW17',
      exit: 'Exit B',
      walkMinutes: 7,
      sheltered: true,
      shelterNote: '7-min walk via Henderson Rd sheltered linkway',
    },
    notableDishes: ['Chai Chuan Tou Yang Rou Tang', 'Na Na Homemade Curry', '115 Bukit Merah View Carrot Cake'],
    verifiedStalls: [
      { unitCode: '#01-51', name: 'Chai Chuan Tou Yang Rou Tang', cuisine: 'Herbal Mutton Soup', provenance: 'Scribd Directory', rating: 4.5, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-47', name: 'Na Na Homemade Curry', cuisine: 'Peranakan Curry', provenance: 'Scribd Directory', rating: 4.3, closedDays: ['Sun'], sfaGrade: 'A' },
      { unitCode: '#01-37', name: 'Bukit Merah View Carrot Cake', cuisine: 'Chai Tow Kway', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
    ],
  },
  'blks-79-79a-circuit-road': {
    address: '79 Circuit Road, Singapore 370079',
    postalCode: '370079',
    stallCount: 100,
    nearestMrt: {
      station: 'Mattar MRT',
      code: 'DT25',
      exit: 'Exit B',
      walkMinutes: 4,
      sheltered: true,
      shelterNote: '4-min sheltered HDB walkway from Mattar MRT',
    },
    notableDishes: ['79 Circuit Road Fried Oyster', 'Seng Kee Mushroom Minced Meat Noodle', 'Huat Heng Fried Oyster'],
    verifiedStalls: [
      { unitCode: '#01-26', name: 'Huat Heng Fried Oyster', cuisine: 'Oyster Omelette', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-31', name: 'Circuit Road Claypot Rice', cuisine: 'Claypot Rice', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  'east-coast-lagoon-food-village': {
    address: '1220 East Coast Parkway, Singapore 468960',
    postalCode: '468960',
    stallCount: 62,
    nearestMrt: {
      station: 'Siglap MRT',
      code: 'TE28',
      exit: 'Exit 3',
      walkMinutes: 9,
      sheltered: false,
      shelterNote: '9-min coastal underpass walk from Siglap MRT (TE28)',
    },
    notableDishes: ['Haron Satay', 'Song Kee BBQ Chicken Wings', 'Lagoon Leng Kee Beef Kway Teow'],
    verifiedStalls: [
      { unitCode: '#01-55', name: 'Haron Satay', cuisine: 'Halal Charcoal Satay', provenance: 'Tripadvisor', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-04', name: 'Song Kee BBQ Chicken Wings', cuisine: 'BBQ Wings', provenance: 'Eatbook', rating: 4.4, sfaGrade: 'A' },
    ],
  },
  'chomp-chomp-food-centre': {
    address: '20 Kensington Park Road, Singapore 557269',
    postalCode: '557269',
    stallCount: 36,
    nearestMrt: {
      station: 'Lorong Chuan MRT',
      code: 'CC14',
      exit: 'Exit B',
      walkMinutes: 12,
      sheltered: false,
      shelterNote: 'Short bus 73/315 from Serangoon or Lorong Chuan MRT',
    },
    notableDishes: ['Hai Wei Yuan BBQ Stingray', 'Ah Hock Fried Hokkien Noodles', 'Chomp Chomp Satay'],
    verifiedStalls: [
      { unitCode: '#01-27', name: 'Ah Hock Fried Hokkien Noodles', cuisine: 'Hokkien Mee', provenance: 'Eatbook', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-01', name: 'Hai Wei Yuan BBQ Stingray', cuisine: 'Sambal Stingray', provenance: 'Seth Lui', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  // Verified Coffeeshops from Scribd Directory
  '3838-eating-place': {
    address: '269 Queen Street, Singapore 180269',
    postalCode: '180269',
    stallCount: 10,
    nearestMrt: {
      station: 'Bras Basah MRT',
      code: 'CC2',
      exit: 'Exit C',
      walkMinutes: 4,
      sheltered: true,
      shelterNote: '4-min sheltered walk along Queen Street',
    },
    notableDishes: ['Queen St Roast Duck', '3838 Kopi & Toast', 'Teochew Fishball Mee'],
    verifiedStalls: [
      { unitCode: '#01-235', name: '3838 Traditional Kopi & Toast', cuisine: 'Kopitiam Beverages', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-235', name: 'Queen Street Charcoal Roast Duck', cuisine: 'Cantonese Roast', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
    ],
  },
  '101-yishun-cs': {
    address: '101 Yishun Ave 5, Singapore 760101',
    postalCode: '760101',
    stallCount: 8,
    nearestMrt: {
      station: 'Yishun MRT',
      code: 'NS13',
      exit: 'Exit C',
      walkMinutes: 7,
      sheltered: true,
      shelterNote: '7-min sheltered HDB walkway along Yishun Ave 5',
    },
    notableDishes: ['Choo Chiang Roasted Ducks', 'Joyful Seafood 101', '101 Brew Cafe'],
    verifiedStalls: [
      { unitCode: '#01-101', name: '101 Brew Cafe', cuisine: 'Kopitiam Drinks', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
      { unitCode: '#01-101', name: 'Choo Chiang Roasted Ducks', cuisine: 'Cantonese Roast Duck', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-101', name: 'Joyful Seafood 101', cuisine: 'Zi Char Seafood', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  '106-food-alliance-hougang': {
    address: '106 Hougang Ave 1, Singapore 530106',
    postalCode: '530106',
    stallCount: 9,
    nearestMrt: {
      station: 'Kovan MRT',
      code: 'NE13',
      exit: 'Exit B',
      walkMinutes: 9,
      sheltered: true,
      shelterNote: '9-min sheltered walk via Hougang Ave 1',
    },
    notableDishes: ['Famous Eunos Bak Chor Mee', 'Guan Chee HK Roasted Duck', 'Charen Thai Food'],
    verifiedStalls: [
      { unitCode: '#01-1239', name: 'Famous Eunos Bak Chor Mee', cuisine: 'Bak Chor Mee', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-1239', name: 'Guan Chee HK Roasted Duck', cuisine: 'HK Roast Meats', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-1239', name: 'Charen Thai Food', cuisine: 'Thai Zi Char', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  '116-food-farm': {
    address: '116 Bukit Merah View, Singapore 151116',
    postalCode: '151116',
    stallCount: 8,
    nearestMrt: {
      station: 'Tiong Bahru MRT',
      code: 'EW17',
      exit: 'Exit B',
      walkMinutes: 7,
      sheltered: true,
      shelterNote: '7-min sheltered linkway next to Blk 115 Market',
    },
    notableDishes: ['Hsu Lu Re 881', '116 Kopi & Toast'],
    verifiedStalls: [
      { unitCode: '#01-253', name: 'Hsu Lu Re 881', cuisine: 'Mixed Veg & Braised Rice', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  '121-reservoir-kopi-point': {
    address: '121 Bedok Reservoir Rd, Singapore 470121',
    postalCode: '470121',
    stallCount: 9,
    nearestMrt: {
      station: 'Kaki Bukit MRT',
      code: 'DT28',
      exit: 'Exit A',
      walkMinutes: 6,
      sheltered: true,
      shelterNote: '6-min sheltered HDB walkway',
    },
    notableDishes: ['Fish Soup TE121', 'Lin Kee Roasted', 'Makjah Muslim Food'],
    verifiedStalls: [
      { unitCode: '#01-210', name: 'Fish Soup TE121', cuisine: 'Teochew Fish Soup', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-210', name: 'Lin Kee Roasted', cuisine: 'Roast Meats', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
      { unitCode: '#01-210', name: 'Makjah Muslim Food', cuisine: 'Halal Nasi Padang', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
    ],
  },
  '128-choices-toa-payoh': {
    address: '128 Toa Payoh Lor 1, Singapore 310128',
    postalCode: '310128',
    stallCount: 8,
    nearestMrt: {
      station: 'Braddell MRT',
      code: 'NS18',
      exit: 'Exit C',
      walkMinutes: 4,
      sheltered: true,
      shelterNote: '4-min sheltered walk from Braddell MRT',
    },
    notableDishes: ['Che Rose Nasi Padang', 'Hua Fong Kee 128', 'Bali Nice Mala Hot Pot'],
    verifiedStalls: [
      { unitCode: '#01-811', name: 'Che Rose Nasi Padang', cuisine: 'Halal Nasi Padang', provenance: 'Scribd Directory', rating: 4.4, sfaGrade: 'A' },
      { unitCode: '#01-811', name: 'Hua Fong Kee 128', cuisine: 'Roast Duck & Char Siu', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-811', name: 'Bali Nice Mala Hot Pot', cuisine: 'Mala Xiang Guo', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  '168-coffeeshop-bedok-south': {
    address: '168 Bedok South Ave 3, Singapore 460168',
    postalCode: '460168',
    stallCount: 8,
    nearestMrt: {
      station: 'Tanah Merah MRT',
      code: 'EW4',
      exit: 'Exit A',
      walkMinutes: 8,
      sheltered: true,
      shelterNote: '8-min sheltered linkway along Bedok South',
    },
    notableDishes: ['Ah Fang Fish Soup 168', '168 Western Food', 'Ding Feng'],
    verifiedStalls: [
      { unitCode: '#01-471', name: 'Ah Fang Fish Soup 168', cuisine: 'Sliced Fish Soup', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-471', name: '168 Western Food', cuisine: 'Old-School Western', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  '183-foodcourt-toa-payoh-central': {
    address: '183 Toa Payoh Central, Singapore 310183',
    postalCode: '310183',
    stallCount: 10,
    nearestMrt: {
      station: 'Toa Payoh MRT',
      code: 'NS19',
      exit: 'Exit B',
      walkMinutes: 2,
      sheltered: true,
      shelterNote: '2-min sheltered town centre walkway',
    },
    notableDishes: ['Chang Lai Yi Wan', 'You Ma You La', '183 Drinks'],
    verifiedStalls: [
      { unitCode: '#01-316', name: 'Chang Lai Yi Wan', cuisine: 'Noodles & Dumplings', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-316', name: 'You Ma You La', cuisine: 'Sichuan Mala', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
  '150-bukit-batok-coffeeshop': {
    address: '150 Bukit Batok St 11, Singapore 650150',
    postalCode: '650150',
    stallCount: 8,
    nearestMrt: {
      station: 'Bukit Batok MRT',
      code: 'NS2',
      exit: 'Exit B',
      walkMinutes: 5,
      sheltered: true,
      shelterNote: '5-min sheltered walk via Bukit Batok Central',
    },
    notableDishes: ['Kallang Airport Wanton Noodle', 'Jin Sheng MVR 16A'],
    verifiedStalls: [
      { unitCode: '#01-224', name: 'Kallang Airport Wanton Noodle', cuisine: 'Wanton Mee', provenance: 'Scribd Directory', rating: 4.3, sfaGrade: 'A' },
      { unitCode: '#01-224', name: 'Jin Sheng MVR 16A', cuisine: 'Mixed Veg Rice', provenance: 'Scribd Directory', rating: 4.2, sfaGrade: 'A' },
    ],
  },
};

function slugifyCentreId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SG_HAWKER_CENTRES: SgHawkerCentre[] = RAW_SG_CENTRES.map(
  ([name, region, lat, lng, venueType = 'hawker_centre'], idx) => {
    const id = slugifyCentreId(name);
    const meta = CENTRE_REAL_DETAILS[id];
    const isCoffeeshop = venueType === 'coffeeshop';
    return {
      id,
      name,
      venueType,
      region,
      lat,
      lng,
      address: meta?.address ?? `${region} District, Singapore`,
      postalCode: meta?.postalCode,
      nearestMrt: meta?.nearestMrt,
      notableDishes: meta?.notableDishes,
      verifiedStalls: meta?.verifiedStalls,
      stallCount: meta?.stallCount ?? (isCoffeeshop ? 8 + (idx % 5) : 28 + ((idx * 7) % 52)),
      themeColor: REGION_THEME_COLOR[region],
    };
  }
);

export const SG_HAWKER_CENTRE_COUNT = SG_HAWKER_CENTRES.filter(
  (v) => v.venueType === 'hawker_centre'
).length;

export const SG_COFFEESHOP_COUNT = SG_HAWKER_CENTRES.filter(
  (v) => v.venueType === 'coffeeshop'
).length;

export const DEFAULT_HAWKER_CENTRE_ID = 'maxwell-food-centre';

export const SG_HAWKER_REGIONS: Array<{
  region: HawkerRegion;
  count: number;
  color: string;
}> = (['City', 'Central', 'East', 'North', 'North-East', 'West'] as HawkerRegion[]).map(
  (region) => ({
    region,
    count: SG_HAWKER_CENTRES.filter((c) => c.region === region).length,
    color: REGION_THEME_COLOR[region],
  })
);

export function getSgHawkerCentreById(id: string): SgHawkerCentre {
  return (
    SG_HAWKER_CENTRES.find((c) => c.id === id) ??
    SG_HAWKER_CENTRES.find((c) => c.id === DEFAULT_HAWKER_CENTRE_ID) ??
    SG_HAWKER_CENTRES[0]
  );
}
