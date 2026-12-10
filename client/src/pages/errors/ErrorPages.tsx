import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui';

export function UnauthorizedPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-[520px]">
        <Card
          title="403 — Không có quyền truy cập"
          subtitle="Vai trò hiện tại của bạn không có quyền truy cập vào trang này."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/login">
              <Button variant="primary">Đăng nhập tài khoản khác</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-[520px]">
        <Card
          title="404 — Không tìm thấy trang"
          subtitle="Đường dẫn bạn yêu cầu không tồn tại hoặc đã được thay đổi."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/login">
              <Button variant="outline">Quay lại đăng nhập</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
