/** Modo prueba: se activa agregando ?debug=1 a la dirección. Permite jugar con varios jugadores desde un solo celular. */
export const DEBUG: boolean =
  typeof window !== 'undefined' && new URLSearchParams(window.location?.search ?? '').has('debug')
