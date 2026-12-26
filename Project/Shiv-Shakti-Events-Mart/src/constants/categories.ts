// ==========================================
// FLAT SECTIONS DATA STRUCTURE
// Complete catalog taxonomy (no parent headings)
// ==========================================

export interface SubCategoryItem {
  id: string;
  title: string;
  description: string;
  image: string;
  popularItems: string[];
}

export interface CategoryData {
  id: string;
  title: string;
  shortTitle: string;
  tagline: string;
  icon: string;
  badge?: string;
  promo: {
    title: string;
    subtitle: string;
    badge: string;
    discount?: string;
    image: string;
    ctaText: string;
    targetSubcategory?: string;
  };
  subsections: SubCategoryItem[];
}

export interface FlatSubsectionItem {
  id: string;
  categoryId: string;
  subcategoryId: string;
  subSubcategoryId?: string;
  title: string;
  description: string;
  icon: string;
  productCount: number;
}

const makeSection = (
  id: string,
  title: string,
  description: string,
  icon: string,
  image: string
): CategoryData => ({
  id,
  title,
  shortTitle: title,
  tagline: description,
  icon,
  promo: {
    title,
    subtitle: description,
    badge: 'Collection',
    image,
    ctaText: `Explore ${title}`,
    targetSubcategory: id,
  },
  subsections: [],
});

export const CATEGORIES: CategoryData[] = [
  // 17 active sections (curated storefront order)
  makeSection('ceilings', 'Ceilings & Cloth Canopies', 'Traditional Scalloped Velvet Ruffles, Concentric Silk Rings & Mandap Roof Ceiling Work', '🎪', 'https://res.cloudinary.com/owbjdijm/image/upload/v1790117235/shiv-shakti-categories/traditional_ceiling_decor_qemqjp.jpg'),
  makeSection('table-covers', 'Wedding Table Covers', 'Luxury Round Banquet Table Covers, Velvet Overlays & Royal Wedding Table Linens', '🧵', 'https://res.cloudinary.com/owbjdijm/image/upload/v1791836830/shiv-shakti-categories/wedding_table_covers_banner.jpg'),
  makeSection('chairs', 'Chairs', 'Bespoke Bentwood Designer Chairs, Metal Banquet & Chiavari Seating', '🪑', '/chairs/ornate_black_red_chair.jpg'),
  makeSection('plastic-chairs', 'Plastic Chairs', 'Heavy-Duty Molded Plastic Armchairs & Stackable Ceremonial Seating', '💺', 'https://res.cloudinary.com/owbjdijm/image/upload/v1791578629/shiv-shakti-products/sse-pc-s01_supreme_plastic_chair_with_arms.jpg'),
  makeSection('tables', 'Tables', 'Round Banquet Tables, Italian Marble Coffee Tables & Dining Sets', '🪵', 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=600&q=80'),
  makeSection('sofas', 'Sofas', 'Emerald Tufted Velvet Sofas, Chesterfield Lounges & Sectionals', '🛋️', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80'),
  makeSection('bar-tables', 'Bar Tables', 'High-Top Cocktail Bar Tables, LED Illuminated & Gold Chrome Stools', '🍸', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=600&q=80'),
  makeSection('outdoor-furniture', 'Outdoor Furniture', 'Heavy-Duty Outdoor Event Chairs, Rattan Swings, Rope Daybeds & Poolside Recliners', '⛱️', '/catalogue/cat_p24_1_rattan-swing_of-01.jpg'),
  makeSection('catering-equipment', 'Catering Equipment', 'Commercial Bhatti Burners, Tandoor Ovens, Deep Fryers & Storage Crates', '🍳', 'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?auto=format&fit=crop&w=600&q=80'),
  makeSection('serving-items', 'Serving Items', 'Roll-Top Chafing Dishes, Silver Platters, Beverage Dispensers & Tongs', '🍲', 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=600&q=80'),
  makeSection('artificial-flowers', 'Artificial Flowers', 'High-Density Rose Walls, Hanging Wisteria, Hydrangea Mats & Garlands', '🌸', 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=600&q=80'),
  makeSection('coolers', 'Coolers', 'High-Capacity Industrial Mist Coolers & Commercial Ducting AC Units', '❄️', 'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=600&q=80'),
  makeSection('fans', 'Fans', '3-Speed Pedestal Misting Fans, Giant Industrial Floor Fans & Wall Mounts', '💨', 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=600&q=80'),
  makeSection('carpets', 'Carpets', 'Royal Red VIP Runners, Royal Blue Hall Carpeting & Plush White Aisle Runners', '🟥', 'https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=600&q=80'),
  makeSection('mats', 'Mats', 'MCCL Luxury Event Floor Mats, Anti-Skid Rubber Backed Mats & Ceremonial Runners', '🧶', '/Mats/MCCL_9641_BLACK_GOLD.jpg'),
  makeSection('electrical-items', 'Electrical Items', 'Main Distribution Panels (DBs), Heavy Rubber Cables, DB Boxes & Extension Hubs', '⚡', 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'),
  makeSection('heaters', 'Heaters', 'Commercial Outdoor Patio Heaters, Electric Quartz Infrared & Pyramid Flame Gas Heaters', '🔥', '/catalogue/cat_p2_4_patio-heater_pyramid-heater.jpg'),

  // 21 additional sections kept for future Admin uploads (hidden on storefront until populated)
  makeSection('mandaps', 'Mandaps', 'Traditional Marigold, Crystal Dome & Royal Carved Wooden Mandaps', '🛕', 'https://images.unsplash.com/photo-1595183818343-dac68e26830c?auto=format&fit=crop&w=600&q=80'),
  makeSection('tents', 'Tents', 'Waterproof German Hangar Tents, Pagoda Tents & Maharaja Shamianas', '⛺', 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=600&q=80'),
  makeSection('canopies', 'Canopies', 'Suspended Floral Canopies, Draped Pergolas & Entry Pathway Arches', '🎭', 'https://images.unsplash.com/photo-1519225495810-7512c696505a?auto=format&fit=crop&w=600&q=80'),
  makeSection('backdrops', 'Backdrops', 'Mirror Sheesh Mahal, Gold Foil Jali & 3D Floral Photo Walls', '🖼️', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=600&q=80'),
  makeSection('jaimala', 'Jaimala', 'Rotating Revolving Jaimala Stages, Hydraulic Lotus & Rose Varmalas', '💐', 'https://images.unsplash.com/photo-1607190074257-dd4b7af0309f?auto=format&fit=crop&w=600&q=80'),
  makeSection('stage-items', 'Stage Items', 'Stage Carpeting, Maharaja Throne Sofas, Brass Urlis & Royal Steps', '👑', 'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=600&q=80'),
  makeSection('designer-chairs', 'Designer Chairs', 'Bespoke Ornate Bentwood Armchairs, Pearl Black & Red Lounge Seating', '🪑', '/chairs/ornate_black_red_chair.jpg'),
  makeSection('counters', 'Counters', 'Reception Desks, Registration Desks & Curved Modular Counters', '🛎️', 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80'),
  makeSection('crockery', 'Crockery', 'Bone China Plates, Royal Brass Thali Sets, Crystal Glassware & Cutlery', '🍽️', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80'),
  makeSection('gas-pipes', 'Gas Pipes', 'High-Pressure Reinforced LPG Gas Pipes, Industrial Regulators & Manifolds', '🔧', 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80'),
  makeSection('buffet-counters', 'Buffet Counters', 'Granite-Top Live Food Stations, Chaat Counters & LED Buffet Display Sets', '🍱', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80'),
  makeSection('props', 'Props', 'Vintage Birdcages, Antique Brass Urlis, Mirror Frames & Haldi Rickshaws', '🏺', 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80'),
  makeSection('panels', 'Panels', 'Laser-Cut MDF Jali Panels, Gold Leaf Backdrop Panels & Acrylic Screens', '🪞', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80'),
  makeSection('fabrics', 'Fabrics', 'Heavy Velvet Drapes, Shimmer Georgette, Organza Rolls & Silk Curtains', '🧣', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=600&q=80'),
  makeSection('centerpieces', 'Centerpieces', 'Crystal Candelabras, Golden Floral Stands & LED Table Vases', '🕯️', 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=600&q=80'),
  makeSection('lighting', 'Lighting', 'Warm Edison Fairy Bulbs, LED Sharpie Moving Heads & RGB Focus Halogens', '💡', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80'),
  makeSection('miscellaneous-equipment', 'Miscellaneous Equipment', 'Barricades, Stanchions with Velvet Ropes, Sound Rigging & Ladder Scaffolding', '🛠️', 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=600&q=80'),
  makeSection('custom-tents', 'Custom Tents', 'Tailored Heavy-Span Aluminum Tents, Transparent Glass Pavilions & Custom Shapes', '⛺', 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=600&q=80'),
  makeSection('custom-counters', 'Custom Counters', 'Bespoke Logo Backlit Reception Counters, Bar Islands & Interactive Registration Kiosks', '🛎️', 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80'),
  makeSection('custom-furniture', 'Custom Furniture', 'Hand-Carved Heritage Teak Thrones, Custom Banquet Benches & Unique Booths', '🪑', 'https://images.unsplash.com/photo-1581428982868-e410dd047a90?auto=format&fit=crop&w=600&q=80'),
  makeSection('custom-decor', 'Custom Decor', 'Bespoke 3D Sculptures, Mythological Statues, Giant Flower Arcs & Kinetic Displays', '✨', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80'),
];

export const LEGACY_PARENT_IDS = new Set([
  'wedding',
  'furniture',
  'catering',
  'decor',
  'event-essentials',
  'custom-manufacturing',
]);

export const SUBSECTION_ICONS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.icon])
);

const DEFAULT_ACTIVE_SECTION_IDS = new Set([
  'ceilings',
  'table-covers',
  'chairs',
  'plastic-chairs',
  'tables',
  'sofas',
  'bar-tables',
  'outdoor-furniture',
  'catering-equipment',
  'serving-items',
  'artificial-flowers',
  'coolers',
  'fans',
  'carpets',
  'mats',
  'electrical-items',
  'heaters',
]);

export const matchesFlatSubsection = (
  item: { categoryId?: string | null; subcategoryId?: string | null; subSubcategoryId?: string | null },
  sectionId: string
): boolean => {
  if (!sectionId || sectionId === 'all') return true;
  const isPlastic =
    item.categoryId === 'plastic-chairs' ||
    item.subcategoryId === 'plastic-chairs' ||
    item.subSubcategoryId === 'plastic-chairs';

  if (sectionId === 'plastic-chairs') {
    return isPlastic;
  }
  if (sectionId === 'chairs') {
    return (
      !isPlastic &&
      (item.categoryId === 'chairs' ||
        item.categoryId === 'designer-chairs' ||
        item.subcategoryId === 'chairs' ||
        item.subcategoryId === 'designer-chairs')
    );
  }
  return item.categoryId === sectionId || item.subcategoryId === sectionId;
};

export const buildActiveFlatSubsections = (
  categories: CategoryData[],
  products: Array<{ categoryId?: string | null; subcategoryId?: string | null; subSubcategoryId?: string | null }> = []
): FlatSubsectionItem[] => {
  const hasProducts = Array.isArray(products) && products.length > 0;
  const seen = new Set<string>();
  const flat: FlatSubsectionItem[] = [];

  for (const cat of categories) {
    if (LEGACY_PARENT_IDS.has(cat.id)) {
      // Defensive fallback if talking to an unmigrated API response with parent nodes
      for (const sub of cat.subsections || []) {
        if (seen.has(sub.id)) continue;
        seen.add(sub.id);
        const count = hasProducts
          ? products.filter((p) => matchesFlatSubsection(p, sub.id)).length
          : DEFAULT_ACTIVE_SECTION_IDS.has(sub.id)
            ? 1
            : 0;
        if (count > 0) {
          flat.push({
            id: sub.id,
            categoryId: sub.id,
            subcategoryId: sub.id,
            title: sub.title,
            description: sub.description,
            icon: SUBSECTION_ICONS[sub.id] || cat.icon || '📦',
            productCount: hasProducts ? count : 0,
          });
        }
      }
      continue;
    }

    if (seen.has(cat.id)) continue;
    seen.add(cat.id);

    const count = hasProducts
      ? products.filter((p) => matchesFlatSubsection(p, cat.id)).length
      : DEFAULT_ACTIVE_SECTION_IDS.has(cat.id)
        ? 1
        : 0;

    if (count > 0) {
      flat.push({
        id: cat.id,
        categoryId: cat.id,
        subcategoryId: cat.id,
        title: cat.shortTitle || cat.title,
        description: cat.tagline || '',
        icon: cat.icon || SUBSECTION_ICONS[cat.id] || '📦',
        productCount: hasProducts ? count : 0,
      });
    }
  }

  return flat;
};

export const getCategoryById = (id: string): CategoryData | undefined => {
  if (!id) return undefined;
  const lower = id.toLowerCase();
  return CATEGORIES.find((cat) => cat.id.toLowerCase() === lower);
};

export const getAllSubcategories = (): SubCategoryItem[] => {
  return CATEGORIES.map((cat) => ({
    id: cat.id,
    title: cat.shortTitle || cat.title,
    description: cat.tagline,
    image: cat.promo.image,
    popularItems: [],
  }));
};

export const getSubcategoryById = (categoryId: string, subcategoryId?: string): SubCategoryItem | undefined => {
  const cat = getCategoryById(subcategoryId || categoryId);
  if (!cat) return undefined;
  return {
    id: cat.id,
    title: cat.shortTitle || cat.title,
    description: cat.tagline,
    image: cat.promo.image,
    popularItems: [],
  };
};
