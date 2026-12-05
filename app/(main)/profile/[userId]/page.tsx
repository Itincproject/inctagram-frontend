import styles from './page.module.css'
import { getPostsByUserId } from './api/getPostsByUserId'
import { getPostById } from './api/getPostById'
import { Alert } from '@/shared/ui/Alert/Alert'
import { ProfilePosts } from '@/features/profile/ui/ProfilePosts/ProfilePosts'
import { ProfileInfo } from '@/features/profile/ui/ProfileInfo/ProfileInfo'
import { ProfileActions } from '@/features/profile/ui/ProfileActions/ProfileActions'
import { getUserById } from './api/getUserById'
import { User } from '@/shared/model/types/userApi.types'
import { notFound } from 'next/navigation'
import type {
    GetPostsByUserIdResponse,
    Post,
} from '@/features/post/api/postApi.types'
import { Suspense } from 'react'



type ProfilePageProps = {
    params: Promise<{ userId: string }>
    searchParams: Promise<{ postId?: string }>
}

const ProfilePage = async ({
                               params,
                               searchParams,
                           }: ProfilePageProps) => {
    const { userId } = await params
    const { postId: postIdParam } = await searchParams

    // Проверяем postId из URL
    const postId =
        postIdParam && /^\d+$/.test(postIdParam) && Number(postIdParam) > 0
            ? Number(postIdParam)
            : null

    let userErrorMessage = ''
    let postsErrorMessage = ''

    let userData: User | null = null
    let postData: GetPostsByUserIdResponse | null = null
    let initialPost: Post | null = null

    // Получаем профиль и список постов
    const result = await Promise.allSettled([
        getUserById(userId),
        getPostsByUserId(userId),
    ])

    if (result[0].status === 'fulfilled') {
        userData = result[0].value
    } else {
        const error = result[0].reason

        if (error instanceof Error && error.message === 'HTTP error: 404') {
            notFound()
        } else if (error instanceof TypeError) {
            userErrorMessage = "Couldn't load profile. Check your connection and try again."
        } else if (error instanceof Error && error.message.startsWith('HTTP error:')) {
            userErrorMessage = 'Failed to load profile. Please try again later'
        } else {
            userErrorMessage = 'Something went wrong. Please, try again later.'
        }
    }

    if (result[1].status === 'fulfilled') {
        postData = result[1].value
    } else {
        const error = result[1].reason

        if (error instanceof TypeError) {
            postsErrorMessage =
                "Couldn't load posts. Check your connection and try again."
        } else if (
            error instanceof Error &&
            error.message.includes('HTTP error:')
        ) {
            postsErrorMessage = 'Failed to load posts. Please try again later'
        } else {
            postsErrorMessage = 'Something went wrong. Please, try later again.'
        }
    }

    // Если в URL есть postId, получаем конкретный пост на сервере
    if (postId !== null) {
        try {
            initialPost = await getPostById(postId)
        } catch (error) {
            console.error('Failed to fetch initial post:', error)
        }
    }

    return (
        <div className={styles.userProfile}>
            {userData && <ProfileInfo userProfile={userData} />}
            {postData && (
                <Suspense fallback={null}>
                    <ProfilePosts
                        initialData={postData}
                        userId={userId}
                        initialPost={initialPost}
                    />
                </Suspense>
            )}
            {postsErrorMessage && <Alert variant="error" message={postsErrorMessage} />}
            {userErrorMessage && <Alert variant="error" message={userErrorMessage} />}
            {!userErrorMessage && <ProfileActions profileId={userId} className={styles.actions} />}
        </div>
    )
}

export default ProfilePage
