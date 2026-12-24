import { EditorContent, useEditor } from '@tiptap/react'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useRef } from 'react'

type Props = { initial: string; etiquette: string; indication: string; onEnregistrer: (html: string) => void }

// Éditeur de texte riche, enregistré 0,5 s après la dernière frappe.
export default function Editeur({ initial, etiquette, indication, onEnregistrer }: Props) {
  const enAttente = useRef<string | null>(null)
  const minuterie = useRef<number | undefined>(undefined)
  const sauver = useRef(onEnregistrer)
  useEffect(() => { sauver.current = onEnregistrer })
  const enregistrer = () => {
    window.clearTimeout(minuterie.current)
    if (enAttente.current === null) return
    sauver.current(enAttente.current)
    enAttente.current = null
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [3] }, codeBlock: false, code: false }),
      Placeholder.configure({ placeholder: indication }),
    ],
    content: initial,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { 'aria-label': etiquette, class: 'editeur-zone' } },
    onUpdate: ({ editor }) => {
      enAttente.current = editor.isEmpty ? '' : editor.getHTML()
      window.clearTimeout(minuterie.current)
      minuterie.current = window.setTimeout(enregistrer, 500)
    },
  })

  // Ne rien perdre en quittant la page ou en changeant de sourate.
  useEffect(() => {
    window.addEventListener('pagehide', enregistrer)
    return () => {
      window.removeEventListener('pagehide', enregistrer)
      enregistrer()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- enregistrer ne lit que des refs
  }, [])

  if (!editor) return null
  const outils = [
    { nom: 'Titre', actif: editor.isActive('heading'), faire: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { nom: 'Gras', actif: editor.isActive('bold'), faire: () => editor.chain().focus().toggleBold().run() },
    { nom: 'Italique', actif: editor.isActive('italic'), faire: () => editor.chain().focus().toggleItalic().run() },
    { nom: 'Liste', actif: editor.isActive('bulletList'), faire: () => editor.chain().focus().toggleBulletList().run() },
    { nom: 'Citation', actif: editor.isActive('blockquote'), faire: () => editor.chain().focus().toggleBlockquote().run() },
  ]
  return (
    <div className="editeur">
      <div className="barre-outils" role="toolbar" aria-label="Mise en forme">
        {outils.map((o) => (
          <button key={o.nom} aria-pressed={o.actif} onMouseDown={(e) => e.preventDefault()} onClick={o.faire}>
            {o.nom}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
