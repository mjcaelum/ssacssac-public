import 'server-only'
// 검색어로 사람 찾기(닉네임 일치). 사용자 검색은 profile_cards, 운영자 검색은 profiles를 읽는다(RLS 범위가 다르다).
import { NICKNAME_MATCH_LIMIT, SEARCH_QUERY_MAX } from '@/lib/domain/constants'
import type { Supabase } from './session'

/**
 * 닉네임이 pattern(containsPattern으로 만든 ilike 패턴)과 맞는 사람 id, 최대 NICKNAME_MATCH_LIMIT명.
 * shortcut: 그보다 많으면 빠진다(URL 길이)
 */
export async function nicknameIds(supabase: Supabase, source: 'profile_cards' | 'profiles', pattern: string): Promise<string[]> {
  const { data } =
    source === 'profiles'
      ? await supabase.from('profiles').select('id').ilike('nickname', pattern).limit(NICKNAME_MATCH_LIMIT)
      : await supabase.from('profile_cards').select('id').ilike('nickname', pattern).limit(NICKNAME_MATCH_LIMIT)
  return (data ?? []).map((p) => p.id).filter((id): id is string => !!id)
}


/** 운영자 목록 검색어: 앞뒤 공백을 빼고 SEARCH_QUERY_MAX자로 자른다. 비면 null */
export const adminQuery = (q?: string): string | null => q?.trim().slice(0, SEARCH_QUERY_MAX) || null
