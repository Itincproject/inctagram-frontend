
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { skipToken } from '@reduxjs/toolkit/query'

import s from './PostModal.module.css'

import { Icon } from '@/shared/ui/Icon/Icon'

import { AlertModal } from '@/shared/ui/AlertModal/AlertModal'
import { Alert } from '@/shared/ui/Alert/Alert'
import { Button } from '@/shared/ui/Button/Button'
import { TextArea } from '@/shared/ui/TextArea/TextArea'

import { useDeletePostMutation, useEditPostMutation, useGetPostByIdQuery } from '@/features/post/api/PostApi'

import { useGetUserByIdQuery } from '@/features/user/api/UserApi'
import { useGetMeQuery } from '@/features/auth/api/authApi'

import { isFetchBaseQueryError } from '@/shared/libs/isFetchBaseQueryError'
import { getCommonErrorMessage } from '@/shared/libs/getCommonErrorMessage'

import { SelectionBar } from '@/features/post-details/ui/PostModal/SelectionBar'
import { getTimeAgo } from '@/features/post-details/ui/PostModal/postModal.util'

import type { Post } from '@/features/post/api/postApi.types'

type Props = {
    isOpen: boolean
    onCloseAction: () => void
    postId: number
    initialPost: Post | null
}

const CONFIRM_TEXT =
    'Do you really want to finish editing? If you close the changes you have made will not be saved'

export const PostModal = ({
                              isOpen,
                              onCloseAction,
                              postId,
                              initialPost,
                          }: Props) => {
    const [currentImage, setCurrentImage] = useState(0)
    const [open, setOpen] = useState(false)

    // Editing
    const [isEditing, setIsEditing] = useState(false)
    const [editValue, setEditValue] = useState('')
    const [showConfirmClose, setShowConfirmClose] = useState(false)

    // Delete
    const [showDeleteModal, setShowDeleteModal] = useState(false)

    // Errors
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    // Получаем пост через RTK Query
    const { data: fetchedPost } = useGetPostByIdQuery(postId, {
        skip: !isOpen,
    })

    // Используем серверные данные, если RTK Query ещё не загрузил пост
    const post =
        fetchedPost ??
        (initialPost?.id === postId ? initialPost : undefined)

    // Текущий пользователь
    const { data: me } = useGetMeQuery()

    const { data: user } = useGetUserByIdQuery(
        post?.author.id ?? skipToken
    )

    // Проверка: текущий пользователь является автором поста
    const isOwner = !!me && !!post && me.id === post.author.id

    const [deletePost] = useDeletePostMutation()

    const [editPost, { isLoading: isSaving }] = useEditPostMutation()

    const imagesCount = post?.images?.length ?? 0

    const isDirty = post
        ? editValue.trim() !== (post.description || '').trim()
        : false


    // Переключение фотографий
    const onclickNextImage = () => {
        setCurrentImage((prev) => {
            if (prev < imagesCount - 1) {
                return prev + 1
            }
            return 0
        })
    }

    const onclickPrevImage = () => {
        setCurrentImage((prev) => {
            if (prev === 0) {
                return imagesCount - 1
            }
            return prev - 1
        })
    }

    // Начало редактирования
    const startEditing = () => {
        if (!isOwner) return

        setOpen(false)
        setEditValue(post?.description ?? '')
        setIsEditing(true)
    }

    // Отмена редактирования
    const cancelEditing = () => {
        if (isSaving) return

        if (!isDirty) {
            setIsEditing(false)
        } else {
            setShowConfirmClose(true)
        }
    }

    // Сохранение изменений
    const handleSave = async () => {
        if (!isOwner) return

        if (editValue.length > 500) return

        if (!isDirty) {
            setIsEditing(false)
            return
        }

        try {
            await editPost({
                postId,
                description: editValue.trim(),
            }).unwrap()

            setIsEditing(false)
            setErrorMessage(null)
        } catch (error) {
            if (error && isFetchBaseQueryError(error)) {
                const message = getCommonErrorMessage(error)
                if (message) setErrorMessage(message)
            }
        }
    }

    // Удаление поста
    const confirmDelete = async () => {
        if (!isOwner) return

        try {
            await deletePost(postId).unwrap()

            setShowDeleteModal(false)
            onCloseAction()
        } catch (error) {
            if (error && isFetchBaseQueryError(error)) {
                const message = getCommonErrorMessage(error)
                if (message) setErrorMessage(message)
            }
        }
    }

    const menuItems = [
        {
            label: 'Edit Post',
            iconName: 'edit-2-outline',
            onClick: startEditing,
        },
        {
            label: 'Delete Post',
            iconName: 'trash-outline',
            onClick: () => {
                if (!isOwner) return
                setShowDeleteModal(true)
                setOpen(false)
            },
        },
    ]

    const handleClose = () => {
        if (isEditing) {
            cancelEditing()
        } else {
            onCloseAction()
        }
    }

    if (!isOpen) return null

    return (
        <div
            className={s.overlay}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                    handleClose()
                }
            }}
        >
            <div className={s.postContainer}>

                {/* Режим просмотра */}
                {!isEditing && (
                    <div className={s.view_layout}>

                        {/* Фотографии */}
                        <div className={s.post_card}>
                            {post?.images?.[currentImage]?.url && (
                                <Image
                                    src={post.images[currentImage].url}
                                    alt="Post image"
                                    fill
                                />
                            )}

                            {imagesCount > 1 && (
                                <div className={s.imageSelectionConatiner}>
                                    <div className={s.imageArrowsContainer}>
                                        <button
                                            className={s.arrowButton}
                                            onClick={onclickPrevImage}
                                        >
                                            <Icon
                                                name="arrow-ios-back-outline"
                                                size={48}
                                            />
                                        </button>

                                        <SelectionBar
                                            currentNumber={currentImage}
                                            totalCount={imagesCount}
                                            className={s.selectionbar}
                                        />

                                        <button
                                            className={s.arrowButton}
                                            onClick={onclickNextImage}
                                        >
                                            <Icon
                                                name="arrow-ios-forward-outline"
                                                size={48}
                                            />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Информация о посте */}
                        <div className={s.view_info}>
                            <div className={s.header_inside}>
                                <div className={s.postOwnerInfo}>
                                    <div className={s.postOwnerAvatar}>
                                        <Image
                                            src={user?.avatarUrl || '/default-avatar.png'}
                                            alt="Profile avatar"
                                            width={48}
                                            height={48}
                                        />
                                    </div>

                                    <p className={s.postOwnerName}>
                                        {user?.username}
                                    </p>
                                </div>

                                {/* Меню только для владельца поста */}
                                {isOwner && (
                                    <div className={s.menu_wrapper}>
                                        <button
                                            className={s.btn}
                                            onClick={() => setOpen((prev) => !prev)}
                                        >
                                            <Icon name="more-horizontal" />
                                        </button>

                                        {open && (
                                            <nav className={s.dropdown}>
                                                {menuItems.map((item) => (
                                                    <button
                                                        key={item.label}
                                                        className={s.menu_item}
                                                        onClick={item.onClick}
                                                    >
                                                        <Icon
                                                            name={item.iconName}
                                                            size={24}
                                                        />
                                                        <span>{item.label}</span>
                                                    </button>
                                                ))}
                                            </nav>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className={s.descriptionBlock}>
                                <div className={s.postInfo}>
                                    <div className={s.postOwnerAvatar}>
                                        <Image
                                            src={user?.avatarUrl || '/default-avatar.png'}
                                            alt="Profile avatar"
                                            width={48}
                                            height={48}
                                        />
                                    </div>

                                    <div className={s.postTextBlock}>
                                        <div className={s.postText}>
                                            <span className={s.postAuthorName}>
                                                {(user?.username || '') + ' '}
                                            </span>
                                            {post?.description ?? ''}
                                        </div>

                                        <span className={s.postTime}>
                                            {getTimeAgo(post?.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* Закрытие основного окна */}
                        {!isEditing && (
                            <button
                                onClick={onCloseAction}
                                className={s.close_btn}
                            >
                                <Icon name="close-outline" />
                            </button>
                        )}

                    </div>
                )}

                {/* Режим редактирования */}
                {isEditing && isOwner && (
                    <div className={s.edit_layout}>

                        <div className={s.modal_header}>
                            <span className={s.edit_title}>
                                Edit Post
                            </span>

                            <button
                                onClick={cancelEditing}
                                className={s.btn}
                                disabled={isSaving}
                            >
                                <Icon name="close-outline" />
                            </button>
                        </div>

                        <div className={s.edit_body}>

                            {/* Фотографии */}
                            <div className={s.post_card}>
                                {post?.images?.[currentImage]?.url && (
                                    <Image
                                        src={post.images[currentImage].url}
                                        alt="Post image"
                                        fill
                                    />
                                )}

                                {imagesCount > 1 && (
                                    <div className={s.imageSelectionConatiner}>
                                        <div className={s.imageArrowsContainer}>
                                            <button
                                                className={s.arrowButton}
                                                onClick={onclickPrevImage}
                                            >
                                                <Icon
                                                    name="arrow-ios-back-outline"
                                                    size={48}
                                                />
                                            </button>

                                            <SelectionBar
                                                currentNumber={currentImage}
                                                totalCount={imagesCount}
                                                className={s.selectionbar}
                                            />

                                            <button
                                                className={s.arrowButton}
                                                onClick={onclickNextImage}
                                            >
                                                <Icon
                                                    name="arrow-ios-forward-outline"
                                                    size={48}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className={s.edit_right_column}>

                                <div className={s.edit_author}>
                                    <div className={s.postOwnerInfo}>
                                        <div className={s.postOwnerAvatar}>
                                            <Image
                                                src={user?.avatarUrl || '/default-avatar.png'}
                                                alt="Profile avatar"
                                                width={48}
                                                height={48}
                                            />
                                        </div>

                                        <p className={s.postOwnerName}>
                                            {user?.username}
                                        </p>
                                    </div>
                                </div>

                                <div className={s.edit_container}>
                                    <TextArea
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        disabled={isSaving}
                                        autoFocus
                                        label="Add publication descriptions"
                                        maxLength={500}
                                    />

                                    <div className={s.counter}>
                                        {editValue.length}/500
                                    </div>

                                    <div className={s.edit_footer}>
                                        <Button
                                            title={isSaving ? 'Saving...' : 'Save Changes'}
                                            variant="primary"
                                            onClick={handleSave}
                                            disabled={isSaving || !isDirty || !isOwner}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}


                {/* Подтверждение удаления */}
                {showDeleteModal && isOwner && (
                    <AlertModal
                        open={showDeleteModal}
                        title="Delete Post"
                        text="Are you sure you want to delete this post?"
                        onClose={() => {
                            setShowDeleteModal(false)
                            setOpen(false)
                        }}
                        onConfirm={confirmDelete}
                    />
                )}

                {/* Подтверждение закрытия редактирования */}
                {showConfirmClose && (
                    <AlertModal
                        width={486}
                        height={240}
                        open={showConfirmClose}
                        title="Close Post"
                        text={CONFIRM_TEXT}
                        onClose={() => setShowConfirmClose(false)}
                        onConfirm={() => {
                            setShowConfirmClose(false)
                            setIsEditing(false)
                        }}
                    />
                )}
            </div>

            {errorMessage && (
                <Alert
                    variant="error"
                    message={errorMessage}
                />
            )}
        </div>
    )
}
