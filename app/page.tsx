import { koKR } from '@clerk/localizations';
import { ClerkProvider, SignInButton, UserButton } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import { load, save } from './actions';
import { App } from '@/components/App';
import { Landing } from '@/components/Landing';
import { StampSprite } from '@/components/StampSprite';
import { loadLog } from '@/lib/account';

export const dynamic = 'force-dynamic';

const look = { variables: { colorPrimary: '#1238d6', borderRadius: '14px', fontFamily: "'IBM Plex Sans KR', sans-serif" } };

export default async function Home() {
  const { userId } = await auth();
  return (
    <ClerkProvider localization={koKR} appearance={look}>
      <StampSprite />
      {userId
        ? <App key={userId} userId={userId} saved={await loadLog(userId)} actions={{ load, save }} account={<UserButton />} />
        : <Landing><SignInButton mode="modal"><button type="button" className="main big" data-fx="splash">로그인하고 시작하기</button></SignInButton></Landing>}
    </ClerkProvider>
  );
}
