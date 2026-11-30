'use client'
import { Post } from '@/entities/Post'
import { ItemType } from '@/widgets/static-home-content/model/types'
import { useRouter, useSearchParams } from 'next/navigation'

export type PostType = ItemType & {
    publishTime: string
}

type Props = {
    posts: PostType[]
    className?: string
}

export const PostsList = ({ posts, className }: Props) => {
    const router = useRouter()
    const searchParams = useSearchParams()

    const handlePostClick = (post: PostType) => {
        const params = new URLSearchParams(searchParams?.toString() ?? '')

        params.set('postId', String(post.id))
        params.set('returnUrl', window.location.pathname + window.location.search)

        router.push(`/profile/${post.author.id}?${params.toString()}`)
    }

    return (
        <div className={className ?? ''}>
            {posts.map((post) => (
                <Post
                    key={post.id}
                    post={post}
                    onPostClickAction={() => handlePostClick(post)}
                />
            ))}
        </div>
    )
}
