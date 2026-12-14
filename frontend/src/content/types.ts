export type PublicContentItem = {
  block_id: string
  slug: string
  title: string
  placement_key: string
  sort_order: number
  component_type_key: string
  revision_id: string
  payload: Record<string, unknown>
  schema_version: number
  secretariat_slug: string
  department_slug: string
}

export type PublicContentResponse = {
  items: PublicContentItem[]
}

export function text(payload: Record<string, unknown>, key: string): string | undefined {
  const value = payload[key]
  return typeof value === 'string' && value.trim() ? value : undefined
}
