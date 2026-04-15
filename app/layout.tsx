import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import { AuthProvider } from './providers';

export const metadata: Metadata = {
  title: 'Unified Marketing Platform',
  description: 'AI-powered marketing automation with multi-LLM hot-swap, social media posting, voice war room, and CRM attribution.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AuthProvider>
          <Header />
          <Sidebar />
          <main className="ml-64 pt-16 min-h-screen transition-all duration-300">
            <div className="p-6">
              {children}
            </div>
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}