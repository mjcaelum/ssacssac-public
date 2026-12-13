// 사용: node scripts/build-regions.mjs <HangJeongDong geojson 경로>  → supabase/seed/regions.csv
// 입력: vuski/admdongkor ver20261001 (SGIS 행정동 경계 가공본). 시·군·구마다 행정동 중심점의 평균을 대표점으로 잡아 격자로 바꾼다.
import fs from 'node:fs'
import { toGrid } from '../lib/integrations/grid.ts'

const SIDO = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 대전광역시: '대전', 울산광역시: '울산',
  세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북',
  전남광주통합특별시: '전남광주', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주',
}
const geo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const acc = new Map()
for (const f of geo.features) {
  const p = f.properties
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  let sx = 0, sy = 0, n = 0
  for (const poly of polys) for (const [x, y] of poly[0]) { sx += x; sy += y; n++ }
  const a = acc.get(p.sgg) ?? { sido: SIDO[p.sidonm], name: p.sggnm, sx: 0, sy: 0, n: 0 }
  if (!a.sido) throw new Error('시도 이름 매핑 없음: ' + p.sidonm)
  a.sx += sx / n; a.sy += sy / n; a.n++
  acc.set(p.sgg, a)
}
// "수원시장안구" -> "수원시 장안구"
const spaced = (s) => s.replace(/^(.+?시)(.+?구)$/, '$1 $2')
const rows = [...acc].map(([code, a]) => ({ code, sido: a.sido, sigungu: spaced(a.name), ...toGrid(a.sy / a.n, a.sx / a.n) }))
rows.sort((x, y) => x.code.localeCompare(y.code))
const csv = ['code,sido,sigungu,nx,ny', ...rows.map((r) => `${r.code},${r.sido},${r.sigungu},${r.nx},${r.ny}`)].join('\n') + '\n'
fs.writeFileSync(new URL('../supabase/seed/regions.csv', import.meta.url), csv)
console.log(rows.length, 'regions,', new Set(rows.map((r) => r.nx + ',' + r.ny)).size, 'grids')
