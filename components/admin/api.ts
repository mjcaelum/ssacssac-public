// 운영자 화면 클라이언트 폼이 부르는 변경 함수("use server" 액션). 조회 함수는 server-only라 여기서 다시 내보내지 않고
// 서버 컴포넌트(app/admin)가 @/lib/server/queries/admin에서 직접 가져온다(클라이언트 번들에 섞이지 않게).
// 서버 액션이 예외로 끝나도 화면이 "처리 중"에 갇히지 않게 하는 일은 호출하는 쪽이 한다: useAdminAction().run 또는 safely()(./useAdminAction).
// createUploadUrl·adminSignIn·adminSignOut은 지금도 그렇게 감싸지 않고 부른다.
export { adminSignIn, adminSignOut } from "@/lib/server/actions/admin/auth";
export { saveCareWeek, saveGuideWeek, saveLetterGreetings, saveSeason } from "@/lib/server/actions/admin/seasons";
export { importApplicantsCsv, saveApplicant, setStage, setStageBulk, unlinkApplicant } from "@/lib/server/actions/admin/applicants";
export { deleteBanner, reorderBanners, saveBanner, saveServiceSettings, saveSpecies } from "@/lib/server/actions/admin/content";
export {
  adminDeleteComment,
  adminDeleteGroup,
  adminDeletePost,
  adminSetGroupHidden,
  adminSetPostHidden,
  confirmParticipants,
  deleteActivity,
  downloadParticipantsCsv,
  saveActivity,
  unconfirmParticipant,
  uploadParticipantsCsv,
} from "@/lib/server/actions/admin-community";
export { createUploadUrl } from "@/lib/server/actions/upload";
