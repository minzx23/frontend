import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

import { apiClient, clearSession, isApiError, useAuthSession } from '@/shared/api';

import {
  clearOAuthRequest,
  hasSentWithdrawal,
  OAuthCallbackError,
  type OAuthProvider,
  readOAuthCallback,
  setWithdrawalSent,
} from '../model/oauth-request';
import type { WithdrawalFailure } from '../model/withdrawal';

// 탈퇴 응답을 받지 못했을 때, 로그인이 아직 살아 있는지 서버에 확인한다.
// 서버가 로그인을 끝냈으면 apiClient가 재발급까지 해 본 뒤 이 기기의 세션을 정리해 비로그인 상태가 된다.
async function checkSessionAlive() {
  try {
    await apiClient.get('/users/me');
  } catch {
    // 로그인이 끝난 것만으로는 탈퇴됐다고 볼 수 없고, 확인도 실패할 수 있다. 어느 쪽이든 결과를 모른다고 안내한다.
  }
}

async function withdraw(provider: OAuthProvider, callbackParams: URLSearchParams) {
  // 처리 중에 새로고침하면 쿼리 없이 돌아온다. 이미 보낸 요청의 결과를 모르므로 실패로 단정하지 않는다.
  if (callbackParams.toString() === '' && hasSentWithdrawal()) {
    throw new Error('이미 보낸 탈퇴 요청의 결과를 알 수 없습니다.');
  }
  const { authorizationCode, codeVerifier, redirectUri } = readOAuthCallback(
    provider,
    'withdrawal',
    callbackParams,
  );
  const body =
    provider === 'google'
      ? { authorizationCode, codeVerifier, redirectUri }
      : { authorizationCode, redirectUri };
  const { sessionId } = useAuthSession.getState();
  // 다시 시작한 탈퇴라면 앞서 보낸 요청의 결과를 아직 모를 수 있다.
  const hadUnknownResult = hasSentWithdrawal();
  setWithdrawalSent(true);
  try {
    await apiClient.post('/users/me/withdrawal', body);
  } catch (error) {
    // 응답이 유실됐으면 탈퇴는 됐을 수 있으므로, 다시 보내지 않고 로그인 상태만 확인한다.
    if (!isApiError(error)) {
      await checkSessionAlive();
      throw error;
    }
    // 이미 탈퇴한 계정이면 남은 토큰도 쓸 수 없으므로 성공과 같이 정리한다.
    if (error.code !== 'ACCOUNT_ALREADY_WITHDRAWN') {
      // 403처럼 서버가 거절했으면 이번 요청은 실패가 확실하므로 보내기 전 값으로 되돌린다.
      // 요청 중에 로그인이 끝났으면 탈퇴돼서 끝났을 수도 있으므로 그대로 둔다.
      if (useAuthSession.getState().status === 'authenticated') setWithdrawalSent(hadUnknownResult);
      throw error;
    }
  }
  // 서버가 모든 로그인 세션을 지웠으므로 이 기기의 토큰을 지운다. 세션 번호가 바뀌어 쿼리 캐시·알림도 함께 비워진다.
  clearSession(sessionId);
  clearOAuthRequest();
}

function toFailure(error: unknown): WithdrawalFailure {
  if (error instanceof OAuthCallbackError) return error.reason;
  if (!isApiError(error)) return 'UNCONFIRMED';
  if (error.code === 'ACCOUNT_DELETION_FORBIDDEN') return 'ACCOUNT_DELETION_FORBIDDEN';
  return 'UNKNOWN';
}

// 콜백 주소별로 요청 결과(실패 이유, 성공이면 null)를 기억한다.
// 인가 코드는 한 번만 쓸 수 있으므로 같은 콜백은 다시 보내지 않는다.
const callbackRequests = new Map<string, Promise<WithdrawalFailure | null>>();

type CallbackResult = {
  key: string | null;
  failure: WithdrawalFailure | null;
};

/**
 * 탈퇴 본인 확인에서 돌아온 OAuth 콜백 화면에서 쓴다.
 * 로그인 복원이 끝나 AT가 생긴 뒤에 한 번만 탈퇴 요청을 보낸다.
 * - `isWithdrawn`: 탈퇴가 끝나 비로그인 상태가 됐다.
 * - `failure`: 실패 이유. 다시 하려면 본인 확인부터 새로 한다. `UNCONFIRMED`·`SESSION_ENDED`는 탈퇴됐을 수도 있다.
 */
export function useWithdrawalCallback(provider: OAuthProvider) {
  const [searchParams] = useSearchParams();
  const status = useAuthSession((state) => state.status);
  const callbackKey = `${provider}?${searchParams.toString()}`;
  const [result, setResult] = useState<CallbackResult>({ key: null, failure: null });

  useEffect(() => {
    // 소셜 화면에서 돌아오면 페이지가 새로 열려 RT로 로그인을 되살리는 중이다. 이때 보내면 AT 없이 나간다.
    if (status === 'restoring') return;

    let request = callbackRequests.get(callbackKey);
    if (!request) {
      request =
        status === 'authenticated'
          ? withdraw(provider, new URLSearchParams(searchParams)).then(
              () => null,
              // 요청 중에 RT까지 폐기돼 세션이 끝났으면(이미 탈퇴한 토큰 등) 설정 화면으로 돌아갈 수 없다.
              (error: unknown) =>
                useAuthSession.getState().status === 'authenticated'
                  ? toFailure(error)
                  : 'SESSION_ENDED',
            )
          : // 처리 중에 새로고침하는 등 이미 보낸 뒤라면 탈퇴됐을 수도 있다.
            Promise.resolve(hasSentWithdrawal() ? 'SESSION_ENDED' : 'NOT_AUTHENTICATED');
      callbackRequests.set(callbackKey, request);
      // 인가 코드가 주소창·방문 기록에 남지 않게 쿼리를 지운다.
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }

    let active = true;
    void request.then((failure) => active && setResult({ key: callbackKey, failure }));
    return () => {
      active = false;
    };
    // 탈퇴가 끝나 status가 guest로 바뀌어도 같은 콜백의 요청은 다시 보내지 않는다.
  }, [callbackKey, provider, searchParams, status]);

  const settled = result.key === callbackKey;
  return {
    isWithdrawn: settled && result.failure === null,
    failure: settled ? result.failure : null,
  };
}
