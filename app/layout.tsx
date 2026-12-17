import "./globals.css";
export const metadata = {
  title: "Cararenato",
  description: "나만의 아바타로 탐험하고 직접 만드는 3D 게임 월드",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
