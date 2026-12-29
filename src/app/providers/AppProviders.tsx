import * as React from 'react';
import { Toaster } from 'sonner';
import { QueryProvider } from './QueryProvider';
import { AuthProvider } from './AuthProvider';
import { AdmissionContextProvider } from './AdmissionContextProvider';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <AdmissionContextProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{ duration: 4000 }}
          />
        </AdmissionContextProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
