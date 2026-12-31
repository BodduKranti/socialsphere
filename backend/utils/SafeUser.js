export const safe = (u) => (
    {
        _id: String(u._id),
        id: String(u._id),
        name: u.name,
        email: u.email,
        bio: u.bio,
        avatar: u.avatar,
        followers: u.followers.map(String),
        following: u.following.map(String)
    });