import FeedHeroBanner from "./FeedHeroBanner"
import FeedList from "./FeedList"
import FeedPost from "./FeedPost"

const Feeds = () => {
    return (
        <section className="min-w-0">
            <FeedHeroBanner />
            <FeedPost />
            <FeedList />
        </section>
    )
}

export default Feeds