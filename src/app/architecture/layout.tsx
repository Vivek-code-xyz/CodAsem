import type { Metadata } from 'next';
import { IBM_Plex_Mono } from 'next/font/google';

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '8085 Architecture',
  description:
    'Interactive Intel 8085 microprocessor block diagram covering ALU, Accumulator, Flags, Register Array, Interrupt Control, Serial I/O, buses, and pins.',
  alternates: {
    canonical: '/architecture',
  },
};

export default function ArchitectureLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={ibmPlexMono.variable}>{children}</div>;
}
