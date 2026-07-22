import { z } from 'zod';

// Step 1: Category Schema
export const categoryStepSchema = z.object({
  selectedCat: z.string().min(1, 'Please select a category'),
  otherSubCat: z.string().optional(),
  customSubCatText: z.string().optional()
});

// Step 2: Details Schema
export const detailsStepSchema = z.object({
  title: z.string().min(1, 'Product title is required').max(100, 'Product title is too long'),
  description: z.string().min(1, 'Product description is required'),
  brand: z.string().optional(),
  tags: z.array(z.string())
});

// Step 3: Media Schema
export const mediaStepSchema = z.object({
  mediaList: z.array(
    z.object({
      id: z.string(),
      src: z.string(),
      isMain: z.boolean()
    })
  ).min(1, 'Please upload or wait for at least one product image')
});

// Step 4: Specifics Schema
export const specificsStepSchema = z.object({
  categorySpecifics: z.record(z.string(), z.string()),
  customAttributes: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1, 'Specification name cannot be empty'),
      value: z.string().min(1, 'Specification value cannot be empty')
    })
  ),
  hasVariants: z.boolean(),
  variantAttrs: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1, 'Attribute name cannot be empty'),
      values: z.array(z.string()).min(1, 'At least one value is required')
    })
  ),
  variantCombos: z.array(
    z.object({
      name: z.string(),
      sku: z.string().min(1, 'SKU is required'),
      priceOffset: z.string().refine(val => !isNaN(parseFloat(val)), 'Offset must be a valid number'),
      stock: z.number().int().min(0, 'Stock cannot be negative')
    })
  )
});

// Step 5: Pricing Schema
export const pricingStepSchema = z.object({
  price: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Price must be greater than 0'),
  comparePrice: z.string().optional(),
  cost: z.string().optional(),
  sku: z.string().min(1, 'SKU code is required'),
  barcode: z.string().optional(),
  quantity: z.number().int().min(0, 'Quantity cannot be negative'),
  alertChecked: z.boolean()
});
