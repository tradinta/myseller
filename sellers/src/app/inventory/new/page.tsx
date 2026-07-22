'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';

import { VariantAttribute, VariantCombo, Product } from './types';
import { CATEGORIES } from './categories';
import styles from './NewProductWizard.module.css';

// Import zod schemas
import {
  categoryStepSchema,
  detailsStepSchema,
  mediaStepSchema,
  specificsStepSchema,
  pricingStepSchema
} from './validation';

// Import subcomponents
import CategoryStep from './components/CategoryStep';
import DetailsStep from './components/DetailsStep';
import MediaStep from './components/MediaStep';
import SpecificsStep from './components/SpecificsStep';
import PricingStep from './components/PricingStep';
import StepperHeader from './components/StepperHeader';
import PublishStatusOverlay from './components/PublishStatusOverlay';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';

export default function NewProductWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams ? searchParams.get('edit') : null;
  const isEditMode = !!editId;

  const { data: activeOrg } = authClient.useActiveOrganization();

  // Wizard Navigation States
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [otherSubCat, setOtherSubCat] = useState('');
  const [customSubCatText, setCustomSubCatText] = useState('');

  // Form Fields State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [brand, setBrand] = useState('');
  const [tags, setTags] = useState<string[]>(['NewArrival']);
  const [newTagInput, setNewTagInput] = useState('');
  
  // Media Files State
  const [mediaList, setMediaList] = useState<{ id: string; src: string; isMain: boolean; isUploading?: boolean }[]>([]);

  // Dynamic Specifics Option States
  const [categorySpecifics, setCategorySpecifics] = useState<Record<string, string>>({});
  const [customAttributes, setCustomAttributes] = useState<{ id: string; name: string; value: string }[]>([]);

  // Variations Matrix Builder
  const [hasVariants, setHasVariants] = useState(false);
  const [variantAttrs, setVariantAttrs] = useState<VariantAttribute[]>([
    { id: 'attr-1', name: 'Size', values: ['S', 'M'] }
  ]);
  const [variantCombos, setVariantCombos] = useState<VariantCombo[]>([]);

  // Pricing & Inventory Options (KSh default values)
  const [price, setPrice] = useState('4500');
  const [comparePrice, setComparePrice] = useState('6500');
  const [cost, setCost] = useState('2500');
  const [sku, setSku] = useState(() => 'SKU-' + Math.random().toString(36).substring(2, 8).toUpperCase());
  const [barcode, setBarcode] = useState('');
  const [quantity, setQuantity] = useState(50);
  const [alertChecked, setAlertChecked] = useState(true);

  // Profit/Margin computations
  const [grossMargin, setGrossMargin] = useState(44.4);
  const [netProfit, setNetProfit] = useState(2000);

  // Validation States
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Draft Restore State
  const [hasDraftToRestore, setHasDraftToRestore] = useState<any>(null);

  // Autocomplete UI Feedbacks
  const [isSaving, setIsSaving] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  // Publishing Overlay states
  const [showPublishOverlay, setShowPublishOverlay] = useState(false);
  const [publishStatus, setPublishStatus] = useState<{
    step: 'validating' | 'media' | 'database' | 'success' | 'error';
    message: string;
  }>({ step: 'validating', message: 'Preparing product metadata...' });
  const [generatedUPC, setGeneratedUPC] = useState('');

  // Load existing product for editing if editId is provided
  useEffect(() => {
    if (!editId) return;
    async function loadProductForEdit() {
      try {
        const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
        const res = await fetch(`${API_URL}/products/${editId}`);
        if (!res.ok) throw new Error('Failed to load product details');
        const p = await res.json();

        setSelectedCat(p.category || null);
        if (p.categorySpecifics) {
          try {
            const spec = typeof p.categorySpecifics === 'string' ? JSON.parse(p.categorySpecifics) : p.categorySpecifics;
            setOtherSubCat(spec.subcategory || spec._subcategory || '');
            setCategorySpecifics(spec);
          } catch {
            setCategorySpecifics({});
          }
        }
        setTitle(p.title || '');
        setDescription(p.description || '');
        setBrand(p.brand || '');
        setTags(Array.isArray(p.tags) && p.tags.length > 0 ? p.tags : ['NewArrival']);
        if (Array.isArray(p.media) && p.media.length > 0) {
          setMediaList(p.media.map((url: string, i: number) => ({ id: `img-${i}`, src: url, isMain: i === 0 })));
        }
        setPrice(p.price ? String(p.price) : '0');
        setComparePrice(p.comparePrice ? String(p.comparePrice) : '');
        setCost(p.cost ? String(p.cost) : '');
        setSku(p.sku || '');
        setBarcode(p.barcode || '');
        setQuantity(Number(p.quantity) || 0);
        setAlertChecked(p.alertOnLowStock !== false);
        setHasVariants(!!p.hasVariants);
        if (p.variants && Array.isArray(p.variants)) {
          setVariantCombos(p.variants.map((v: any) => ({
            name: v.name,
            sku: v.sku,
            priceOffset: String(v.priceOffset || '0.00'),
            stock: Number(v.stock) || 0
          })));
        }
      } catch (err) {
        console.error('Error fetching product for edit:', err);
      }
    }
    loadProductForEdit();
  }, [editId]);

  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem('myseller_wizard_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        // Only prompt to restore if there is meaningful data in it
        if (parsed.selectedCat || parsed.title || parsed.mediaList?.length > 0) {
          setHasDraftToRestore(parsed);
        }
      } catch (_) {}
    }
  }, []);

  // Save draft automatically when inputs change (debounced)
  useEffect(() => {
    if (!selectedCat && !title && !description && mediaList.length === 0) return;
    setIsSaving(true);
    const timeout = setTimeout(() => {
      const draftState = {
        currentStep,
        selectedCat,
        otherSubCat,
        customSubCatText,
        title,
        description,
        brand,
        tags,
        mediaList,
        categorySpecifics,
        customAttributes,
        hasVariants,
        variantAttrs,
        variantCombos,
        price,
        comparePrice,
        cost,
        sku,
        barcode,
        quantity,
        alertChecked
      };
      localStorage.setItem('myseller_wizard_draft', JSON.stringify(draftState));
      setIsSaving(false);
      setShowSaveSuccess(true);
      const hide = setTimeout(() => setShowSaveSuccess(false), 2000);
      return () => clearTimeout(hide);
    }, 1000);

    return () => clearTimeout(timeout);
  }, [
    currentStep, selectedCat, otherSubCat, customSubCatText, title, description,
    brand, tags, mediaList, categorySpecifics, customAttributes, hasVariants,
    variantAttrs, variantCombos, price, comparePrice, cost, sku, barcode,
    quantity, alertChecked
  ]);

  // Restore draft handler
  const restoreDraft = () => {
    if (hasDraftToRestore) {
      const d = hasDraftToRestore;
      setCurrentStep(d.currentStep || 1);
      setSelectedCat(d.selectedCat || null);
      setOtherSubCat(d.otherSubCat || '');
      setCustomSubCatText(d.customSubCatText || '');
      setTitle(d.title || '');
      setDescription(d.description || '');
      setBrand(d.brand || '');
      setTags(d.tags || ['NewArrival']);
      setMediaList(d.mediaList || []);
      setCategorySpecifics(d.categorySpecifics || {});
      setCustomAttributes(d.customAttributes || []);
      setHasVariants(d.hasVariants || false);
      setVariantAttrs(d.variantAttrs || []);
      setVariantCombos(d.variantCombos || []);
      setPrice(d.price || '4500');
      setComparePrice(d.comparePrice || '6500');
      setCost(d.cost || '2500');
      setSku(d.sku || 'ITEM-SKU-99');
      setBarcode(d.barcode || '');
      setQuantity(d.quantity || 50);
      setAlertChecked(d.alertChecked !== false);
      
      setHasDraftToRestore(null);
    }
  };

  // Discard draft handler
  const discardDraft = () => {
    localStorage.removeItem('myseller_wizard_draft');
    setHasDraftToRestore(null);
  };

  // Compute margins
  useEffect(() => {
    const pVal = parseFloat(price) || 0;
    const cVal = parseFloat(cost) || 0;
    if (pVal > 0) {
      const profit = pVal - cVal;
      const margin = (profit / pVal) * 100;
      setNetProfit(profit);
      setGrossMargin(margin);
    } else {
      setNetProfit(0);
      setGrossMargin(0);
    }
  }, [price, cost]);

  // Compute permutations when variant parameters change
  useEffect(() => {
    if (!hasVariants) {
      setVariantCombos([]);
      return;
    }
    
    const validAttrs = variantAttrs.filter(a => a.name.trim() !== '' && a.values.length > 0);
    if (validAttrs.length === 0) {
      setVariantCombos([]);
      return;
    }

    const attrValues = validAttrs.map(a => a.values);
    // Cartesian combo engine
    const combos = attrValues.reduce<string[][]>((a, b) => a.flatMap(d => b.map(e => [...d, e])), [[]]);
    
    const mappedCombos = combos.map(combo => {
      const label = combo.join(' / ');
      const skuSuffix = combo.join('-').toUpperCase().replace(/\s+/g, '');
      return {
        name: label,
        sku: `${sku.toUpperCase() || 'PROD'}-${skuSuffix}`,
        priceOffset: '0.00',
        stock: 20
      };
    });
    setVariantCombos(mappedCombos);
  }, [variantAttrs, sku, hasVariants]);

  // Step schema validation logic
  const validateStep = (step: number): boolean => {
    setValidationErrors({});
    try {
      if (step === 1) {
        categoryStepSchema.parse({ selectedCat: selectedCat || '', otherSubCat, customSubCatText });
      } else if (step === 2) {
        detailsStepSchema.parse({ title, description, brand, tags });
      } else if (step === 3) {
        mediaStepSchema.parse({ mediaList });
      } else if (step === 4) {
        specificsStepSchema.parse({ categorySpecifics, customAttributes, hasVariants, variantAttrs, variantCombos });
      } else if (step === 5) {
        pricingStepSchema.parse({ price, comparePrice, cost, sku, barcode, quantity, alertChecked });
      }
      return true;
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        err.issues.forEach(e => {
          const key = e.path.join('_') || 'error';
          errors[key] = e.message;
        });
        setValidationErrors(errors);
      }
      return false;
    }
  };

  // Stepper logic handlers
  const handleNext = () => {
    const isValid = validateStep(currentStep);
    if (!isValid) return;

    if (currentStep === 5) {
      triggerPublishSequence();
      return;
    }

    setDirection('forward');
    setCurrentStep(prev => prev + 1);
  };

  const handleBack = () => {
    setDirection('backward');
    setValidationErrors({});
    setCurrentStep(prev => prev - 1);
  };

  // Category & Subcategory Selection Selectors
  const handleSelectSubcategory = (catId: string, subCat: string, customText?: string) => {
    setSelectedCat(catId);
    setOtherSubCat(subCat);
    setCustomSubCatText(customText || '');
    setCategorySpecifics({});
    setCustomAttributes([]);
    
    if (catId === 'apparel') {
      setHasVariants(true);
    } else {
      setHasVariants(false);
    }

    // Auto-advance to Step 2
    setDirection('forward');
    setCurrentStep(2);
  };

  // Publish Sequencer (DB Submission)
  const triggerPublishSequence = async () => {
    // Validate final values
    const isValid = validateStep(5);
    if (!isValid) return;

    setShowPublishOverlay(true);
    setPublishStatus({ step: 'validating', message: 'Validating product fields...' });

    // Small delay to let the user see validation succeeded
    await new Promise(resolve => setTimeout(resolve, 400));

    // Media verification step
    setPublishStatus({ step: 'media', message: 'Verifying media uploads on Cloudflare R2...' });
    
    // Check if any media uploads are still in progress
    if (mediaList.some(m => m.isUploading)) {
      setPublishStatus({ step: 'media', message: 'Waiting for pending image uploads to complete...' });
      while (mediaList.some(m => m.isUploading)) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
    
    await new Promise(resolve => setTimeout(resolve, 400));

    // Database save step
    setPublishStatus({ step: 'database', message: isEditMode ? 'Updating product in database...' : 'Saving product to PostgreSQL database...' });

    try {
      const upcVal = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      setGeneratedUPC(upcVal);

      // Prepare payload to DB
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const mediaUrls = mediaList.map(m => m.src);

      const productPayload = {
        title,
        organizationId: activeOrg?.id || null,
        description,
        brand: brand || null,
        category: selectedCat,
        price: parseFloat(price) || 0.00,
        comparePrice: comparePrice ? parseFloat(comparePrice) : null,
        cost: cost ? parseFloat(cost) : null,
        sku: sku.toUpperCase(),
        barcode: barcode || upcVal,
        quantity: quantity,
        alertOnLowStock: alertChecked,
        status: quantity === 0 ? 'Out of Stock' : (quantity <= 10 ? 'Low Stock' : 'In Stock'),
        media: mediaUrls,
        tags: tags,
        categorySpecifics: {
          ...categorySpecifics,
          subcategory: otherSubCat || customSubCatText || ''
        },
        customAttributes,
        hasVariants,
        variantAttributes: variantAttrs,
        variants: hasVariants ? variantCombos.map(v => ({
          name: v.name,
          sku: v.sku,
          priceOffset: parseFloat(v.priceOffset) || 0.00,
          stock: v.stock
        })) : []
      };

      const endpoint = isEditMode ? `${API_URL}/products/${editId}` : `${API_URL}/products`;
      const method = isEditMode ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(productPayload)
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Database save failed');
      }

      // Clear the auto-saved draft upon successful submission
      localStorage.removeItem('myseller_wizard_draft');

      // Success!
      await logActivity(isEditMode ? `Updated item: ${title}` : `Listed a new item: ${title}`, 'success', isEditMode ? 'ph-pencil' : 'ph-plus-circle');
      setPublishStatus({ step: 'success', message: isEditMode ? 'Product updated successfully!' : 'Your product and variants have been successfully saved!' });

    } catch (err: any) {
      console.error('Failed to publish product:', err);
      setPublishStatus({ step: 'error', message: err.message || 'Could not connect to database.' });
    }
  };

  const handleSaveAsDraft = async () => {
    if (!title.trim()) {
      setValidationErrors({ title: 'Product title is required to save a draft.' });
      return;
    }

    setShowPublishOverlay(true);
    setPublishStatus({ step: 'database', message: 'Saving product as Draft...' });

    try {
      const upcVal = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      setGeneratedUPC(upcVal);

      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const mediaUrls = mediaList.map(m => m.src);

      const productPayload = {
        title,
        organizationId: activeOrg?.id || null,
        description,
        brand: brand || null,
        category: selectedCat || 'other',
        price: parseFloat(price) || 0.00,
        comparePrice: comparePrice ? parseFloat(comparePrice) : null,
        cost: cost ? parseFloat(cost) : null,
        sku: sku.toUpperCase(),
        barcode: barcode || upcVal,
        quantity: quantity,
        alertOnLowStock: alertChecked,
        status: 'Draft',
        media: mediaUrls,
        tags: tags,
        categorySpecifics: {
          ...categorySpecifics,
          subcategory: otherSubCat || customSubCatText || ''
        },
        customAttributes,
        hasVariants,
        variantAttributes: variantAttrs,
        variants: hasVariants ? variantCombos.map(v => ({
          name: v.name,
          sku: v.sku,
          priceOffset: parseFloat(v.priceOffset) || 0.00,
          stock: v.stock
        })) : []
      };

      const endpoint = isEditMode ? `${API_URL}/products/${editId}` : `${API_URL}/products`;
      const method = isEditMode ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productPayload)
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Draft save failed');
      }

      localStorage.removeItem('myseller_wizard_draft');
      await logActivity(`Saved draft item: ${title}`, 'info', 'ph-file-text');
      setPublishStatus({ step: 'success', message: 'Product successfully saved as Draft! It is hidden from buyer storefront until published.' });
    } catch (err: any) {
      console.error('Failed to save draft:', err);
      setPublishStatus({ step: 'error', message: err.message || 'Could not save draft.' });
    }
  };

  const handleReturnToCatalog = () => {
    setShowPublishOverlay(false);
    router.push('/inventory');
  };

  return (
    <div className={styles.container}>
      
      {/* Draft recovery banner */}
      {hasDraftToRestore && (
        <div className="bg-amber-50 dark:bg-amber-950/20 border-b border-amber-250 dark:border-amber-900/50 p-4 transition-all animate-pop-in">
          <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 text-[12px] text-amber-800 dark:text-amber-300 font-semibold">
              <i className="ph ph-file-text text-lg text-amber-500"></i>
              <span>You have an unsaved product draft from a previous session.</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                type="button" 
                onClick={restoreDraft}
                className="px-3.5 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded text-[11px] font-bold transition-all shadow-xs"
              >
                Resume Draft
              </button>
              <button 
                type="button" 
                onClick={discardDraft}
                className="px-3.5 py-1.5 bg-white dark:bg-dark-bg hover:bg-gray-100 dark:hover:bg-dark-hover border border-gray-250 dark:border-dark-border text-ink-muted dark:text-gray-300 rounded text-[11px] font-bold transition-all"
              >
                Start Fresh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub Header for Draft Info */}
      <div className={styles.subHeader}>
        <div className={styles.draftStatus}>
          {isSaving ? (
            <span className="flex items-center"><i className="ph ph-spinner-gap animate-spin mr-1.5 text-brand-500"></i> Auto-saving draft changes...</span>
          ) : showSaveSuccess ? (
            <span className="flex items-center text-brand-600 dark:text-brand-400"><i className="ph ph-cloud-check mr-1.5 text-brand-500"></i> Draft saved automatically</span>
          ) : (
            <span className="opacity-50 flex items-center"><i className="ph ph-cloud-check mr-1.5"></i> Draft saved</span>
          )}
        </div>
        <div>
          <Link href="/inventory" className="text-[11px] font-bold text-ink-muted hover:text-ink-dark dark:hover:text-gray-255 transition-colors">
            Cancel and Return
          </Link>
        </div>
      </div>

      {/* Stepper Progress bar */}
      <StepperHeader
        currentStep={currentStep}
        selectedCat={selectedCat}
        onStepClick={(step) => {
          setDirection(step > currentStep ? 'forward' : 'backward');
          setCurrentStep(step);
        }}
        styles={styles}
      />

      {/* Main Form Fields Viewport */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden relative">
        <div className="max-w-5xl mx-auto py-8 px-6 pb-24">
          
          {/* Validation errors warning card */}
          {Object.keys(validationErrors).length > 0 && (
            <div className="mb-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 p-4 rounded text-[12.5px] text-red-600 dark:text-red-400 space-y-1 animate-pop-in">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <i className="ph ph-warning-circle"></i> Some required fields are missing or invalid:
              </div>
              <ul className="list-disc pl-5 space-y-0.5 font-medium">
                {Object.values(validationErrors).map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {/* STEP 1: CATEGORY SELECTION */}
          {currentStep === 1 && (
            <CategoryStep
              onSelectSubcategory={handleSelectSubcategory}
              direction={direction}
            />
          )}

          {/* STEP 2: BASIC DETAILS */}
          {currentStep === 2 && (
            <DetailsStep
              title={title}
              onTitleChange={setTitle}
              description={description}
              onDescriptionChange={setDescription}
              brand={brand}
              onBrandChange={setBrand}
              tags={tags}
              onTagsChange={setTags}
              newTagInput={newTagInput}
              onNewTagInputChange={setNewTagInput}
              showError={false}
              onShowErrorChange={() => {}}
              direction={direction}
              styles={styles}
            />
          )}

          {/* STEP 3: PRODUCT MEDIA */}
          {currentStep === 3 && (
            <MediaStep
              mediaList={mediaList}
              onMediaListChange={setMediaList}
              direction={direction}
            />
          )}

          {/* STEP 4: PRODUCT SPECIFICS */}
          {currentStep === 4 && (
            <SpecificsStep
              selectedCat={selectedCat}
              categorySpecifics={categorySpecifics}
              onCategorySpecificsChange={setCategorySpecifics}
              customAttributes={customAttributes}
              onCustomAttributesChange={setCustomAttributes}
              hasVariants={hasVariants}
              onHasVariantsChange={setHasVariants}
              variantAttrs={variantAttrs}
              onVariantAttrsChange={setVariantAttrs}
              variantCombos={variantCombos}
              onVariantCombosChange={setVariantCombos}
              direction={direction}
              styles={styles}
            />
          )}

          {/* STEP 5: PRICING & INVENTORY */}
          {currentStep === 5 && (
            <PricingStep
              selectedCat={selectedCat}
              price={price}
              onPriceChange={setPrice}
              comparePrice={comparePrice}
              onComparePriceChange={setComparePrice}
              cost={cost}
              onCostChange={setCost}
              sku={sku}
              onSkuChange={setSku}
              barcode={barcode}
              onBarcodeChange={setBarcode}
              quantity={quantity}
              onQuantityChange={setQuantity}
              alertChecked={alertChecked}
              onAlertCheckedChange={setAlertChecked}
              grossMargin={grossMargin}
              netProfit={netProfit}
              direction={direction}
              styles={styles}
            />
          )}

        </div>
      </div>

      {/* Footer Nav Bar */}
      <div className={styles.formFooter}>
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
          {currentStep > 1 ? (
            <button 
              type="button" 
              onClick={handleBack} 
              className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-[#121513] hover:bg-[#F9F8F6] dark:hover:bg-[#1E2220] border border-gray-250 dark:border-dark-border rounded text-[12.5px] font-bold text-ink-base dark:text-gray-300 transition-all btn-press shadow-xs animate-pop-in"
            >
              <i className="ph ph-arrow-left"></i>
              <span>Back</span>
            </button>
          ) : (
            <div className="w-10"></div>
          )}
          
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveAsDraft}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-dark-card hover:bg-gray-200 dark:hover:bg-dark-hover border border-gray-250 dark:border-dark-border text-ink-dark dark:text-gray-200 rounded text-[12.5px] font-bold transition-all"
            >
              <i className="ph ph-file-text"></i>
              <span>Save as Draft</span>
            </button>
            <button 
              type="button" 
              onClick={handleNext} 
              disabled={currentStep === 1 ? !selectedCat : false}
              className="flex items-center gap-2 px-6 py-2.5 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white rounded text-[12.5px] font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-sm"
            >
              <span>{currentStep === 5 ? (isEditMode ? 'Save Changes' : 'Publish Product') : 'Next Step'}</span>
              <i className={`ph ${currentStep === 5 ? 'ph-check-bold' : 'ph-arrow-right-bold'}`}></i>
            </button>
          </div>
        </div>
      </div>

      {/* publishing loader modal dialog */}
      <PublishStatusOverlay
        show={showPublishOverlay}
        status={publishStatus}
        generatedUPC={generatedUPC}
        barcode={barcode}
        onClose={() => setShowPublishOverlay(false)}
        onReturnToCatalog={handleReturnToCatalog}
      />
    </div>
  );
}
