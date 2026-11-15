import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../core/auth/AuthContext';
import { ToastProvider } from '../components/ui/Toast';

export const metadata: Metadata = {
  title: 'MM Education Suite',
  description: 'Everything your school needs. Beautifully connected.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-warmIvory text-espresso min-h-screen">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

