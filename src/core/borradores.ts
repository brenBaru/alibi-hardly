import type { Draft } from './builder'

const KEY = 'alibi-hardly-borradores'

export function listDrafts(): Draft[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? (list as Draft[]).sort((a, b) => b.updatedAt - a.updatedAt) : []
  } catch {
    return []
  }
}

/** Guarda (o reemplaza) un borrador. Devuelve false si el navegador no tiene lugar o no deja guardar. */
export function saveDraft(d: Draft): boolean {
  try {
    const rest = listDrafts().filter((x) => x.draftId !== d.draftId)
    window.localStorage.setItem(KEY, JSON.stringify([{ ...d, updatedAt: Date.now() }, ...rest]))
    return true
  } catch {
    return false
  }
}

export function deleteDraft(id: string): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(listDrafts().filter((x) => x.draftId !== id)))
  } catch {
    /* sin almacenamiento: no hay nada que borrar */
  }
}
