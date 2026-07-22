import React from 'react';
import AuthScreen from '@/components/AuthScreen';

export const metadata = {
  title: 'Log In | Seller Dashboard',
  description: 'Sign in to access your storefront dashboard, inventory, and orders.',
};

export default function LoginPage() {
  return <AuthScreen />;
}
