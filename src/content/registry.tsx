import type { PublicContentItem } from './types'
import { text } from './types'

type BlockProps = {
  item: PublicContentItem
}

function kicker(item: PublicContentItem, fallback: string) {
  return text(item.payload, 'category') ?? text(item.payload, 'kicker') ?? fallback
}

function headline(item: PublicContentItem) {
  return text(item.payload, 'headline') ?? text(item.payload, 'title') ?? item.title
}

function BannerAviso({ item }: BlockProps) {
  return (
    <>
      <time>{kicker(item, 'Aviso')}</time>
      <h3>{headline(item)}</h3>
      <span className="news-go" aria-hidden="true">→</span>
    </>
  )
}

function TarjetaConvocatoria({ item }: BlockProps) {
  const deadline = text(item.payload, 'closes_at') ?? text(item.payload, 'deadline')
  return (
    <>
      <time>{deadline ? `Cierra ${deadline}` : kicker(item, 'Convocatoria')}</time>
      <h3>{headline(item)}</h3>
      <span className="news-go" aria-hidden="true">→</span>
    </>
  )
}

function ListaEnlaces({ item }: BlockProps) {
  const links = Array.isArray(item.payload.links) ? item.payload.links : []
  const usable = links.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const record = entry as Record<string, unknown>
    const label = text(record, 'label')
    const href = text(record, 'url') ?? text(record, 'href')
    if (!label || !href) return []
    return [{ label, href }]
  })

  return (
    <div className="published-links">
      <h3>{item.title}</h3>
      <ul>
        {usable.map((link) => (
          <li key={link.href}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const COMPONENT_REGISTRY = {
  banner_aviso: BannerAviso,
  tarjeta_convocatoria: TarjetaConvocatoria,
  lista_enlaces: ListaEnlaces,
} as const

export type ComponentTypeKey = keyof typeof COMPONENT_REGISTRY

export function ContentBlock({ item }: BlockProps) {
  const key = item.component_type_key as ComponentTypeKey
  const View = COMPONENT_REGISTRY[key]
  if (!View) {
    return (
      <>
        <time>{item.component_type_key}</time>
        <h3>{item.title}</h3>
        <span className="news-go" aria-hidden="true">→</span>
      </>
    )
  }
  return <View item={item} />
}

export function blockHref(item: PublicContentItem) {
  return (
    text(item.payload, 'href') ??
    text(item.payload, 'external_url') ??
    text(item.payload, 'document_url') ??
    `/${item.secretariat_slug}/${item.slug}`
  )
}

export function blockImage(item: PublicContentItem) {
  return text(item.payload, 'image_url')
}
