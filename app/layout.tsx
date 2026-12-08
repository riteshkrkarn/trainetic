import './globals.css';

export const metadata = { title: 'Trainetic', description: 'Your training, on your terms.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
