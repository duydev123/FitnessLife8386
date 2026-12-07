import { Badge, Card } from '../../components/ui';

interface ScaffoldPageProps {
  title: string;
  roleLabel: string;
  tables: readonly string[];
  description: string;
}

export function ScaffoldPage({ title, roleLabel, tables, description }: ScaffoldPageProps) {
  return (
    <Card
      title={title}
      subtitle={description}
      actions={
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Badge tone="warning">PLACEHOLDER — NOT IMPLEMENTED</Badge>
          <Badge tone="info">{roleLabel}</Badge>
        </div>
      }
    >
      <div style={{ fontSize: '0.875rem', color: 'var(--fl-text-secondary)' }}>
        <p style={{ marginTop: 0 }}>
          <strong>Phase 1 Scaffold Placeholder:</strong> Route guard, layout shell, and breadcrumb navigation
          are wired. Business queries and interactive forms are intentionally deferred to upcoming phases.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontWeight: 600 }}>Target DB Tables / Views:</span>
          {tables.map((table) => (
            <Badge key={table} tone="neutral">
              <span className="mono">{table}</span>
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}
