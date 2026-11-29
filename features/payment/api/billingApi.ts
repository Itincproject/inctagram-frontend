import { baseApi } from '@/shared/api/baseApi'

export type BillingPlan = {
    planId: string
    name: string
    amountMinor: number
    currency: string
    interval: string
}

export type CreateCheckoutResponse = {
    checkoutId: string
    checkoutUrl: string
}

export type BillingCheckout = {
    checkoutId: string
    status: string
}

export type BillingPeriod = {
    planId: string
    startsAt: string
    endsAt: string
}

export type BillingSubscription = {
    accountType: string
    currentPeriod?: BillingPeriod | null
    upcomingPeriods?: BillingPeriod[]
    expiresAt?: string | null
    nextPaymentAt?: string | null
    autoRenewal?: boolean
    autoRenewalSyncStatus?: string
}

export const billingApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getBillingPlans: builder.query<BillingPlan[], void>({
            query: () => '/billing/plans',
        }),
        getBillingSubscription: builder.query<BillingSubscription, void>({
            query: () => '/billing/subscription',
        }),
        getBillingCheckout: builder.query<BillingCheckout, string>({
            query: (checkoutId) => `/billing/checkouts/${encodeURIComponent(checkoutId)}`,
        }),
        updateBillingAutoRenewal: builder.mutation<unknown, boolean>({
            query: (enabled) => ({
                url: '/billing/subscription/auto-renewal',
                method: 'PATCH',
                body: { enabled },
            }),
        }),
        createBillingCheckout: builder.mutation<
            CreateCheckoutResponse,
            { planId: string; autoRenewalConsent: true; idempotencyKey: string }
        >({
            query: ({ idempotencyKey, ...body }) => ({
                url: '/billing/checkouts',
                method: 'POST',
                headers: { 'Idempotency-Key': idempotencyKey },
                body,
            }),
        }),
    }),
})

export const {
    useGetBillingPlansQuery,
    useGetBillingSubscriptionQuery,
    useGetBillingCheckoutQuery,
    useUpdateBillingAutoRenewalMutation,
    useCreateBillingCheckoutMutation,
} = billingApi
