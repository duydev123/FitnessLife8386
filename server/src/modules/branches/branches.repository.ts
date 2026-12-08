import { dbPool } from '../../config/database.js';
import type { BranchSummary } from './branches.types.js';

interface BranchRow {
  machinhanh: string;
  tenchinhanh: string;
  trangthai: BranchSummary['trangThai'];
  diachi: string;
  sodienthoai: string;
  giomocua: string;
  giodongcua: string;
  succhua: number;
  active_checkins: number;
}

function mapBranchRow(row: BranchRow): BranchSummary {
  const sucChua = Number(row.succhua);
  const activeCheckins = Number(row.active_checkins ?? 0);
  const occupancyRate = sucChua > 0 ? Math.round((activeCheckins / sucChua) * 1000) / 10 : 0;

  return {
    maChiNhanh: row.machinhanh,
    tenChiNhanh: row.tenchinhanh,
    trangThai: row.trangthai,
    diaChi: row.diachi,
    soDienThoai: row.sodienthoai,
    gioMoCua: row.giomocua,
    gioDongCua: row.giodongcua,
    sucChua,
    activeCheckins,
    occupancyRate,
  };
}

export const branchesRepository = {
  async findAll(filter: { branchId?: string | undefined; status?: string | undefined }): Promise<BranchSummary[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`cn.MaChiNhanh = $${params.length}`);
    }

    if (filter.status) {
      params.push(filter.status);
      conditions.push(`cn.TrangThai = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        cn.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        cn.TrangThai AS trangthai,
        cn.DiaChi AS diachi,
        cn.SoDienThoai AS sodienthoai,
        cn.GioMoCua::text AS giomocua,
        cn.GioDongCua::text AS giodongcua,
        cn.SucChua AS succhua,
        COALESCE(act.cnt, 0)::int AS active_checkins
      FROM public.CHI_NHANH cn
      LEFT JOIN (
        SELECT MaChiNhanh, COUNT(*)::int AS cnt
        FROM public.CHECK_IN_ACTIVE
        GROUP BY MaChiNhanh
      ) act ON act.MaChiNhanh = cn.MaChiNhanh
      ${whereClause}
      ORDER BY cn.MaChiNhanh ASC
    `;

    const result = await dbPool.query<BranchRow>(sql, params);
    return result.rows.map(mapBranchRow);
  },

  async findById(branchId: string): Promise<BranchSummary | null> {
    const rows = await this.findAll({ branchId });
    return rows[0] ?? null;
  },
};

