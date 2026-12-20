import { OrganizationDetailView } from '@/features/organizations';

interface OrganizationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrganizationDetailPage({ params }: OrganizationDetailPageProps) {
  const { id } = await params;
  return <OrganizationDetailView organizationId={id} />;
}
