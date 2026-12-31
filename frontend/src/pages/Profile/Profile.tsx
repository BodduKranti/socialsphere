import { useState, type ChangeEvent, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Camera, UserRound } from 'lucide-react'
import { AuthUser } from '../../utils/AuthContext'
import { useAvatarUpload, useUserUpdate } from '../../hooks/userHook'

const MAX_AVATAR_SIZE = 5 * 1024 * 1024

const Profile = () => {
    const { user } = AuthUser()
    const updateProfile = useUserUpdate()
    const uploadAvatar = useAvatarUpload()
    const [form, setForm] = useState<{ name: string; email: string; bio: string } | null>(null)
    const [message, setMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const profileForm = form ?? {
        name: user?.name ?? '',
        email: user?.email ?? '',
        bio: user?.bio ?? ''
    }

    const showError = (error: unknown) => {
        const message = isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message
            : undefined
        setErrorMessage(message || 'Could not save your profile. Please try again.')
        setMessage('')
    }

    const saveProfile = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setErrorMessage('')
        setMessage('')
        updateProfile.mutate(profileForm, {
            onSuccess: () => setMessage('Profile details saved.'),
            onError: showError
        })
    }

    const changeAvatar = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setErrorMessage('Choose a JPG, PNG, or WebP image.')
            return
        }
        if (file.size > MAX_AVATAR_SIZE) {
            setErrorMessage('Choose an image smaller than 5 MB.')
            return
        }

        const formData = new FormData()
        formData.append('avatar', file)
        setErrorMessage('')
        setMessage('')
        uploadAvatar.mutate(formData, {
            onSuccess: () => setMessage('Profile picture updated.'),
            onError: showError
        })
    }

    return (
        <section className="w-full space-y-6">
            <header>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">Your account</p>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Profile</h1>
                <p className="mt-2 text-sm text-slate-500">Manage your profile details and picture.</p>
            </header>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col items-center text-center">
                        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-3xl font-bold text-white">
                            {user?.avatar
                                ? <img src={user.avatar} alt={user.name || 'Profile picture'} className="h-full w-full object-cover" />
                                : user?.name?.[0]?.toUpperCase() || <UserRound size={36} />}
                        </div>
                        <h2 className="mt-4 text-xl font-semibold text-slate-900">{user?.name || 'Your name'}</h2>
                        <p className="mt-1 break-all text-sm text-slate-500">{user?.email}</p>
                        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">
                            <Camera size={16} />
                            {uploadAvatar.isPending ? 'Uploading...' : 'Change picture'}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="sr-only"
                                disabled={uploadAvatar.isPending}
                                onChange={changeAvatar}
                            />
                        </label>
                        <p className="mt-3 text-xs text-slate-400">JPG, PNG, or WebP · up to 5 MB</p>
                    </div>
                </section>

                <form onSubmit={saveProfile} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="text-lg font-semibold text-slate-900">Personal information</h2>
                    <label className="block space-y-2 text-sm font-medium text-slate-700">
                        Name
                        <input
                            required
                            maxLength={80}
                            value={profileForm.name}
                            onChange={(event) => setForm({ ...profileForm, name: event.target.value })}
                            className="w-full rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-500"
                        />
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-slate-700">
                        Email
                        <input
                            required
                            type="email"
                            value={profileForm.email}
                            onChange={(event) => setForm({ ...profileForm, email: event.target.value })}
                            className="w-full rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-500"
                        />
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-slate-700">
                        Bio
                        <textarea
                            maxLength={300}
                            rows={4}
                            value={profileForm.bio}
                            onChange={(event) => setForm({ ...profileForm, bio: event.target.value })}
                            className="w-full resize-y rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-500"
                        />
                        <span className="block text-right text-xs font-normal text-slate-400">{profileForm.bio.length}/300</span>
                    </label>
                    {errorMessage && <p role="alert" className="text-sm text-rose-400">{errorMessage}</p>}
                    {message && <p role="status" className="text-sm text-emerald-500">{message}</p>}
                    <button
                        type="submit"
                        disabled={updateProfile.isPending}
                        className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                    >
                        {updateProfile.isPending ? 'Saving...' : 'Save changes'}
                    </button>
                </form>
            </div>
        </section>
    )
}

export default Profile
