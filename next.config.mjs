/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  // The invoice PDF reads the bundled Arabic font from disk.
  outputFileTracingIncludes: { '/api/invoices/[id]/pdf': ['./src/assets/fonts/**'] },
};
export default nextConfig;
