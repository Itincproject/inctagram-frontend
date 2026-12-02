'use client'

import { useEffect, useMemo, useState } from 'react'

import {
    type BillingPeriod,
    useCreateBillingCheckoutMutation,
    useGetBillingCheckoutQuery,
    useGetBillingPlansQuery,
    useGetBillingSubscriptionQuery,
    useUpdateBillingAutoRenewalMutation,
} from '@/features/payment/api/billingApi'
import styles from './PaymentSettings.module.css'
import { PayPalIcon, StripeIcon } from './PaymentIcons'
import { PaymentConfirmationModal } from './PaymentConfirmationModal'
import { PaymentErrorModal } from './PaymentErrorModal'
import { PaymentSuccessModal } from './PaymentSuccessModal'

type AccountType = 'personal' | 'business'
type PaymentMethod = 'stripe' | 'paypal'

const formatSubscriptionDate = (value?: string | null) => {
    if (!value) return '—'

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'

    return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date)
}

const getCheckoutErrorMessage = (error: unknown) => {
    if (error instanceof Error) return error.message
    if (typeof error !== 'object' || error === null) return 'Неизвестная ошибка оплаты.'

    const apiError = error as { status?: string | number; data?: unknown; error?: string }
    const data = apiError.data
    let message = ''

    if (typeof data === 'string') {
        message = data
    } else if (typeof data === 'object' && data !== null) {
        const body = data as { message?: unknown; detail?: unknown; title?: unknown }
        if (typeof body.message === 'string') message = body.message
        else if (typeof body.detail === 'string') message = body.detail
        else if (typeof body.title === 'string') message = body.title
    }

    if (message && apiError.status) return `Ошибка API ${apiError.status}: ${message}`
    if (apiError.status) return `Ошибка API ${apiError.status}. Проверьте авторизацию и данные тарифа.`
    if (apiError.error) return apiError.error

    return 'Не удалось открыть страницу оплаты. Попробуйте ещё раз.'
}

const getCheckoutOutcome = (status: string): 'success' | 'error' | null => {
    const normalizedStatus = status.trim().toUpperCase()

    if (/SUCCESS|SUCCEEDED|COMPLETED|PAID/.test(normalizedStatus)) return 'success'
    if (/FAILED|CANCEL|EXPIRED|ERROR|DECLINED|REJECTED/.test(normalizedStatus)) return 'error'

    return null
}

export const PaymentSettings = () => {
    const [accountType, setAccountType] = useState<AccountType>('personal')
    const [selectedPlanId, setSelectedPlanId] = useState('')
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe')
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
    const [checkoutError, setCheckoutError] = useState('')
    const [idempotencyKey, setIdempotencyKey] = useState('')
    const [pendingCheckoutId, setPendingCheckoutId] = useState('')
    const [paymentOutcome, setPaymentOutcome] = useState<'success' | 'error' | null>(null)
    const {
        data: plans = [],
        isLoading,
        isError,
        refetch,
    } = useGetBillingPlansQuery(undefined, {
        skip: accountType !== 'business',
        refetchOnMountOrArgChange: true,
    })
    const [createCheckout, { isLoading: isCreatingCheckout }] = useCreateBillingCheckoutMutation()
    const [updateAutoRenewal, { isLoading: isUpdatingAutoRenewal, isError: isAutoRenewalError }] =
        useUpdateBillingAutoRenewalMutation()
    const { data: subscription, refetch: refetchSubscription } = useGetBillingSubscriptionQuery(undefined, {
        pollingInterval: pendingCheckoutId ? 3000 : 0,
        refetchOnMountOrArgChange: true,
    })
    const { data: checkoutStatus } = useGetBillingCheckoutQuery(pendingCheckoutId, {
        skip: !pendingCheckoutId,
        pollingInterval: pendingCheckoutId ? 3000 : 0,
    })

    const hasActiveStripeSubscription = subscription?.accountType.toUpperCase() === 'BUSINESS'
    const additionalPeriods = (subscription?.upcomingPeriods ?? []).filter((period): period is BillingPeriod =>
        Boolean(period),
    )
    const currentPlan = subscription?.currentPeriod
        ? plans.find((plan) => plan.planId === subscription.currentPeriod?.planId)
        : undefined

    useEffect(() => {
        if (hasActiveStripeSubscription) setAccountType('business')
    }, [hasActiveStripeSubscription])

    useEffect(() => {
        const checkoutId = sessionStorage.getItem('pendingStripeCheckoutId')
        if (!checkoutId) return

        setPendingCheckoutId(checkoutId)
        setAccountType('business')
    }, [])

    useEffect(() => {
        const outcome = checkoutStatus ? getCheckoutOutcome(checkoutStatus.status) : null
        if (!pendingCheckoutId || !outcome) return

        const outcomeTimeoutId = window.setTimeout(() => setPaymentOutcome(outcome), 0)
        void refetchSubscription().finally(() => {
            sessionStorage.removeItem('pendingStripeCheckoutId')
            sessionStorage.removeItem('pendingStripeCheckoutStartedAt')
            setPendingCheckoutId('')
        })

        return () => window.clearTimeout(outcomeTimeoutId)
    }, [checkoutStatus, pendingCheckoutId, refetchSubscription])

    useEffect(() => {
        if (!pendingCheckoutId) return

        const startedAt = Number(sessionStorage.getItem('pendingStripeCheckoutStartedAt'))
        const remainingMs = Math.max(0, 120_000 - (Date.now() - startedAt))
        const timeoutId = window.setTimeout(() => {
            sessionStorage.removeItem('pendingStripeCheckoutId')
            sessionStorage.removeItem('pendingStripeCheckoutStartedAt')
            setPendingCheckoutId('')
        }, remainingMs)

        return () => window.clearTimeout(timeoutId)
    }, [pendingCheckoutId])

    const selectedPlan = useMemo(
        () => plans.find((plan) => plan.planId === selectedPlanId) ?? plans[0],
        [plans, selectedPlanId],
    )

    const formatPlanLabel = (plan: (typeof plans)[number]) => {
        const normalizedCurrency = plan.currency.toUpperCase()
        const currencyFormatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: normalizedCurrency,
        })
        const fractionDigits = currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2
        const amount = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: normalizedCurrency,
            minimumFractionDigits: 0,
            maximumFractionDigits: fractionDigits,
        }).format(plan.amountMinor / 10 ** fractionDigits)

        const nameWithSingularDay = plan.name.replace(/^(\d+)\s+days$/i, '$1 Day')
        const period = plan.interval.toLowerCase() === 'month' ? 'month' : nameWithSingularDay

        return `${amount} per ${period}`
    }

    const openPaymentModal = (method: PaymentMethod) => {
        setCheckoutError('')
        setIdempotencyKey(crypto.randomUUID())
        setPaymentMethod(method)
        setIsPaymentModalOpen(true)
    }

    const closePaymentModal = () => {
        if (isCreatingCheckout) return
        setIsPaymentModalOpen(false)
        setIdempotencyKey('')
        setCheckoutError('')
    }

    const startCheckout = async () => {
        if (paymentMethod !== 'stripe') {
            setCheckoutError('Оплата через PayPal пока не подключена.')
            return
        }
        if (!selectedPlan || !idempotencyKey) return

        setCheckoutError('')
        try {
            const { checkoutId, checkoutUrl } = await createCheckout({
                planId: selectedPlan.planId,
                autoRenewalConsent: true,
                idempotencyKey,
            }).unwrap()

            const url = new URL(checkoutUrl)
            if (url.protocol !== 'https:') throw new Error('Сервер вернул ссылку оплаты без HTTPS.')

            sessionStorage.setItem('pendingStripeCheckoutId', checkoutId)
            sessionStorage.setItem('pendingStripeCheckoutStartedAt', Date.now().toString())
            window.location.assign(url.toString())
        } catch (error) {
            setCheckoutError(getCheckoutErrorMessage(error))
        }
    }

    return (
        <section className={styles.wrapper} aria-label="Account management">
            {hasActiveStripeSubscription && subscription && (
                <div className={styles.subscriptionSection} aria-live="polite">
                    <h2 className={styles.title}>Current Subscription:</h2>
                    <div className={styles.subscriptionDetails}>
                        {subscription.currentPeriod && (
                            <div className={styles.subscriptionPeriodRow}>
                                <span className={styles.subscriptionPlanName}>
                                    {currentPlan ? formatPlanLabel(currentPlan) : subscription.currentPeriod.planId}
                                </span>
                                <div className={styles.subscriptionDateSummary}>
                                    <div className={styles.subscriptionDetail}>
                                        <span className={styles.subscriptionLabel}>Expire at</span>
                                        <span className={styles.subscriptionValue}>
                                            {formatSubscriptionDate(
                                                subscription.expiresAt ?? subscription.currentPeriod.endsAt,
                                            )}
                                        </span>
                                    </div>
                                    <div className={styles.subscriptionDetail}>
                                        <span className={styles.subscriptionLabel}>Next payment</span>
                                        <span className={styles.subscriptionValue}>
                                            {subscription.autoRenewal
                                                ? formatSubscriptionDate(subscription.nextPaymentAt ?? additionalPeriods[0]?.startsAt)
                                                : '—'
                                            }
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                        {additionalPeriods.map((period) => {
                            const plan = plans.find((item) => item.planId === period.planId)

                            return (
                                <div
                                    className={styles.subscriptionPeriodRow}
                                    key={`${period.planId}-${period.startsAt}-${period.endsAt}`}
                                >
                                    <span className={styles.subscriptionPlanName}>
                                        {plan ? formatPlanLabel(plan) : period.planId}
                                    </span>
                                    <div className={styles.subscriptionDateSummary}>
                                        <div className={styles.subscriptionDetail}>
                                            <span className={styles.subscriptionLabel}>Starts at</span>
                                            <span className={styles.subscriptionValue}>
                                                {formatSubscriptionDate(period.startsAt)}
                                            </span>
                                        </div>
                                        <div className={styles.subscriptionDetail}>
                                            <span className={styles.subscriptionLabel}>Expire at</span>
                                            <span className={styles.subscriptionValue}>
                                                {formatSubscriptionDate(period.endsAt)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                        {!subscription.currentPeriod && additionalPeriods.length === 0 && (
                            <div className={styles.subscriptionDateSummary}>
                                <div className={styles.subscriptionDetail}>
                                    <span className={styles.subscriptionLabel}>Expire at</span>
                                    <span className={styles.subscriptionValue}>
                                        {formatSubscriptionDate(subscription.expiresAt)}
                                    </span>
                                </div>
                                <div className={styles.subscriptionDetail}>
                                    <span className={styles.subscriptionLabel}>Next payment</span>
                                    <span className={styles.subscriptionValue}>
                                                {subscription.autoRenewal
                                                ? formatSubscriptionDate(subscription.nextPaymentAt)
                                                : '—'}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                    <label className={styles.renewal}>
                        <input
                            type="checkbox"
                            checked={subscription.autoRenewal ?? false}
                            disabled={isUpdatingAutoRenewal}
                            onChange={(event) => {
                                void updateAutoRenewal(event.currentTarget.checked)
                                    .unwrap()
                                    .then(() => refetchSubscription())
                                    .catch(() => undefined)
                            }}
                        />
                        <span>Auto-Renewal</span>
                    </label>
                    {isAutoRenewalError && <p role="alert">Could not update auto-renewal. Try again.</p>}
                </div>
            )}

            <div className={styles.section}>
                <h2 className={styles.title}>Account type:</h2>

                <div className={styles.radioGroup}>
                    {(['personal', 'business'] as AccountType[]).map((type) => (
                        <label className={styles.radioLabel} key={type}>
                            <input
                                type="radio"
                                name="account-type"
                                value={type}
                                checked={accountType === type}
                                onChange={() => setAccountType(type)}
                            />
                            <span>{type === 'personal' ? 'Personal' : 'Business'}</span>
                        </label>
                    ))}
                </div>
            </div>

            {accountType === 'business' && (
                <>
                    <div className={styles.section}>
                        <h2 className={styles.title}>
                            {hasActiveStripeSubscription ? 'Change your subscription:' : 'Your subscription costs:'}
                        </h2>

                        {isLoading && <p role="status">Loading Stripe plans…</p>}
                        {isError && (
                            <div role="alert">
                                <p>Could not load Stripe plans.</p>
                                <button type="button" onClick={() => void refetch()}>
                                    Retry
                                </button>
                            </div>
                        )}
                        {!isLoading && !isError && plans.length === 0 && <p>No Stripe plans are available.</p>}

                        <div className={styles.options}>
                            {plans.map((plan) => (
                                <label className={styles.option} key={plan.planId}>
                                    <input
                                        type="radio"
                                        name="subscription"
                                        value={plan.planId}
                                        checked={selectedPlan?.planId === plan.planId}
                                        onChange={() => setSelectedPlanId(plan.planId)}
                                    />
                                    <span className={styles.optionTitle}>{formatPlanLabel(plan)}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className={styles.section}>
                        <div className={styles.paymentMethods}>
                            <button
                                type="button"
                                className={`${styles.paymentMethod} ${paymentMethod === 'paypal' ? styles.paymentMethodSelected : ''}`}
                                onClick={() => openPaymentModal('paypal')}
                            >
                                <PayPalIcon className={`${styles.paymentIcon} ${styles.paypalIcon}`} />
                            </button>
                            <span className={styles.or}>Or</span>
                            <button
                                type="button"
                                className={`${styles.paymentMethod} ${paymentMethod === 'stripe' ? styles.paymentMethodSelected : ''}`}
                                onClick={() => openPaymentModal('stripe')}
                                disabled={isLoading || isError || !selectedPlan || Boolean(pendingCheckoutId)}
                            >
                                <StripeIcon className={`${styles.paymentIcon} ${styles.stripeIcon}`} />
                            </button>
                        </div>
                    </div>
                </>
            )}

            <PaymentConfirmationModal
                open={isPaymentModalOpen}
                onClose={closePaymentModal}
                onConfirm={startCheckout}
                isSubmitting={isCreatingCheckout}
                errorMessage={checkoutError}
            />
            <PaymentSuccessModal
                open={paymentOutcome === 'success'}
                onClose={() => setPaymentOutcome(null)}
            />
            <PaymentErrorModal
                open={paymentOutcome === 'error'}
                onClose={() => setPaymentOutcome(null)}
                onBackToPayment={() => {
                    setPaymentOutcome(null)
                    openPaymentModal('stripe')
                }}
            />
        </section>
    )
}
