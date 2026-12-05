import type { HawkerRegion, SgHawkerCentre } from '../types/hawker.ts';

type RawCentreTuple = [
  name: string,
  region: HawkerRegion,
  lat: number,
  lng: number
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
];

const CENTRE_REAL_DETAILS: Record<
  string,
  { address: string; stallCount: number; notableDishes: string[] }
> = {
  'maxwell-food-centre': {
    address: '1 Kadayanallur Street, Singapore 069184',
    stallCount: 103,
    notableDishes: [
      'Tian Tian Hainanese Chicken Rice',
      'Zhen Zhen Porridge',
      'Maxwell Fuzhou Oyster Cake',
      'Jin Hua Fish Head Bee Hoon',
    ],
  },
  'tiong-bahru-market': {
    address: '30 Seng Poh Road, Singapore 168898',
    stallCount: 83,
    notableDishes: ['Jian Bo Shui Kueh', 'Lor Mee 178', 'Zhong Yu Yuan Wei Wanton Mee'],
  },
  'amoy-street-food-centre': {
    address: '7 Maxwell Road, Singapore 069111',
    stallCount: 134,
    notableDishes: ['A Noodle Story', 'Hong Kee Beef Noodle', 'Hoo Kee Bak Chang'],
  },
  'chinatown-complex-market-hawker-centre': {
    address: '335 Smith Street, Singapore 050335',
    stallCount: 226,
    notableDishes: ['Hawker Chan Soya Sauce Chicken', 'Xiu Ji Ikan Bilis Yong Tau Foo', 'Lian He Ben Ji Claypot Rice'],
  },
  'lau-pa-sat': {
    address: '18 Raffles Quay, Singapore 048582',
    stallCount: 80,
    notableDishes: ['Boon Tat Street Satay', 'Thunder Tea Rice', 'Seng Kee Local Delights'],
  },
  'hong-lim-market-hawker-centre': {
    address: '531A Upper Cross Street, Singapore 051531',
    stallCount: 102,
    notableDishes: ['Outram Park Fried Kway Teow', 'Heng Kee Curry Chicken Noodle', 'Tai Wah Pork Noodle'],
  },
  'newton-food-centre': {
    address: '500 Clemenceau Avenue North, Singapore 229495',
    stallCount: 83,
    notableDishes: ['Heng Carrot Cake', 'Alliance Seafood Chilli Crab', 'TKR Satay'],
  },
  'blk-51-old-airport-road': {
    address: '51 Old Airport Road, Singapore 390051',
    stallCount: 168,
    notableDishes: ['Nam Sing Hokkien Fried Mee', 'Lao Fu Zi Fried Kway Teow', 'Whitley Road Big Prawn Noodle'],
  },
  'east-coast-lagoon-food-village': {
    address: '1220 East Coast Parkway, Singapore 468960',
    stallCount: 62,
    notableDishes: ['Haron Satay', 'Song Kee BBQ Chicken Wings', 'Lagoon Leng Kee Beef Kway Teow'],
  },
  'chomp-chomp-food-centre': {
    address: '20 Kensington Park Road, Singapore 557269',
    stallCount: 36,
    notableDishes: ['Hai Wei Yuan BBQ Stingray', 'Ah Hock Fried Hokkien Noodles', 'Chomp Chomp Satay'],
  },
};

function slugifyCentreId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SG_HAWKER_CENTRES: SgHawkerCentre[] = RAW_SG_CENTRES.map(
  ([name, region, lat, lng], idx) => {
    const id = slugifyCentreId(name);
    const meta = CENTRE_REAL_DETAILS[id];
    return {
      id,
      name,
      region,
      lat,
      lng,
      address: meta?.address ?? `${region} District, Singapore`,
      notableDishes: meta?.notableDishes,
      stallCount: meta?.stallCount ?? 28 + ((idx * 7) % 52),
      themeColor: REGION_THEME_COLOR[region],
    };
  }
);

export const DEFAULT_HAWKER_CENTRE_ID = 'maxwell-food-centre';

export const SG_HAWKER_REGIONS: Array<{
  region: HawkerRegion;
  count: number;
  color: string;
}> = [
  { region: 'City', count: 18, color: REGION_THEME_COLOR.City },
  { region: 'Central', count: 40, color: REGION_THEME_COLOR.Central },
  { region: 'East', count: 26, color: REGION_THEME_COLOR.East },
  { region: 'North', count: 6, color: REGION_THEME_COLOR.North },
  { region: 'North-East', count: 19, color: REGION_THEME_COLOR['North-East'] },
  { region: 'West', count: 17, color: REGION_THEME_COLOR.West },
];

export function getSgHawkerCentreById(id: string): SgHawkerCentre {
  return (
    SG_HAWKER_CENTRES.find((c) => c.id === id) ??
    SG_HAWKER_CENTRES.find((c) => c.id === DEFAULT_HAWKER_CENTRE_ID) ??
    SG_HAWKER_CENTRES[0]
  );
}
