import { useAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { login } from '@/features/Login/context/atom';

/**
 * Whether the customer is logged in (token present), re-checked when the login sidebar logs them in,
 * plus a helper to open the existing OTP login sidebar.
 */
export function useCustomerSession() {
  const [loginDetails, setLoginDetails] = useAtom(login);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem('user_token'));
  }, [loginDetails.isLogin, loginDetails.isLoginSidebarOpen]);

  const openLogin = () => setLoginDetails((previous) => ({ ...previous, isLoginSidebarOpen: true }));

  return { isLoggedIn, openLogin };
}
