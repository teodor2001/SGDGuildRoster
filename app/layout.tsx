import 'bootstrap/dist/css/bootstrap.min.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import ThemeToggle from '../components/ThemeToggle'; 

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MJs Personal Admin Dashboard',
  description: 'Wizard101 Guild Roster',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}