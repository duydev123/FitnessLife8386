export type StockStatus = 'Bình thường' | 'Sắp hết hàng' | 'Hết hàng';
export type TransferStatus = 'Chờ duyệt' | 'Đang chuyển' | 'Hoàn thành' | 'Hủy';

export interface InventorySummary {
  branchId: string;
  branchName: string;
  skuCount: number;
  totalStockUnits: number;
  lowStockCount: number;
  pendingTransfersCount: number;
  totalTransfersCount: number;
  branches: Array<{ branchId: string; branchName: string }>;
}

export interface BranchStockItem {
  branchId: string;
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number;
  stockQty: number;
  warningThreshold: number;
  status: StockStatus;
}

export interface BranchStockListResponse {
  items: BranchStockItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TransferLineItem {
  detailId: string;
  productId: string;
  productName: string;
  quantity: number;
}

export interface StockTransfer {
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
  items: TransferLineItem[];
  totalQuantity: number;
}

export interface TransferListResponse {
  items: StockTransfer[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
