import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Oswald } from 'next/font/google';
import './globals.css';

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-oswald',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Phantom Voice S2 — Fish Speech S2 GGUF WebUI',
  description:
    'Persona-styled WebUI studio, CUDA/Vulkan/CPU setup configurator, and HTTP server bridge for Fish Speech S2 Pro GGUF (s2.cpp).',
  openGraph: {
    title: 'Phantom Voice S2 — Fish Speech S2 GGUF WebUI',
    description:
      'Persona-styled WebUI studio, CUDA/Vulkan/CPU setup configurator, and HTTP server bridge for Fish Speech S2 Pro GGUF (s2.cpp).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Phantom Voice S2 — Fish Speech S2 GGUF WebUI',
    description:
      'Persona-styled WebUI studio, CUDA/Vulkan/CPU setup configurator, and HTTP server bridge for Fish Speech S2 Pro GGUF (s2.cpp).',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${oswald.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#E6192E] selection:text-[#F7F4EB]" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
