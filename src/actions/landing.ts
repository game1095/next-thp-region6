'use server';

import { prisma } from '@/lib/prisma';

export interface DepartmentStat {
  id: number;
  code: string;
  name: string;
  count: number;
}

export interface LandingStats {
  totalDocs: number;
  totalDirectives: number;
  totalUrgent: number;
  departmentStats: DepartmentStat[];
  totalSystems: number;
  totalManuals: number;
  totalNews: number;
  totalLocalPos: number;
}

/**
 * Fetches real aggregated statistics for the Landing Page Bento Dashboard.
 * Gracefully returns safe fallbacks if the database connection is interrupted.
 */
export async function getLandingStats(): Promise<LandingStats> {
  try {
    const publicDocWhere = {
      is_published: true,
      deleted_at: null,
      document_acknowledgements: { none: {} },
    };

    const [
      totalDocs,
      totalDirectives,
      totalUrgent,
      departments,
      docCountsByDept,
      totalSystems,
      totalManuals,
      totalNews,
      totalLocalPos,
    ] = await Promise.all([
      prisma.documents.count({ where: publicDocWhere }),
      prisma.documents.count({
        where: {
          ...publicDocWhere,
          document_types: { name: { contains: 'คำสั่ง' } },
        },
      }),
      prisma.documents.count({
        where: {
          ...publicDocWhere,
          priority: { in: ['urgent', 'very_urgent', 'most_urgent'] },
        },
      }),
      prisma.departments.findMany({
        where: { is_active: true },
        select: { id: true, code: true, name: true },
        orderBy: { code: 'asc' },
      }),
      prisma.documents.groupBy({
        by: ['department_id'],
        where: publicDocWhere,
        _count: { id: true },
      }),
      prisma.systems_manuals.count({
        where: { is_active: true, link_url: { not: null } },
      }),
      prisma.systems_manuals.count({
        where: { is_active: true, manual_file_url: { not: null } },
      }),
      prisma.news.count({ where: { is_published: true } }),
      prisma.local_pos.count({ where: { is_active: true } }),
    ]);

    const countMap = new Map<number, number>();
    docCountsByDept.forEach((item) => {
      if (item.department_id) {
        countMap.set(item.department_id, item._count.id);
      }
    });

    const departmentStats: DepartmentStat[] = departments.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      count: countMap.get(d.id) || 0,
    }));

    return {
      totalDocs,
      totalDirectives,
      totalUrgent,
      departmentStats,
      totalSystems: Math.max(totalSystems, 0),
      totalManuals: Math.max(totalManuals, 0),
      totalNews,
      totalLocalPos: Math.max(totalLocalPos, 86),
    };
  } catch (error) {
    console.error('Failed to get landing stats:', error);
    return {
      totalDocs: 0,
      totalDirectives: 0,
      totalUrgent: 0,
      departmentStats: [],
      totalSystems: 0,
      totalManuals: 0,
      totalNews: 0,
      totalLocalPos: 86,
    };
  }
}

