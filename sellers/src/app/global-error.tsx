'use client';

import React, { useEffect } from 'react';

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Captured global system error:', error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <script src="https://unpkg.com/@phosphor-icons/web"></script>
        <style>{`
          :root {
            --bg-primary: #fcfcfc;
            --bg-card: #ffffff;
            --text-primary: #111111;
            --text-muted: #666666;
            --border-soft: #e6e6e6;
            --brand-500: #7A8C74;
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --bg-primary: #0a0a0a;
              --bg-card: #121212;
              --text-primary: #f5f5f5;
              --text-muted: #999999;
              --border-soft: #222222;
            }
          }
          body {
            margin: 0;
            padding: 0;
            background-color: var(--bg-primary);
            color: var(--text-primary);
            font-family: Inter, system-ui, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
          }
        `}</style>
      </head>
      <body>
        <div style={{
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center',
          padding: '2.5rem',
          margin: '1.5rem',
          borderRadius: '12px',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-soft)',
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

          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Critical Application Error</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '0 0 1.75rem 0', lineHeight: '1.5' }}>
            A critical system-level error occurred. The application root has crashed, but you can try to reset the environment.
          </p>

          {error.message && (
            <div style={{
              fontSize: '0.8rem',
              fontFamily: 'monospace',
              backgroundColor: 'var(--bg-primary)',
              padding: '0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--border-soft)',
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
                backgroundColor: 'var(--brand-500)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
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
                border: '1px solid var(--border-soft)',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
