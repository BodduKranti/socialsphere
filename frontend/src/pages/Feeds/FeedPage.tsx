
import { useState } from "react";
import {
    Home,
    Compass,
    MessageCircle,
    Sparkles,
    UserRound,
    LogOut,
    Heart,
    Send,
    ImagePlus,
    Video,
    WandSparkles,
    MoreHorizontal,
    Bookmark,
    ArrowUpRight,
    Users,
    TrendingUp,
    Plus,
    X,
} from "lucide-react";

interface Comment {
    id: number;
    author: string;
    text: string;
}

interface Post {
    id: number;
    author: string;
    username: string;
    avatar: string;
    date: string;
    content: string;
    likes: number;
    comments: Comment[];
    liked: boolean;
    saved: boolean;
    image?: string;
}

const initialPosts: Post[] = [
    {
        id: 1,
        author: "Third",
        username: "@third",
        avatar: "T",
        date: "Dec 29, 2026 · 09:32 AM",
        content:
            "🎉 Happy New Year! 🌈\nMay 2027 bring you fresh beginnings, endless possibilities, and moments that spark joy. Cheers to new adventures and bright horizons! ☀️",
        likes: 248,
        comments: [
            {
                id: 1,
                author: "ka",
                text: "Beautiful message! ❤️",
            },
        ],
        liked: false,
        saved: false,
    },
    {
        id: 2,
        author: "Kranti Kumar",
        username: "@bkranti.kumar2",
        avatar: "K",
        date: "Dec 28, 2026 · 08:28 PM",
        content:
            "Hey there! ☀️ There's something magic about pressing hello and seeing where it takes you. Whether it's a new idea, a fresh connection, or simply a moment to pause and breathe, every conversation starts with a single step forward.\n\n#NewBeginnings #CreativeSpark #DailyInspiration",
        likes: 126,
        comments: [],
        liked: true,
        saved: false,
        image:
            "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200",
    },
];

const navigation = [
    { label: "Feed", icon: Home },
    { label: "Explore", icon: Compass },
    { label: "Messages", icon: MessageCircle },
    { label: "AI Studio", icon: Sparkles, badge: "NEW" },
    { label: "Profile", icon: UserRound },
];

const FeedPage = () => {
    const [posts, setPosts] = useState(initialPosts);
    const [content, setContent] = useState("");
    const [comment, setComment] = useState<Record<number, string>>({});
    const [, setExpandedComments] = useState<number[]>([]);
    const [activeNav, setActiveNav] = useState("Feed");
    const [aiOutput, setAiOutput] = useState("");
    const [showAI, setShowAI] = useState(false);

    const toggleLike = (id: number) => {
        setPosts((current) =>
            current.map((post) =>
                post.id === id
                    ? {
                        ...post,
                        liked: !post.liked,
                        likes: post.likes + (post.liked ? -1 : 1),
                    }
                    : post
            )
        );
    };

    const toggleSave = (id: number) => {
        setPosts((current) =>
            current.map((post) =>
                post.id === id
                    ? { ...post, saved: !post.saved }
                    : post
            )
        );
    };

    const addComment = (id: number) => {
        const text = comment[id]?.trim();
        if (!text) return;

        setPosts((current) =>
            current.map((post) =>
                post.id === id
                    ? {
                        ...post,
                        comments: [
                            ...post.comments,
                            {
                                id: Date.now(),
                                author: "You",
                                text,
                            },
                        ],
                    }
                    : post
            )
        );

        setComment((current) => ({ ...current, [id]: "" }));
    };

    const createPost = () => {
        if (!content.trim()) return;

        const newPost: Post = {
            id: Date.now(),
            author: "Kranti Kumar",
            username: "@bkranti.kumar2",
            avatar: "K",
            date: "Just now",
            content: content.trim(),
            likes: 0,
            comments: [],
            liked: false,
            saved: false,
        };

        setPosts((current) => [newPost, ...current]);
        setContent("");
    };

    // Connect this to your existing AI Studio API.
    const handleAI = async (action: string) => {
        if (!content.trim()) {
            setAiOutput("Write something first, then let Nova improve it.");
            setShowAI(true);
            return;
        }

        setShowAI(true);
        setAiOutput(`Ready to generate ${action}. Connect your AI API here.`);
    };

    return (
        <div className="min-h-screen bg-[#f7f8fc] text-slate-800">

            <div className="flex min-h-screen">

                {/* LEFT SIDEBAR */}
                <aside className="hidden lg:flex w-56.25 shrink-0 bg-white border-r border-slate-100 flex-col px-4 py-6">

                    <div className="flex items-center gap-3 px-2 mb-12">
                        <div className="w-9 h-9 rounded-xl bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white">
                            <Sparkles size={21} />
                        </div>
                        <div className="font-bold text-xl tracking-tight">
                            social<span className="text-violet-600">sphere</span>
                            <span className="ml-1 text-[9px] bg-violet-100 text-violet-600 px-1 rounded">AI</span>
                        </div>
                    </div>

                    <p className="text-[10px] uppercase tracking-[2px] font-bold text-slate-400 px-3 mb-4">
                        Workspace
                    </p>

                    <nav className="space-y-2">
                        {navigation.map((item) => {
                            const Icon = item.icon;
                            const active = activeNav === item.label;

                            return (
                                <button
                                    key={item.label}
                                    onClick={() => setActiveNav(item.label)}
                                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition ${active
                                        ? "bg-violet-50 text-violet-600"
                                        : "text-slate-500 hover:bg-slate-50"
                                        }`}
                                >
                                    <Icon size={19} />
                                    {item.label}

                                    {item.badge && (
                                        <span className="ml-auto text-[9px] bg-violet-500 text-white px-2 py-1 rounded-md">
                                            {item.badge}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    <div className="mt-auto border-t border-slate-100 pt-5">
                        <div className="flex items-center gap-3 px-2">
                            <div className="w-10 h-10 rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center font-bold">
                                K
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold">krnti</p>
                                <p className="text-xs text-slate-400 truncate">
                                    @bkranti.kumar2
                                </p>
                            </div>
                        </div>

                        <button className="flex items-center gap-3 text-sm text-slate-500 mt-6 px-2">
                            <LogOut size={18} /> Sign out
                        </button>
                    </div>
                </aside>

                {/* MAIN CONTENT */}
                <main className="flex-1 min-w-0">

                    {/* TOP HEADER */}
                    <header className="h-20.5 bg-white border-b border-slate-100 px-6 lg:px-10 flex justify-between items-center">
                        <div>
                            <p className="text-[9px] font-bold tracking-[2px] text-slate-400 uppercase">
                                Your creative universe
                            </p>
                            <h1 className="text-xl font-bold mt-1">Home feed</h1>
                        </div>

                        <div className="flex items-center gap-5">
                            <span className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                Live
                            </span>
                            <div className="w-10 h-10 rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center font-semibold">
                                K
                            </div>
                        </div>
                    </header>

                    <div className="max-w-362.5 mx-auto px-4 sm:px-6 xl:px-10 py-7">

                        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_260px] gap-6">

                            {/* FEED COLUMN */}
                            <section className="min-w-0">

                                {/* HERO BANNER */}
                                <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#6754d9] via-[#8061e9] to-[#9876f0] text-white p-7 sm:p-9 mb-5">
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
                                </div>

                                {/* COMPOSER */}
                                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm mb-7">

                                    <div className="flex gap-3">
                                        <div className="w-10 h-10 shrink-0 rounded-full bg-linear-to-br from-violet-400 to-indigo-600 flex items-center justify-center text-white font-bold">
                                            K
                                        </div>

                                        <textarea
                                            value={content}
                                            onChange={(e) => setContent(e.target.value)}
                                            placeholder="What's on your mind? Share something amazing..."
                                            className="w-full min-h-18.75 resize-y border-none outline-none text-sm placeholder:text-slate-400 pt-2"
                                        />
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-3">

                                        <div className="flex flex-wrap gap-4">
                                            <button className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-violet-600">
                                                <ImagePlus size={18} /> Photo
                                            </button>

                                            <button className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-violet-600">
                                                <Video size={18} /> Video
                                            </button>

                                            <button
                                                onClick={() => handleAI("caption")}
                                                className="flex items-center gap-2 text-xs font-semibold text-violet-600"
                                            >
                                                <Sparkles size={18} /> AI assist
                                            </button>
                                        </div>

                                        <button
                                            onClick={createPost}
                                            disabled={!content.trim()}
                                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-violet-500 to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-violet-200 disabled:opacity-50"
                                        >
                                            <Plus size={16} /> Publish post
                                        </button>
                                    </div>

                                    {showAI && (
                                        <div className="mt-4 rounded-xl bg-violet-50 border border-violet-100 p-3 flex justify-between gap-3">
                                            <p className="text-xs text-violet-700 flex gap-2">
                                                <Sparkles size={16} /> {aiOutput}
                                            </p>
                                            <button onClick={() => setShowAI(false)}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* FEED HEADING */}
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="font-bold text-sm">
                                        Latest from your circle
                                    </h3>
                                    <span className="text-xs text-slate-400">
                                        {posts.length} posts
                                    </span>
                                </div>

                                {/* POSTS */}
                                <div className="space-y-5">
                                    {posts.map((post) => (
                                        <article
                                            key={post.id}
                                            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm"
                                        >
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center font-bold">
                                                    {post.avatar}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-bold">
                                                        {post.author}
                                                    </h4>
                                                    <p className="text-[11px] text-slate-400 mt-1">
                                                        {post.date}
                                                    </p>
                                                </div>

                                                <button className="text-slate-400 hover:text-slate-700">
                                                    <MoreHorizontal size={21} />
                                                </button>
                                            </div>

                                            <p className="text-[13px] leading-7 text-slate-700 whitespace-pre-line">
                                                {post.content}
                                            </p>

                                            {post.image && (
                                                <img
                                                    src={post.image}
                                                    alt="Post"
                                                    className="w-full max-h-95 object-cover rounded-xl mt-4"
                                                />
                                            )}

                                            <div className="flex justify-between items-center text-[11px] text-slate-400 py-4 border-b border-slate-100">
                                                <span>{post.likes} likes</span>
                                                <span>{post.comments.length} comments</span>
                                            </div>

                                            <div className="flex gap-8 py-3 border-b border-slate-100">
                                                <button
                                                    onClick={() => toggleLike(post.id)}
                                                    className={`flex items-center gap-2 text-xs font-semibold ${post.liked
                                                        ? "text-pink-500"
                                                        : "text-slate-500 hover:text-pink-500"
                                                        }`}
                                                >
                                                    <Heart
                                                        size={18}
                                                        fill={post.liked ? "currentColor" : "none"}
                                                    />
                                                    Like
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        setExpandedComments((current) =>
                                                            current.includes(post.id)
                                                                ? current.filter((id) => id !== post.id)
                                                                : [...current, post.id]
                                                        )
                                                    }
                                                    className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-violet-600"
                                                >
                                                    <MessageCircle size={18} /> Comment
                                                </button>

                                                <button
                                                    onClick={() => toggleSave(post.id)}
                                                    className={`flex items-center gap-2 text-xs font-semibold ${post.saved ? "text-violet-600" : "text-slate-500"
                                                        }`}
                                                >
                                                    <Bookmark
                                                        size={18}
                                                        fill={post.saved ? "currentColor" : "none"}
                                                    />
                                                    Save
                                                </button>
                                            </div>

                                            {post.comments.length > 0 && (
                                                <div className="space-y-3 pt-3">
                                                    {post.comments.map((item) => (
                                                        <div
                                                            key={item.id}
                                                            className="bg-slate-50 rounded-lg px-3 py-3 text-xs"
                                                        >
                                                            <span className="font-bold mr-2">
                                                                {item.author}
                                                            </span>
                                                            {item.text}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="flex items-center gap-2 mt-3">
                                                <input
                                                    value={comment[post.id] || ""}
                                                    onChange={(e) =>
                                                        setComment((current) => ({
                                                            ...current,
                                                            [post.id]: e.target.value,
                                                        }))
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") addComment(post.id);
                                                    }}
                                                    placeholder="Write a thoughtful comment..."
                                                    className="flex-1 min-w-0 bg-slate-50 rounded-xl px-4 py-3 text-xs outline-none focus:ring-2 focus:ring-violet-100"
                                                />

                                                <button
                                                    onClick={() => addComment(post.id)}
                                                    className="p-3 text-violet-600 hover:bg-violet-50 rounded-xl"
                                                >
                                                    <Send size={17} />
                                                </button>
                                            </div>

                                        </article>
                                    ))}
                                </div>
                            </section>

                            {/* RIGHT SIDEBAR */}
                            <aside className="space-y-5">

                                {/* DISCOVER PEOPLE */}
                                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                                    <div className="flex justify-between items-center mb-5">
                                        <h3 className="text-sm font-bold">People to discover</h3>
                                        <Users size={18} className="text-violet-500" />
                                    </div>

                                    {[
                                        { name: "ka", followers: "1 follower", avatar: "K" },
                                        { name: "third", followers: "0 followers", avatar: "T" },
                                    ].map((person) => (
                                        <div
                                            key={person.name}
                                            className="flex items-center gap-3 mb-4"
                                        >
                                            <div className="w-9 h-9 rounded-full bg-linear-to-br from-violet-400 to-indigo-500 text-white flex items-center justify-center text-xs font-bold">
                                                {person.avatar}
                                            </div>

                                            <div className="flex-1">
                                                <p className="text-xs font-bold">{person.name}</p>
                                                <p className="text-[10px] text-slate-400">
                                                    {person.followers}
                                                </p>
                                            </div>

                                            <button className="text-[10px] font-semibold bg-violet-50 text-violet-600 px-3 py-2 rounded-lg">
                                                Follow
                                            </button>
                                        </div>
                                    ))}

                                    <button className="text-xs font-semibold text-violet-600 flex items-center gap-2">
                                        Discover more <ArrowUpRight size={15} />
                                    </button>
                                </div>

                                {/* NOVA AI CARD */}
                                <div className="rounded-2xl bg-linear-to-br from-[#25234f] to-[#39316e] p-5 text-white shadow-lg shadow-indigo-100">
                                    <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center mb-5">
                                        <WandSparkles size={22} />
                                    </div>

                                    <h3 className="font-bold text-base mb-3">
                                        Meet Nova, your AI copilot
                                    </h3>

                                    <p className="text-xs leading-6 text-indigo-100 mb-5">
                                        From your next viral caption to fresh creative ideas.
                                    </p>

                                    <button
                                        onClick={() => setActiveNav("AI Studio")}
                                        className="bg-white text-indigo-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2"
                                    >
                                        Explore AI Studio <ArrowUpRight size={16} />
                                    </button>
                                </div>

                                {/* INSIGHTS */}
                                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                                    <div className="flex items-center gap-2 mb-4">
                                        <TrendingUp size={18} className="text-emerald-500" />
                                        <h3 className="text-sm font-bold">Your activity</h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-violet-50 rounded-xl p-3">
                                            <Heart size={17} className="text-violet-600 mb-2" />
                                            <h3 className="font-bold text-lg">248</h3>
                                            <p className="text-[10px] text-slate-500">Likes</p>
                                        </div>

                                        <div className="bg-emerald-50 rounded-xl p-3">
                                            <MessageCircle size={17} className="text-emerald-600 mb-2" />
                                            <h3 className="font-bold text-lg">36</h3>
                                            <p className="text-[10px] text-slate-500">Comments</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-center text-[10px] text-slate-400 py-2">
                                    SocialAI · Made for creators ✦
                                </div>
                            </aside>

                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default FeedPage;
