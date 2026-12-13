// 씨앗 박사 그림(DOCTOR 2026-12-09). 상황 이름만 받고 포즈는 seedDoctorPoses.ts 표가 고른다.
// 높이를 고정하고 폭은 포즈 비율대로. fixedFor를 주면 그 상황들 중 가장 넓은 포즈 폭으로 자리를 고정하고
// 그림은 그 상자 안에서 아래 가운데로 맞춘다(같은 자리에서 포즈가 바뀌어도 옆 말풍선이 움직이지 않게).
import Image from "next/image";
import { poseOf, seedDoctorBoxWidth, type SeedDoctorSituation } from "./seedDoctorPoses";

export function SeedDoctor({
  situation,
  height,
  alt = "씨앗 박사",
  fixedFor,
  className = "",
  loading,
}: {
  situation: SeedDoctorSituation;
  /** 화면에 보일 높이(px) */
  height: number;
  alt?: string;
  fixedFor?: readonly SeedDoctorSituation[];
  className?: string;
  loading?: "eager" | "lazy";
}) {
  const pose = poseOf(situation);
  const width = fixedFor ? seedDoctorBoxWidth(fixedFor, height) : Math.round((pose.width / pose.height) * height);
  return (
    <Image
      src={pose.src}
      alt={alt}
      // width·height는 자리 크기(고정 상자면 상자 크기, 그림은 object-contain으로 비율 유지).
      // sizes를 주면 srcset이 1x·2x 대신 w 서술자 목록이 되어, 3배 화면 폰은 보이는 폭 × 3 이상의 그림을 고른다(작게 쓰는 자리가 흐려지지 않게)
      width={width}
      height={height}
      sizes={`${width}px`}
      loading={loading}
      style={{ width, height }}
      className={`shrink-0 object-contain object-bottom ${className}`}
    />
  );
}
