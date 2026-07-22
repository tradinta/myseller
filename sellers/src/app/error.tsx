'use client';

import React, { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Captured dashboard error:', error);
  }, [error]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 1,
      padding: '2rem',
      backgroundColor: 'var(--bg-primary, #fcfcfc)',
      color: 'var(--text-primary, #111111)',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <div style={{
        maxWidth: '500px',
        width: '100%',
        textAlign: 'center',
        padding: '2.5rem',
        borderRadius: '12px',
        backgroundColor: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border-soft, #e6e6e6)',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'rgba(239, 68, 68, 0.08)',
          color: '#ef4444',
          fontSize: '1.75rem',
          marginBottom: '1.25rem'
        }}>
          <i className="ph ph-warning-octagon"></i>
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Something went wrong</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted, #666666)', margin: '0 0 1.75rem 0', lineHeight: '1.5' }}>
          An error occurred in this view. The system logged the action, and you can try recovering or reloading.
        </p>

        {error.message && (
          <div style={{
            fontSize: '0.8rem',
            fontFamily: 'monospace',
            backgroundColor: 'var(--bg-soft, #f7f7f7)',
            padding: '0.75rem',
            borderRadius: '6px',
            border: '1px solid var(--border-soft, #e6e6e6)',
            color: '#ef4444',
            textAlign: 'left',
            marginBottom: '1.75rem',
            overflowX: 'auto',
            maxHeight: '120px'
          }}>
            {error.message}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => reset()}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              fontSize: '0.9rem',
              fontWeight: 600,
              backgroundColor: '#7A8C74',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
          >
            Try Again
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              fontSize: '0.9rem',
              fontWeight: 600,
              backgroundColor: 'transparent',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-soft, #e6e6e6)',
              borderRadius: '6px',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
          >
            Reload Page
          </button>
        </div>
      </div>
    </div>
  );
}
