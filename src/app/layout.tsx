import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { getServerT } from '@/lib/i18n/server';

export const metadata: Metadata = {
  title: 'Noviplan',
  description: 'Noviplan'
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale } = await getServerT();

  return (
    <html lang={locale}>
      <body>
        <Providers initialLocale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
