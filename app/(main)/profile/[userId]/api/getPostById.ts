import { Post } from '@/features/post/api/postApi.types'

export const getPostById = async (postId: number): Promise<Post> => {
    const res = await fetch(
        `https://gateway.itincproject.site/api/v1/posts/${postId}`,
        {
            cache: 'no-store',
        },
    )

    if (!res.ok) {
        throw new Error('Failed to fetch post')
    }

    const data: Post = await res.json()

    return data
}