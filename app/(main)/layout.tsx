'use client'
import { Header } from '@/widgets/Header/Header'
import { Sidebar } from '@/widgets/Sidebar/Sidebar'
import styles from './MainLayout.module.css'
import { useGetMeQuery } from '@/features/auth/api/authApi'

export default function MainLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    const { data, isError } = useGetMeQuery()

    const isAuth = Boolean(data) && !isError

    return (
        <div className={`${styles.layout} ${!isAuth ? styles.guestLayout : ''}`}>
            <Header />

            {isAuth && <Sidebar />}

            <main className={styles.main}>{children}</main>
        </div>
    )
}
