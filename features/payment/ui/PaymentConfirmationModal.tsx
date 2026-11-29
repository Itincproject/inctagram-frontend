import { useEffect, useId, useState } from 'react'

import styles from './PaymentConfirmationModal.module.css'

type PaymentConfirmationModalProps = {
    open: boolean
    onClose: () => void
    onConfirm: () => void | Promise<void>
    isSubmitting?: boolean
    errorMessage?: string
}

export const PaymentConfirmationModal = ({
    open,
    onClose,
    onConfirm,
    isSubmitting = false,
    errorMessage,
}: PaymentConfirmationModalProps) => {
    const [isAgreed, setIsAgreed] = useState(false)
    const titleId = useId()

    useEffect(() => {
        if (!open) return

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isSubmitting) {
                setIsAgreed(false)
                onClose()
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [open, onClose, isSubmitting])

    if (!open) return null

    const handleClose = () => {
        setIsAgreed(false)
        onClose()
    }

    const handleConfirm = () => {
        void onConfirm()
    }

    return (
        <div
            className={styles.overlay}
            onMouseDown={(event) => event.target === event.currentTarget && !isSubmitting && handleClose()}
        >
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby={titleId}>
                <header className={styles.header}>
                    <h2 className={styles.title} id={titleId}>
                        Create payment
                    </h2>
                    <button
                        className={styles['close-button']}
                        type="button"
                        aria-label="Close"
                        onClick={handleClose}
                        disabled={isSubmitting}
                    >
                        <span aria-hidden="true">×</span>
                    </button>
                </header>

                <div className={styles.content}>
                    <p className={styles.description}>
                        Auto-renewal will be enabled with this payment. You can disable it anytime in your profile
                        settings
                    </p>
                    {errorMessage && <p role="alert">{errorMessage}</p>}

                    <label className={styles.agreement}>
                        <input
                            type="checkbox"
                            checked={isAgreed}
                            onChange={(event) => setIsAgreed(event.target.checked)}
                        />
                        <span>I agree</span>
                    </label>

                    <button
                        className={styles['confirm-button']}
                        type="button"
                        disabled={!isAgreed || isSubmitting}
                        onClick={handleConfirm}
                    >
                        {isSubmitting ? 'Redirecting…' : 'OK'}
                    </button>
                </div>
            </section>
        </div>
    )
}
