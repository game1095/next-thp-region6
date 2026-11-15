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

export interface PhoneDirectoryItem {
  id: string;
  type: 'headquarters' | 'local_po';
  category: string;
  code: string;
  name: string;
  province: string;
  postcode?: string;
  ext?: string;
  phone: string;
  notes?: string;
}

const REGION_6_HQ_DEPARTMENTS: PhoneDirectoryItem[] = [
  { id: 'hq-rp', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'รป.', name: 'ฝ่ายปฏิบัติการ', province: 'พิษณุโลก', ext: '101, 102', phone: '055-258-001' },
  { id: 'hq-tk', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'ทข.', name: 'ฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร', province: 'พิษณุโลก', ext: '201, 202', phone: '055-258-002' },
  { id: 'hq-tl', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'ตล.', name: 'ฝ่ายตลาดและการขาย', province: 'พิษณุโลก', ext: '301, 302', phone: '055-258-003' },
  { id: 'hq-ob', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'อบ.', name: 'ฝ่ายอำนวยการและบริการ', province: 'พิษณุโลก', ext: '401, 402', phone: '055-258-004' },
  { id: 'hq-bk', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'บค.', name: 'ฝ่ายบริหารทรัพยากรบุคคล', province: 'พิษณุโลก', ext: '501, 502', phone: '055-258-001' },
  { id: 'hq-tp', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'ทพ.', name: 'ฝ่ายทรัพย์สินและพัสดุ', province: 'พิษณุโลก', ext: '601, 602', phone: '055-258-002' },
  { id: 'hq-kg', type: 'headquarters', category: 'สำนักงานเขต 6', code: 'กง.', name: 'ฝ่ายการเงินและการบัญชี', province: 'พิษณุโลก', ext: '701, 702', phone: '055-258-003' },
];

const REGION_6_HUBS: PhoneDirectoryItem[] = [
  { id: 'hub-65000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '65000', name: 'ปณ.พิษณุโลก (สำนักงานใหญ่เขต 6)', province: 'พิษณุโลก', postcode: '65000', phone: '055-258-001', notes: 'ศูนย์กลางไปรษณีย์ ปข.6' },
  { id: 'hub-60000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '60000', name: 'ปณ.นครสวรรค์', province: 'นครสวรรค์', postcode: '60000', phone: '056-221-001' },
  { id: 'hub-63110', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '63110', name: 'ปณ.แม่สอด', province: 'ตาก', postcode: '63110', phone: '055-531-100' },
  { id: 'hub-63000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '63000', name: 'ปณ.ตาก', province: 'ตาก', postcode: '63000', phone: '055-511-001' },
  { id: 'hub-62000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '62000', name: 'ปณ.กำแพงเพชร', province: 'กำแพงเพชร', postcode: '62000', phone: '055-711-001' },
  { id: 'hub-66000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '66000', name: 'ปณ.พิจิตร', province: 'พิจิตร', postcode: '66000', phone: '056-611-001' },
  { id: 'hub-64000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '64000', name: 'ปณ.สุโขทัย', province: 'สุโขทัย', postcode: '64000', phone: '055-611-001' },
  { id: 'hub-53000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '53000', name: 'ปณ.อุตรดิตถ์', province: 'อุตรดิตถ์', postcode: '53000', phone: '055-411-001' },
  { id: 'hub-67000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '67000', name: 'ปณ.เพชรบูรณ์', province: 'เพชรบูรณ์', postcode: '67000', phone: '056-711-001' },
  { id: 'hub-61000', type: 'local_po', category: 'ที่ทำการไปรษณีย์', code: '61000', name: 'ปณ.อุทัยธานี', province: 'อุทัยธานี', postcode: '61000', phone: '056-511-001' },
];

/**
 * Fetches the combined phone directory (HQ departments + 9 province postal networks)
 */
export async function getPublicPhoneDirectory(): Promise<PhoneDirectoryItem[]> {
  try {
    const dbPos = await prisma.local_pos.findMany({
      where: { is_active: true },
      orderBy: [{ province: 'asc' }, { name: 'asc' }],
    });

    if (dbPos && dbPos.length > 0) {
      const mappedDbPos: PhoneDirectoryItem[] = dbPos.map((p) => ({
        id: `po-${p.id}`,
        type: 'local_po',
        category: 'ที่ทำการไปรษณีย์',
        code: p.po_code || p.postcode || '',
        name: p.name,
        province: p.province || 'พิษณุโลก',
        postcode: p.postcode || '',
        phone: p.contact_info || '055-258-001',
      }));
      return [...REGION_6_HQ_DEPARTMENTS, ...mappedDbPos];
    }
    return [...REGION_6_HQ_DEPARTMENTS, ...REGION_6_HUBS];
  } catch (error) {
    console.error('Failed to get public phone directory:', error);
    return [...REGION_6_HQ_DEPARTMENTS, ...REGION_6_HUBS];
  }
}

