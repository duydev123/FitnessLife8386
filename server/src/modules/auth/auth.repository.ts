import { dbPool } from '../../config/database.js';

export interface MemberLookupRow {
  MaHoiVien: string;
  HoTen: string;
  SDT: string;
  Email: string;
}

export interface StaffLookupRow {
  MaNhanVien: string;
  MaChiNhanh: string;
  HoTen: string;
  LoaiNhanVien: string;
}

export const authRepository = {
  async findMemberByIdentifier(identifier: string): Promise<MemberLookupRow | null> {
    const result = await dbPool.query<MemberLookupRow>(
      `SELECT
         mahoivien AS "MaHoiVien",
         hoten AS "HoTen",
         sdt AS "SDT",
         email AS "Email"
       FROM hoi_vien
       WHERE mahoivien = $1 OR sdt = $1 OR email = $1
       LIMIT 1`,
      [identifier],
    );
    return result.rows[0] ?? null;
  },

  async findStaffByIdentifier(identifier: string): Promise<StaffLookupRow | null> {
    const result = await dbPool.query<StaffLookupRow>(
      `SELECT
         manhanvien AS "MaNhanVien",
         machinhanh AS "MaChiNhanh",
         hoten AS "HoTen",
         loainhanvien AS "LoaiNhanVien"
       FROM nhan_vien
       WHERE manhanvien = $1 OR sdt = $1 OR email = $1
       LIMIT 1`,
      [identifier],
    );
    return result.rows[0] ?? null;
  },
};
