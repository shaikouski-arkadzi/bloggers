import { LikeStatus } from "../constants";

export interface APIErrorResult {
  errorsMessages: FieldError[];
}

export interface FieldError {
  message: string;
  field: string;
}

export const SortDirections = {
  ASC: "asc",
  DESC: "desc",
} as const;

export type SortDirection =
  (typeof SortDirections)[keyof typeof SortDirections];

export type SortBy<T> = keyof T;

export interface PaginatorData<T> {
  pagesCount: number;
  page: number;
  pageSize: number;
  totalCount: number;
  items: T[];
}

export interface LikesInfoViewModel {
  likesCount: number;
  dislikesCount: number;
  myStatus: TLikeStatus;
  newestLikes?: NewestLike[];
}

export interface NewestLike {
  addedAt: string;
  userId: string;
  login: string;
}

export interface LikesInfoDB {
  likesCount: number;
  dislikesCount: number;
}

export type TLikeStatus = (typeof LikeStatus)[keyof typeof LikeStatus];

export interface LikeInputModel {
  likeStatus: TLikeStatus;
}
