import { z } from 'zod';

import { apiRequest } from './api-client';

type RequestOptions = { signal?: AbortSignal };

export const courseDetailSchema = z.object({
  courseId: z.number().int(),
  title: z.string().nullable(),
  courseSummary: z.string().nullable(),
  authorDisplayName: z.string(),
  authorProfileImageUrl: z.string().nullable(),
  startAt: z.string().nullable(),
  endAt: z.string().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE', 'DELETED']),
  visibility: z.enum(['PUBLIC', 'PRIVATE']),
  region: z.object({ sidoName: z.string(), sigunguName: z.string().nullable() }).nullable(),
  themes: z.array(z.string()),
  isWriter: z.boolean(),
  liked: z.boolean(),
  scrapped: z.boolean(),
  beforeVisit: z.array(z.string()),
  places: z.array(
    z.object({
      coursePlaceId: z.number().int(),
      placeId: z.number().int(),
      name: z.string(),
      category: z.string(),
      address: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      imageUrl: z.string().nullable(),
      order: z.number().int(),
      stayMinutes: z.number().int().nullable(),
    }),
  ),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
});

export type CourseDetailResponse = z.infer<typeof courseDetailSchema>;

export async function getCourseDetail(
  courseId: number,
  { signal }: RequestOptions = {},
): Promise<CourseDetailResponse> {
  z.number().int().positive().parse(courseId);
  const data = await apiRequest<unknown>(`/api/v1/courses/${courseId}`, { signal });
  return courseDetailSchema.parse(data);
}

export async function scrapCourse(courseId: number): Promise<void> {
  z.number().int().positive().parse(courseId);
  await apiRequest<unknown>(`/api/v1/courses/${courseId}/scrap`, { method: 'POST' });
}

export async function unscrapCourse(courseId: number): Promise<void> {
  z.number().int().positive().parse(courseId);
  await apiRequest<unknown>(`/api/v1/courses/${courseId}/scrap`, { method: 'DELETE' });
}

export async function likeCourse(courseId: number): Promise<void> {
  z.number().int().positive().parse(courseId);
  await apiRequest<unknown>(`/api/v1/courses/${courseId}/like`, { method: 'POST' });
}
