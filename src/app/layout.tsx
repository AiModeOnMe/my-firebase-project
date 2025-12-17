import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { FirebaseClientProvider } from '@/firebase/client-provider';

export const metadata: Metadata = {
  title: 'DutyRoster Pro',
  description: 'AI-powered staff and examination hall duty assignment application.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased h-full">
        <FirebaseClientProvider>
          <div className="min-h-full flex flex-col">
            <header className="bg-card border-b sticky top-0 z-50">
              <div className="container mx-auto px-4">
                <div className="flex justify-between items-center h-16">
                  <Link href="/">
                    <Logo />
                  </Link>
                  <Button asChild>
                    <Link href="/create">
                      <PlusCircle className="mr-2 h-4 w-4" />
                      New Roster
                    </Link>
                  </Button>
                </div>
              </div>
            </header>
            <main className="flex-grow">
              {children}
            </main>
          </div>
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
