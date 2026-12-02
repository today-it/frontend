import { z } from 'zod';

export const originAddressQuerySchema = z.string().trim().min(2).max(100);
export const originAddressSchema = z.object({
  label: z.string().trim().min(1).max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export const originAddressResultsSchema = z.object({
  results: z.array(originAddressSchema).max(5),
});
export type OriginAddress = z.infer<typeof originAddressSchema>;

const coordinateSchema = z.string().trim().min(1).transform(Number).pipe(z.number());
const documentSchema = z.object({
  address_name: z.string().trim().min(1),
  road_address: z.object({ address_name: z.string() }).nullable().optional(),
  x: coordinateSchema,
  y: coordinateSchema,
});
const responseSchema = z.object({ documents: z.array(z.unknown()) });

/**
 * 카카오 주소 검색 응답 데이터를 검증해 중복 없는 출발지 주소 목록(최대 5개)으로 변환한다.
 *
 * 도로명 주소가 있으면 도로명 주소를, 없으면 기본 주소(`address_name`)를 라벨로 사용하며 형식이 맞지 않는 항목은 건너뛴다.
 *
 * @param value 카카오 주소 검색 API의 원시 응답 JSON
 * @returns 검증과 중복 제거를 마친 출발지 주소 배열
 */
export function mapOriginAddressResults(value: unknown): OriginAddress[] {
  const { documents } = responseSchema.parse(value);
  const results: OriginAddress[] = [];
  for (const document of documents) {
    const parsed = documentSchema.safeParse(document);
    if (!parsed.success) continue;
    const { address_name, road_address, x, y } = parsed.data;
    const result = originAddressSchema.safeParse({
      label: road_address?.address_name.trim() || address_name,
      latitude: y,
      longitude: x,
    });
    if (result.success && !results.some((item) => item.label === result.data.label)) {
      results.push(result.data);
    }
    if (results.length === 5) break;
  }
  return results;
}
