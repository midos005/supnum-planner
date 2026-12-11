/** Panneau « Ajouter » (bouton central) : formulaire d'échéance ou de cours. */
import { useI18n } from '../i18n/I18nContext.jsx'
import { Sheet } from '../ui/index.js'
import ItemForm from './ItemForm.jsx'

export default function AddSheet({ open, today, initial, defaultType, onSubmit, onClose }) {
  const { t } = useI18n()
  if (!open) return null
  return (
    <Sheet title={initial ? t('form.editTitle') : t('form.addTitle')} onClose={onClose}>
      <ItemForm bare initial={initial} defaultType={defaultType} today={today} onSubmit={onSubmit} onCancel={onClose} />
    </Sheet>
  )
}
