import './globals.css';

export const metadata = { title: 'Trainetic', description: 'Your training, on your terms.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-paper font-sans text-sm/normal text-ink caret-cobalt selection:bg-peach selection:text-ink has-[dialog[open]]:overflow-hidden **:focus-visible:outline-2 **:focus-visible:outline-offset-2 **:focus-visible:outline-focus">
        {children}
      </body>
    </html>
  );
}
