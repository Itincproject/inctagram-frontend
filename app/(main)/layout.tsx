'use client'
import { Header } from '@/widgets/Header/Header'
import { Sidebar } from '@/widgets/Sidebar/Sidebar'
import styles from './MainLayout.module.css'
import { useGetMeQuery } from '@/features/auth/api/authApi'
import { useAppDispatch } from '@/app/providers/useAppDispatch'
import { selectIsLoggedIn, setIsLoggedInAC } from '@/app/providers/app-slice'
import { useEffect } from 'react'
import { useAppSelector } from '@/app/providers/useAppSelector'

export default function MainLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    const dispatch = useAppDispatch()
    const isLoggedIn = useAppSelector(selectIsLoggedIn)
    const { data, isError } = useGetMeQuery()

    useEffect(() => {
        console.log('data:', data)
        console.log('isError:', isError)
        if (data) {
            dispatch(setIsLoggedInAC({ isLoggedIn: true }))
        } else if (isError) {
            dispatch(setIsLoggedInAC({ isLoggedIn: false }))
        }
    }, [data, isError, dispatch])

    return (
        <div className={`${styles.layout} ${!isLoggedIn ? styles.guestLayout : ''}`}>
            <Header />

            {isLoggedIn && <Sidebar />}

            <main className={styles.main}>{children}</main>
        </div>
    )
}
