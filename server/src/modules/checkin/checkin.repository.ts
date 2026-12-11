import type { PoolClient } from 'pg';
import { dbPool } from '../../config/database.js';
import type {
  ActiveCheckinEntry,
  BranchOccupancyDto,
  CheckinHistoryItem,
  CheckinMemberSnapshot,
} from './checkin.types.js';

export interface SpCheckinRow {
  p_success: boolean;
  p_macheckin: string | null;
  p_code: string;
  p_message: string;
}

interface BranchMetaRow {
  machinhanh: string;
  tenchinhanh: string;
  trangthai: string;
  giomocua: string;
  giodongcua: string;
  succhua: number;
  active_count: number;
}

interface ActiveSessionRow {
  macheckin: string;
  mahoivien: string;
  hoten: string;
  mahang: string;
  tenhang: string | null;
  machinhanh: string;
  thoigianvao: Date | string;
}

interface MemberSnapshotRow {
  mahoivien: string;
  hoten: string;
  mahang: string;
  tenhang: string | null;
}

interface HistoryRow {
  macheckin: string;
  mahoivien: string;
  hoten: string;
  mahang: string;
  machinhanh: string;
  tenchinhanh: string;
  thoigianvao: Date | string;
  thoigianra: Date | string | null;
  cuakiemsoat: string;
  thietbi: string;
  total_count: number;
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

export const checkinRepository = {
  async callSpCheckin(
    params: {
      maHoiVien: string;
      branchId: string;
      cuaKiemSoat: string;
      thietBi: string;
      thoiGian?: string | undefined;
    },
    client?: PoolClient,
  ): Promise<SpCheckinRow> {
    const executor = client ?? dbPool;
    const result = await executor.query<SpCheckinRow>(
      'CALL public.sp_checkin($1, $2, $3, $4, $5::timestamp, NULL, NULL, NULL, NULL)',
      [
        params.maHoiVien,
        params.branchId,
        params.cuaKiemSoat,
        params.thietBi,
        params.thoiGian ?? null,
      ],
    );
    return result.rows[0]!;
  },

  async callSpCheckout(
    params: {
      maHoiVien: string;
      thoiGianRa?: string | undefined;
    },
    client?: PoolClient,
  ): Promise<SpCheckinRow> {
    const executor = client ?? dbPool;
    const result = await executor.query<SpCheckinRow>(
      'CALL public.sp_checkout($1, $2::timestamp, NULL, NULL, NULL, NULL)',
      [params.maHoiVien, params.thoiGianRa ?? null],
    );
    return result.rows[0]!;
  },

  async verifyMemberLast4(
    maHoiVien: string,
    last4: string,
    client?: PoolClient,
  ): Promise<boolean> {
    const executor = client ?? dbPool;
    const res = await executor.query(
      `SELECT 1 FROM public.HOI_VIEN
        WHERE MaHoiVien = $1
          AND (RIGHT(TRIM(SDT), 4) = $2 OR RIGHT(TRIM(CCCD), 4) = $2)
        LIMIT 1`,
      [maHoiVien, last4],
    );
    return (res.rowCount ?? 0) > 0;
  },

  async getMemberSnapshot(maHoiVien: string): Promise<CheckinMemberSnapshot | null> {
    const result = await dbPool.query<MemberSnapshotRow>(
      `
      SELECT
        hv.MaHoiVien AS mahoivien,
        hv.HoTen AS hoten,
        COALESCE(hv.MaHang, 'UNRANKED') AS mahang,
        COALESCE(hh.TenHang, 'Chưa xếp hạng') AS tenhang
      FROM public.HOI_VIEN hv
      LEFT JOIN public.HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
      WHERE hv.MaHoiVien = $1
      `,
      [maHoiVien],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      maHoiVien: row.mahoivien,
      hoTen: row.hoten,
      maHang: row.mahang,
      tenHang: row.tenhang,
    };
  },

  async getBranchOccupancy(branchId: string, limit = 25): Promise<BranchOccupancyDto | null> {
    const metaResult = await dbPool.query<BranchMetaRow>(
      `
      SELECT
        cn.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        cn.TrangThai AS trangthai,
        cn.GioMoCua::text AS giomocua,
        cn.GioDongCua::text AS giodongcua,
        cn.SucChua AS succhua,
        (SELECT COUNT(*)::int FROM public.CHECK_IN_ACTIVE cia WHERE cia.MaChiNhanh = cn.MaChiNhanh) AS active_count
      FROM public.CHI_NHANH cn
      WHERE cn.MaChiNhanh = $1
      `,
      [branchId],
    );

    const meta = metaResult.rows[0];
    if (!meta) return null;

    const sessionsResult = await dbPool.query<ActiveSessionRow>(
      `
      SELECT
        cia.MaCheckIn AS macheckin,
        cia.MaHoiVien AS mahoivien,
        hv.HoTen AS hoten,
        COALESCE(hv.MaHang, 'UNRANKED') AS mahang,
        COALESCE(hh.TenHang, 'Chưa xếp hạng') AS tenhang,
        cia.MaChiNhanh AS machinhanh,
        cia.ThoiGianVao AS thoigianvao
      FROM public.CHECK_IN_ACTIVE cia
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = cia.MaHoiVien
      LEFT JOIN public.HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
      WHERE cia.MaChiNhanh = $1
      ORDER BY cia.ThoiGianVao DESC
      LIMIT $2
      `,
      [branchId, limit],
    );

    const sucChua = Number(meta.succhua);
    const activeCount = Number(meta.active_count);
    const occupancyRate = sucChua > 0 ? Math.round((activeCount / sucChua) * 1000) / 10 : 0;

    const activeSessions: ActiveCheckinEntry[] = sessionsResult.rows.map((r) => ({
      maCheckIn: r.macheckin,
      maHoiVien: r.mahoivien,
      hoTen: r.hoten,
      maHang: r.mahang,
      tenHang: r.tenhang,
      maChiNhanh: r.machinhanh,
      thoiGianVao: toIsoString(r.thoigianvao),
    }));

    return {
      maChiNhanh: meta.machinhanh,
      tenChiNhanh: meta.tenchinhanh,
      trangThai: meta.trangthai,
      gioMoCua: meta.giomocua,
      gioDongCua: meta.giodongcua,
      sucChua,
      activeCount,
      occupancyRate,
      activeSessions,
    };
  },

  async getHistory(filter: {
    branchId?: string | undefined;
    maHoiVien?: string | undefined;
    from?: string | undefined;
    to?: string | undefined;
    activeOnly?: boolean | undefined;
    page: number;
    limit: number;
  }): Promise<{ items: CheckinHistoryItem[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`ci.MaChiNhanh = $${params.length}`);
    }
    if (filter.maHoiVien) {
      params.push(filter.maHoiVien);
      conditions.push(`ci.MaHoiVien = $${params.length}`);
    }
    if (filter.from) {
      params.push(filter.from);
      conditions.push(`ci.ThoiGianVao >= $${params.length}::timestamp`);
    }
    if (filter.to) {
      params.push(filter.to);
      conditions.push(`ci.ThoiGianVao <= $${params.length}::timestamp`);
    }
    if (filter.activeOnly) {
      conditions.push('ci.ThoiGianRa IS NULL');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (filter.page - 1) * filter.limit;
    params.push(filter.limit, offset);
    const limitIdx = params.length - 1;
    const offsetIdx = params.length;

    const sql = `
      SELECT
        ci.MaCheckIn AS macheckin,
        ci.MaHoiVien AS mahoivien,
        hv.HoTen AS hoten,
        hv.MaHang AS mahang,
        ci.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        ci.ThoiGianVao AS thoigianvao,
        ci.ThoiGianRa AS thoigianra,
        ci.CuaKiemSoat AS cuakiemsoat,
        ci.ThietBi AS thietbi,
        COUNT(*) OVER()::int AS total_count
      FROM public.CHECK_IN ci
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = ci.MaHoiVien
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = ci.MaChiNhanh
      ${whereClause}
      ORDER BY ci.ThoiGianVao DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const result = await dbPool.query<HistoryRow>(sql, params);
    const total = result.rows[0]?.total_count ?? 0;

    return {
      total,
      items: result.rows.map((r) => ({
        maCheckIn: r.macheckin,
        maHoiVien: r.mahoivien,
        hoTen: r.hoten,
        maHang: r.mahang,
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        thoiGianVao: toIsoString(r.thoigianvao),
        thoiGianRa: r.thoigianra ? toIsoString(r.thoigianra) : null,
        cuaKiemSoat: r.cuakiemsoat,
        thietBi: r.thietbi,
      })),
    };
  },
};

