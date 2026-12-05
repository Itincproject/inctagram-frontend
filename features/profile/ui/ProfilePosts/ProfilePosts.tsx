
'use client'

import s from './ProfilePosts.module.css'

import type {
    GetPostsByUserIdResponse,
    Post,
} from '@/features/post/api/postApi.types'

import Image from 'next/image'
import { useAppDispatch } from '@/app/providers/useAppDispatch'
import { postApi, useGetPostsByUserIdInfiniteQuery } from '@/features/post/api/PostApi'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { PostModal } from '@/features/post-details/ui/PostModal'

type ProfilePostsProps = {
    initialData: GetPostsByUserIdResponse
    userId: string
    initialPost: Post | null
}

export const ProfilePosts = ({
                                 initialData,
                                 userId,
                                 initialPost,
                             }: ProfilePostsProps) => {
    const dispatch = useAppDispatch()

    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const [isInitialized, setIsInitialized] = useState(false)

    const observerRef = useRef<HTMLDivElement | null>(null)

    // Получаем postId из URL
    const postIdParam = searchParams?.get('postId')

    const selectedPostId =
        postIdParam && /^\d+$/.test(postIdParam) && Number(postIdParam) > 0
            ? Number(postIdParam)
            : null

    // Инициализируем RTK Query данными, полученными на сервере
    useEffect(() => {
        const initialize = async () => {
            await dispatch(
                postApi.util.upsertQueryData(
                    'getPostsByUserId',
                    { userId },
                    {
                        pages: [initialData],
                        pageParams: [undefined],
                    },
                ),
            )

            setIsInitialized(true)
        }

        initialize()
    }, [dispatch, userId, initialData])

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useGetPostsByUserIdInfiniteQuery(
        { userId },
        { skip: !isInitialized },
    )

    const posts = isInitialized
        ? data?.pages.flatMap((page) => page.items) ?? []
        : initialData.items

    // Открытие поста: добавляем postId в URL
    const handlePostClick = (postId: number) => {
        const params = new URLSearchParams(searchParams?.toString())

        params.set('postId', String(postId))

        router.push(`${pathname}?${params.toString()}`, {
            scroll: false,
        })
    }

    // Закрытие модального окна: удаляем postId из URL
    const handleCloseModal = () => {
        const returnUrl = searchParams?.get('returnUrl')

        if (typeof returnUrl === 'string' && returnUrl.length > 0) {
            router.push(returnUrl, { scroll: false })
            return
        }

        const params = new URLSearchParams(searchParams?.toString() ?? '')

        params.delete('postId')

        const currentPath = pathname ?? '/'

        const url = params.toString()
            ? `${currentPath}?${params.toString()}`
            : currentPath

        router.replace(url, { scroll: false })
    }

    // Infinite Scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (
                    entry.isIntersecting &&
                    hasNextPage &&
                    !isFetchingNextPage
                ) {
                    fetchNextPage()
                }
            },
            {
                rootMargin: '0px 0px 150px 0px',
                threshold: 0,
            },
        )

        const currentElement = observerRef.current

        if (currentElement) {
            observer.observe(currentElement)
        }

        return () => {
            observer.disconnect()
        }
    }, [fetchNextPage, hasNextPage, isFetchingNextPage])

    return (
        <>
            <div className={s.postsContainer}>
                {posts.map((post) => (
                    <Image
                        key={post.id}
                        src={post.images[0].url}
                        alt={post.description || 'Post'}
                        width={234}
                        height={228}
                        className={s.postImage}
                        onClick={() => handlePostClick(post.id)}
                    />
                ))}
            </div>

            <div ref={observerRef} className={s.observerTarget}>
                {isFetchingNextPage && <p>Loading...</p>}
            </div>

            {selectedPostId !== null && (
                <PostModal
                    key={selectedPostId}
                    isOpen={true}
                    postId={selectedPostId}
                    initialPost={initialPost}
                    onCloseAction={handleCloseModal}
                />
            )}
        </>
    )
}
