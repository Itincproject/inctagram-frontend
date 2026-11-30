import { baseApi } from '@/shared/api/baseApi'
import { User } from '@/features/user/api/userApi.types'

export const userApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getUserById: builder.query<User, string>({
            query: (userId) => ({
                url: `/users/${userId}`,
                method: 'GET',
            }),
        }),
    }),
})

export const { useGetUserByIdQuery } = userApi
