// @ts-expect-error CSS imports are handled by Next.js.
import "./globals.css";
export const metadata = { title: "Proofer" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;700&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}
