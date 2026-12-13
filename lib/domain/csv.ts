import { APPLICANT_NAME_MAX as NAME_MAX } from './constants'
import { isValidPhone, normalizePhone } from './phone'

type CsvRecord = { line: number; cells: string[] }

/** RFC 4180 CSV(따옴표, 따옴표 안 줄바꿈, "" 이스케이프). line은 그 레코드가 시작한 실제 줄 번호(1부터) */
export function parseCsv(text: string): CsvRecord[] {
  const src = text.replace(/^\uFEFF/, '')
  const records: CsvRecord[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 1
  let start = 1
  const endRecord = () => {
    cells.push(cell)
    if (cells.some((c) => c.trim() !== '')) records.push({ line: start, cells })
    cells = []
    cell = ''
  }
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else {
        if (ch === '\n') line++
        cell += ch
      }
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      cells.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      endRecord()
      line++
      start = line
    } else cell += ch
  }
  if (quoted) throw new Error('닫히지 않은 따옴표')
  endRecord()
  return records
}

/** 파싱 + 머리줄 열 이름(공백 제거). 파일이 깨졌거나(닫히지 않은 따옴표) 머리줄이 없으면 null */
function readCsv(text: string): { keys: string[]; body: CsvRecord[] } | null {
  let records: CsvRecord[]
  try {
    records = parseCsv(text)
  } catch {
    return null
  }
  const [header, ...body] = records
  if (!header) return null
  return { keys: header.cells.map((c) => c.replace(/\s/g, '')), body }
}

/** CSV 칸 하나: 쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고 안의 "는 ""로 */
export function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

type ApplicantCsvRow = { line: number; name: string; phone: string; speciesName: string | null }
export type CsvLineError = { line: number; reason: string }

const HEADERS = { name: '이름', phone: '전화번호', species: '씨앗종류' } as const

/**
 * 신청 명단 CSV(헤더: 이름, 전화번호, 씨앗 종류). 헤더가 없거나 파일이 깨졌으면 null(CSV_INVALID).
 * 같은 번호가 두 번 나오면 뒤 줄을 오류로 본다. 씨앗 종류가 DB에 있는지는 서버가 확인한다.
 */
export function parseApplicantsCsv(text: string): { rows: ApplicantCsvRow[]; errors: CsvLineError[] } | null {
  const csv = readCsv(text)
  if (!csv) return null
  const { keys, body } = csv
  const col = { name: keys.indexOf(HEADERS.name), phone: keys.indexOf(HEADERS.phone), species: keys.indexOf(HEADERS.species) }
  if (col.name < 0 || col.phone < 0) return null

  const rows: ApplicantCsvRow[] = []
  const errors: CsvLineError[] = []
  const seen = new Map<string, number>()
  for (const { line, cells } of body) {
    const name = (cells[col.name] ?? '').trim()
    const phone = normalizePhone(cells[col.phone] ?? '')
    const speciesName = col.species < 0 ? '' : (cells[col.species] ?? '').trim()
    if (!name) errors.push({ line, reason: '이름이 비어 있어요' })
    else if (name.length > NAME_MAX) errors.push({ line, reason: `이름은 ${NAME_MAX}자까지예요` })
    else if (!isValidPhone(phone)) errors.push({ line, reason: '전화번호 형식이 아니에요' })
    else if (seen.has(phone)) errors.push({ line, reason: `${seen.get(phone)}번째 줄과 전화번호가 같아요` })
    else {
      seen.set(phone, line)
      rows.push({ line, name, phone, speciesName: speciesName || null })
    }
  }
  return { rows, errors }
}

/**
 * A-EV-02 참여 확인 CSV: 헤더에 "전화번호" 열이 있어야 한다(다른 열은 무시). 헤더가 없거나 깨졌으면 null(CSV_INVALID).
 * 줄마다 숫자만 남긴 번호. 형식이 아닌 번호도 그대로 돌려 서버가 "못 이은 줄"로 보여 준다
 */
export function parsePhoneCsv(text: string): { line: number; phone: string; valid: boolean }[] | null {
  const csv = readCsv(text)
  const col = csv ? csv.keys.indexOf(HEADERS.phone) : -1
  if (!csv || col < 0) return null
  return csv.body.map(({ line, cells }) => {
    const raw = (cells[col] ?? '').trim()
    const phone = normalizePhone(raw)
    return { line, phone: isValidPhone(phone) ? phone : raw, valid: isValidPhone(phone) }
  })
}

/** A-EV-02 못 이은 줄: 형식이 아니거나, 그 번호의 계정이 없거나, 같은 번호가 다시 나온 줄(QA V6 admin F2) */
export function unmatchedPhoneRows(
  rows: { line: number; phone: string; valid: boolean }[],
  owners: { has(phone: string): boolean },
): { row: number; phone: string }[] {
  const seen = new Set<string>()
  const unmatched: { row: number; phone: string }[] = []
  for (const r of rows) {
    if (!r.valid || !owners.has(r.phone) || seen.has(r.phone)) unmatched.push({ row: r.line, phone: r.phone })
    else seen.add(r.phone)
  }
  return unmatched
}
