export type CourseAccess = "free" | "paid" | "approval";

export type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  access: CourseAccess;
  image: string;
};

export type Creator = {
  id?: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

export type Banner = {
  id?: string;
  title: string;
  highlight: string;
  subtitle: string;
  details: string;
  tag: string;
  course: string;
  image: string;
};

export type Lesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
};

export type Enrollment = {
  courseId: string;
  courseTitle: string;
  status: string;
  accessType: string;
};

export type ProgressItem = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseImage?: string;
  lessonId?: string;
  lessonTitle?: string;
  currentTime?: number;
  duration?: number;
  updatedAt?: { toMillis?: () => number } | null;
};

export type AccessRequestStatus = "pending" | "approved" | "rejected";

export type AccessRequest = {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  accessType: string;
  status: AccessRequestStatus;
};

export type UserDoc = {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  school: string;
  className: string;
  role: string;
};
