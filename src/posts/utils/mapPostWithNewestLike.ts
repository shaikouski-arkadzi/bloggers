import { Post } from "../types";
import { NewestLike } from "../../common/types";

export const mapPostWithNewestLike = (
  post: Post,
  newestLikes: NewestLike[],
): void => {
  post.extendedLikesInfo.newestLikes = newestLikes;
};
