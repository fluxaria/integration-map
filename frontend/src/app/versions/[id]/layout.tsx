import type { ReactNode } from 'react';
import { VersionDetailShell } from '@/features/versions';

interface VersionDetailLayoutProps {
  children: ReactNode;
  params: Promise<{ id: string }>;
}

export default async function VersionDetailLayout({ children, params }: VersionDetailLayoutProps) {
  const { id } = await params;
  return <VersionDetailShell versionId={id}>{children}</VersionDetailShell>;
}
