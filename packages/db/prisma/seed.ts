import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const STALE_MOCK_POST_URLS = [
  'https://www.jpl.nasa.gov/news/mars-2026-rover',
  'https://www.asml.com/en/news/quantum-dots',
  'https://cerncourier.com/nuclear-materials-fusion',
  'https://www.intel.com/research/silicon-photonics',
  'https://www.technologyreview.com/crispr-diagnostics',
  'https://www.spacex.com/starship-flight-profiles',
  'https://www.nrel.gov/perovskite-efficiency',
];

const BROKEN_FEED_URLS = [
  'https://www.asml.com/feed',
  'https://www.spacex.com/feed',
  'https://www.intel.com/content/www/us/en/research/intel-labs.feed.xml',
  'https://www.uber.com/en-IN/blog/engineering/rss/',
  'https://stripe.com/blog/engineering/rss',
  'https://github.blog/category/engineering/feed/',
];

async function main() {
  console.log('Seeding tags and verified live sources...');

  const tagsData = [
    { slug: 'frontend', label: 'Frontend' },
    { slug: 'backend', label: 'Backend' },
    { slug: 'system-design', label: 'System Design' },
    { slug: 'devops', label: 'DevOps & Infrastructure' },
    { slug: 'react', label: 'React' },
    { slug: 'ai-ml', label: 'AI & Machine Learning' },
    { slug: 'mobile', label: 'Mobile Dev' },
    { slug: 'security', label: 'Cybersecurity' },
    { slug: 'databases', label: 'Databases & SQL' },
    { slug: 'typescript', label: 'TypeScript' },
    { slug: 'rust', label: 'Rust Programming' },
    { slug: 'web3', label: 'Web3 & Blockchain' },
    { slug: 'semiconductors', label: 'Semiconductors & Chip Design' },
    { slug: 'nuclear-engineering', label: 'Nuclear Engineering & Physics' },
    { slug: 'astrophysics', label: 'Astrophysics & Space Exploration' },
    { slug: 'quantum-computing', label: 'Quantum Computing' },
    { slug: 'bioengineering', label: 'Bioengineering & Genetics' },
    { slug: 'aerospace', label: 'Aerospace Engineering' },
    { slug: 'material-science', label: 'Material Science' },
    { slug: 'renewable-energy', label: 'Renewable Energy & Grid' },
    { slug: 'robotics', label: 'Robotics & Control Systems' },
    { slug: 'chemical-engineering', label: 'Chemical Engineering' },
    { slug: 'civil-structural', label: 'Civil & Structural Engineering' },
  ];

  const tags = await Promise.all(
    tagsData.map((tag) =>
      prisma.tag.upsert({
        where: { slug: tag.slug },
        update: { label: tag.label },
        create: tag,
      })
    )
  );
  console.log(`Synced ${tags.length} tags.`);

  // Clean up old stale mock posts so only real freshly ingested articles appear
  const stalePosts = await prisma.post.findMany({
    where: { url: { in: STALE_MOCK_POST_URLS } },
    select: { id: true },
  });
  if (stalePosts.length > 0) {
    const staleIds = stalePosts.map((p) => p.id);
    await prisma.$transaction([
      prisma.postTag.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.like.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.comment.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.repost.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.save.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.readEvent.deleteMany({ where: { postId: { in: staleIds } } }),
      prisma.post.deleteMany({ where: { id: { in: staleIds } } }),
    ]);
    console.log(`Removed ${stalePosts.length} stale mock posts.`);
  }

  // Clean up broken placeholder sources that have no posts
  const brokenSources = await prisma.source.findMany({
    where: { feedUrl: { in: BROKEN_FEED_URLS } },
    include: { _count: { select: { posts: true } } },
  });
  for (const broken of brokenSources) {
    if (broken._count.posts === 0) {
      await prisma.sourceTag.deleteMany({ where: { sourceId: broken.id } });
      await prisma.userSource.deleteMany({ where: { sourceId: broken.id } });
      await prisma.source.delete({ where: { id: broken.id } });
      console.log(`Removed broken empty source: ${broken.name}`);
    }
  }

  // Verified active engineering, AI, systems, semiconductor, space, nuclear & science RSS/Atom feeds
  const sourcesData = [
    {
      name: 'Cloudflare Blog',
      siteUrl: 'https://blog.cloudflare.com/',
      feedUrl: 'https://blog.cloudflare.com/rss/',
      tags: ['backend', 'devops', 'system-design', 'security'],
      hasFullFeed: true,
    },
    {
      name: 'Netflix TechBlog',
      siteUrl: 'https://netflixtechblog.com/',
      feedUrl: 'https://netflixtechblog.com/feed',
      tags: ['backend', 'system-design', 'ai-ml'],
      hasFullFeed: true,
    },
    {
      name: 'GitHub Engineering',
      siteUrl: 'https://github.blog/engineering/',
      feedUrl: 'https://github.blog/engineering/feed/',
      tags: ['devops', 'backend', 'security', 'ai-ml'],
      hasFullFeed: true,
    },
    {
      name: 'Discord Blog',
      siteUrl: 'https://discord.com/blog',
      feedUrl: 'https://discord.com/blog/rss.xml',
      tags: ['backend', 'system-design', 'rust'],
      hasFullFeed: true,
    },
    {
      name: 'Airbnb Engineering',
      siteUrl: 'https://medium.com/airbnb-engineering',
      feedUrl: 'https://medium.com/feed/airbnb-engineering',
      tags: ['frontend', 'backend', 'ai-ml'],
      hasFullFeed: true,
    },
    {
      name: 'Slack Engineering',
      siteUrl: 'https://slack.engineering/',
      feedUrl: 'https://slack.engineering/feed/',
      tags: ['backend', 'frontend', 'system-design'],
      hasFullFeed: true,
    },
    {
      name: 'Meta Engineering',
      siteUrl: 'https://engineering.fb.com/',
      feedUrl: 'https://engineering.fb.com/feed/',
      tags: ['backend', 'system-design', 'ai-ml'],
      hasFullFeed: true,
    },
    {
      name: 'Vercel Blog',
      siteUrl: 'https://vercel.com/blog',
      feedUrl: 'https://vercel.com/atom',
      tags: ['frontend', 'react', 'typescript', 'devops'],
      hasFullFeed: false,
    },
    {
      name: 'Spotify Engineering',
      siteUrl: 'https://engineering.atspotify.com/',
      feedUrl: 'https://engineering.atspotify.com/feed/',
      tags: ['backend', 'mobile', 'ai-ml'],
      hasFullFeed: true,
    },
    {
      name: 'Stripe Blog',
      siteUrl: 'https://stripe.com/blog',
      feedUrl: 'https://stripe.com/blog/feed.rss',
      tags: ['backend', 'system-design', 'databases'],
      hasFullFeed: false,
    },
    {
      name: 'Martin Fowler',
      siteUrl: 'https://martinfowler.com/',
      feedUrl: 'https://martinfowler.com/feed.atom',
      tags: ['system-design', 'backend'],
      hasFullFeed: true,
    },
    {
      name: 'Overreacted',
      siteUrl: 'https://overreacted.io/',
      feedUrl: 'https://overreacted.io/rss.xml',
      tags: ['frontend', 'react', 'typescript'],
      hasFullFeed: true,
    },
    {
      name: 'Rust Blog',
      siteUrl: 'https://blog.rust-lang.org/',
      feedUrl: 'https://blog.rust-lang.org/feed.xml',
      tags: ['rust', 'backend', 'system-design'],
      hasFullFeed: true,
    },
    {
      name: 'Dropbox Tech',
      siteUrl: 'https://dropbox.tech/',
      feedUrl: 'https://dropbox.tech/feed',
      tags: ['backend', 'system-design', 'databases'],
      hasFullFeed: true,
    },
    {
      name: 'Canva Engineering',
      siteUrl: 'https://www.canva.dev/blog/engineering/',
      feedUrl: 'https://www.canva.dev/blog/engineering/rss.xml',
      tags: ['frontend', 'backend', 'system-design'],
      hasFullFeed: true,
    },
    {
      name: 'Pinterest Engineering',
      siteUrl: 'https://medium.com/pinterest-engineering',
      feedUrl: 'https://medium.com/feed/pinterest-engineering',
      tags: ['ai-ml', 'backend', 'system-design'],
      hasFullFeed: true,
    },
    {
      name: 'Hugging Face Blog',
      siteUrl: 'https://huggingface.co/blog',
      feedUrl: 'https://huggingface.co/blog/feed.xml',
      tags: ['ai-ml', 'backend', 'system-design'],
      hasFullFeed: true,
    },
    {
      name: 'NVIDIA Developer Blog',
      siteUrl: 'https://developer.nvidia.com/blog/',
      feedUrl: 'https://developer.nvidia.com/blog/feed/',
      tags: ['semiconductors', 'ai-ml', 'robotics'],
      hasFullFeed: false,
    },
    {
      name: 'Semiconductor Engineering',
      siteUrl: 'https://semiengineering.com/',
      feedUrl: 'https://semiengineering.com/feed/',
      tags: ['semiconductors', 'material-science', 'system-design'],
      hasFullFeed: false,
    },
    {
      name: 'NASA JPL News',
      siteUrl: 'https://www.jpl.nasa.gov/news',
      feedUrl: 'https://www.jpl.nasa.gov/feeds/news/',
      tags: ['astrophysics', 'aerospace', 'robotics'],
      hasFullFeed: true,
    },
    {
      name: 'NASA News',
      siteUrl: 'https://www.nasa.gov/',
      feedUrl: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
      tags: ['astrophysics', 'aerospace'],
      hasFullFeed: false,
    },
    {
      name: 'CERN Courier',
      siteUrl: 'https://cerncourier.com/',
      feedUrl: 'https://cerncourier.com/feed/',
      tags: ['nuclear-engineering', 'quantum-computing', 'material-science'],
      hasFullFeed: true,
    },
    {
      name: 'MIT Technology Review',
      siteUrl: 'https://www.technologyreview.com/',
      feedUrl: 'https://www.technologyreview.com/feed/',
      tags: ['quantum-computing', 'bioengineering', 'ai-ml', 'renewable-energy'],
      hasFullFeed: false,
    },
    {
      name: 'Quanta Magazine',
      siteUrl: 'https://www.quantamagazine.org/',
      feedUrl: 'https://www.quantamagazine.org/feed/',
      tags: ['quantum-computing', 'astrophysics', 'bioengineering', 'nuclear-engineering'],
      hasFullFeed: false,
    },
    {
      name: 'IEEE Spectrum',
      siteUrl: 'https://spectrum.ieee.org/',
      feedUrl: 'https://spectrum.ieee.org/feeds/feed.rss',
      tags: ['semiconductors', 'robotics', 'renewable-energy', 'aerospace', 'nuclear-engineering'],
      hasFullFeed: false,
    },
    {
      name: 'Ars Technica',
      siteUrl: 'https://arstechnica.com/',
      feedUrl: 'https://feeds.arstechnica.com/arstechnica/index',
      tags: ['semiconductors', 'aerospace', 'security', 'ai-ml'],
      hasFullFeed: false,
    },
    {
      name: 'CleanTechnica',
      siteUrl: 'https://cleantechnica.com/',
      feedUrl: 'https://cleantechnica.com/feed/',
      tags: ['renewable-energy', 'material-science', 'chemical-engineering'],
      hasFullFeed: false,
    },
    {
      name: 'NREL Energy Research',
      siteUrl: 'https://www.nrel.gov/',
      feedUrl: 'https://www.nrel.gov/news/press/press.xml',
      tags: ['renewable-energy', 'chemical-engineering', 'civil-structural'],
      hasFullFeed: true,
    },
  ];

  for (const src of sourcesData) {
    const { tags: srcTags, ...srcData } = src;

    const existing = await prisma.source.findUnique({
      where: { feedUrl: src.feedUrl },
    });

    if (!existing) {
      await prisma.source.create({
        data: {
          ...srcData,
          tags: {
            create: srcTags.map((slug) => ({
              tag: { connect: { slug } },
            })),
          },
        },
      });
    } else {
      await prisma.source.update({
        where: { id: existing.id },
        data: {
          name: srcData.name,
          siteUrl: srcData.siteUrl,
          hasFullFeed: srcData.hasFullFeed,
        },
      });
    }
  }

  console.log(`Synced ${sourcesData.length} verified live sources.`);
  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
