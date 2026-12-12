// Texte sans mise en forme, pour l'aperçu des cartes et la recherche.
export const texteBrut = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
export const dateCourte = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
