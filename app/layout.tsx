import type { Metadata, Viewport } from 'next';
import { ClickFx } from '@/components/ClickFx';
import './globals.css';

export const metadata: Metadata = {
  title: '물오름',
  description: '물 마시는 습관을 기르는 웹사이트. 한 잔 마실 때마다 물병이 차오르고, 다 채운 날에는 달력에 도장이 찍혀요.',
  appleWebApp: { capable: true, title: '물오름', statusBarStyle: 'default' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* next/font는 빌드할 때 한글 글꼴 조각 수백 개를 받아야 해서 쓰지 않는다 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gaegu:wght@700&family=Jua&family=IBM+Plex+Sans+KR:wght@400;600;700&display=swap" />
      </head>
      <body>
        {children}
        <ClickFx />
      </body>
    </html>
  );
}
