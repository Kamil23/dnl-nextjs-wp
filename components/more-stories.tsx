import PostPreview from './post-preview'

// 3 columns on desktop: photos ~380 px wide, big enough to sell the dish
// `eager`: how many first cards load with priority - pass it where the grid
// is the top of the page (its first photo is the LCP element), not below a hero
export default function MoreStories({ posts, eager = 0 }: { posts: any[]; eager?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-6 lg:gap-x-8 gap-y-10 sm:gap-y-14">
      {posts.map(({ node }, i) => (
        <PostPreview
          key={node.uri}
          title={node.title}
          coverImage={node.featuredImage}
          uri={node.uri}
          protein={node.protein}
          kcal={node.kcal}
          totalTimeMin={node.totalTimeMin}
          excerpt={node.excerpt}
          priority={i < eager}
        />
      ))}
    </div>
  )
}
