import { useEffect } from 'react'

import styles from './PaymentErrorModal.module.css'

type PaymentErrorModalProps = {
    open: boolean
    onClose: () => void
    onBackToPayment: () => void
}

export const PaymentErrorModal = ({ open, onClose, onBackToPayment }: PaymentErrorModalProps) => {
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
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="payment-error-title">
                <header className={styles.header}>
                    <h2 className={styles.title} id="payment-error-title">
                        Error
                    </h2>
                    <button className={styles['close-button']} type="button" aria-label="Close" onClick={onClose}>
                        <span aria-hidden="true">×</span>
                    </button>
                </header>

                <div className={styles.body}>
                    <p className={styles.message}>Transaction failed. Please, write to support</p>
                    <button className={styles.action} type="button" onClick={onBackToPayment}>
                        Back to payment
                    </button>
                </div>
            </section>
        </div>
    )
}
