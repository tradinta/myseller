'use client';

import React from 'react';

interface StepperHeaderProps {
  currentStep: number;
  selectedCat: string | null;
  onStepClick: (step: number) => void;
  styles: any;
}

export default function StepperHeader({
  currentStep,
  selectedCat,
  onStepClick,
  styles
}: StepperHeaderProps) {
  const steps = [
    { step: 1, label: 'Category', icon: 'ph-squares-four' },
    { step: 2, label: 'Details', icon: 'ph-note-pencil' },
    { step: 3, label: 'Media', icon: 'ph-image' },
    { step: 4, label: 'Specifics', icon: 'ph-sliders' },
    { step: 5, label: 'Pricing', icon: 'ph-currency-circle-dollar' },
  ];

  return (
    <div className={styles.stepperContainer}>
      <div className="max-w-5xl mx-auto">
        <div className={styles.stepperTrack}>
          
          {/* Background progress bar line */}
          <div className={styles.stepperLine}>
            <div 
              className={styles.stepperProgress} 
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />
          </div>

          {/* Stepper items */}
          {steps.map((s) => {
            const isActive = currentStep === s.step;
            const isCompleted = currentStep > s.step;
            
            return (
              <div key={s.step} className={styles.stepItem}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.step < currentStep || selectedCat) {
                      onStepClick(s.step);
                    }
                  }}
                  disabled={s.step > currentStep && !selectedCat}
                  className={`${styles.stepButton} ${isActive ? styles.stepButtonActive : ''} ${isCompleted ? styles.stepButtonCompleted : ''}`}
                >
                  {isCompleted ? (
                    <i className="ph ph-check text-sm font-bold"></i>
                  ) : (
                    <i className={`ph ${s.icon} text-base`}></i>
                  )}
                </button>
                <span className={`${styles.stepLabel} ${isActive ? styles.stepLabelActive : ''} ${isCompleted ? styles.stepLabelCompleted : ''}`}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
