'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { PlayerAccount, MatchAward, getAccount, createAccount, recordMatchForAccount } from '@/lib/account'
import { MatchResult } from '@/lib/types'

interface AccountCtx {
  account: PlayerAccount | null
  isLoaded: boolean
  register: (name: string) => void
  recordMatch: (result: MatchResult, myPlayerId: string) => MatchAward
}

const Ctx = createContext<AccountCtx>({ account: null, isLoaded: false, register: () => {}, recordMatch: () => ({ coins: 0, points: 0, bonuses: [] }) })

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<PlayerAccount | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => { setAccount(getAccount()); setIsLoaded(true) }, [])

  const register = useCallback((name: string) => { setAccount(createAccount(name)) }, [])

  const recordMatch = useCallback((result: MatchResult, myPlayerId: string): MatchAward => {
    const award = recordMatchForAccount(result, myPlayerId)
    setAccount(getAccount())
    return award
  }, [])

  return <Ctx.Provider value={{ account, isLoaded, register, recordMatch }}>{children}</Ctx.Provider>
}

export function useAccount() { return useContext(Ctx) }
