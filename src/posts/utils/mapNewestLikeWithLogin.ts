import { NewestLike } from "../../common/types";
import { UserLoginAndId } from "../../users/types";
import { LikePostDocument } from "../db/likePost.model";

export const mapNewestLikeWithLogin = (
  newestLike: LikePostDocument,
  login: string,
): NewestLike => ({
  addedAt: newestLike.createdAt,
  userId: newestLike.userId.toString(),
  login,
});
