// Texte sans mise en forme, pour l'aperçu des cartes et la recherche (une espace entre deux paragraphes).
export const texteBrut = (html: string) =>
  new DOMParser().parseFromString(html.replace(/<br>|<\/(p|h3|li)>/g, '$& '), 'text/html').body.textContent ?? ''
// « 2026-12-12 » lu en heure locale (new Date('2026-12-12') serait en UTC et pourrait tomber la veille).
export const jourLocal = (date: string) => {
  const [a, m, j] = date.split('-').map(Number)
  return new Date(a, m - 1, j)
}
// « déc. », ou « déc. 2025 » si ce n'est pas l'année en cours.
export const moisCourt = (jour: Date) =>
  jour.toLocaleDateString('fr-FR', { month: 'short', year: jour.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
