import { useEffect, useRef } from 'react'
export type Confirmation = { title: string; description: string; action: string; danger?: boolean; run: () => void }
export function ConfirmAction({ confirmation, close }: { confirmation: Confirmation; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className="confirm-dialog" onCancel={close}>
    <h2>{confirmation.title}</h2><p>{confirmation.description}</p>
    <div className="tag-actions">
      <button className="secondary" onClick={close} autoFocus>Cancel</button>
      <button className={confirmation.danger ? 'danger-button' : 'primary'} onClick={() => { confirmation.run(); close() }}>{confirmation.action}</button>
    </div>
  </dialog>
}
export function WorkspaceSkeleton() {
  return <div className="skeleton" role="status" aria-label="Loading workspace">
    <div/><div/><div/><span className="sr">Loading workspace</span>
  </div>
}
