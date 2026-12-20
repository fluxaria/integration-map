export const ROUTES = {
  home: '/',
  organizations: '/organizations',
  organizationDetail: (id: string) => `/organizations/${id}`,
  projectDetail: (id: string) => `/projects/${id}`,
  versionDetail: (id: string) => `/versions/${id}`,
} as const;
