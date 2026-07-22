'use client';

import React from 'react';
import { CATEGORIES } from '../categories';
import { VariantAttribute, VariantCombo } from '../types';

interface SpecificsStepProps {
  selectedCat: string | null;
  categorySpecifics: Record<string, string>;
  onCategorySpecificsChange: (specs: Record<string, string>) => void;
  customAttributes: { id: string; name: string; value: string }[];
  onCustomAttributesChange: (attrs: { id: string; name: string; value: string }[]) => void;
  hasVariants: boolean;
  onHasVariantsChange: (val: boolean) => void;
  variantAttrs: VariantAttribute[];
  onVariantAttrsChange: (attrs: VariantAttribute[]) => void;
  variantCombos: VariantCombo[];
  onVariantCombosChange: (combos: VariantCombo[]) => void;
  direction: 'forward' | 'backward';
  styles: any;
}

export default function SpecificsStep({
  selectedCat,
  categorySpecifics,
  onCategorySpecificsChange,
  customAttributes,
  onCustomAttributesChange,
  hasVariants,
  onHasVariantsChange,
  variantAttrs,
  onVariantAttrsChange,
  variantCombos,
  onVariantCombosChange,
  direction,
  styles
}: SpecificsStepProps) {

  const handleSpecificsChange = (name: string, value: string) => {
    onCategorySpecificsChange({
      ...categorySpecifics,
      [name]: value
    });
  };

  const handleAddCustomAttribute = () => {
    onCustomAttributesChange([
      ...customAttributes,
      { id: Date.now().toString(), name: '', value: '' }
    ]);
  };

  const handleCustomAttributeChange = (id: string, field: 'name' | 'value', val: string) => {
    onCustomAttributesChange(
      customAttributes.map(attr => attr.id === id ? { ...attr, [field]: val } : attr)
    );
  };

  const handleRemoveCustomAttribute = (id: string) => {
    onCustomAttributesChange(customAttributes.filter(attr => attr.id !== id));
  };

  const handleAddVariantAttr = () => {
    onVariantAttrsChange([
      ...variantAttrs,
      { id: `attr-${Date.now()}`, name: '', values: [] }
    ]);
  };

  const handleRemoveVariantAttr = (id: string) => {
    onVariantAttrsChange(variantAttrs.filter(a => a.id !== id));
  };

  const handleVariantNameChange = (id: string, name: string) => {
    onVariantAttrsChange(variantAttrs.map(a => a.id === id ? { ...a, name } : a));
  };

  const handleVariantValueKeyDown = (id: string, val: string, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const text = val.trim();
      if (!text) return;

      onVariantAttrsChange(variantAttrs.map(a => {
        if (a.id === id) {
          if (!a.values.includes(text)) {
            return { ...a, values: [...a.values, text] };
          }
        }
        return a;
      }));
      (e.target as HTMLInputElement).value = '';
    }
  };

  const handleRemoveVariantVal = (attrId: string, valIndex: number) => {
    onVariantAttrsChange(variantAttrs.map(a => {
      if (a.id === attrId) {
        return { ...a, values: a.values.filter((_, idx) => idx !== valIndex) };
      }
      return a;
    }));
  };

  const handleVariantMatrixChange = (index: number, field: 'sku' | 'priceOffset' | 'stock', val: any) => {
    onVariantCombosChange(variantCombos.map((item, idx) => {
      if (idx === index) {
        return { ...item, [field]: val };
      }
      return item;
    }));
  };

  const categoryDef = CATEGORIES.find(c => c.id === selectedCat);

  return (
    <div className={`animate-${direction === 'forward' ? 'slide-in-right' : 'slide-in-left'} space-y-6`}>
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Product Specifics</h2>
          <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">Configure attributes and specifications tailored to your category.</p>
        </div>
        <div className="bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10.5px] font-mono px-3 py-1 rounded border border-brand-200 dark:border-brand-500/20 font-bold uppercase">
          {categoryDef?.name || 'Custom Item'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Predefined specifics & Custom Attribute specs */}
        <div className="lg:col-span-6 space-y-6">
          {/* Predefined Dynamic Specifics */}
          {selectedCat && selectedCat !== 'other' && categoryDef && categoryDef.specifics.length > 0 && (
            <div className="bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs space-y-4">
              <h3 className="text-[12.5px] font-bold text-ink-dark dark:text-gray-200 border-b border-gray-100 dark:border-dark-border pb-2.5 mb-1 flex items-center gap-1.5">
                <i className="ph ph-sliders text-brand-500"></i> Predefined Fields
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {categoryDef.specifics.map((field) => (
                  <div key={field.name} className="flex flex-col">
                    <label className={`${styles.inputLabel} text-[11px] font-semibold text-ink-dark dark:text-gray-200 mb-1.5`}>{field.label}</label>
                    {field.type === 'select' ? (
                      <select
                        value={categorySpecifics[field.name] || ''}
                        onChange={(e) => handleSpecificsChange(field.name, e.target.value)}
                        className={`${styles.selectInput}`}
                      >
                        <option value="">-- Choose option --</option>
                        {field.options?.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : field.type === 'date' ? (
                      <input
                        type="date"
                        value={categorySpecifics[field.name] || ''}
                        onChange={(e) => handleSpecificsChange(field.name, e.target.value)}
                        className={`${styles.textInput}`}
                      />
                    ) : (
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={categorySpecifics[field.name] || ''}
                        onChange={(e) => handleSpecificsChange(field.name, e.target.value)}
                        className={`${styles.textInput}`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Specs Builder */}
          <div className="bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-dark-border pb-2.5">
              <h3 className="text-[12.5px] font-bold text-ink-dark dark:text-gray-200 flex items-center gap-1.5">
                <i className="ph ph-plus-circle text-brand-500"></i> Dynamic Specs Builder
              </h3>
              <button 
                type="button" 
                onClick={handleAddCustomAttribute} 
                className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
              >
                <i className="ph ph-plus text-xs"></i> Add Spec
              </button>
            </div>

            {customAttributes.length === 0 ? (
              <div className="py-6 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded text-[11.5px] text-ink-muted dark:text-gray-500 font-medium">
                No custom attributes. Add specifications like depth limit, motor rating, or engine size.
              </div>
            ) : (
              <div className="space-y-3">
                {customAttributes.map((attr) => (
                  <div key={attr.id} className="flex items-center gap-3">
                    <input 
                      type="text" 
                      placeholder="Spec Label (e.g. Speed Limit)" 
                      value={attr.name}
                      onChange={(e) => handleCustomAttributeChange(attr.id, 'name', e.target.value)}
                      className={`${styles.textInput} w-1/3`}
                    />
                    <input 
                      type="text" 
                      placeholder="Spec Value (e.g. 40 knots)" 
                      value={attr.value}
                      onChange={(e) => handleCustomAttributeChange(attr.id, 'value', e.target.value)}
                      className={`${styles.textInput} flex-1`}
                    />
                    <button 
                      type="button" 
                      onClick={() => handleRemoveCustomAttribute(attr.id)} 
                      className="p-1.5 text-ink-muted hover:text-red-500 transition-colors"
                    >
                      <i className="ph ph-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Variations Builder */}
        <div className="lg:col-span-6">
          <div className="bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-dark-border">
              <div>
                <h3 className="text-[12.5px] font-bold text-ink-dark dark:text-gray-200">Product Variations</h3>
                <p className="text-[11px] text-ink-muted dark:text-gray-500 mt-0.5">Toggle variations if you sell different sizes, colors, or packs.</p>
              </div>
              <label className="flex items-center cursor-pointer relative">
                <input 
                  type="checkbox" 
                  checked={hasVariants} 
                  onChange={(e) => onHasVariantsChange(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4 bg-gray-200 dark:bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-500"></div>
              </label>
            </div>

            {hasVariants && (
              <div className="space-y-4 animate-pop-in">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-bold text-ink-dark dark:text-gray-200">Configure Option Attributes</label>
                  <button type="button" onClick={handleAddVariantAttr} className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
                    <i className="ph ph-plus"></i> Add Attribute
                  </button>
                </div>

                <div className="space-y-3">
                  {variantAttrs.map((attr) => (
                    <div key={attr.id} className="flex items-start gap-3">
                      <div className="w-1/4">
                        <input 
                          type="text" 
                          value={attr.name} 
                          placeholder="e.g. Size"
                          onChange={(e) => handleVariantNameChange(attr.id, e.target.value)}
                          className={`${styles.textInput}`}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="w-full px-2.5 py-1.5 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded flex items-center flex-wrap gap-1.5">
                          {attr.values.map((v, valIdx) => (
                            <span key={valIdx} className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-gray-200 dark:bg-[#222823] text-ink-dark dark:text-gray-200">
                              {v} 
                              <i className="ph ph-x ml-1 cursor-pointer hover:text-red-500" onClick={() => handleRemoveVariantVal(attr.id, valIdx)}></i>
                            </span>
                          ))}
                          <input 
                            type="text" 
                            placeholder="Add value + Enter" 
                            onKeyDown={(e) => handleVariantValueKeyDown(attr.id, (e.target as HTMLInputElement).value, e)}
                            className="bg-transparent text-[12px] text-ink-dark dark:text-gray-100 outline-none flex-1 ml-1 min-w-[80px] font-medium"
                          />
                        </div>
                      </div>
                      <button type="button" onClick={() => handleRemoveVariantAttr(attr.id)} className="p-1.5 text-ink-muted hover:text-red-500 transition-colors mt-1">
                        <i className="ph ph-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-wider mb-2">Matrix Combinations</h4>
                  <div className={styles.matrixTableContainer}>
                    <table className={styles.matrixTable}>
                      <thead className={styles.matrixHeader}>
                        <tr>
                          <th className="p-3">Option</th>
                          <th className="p-3">SKU</th>
                          <th className="p-3 text-right">Offset (KSh)</th>
                          <th className="p-3 text-right">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-dark-border bg-white dark:bg-[#121513]">
                        {variantCombos.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-3.5 text-center text-ink-muted dark:text-gray-500 font-medium">Add parameters to calculate matrix.</td>
                          </tr>
                        ) : (
                          variantCombos.map((combo, idx) => (
                            <tr key={idx} className={styles.matrixRow}>
                              <td className="p-3 font-semibold text-ink-dark dark:text-gray-255">{combo.name}</td>
                              <td className="p-3 font-mono text-[11px] text-brand-600 dark:text-brand-400 font-bold">{combo.sku}</td>
                              <td className="p-3 text-right">
                                <input 
                                  type="text" 
                                  value={combo.priceOffset}
                                  onChange={(e) => handleVariantMatrixChange(idx, 'priceOffset', e.target.value)}
                                  className="w-20 px-2 py-1 bg-surface-bg dark:bg-[#1A1F1B] border border-gray-250 dark:border-dark-border rounded text-[11px] text-right font-semibold font-mono outline-none"
                                />
                              </td>
                              <td className="p-3 text-right">
                                <input 
                                  type="number" 
                                  value={combo.stock}
                                  onChange={(e) => handleVariantMatrixChange(idx, 'stock', parseInt(e.target.value) || 0)}
                                  className="w-16 px-2 py-1 bg-surface-bg dark:bg-[#1A1F1B] border border-gray-250 dark:border-dark-border rounded text-[11px] text-center font-semibold font-mono outline-none"
                                />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
