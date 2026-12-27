import { Archivo, Inter } from 'next/font/google';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin', 'latin-ext'],
});

const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
});

// On <html>, in the root layout and the global error page
export const DOCUMENT = `${inter.variable} ${archivo.variable} h-full antialiased`;
