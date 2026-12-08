export type StockStatus = 'Bình thường' | 'Sắp hết hàng' | 'Hết hàng';
export type TransferStatus = 'Chờ duyệt' | 'Đang chuyển' | 'Hoàn thành' | 'Hủy';

export interface InventorySummaryDto {
  branchId: string;
  branchName: string;
  skuCount: number;
  totalStockUnits: number;
  lowStockCount: number;
  pendingTransfersCount: number;
  totalTransfersCount: number;
  branches: Array<{ branchId: string; branchName: string }>;
}

export interface BranchStockItemDto {
  branchId: string;
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number;
  stockQty: number;
  warningThreshold: number;
  status: StockStatus;
}

export interface BranchStockListResponseDto {
  items: BranchStockItemDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TransferLineItemDto {
  detailId: string;
  productId: string;
  productName: string;
  quantity: number;
}

export interface StockTransferDto {
  transferId: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  staffId: string;
  staffName: string;
  createdAt: string;
  status: TransferStatus;
  direction: 'outgoing' | 'incoming';
  items: TransferLineItemDto[];
  totalQuantity: number;
}

export interface TransferListResponseDto {
  items: StockTransferDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
