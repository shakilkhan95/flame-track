import "./globals.css";

export const metadata = {
  title: "FlameTrack — Fire Safety Maintenance",
  description: "Keep fire extinguisher services and maintenance reminders on schedule.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
