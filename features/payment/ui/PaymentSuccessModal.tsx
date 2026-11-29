import { useEffect } from 'react'

import styles from './PaymentSuccessModal.module.css'

type PaymentSuccessModalProps = {
    open: boolean
    onClose: () => void
}

export const PaymentSuccessModal = ({ open, onClose }: PaymentSuccessModalProps) => {
    useEffect(() => {
        if (!open) return

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose()
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [open, onClose])

    if (!open) return null

    return (
        <div className={styles.overlay} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="payment-success-title">
                <header className={styles.header}>
                    <h2 className={styles.title} id="payment-success-title">
                        Success
                    </h2>
                    <button className={styles['close-button']} type="button" aria-label="Close" onClick={onClose}>
                        <span aria-hidden="true">×</span>
                    </button>
                </header>

                <div className={styles.body}>
                    <p className={styles.message}>Payment was successful!</p>
                    <button className={styles.action} type="button" onClick={onClose}>
                        OK
                    </button>
                </div>
            </section>
        </div>
    )
}
