import { AuthUser } from "../../utils/AuthContext"

const FeedHeroBanner = () => {
    const { user } = AuthUser()
    return (
        <div className='w-full'>
            {/* HERO BANNER */}
            {/* <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#6754d9] via-[#8061e9] to-[#9876f0] text-white p-7 sm:p-9 mb-5">
                <div className="absolute -right-4 -top-12 text-white/10 text-[190px] leading-none">
                    ✳
                </div>

                <p className="relative text-[10px] tracking-[2px] font-bold text-white/75 mb-3">
                    ✦ YOUR SPACE TO SHINE
                </p>

                <h2 className="relative text-2xl sm:text-[27px] font-bold mb-2">
                    Good to see you, Kranti! 👋
                </h2>

                <p className="relative text-sm text-white/85">
                    What's the story you're sharing today?
                </p>

                <div className="relative flex gap-2 mt-5">
                    <span className="bg-white/15 rounded-full px-3 py-1 text-xs">
                        Create something amazing
                    </span>
                    <span className="bg-white/15 rounded-full px-3 py-1 text-xs">
                        Grow together
                    </span>
                </div>
            </div> */}

            {/* WELCOME SECTION */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">
                    Welcome back, {user?.name || ''}! 👋
                </h1>

                <p className="text-sm text-slate-500 mt-2">
                    Your creative space. Share, connect and grow.
                </p>
            </div>
        </div>
    )
}

export default FeedHeroBanner