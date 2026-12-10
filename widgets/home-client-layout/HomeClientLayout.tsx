'use client'

import { useGetMeQuery } from '@/features/auth/api/authApi'
import { getCommonErrorMessage } from '@/shared/libs/getCommonErrorMessage'
import { isFetchBaseQueryError } from '@/shared/libs/isFetchBaseQueryError'
import { Header } from '@/widgets/Header'
import { ReactNode, useEffect } from 'react'
import s from './HomeClientLayout.module.css'
import { Sidebar } from '@/widgets/Sidebar/Sidebar'

import { Alert } from '@/shared/ui/Alert/Alert'
import { useRouter } from 'next/navigation'
import { useAppDispatch } from '@/app/providers/useAppDispatch'
import { setIsLoggedInAC } from '@/app/providers/app-slice'

type Props = {
    children: ReactNode
}

export const HomeClientLayout = ({ children }: Props) => {
    const { data, error, isLoading, isError } = useGetMeQuery()
    let alertError = ''

    const isAuth = Boolean(data) && !isError

    if (error && isFetchBaseQueryError(error)) {
        const messageError = getCommonErrorMessage(error)

        if (messageError) alertError = messageError
    }

    const router = useRouter()

    useEffect(() => {
        const intervalId = setInterval(() => {
            router.refresh()
        }, 60000)

        return () => clearInterval(intervalId)
    }, [router])

    const dispatch = useAppDispatch()

    useEffect(() => {
        if (data) {
            dispatch(setIsLoggedInAC({ isLoggedIn: true }))
        } else if (isError) {
            dispatch(setIsLoggedInAC({ isLoggedIn: false }))
        }
    }, [data, isError, dispatch])

    return (
        <div className={s.page}>
            <Header />
            <div className={`${s.main_container} ${isAuth ? s.authorized : s.unauthorized}`}>
                {isAuth && <Sidebar />}
                <main className={s.static_part}>{children}</main>
            </div>
            {alertError && <Alert variant="error" message={alertError} />}
        </div>
    )
}
