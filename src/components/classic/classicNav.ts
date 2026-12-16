import type { BoxId } from '@/types/portfolio';

/** Reading order for recruiters: work first, then studies, projects and the personal side. */
export const CLASSIC_ORDER: readonly BoxId[] = ['experience', 'education', 'projects', 'hobbies'];

export const sectionAnchor = (id: BoxId) => `section-${id}`;
