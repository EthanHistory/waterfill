// Clerk의 요청 처리기 (Next.js 16에서는 middleware를 proxy라고 부른다). 로그인 여부는 페이지와 서버 액션이 각자 다시 확인한다.
import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware();

export const config = {
  matcher: [
    // Next.js 내부 파일, 정적 파일, 개발용 /preview는 건너뛴다
    '/((?!_next|preview|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/__clerk/:path*',
    '/(api|trpc)(.*)',
  ],
};
