export type PostType = "JOB" | "PROJECT" | "GENERAL";

export type FeedAuthor = {
  id: string;
  name: string;
  subtitle: string | null;
  avatarKey: string | null;
  userType: string;
};

export type FeedMedia = {
  key: string;
  contentType: string;
};

export type FeedJob = {
  workType: string | null;
  applicationEnd: string | null;
  daysLeft: number | null;
  appliedByMe: boolean;
  applicationsCount: number;
};

export type FeedItem = {
  postId: string;
  type: PostType;
  createdAt: string;
  author: FeedAuthor;
  title: string | null;
  content: string | null;
  tags: string[];
  media: FeedMedia[];
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  job: FeedJob | null;
  archived: boolean;
  community: { id: string; name: string } | null;
};

export type FeedPage = {
  items: FeedItem[];
  page: number;
  size: number;
  hasMore: boolean;
};

export type FeedComment = {
  id: string;
  author: {
    id: string;
    name: string;
    avatarKey: string | null;
  };
  content: string;
  createdAt: string;
};

export type NewPost = {
  type: PostType;
  title?: string;
  content: string;
  tags: string[];
  workType?: "INTERNSHIP" | "JOB" | "BOTH";
  applicationStart?: string;
  applicationEnd?: string;
  startDate?: string;
  endDate?: string;
  repositoryUrl?: string;
  communityId?: string;
};

export type TagOption = {
  slug: string;
  name: string;
};