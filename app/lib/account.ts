'use client';

import React, { createContext, useContext } from 'react';

export type Account = { id: string; name: string; email: string };
export const AccountContext = createContext<Account | null>(null);
export function AccountProvider({ account, children }: { account: Account; children: React.ReactNode }) {
  return React.createElement(AccountContext.Provider, { value: account }, children);
}
export function useAccount() {
  return useContext(AccountContext);
}
