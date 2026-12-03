import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NexusOS | Multi-Tenant Client & Billing Portal',
  description: 'Multi-tenant SaaS portal with RBAC, SHA-256 hashed API keys, PDF invoices and EN/AR/DE i18n.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
