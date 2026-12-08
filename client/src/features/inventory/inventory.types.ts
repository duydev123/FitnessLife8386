export interface InventoryStock {
  branchId: string;
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number | string;
  quantity: number | string;
  warningThreshold: number | string;
  status: 'Hết hàng' | 'Sắp hết hàng' | 'Bình thường';
}

export interface BranchOption {
  branchId: string;
  branchName: string;
  address: string;
}

export interface TransferItem {
  productId: string;
  productName: string;
  quantity: number | string;
}

export interface InventoryTransfer {
  transferId: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  createdAt: string;
  status: 'Chờ duyệt' | 'Đang chuyển' | 'Hoàn thành' | 'Hủy';
  requestedBy: string;
  items: TransferItem[];
}

export interface TransferItemInput {
  productId: string;
  quantity: number;
}
