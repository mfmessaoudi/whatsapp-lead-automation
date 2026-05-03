export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getWorkspaceId(): string {
  return localStorage.getItem("workspace_id") ?? "";
}
