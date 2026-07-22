import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import countiesData from '@/lib/counties.json';

export default function AddressesTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [addresses, setAddresses] = useState<any[]>([]);
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Wizard Step State: 1 = Explanation, 2 = Form details, 3 = Success or Error
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardError, setWizardError] = useState<string | null>(null);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'address' | 'card';
    id?: string;
    cardBrand?: string;
    cardLast4?: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Form states
  const [county, setCounty] = useState('');
  const [town, setTown] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAddressesAndCards = async () => {
    if (!userId) return;
    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const [addrRes, cardsRes] = await Promise.all([
        fetch(`${API_URL}/products/addresses?userId=${userId}&t=${Date.now()}`, { cache: 'no-store' }),
        fetch(`${API_URL}/products/user/payment-cards?userId=${userId}&t=${Date.now()}`, { cache: 'no-store' })
      ]);

      if (!addrRes.ok) {
        throw new Error(`Failed to load shipping addresses (Status ${addrRes.status})`);
      }
      if (!cardsRes.ok) {
        throw new Error(`Failed to load payment methods (Status ${cardsRes.status})`);
      }

      const addrText = await addrRes.text();
      const cardsText = await cardsRes.text();

      if (addrText.trim()) {
        setAddresses(JSON.parse(addrText));
      } else {
        setAddresses([]);
      }
      if (cardsText.trim()) {
        setCards(JSON.parse(cardsText));
      } else {
        setCards([]);
      }
      
      setError(null);
    } catch (err: any) {
      console.error('Failed to load addresses or cards:', err);
      setError(err.message || 'An unexpected error occurred while loading profile settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchAddressesAndCards();
    }
  }, [userId]);

  const handleDeleteAddressClick = (id: string) => {
    setDeleteError(null);
    setDeleteTarget({ type: 'address', id });
  };

  const handleDeleteCardClick = (brand: string, last4: string) => {
    setDeleteError(null);
    setDeleteTarget({ type: 'card', cardBrand: brand, cardLast4: last4 });
  };

  const handleConfirmDelete = async () => {
    if (!userId || !deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      if (deleteTarget.type === 'address') {
        const res = await fetch(`${API_URL}/products/addresses/${deleteTarget.id}?userId=${userId}`, {
          method: 'DELETE'
        });

        if (res.ok) {
          fetchAddressesAndCards();
          setDeleteTarget(null);
        } else {
          const data = await res.json().catch(() => ({}));
          setDeleteError(data.message || 'Failed to delete address');
        }
      } else if (deleteTarget.type === 'card') {
        const res = await fetch(
          `${API_URL}/products/user/payment-cards?userId=${userId}&brand=${deleteTarget.cardBrand}&last4=${deleteTarget.cardLast4}`,
          { method: 'DELETE' }
        );

        if (res.ok) {
          fetchAddressesAndCards();
          setDeleteTarget(null);
        } else {
          const data = await res.json().catch(() => ({}));
          setDeleteError(data.message || 'Failed to delete payment card');
        }
      }
    } catch (err: any) {
      console.error('Failed to delete:', err);
      setDeleteError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    if (!userId) return;

    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const res = await fetch(`${API_URL}/products/addresses/${id}/default?userId=${userId}`, {
        method: 'PUT'
      });

      if (res.ok) {
        fetchAddressesAndCards();
      } else {
        alert('Failed to set default address');
      }
    } catch (err) {
      console.error('Failed to set default address:', err);
    }
  };

  const handleAddAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!county || !town || !streetAddress) {
      setWizardError('Please fill all fields');
      return;
    }

    if (addresses.length >= 10) {
      setWizardError('You can save up to 10 addresses only.');
      return;
    }

    setIsSubmitting(true);
    setWizardError(null);

    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const res = await fetch(`${API_URL}/products/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          county,
          town,
          address: streetAddress,
          isDefault
        })
      });

      if (res.ok) {
        setWizardStep(3); // Success Screen
        fetchAddressesAndCards();
      } else {
        const errorData = await res.json();
        setWizardError(errorData.message || 'Failed to save address');
        setWizardStep(3); // Go to step 3 to display failure state
      }
    } catch (err: any) {
      console.error('Failed to save address:', err);
      setWizardError(err.message || 'An unexpected error occurred.');
      setWizardStep(3);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openWizardModal = () => {
    if (addresses.length >= 10) {
      alert('You can save up to 10 addresses only.');
      return;
    }
    setCounty('');
    setTown('');
    setStreetAddress('');
    setIsDefault(false);
    setWizardError(null);
    setWizardStep(1);
    setShowAddForm(true);
  };

  const countyObject = countiesData.find(c => c.name === county);
  const townsList = countyObject ? countyObject.towns : [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-1/3 bg-gray-200 dark:bg-dark-border rounded-xs animate-pulse"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-32 bg-gray-250 dark:bg-dark-card rounded-sm animate-pulse"></div>
          <div className="h-32 bg-gray-250 dark:bg-dark-card rounded-sm animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-sm text-center flex flex-col items-center justify-center max-w-xl mx-auto shadow-sm">
        <i className="ph ph-warning-octagon text-3xl text-red-650 dark:text-red-400 mb-3"></i>
        <h3 className="text-[14px] font-bold text-red-650 dark:text-red-400 mb-1">Failed to Load Addresses</h3>
        <p className="text-[13px] text-ink-base dark:text-gray-400 mb-5 leading-relaxed">{error}</p>
        <button 
          onClick={() => {
            setLoading(true);
            fetchAddressesAndCards();
          }}
          className="px-5 py-2.5 bg-red-650 hover:bg-red-750 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Shipping Addresses Section */}
      <div className="mb-10 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100">Shipping Addresses</h2>
          <button 
            onClick={openWizardModal}
            className="text-[12px] font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors btn-press flex items-center"
          >
            <i className="ph ph-plus mr-1"></i> Add New Address
          </button>
        </div>

        {addresses.length === 0 ? (
          <div className="p-8 border border-dashed border-gray-300 dark:border-dark-border/80 rounded-sm text-center flex flex-col items-center justify-center bg-white dark:bg-dark-card shadow-sm">
            <i className="ph ph-map-pin text-3xl text-ink-muted mb-2"></i>
            <p className="text-[13px] text-ink-base dark:text-gray-400 mb-3">No saved addresses found. Addresses used during checkout are saved automatically.</p>
            <button 
              onClick={openWizardModal}
              className="px-4 py-2 bg-brand-500 text-white rounded-sm text-[12px] font-semibold hover:bg-brand-600 transition-colors"
            >
              Add Address
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div 
                key={addr.id}
                className={`p-5 bg-white dark:bg-dark-card border rounded-sm relative overflow-hidden group shadow-sm hover:shadow-dense dark:hover:shadow-dense-dark transition-all ${addr.isDefault ? 'border-brand-300 dark:border-brand-500/30' : 'border-gray-200 dark:border-dark-border'}`}
              >
                <div className="absolute top-0 right-0 p-3 flex space-x-2">
                  <button 
                    onClick={() => handleDeleteAddressClick(addr.id)}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-muted hover:text-red-500 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                    title="Delete Address"
                  >
                    <i className="ph ph-trash text-sm"></i>
                  </button>
                </div>
                <div className="flex items-center space-x-2 mb-3">
                  {addr.isDefault && (
                    <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-brand-200 dark:border-brand-500/30">Default</span>
                  )}
                  <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">{addr.county} County</span>
                </div>
                <h4 className="text-[14px] font-bold text-ink-dark dark:text-gray-100 mb-1">{session?.user?.name}</h4>
                <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed mb-3">
                  County: {addr.county}<br/>
                  Town/City: {addr.town}<br/>
                  Address: {addr.address}
                </p>
                {!addr.isDefault && (
                  <div className="mt-4 border-t border-gray-100 dark:border-dark-border pt-3">
                    <button 
                      onClick={() => handleSetDefault(addr.id)}
                      className="text-[12px] font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 transition-colors cursor-pointer"
                    >
                      Set as Default
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Methods Section */}
      <div className="animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100">Payment Cards</h2>
        </div>

        {cards.length === 0 ? (
          <div className="p-8 border border-dashed border-gray-250 dark:border-dark-border/80 rounded-sm text-center bg-white dark:bg-dark-card shadow-sm">
            <i className="ph ph-credit-card text-3xl text-ink-muted mb-2"></i>
            <p className="text-[13px] text-ink-base dark:text-gray-400">
              No saved payment cards. Your cards will automatically be listed here after a successful purchase.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cards.map((card, idx) => (
              <div 
                key={idx}
                className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm relative overflow-hidden group shadow-sm hover:shadow-dense dark:hover:shadow-dense-dark transition-all flex flex-col justify-between h-full"
              >
                <div className="absolute top-0 right-0 p-3 flex space-x-2">
                  <button 
                    onClick={() => handleDeleteCardClick(card.brand, card.last4)}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-muted hover:text-red-500 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                    title="Delete Card"
                  >
                    <i className="ph ph-trash text-sm"></i>
                  </button>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-4 pr-10">
                    <div className="flex items-center space-x-2">
                      <div className="w-10 h-6 bg-white border border-gray-200 rounded-sm flex items-center justify-center p-1 font-bold text-[9px] uppercase tracking-wider text-brand-700">
                        {card.brand}
                      </div>
                      <span className="font-semibold text-ink-dark dark:text-gray-200 text-[14px] capitalize">{card.brand}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4 mb-2">
                    <span className="font-mono text-ink-dark dark:text-gray-100 tracking-[0.2em] text-[15px]">
                      •••• •••• •••• {card.last4}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted dark:text-gray-500">
                    <span>Used on: {new Date(card.createdAt).toLocaleDateString()}</span>
                    <span>{session?.user?.name}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Address Wizard Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-dark-card w-full max-w-[480px] rounded-sm shadow-2xl p-6 border border-gray-200 dark:border-dark-border animate-fade-in flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border pb-3 mb-4">
              <h3 className="font-bold text-[13px] text-ink-dark dark:text-gray-100 uppercase tracking-wider font-mono">
                Add Shipping Location
              </h3>
              <button 
                onClick={() => setShowAddForm(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-dark-hover text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 transition-colors btn-press"
              >
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            {/* Step Indicators */}
            <div className="flex items-center justify-between mb-6 text-[10px] font-mono text-ink-muted uppercase tracking-wider">
              <div className={`flex items-center gap-1.5 ${wizardStep === 1 ? 'text-brand-500 font-bold' : ''}`}>
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] border ${wizardStep === 1 ? 'border-brand-500 bg-brand-500/10' : 'border-gray-300'}`}>1</span>
                <span>Explain</span>
              </div>
              <div className="h-[1px] flex-1 bg-gray-200 dark:bg-dark-border mx-3"></div>
              <div className={`flex items-center gap-1.5 ${wizardStep === 2 ? 'text-brand-500 font-bold' : ''}`}>
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] border ${wizardStep === 2 ? 'border-brand-500 bg-brand-500/10' : 'border-gray-300'}`}>2</span>
                <span>Details</span>
              </div>
              <div className="h-[1px] flex-1 bg-gray-200 dark:bg-dark-border mx-3"></div>
              <div className={`flex items-center gap-1.5 ${wizardStep === 3 ? 'text-brand-500 font-bold' : ''}`}>
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] border ${wizardStep === 3 ? 'border-brand-500 bg-brand-500/10' : 'border-gray-300'}`}>3</span>
                <span>Confirm</span>
              </div>
            </div>

            {/* Step 1: Explain */}
            {wizardStep === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-1">
                  <i className="ph ph-shield-check text-2xl"></i>
                </div>
                <h4 className="text-[14px] font-bold text-ink-dark dark:text-gray-150">Secure & Simplified Deliveries</h4>
                <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed">
                  Saving your shipping addresses helps speed up your future checkout attempts. Instead of entering your county, town, and street instructions every time, you can instantly select a pre-saved profile location.
                </p>
                <ul className="text-[11.5px] text-ink-muted dark:text-gray-450 space-y-2 list-disc list-inside">
                  <li>Store up to 10 shipping addresses (e.g. Home, Office, Studio).</li>
                  <li>Easily toggle any location as your default shipping location.</li>
                  <li>Encrypt and sync addresses safely with your authenticated workspace profile.</li>
                </ul>

                <div className="flex justify-end pt-4 border-t border-gray-150 dark:border-dark-border/40 mt-6">
                  <button 
                    onClick={() => setWizardStep(2)}
                    className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press flex items-center gap-1"
                  >
                    Continue <i className="ph ph-arrow-right"></i>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Form Details */}
            {wizardStep === 2 && (
              <form onSubmit={handleAddAddressSubmit} className="space-y-4 text-[12px] animate-fade-in">
                {wizardError && (
                  <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-650 dark:text-red-400 text-[11.5px] font-medium rounded-xs">
                    {wizardError}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-ink-muted dark:text-gray-400 mb-1.5 uppercase tracking-wide">County</label>
                  <select 
                    required
                    value={county}
                    onChange={(e) => {
                      setCounty(e.target.value);
                      setTown('');
                    }}
                    className="w-full bg-surface-bg dark:bg-dark-bg border border-gray-200 dark:border-dark-border focus:border-brand-500 focus:outline-none p-2.5 rounded-sm text-ink-dark dark:text-gray-100"
                  >
                    <option value="">Select County</option>
                    {countiesData.map(c => (
                      <option key={c.code} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink-muted dark:text-gray-400 mb-1.5 uppercase tracking-wide">Town</label>
                  <select 
                    required
                    disabled={!county}
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    className="w-full bg-surface-bg dark:bg-dark-bg border border-gray-200 dark:border-dark-border focus:border-brand-500 focus:outline-none p-2.5 rounded-sm text-ink-dark dark:text-gray-100 disabled:opacity-50"
                  >
                    <option value="">Select Town</option>
                    {townsList.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink-muted dark:text-gray-400 mb-1.5 uppercase tracking-wide">Street Address / Apartment / Office</label>
                  <input 
                    type="text" 
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    className="w-full bg-surface-bg dark:bg-dark-bg border border-gray-200 dark:border-dark-border focus:border-brand-500 focus:outline-none p-2.5 rounded-sm text-ink-dark dark:text-gray-100" 
                    placeholder="e.g. Kilimani Area, Wood Avenue Apt 4B"
                  />
                </div>

                <div className="flex items-center gap-2 py-1">
                  <input 
                    type="checkbox"
                    id="isDefault"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="text-brand-500"
                  />
                  <label htmlFor="isDefault" className="text-ink-dark dark:text-gray-200 font-semibold cursor-pointer">
                    Set as default shipping address
                  </label>
                </div>

                <div className="flex justify-between pt-4 border-t border-gray-150 dark:border-dark-border/40 mt-6">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-4 py-2 border border-gray-250 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm text-[12px] font-medium text-ink-base dark:text-gray-300 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press flex items-center gap-1.5"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Address'}
                  </button>
                </div>
              </form>
            )}

            {/* Step 3: Success or Error Screen */}
            {wizardStep === 3 && (
              <div className="text-center py-4 space-y-4 animate-fade-in">
                {wizardError ? (
                  <>
                    <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-500/10 text-red-650 dark:text-red-400 flex items-center justify-center mx-auto mb-2">
                      <i className="ph ph-x-circle text-3xl"></i>
                    </div>
                    <h4 className="text-[14px] font-bold text-red-650 dark:text-red-400">Failed to Save Address</h4>
                    <p className="text-[12px] text-ink-muted dark:text-gray-400 max-w-xs mx-auto leading-relaxed">
                      {wizardError}
                    </p>
                    <div className="flex justify-center gap-3 pt-6">
                      <button
                        onClick={() => {
                          setWizardError(null);
                          setWizardStep(2);
                        }}
                        className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-sm text-[12px] font-semibold transition-colors"
                      >
                        Try Again
                      </button>
                      <button
                        onClick={() => setShowAddForm(false)}
                        className="px-5 py-2 border border-gray-250 dark:border-dark-border hover:bg-gray-50 rounded-sm text-[12px] font-medium text-ink-base dark:text-gray-300 transition-colors"
                      >
                        Close
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 flex items-center justify-center mx-auto mb-2">
                      <i className="ph ph-check-circle text-3xl animate-bounce"></i>
                    </div>
                    <h4 className="text-[14px] font-bold text-ink-dark dark:text-gray-100">Address Saved Successfully</h4>
                    <p className="text-[12px] text-ink-muted dark:text-gray-400 max-w-xs mx-auto leading-relaxed">
                      Your new shipping address in <span className="font-semibold text-ink-dark dark:text-gray-200">{county} County ({town})</span> has been added to your profile ledger.
                    </p>
                    <div className="p-3.5 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-150 dark:border-dark-border/60 rounded-sm text-[11.5px] max-w-xs mx-auto text-left font-mono">
                      <div className="text-ink-dark dark:text-gray-250 font-bold mb-1">{session?.user?.name}</div>
                      <div className="text-ink-muted dark:text-gray-400">{streetAddress}</div>
                      <div className="text-ink-muted dark:text-gray-400">{town}, {county} County</div>
                    </div>
                    <div className="pt-6">
                      <button
                        onClick={() => setShowAddForm(false)}
                        className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-sm text-[12px] font-semibold transition-colors shadow-sm btn-press"
                      >
                        Finish
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-dark-card w-full max-w-[400px] rounded-sm shadow-2xl p-6 border border-gray-200 dark:border-dark-border animate-fade-in flex flex-col">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
                <i className="ph ph-warning-octagon text-2xl"></i>
              </div>
              <h3 className="text-[14px] font-bold text-ink-dark dark:text-gray-150 uppercase tracking-wider font-mono mb-2">
                Delete {deleteTarget.type === 'address' ? 'Address' : 'Payment Method'}
              </h3>
              <p className="text-[12.5px] text-ink-base dark:text-gray-400 leading-relaxed mb-4">
                {deleteTarget.type === 'address' 
                  ? 'Are you sure you want to delete this shipping address? This address will be removed from your profile.'
                  : `Are you sure you want to delete the saved ${deleteTarget.cardBrand} card ending in ${deleteTarget.cardLast4}?`
                }
              </p>
              
              {deleteError && (
                <div className="w-full p-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-650 dark:text-red-400 text-[11px] font-medium rounded-xs mb-4">
                  {deleteError}
                </div>
              )}

              <div className="flex gap-3 w-full mt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 py-2 border border-gray-250 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm text-[12px] font-medium text-ink-base dark:text-gray-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press flex items-center justify-center gap-1 cursor-pointer"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
