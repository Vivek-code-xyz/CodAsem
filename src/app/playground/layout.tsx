import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Playground',
  description:
    'Interactive Intel 8085 assembly code editor, 2-pass assembler, live CPU/flag inspector, 64 KB memory map, stack viewer, and dynamic 00H–FFH I/O ports.',
  alternates: {
    canonical: '/playground',
  },
};

export default function PlaygroundLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
