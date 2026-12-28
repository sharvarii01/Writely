import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/User';
import { Category } from '../models/Category';
import { Post } from '../models/Post';
import { Comment } from '../models/Comment';
import { Like } from '../models/Like';
import { Bookmark } from '../models/Bookmark';
import { createSlug } from './slug';
import { calculateReadingTime, generateExcerpt } from './readingTime';

const SEED_CATEGORIES = [
  {
    name: 'Technology',
    description: 'Deep dives into software engineering, systems design, AI, and the craft of building modern tools.',
  },
  {
    name: 'Design',
    description: 'Typography, editorial interfaces, product craft, and the principles behind calm digital spaces.',
  },
  {
    name: 'Culture',
    description: 'Essays on creativity, modern work, digital life, and the ideas shaping how we read and write.',
  },
  {
    name: 'Productivity',
    description: 'Sustainable habits, deep focus, writing routines, and thoughtful approaches to knowledge work.',
  },
  {
    name: 'Travel',
    description: 'Slow journalism, architectural walks, and field notes from cities and quiet landscapes.',
  },
  {
    name: 'Science',
    description: 'Clear, curious explorations of physics, biology, climate, and human cognition.',
  },
];

async function seed() {
  await connectDB();

  console.log('Seeding categories...');
  const categories = new Map<string, typeof Category.prototype>();
  for (const cat of SEED_CATEGORIES) {
    const slug = createSlug(cat.name);
    const doc = await Category.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name: cat.name, slug, description: cat.description } },
      { upsert: true, new: true }
    );
    categories.set(cat.name, doc);
  }

  console.log('Seeding users...');
  const adminEmail = 'admin@writely.io';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Elena Vance',
      username: 'elena_admin',
      email: adminEmail,
      password: 'AdminPassword123!',
      role: 'admin',
      bio: 'Editor-in-Chief at Writely. Curating thoughtful essays on technology, design, and independent publishing.',
      profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop',
      socialLinks: { website: 'https://writely.io', twitter: 'https://twitter.com' },
    });
  }

  const writersData = [
    {
      name: 'Marcus Chen',
      username: 'marcuschen',
      email: 'marcus@writely.io',
      password: 'WriterPassword123!',
      bio: 'Staff software architect writing about distributed systems, TypeScript internals, and calm engineering cultures.',
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop',
      socialLinks: { github: 'https://github.com', website: 'https://example.com' },
    },
    {
      name: 'Sora Takahashi',
      username: 'soratakahashi',
      email: 'sora@writely.io',
      password: 'WriterPassword123!',
      bio: 'Editorial designer obsessed with Swiss grids, serif typography, and slow reading experiences on the web.',
      profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop',
      socialLinks: { twitter: 'https://twitter.com', linkedin: 'https://linkedin.com' },
    },
    {
      name: 'Julian Mercer',
      username: 'julianmercer',
      email: 'julian@writely.io',
      password: 'WriterPassword123!',
      bio: 'Essayist and travel photographer documenting libraries, cafés, and quiet corners across Europe and Japan.',
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop',
      socialLinks: { website: 'https://example.com' },
    },
  ];

  const writers: typeof User.prototype[] = [];
  for (const w of writersData) {
    let user = await User.findOne({ email: w.email });
    if (!user) {
      user = await User.create({ ...w, role: 'user' });
    }
    writers.push(user);
  }

  console.log('Seeding articles...');
  const sampleArticles = [
    {
      title: 'The Quiet Return of Editorial Software',
      author: writers[1],
      category: categories.get('Design')!,
      tags: ['editorial', 'typography', 'minimalism', 'ui'],
      featured: true,
      status: 'published' as const,
      viewsCount: 1420,
      daysAgo: 2,
      coverImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1400&h=800&fit=crop',
      content: `
        <p>For nearly a decade, digital interfaces competed for attention with louder colors, denser sidebars, and relentless notification badges. Now a quieter movement is reshaping how we build reading and writing tools on the web.</p>
        <h2>Why Space Is a Design Material</h2>
        <p>When you pick up a well-typeset literary journal, the first thing you notice is not the logo or the footer. It is the margin. Generous whitespace signals confidence in the words themselves—it invites the reader to slow down and absorb an idea rather than skim a feed.</p>
        <blockquote>Good typography is invisible until it is absent. When measure, leading, and contrast align, the screen recedes and only the voice of the writer remains.</blockquote>
        <h3>Three Principles for Calm Reading Interfaces</h3>
        <ul>
          <li><strong>Respect the measure:</strong> Keep body prose between 60 and 72 characters per line so the eye transitions smoothly from line to line.</li>
          <li><strong>Use contrast with restraint:</strong> Warm off-white canvases reduce eye fatigue compared to harsh pure-white backgrounds paired with absolute black ink.</li>
          <li><strong>Separate reading from management:</strong> Keep analytics, toolbars, and social counters tucked cleanly out of the prose column.</li>
        </ul>
        <p>The future of independent publishing belongs to spaces that feel less like crowded plazas and more like well-lit libraries.</p>
      `,
    },
    {
      title: 'Designing Resilient REST APIs with TypeScript and MongoDB',
      author: writers[0],
      category: categories.get('Technology')!,
      tags: ['typescript', 'nodejs', 'mongodb', 'architecture'],
      featured: true,
      status: 'published' as const,
      viewsCount: 2180,
      daysAgo: 4,
      coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1400&h=800&fit=crop',
      content: `
        <p>Building an API that works on localhost takes an afternoon. Building one that stays predictable under invalid payloads, duplicate requests, and evolving requirements takes disciplined boundaries.</p>
        <h2>Validate at the Perimeter</h2>
        <p>Every request entering your Express router should pass through a schema validator such as Zod before reaching controller logic. Validating early eliminates an entire class of defensive null checks deep inside services.</p>
        <pre><code>export const createPostSchema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().min(10),
  status: z.enum(['draft', 'published']).default('draft'),
});</code></pre>
        <h2>Enforce Integrity in the Database</h2>
        <p>Application-level checks alone cannot prevent race conditions. For likes and bookmarks, a compound unique index on <code>{ user: 1, post: 1 }</code> guarantees that double-clicks never produce duplicate records.</p>
        <ol>
          <li>Hash credentials with bcrypt and exclude password fields by default.</li>
          <li>Store JWTs in HTTP-only cookies to shield sessions from script injection.</li>
          <li>Sanitize all user-supplied HTML both on write and prior to render.</li>
        </ol>
        <p>Simple, explicit layers consistently outperform clever abstractions when a codebase grows.</p>
      `,
    },
    {
      title: 'Notes from Five Quiet Bookshops in Kyoto',
      author: writers[2],
      category: categories.get('Travel')!,
      tags: ['kyoto', 'bookshops', 'slow-travel', 'architecture'],
      featured: true,
      status: 'published' as const,
      viewsCount: 980,
      daysAgo: 6,
      coverImage: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=1400&h=800&fit=crop',
      content: `
        <p>Away from the lantern-lit alleys of Gion, Kyoto keeps a quieter map made of cedar shelves, handwritten shelf cards, and tiny second-floor reading rooms overlooking the Kamo River.</p>
        <h2>Morning Light and Paper Grain</h2>
        <p>The best way to experience an unfamiliar city is to buy one translated essay collection on your first morning and ask the bookseller where they drink coffee when it rains. Every conversation opens a street you would never have discovered on a checklist.</p>
        <blockquote>A great bookshop remembers the curiosity of its neighborhood.</blockquote>
        <p>Between wooden townhouses and narrow staircases, each shop felt less like retail and more like a living archive cared for by someone deeply invested in keeping ideas circulating.</p>
      `,
    },
    {
      title: 'How to Build a Weekly Writing Ritual That Actually Sticks',
      author: admin,
      category: categories.get('Productivity')!,
      tags: ['writing', 'habits', 'focus', 'creativity'],
      featured: false,
      status: 'published' as const,
      viewsCount: 740,
      daysAgo: 9,
      coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1400&h=800&fit=crop',
      content: `
        <p>Most writers do not struggle with ideas. They struggle with treating a rough draft like a finished performance. Separating capture from revision is the single highest-leverage shift you can make.</p>
        <h2>Draft Ugly, Edit Calmly</h2>
        <p>Reserve forty-five uninterrupted minutes twice a week solely to move messy thoughts into a draft. Never fix phrasing, hunt for links, or format headings during capture. Editing belongs to a separate session with fresh eyes.</p>
        <ul>
          <li>Start every session from a short outline of three questions.</li>
          <li>Keep a running log of interesting observations while reading.</li>
          <li>Publish consistently rather than waiting for perfection.</li>
        </ul>
      `,
    },
    {
      title: 'Understanding Memory and Deep Reading in a Skimming Economy',
      author: writers[0],
      category: categories.get('Science')!,
      tags: ['cognition', 'reading', 'memory', 'research'],
      featured: false,
      status: 'published' as const,
      viewsCount: 610,
      daysAgo: 12,
      coverImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1400&h=800&fit=crop',
      content: `
        <p>Cognitive scientists have long noticed a gap between how quickly our eyes scan text on a glowing timeline and how durably our minds encode causal structure and nuance.</p>
        <h2>The Friction Advantage</h2>
        <p>Long-form prose asks the brain to hold earlier paragraphs in working memory while integrating new evidence. That mild effort—often mistaken for difficulty—is precisely what strengthens comprehension and recall.</p>
        <p>Even ten minutes of uninterrupted reading before opening email measurably improves sustained focus throughout the morning.</p>
      `,
    },
    {
      title: 'Why Small Independent Magazines Are Thriving Again',
      author: writers[2],
      category: categories.get('Culture')!,
      tags: ['publishing', 'media', 'essays', 'community'],
      featured: false,
      status: 'published' as const,
      viewsCount: 525,
      daysAgo: 15,
      coverImage: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=1400&h=800&fit=crop',
      content: `
        <p>Exhausted by algorithmic feeds designed for outrage, readers are rediscovering curated voices, honest essays, and communities built around shared curiosity rather than viral clicks.</p>
        <p>Independent writers now have studio-grade publishing tools right inside the browser. What matters most is perspective, craft, and respect for the reader's time.</p>
      `,
    },
    {
      title: 'Draft: Rethinking Component Composition in React',
      author: writers[0],
      category: categories.get('Technology')!,
      tags: ['react', 'frontend', 'patterns'],
      featured: false,
      status: 'draft' as const,
      viewsCount: 0,
      daysAgo: 1,
      coverImage: '',
      content: '<p>Working outline exploring compound components, controlled vs uncontrolled state, and avoiding prop-drilling in modern TypeScript React applications.</p>',
    },
  ];

  const createdPosts = [];
  for (const item of sampleArticles) {
    const slug = createSlug(item.title);
    let post = await Post.findOne({ slug });
    if (!post) {
      const publishedAt =
        item.status === 'published'
          ? new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000)
          : null;
      post = await Post.create({
        title: item.title,
        slug,
        excerpt: generateExcerpt(item.content),
        content: item.content.trim(),
        coverImage: item.coverImage,
        author: item.author._id,
        category: item.category._id,
        tags: item.tags,
        status: item.status,
        featured: item.featured,
        viewsCount: item.viewsCount,
        readingTime: calculateReadingTime(item.content),
        publishedAt,
      });
    }
    createdPosts.push(post);
  }

  console.log('Seeding comments, likes, and bookmarks...');
  const publishedPosts = createdPosts.filter((p) => p.status === 'published');
  const firstPost = publishedPosts[0];
  if (firstPost) {
    const existingComments = await Comment.countDocuments({ post: firstPost._id });
    if (existingComments === 0) {
      const rootComment = await Comment.create({
        post: firstPost._id,
        author: writers[0]._id,
        content:
          'Beautifully articulated. Giving prose room to breathe makes technical essays feel twice as approachable.',
        likedBy: [admin._id, writers[1]._id],
        likesCount: 2,
      });
      await Comment.create({
        post: firstPost._id,
        author: writers[1]._id,
        parentComment: rootComment._id,
        content: 'Thank you, Marcus! Line measure and warm contrast make an immediate difference.',
        likedBy: [writers[0]._id],
        likesCount: 1,
      });
      await Post.updateOne({ _id: firstPost._id }, { $set: { commentsCount: 2 } });
    }
  }

  for (const post of publishedPosts.slice(0, 4)) {
    for (const user of [admin, ...writers]) {
      if (post.author.toString() === user._id.toString()) continue;
      await Like.updateOne(
        { user: user._id, post: post._id },
        { $setOnInsert: { user: user._id, post: post._id } },
        { upsert: true }
      );
    }
    const likesCount = await Like.countDocuments({ post: post._id });
    await Post.updateOne({ _id: post._id }, { $set: { likesCount } });
  }

  if (publishedPosts[0] && publishedPosts[1]) {
    await Bookmark.updateOne(
      { user: admin._id, post: publishedPosts[0]._id },
      { $setOnInsert: { user: admin._id, post: publishedPosts[0]._id } },
      { upsert: true }
    );
    await Bookmark.updateOne(
      { user: admin._id, post: publishedPosts[1]._id },
      { $setOnInsert: { user: admin._id, post: publishedPosts[1]._id } },
      { upsert: true }
    );
  }

  console.log('\nSeed complete!');
  console.log('Admin account:  admin@writely.io  /  AdminPassword123!');
  console.log('Writer account: marcus@writely.io /  WriterPassword123!');
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
