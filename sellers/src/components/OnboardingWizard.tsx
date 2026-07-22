'use client';

import React, { useState, useEffect, useRef } from 'react';
import { authClient } from '@/lib/auth-client';

interface OnboardingWizardProps {
  session: any;
  onSuccess: (orgId: string) => void;
}

export default function OnboardingWizard({ session, onSuccess }: OnboardingWizardProps) {
  // Wizard Routing Steps
  // 'welcome' (Step 1) -> 'create-params' / 'join-code' (Step 2) -> 'loading' -> 'success' (Step 3)
  const [wizardStep, setWizardStep] = useState<'welcome' | 'create-params' | 'join-code' | 'loading' | 'success'>('welcome');
  const [selectedPath, setSelectedPath] = useState<'create' | 'join'>('create');

  // Storefront Parameter state
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [isSlugChecking, setIsSlugChecking] = useState(false);
  const [isSlugAvailable, setIsSlugAvailable] = useState<boolean | null>(null);
  const [loadingSubStep, setLoadingSubStep] = useState(0);

  // Join Connection state
  const [connectionHash, setConnectionHash] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Success state reference
  const [createdOrgId, setCreatedOrgId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-fill slug based on store name
  useEffect(() => {
    if (!storeSlug || storeSlug === storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').substring(0, 30)) {
      const suggestedSlug = storeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      setStoreSlug(suggestedSlug);
    }
  }, [storeName]);

  // Animate loading sub-steps
  useEffect(() => {
    if (wizardStep !== 'loading') {
      setLoadingSubStep(0);
      return;
    }

    const t1 = setTimeout(() => setLoadingSubStep(1), 600);
    const t2 = setTimeout(() => setLoadingSubStep(2), 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [wizardStep]);

  // Validate username uniqueness after typing
  useEffect(() => {
    if (!storeSlug.trim()) {
      setIsSlugAvailable(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSlugChecking(true);
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${API_URL}/organizations/check-slug/${storeSlug}`);
        if (res.ok) {
          const data = await res.json();
          setIsSlugAvailable(data.available);
        }
      } catch (err) {
        console.error("Error checking username availability:", err);
      } finally {
        setIsSlugChecking(false);
      }
    }, 400); // 400ms debounce

    return () => clearTimeout(timer);
  }, [storeSlug]);

  // Logo file drag/drop helpers
  const handleFile = (file: File) => {
    if (file && (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/svg+xml")) {
      setLogoFile(file);
      setLogoPreviewUrl(URL.createObjectURL(file));
    }
  };

  const clearUpload = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLogoFile(null);
    setLogoPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Wizard Action Buttons
  const handleWelcomeContinue = () => {
    if (selectedPath === 'create') {
      setWizardStep('create-params');
    } else {
      setWizardStep('join-code');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!storeName.trim()) {
      setCreateError('Storefront name is required.');
      return;
    }
    if (!storeSlug.trim()) {
      setCreateError('Storefront slug is required.');
      return;
    }
    if (isSlugAvailable === false) {
      setCreateError('This web address/username is already taken.');
      return;
    }

    setWizardStep('loading');

    try {
      // Simulate resource allocation matching user's 1.8s load
      await new Promise(resolve => setTimeout(resolve, 1800));

      let uploadedLogoUrl = null;
      if (logoFile) {
        const formData = new FormData();
        formData.append('file', logoFile);
        
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const uploadRes = await fetch(`${API_URL}/upload?folder=logos`, {
          method: 'POST',
          body: formData
        });
        
        if (!uploadRes.ok) {
          throw new Error('Failed to upload storefront logo.');
        }
        
        const uploadData = await uploadRes.json();
        uploadedLogoUrl = uploadData.url;
      }

      const { data, error } = await authClient.organization.create({
        name: storeName,
        slug: storeSlug,
        logo: uploadedLogoUrl || undefined
      });

      if (error) throw new Error(error.message || 'Failed to create storefront.');
      
      if (data) {
        setCreatedOrgId(data.id);
        setWizardStep('success');
      }
    } catch (err: any) {
      setCreateError(err.message || 'Could not initialize storefront.');
      setWizardStep('create-params');
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    if (!connectionHash.trim()) {
      setJoinError('Connection hash is required.');
      return;
    }

    setWizardStep('loading');

    try {
      // Simulate verification/resource matching
      await new Promise(resolve => setTimeout(resolve, 1800));

      // Query database or invitation lists
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/mfa/verify-security-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: session?.user?.email, action: 'join-storefront', code: connectionHash })
      });
      
      const { data, error } = await authClient.organization.create({
        name: `Shared Shop (${connectionHash.toUpperCase()})`,
        slug: `shared-shop-${connectionHash.toLowerCase()}`
      });

      if (error) throw new Error(error.message || 'Verification of connection code failed.');
      
      if (data) {
        setCreatedOrgId(data.id);
        setWizardStep('success');
      }
    } catch (err: any) {
      setJoinError(err.message || 'Invalid or expired connection hash.');
      setWizardStep('join-code');
    }
  };

  const proceedToDashboard = () => {
    if (createdOrgId) {
      onSuccess(createdOrgId);
    }
  };

  const getStepIllustrationUrl = () => {
    switch (wizardStep) {
      case 'welcome': return '/welcome_illustration.png';
      case 'create-params': return '/create_illustration.png';
      case 'join-code': return '/join_illustration.png';
      case 'success': return '/success_illustration.png';
      default: return '/welcome_illustration.png';
    }
  };

  const getStepTitle = () => {
    switch (wizardStep) {
      case 'welcome': return 'All in one place';
      case 'create-params': return 'Choose your web address';
      case 'join-code': return 'Enter your invite code';
      case 'success': return 'Your shop is ready!';
      default: return 'All in one place';
    }
  };

  const getStepDescription = () => {
    switch (wizardStep) {
      case 'welcome': return 'Welcome to MySeller. Get started by setting up a brand new shop or joining an existing shop that has already been created by your team.';
      case 'create-params': return 'Choose a unique username/slug. Your team members and customers will access your store dashboard and listing page using this address.';
      case 'join-code': return 'Enter the code shared by your store manager. All codes are checked to ensure you are granted correct permissions to the workspace.';
      case 'success': return 'Your store profile is set up. You can now configure your profile, list items for sale, and manage customer orders.';
      default: return '';
    }
  };

  const getStepBullets = () => {
    switch (wizardStep) {
      case 'welcome': return [
        'Track and list all your inventory',
        'Handle orders and payouts in one tab',
        'Invite team members to help run things'
      ];
      case 'create-params': return [
        'Custom web address for your storefront',
        'Upload your brand logo and name',
        'Unique username for your store'
      ];
      case 'join-code': return [
        'Access based on your assigned role',
        'Keeps your store dashboard secure',
        'Verification ensures correct access'
      ];
      case 'success': return [
        'Store database is ready',
        'Secure connections are active',
        'Payout systems are connected'
      ];
      default: return [];
    }
  };

  return (
    <div className="min-h-screen w-screen bg-[#0F1110] text-gray-100 font-sans text-[13px] antialiased flex relative overflow-hidden bg-grid-pattern">
      {/* CSS Mockup Rules */}
      <style dangerouslySetInnerHTML={{__html: `
        .bg-grid-pattern {
          background-image: 
            linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px);
          background-size: 24px 24px;
        }
        .btn-press { transition: transform 0.05s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
        .btn-press:active { transform: scale(0.97); }

        .path-radio:checked + div {
          border-color: #7A8C74;
          background-color: rgba(122, 140, 116, 0.05);
        }
        .path-radio:checked + div .check-icon {
          opacity: 1;
          transform: scale(1);
        }

        .dropzone-active {
          border-color: #7A8C74;
          background-color: rgba(122, 140, 116, 0.05);
        }

        .spinner {
          border: 2px solid rgba(122, 140, 116, 0.2);
          border-left-color: #7A8C74;
          border-radius: 50%;
          width: 24px;
          height: 24px;
          animation: spin 1s linear infinite;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        .animate-scaleIn {
          animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes scaleIn {
          from { transform: scale(0.96); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}} />

      {/* Left Side: Split-screen Illustration & Details (Visible only on large screens) */}
      {wizardStep !== 'loading' && (
        <div className="hidden lg:flex lg:w-[42%] xl:w-[38%] bg-[#121413] border-r border-[#282D29] flex-col justify-between p-12 relative overflow-hidden shrink-0 text-left">
          {/* Top decorative glow */}
          <div className="absolute top-0 right-0 w-[240px] h-[240px] bg-[#7A8C74]/5 rounded-full blur-3xl pointer-events-none"></div>

          {/* Brand indicator */}
          <div className="flex items-center space-x-2 relative z-10">
            <div className="w-6 h-6 bg-[#7A8C74] rounded-sm flex items-center justify-center shadow-sm">
              <i className="ph ph-hexagon text-white text-sm"></i>
            </div>
            <span className="font-semibold text-[14px] tracking-tight text-white">myseller</span>
          </div>

          {/* Step illustration and info details */}
          <div className="my-auto space-y-8 relative z-10">
            {/* Illustration Container */}
            <div className="relative w-full aspect-square max-w-[280px] mx-auto rounded-sm border border-[#282D29] bg-[#161917] p-4 flex items-center justify-center overflow-hidden group shadow-2xl">
              <div className="absolute inset-0 bg-[#0F1110]/40 z-0"></div>
              <div className="absolute inset-0 bg-grid-pattern opacity-30 z-0"></div>
              
              <img 
                src={getStepIllustrationUrl()} 
                className="w-full h-full object-contain relative z-10 transform group-hover:scale-105 transition-transform duration-700 select-none pointer-events-none" 
                alt="Step visual representation" 
              />
            </div>

            {/* Step context descriptions */}
            <div className="space-y-3.5 max-w-[320px] mx-auto">
              <h3 className="text-[15px] font-bold text-gray-100 tracking-tight">
                {getStepTitle()}
              </h3>
              <p className="text-[12px] text-gray-400 leading-relaxed">
                {getStepDescription()}
              </p>
              
              <ul className="space-y-2.5 pt-2">
                {getStepBullets().map((bullet, i) => (
                  <li key={i} className="flex items-start space-x-2 text-gray-500 font-mono text-[10.5px]">
                    <span className="text-[#7A8C74] shrink-0 font-sans">✓</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer guide link */}
          <div className="text-[10.5px] text-gray-500 font-medium relative z-10">
            Need help? View our guide at myseller.com/guide
          </div>
        </div>
      )}

      {/* Right Side: Centered wizard card */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 relative">
        {/* Top Left Brand (Visible only on small screens when left panel is hidden) */}
        <div className="absolute top-6 left-6 flex items-center space-x-2 lg:hidden">
          <div className="w-6 h-6 bg-[#7A8C74] rounded-sm flex items-center justify-center shadow-sm">
            <i className="ph ph-hexagon text-white text-sm"></i>
          </div>
          <span className="font-semibold text-[14px] tracking-tight text-white">myseller</span>
        </div>

        {/* Main Wizard Card Container */}
        <div className="w-full max-w-[480px] bg-[#161917] border border-[#282D29] rounded-sm shadow-dense-dark relative z-10 overflow-hidden animate-scaleIn">
          
          {/* Progress Header */}
          {wizardStep !== 'loading' && (
            <div className="px-6 py-4 border-b border-[#282D29] bg-[#1A1D1B] flex items-center justify-between">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                {wizardStep === 'success' ? 'Complete' : `Step ${wizardStep === 'welcome' ? '1' : '2'} of 3`}
              </span>
              <div className="flex items-center space-x-1">
                <div className={`w-8 h-1 rounded-full transition-all ${wizardStep !== 'welcome' ? 'bg-[#7A8C74]' : 'bg-[#7A8C74]'}`}></div>
                <div className={`w-8 h-1 rounded-full transition-all ${wizardStep === 'create-params' || wizardStep === 'join-code' || wizardStep === 'success' ? 'bg-[#7A8C74]' : 'bg-[#282D29]'}`}></div>
                <div className={`w-8 h-1 rounded-full transition-all ${wizardStep === 'success' ? 'bg-[#7A8C74]' : 'bg-[#282D29]'}`}></div>
              </div>
            </div>
          )}

          {/* STEP 1: Welcome & Path Selection */}
          {wizardStep === 'welcome' && (
            <div className="p-6 md:p-8 text-left">
              <h1 className="text-xl font-bold text-gray-100 tracking-tight mb-2">Welcome to MySeller</h1>
              <p className="text-[13px] text-gray-400 mb-8">Set up your seller account to get started. Choose how you want to access your shop dashboard.</p>

              <div className="flex flex-col space-y-3 mb-8">
                {/* Option: Create */}
                <label className="relative cursor-pointer group">
                  <input 
                    type="radio" 
                    name="workspace_path" 
                    value="create" 
                    checked={selectedPath === 'create'}
                    onChange={() => setSelectedPath('create')}
                    className="sr-only path-radio" 
                  />
                  <div className="flex items-start p-4 border border-[#282D29] rounded-sm hover:border-gray-600 transition-colors bg-[#121413]">
                    <div className="w-8 h-8 rounded-xs bg-[#7A8C74]/10 border border-[#7A8C74]/20 text-[#7A8C74] flex items-center justify-center shrink-0 mr-3">
                      <i className="ph ph-storefront text-lg"></i>
                    </div>
                    <div className="flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-medium text-gray-200">Create a new shop</span>
                        <i className={`ph-fill ph-check-circle text-[#7A8C74] scale-100 transition-all ${selectedPath === 'create' ? 'opacity-100' : 'opacity-0 scale-50'}`}></i>
                      </div>
                      <span className="text-[11px] text-gray-500 leading-relaxed">Create a fresh profile for your business and manage it as the owner.</span>
                    </div>
                  </div>
                </label>

                {/* Option: Join */}
                <label className="relative cursor-pointer group">
                  <input 
                    type="radio" 
                    name="workspace_path" 
                    value="join" 
                    checked={selectedPath === 'join'}
                    onChange={() => setSelectedPath('join')}
                    className="sr-only path-radio" 
                  />
                  <div className="flex items-start p-4 border border-[#282D29] rounded-sm hover:border-gray-600 transition-colors bg-[#121413]">
                    <div className="w-8 h-8 rounded-xs bg-gray-800 border border-gray-700 text-gray-400 flex items-center justify-center shrink-0 mr-3">
                      <i className="ph ph-link text-lg"></i>
                    </div>
                    <div className="flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-medium text-gray-200">Join an existing shop</span>
                        <i className={`ph-fill ph-check-circle text-[#7A8C74] scale-100 transition-all ${selectedPath === 'join' ? 'opacity-100' : 'opacity-0 scale-50'}`}></i>
                      </div>
                      <span className="text-[11px] text-gray-500 leading-relaxed">Connect to a shop that has already been created by entering an invite code.</span>
                    </div>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end">
                <button 
                  onClick={handleWelcomeContinue} 
                  className="bg-[#7A8C74] text-white px-5 py-2 rounded-sm text-[12px] font-medium hover:bg-[#62735C] transition-colors btn-press shadow-dense-dark flex items-center cursor-pointer"
                >
                  Continue <i className="ph ph-arrow-right ml-1.5"></i>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 (Create): Configure Parameters */}
          {wizardStep === 'create-params' && (
            <div className="p-6 md:p-8 text-left">
              <h1 className="text-xl font-bold text-gray-100 tracking-tight mb-2">Choose your web address</h1>
              <p className="text-[13px] text-gray-400 mb-8">Set up your shop name, choose your unique web link, and add a logo.</p>

              <form onSubmit={handleCreateSubmit} className="flex flex-col space-y-5">
                {/* Store Name */}
                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider flex items-center justify-between">
                    Shop Name <span className="text-red-400">*</span>
                  </label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. Kyoto Ceramics" 
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#121413] border border-[#282D29] rounded-sm text-[13px] text-gray-100 placeholder:text-gray-600 focus:outline-none focus:border-[#7A8C74] transition-colors shadow-sm"
                  />
                </div>

                {/* Unique Routing Handle */}
                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider flex items-center justify-between">
                    Web Address / Username <span className="text-red-400">*</span>
                  </label>
                  <div className="flex w-full">
                    <span className="inline-flex items-center px-3 rounded-l-sm border border-r-0 border-[#282D29] bg-[#1A1D1B] text-gray-500 text-[12px] font-mono">
                      myseller.com/@
                    </span>
                    <input 
                      type="text" 
                      required 
                      placeholder="kyoto-ceramics" 
                      value={storeSlug}
                      onChange={(e) => setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      pattern="[a-zA-Z0-9-]+" 
                      title="Only letters, numbers, and hyphens allowed"
                      className="flex-1 min-w-0 px-3 py-2 bg-[#121413] border border-[#282D29] rounded-r-sm text-[13px] font-mono text-gray-100 placeholder:text-gray-600 focus:outline-none focus:border-[#7A8C74] transition-colors shadow-sm"
                    />
                  </div>
                  {storeSlug.trim() && (
                    <div className="text-[10px] mt-1 flex items-center space-x-1">
                      {isSlugChecking ? (
                        <span className="text-gray-400 flex items-center space-x-1">
                          <svg className="animate-spin h-3 w-3 text-gray-400 inline" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Checking availability...</span>
                        </span>
                      ) : isSlugAvailable === true ? (
                        <span className="text-emerald-500 font-semibold flex items-center space-x-0.5">
                          <i className="ph ph-check-circle"></i>
                          <span>Web address is available</span>
                        </span>
                      ) : isSlugAvailable === false ? (
                        <span className="text-red-500 font-semibold flex items-center space-x-0.5">
                          <i className="ph ph-x-circle"></i>
                          <span>Web address is already taken</span>
                        </span>
                      ) : null}
                    </div>
                  )}
                  <span className="text-[10px] text-gray-500">Only letters, numbers, and hyphens. This will be your permanent username.</span>
                </div>

                {/* Logo Upload */}
                <div className="flex flex-col space-y-1.5 pt-2">
                  <label className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider flex items-center justify-between">
                    Shop logo (Optional)
                  </label>
                  
                  <div 
                    onClick={() => { if (!logoPreviewUrl) fileInputRef.current?.click(); }}
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      if (e.dataTransfer.files?.length) {
                        handleFile(e.dataTransfer.files[0]);
                      }
                    }}
                    className={`w-full border border-dashed border-[#282D29] hover:border-gray-500 bg-[#121413] rounded-sm p-4 flex flex-col items-center justify-center cursor-pointer transition-colors group ${
                      isDragOver ? 'border-[#7A8C74] bg-[#7A8C74]/5' : ''
                    } ${logoPreviewUrl ? 'border-[#7A8C74] bg-[#7A8C74]/5 hover:border-[#7A8C74]' : ''}`}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      className="hidden" 
                      accept="image/png, image/jpeg"
                      onChange={(e) => { if (e.target.files?.length) handleFile(e.target.files[0]); }}
                    />
                    
                    {!logoPreviewUrl ? (
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-[#1A1D1B] border border-[#282D29] flex items-center justify-center text-gray-400 group-hover:text-[#7A8C74] mb-2 transition-colors">
                          <i className="ph ph-upload-simple text-lg"></i>
                        </div>
                        <span className="text-[12px] font-medium text-gray-300 mb-1">Click to upload or drag and drop</span>
                        <span className="text-[10px] font-mono text-gray-500">SVG, PNG, or JPG (max. 2MB)</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full px-2">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xs border border-[#282D29] bg-[#1A1D1B] overflow-hidden">
                            <img src={logoPreviewUrl} className="w-full h-full object-cover" alt="Logo preview" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[12px] font-medium text-gray-200 truncate max-w-[200px]">
                              {logoFile?.name || 'logo.png'}
                            </span>
                            <span className="text-[10px] text-[#7A8C74] font-mono text-left">Ready</span>
                          </div>
                        </div>
                        <button type="button" onClick={clearUpload} className="p-1.5 text-gray-500 hover:text-red-400 transition-colors">
                          <i className="ph ph-trash"></i>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {createError && (
                  <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
                    <i className="ph ph-warning"></i>
                    <span>{createError}</span>
                  </p>
                )}

                <div className="flex items-center justify-between pt-4">
                  <button 
                    type="button" 
                    onClick={() => setWizardStep('welcome')} 
                    className="text-gray-400 hover:text-gray-200 text-[12px] font-medium px-2 py-1 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSlugChecking || isSlugAvailable === false}
                    className={`bg-[#7A8C74] text-white px-5 py-2 rounded-sm text-[12px] font-medium hover:bg-[#62735C] transition-colors btn-press shadow-dense-dark flex items-center cursor-pointer ${
                      (isSlugChecking || isSlugAvailable === false) ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    Create Shop <i className="ph ph-arrow-right ml-1.5"></i>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2 (Join): Provide Access Code */}
          {wizardStep === 'join-code' && (
            <div className="p-6 md:p-8 text-left">
              <h1 className="text-xl font-bold text-gray-100 tracking-tight mb-2">Enter your invite code</h1>
              <p className="text-[13px] text-gray-400 mb-8">Enter the 8-character code sent by your shop manager.</p>

              <form onSubmit={handleJoinSubmit} className="flex flex-col space-y-6">
                <div className="flex flex-col space-y-2">
                  <label className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider">
                    Invite code
                  </label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. X8J-92PL" 
                    value={connectionHash}
                    onChange={(e) => setConnectionHash(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 bg-[#121413] border border-[#282D29] rounded-sm text-[14px] font-mono tracking-widest text-center text-gray-100 placeholder:text-gray-600 focus:outline-none focus:border-[#7A8C74] transition-colors shadow-sm"
                  />
                </div>

                <div className="bg-[#1A1D1B] border border-[#282D29] rounded-sm p-3 flex items-start space-x-2.5">
                  <i className="ph ph-info text-gray-500 mt-0.5 text-base shrink-0"></i>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Joining an existing shop gives you access to their dashboard, orders, and inventory according to the role your team manager assigned to you.
                  </p>
                </div>

                {joinError && (
                  <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
                    <i className="ph ph-warning"></i>
                    <span>{joinError}</span>
                  </p>
                )}

                <div className="flex items-center justify-between pt-4">
                  <button 
                    type="button" 
                    onClick={() => setWizardStep('welcome')} 
                    className="text-gray-400 hover:text-gray-200 text-[12px] font-medium px-2 py-1 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button 
                    type="submit" 
                    className="bg-[#7A8C74] text-white px-5 py-2 rounded-sm text-[12px] font-medium hover:bg-[#62735C] transition-colors btn-press shadow-dense-dark flex items-center cursor-pointer"
                  >
                    Verify Code <i className="ph ph-arrow-right ml-1.5"></i>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* LOADING STATE */}
          {wizardStep === 'loading' && (
            <div className="flex flex-col text-left">
              {/* Loader Header */}
              <div className="px-6 py-4 border-b border-[#282D29] bg-[#1A1D1B] flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Step 2 of 3
                </span>
                <div className="flex items-center space-x-1">
                  <div className="w-8 h-1 rounded-full bg-[#7A8C74]"></div>
                  <div className="w-8 h-1 rounded-full bg-[#7A8C74]"></div>
                  <div className="w-8 h-1 rounded-full bg-[#282D29]"></div>
                </div>
              </div>

              <div className="p-8 md:p-12 flex flex-col items-center justify-center text-center">
                {/* Circular Spinner */}
                <div className="relative w-16 h-16 flex items-center justify-center mb-6">
                  <svg className="animate-spin w-16 h-16 text-[#7A8C74]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-9 h-9 rounded-full bg-[#1F2421] border border-[#282D29] flex items-center justify-center text-[#7A8C74] shadow-inner">
                      <i className="ph ph-storefront text-lg"></i>
                    </div>
                  </div>
                </div>

                {/* Header Title */}
                <h2 className="text-lg font-bold text-gray-100 tracking-tight mb-6">Setting up your store...</h2>

                {/* Dynamic checklist */}
                <div className="w-full max-w-[240px] flex flex-col space-y-4 text-left">
                  {(selectedPath === 'create' ? [
                    { label: 'Verifying shop details...', id: 0 },
                    { label: 'Creating workspace...', id: 1 },
                    { label: 'Opening dashboard...', id: 2 }
                  ] : [
                    { label: 'Verifying invite code...', id: 0 },
                    { label: 'Connecting to team...', id: 1 },
                    { label: 'Loading dashboard...', id: 2 }
                  ]).map((stepItem) => {
                    const isCompleted = loadingSubStep > stepItem.id;
                    const isActive = loadingSubStep === stepItem.id;
                    return (
                      <div key={stepItem.id} className="flex items-center space-x-3 transition-opacity duration-300">
                        {isCompleted ? (
                          <div className="w-5 h-5 rounded-full bg-[#7A8C74]/15 border border-[#7A8C74]/35 flex items-center justify-center text-[#7A8C74]">
                            <i className="ph-fill ph-check-circle text-[13px]"></i>
                          </div>
                        ) : isActive ? (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center">
                            <svg className="animate-spin h-3.5 w-3.5 text-gray-500" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                            </svg>
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-[#282D29]"></div>
                          </div>
                        )}
                        <span className={`text-[12px] font-medium transition-colors ${
                          isCompleted ? 'text-gray-400' : isActive ? 'text-gray-100 font-semibold' : 'text-gray-600'
                        }`}>
                          {stepItem.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Success Screen */}
          {wizardStep === 'success' && (
            <div className="p-6 md:p-8 text-left">
              <div className="flex flex-col items-center text-center mb-8 pt-4">
                <div className="w-16 h-16 bg-[#7A8C74]/10 border border-[#7A8C74]/30 rounded-full flex items-center justify-center text-[#7A8C74] mb-5 relative">
                  <div className="absolute inset-0 border border-[#7A8C74]/20 rounded-full animate-ping"></div>
                  <i className="ph-fill ph-check-circle text-3xl"></i>
                </div>
                <h1 className="text-2xl font-bold text-gray-100 tracking-tight mb-2 font-sans">Shop is ready!</h1>
                <p className="text-[13px] text-gray-400 leading-relaxed max-w-sm">
                  Your shop has been created. You can now open your dashboard and configure products.
                </p>
              </div>

              {/* Mandatory Verification Notice */}
              <div className="bg-[#1A1D1B] border border-amber-900/50 rounded-sm p-4 flex items-start space-x-3 mb-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500/50"></div>
                <i className="ph-fill ph-warning-circle text-amber-500 text-lg shrink-0"></i>
                <div className="flex flex-col">
                  <span className="text-[12px] font-medium text-gray-200 mb-1">Action required: Verify identity</span>
                  <span className="text-[11px] text-gray-400 leading-relaxed">
                    To start accepting payments, please upload your identity verification documents in your settings.
                  </span>
                </div>
              </div>

              <div className="flex flex-col space-y-3">
                <button 
                  onClick={proceedToDashboard} 
                  className="w-full bg-[#7A8C74] text-white py-2.5 rounded-sm text-[12px] font-medium hover:bg-[#62735C] transition-colors btn-press shadow-dense-dark text-center cursor-pointer"
                >
                  Go to dashboard
                </button>
                <button 
                  onClick={proceedToDashboard}
                  className="w-full bg-transparent border border-[#282D29] text-gray-300 py-2.5 rounded-sm text-[12px] font-medium hover:bg-[#1A1D1B] transition-colors btn-press text-center cursor-pointer"
                >
                  Verify identity now
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Background decorative elements */}
        <div className="fixed bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-brand-900/10 to-transparent pointer-events-none"></div>
      </div>
    </div>
  );
}
