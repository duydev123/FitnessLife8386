# Testing Strategy

## 1. Frontend (`client/`)
- **Type-check & Build**: `npm run build` (`tsc -b && vite build`)
- **Linting**: `npm run lint` (`oxlint`)

## 2. Backend (`server/`)
- **Type-check**: `npm run typecheck` (`tsc --noEmit`)
- **Build**: `npm run build` (`tsc`)
- **Health Verification**: Start server and verify `GET /api/v1/health` returns `200 OK` (with DB status).

## 3. Database (`database/`)
Existing database verification suites remain unchanged:
- `database/step5_optimization/tests/regression_test.sql`
- `database/step5_optimization/tests/test_partition_global_uniqueness.py`
- `database/step5_optimization/tests/test_review_verification.py`
- `database/step6_benchmark/runners/validate_data.py`

