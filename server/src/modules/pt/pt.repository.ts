import { dbPool } from '../../config/database.js';
import type {
  AppointmentStatus,
  PtAppointmentItemDto,
  PtBranchTrainerDto,
  PtRatingBreakdownItemDto,
  PtReviewItemDto,
  PtScheduleItemDto,
  PtWeeklySessionsPointDto,
  ScheduleStatus,
} from './pt.types.js';

export const ptRepository = {
  async getBranchHours(branchId: string): Promise<{
    branchId: string;
    branchName: string;
    openTime: string;
    closeTime: string;
  } | null> {
    const res = await dbPool.query<{
      branchId: string;
      branchName: string;
      openTime: string;
      closeTime: string;
    }>(
      `
      SELECT
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        TO_CHAR(GioMoCua, 'HH24:MI') AS "openTime",
        TO_CHAR(GioDongCua, 'HH24:MI') AS "closeTime"
      FROM public.CHI_NHANH
      WHERE MaChiNhanh = $1
      `,
      [branchId],
    );
    return res.rows[0] ?? null;
  },

  async listSchedules(params: {
    branchId: string;
    staffId: string;
    activeOnly?: boolean;
  }): Promise<PtScheduleItemDto[]> {
    const activeClause = params.activeOnly ? "AND TrangThai = 'Đang áp dụng'" : '';
    const res = await dbPool.query<{
      scheduleId: string;
      staffId: string;
      branchId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      durationHours: string;
      status: ScheduleStatus;
    }>(
      `
      SELECT
        MaLichLamViec AS "scheduleId",
        MaNhanVien AS "staffId",
        MaChiNhanh AS "branchId",
        ThuTrongTuan AS "dayOfWeek",
        TO_CHAR(GioBatDau, 'HH24:MI') AS "startTime",
        TO_CHAR(GioKetThuc, 'HH24:MI') AS "endTime",
        ROUND(EXTRACT(EPOCH FROM (GioKetThuc - GioBatDau)) / 3600.0, 2)::text AS "durationHours",
        TrangThai AS "status"
      FROM public.LICH_LAM_VIEC_PT
      WHERE MaChiNhanh = $1
        AND MaNhanVien = $2
        ${activeClause}
      ORDER BY ThuTrongTuan ASC, GioBatDau ASC
      `,
      [params.branchId, params.staffId],
    );

    return res.rows.map((r) => ({
      scheduleId: r.scheduleId,
      staffId: r.staffId,
      branchId: r.branchId,
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
      durationHours: Number(r.durationHours),
      status: r.status,
    }));
  },

  async hasOverlappingSchedule(params: {
    staffId: string;
    branchId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    excludeScheduleId?: string | undefined;
  }): Promise<boolean> {
    const res = await dbPool.query<{ exists: boolean }>(
      `
      SELECT EXISTS(
        SELECT 1
        FROM public.LICH_LAM_VIEC_PT
        WHERE MaNhanVien = $1
          AND MaChiNhanh = $2
          AND ThuTrongTuan = $3
          AND TrangThai = 'Đang áp dụng'
          AND ($6::varchar IS NULL OR MaLichLamViec <> $6)
          AND GioBatDau < $5::time
          AND GioKetThuc > $4::time
      ) AS exists
      `,
      [
        params.staffId,
        params.branchId,
        params.dayOfWeek,
        params.startTime,
        params.endTime,
        params.excludeScheduleId ?? null,
      ],
    );
    return Boolean(res.rows[0]?.exists);
  },

  async createSchedule(params: {
    scheduleId: string;
    staffId: string;
    branchId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }): Promise<void> {
    await dbPool.query(
      `
      INSERT INTO public.LICH_LAM_VIEC_PT
        (MaLichLamViec, MaNhanVien, MaChiNhanh, ThuTrongTuan, GioBatDau, GioKetThuc, TrangThai)
      VALUES ($1, $2, $3, $4, $5::time, $6::time, 'Đang áp dụng')
      `,
      [
        params.scheduleId,
        params.staffId,
        params.branchId,
        params.dayOfWeek,
        params.startTime,
        params.endTime,
      ],
    );
  },

  async findScheduleById(scheduleId: string): Promise<{
    scheduleId: string;
    staffId: string;
    branchId: string;
    status: ScheduleStatus;
  } | null> {
    const res = await dbPool.query<{
      scheduleId: string;
      staffId: string;
      branchId: string;
      status: ScheduleStatus;
    }>(
      `
      SELECT
        MaLichLamViec AS "scheduleId",
        MaNhanVien AS "staffId",
        MaChiNhanh AS "branchId",
        TrangThai AS "status"
      FROM public.LICH_LAM_VIEC_PT
      WHERE MaLichLamViec = $1
      `,
      [scheduleId],
    );
    return res.rows[0] ?? null;
  },

  async updateScheduleStatus(scheduleId: string, status: ScheduleStatus): Promise<void> {
    await dbPool.query(
      `UPDATE public.LICH_LAM_VIEC_PT SET TrangThai = $2 WHERE MaLichLamViec = $1`,
      [scheduleId, status],
    );
  },

  async updateScheduleTime(params: {
    scheduleId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }): Promise<void> {
    await dbPool.query(
      `
      UPDATE public.LICH_LAM_VIEC_PT
      SET ThuTrongTuan = $2,
          GioBatDau = $3::time,
          GioKetThuc = $4::time
      WHERE MaLichLamViec = $1
      `,
      [params.scheduleId, params.dayOfWeek, params.startTime, params.endTime],
    );
  },

  async deleteSchedule(scheduleId: string): Promise<void> {
    await dbPool.query(`DELETE FROM public.LICH_LAM_VIEC_PT WHERE MaLichLamViec = $1`, [scheduleId]);
  },

  async listBranchTrainers(branchId: string): Promise<PtBranchTrainerDto[]> {
    const res = await dbPool.query<PtBranchTrainerDto>(
      `
      SELECT
        MaNhanVien AS "staffId",
        HoTen AS "fullName",
        SDT AS "phone",
        Email AS "email"
      FROM public.NHAN_VIEN
      WHERE MaChiNhanh = $1
        AND LoaiNhanVien = 'HLV'
      ORDER BY HoTen ASC
      `,
      [branchId],
    );
    return res.rows;
  },

  async listBranchActiveSchedules(branchId: string): Promise<PtScheduleItemDto[]> {
    const res = await dbPool.query<{
      scheduleId: string;
      staffId: string;
      branchId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      durationHours: string;
      status: ScheduleStatus;
    }>(
      `
      SELECT
        MaLichLamViec AS "scheduleId",
        MaNhanVien AS "staffId",
        MaChiNhanh AS "branchId",
        ThuTrongTuan AS "dayOfWeek",
        TO_CHAR(GioBatDau, 'HH24:MI') AS "startTime",
        TO_CHAR(GioKetThuc, 'HH24:MI') AS "endTime",
        ROUND(EXTRACT(EPOCH FROM (GioKetThuc - GioBatDau)) / 3600.0, 2)::text AS "durationHours",
        TrangThai AS "status"
      FROM public.LICH_LAM_VIEC_PT
      WHERE MaChiNhanh = $1
        AND TrangThai = 'Đang áp dụng'
      ORDER BY MaNhanVien ASC, ThuTrongTuan ASC, GioBatDau ASC
      `,
      [branchId],
    );
    return res.rows.map((r) => ({
      scheduleId: r.scheduleId,
      staffId: r.staffId,
      branchId: r.branchId,
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
      durationHours: Number(r.durationHours),
      status: r.status,
    }));
  },

  async listAppointments(params: {
    branchId: string;
    staffId?: string | undefined;
    fromDate: string;
    toDate: string;
    status: string;
    search?: string | undefined;
  }): Promise<PtAppointmentItemDto[]> {
    const conditions: string[] = [
      'lh.MaChiNhanh = $1',
      'lh.NgayTap >= $2::date',
      'lh.NgayTap <= $3::date',
    ];
    const values: unknown[] = [params.branchId, params.fromDate, params.toDate];

    if (params.staffId) {
      values.push(params.staffId);
      conditions.push(`lh.MaNhanVien = $${values.length}`);
    }
    if (params.status !== 'all') {
      values.push(params.status);
      conditions.push(`lh.TrangThai = $${values.length}`);
    }
    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(`(hv.MaHoiVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SDT ILIKE $${idx})`);
    }

    const res = await dbPool.query<{
      appointmentId: string;
      memberId: string;
      memberName: string;
      memberPhone: string;
      staffId: string;
      staffName: string;
      branchId: string;
      subscriptionId: string | null;
      packageName: string | null;
      sessionDate: string;
      startTime: string;
      endTime: string;
      status: AppointmentStatus;
      rating: number | null;
      comment: string | null;
    }>(
      `
      SELECT
        lh.MaLichHen AS "appointmentId",
        lh.MaHoiVien AS "memberId",
        hv.HoTen AS "memberName",
        hv.SDT AS "memberPhone",
        lh.MaNhanVien AS "staffId",
        nv.HoTen AS "staffName",
        lh.MaChiNhanh AS "branchId",
        lh.MaDangKy AS "subscriptionId",
        g.TenGoi AS "packageName",
        TO_CHAR(lh.NgayTap, 'YYYY-MM-DD') AS "sessionDate",
        TO_CHAR(lh.BatDau, 'HH24:MI') AS "startTime",
        TO_CHAR(lh.KetThuc, 'HH24:MI') AS "endTime",
        lh.TrangThai AS "status",
        lh.DiemDanhGia AS "rating",
        lh.NhanXet AS "comment"
      FROM public.LICH_HEN_PT lh
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = lh.MaHoiVien
      JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = lh.MaNhanVien
      LEFT JOIN public.DANG_KY_GOI dkg ON dkg.MaDangKy = lh.MaDangKy
      LEFT JOIN public.GOI_DICH_VU g ON g.MaGoi = dkg.MaGoi
      WHERE ${conditions.join(' AND ')}
      ORDER BY lh.NgayTap ASC, lh.BatDau ASC
      `,
      values,
    );

    return res.rows;
  },

  async createAppointment(params: {
    appointmentId: string;
    memberId: string;
    staffId: string;
    branchId: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
  }): Promise<void> {
    await dbPool.query(
      `CALL public.sp_dat_lich_hen_pt($1, $2, $3, $4, $5::date, $6::time, $7::time)`,
      [
        params.appointmentId,
        params.memberId,
        params.staffId,
        params.branchId,
        params.sessionDate,
        params.startTime,
        params.endTime,
      ],
    );
  },

  async findAppointmentById(appointmentId: string): Promise<{
    appointmentId: string;
    staffId: string;
    branchId: string;
    status: AppointmentStatus;
  } | null> {
    const res = await dbPool.query<{
      appointmentId: string;
      staffId: string;
      branchId: string;
      status: AppointmentStatus;
    }>(
      `
      SELECT
        MaLichHen AS "appointmentId",
        MaNhanVien AS "staffId",
        MaChiNhanh AS "branchId",
        TrangThai AS "status"
      FROM public.LICH_HEN_PT
      WHERE MaLichHen = $1
      `,
      [appointmentId],
    );
    return res.rows[0] ?? null;
  },

  async updateAppointmentStatus(
    appointmentId: string,
    status: 'Đã hoàn thành' | 'Hủy',
  ): Promise<void> {
    await dbPool.query(
      `UPDATE public.LICH_HEN_PT SET TrangThai = $2 WHERE MaLichHen = $1`,
      [appointmentId, status],
    );
  },

  async rescheduleAppointment(params: {
    appointmentId: string;
    branchId: string;
    staffId: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
  }): Promise<void> {
    await dbPool.query(
      `CALL public.sp_doi_lich_hen_pt($1, $2, $3, $4::date, $5::time, $6::time)`,
      [
        params.appointmentId,
        params.branchId,
        params.staffId,
        params.sessionDate,
        params.startTime,
        params.endTime,
      ],
    );
  },

  async getTrainerMonthlyStats(params: {
    staffId: string;
    month: number;
    year: number;
  }): Promise<{
    completedSessions: number;
    totalTrainingHours: number;
    avgRating: number | null;
    totalReviews: number;
    weeklySessions: PtWeeklySessionsPointDto[];
    ratingBreakdown: PtRatingBreakdownItemDto[];
  }> {
    const [kpiRes, weeklyRes, breakdownRes] = await Promise.all([
      dbPool.query<{
        completedSessions: string;
        totalHours: string;
        avgRating: string | null;
        totalReviews: string;
      }>(
        `
        SELECT
          COUNT(*) FILTER (WHERE TrangThai = 'Đã hoàn thành')::text AS "completedSessions",
          COALESCE(
            ROUND(
              SUM(EXTRACT(EPOCH FROM (KetThuc - BatDau)) / 3600.0)
              FILTER (WHERE TrangThai = 'Đã hoàn thành'),
              1
            ),
            0
          )::text AS "totalHours",
          ROUND(AVG(DiemDanhGia) FILTER (WHERE DiemDanhGia IS NOT NULL), 1)::text AS "avgRating",
          COUNT(DiemDanhGia)::text AS "totalReviews"
        FROM public.LICH_HEN_PT
        WHERE MaNhanVien = $1
          AND EXTRACT(MONTH FROM NgayTap) = $2
          AND EXTRACT(YEAR FROM NgayTap) = $3
        `,
        [params.staffId, params.month, params.year],
      ),
      dbPool.query<{ weekNum: number; sessions: string }>(
        `
        SELECT
          LEAST(5, CEIL(EXTRACT(DAY FROM NgayTap) / 7.0)::int) AS "weekNum",
          COUNT(*)::text AS "sessions"
        FROM public.LICH_HEN_PT
        WHERE MaNhanVien = $1
          AND TrangThai = 'Đã hoàn thành'
          AND EXTRACT(MONTH FROM NgayTap) = $2
          AND EXTRACT(YEAR FROM NgayTap) = $3
        GROUP BY 1
        ORDER BY 1 ASC
        `,
        [params.staffId, params.month, params.year],
      ),
      dbPool.query<{ stars: number; count: string }>(
        `
        SELECT
          DiemDanhGia::int AS "stars",
          COUNT(*)::text AS "count"
        FROM public.LICH_HEN_PT
        WHERE MaNhanVien = $1
          AND DiemDanhGia IS NOT NULL
          AND EXTRACT(MONTH FROM NgayTap) = $2
          AND EXTRACT(YEAR FROM NgayTap) = $3
        GROUP BY DiemDanhGia
        `,
        [params.staffId, params.month, params.year],
      ),
    ]);

    const k = kpiRes.rows[0];
    const weekMap = new Map<number, number>();
    for (const r of weeklyRes.rows) {
      weekMap.set(r.weekNum, Number(r.sessions));
    }
    const weeklySessions: PtWeeklySessionsPointDto[] = [1, 2, 3, 4, 5].map((w) => ({
      weekLabel: `Tuần ${w}`,
      sessions: weekMap.get(w) ?? 0,
    }));

    const starMap = new Map<number, number>();
    for (const r of breakdownRes.rows) {
      starMap.set(r.stars, Number(r.count));
    }
    const ratingBreakdown: PtRatingBreakdownItemDto[] = [5, 4, 3, 2, 1].map((s) => ({
      stars: s,
      count: starMap.get(s) ?? 0,
    }));

    return {
      completedSessions: Number(k?.completedSessions ?? 0),
      totalTrainingHours: Number(k?.totalHours ?? 0),
      avgRating: k?.avgRating !== null && k?.avgRating !== undefined ? Number(k.avgRating) : null,
      totalReviews: Number(k?.totalReviews ?? 0),
      weeklySessions,
      ratingBreakdown,
    };
  },

  async listTrainerReviews(params: {
    staffId: string;
    month: number;
    year: number;
    stars?: number | undefined;
    sort: 'newest' | 'oldest' | 'highest' | 'lowest';
    page: number;
    pageSize: number;
  }): Promise<{ items: PtReviewItemDto[]; total: number }> {
    const conditions: string[] = [
      'lh.MaNhanVien = $1',
      'lh.DiemDanhGia IS NOT NULL',
      'EXTRACT(MONTH FROM lh.NgayTap) = $2',
      'EXTRACT(YEAR FROM lh.NgayTap) = $3',
    ];
    const values: unknown[] = [params.staffId, params.month, params.year];

    if (params.stars !== undefined) {
      values.push(params.stars);
      conditions.push(`lh.DiemDanhGia = $${values.length}`);
    }

    const whereClause = conditions.join(' AND ');

    let orderBy = 'lh.NgayTap DESC, lh.BatDau DESC';
    if (params.sort === 'oldest') orderBy = 'lh.NgayTap ASC, lh.BatDau ASC';
    else if (params.sort === 'highest') orderBy = 'lh.DiemDanhGia DESC, lh.NgayTap DESC';
    else if (params.sort === 'lowest') orderBy = 'lh.DiemDanhGia ASC, lh.NgayTap DESC';

    const countRes = await dbPool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM public.LICH_HEN_PT lh WHERE ${whereClause}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      appointmentId: string;
      memberId: string;
      memberName: string;
      sessionDate: string;
      rating: number;
      comment: string | null;
    }>(
      `
      SELECT
        lh.MaLichHen AS "appointmentId",
        lh.MaHoiVien AS "memberId",
        hv.HoTen AS "memberName",
        TO_CHAR(lh.NgayTap, 'YYYY-MM-DD') AS "sessionDate",
        lh.DiemDanhGia AS "rating",
        lh.NhanXet AS "comment"
      FROM public.LICH_HEN_PT lh
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = lh.MaHoiVien
      WHERE ${whereClause}
      ORDER BY ${orderBy}
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return { total, items: dataRes.rows };
  },
};
