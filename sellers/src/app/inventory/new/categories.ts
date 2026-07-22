import { CategoryDefinition } from './types';

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'apparel',
    name: 'Clothes',
    icon: 'ph-t-shirt',
    description: 'Clothing, footwear, accessories. Supports variant sizes/colors.',
    colorClass: 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400',
    specifics: [
      { name: 'material', label: 'Material / Fabric', type: 'text', placeholder: 'e.g. 100% Cotton, Linen' },
      { name: 'gender', label: 'Target Demographic', type: 'select', options: ['Unisex', 'Mens', 'Womens', 'Kids'] }
    ]
  },
  {
    id: 'phones',
    name: 'Phones',
    icon: 'ph-device-mobile',
    description: 'Smartphones, feature phones, accessories.',
    colorClass: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400',
    specifics: [
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'e.g. Samsung, Apple, Xiaomi, TECNO' },
      { name: 'ram', label: 'RAM Size', type: 'select', options: ['N/A', '2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB'] },
      { name: 'storage', label: 'Storage Capacity', type: 'select', options: ['N/A', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB'] },
      { name: 'battery', label: 'Battery Capacity', type: 'text', placeholder: 'e.g. 5000 mAh' }
    ]
  },
  {
    id: 'tvs',
    name: 'TVs',
    icon: 'ph-television',
    description: 'Smart TVs, LED screens, display monitors.',
    colorClass: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    specifics: [
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'e.g. Samsung, LG, Sony, Hisense, TCL' },
      { name: 'screenSize', label: 'Screen Size', type: 'select', options: ['32 inches', '40 inches', '43 inches', '50 inches', '55 inches', '65 inches', '75 inches'] },
      { name: 'smartTV', label: 'Smart TV Capability', type: 'select', options: ['Yes (Android TV)', 'Yes (WebOS/Tizen)', 'No (Digital TV)'] }
    ]
  },
  {
    id: 'sound_systems',
    name: 'Sound Systems',
    icon: 'ph-speaker-hifi',
    description: 'Subwoofers, speakers, home theaters.',
    colorClass: 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400',
    specifics: [
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'e.g. Sony, JBL, Sayona, Ampex' },
      { name: 'channels', label: 'Configuration', type: 'select', options: ['2.1 Channel', '3.1 Channel', '5.1 Channel', 'Soundbar'] },
      { name: 'power', label: 'Total Output Power (PMPO)', type: 'text', placeholder: 'e.g. 150W, 10000W' }
    ]
  },
  {
    id: 'laptops',
    name: 'Laptops',
    icon: 'ph-laptop',
    description: 'Notebooks, gaming laptops, desktop PCs.',
    colorClass: 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    specifics: [
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'e.g. HP, Dell, Lenovo, Apple, Asus' },
      { name: 'processor', label: 'Processor type', type: 'text', placeholder: 'e.g. Intel Core i5, Apple M2' },
      { name: 'ram', label: 'RAM Size', type: 'select', options: ['4 GB', '8 GB', '16 GB', '32 GB'] },
      { name: 'storage', label: 'Storage size', type: 'text', placeholder: 'e.g. 512 GB SSD' }
    ]
  },
  {
    id: 'home',
    name: 'Household Items',
    icon: 'ph-armchair',
    description: 'Furniture, kitchenware, home decor.',
    colorClass: 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400',
    specifics: [
      { name: 'dimensions', label: 'Dimensions (L x W x H)', type: 'text', placeholder: 'e.g. 6ft x 5ft x 3ft' },
      { name: 'material', label: 'Material / Wood Type', type: 'text', placeholder: 'e.g. Mahogany Wood, Fabric Velvet' }
    ]
  },
  {
    id: 'vehicles',
    name: 'Vehicles',
    icon: 'ph-car',
    description: 'Cars, motorcycles, and other vehicles.',
    colorClass: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400',
    specifics: [
      { name: 'make', label: 'Make / Brand', type: 'text', placeholder: 'e.g. Toyota, Subaru, Honda' },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'e.g. Fielder, Demio, KC-150' },
      { name: 'year', label: 'Year of Manufacture', type: 'text', placeholder: 'e.g. 2015' },
      { name: 'mileage', label: 'Mileage (Km)', type: 'text', placeholder: 'e.g. 85,000 Km' }
    ]
  },
  {
    id: 'other_electronics',
    name: 'Other Electronics',
    icon: 'ph-plug',
    description: 'Microwaves, subwoofers, smart bulbs, or chargers.',
    colorClass: 'bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400',
    specifics: [
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'e.g. Sony, Ramtons, Philips' },
      { name: 'deviceType', label: 'Device Type', type: 'text', placeholder: 'e.g. Microwave, Powerbank' },
      { name: 'power', label: 'Power Consumption (Watts)', type: 'text', placeholder: 'e.g. 1000W' }
    ]
  },
  {
    id: 'foodstuffs',
    name: 'Foodstuffs & Groceries',
    icon: 'ph-cookie',
    description: 'Packaged foods, grains, oils, fresh Kenyan farm produce.',
    colorClass: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    specifics: [
      { name: 'weight', label: 'Net Weight / Pack Size', type: 'text', placeholder: 'e.g. 2 Kg, 500g, 1 Litre' },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
      { name: 'storageType', label: 'Storage Instructions', type: 'select', options: ['Ambient / Cool Dry Place', 'Refrigerated', 'Frozen'] }
    ]
  },
  {
    id: 'automotive',
    name: 'Automotive & Parts',
    icon: 'ph-wrench',
    description: 'Car spare parts, oil, tyres, and vehicle accessories.',
    colorClass: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400',
    specifics: [
      { name: 'partNumber', label: 'Part Number (OEM)', type: 'text', placeholder: 'e.g. OEM-10941' },
      { name: 'compatibility', label: 'Compatible Models', type: 'text', placeholder: 'e.g. Toyota Fielder/Probox 2012-2018' },
      { name: 'condition', label: 'Item Condition', type: 'select', options: ['Brand New', 'Refurbished', 'Used (Ex-Japan)', 'Used (Local)'] }
    ]
  },
  {
    id: 'beauty',
    name: 'Beauty & Cosmetics',
    icon: 'ph-sparkles',
    description: 'Lotions, makeup items, perfumes, hair treatment gels.',
    colorClass: 'bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-400',
    specifics: [
      { name: 'skinType', label: 'Skin Type Applicability', type: 'select', options: ['All Skin Types', 'Dry Skin', 'Oily / Acne Prone', 'Sensitive Skin'] },
      { name: 'expiryDate', label: 'Best Before Date', type: 'date' }
    ]
  },
  {
    id: 'agriculture',
    name: 'Agriculture & Farming',
    icon: 'ph-plant',
    description: 'Certified seeds, crop fertilizer, animal feeds, jembes.',
    colorClass: 'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400',
    specifics: [
      { name: 'brand', label: 'Producer / Distributor', type: 'text', placeholder: 'e.g. Kenya Seed, KALRO' },
      { name: 'dosage', label: 'Application rate / Instructions', type: 'text', placeholder: 'e.g. 50g per 20L knapsack' }
    ]
  },
  {
    id: 'construction',
    name: 'Construction & Hardware',
    icon: 'ph-hammer',
    description: 'Cement, iron sheets, paint, nails, plumbing accessories.',
    colorClass: 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400',
    specifics: [
      { name: 'grade', label: 'Standard Rating / Grade', type: 'text', placeholder: 'e.g. 32.5R, Grade 36' },
      { name: 'weight', label: 'Weight per unit', type: 'text', placeholder: 'e.g. 50 Kg bag, 5L tin' }
    ]
  },
  {
    id: 'digital',
    name: 'Digital Goods & Ebooks',
    icon: 'ph-file-code',
    description: 'Software keys, downloadable guides, vouchers, airtime PINs.',
    colorClass: 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400',
    specifics: [
      { name: 'delivery', label: 'Delivery Strategy', type: 'select', options: ['Automatic Link Delivery', 'Email Dispatch', 'Manual Send'] },
      { name: 'format', label: 'File Type / Details', type: 'text', placeholder: 'e.g. PDF ebook, ZIP archive' }
    ]
  },
  {
    id: 'other',
    name: 'Other Category / Special Items',
    icon: 'ph-dots-three-circle-vertical',
    description: 'General goods, books, toys, or custom items.',
    colorClass: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300',
    specifics: []
  }
];
