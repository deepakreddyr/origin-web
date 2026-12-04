import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setLoginDetails } from '@/store/slice/loginSlice';
import { TabTypeConstant } from '@/components/Login/constants/tabTypeContent';

/**
 * Whether the customer is logged in (token present), re-checked when the login sidebar logs them in,
 * plus a helper to open the existing OTP login sidebar.
 *
 * Uses the redux login slice because that is what `@/components/Layout` renders the sidebar from.
 */
export function useCustomerSession() {
  const dispatch = useDispatch();
  const loginDetails = useSelector((state: any) => state.loginDetails);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem('user_token'));
  }, [loginDetails.isLogin, loginDetails.isSidebarOpen]);

  const openLogin = () =>
    dispatch(setLoginDetails({ isSidebarOpen: true, tabType: TabTypeConstant.ENTER_MOBILE_NUMBER }));

  return { isLoggedIn, openLogin };
}
