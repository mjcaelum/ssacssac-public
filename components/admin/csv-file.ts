/** CSV 파일 글자 읽기. 엑셀 기본 CSV는 CP949라 UTF-8로 못 읽으면 euc-kr(CP949)로 읽는다(최종 QA M1 질문 1) */
export async function readCsvText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("euc-kr").decode(bytes);
  }
}
