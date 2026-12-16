import raw from './cchSurData.json'

export type ScrapedCard = {
  tarjeta_num: number
  tipo_contenido: string
  titulo: string
  enlace: string
  tipo_enlace: string
  imagen: string
  imagen_alt: string
}

type ScrapedSection = {
  seccion_num: number
  tipo: string
  nivel: number
  encabezado: string
  tarjetas?: ScrapedCard[]
}

type NavSub = { sub_seccion: string; url: string | null }
type NavSection = { seccion: string; url: string | null; sub_secciones: NavSub[] }

type ScrapedData = {
  navegacion: { nombre: string; secciones: NavSection[] }[]
  pagina: {
    secciones: ScrapedSection[]
    pie_de_pagina: {
      texto: string
      lineas: string[]
      enlaces: { texto: string; enlace: string; tipo_enlace: string }[]
    }
    contacto: { redes_sociales: Record<string, string[]> }
  }
}

const data = raw as unknown as ScrapedData

function section(name: string): ScrapedSection | undefined {
  return data.pagina.secciones.find((s) => s.encabezado === name)
}

export const navSections: NavSection[] = data.navegacion?.[0]?.secciones ?? []
export const infoGeneral: ScrapedCard[] = section('Información General')?.tarjetas ?? []
export const recursosAlumno: ScrapedCard[] = section('Recursos para el Alumno')?.tarjetas ?? []
export const publicaciones: ScrapedCard[] = section('Publicaciones')?.tarjetas ?? []
export const gacetas: ScrapedCard[] = section('Gacetas Unam')?.tarjetas ?? []
export const pie = data.pagina.pie_de_pagina
export const redes = data.pagina.contacto.redes_sociales

export const tipoLabel: Record<string, string> = {
  documento: 'Documento',
  pagina: 'Sitio',
  imagen: 'Imagen',
  red_social: 'Video / red',
}

export function cardLabel(card: ScrapedCard): string {
  return tipoLabel[card.tipo_enlace] ?? 'Aviso'
}