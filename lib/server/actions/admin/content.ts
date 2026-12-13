'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { fail, type BannerInput, type Result, type ServiceSettings, type SpeciesInput } from '@/types/contracts'
import { raisedCode } from '@/lib/domain/errors'
import {
  bannerInputSchema,
  isUuid,
  serviceSettingsSchema,
  speciesInputSchema,
  uuidSchema,
} from '@/lib/domain/schemas'
import { revalidateAdmin, revalidateBanners } from '../../revalidate'
import { adminOrNull } from '../../session'

// 모든 운영자 동작은 여기서 is_admin을 확인하고, 쓰기는 운영자 세션 + RLS(운영자 정책)로 한다. 이 폴더는 service role을 쓰지 않는다(배송 푸시는 lib/server/push.ts).

/** A-ST-01 서비스 설정 */
export async function saveServiceSettings(input: ServiceSettings): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = serviceSettingsSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await supabase
    .from('app_settings')
    .update({
      contact: parsed.data.contact,
      terms_url: parsed.data.termsUrl,
      privacy_url: parsed.data.privacyUrl,
      apply_url: parsed.data.applyUrl,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true)
    .select('id')
  if (error) return fail('INVALID_INPUT')
  // RLS에 막히면 오류 없이 0행이 온다. 저장된 것처럼 보이지 않게 한다
  if (data.length === 0) return fail('FORBIDDEN')
  revalidateAdmin()
  return { ok: true }
}

/** A-CT-03 식물 정보 추가·수정. 이름이 겹치면(23505) INVALID_INPUT. 삭제는 없다(식물·시즌이 참조) */
export async function saveSpecies(input: SpeciesInput): Promise<Result<{ id: string }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = speciesInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  const row = {
    name: v.name,
    image_path: v.imagePath,
    sunlight: v.sunlight,
    water_interval_days: v.waterIntervalDays,
    soil: v.soil,
    temp_min: v.tempMin,
    temp_max: v.tempMax,
    winter_min: v.winterMin,
    updated_at: new Date().toISOString(),
  }
  const saved = v.id
    ? await supabase.from('plant_species').update(row).eq('id', v.id).select('id').maybeSingle()
    : await supabase.from('plant_species').insert(row).select('id').single()
  if (saved.error) return fail('INVALID_INPUT')
  if (!saved.data) return fail('NOT_FOUND')
  revalidatePath('/admin/species')
  return { ok: true, id: saved.data.id }
}

/** A-CT-04 배너 저장. id 없으면 새 배너(맨 뒤 순서). 이미지는 admin/banners/ 경로만, 링크는 http(s)만(DB 제약도 같음) */
export async function saveBanner(input: BannerInput): Promise<Result<{ id: string }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = bannerInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  const cols = {
    image_path: v.imagePath,
    small_text: v.smallText,
    large_text: v.largeText,
    link_url: v.linkUrl,
    starts_on: v.startsOn,
    ends_on: v.endsOn,
    enabled: v.enabled,
  }
  if (v.id) {
    const { data, error } = await supabase.from('ad_banners').update(cols).eq('id', v.id).select('id')
    if (error) return fail('INVALID_INPUT')
    if (!data.length) return fail('NOT_FOUND')
    revalidateBanners()
    return { ok: true, id: v.id }
  }
  const { data: last } = await supabase
    .from('ad_banners')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()
  const { data, error } = await supabase
    .from('ad_banners')
    .insert({ ...cols, sort_order: (last?.sort_order ?? -1) + 1 })
    .select('id')
    .single()
  if (error) return fail('INVALID_INPUT')
  revalidateBanners()
  return { ok: true, id: data.id }
}

/** A-CT-04 배너 삭제(이미지 파일은 남는다) */
export async function deleteBanner(id: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data } = await supabase.from('ad_banners').delete().eq('id', id).select('id')
  if (!data?.length) return fail('NOT_FOUND')
  revalidateBanners()
  return { ok: true }
}

/** A-CT-04 순서 바꾸기: ids = 전체 배너 id를 보일 순서대로. 빠지거나 겹치거나 없는 id가 있으면 INVALID_INPUT(아무것도 안 바뀜) */
export async function reorderBanners(ids: string[]): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!z.array(uuidSchema).max(200).safeParse(ids).success) return fail('INVALID_INPUT')
  const { error } = await supabase.rpc('reorder_banners', { ids })
  if (error) return fail(raisedCode(error, ['FORBIDDEN']) ?? 'INVALID_INPUT')
  revalidateBanners()
  return { ok: true }
}
