# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML/CSS estático para la página pública (respuesta del usuario). La administración con roles (super admin, secretaría, departamento) necesita backend; su stack está pendiente de decidir.

## Users

- **Usuario principal:** alumnos actuales del CCH Sur, que buscan convocatorias, avisos, trámites y autocuidado.
- **Otras audiencias confirmadas en el plan:** aspirantes y familias, personal y comunidad en general. Son secundarias en la portada.
- **Personal de secretarías y departamentos:** publica y aprueba contenido desde el panel (fuera de la portada pública).

## Product Purpose

Portal oficial del CCH Sur (Colegio de Ciencias y Humanidades, UNAM) que centraliza la información general del plantel. El contenido lo administran las secretarías y sus departamentos, con aprobación por roles.

Éxito: un alumno encuentra en pocos segundos la convocatoria, el aviso o el trámite que busca.

## Positioning

Portal institucional con contenido autoadministrable, organizado por secretaría. Cada secretaría arma su propio menú de secciones; una sección solo aparece en el menú si tiene contenido publicado.

## Operating Context

- Contenido típico: carruseles, PDF, imágenes y videos de YouTube embebidos.
- Vista previa y ficha en marco 16:9 con recorte centrado, sin deformar.
- Avisos urgentes: solo en la portada, solo los publica el super admin, máximo 3, con formato de aviso o PDF.
- Flujo de estados: borrador, pendiente, publicado, rechazado. Editar un publicado lo devuelve a pendiente.

## Capabilities and Constraints

- Roles y permisos se validan en servidor (no solo en la interfaz).
- Bitácora de aprobación, rechazo y despublicación (usuario y fecha).
- Paths fijos por secretaría (por ejemplo `/secretaria-academica`).
- Pendiente de definir: servidor y hosting, base de datos, método de autenticación (local, LDAP o SSO), lista real de secretarías y paths, límites de carga, si una secretaría aprueba lo propio, caducidad de avisos urgentes, quién borra contenido publicado, notificaciones por correo y ambiente de staging.

## Brand Commitments

- Identidad UNAM: azul institucional (PMS 654, `#003D79`) y dorado (PMS 1245, `#D59F0F`) como acento. Escudo UNAM en versión positiva sobre fondos claros.
- Tipografía institucional: la guía UNAM sugiere Arial o Helvetica para documentos y web.
- Sin cliché de IA (degradados morados, paletas crema con terracota genéricas).
- Logo del CCH Sur y manual de identidad propio: pendientes de confirmar.

## Evidence on Hand

- Contenido visible en https://www.cch-sur.unam.mx/ (menú e información general: Cultural Diciembre, Convocatoria FREM 2026, Autenticación de correo institucional, Violencia de género, Autocuidado físico y mental, Ubicación).
- Propuesta visual previa en Figma: https://www.figma.com/design/dq6I98EBXgdjOJamh2LoMg (placeholders para logo, fotos y dirección).
- No hay fotos reales, dirección ni correo confirmados. No inventar datos de contacto ni cifras.

## Product Principles

1. Lo primero que ve el alumno es lo urgente y lo vigente, no la institución.
2. Cada sección existe solo si tiene contenido publicado; el menú nunca muestra secciones vacías.
3. La autoridad de publicar se define por rol y se valida en servidor.
4. La identidad UNAM se respeta; el diseño es sobrio y legible, no decorativo.

## Accessibility & Inclusion

Pendiente de confirmar estándar. Supuesto de trabajo, marcado: WCAG 2.1 AA (contraste de texto 4.5:1, navegación por teclado, texto alternativo en imágenes).
