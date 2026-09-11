export interface Video {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  category: string;
  year?: number;
  description?: string;
  rating?: number;
  isLive?: boolean;
  isNew?: boolean;
  isPremium?: boolean;
  videoUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  nameLocal: string;
  icon: string;
}

export const categories: Category[] = [
  { id: "movies", name: "Movies", nameLocal: "Filimunu", icon: "🎬" },
  { id: "live", name: "Live TV", nameLocal: "Telewu", icon: "📺" },
  { id: "music", name: "Music", nameLocal: "Yirundu", icon: "🎵" },
  { id: "religion", name: "Religion", nameLocal: "Diine", icon: "🕌" },
  { id: "community", name: "Community", nameLocal: "Jamaŋe", icon: "🤝" },
  { id: "histories", name: "Histories", nameLocal: "Taariku", icon: "📜" },
  { id: "culture", name: "Culture", nameLocal: "Laadaw", icon: "🏺" },
  { id: "education", name: "Education", nameLocal: "Karanŋe", icon: "📚" },
  { id: "kids", name: "Kids", nameLocal: "Lemiinu", icon: "👶" },
];

export const featuredVideo: Video = {
  id: "featured-1",
  title: "SONINKE: WAGADU EMPIRE OF THE GOLD",
  thumbnail: "/featured.jpg",
  duration: "2h 30m",
  views: "2.5M",
  category: "culture",
  year: 2026,
  description: "SONI tv — soninke o xanne o dambe ado o xille. Our culture is our identity and beautiful Soninke culture.",
  rating: 4.9,
  isNew: true,
};

export const trendingVideos: Video[] = [
  {
    id: "trend-1",
    title: "Soninke Wedding Ceremony",
    thumbnail: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=400",
    duration: "45m",
    views: "856K",
    category: "culture",
    rating: 4.7,
  },
  {
    id: "trend-2",
    title: "Khassonké Modern Mix",
    thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
    duration: "4m",
    views: "2.1M",
    category: "music",
    rating: 4.9,
    isNew: true,
  },
  {
    id: "trend-3",
    title: "Tales of Sunjata",
    thumbnail: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?w=400",
    duration: "1h 30m",
    views: "567K",
    category: "movies",
    rating: 4.5,
  },
  {
    id: "trend-4",
    title: "Learn Soninke: Basics",
    thumbnail: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400",
    duration: "25m",
    views: "423K",
    category: "education",
    rating: 4.8,
  },
  {
    id: "trend-5",
    title: "Soninke Comedy: Family",
    thumbnail: "https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=400",
    duration: "15m",
    views: "1.8M",
    category: "music",
    rating: 4.6,
  },
];

export const movies: Video[] = [
  {
    id: "movie-1",
    title: "The Return Home",
    thumbnail: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400",
    duration: "1h 45m",
    views: "324K",
    category: "movies",
    year: 2023,
    rating: 4.3,
  },
  {
    id: "movie-2",
    title: "Diaspora Dreams",
    thumbnail: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400",
    duration: "2h 10m",
    views: "567K",
    category: "movies",
    year: 2024,
    rating: 4.7,
    isNew: true,
  },
  {
    id: "movie-3",
    title: "Voices of Mali",
    thumbnail: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400",
    duration: "1h 55m",
    views: "234K",
    category: "movies",
    year: 2022,
    rating: 4.2,
  },
  {
    id: "movie-4",
    title: "The Village Elder",
    thumbnail: "https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=400",
    duration: "1h 30m",
    views: "189K",
    category: "movies",
    year: 2023,
    rating: 4.5,
  },
  {
    id: "movie-5",
    title: "Golden Sands",
    thumbnail: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400",
    duration: "2h 05m",
    views: "445K",
    category: "movies",
    year: 2024,
    rating: 4.6,
    isPremium: true,
  },
];

export const liveChannels: Video[] = [
  {
    id: "live-1",
    title: "SONI TV Live",
    thumbnail: "https://images.unsplash.com/photo-1598387993441-a364f854c3e1?w=400",
    duration: "LIVE",
    views: "12K watching",
    category: "live",
    isLive: true,
  },
  {
    id: "live-2",
    title: "Soninke News 24",
    thumbnail: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400",
    duration: "LIVE",
    views: "8.5K watching",
    category: "live",
    isLive: true,
  },
  {
    id: "live-3",
    title: "Cultural Festival 2024",
    thumbnail: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400",
    duration: "LIVE",
    views: "25K watching",
    category: "live",
    isLive: true,
  },
  {
    id: "live-4",
    title: "Radio Soninke FM",
    thumbnail: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=400",
    duration: "LIVE",
    views: "3.2K listening",
    category: "live",
    isLive: true,
  },
];

export const musicVideos: Video[] = [
  {
    id: "music-1",
    title: "Wagadu Anthem",
    thumbnail: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=400",
    duration: "4m 32s",
    views: "3.4M",
    category: "music",
    rating: 4.9,
  },
  {
    id: "music-2",
    title: "Sahel Rhythms",
    thumbnail: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400",
    duration: "5m 18s",
    views: "1.2M",
    category: "music",
    rating: 4.7,
  },
  {
    id: "music-3",
    title: "Traditional Kora",
    thumbnail: "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=400",
    duration: "6m 45s",
    views: "890K",
    category: "music",
    rating: 4.8,
  },
  {
    id: "music-4",
    title: "Modern Griot",
    thumbnail: "https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=400",
    duration: "3m 56s",
    views: "2.1M",
    category: "music",
    rating: 4.6,
    isNew: true,
  },
];

export const cultureVideos: Video[] = [
  {
    id: "culture-1",
    title: "Soninke Proverbs",
    thumbnail: "https://images.unsplash.com/photo-1590845947676-fa0b632e7832?w=400",
    duration: "20m",
    views: "156K",
    category: "culture",
    rating: 4.9,
  },
  {
    id: "culture-2",
    title: "History of Wagadu",
    thumbnail: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=400",
    duration: "45m",
    views: "234K",
    category: "culture",
    rating: 4.8,
  },
  {
    id: "culture-3",
    title: "Traditional Cooking",
    thumbnail: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400",
    duration: "30m",
    views: "567K",
    category: "culture",
    rating: 4.7,
  },
  {
    id: "culture-4",
    title: "Naming Ceremonies",
    thumbnail: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400",
    duration: "35m",
    views: "345K",
    category: "culture",
    rating: 4.6,
  },
];
