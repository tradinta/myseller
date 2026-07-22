import { BaseTool, ToolDefinition } from './base.tool';
import { prisma } from '../../../auth';

/**
 * Master category + subcategory + specifics reference.
 * Mirrors the frontend CATEGORIES and SUBCATEGORIES constants exactly.
 */
const PLATFORM_CATEGORIES = [
  { id: 'phones', name: 'Phones', core: true, subcategories: ['Smartphones', 'Feature Phones (Kabambe)', 'Tablets & iPads', 'Phone Chargers & Cables', 'Cases, Covers & Protectors', 'Other Phone Accessories'], specifics: ['brand', 'ram', 'storage', 'battery'] },
  { id: 'tvs', name: 'TVs', core: true, subcategories: ['Smart TVs', 'Digital LED TVs', 'Curved Screens', 'TV Wall Mounts & Brackets', 'Decoders & Android TV Boxes'], specifics: ['brand', 'screenSize', 'smartTV'] },
  { id: 'sound_systems', name: 'Sound Systems', core: true, subcategories: ['Subwoofers & Home Theaters', 'Bluetooth Speakers', 'PA & DJ Sound Systems', 'Headphones & Earbuds', 'Soundbars & Audio Receivers'], specifics: ['brand', 'channels', 'power'] },
  { id: 'laptops', name: 'Laptops', core: true, subcategories: ['Office & Student Laptops', 'Gaming Laptops', 'Desktop PCs & Monitors', 'Keyboards, Mice & USB Hubs', 'Laptop Bags & Sleeves'], specifics: ['brand', 'processor', 'ram', 'storage'] },
  { id: 'vehicles', name: 'Vehicles', core: true, subcategories: ['Cars & SUVs', 'Motorcycles & Bodabodas', 'Bicycles', 'Trucks & Commercial Vehicles', 'TukTuks & Three-Wheelers'], specifics: ['make', 'model', 'year', 'mileage'] },
  { id: 'other_electronics', name: 'Other Electronics', core: true, subcategories: ['Microwaves & Ovens', 'Smart Watches & Fitbands', 'Powerbanks & Battery packs', 'CCTV Security Cameras', 'Smart Bulbs & Home Automation', 'Electric Kettles & Blenders'], specifics: ['brand', 'deviceType', 'power'] },
  { id: 'apparel', name: 'Clothes', core: false, subcategories: ['Mens Clothing (Shirts, Jeans, Suits)', 'Womens Clothing (Dresses, Tops, Skirts)', 'Mens Shoes (Sneakers, Official, Boots)', 'Womens Shoes (Heels, Flats, Sneakers)', 'Kids Clothing & Shoes', 'Bags, Belts & Fashion Accessories'], specifics: ['material', 'gender'] },
  { id: 'home', name: 'Household Items', core: false, subcategories: ['Living Room Furniture (Sofas, Tables)', 'Bedroom Furniture (Beds, Wardrobes)', 'Cookware, Cutlery & Plates', 'Bedsheets, Duvets & Pillows', 'Curtains & Carpets', 'Lighting & Home Wall Decor'], specifics: ['dimensions', 'material'] },
  { id: 'foodstuffs', name: 'Foodstuffs & Groceries', core: false, subcategories: ['Rice, Maize Meal & Grains', 'Cooking Oils & Baking Fats', 'Fresh Produce (Onions, Potatoes)', 'Kenyan Tea, Coffee & Cocoa'], specifics: ['weight', 'expiryDate', 'storageType'] },
  { id: 'automotive', name: 'Automotive & Parts', core: false, subcategories: ['Engine Spare Parts', 'Car Tyres, Rims & Valves', 'Car Audio & Radio Systems', 'Lubricants & Engine Oils', 'Motorcycle Spare Parts', 'Car Cleaning & Care Products'], specifics: ['partNumber', 'compatibility', 'condition'] },
  { id: 'beauty', name: 'Beauty & Cosmetics', core: false, subcategories: ['Skin Care Lotions & Oils', 'Hair Wigs & Hair Care Oils', 'Fragrances & Perfumes', 'Makeup & Cosmetics Kit'], specifics: ['skinType', 'expiryDate'] },
  { id: 'agriculture', name: 'Agriculture & Farming', core: false, subcategories: ['Certified Farming Seeds', 'Crop Fertilizers & Pesticides', 'Jembes, Pangas & Hand Tools', 'Animal Feeds & Supplements'], specifics: ['brand', 'dosage'] },
  { id: 'construction', name: 'Construction & Hardware', core: false, subcategories: ['Cement, Sand & Gravel', 'Iron Sheets & Steel Nails', 'Paints & Primers', 'Plumbing & Bathroom Fitting', 'Electrical Wires & Switches'], specifics: ['grade', 'weight'] },
  { id: 'digital', name: 'Digital Goods & Ebooks', core: false, subcategories: ['Ebooks & PDF Guides', 'Software License Keys', 'Airtime & Gift Vouchers', 'Online Video Course Materials'], specifics: ['delivery', 'format'] },
  { id: 'other', name: 'Other Category / Special Items', core: false, subcategories: ['Stationery & Novels', 'Toys & Baby Products', 'Gym Weights & Sports Items', 'Custom Miscellaneous Products'], specifics: [] }
];

// ─── List Products ───
export class ListProductsTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'list_products',
    description: 'Retrieve the list of catalog items / products for the organization.',
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Filter by category ID (e.g. "phones", "apparel")' },
        search: { type: 'string', description: 'Search term for name or SKU' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { category, search } = args;
    const where: any = { organizationId: orgId, isArchived: false };

    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } }
      ];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { variants: true }
    });

    if (products.length === 0) return [];
    const productIds = products.map(p => p.id);

    const [viewCounts, orderItems] = await Promise.all([
      prisma.productView.groupBy({
        by: ['productId'],
        _count: { id: true },
        where: { productId: { in: productIds } }
      }),
      prisma.orderItem.findMany({
        where: {
          productId: { in: productIds },
          order: { paymentStatus: 'paid' }
        },
        select: {
          productId: true,
          quantity: true,
          price: true
        }
      })
    ]);

    const viewMap = new Map(viewCounts.map(v => [v.productId, v._count.id]));
    const salesMap = new Map<string, { sales: number; revenue: number }>();

    for (const item of orderItems) {
      const current = salesMap.get(item.productId) || { sales: 0, revenue: 0 };
      current.sales += item.quantity;
      current.revenue += item.quantity * Number(item.price);
      salesMap.set(item.productId, current);
    }

    return products.map(p => {
      const views = viewMap.get(p.id) || 0;
      const { sales = 0, revenue = 0 } = salesMap.get(p.id) || {};
      return {
        id: p.id,
        title: p.title,
        sku: p.sku,
        category: p.category,
        price: Number(p.price),
        priceKes: Number(p.price),
        quantity: p.quantity,
        stock: p.quantity,
        status: p.status,
        stats: {
          views,
          sales,
          revenueKes: revenue
        },
        variants: p.variants
      };
    });
  }
}

// ─── Create Product ───
export class CreateProductTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'create_product',
    description: 'Create a new catalog product item for the storefront. Use list_categories first to pick the right category and subcategory.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Product name / title' },
        sku: { type: 'string', description: 'Custom SKU code. System auto-generates one if not provided.' },
        price: { type: 'number', description: 'Selling price in Kes' },
        comparePrice: { type: 'number', description: 'Original / compare-at price (for showing discount)' },
        cost: { type: 'number', description: 'Cost price (for profit calculation)' },
        quantity: { type: 'number', description: 'Stock quantity' },
        description: { type: 'string', description: 'Detailed product description' },
        category: { type: 'string', description: 'Category ID from list_categories (e.g. "phones", "apparel")' },
        subcategory: { type: 'string', description: 'Subcategory name from list_categories (e.g. "Smartphones", "Mens Clothing")' },
        brand: { type: 'string', description: 'Product brand name' },
        barcode: { type: 'string', description: 'Barcode / UPC number' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Searchable tags' },
        images: { type: 'array', items: { type: 'string' }, description: 'Image URLs' },
        categorySpecifics: { type: 'object', description: 'Category-specific fields (e.g. { "ram": "8 GB", "storage": "128 GB" })' },
        variants: {
          type: 'array',
          description: 'Product variations (e.g. sizes/colors). Each: { name, sku, priceOffset, stock }',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Variant label (e.g. "Black / 64GB")' },
              sku: { type: 'string', description: 'Variant SKU' },
              priceOffset: { type: 'number', description: 'Price offset from base (can be 0)' },
              stock: { type: 'number', description: 'Stock for this variant' }
            },
            required: ['name', 'sku']
          }
        }
      },
      required: ['title', 'price', 'quantity']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const {
      title, sku, price, comparePrice, cost, quantity, description,
      category, subcategory, brand, barcode, tags, images, image, imageUrl, media,
      categorySpecifics, variants
    } = args;

    const resolvedMedia = images || (image ? [image] : (imageUrl ? [imageUrl] : (media || [])));

    // Auto-generate SKU if not provided
    const finalSku = sku || `${(category || 'OTH').substring(0, 3).toUpperCase()}-ITEM-${Math.floor(1000 + Math.random() * 9000)}`;

    // Check for duplicate SKU
    const existing = await prisma.product.findFirst({
      where: { sku: finalSku, organizationId: orgId }
    });
    if (existing) {
      throw new Error(`Product SKU "${finalSku}" already exists in your inventory.`);
    }

    // Build the category value — store as "categoryId" and put subcategory in categorySpecifics
    const specificsData: any = categorySpecifics || {};
    if (subcategory) {
      specificsData._subcategory = subcategory;
    }

    const product = await prisma.product.create({
      data: {
        organizationId: orgId,
        title,
        sku: finalSku,
        price: Number(price),
        comparePrice: comparePrice ? Number(comparePrice) : null,
        cost: cost ? Number(cost) : null,
        quantity: quantity !== undefined && !isNaN(Number(quantity)) ? Number(quantity) : 1,
        description: description || '',
        category: category || 'other',
        brand: brand || null,
        barcode: barcode || null,
        tags: tags || [],
        media: Array.isArray(resolvedMedia) ? resolvedMedia : [],
        categorySpecifics: specificsData,
        hasVariants: variants && variants.length > 0
      }
    });

    // Create variants if provided
    if (variants && variants.length > 0) {
      for (const v of variants) {
        await prisma.productVariant.create({
          data: {
            productId: product.id,
            name: v.name,
            sku: v.sku || `${finalSku}-${v.name.replace(/\s+/g, '-').toUpperCase().substring(0, 12)}`,
            priceOffset: v.priceOffset ? Number(v.priceOffset) : 0,
            stock: v.stock ? Number(v.stock) : 0
          }
        });
      }
    }

    await this.logSophiaActivity({ userId, title: `Listed new catalog item: "${title}" (SKU: ${finalSku})`, icon: 'ph-plus-circle' });

    // Return product with variants
    return prisma.product.findUnique({
      where: { id: product.id },
      include: { variants: true }
    });
  }
}

// ─── Edit Product ───
export class EditProductTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'edit_product',
    description: 'Edit fields of an existing catalog product item. Identify by ID, name, or SKU. Use list_categories to validate category/subcategory before changing.',
    parameters: {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'The UUID of the product (if known)' },
        productName: { type: 'string', description: 'The product name or SKU to search for (if ID is unknown)' },
        title: { type: 'string' },
        price: { type: 'number' },
        comparePrice: { type: 'number' },
        cost: { type: 'number' },
        quantity: { type: 'number' },
        description: { type: 'string' },
        sku: { type: 'string' },
        barcode: { type: 'string' },
        brand: { type: 'string' },
        category: { type: 'string', description: 'Category ID (e.g. "phones")' },
        subcategory: { type: 'string', description: 'Subcategory name (e.g. "Smartphones")' },
        tags: { type: 'array', items: { type: 'string' } },
        images: { type: 'array', items: { type: 'string' }, description: 'Image URLs (e.g. Cloudflare R2 uploaded image link)' },
        categorySpecifics: { type: 'object', description: 'Category-specific fields to merge' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const {
      productId, productName, title, price, comparePrice, cost, quantity,
      description, sku, barcode, brand, category, subcategory, tags, images, image, imageUrl, media, categorySpecifics
    } = args;

    let product: any = null;

    // Try by ID first
    if (productId) {
      product = await prisma.product.findFirst({
        where: { id: productId, organizationId: orgId }
      });
    }

    // Fall back to name/SKU search
    if (!product && productName) {
      product = await prisma.product.findFirst({
        where: {
          organizationId: orgId,
          OR: [
            { title: { contains: productName, mode: 'insensitive' } },
            { sku: { contains: productName, mode: 'insensitive' } }
          ]
        }
      });
    }

    if (!product) {
      throw new Error(`Product "${productId || productName}" not found in your organization. Try listing your products first.`);
    }

    const data: any = {};
    if (title !== undefined) data.title = title;
    if (price !== undefined) data.price = Number(price);
    if (comparePrice !== undefined) data.comparePrice = Number(comparePrice);
    if (cost !== undefined) data.cost = Number(cost);
    if (quantity !== undefined) data.quantity = Number(quantity);
    if (description !== undefined) data.description = description;
    if (sku !== undefined) data.sku = sku;
    if (barcode !== undefined) data.barcode = barcode;
    if (brand !== undefined) data.brand = brand;
    if (category !== undefined) data.category = category;
    if (tags !== undefined) data.tags = tags;

    const newMedia = images || (image ? [image] : (imageUrl ? [imageUrl] : (media || null)));
    if (newMedia && Array.isArray(newMedia)) {
      data.media = newMedia;
    }

    // Merge categorySpecifics (don't overwrite — merge)
    if (categorySpecifics || subcategory) {
      let existingSpecifics: any = {};
      try {
        existingSpecifics = typeof product.categorySpecifics === 'string'
          ? JSON.parse(product.categorySpecifics)
          : (product.categorySpecifics || {});
      } catch { existingSpecifics = {}; }

      if (subcategory) {
        existingSpecifics._subcategory = subcategory;
      }
      if (categorySpecifics) {
        Object.assign(existingSpecifics, categorySpecifics);
      }
      data.categorySpecifics = existingSpecifics;
    }

    const updated = await prisma.product.update({
      where: { id: product.id },
      data,
      include: { variants: true }
    });

    await this.logSophiaActivity({ userId, title: `Updated item: "${updated.title}"`, icon: 'ph-pencil' });
    return updated;
  }
}

// ─── Archive (Soft Delete) Product ───
export class ArchiveProductTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'archive_product',
    description: 'Soft-delete (archive) a product. It will be hidden from the storefront but can be restored later.',
    parameters: {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'The UUID of the product (if known)' },
        productName: { type: 'string', description: 'The product name or SKU (if ID is unknown)' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { productId, productName } = args;

    let product: any = null;
    if (productId) {
      product = await prisma.product.findFirst({
        where: { id: productId, organizationId: orgId, isArchived: false }
      });
    }
    if (!product && productName) {
      product = await prisma.product.findFirst({
        where: {
          organizationId: orgId,
          isArchived: false,
          OR: [
            { title: { contains: productName, mode: 'insensitive' } },
            { sku: { contains: productName, mode: 'insensitive' } }
          ]
        }
      });
    }

    if (!product) {
      throw new Error(`Product "${productId || productName}" not found or already archived.`);
    }

    const archived = await prisma.product.update({
      where: { id: product.id },
      data: { isArchived: true, status: 'Archived' }
    });

    await this.logSophiaActivity({ userId, title: `Archived item: "${archived.title}"`, type: 'warning', icon: 'ph-archive' });
    return archived;
  }
}

// ─── Create Promo Code ───
export class CreatePromoCodeTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'create_promo_code',
    description: 'Create a discount promotion code for influencer campaigns or custom marketing. Support specifying discount rate/amount, influencer payout fee/percentage, and product scope.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Promo code name, e.g. SAVE20 or ALEX10' },
        discountType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'], description: 'Discount type for buyer: PERCENTAGE or FLAT (Kes amount)' },
        discountValue: { type: 'number', description: 'Discount value (e.g. 15 for 15% or 500 for 500 Kes)' },
        payoutType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'], description: 'Influencer payout type per sale: PERCENTAGE or FLAT' },
        payoutValue: { type: 'number', description: 'Influencer payout rate or flat fee (e.g. 10 for 10% commission or 200 for 200 Kes)' },
        scope: { type: 'string', enum: ['ALL', 'SPECIFIC'], description: 'Applicability: ALL (storewide) or SPECIFIC (selected products)' },
        productIds: { type: 'array', items: { type: 'string' }, description: 'List of product IDs or SKUs if scope is SPECIFIC' },
        maxUses: { type: 'number', description: 'Maximum uses allowed (0 for unlimited)' },
        endDate: { type: 'string', description: 'Expiry date in ISO format or YYYY-MM-DD' }
      },
      required: ['code', 'discountType', 'discountValue']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { code, discountType, discountValue, payoutType, payoutValue, scope, productIds, maxUses, endDate } = args;

    const normalizedCode = code.trim().toUpperCase();

    // Check if duplicate promo code exists
    const existing = await prisma.promotion.findFirst({
      where: { code: normalizedCode }
    });
    if (existing) {
      throw new Error(`Promo code "${normalizedCode}" already exists.`);
    }

    let resolvedScopeProductIds: string[] = [];
    if (Array.isArray(productIds) && productIds.length > 0) {
      for (const item of productIds) {
        const prod = await prisma.product.findFirst({
          where: {
            organizationId: orgId,
            OR: [
              { id: item },
              { sku: item },
              { title: { contains: item, mode: 'insensitive' } }
            ]
          }
        });
        resolvedScopeProductIds.push(prod ? prod.id : item);
      }
    }

    let finalDiscountType = discountType || 'PERCENTAGE';
    const numDiscVal = Number(discountValue);
    if (numDiscVal > 100) {
      finalDiscountType = 'FLAT';
    }

    const created = await prisma.promotion.create({
      data: {
        organizationId: orgId,
        code: normalizedCode,
        type: (scope === 'SPECIFIC' || resolvedScopeProductIds.length > 0) ? 'SPECIFIC' : 'STOREWIDE',
        discountType: finalDiscountType,
        discountValue: numDiscVal,
        payoutType: payoutType || 'PERCENTAGE',
        payoutValue: payoutValue !== undefined ? Number(payoutValue) : 0,
        scope: (scope === 'SPECIFIC' || resolvedScopeProductIds.length > 0) ? 'SPECIFIC' : 'ALL',
        scopeProductIds: resolvedScopeProductIds,
        maxUses: maxUses ? Number(maxUses) : 0,
        startDate: new Date(),
        endDate: endDate ? new Date(endDate) : null,
        status: 'ACTIVE'
      }
    });

    await this.logSophiaActivity({ userId, title: `Created promo code: ${normalizedCode}`, icon: 'ph-ticket' });
    return created;
  }
}

// ─── Create Standalone Discount Code (Instant, Unassigned to User) ───
export class CreateStandaloneDiscountCodeTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'create_discount_code',
    description: 'Create an instant merchant discount code not associated with any influencer or user that starts working immediately on the storefront.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Discount code string, e.g. FLASH20, SUMMER10, or KES500' },
        discountValue: { type: 'number', description: 'Discount amount (e.g. 20 for 20% or 500 for 500 Kes flat discount)' },
        discountType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'], description: 'Discount calculation type (PERCENTAGE or FLAT). Inferred as FLAT if discountValue > 100.' },
        scope: { type: 'string', enum: ['ALL', 'SPECIFIC'], description: 'Storewide (ALL) or linked to specific products (SPECIFIC)' },
        productIds: { type: 'array', items: { type: 'string' }, description: 'List of product titles, SKUs, or IDs if scope is SPECIFIC' },
        maxUses: { type: 'number', description: 'Maximum total redemptions allowed (0 or omitted for unlimited)' },
        endDate: { type: 'string', description: 'Optional expiration date (YYYY-MM-DD or ISO string)' }
      },
      required: ['code', 'discountValue']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { code, discountValue, discountType, scope, productIds, maxUses, endDate } = args;

    const normalizedCode = code.trim().toUpperCase();

    // Check if duplicate code exists
    const existing = await prisma.promotion.findFirst({
      where: { code: normalizedCode }
    });
    if (existing) {
      throw new Error(`Discount code "${normalizedCode}" already exists.`);
    }

    let resolvedProductIds: string[] = [];
    if (Array.isArray(productIds) && productIds.length > 0) {
      for (const item of productIds) {
        const prod = await prisma.product.findFirst({
          where: {
            organizationId: orgId,
            OR: [
              { id: item },
              { sku: item },
              { title: { contains: item, mode: 'insensitive' } }
            ]
          }
        });
        resolvedProductIds.push(prod ? prod.id : item);
      }
    }

    let finalDiscountType = discountType || 'PERCENTAGE';
    const numDiscVal = Number(discountValue);
    if (numDiscVal > 100) {
      finalDiscountType = 'FLAT';
    }

    const promotion = await prisma.promotion.create({
      data: {
        organizationId: orgId,
        influencerId: null, // Unassociated with any user
        code: normalizedCode,
        type: (scope === 'SPECIFIC' || resolvedProductIds.length > 0) ? 'SPECIFIC' : 'STOREWIDE',
        discountType: finalDiscountType,
        discountValue: numDiscVal,
        payoutType: 'PERCENTAGE',
        payoutValue: 0,
        scope: (scope === 'SPECIFIC' || resolvedProductIds.length > 0) ? 'SPECIFIC' : 'ALL',
        scopeProductIds: resolvedProductIds,
        maxUses: maxUses ? Number(maxUses) : 0,
        startDate: new Date(), // Starts working immediately
        endDate: endDate ? new Date(endDate) : null,
        status: 'ACTIVE' // Immediately active
      }
    });

    await this.logSophiaActivity({ userId, title: `Created store discount code: ${normalizedCode}`, icon: 'ph-ticket' });

    return {
      success: true,
      code: promotion.code,
      discountType: promotion.discountType,
      discountValue: Number(promotion.discountValue),
      status: promotion.status,
      scope: promotion.scope,
      productIds: promotion.scopeProductIds,
      maxUses: promotion.maxUses,
      startDate: promotion.startDate,
      endDate: promotion.endDate
    };
  }
}

// ─── Edit Promo Code ───
export class EditPromoCodeTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'edit_promo_code',
    description: 'Edit fields of an existing promo code (e.g. discount amount, influencer payout fee/percentage, product scope, max uses, or expiry date). Can link code to specific products by title, SKU, or product ID.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'The promo code name or ID to edit' },
        newCode: { type: 'string', description: 'Updated promo code string' },
        discountType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'] },
        discountValue: { type: 'number' },
        payoutType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'] },
        payoutValue: { type: 'number' },
        scope: { type: 'string', enum: ['ALL', 'SPECIFIC'] },
        productIds: { type: 'array', items: { type: 'string' }, description: 'Product IDs, SKUs, or product titles to link to this code' },
        maxUses: { type: 'number' },
        endDate: { type: 'string' },
        status: { type: 'string', enum: ['ACTIVE', 'PAUSED', 'EXPIRED', 'VOIDED'] }
      },
      required: ['code']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { code, newCode, discountType, discountValue, payoutType, payoutValue, scope, productIds, maxUses, endDate, status } = args;

    const targetCode = code.trim().toUpperCase();

    const existing = await prisma.promotion.findFirst({
      where: {
        organizationId: orgId,
        OR: [
          { code: targetCode },
          { id: code }
        ]
      }
    });

    if (!existing) {
      throw new Error(`Promo code "${targetCode}" not found in your store.`);
    }

    const data: any = {};
    if (newCode) data.code = newCode.trim().toUpperCase();
    if (discountValue !== undefined) {
      data.discountValue = Number(discountValue);
      if (data.discountValue > 100 && !discountType) {
        data.discountType = 'FLAT';
      }
    }
    if (discountType) data.discountType = discountType;
    if (payoutType) data.payoutType = payoutType;
    if (payoutValue !== undefined) data.payoutValue = Number(payoutValue);
    if (scope) data.scope = scope;
    if (maxUses !== undefined) data.maxUses = Number(maxUses);
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null;
    if (status) data.status = status;

    if (productIds && Array.isArray(productIds)) {
      const resolvedIds: string[] = [];
      for (const item of productIds) {
        const prod = await prisma.product.findFirst({
          where: {
            organizationId: orgId,
            OR: [
              { id: item },
              { sku: item },
              { title: { contains: item, mode: 'insensitive' } }
            ]
          }
        });
        resolvedIds.push(prod ? prod.id : item);
      }
      data.scopeProductIds = resolvedIds;
      data.scope = 'SPECIFIC';
    }

    const updated = await prisma.promotion.update({
      where: { id: existing.id },
      data
    });

    await this.logSophiaActivity({ userId, title: `Updated promo code: ${existing.code}`, icon: 'ph-pencil-line' });
    return updated;
  }
}

// ─── List Promo Codes ───
export class ListPromoCodesTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'list_promo_codes',
    description: 'Retrieve all existing promo codes for the store, including their discount details, influencer payouts, status (ACTIVE, PAUSED, VOIDED), and usage telemetry.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Filter by status: ACTIVE, PAUSED, VOIDED, EXPIRED, or ALL' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { status } = args;
    const where: any = { organizationId: orgId };

    if (status && status !== 'ALL') {
      where.status = status.toUpperCase();
    }

    const promotions = await prisma.promotion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        influencer: {
          include: {
            user: { select: { name: true, email: true } }
          }
        }
      }
    });

    // Check influencer invites status
    const invites = await prisma.influencerInvite.findMany({
      where: { organizationId: orgId }
    });
    const inviteMap = new Map(invites.map(i => [i.codeName.toUpperCase(), i.status]));

    const allAnalytics = await prisma.purchaseAnalytics.findMany({
      where: {
        discountCode: { in: promotions.map(p => p.code), mode: 'insensitive' }
      }
    });

    return promotions.map(p => {
      const pAnalytics = allAnalytics.filter(a => a.discountCode?.trim().toUpperCase() === p.code.trim().toUpperCase());
      const liveUses = Math.max(p.usesCount, pAnalytics.length);
      const liveRevenue = pAnalytics.length > 0
        ? pAnalytics.reduce((sum, a) => sum + Number(a.totalAmount), 0)
        : Number(p.totalRevenue);

      const isPercent = p.payoutType === 'PERCENTAGE';
      const payoutRate = Number(p.payoutValue);
      const livePayout = pAnalytics.length > 0
        ? pAnalytics.reduce((sum, a) => sum + (isPercent ? (Number(a.totalAmount) * payoutRate) / 100 : payoutRate * a.quantity), 0)
        : Number(p.totalPayout);

      return {
        id: p.id,
        code: p.code,
        discountType: p.discountType,
        discountValue: Number(p.discountValue),
        payoutType: p.payoutType,
        payoutValue: Number(p.payoutValue),
        scope: p.scope,
        scopeProductIds: p.scopeProductIds,
        maxUses: p.maxUses,
        usesCount: liveUses,
        totalRevenue: liveRevenue,
        totalPayout: livePayout,
        status: p.status,
        startDate: p.startDate,
        endDate: p.endDate,
        influencerName: p.influencer?.user?.name || null,
        inviteStatus: inviteMap.get(p.code) || 'N/A'
      };
    });
  }
}

// ─── Get Promo Code Stats ───
export class GetPromoCodeStatsTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'get_promo_code_stats',
    description: 'Get detailed performance analytics for a specific promo code (uses, total discounts given, influencer payouts accrued, total revenue generated, and influencer invite status).',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'The promo code string (e.g. SAVE20)' }
      },
      required: ['code']
    }
  };

  async execute(orgId: string, args: any) {
    const codeVal = (args.code || args.promoCode || args.promo_code || '').trim().toUpperCase();

    let promo: any = null;
    if (codeVal) {
      promo = await prisma.promotion.findFirst({
        where: {
          organizationId: orgId,
          OR: [
            { code: codeVal },
            { id: codeVal }
          ]
        },
        include: {
          influencer: {
            include: { user: { select: { name: true, email: true } } }
          }
        }
      });
    } else {
      promo = await prisma.promotion.findFirst({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'desc' },
        include: {
          influencer: {
            include: { user: { select: { name: true, email: true } } }
          }
        }
      });
    }

    if (!promo) {
      throw new Error(`No promo code found in your store.`);
    }

    // Calculate live telemetry from PurchaseAnalytics (matching case-insensitively)
    const analytics = await prisma.purchaseAnalytics.findMany({
      where: {
        discountCode: { equals: promo.code, mode: 'insensitive' }
      }
    });

    const liveUses = Math.max(promo.usesCount, analytics.length);
    const liveRevenue = analytics.length > 0
      ? analytics.reduce((sum, a) => sum + Number(a.totalAmount), 0)
      : Number(promo.totalRevenue);

    let totalDiscounts = 0;
    const isDiscPercent = promo.discountType === 'PERCENTAGE';
    const discVal = Number(promo.discountValue);

    if (analytics.length > 0) {
      for (const a of analytics) {
        const orderTotal = Number(a.totalAmount);
        if (isDiscPercent) {
          const fullPrice = orderTotal / (1 - discVal / 100);
          totalDiscounts += (fullPrice - orderTotal);
        } else {
          totalDiscounts += discVal;
        }
      }
    } else {
      totalDiscounts = isDiscPercent ? (liveRevenue * discVal) / 100 : discVal * liveUses;
    }

    const isPayoutPercent = promo.payoutType === 'PERCENTAGE';
    const payoutRate = Number(promo.payoutValue);
    const livePayout = analytics.length > 0
      ? analytics.reduce((sum, a) => sum + (isPayoutPercent ? (Number(a.totalAmount) * payoutRate) / 100 : payoutRate * a.quantity), 0)
      : Number(promo.totalPayout);

    const invite = await prisma.influencerInvite.findFirst({
      where: { organizationId: orgId, codeName: promo.code }
    });

    return {
      id: promo.id,
      code: promo.code,
      status: promo.status,
      discountType: promo.discountType,
      discountValue: Number(promo.discountValue),
      payoutType: promo.payoutType,
      payoutValue: Number(promo.payoutValue),
      scope: promo.scope,
      scopeProductIds: promo.scopeProductIds,
      maxUses: promo.maxUses,
      usesCount: liveUses,
      totalRevenue: liveRevenue,
      totalPayout: livePayout,
      totalDiscounts: parseFloat(totalDiscounts.toFixed(2)),
      inviteStatus: invite ? invite.status : 'ACCEPTED',
      influencerName: promo.influencer?.user?.name || null,
      createdAt: promo.createdAt,
      endDate: promo.endDate
    };
  }
}

// ─── Manage Promo Code Status ───
export class ManagePromoCodeStatusTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'manage_promo_code_status',
    description: 'Change the status of a promo code (Pause, Unpause/Resume, or Void/Cancel).',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Promo code string or ID' },
        action: { type: 'string', enum: ['pause', 'unpause', 'resume', 'void', 'cancel'], description: 'Action to perform on the promo code' }
      },
      required: ['code', 'action']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { code, action } = args;
    const targetCode = code.trim().toUpperCase();

    const promo = await prisma.promotion.findFirst({
      where: {
        organizationId: orgId,
        OR: [
          { code: targetCode },
          { id: code }
        ]
      }
    });

    if (!promo) {
      throw new Error(`Promo code "${targetCode}" not found.`);
    }

    let newStatus = 'ACTIVE';
    const act = action.toLowerCase();
    if (act === 'pause') {
      newStatus = 'PAUSED';
    } else if (act === 'unpause' || act === 'resume') {
      newStatus = 'ACTIVE';
    } else if (act === 'void' || act === 'cancel') {
      newStatus = 'VOIDED';
    }

    const updated = await prisma.promotion.update({
      where: { id: promo.id },
      data: { status: newStatus }
    });

    await this.logSophiaActivity({ userId, title: `Changed promo code ${promo.code} status to ${newStatus}`, icon: 'ph-toggle-right' });

    return {
      success: true,
      message: `Promo code "${promo.code}" is now ${newStatus}.`,
      promo: updated
    };
  }
}

// ─── List Categories ───
export class ListCategoriesTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'list_categories',
    description: 'Get the full list of product categories and subcategories supported by the MySeller platform. Always call this before creating or editing a product to pick the correct category and subcategory.',
    parameters: {
      type: 'object',
      properties: {}
    }
  };

  async execute() {
    return {
      categories: PLATFORM_CATEGORIES.map(c => ({
        id: c.id,
        name: c.name,
        core: c.core,
        subcategories: c.subcategories,
        specifics: c.specifics
      }))
    };
  }
}
