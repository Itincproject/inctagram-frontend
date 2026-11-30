'use client';

import { useState } from 'react';
import { Pagination } from '@/shared/ui/Pagination/Pagination'; 
import { useGetBillingPaymentsQuery, useGetBillingPlansQuery } from '../api/billingApi';
import styles from './MyPayments.module.css'; 

export const MyPayments = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const { data: paymentsData, isLoading: isPaymentsLoading, isError: isPaymentsError } = useGetBillingPaymentsQuery({ page, pageSize },
            { 
            refetchOnMountOrArgChange: true // 
        }
    );
    
    const { data: plans } = useGetBillingPlansQuery();

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const formatPrice = (amountMinor: number, currency: string) => {
        const amount = amountMinor / 100; 
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount);
    };

    const getSubscriptionTypeName = (planId: string) => {
        const plan = plans?.find((p) => p.planId === planId);
        return plan ? plan.name : planId;
    };

    const calculateEndDate = (paidAt: string, planId: string) => {
        const date = new Date(paidAt);
        const plan = plans?.find((p) => p.planId === planId);
        
        if (plan) {
            const nameLower = plan.name.toLowerCase();
            
            const match = nameLower.match(/\d+/);
            const amount = match ? parseInt(match[0], 10) : 1;

            if (nameLower.includes('day')) {
                date.setDate(date.getDate() + amount);
            } else if (nameLower.includes('week')) {
                date.setDate(date.getDate() + (amount * 7));
            } else if (nameLower.includes('month')) {
                date.setMonth(date.getMonth() + amount);
            } else if (nameLower.includes('year')) {
                date.setFullYear(date.getFullYear() + amount);
            } else {
                date.setDate(date.getDate() + 1);
            }
        } else {
            date.setDate(date.getDate() + 1);
        }
        
        return formatDate(date.toISOString());
    };

    if (isPaymentsLoading) return <div style={{ color: 'white', padding: '20px' }}>Loading payments...</div>;
    if (isPaymentsError) return <div style={{ color: '#cc1439', padding: '20px' }}>Error loading payments.</div>;
    if (!paymentsData?.items.length) return <div style={{ color: 'white', padding: '20px' }}>No payments yet.</div>;

    return (
        <div className={styles.container}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Date of Payment</th>
                        <th>End date of subscription</th>
                        <th>Price</th>
                        <th>Subscription Type</th>
                        <th>Payment Type</th>
                    </tr>
                </thead>
                <tbody>
                    {paymentsData.items.map((payment) => (
                        <tr key={payment.id}>
                            <td>{formatDate(payment.paidAt)}</td>
                            <td>{calculateEndDate(payment.paidAt, payment.planId)}</td> 
                            <td>{formatPrice(payment.amountMinor, payment.currency)}</td>
                            <td>{getSubscriptionTypeName(payment.planId)}</td>
                            <td>{payment.provider === 'STRIPE' ? 'Stripe' : 'PayPal'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className={styles.paginationWrapper}>
                <Pagination 
                    totalPages={paymentsData.totalPages}
                    page={page}
                    onPageChange={(newPage) => setPage(newPage)}
                    itemsPerPage={pageSize}
                    onItemsPerPageChange={(newSize) => {
                        setPageSize(newSize);
                        setPage(1);
                    }}
                />
            </div>
        </div>
    );
};